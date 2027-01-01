#!/usr/bin/env python3
"""Verify the published tree and the byte-preserving maintenance move."""
import hashlib
import importlib.util
import json
import re
import runpy
import subprocess
import tempfile
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
from urllib.parse import unquote, urlsplit
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("public_builder", ROOT/"scripts/build_public_site.py")
builder=importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)
def git_blob(p):
    b=p.read_bytes()
    return hashlib.sha1(f"blob {len(b)}\0".encode()+b).hexdigest()
class Links(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.links=[]
    def handle_starttag(self,tag,attrs):
        for name,value in attrs:
            if name in {"href","src","poster"} and value:
                self.links.append(value)
def resolve_link(p,link):
    u=urlsplit(link)
    if u.scheme or u.netloc or not u.path or '${' in u.path or u.path.startswith("//"):
        return None
    if u.path.startswith("/QPJB/"):
        return Path(unquote(u.path[len("/QPJB/"):]))
    if u.path.startswith("/"):
        return None
    return p.parent/Path(unquote(u.path))
def validate_layout():
    plan=json.loads((ROOT/"audits/references/repository-layout-20261124.json").read_text(encoding="utf-8"))
    for m in plan["moves"]:
        assert not (ROOT/m["from"]).exists(),m["from"]
        assert git_blob(ROOT/m["to"])==m["sha"],m["to"]
    # On this maintenance branch, require every protected blob unchanged.
    # Later unrelated development is not constrained by the historical snapshot.
    for group in plan["protected"].values():
        for f in group:
            assert git_blob(ROOT/f["path"])==f["sha"],f["path"]
    assert len(plan["moves"])==150
    assert len(plan["protected"]["courseImages"])==7
    assert len(plan["protected"]["pbn"])==93
    print("LAYOUT_PASS: 150 original blobs preserved; 7 course images, 93 PBN and 42 application files unchanged")
def validate_dup_cases():
    dup = runpy.run_path(str(ROOT/"scripts/build_dup.py"))
    with tempfile.TemporaryDirectory(prefix="qpjb-dup-test-") as tmp:
        path=Path(tmp)/"test.pbn"
        ranks="AKQJT98765432"
        hands=[ranks+"...", "."+ranks+"..", ".."+ranks+".", "..."+ranks]
        # South-first PBN must still encode North, East, South, West.
        line='[Deal "S:'+" ".join(hands[2:]+hands[:2])+'"]'
        path.write_bytes(("{[Deal \"ignored\"]}\r\n"+line+"\r\n").encode())
        expected=tuple(tuple(range(i*13+1,i*13+14)) for i in range(4))
        assert dup["read_deal"](path)==expected
        record=dup["encode_record"](expected,9,16)
        assert len(record)==156 and record[:78]==b"".join(f"{i:02d}".encode() for i in range(1,40))
        assert record[146:]==b"YN9  1 16 "
        for invalid in (line.replace("AKQJT98765432","AAQJT98765432",1),line.replace("AKQJT98765432","KQJT98765432",1),line+"\n"+line):
            path.write_text(invalid)
            try:
                dup["read_deal"](path)
            except ValueError:
                pass
            else:
                raise AssertionError("Invalid PBN accepted")
    print("DUP_CASES_PASS: rotation, range, CRLF, duplicate/missing cards and repeated tags")
def validate_site():
    with tempfile.TemporaryDirectory(prefix="qpjb-public-test-") as tmp:
        output=Path(tmp)/"site"
        files=builder.build(ROOT,output)
        actual={p.relative_to(output).as_posix() for p in output.rglob("*") if p.is_file()}
        catalogue=json.loads((output/"catalogue.json").read_text(encoding="utf-8"))
        thumbnails={builder.local_url(f["thumb"]) for f in catalogue["images"] if "thumb" in f}
        splash_path="media/splash/v1-"+git_blob(ROOT/"QPJB App.png")+".js"
        splash=output/splash_path
        assert "./"+splash_path in (output/"index.html").read_text(encoding="utf-8")
        dup = runpy.run_path(str(ROOT/"scripts/build_dup.py"))
        dup_files = dup["verify"](ROOT, output)
        assert actual==set(files)|thumbnails|dup_files|{splash_path,".nojekyll"}
        import base64, io
        text=splash.read_text(encoding="ascii")
        assert text.startswith("window.QPJB_SPLASH_V1=") and text.endswith(";\n")
        asset=json.loads(text.removeprefix("window.QPJB_SPLASH_V1=")[:-2])
        assert splash.stat().st_size < 250_000
        assert all(0<=c<=255 for c in asset["background"])
        assert abs(asset["x"])<50 and abs(asset["y"])<50
        from PIL import Image
        layers=[]
        for key,color in (("purple",(94,37,157)),("blue",(91,147,210))):
            assert asset[key].startswith("data:image/png;base64,")
            with Image.open(io.BytesIO(base64.b64decode(asset[key].split(",",1)[1]))) as layer:
                assert layer.format=="PNG" and layer.mode=="RGBA"
                assert max(layer.size)==700 and layer.getpixel((0,0))[:3]==color
                layers.append(layer.getchannel("A").tobytes())
        assert layers[0]==layers[1] and any(layers[0])
        from PIL import Image
        for f in catalogue["images"]:
            source=output/builder.local_url(f["url"])
            digest=hashlib.sha256(source.read_bytes()).hexdigest()
            assert f["fullUrl"]==f["url"]+"?v="+digest
            if source.suffix.lower() in {".jpg",".jpeg",".png",".gif",".webp"}:
                assert "thumb" in f, f
            if "thumb" in f:
                p=output/builder.local_url(f["thumb"])
                assert p.name=="v1-"+digest+".webp"
                with Image.open(p) as im:
                    assert im.format=="WEBP" and im.size==(270,270)
                    im.load()
                assert p.stat().st_size <= 100_000, p
        assert sum((output/p).stat().st_size for p in thumbnails)<=100_000*len(thumbnails)
        assert len(builder.LEGACY)==7
        assert len(builder.PBN_LEGACY)==1
        old_pbn="Séance 2-02/B3 - 4SA - double coupe.pbn"
        canonical_pbn="Séance 2-02/B3 - 4C - double coupe.pbn"
        assert files[old_pbn]==files[canonical_pbn]==canonical_pbn
        assert (output/old_pbn).read_bytes()==(output/canonical_pbn).read_bytes()
        assert old_pbn not in builder.tracked(ROOT)
        assert [builder.local_url(f["download_url"]) for session in catalogue["seances"] for f in session["fichiers"]].count(canonical_pbn)==1
        assert not any(builder.local_url(f["download_url"])==old_pbn for session in catalogue["seances"] for f in session["fichiers"])
        assert all(not p.startswith(("audits/","archives/","tests/","scripts/",".github/")) for p in actual)
        assert not any(p.endswith((".md",".lnk",".py",".cjs",".patch",".yml")) for p in actual)
        # Only the two stamped outputs differ from their source bytes. Independently
        # reconstruct both, including every public runtime resource's digest.
        paths=(builder.CORE|builder.TRAINING|builder.V55_RUNTIME)-{'service-worker.js','site-version.json','catalogue.json','config.json'}
        paths|={p.relative_to(output).as_posix() for p in (output/'entrainement/assets').glob('*.webp')}
        hashes={p:hashlib.sha256((output/p).read_bytes()).hexdigest() for p in sorted(paths)}
        encoded=json.dumps(hashes,sort_keys=True,separators=(',',':'),ensure_ascii=True).encode()
        worker=(ROOT/files['service-worker.js']).read_bytes()
        revision=hashlib.sha256(worker+b'\0'+encoded).hexdigest()
        stamped=worker.replace(b"const CACHE = 'qpjb-v133-runtime-source';",f"const CACHE = 'qpjb-v133-runtime-{revision}';".encode()).replace(b'const RUNTIME_HASHES = null;',b'const RUNTIME_HASHES = '+encoded+b';')
        version=json.loads((ROOT/files['site-version.json']).read_bytes())
        version['runtime']=revision
        stamped_version=(json.dumps(version,separators=(',',':'))+'\n').encode()
        for dst,src in files.items():
            expected=builder.compile_quizz(ROOT) if dst=="quizz.html" else builder.compile_v55(ROOT) if dst=="quizz-parcours-fixe-preview.html" else (ROOT/src).read_bytes()
            if dst=="service-worker.js": expected=stamped
            elif dst=="site-version.json": expected=stamped_version
            assert (output/dst).read_bytes()==expected,dst
        for p in actual:
            if p.endswith(".html"):
                parser=Links();parser.feed((output/p).read_text(encoding="utf-8"))
                for link in parser.links:
                    resolved=resolve_link(Path(p),link)
                    if resolved is None:
                        continue
                    candidate=(output/resolved).resolve()
                    assert candidate.is_relative_to(output.resolve()),(p,link)
                    assert candidate.is_file() or (candidate/"index.html").is_file(),(p,link)
            elif p.endswith(".css"):
                for link in re.findall(r"url\(\s*['\"]?([^)'\"]+)['\"]?\s*\)",(output/p).read_text(encoding="utf-8")):
                    resolved=resolve_link(Path(p),link.strip())
                    if resolved is not None:
                        assert (output/resolved).is_file(),(p,link)
        sw=(output/"service-worker.js").read_text(encoding="utf-8")
        for match in re.finditer(r"BASE\s*\+\s*'([^']+)'",sw):
            value=match.group(1).split("?")[0]
            if not value or value.endswith("JC-"):
                continue
            if value.endswith("/"):
                assert (output/value/"index.html").is_file(),value
            else:
                assert (output/value).is_file(),value
        manifest=json.loads((output/"manifest.json").read_text(encoding="utf-8"))
        for icon in manifest["icons"]:
            assert (output/resolve_link(Path("manifest.json"),icon["src"])).is_file(),icon
        print(f"PUBLIC_SITE_PASS: {len(actual)} files, direct HTML/CSS links, offline cache and aliases checked")
if __name__=="__main__":
    import sys
    if "--verify-relocation" in sys.argv:
        validate_layout()
    validate_dup_cases()
    validate_site()

