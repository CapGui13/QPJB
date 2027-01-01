#!/usr/bin/env python3
"""Build a Pages directory from an explicit set of public resources.
The input must be the verified checkout, with its generated catalogue.
Do not copy the source repository or development directories wholesale.
"""
import argparse
import re
import runpy
import base64
import hashlib
import gzip
import io
import json
import shutil
import subprocess
from pathlib import Path, PurePosixPath
from urllib.parse import unquote, urlsplit

ROOT=Path(__file__).resolve().parents[1]
LEGACY={
    "Docs/QPJB_V2_REVUE_PEDAGOGIQUE_INTERACTIVE_19_CAS_HOLD_20261120.html":
        "archives/Docs/QPJB_V2_REVUE_PEDAGOGIQUE_INTERACTIVE_19_CAS_HOLD_20261120.html",
    "index A.html": "archives/site/index A.html",
    "apple-touch-icon.png": "archives/visuels/apple-touch-icon.png",
    "favicon-32.png": "archives/visuels/favicon-32.png",
    "favicon.svg": "archives/visuels/favicon.svg",
    "icon-192.png": "archives/visuels/icon-192.png",
    "icon-512.png": "archives/visuels/icon-512.png",
}
# Old bookmarks and cached catalogues keep the previous direct PBN URI.
PBN_LEGACY={
    "Séance 2-02/B3 - 4SA - double coupe.pbn": "Séance 2-02/B3 - 4C - double coupe.pbn",
}
CORE={
    "index.html","quizz.html","quizz-fixed-free.js","quizz-parcours.js","quizz-editorial-s1.js","quizz-prerequis.js","quizz-revisions-v17.js","quizz-auction-notes-v17.js","quizz-session-plan.js","quizz-pedagogie-initiation.js","quizz-pedagogie-intermediaire.js","quizz-pedagogie-avancee.js","parcours-recommandations.js","quizz-apprentissage-concepts.js","quizz-diagnostic-erreurs.js","quizz-remediation.js","quizz-professeur.js",
    "quizz-durable-m1-adaptation.js","quizz-durable-m1-guard.js","quizz-durable-m2-data.js","quizz-durable-m2-remediation.js","quizz-durable-m3-maitrise.js","quizz-durable-m4-transfert.js","quizz-durable-m5-lecons.js","quizz-durable-integration.js","quizz-coherence-m3-prerequis.js","quizz-coherence-m2-ordre.js","quizz-coherence-m5-study.js","quizz-coherence-study-ui.js",
    "service-worker.js","site-update.js","qpjb-progress-backup.js","qpjb-design-tokens.css","qpjb-bridge-ui.css",
    "manifest.json","catalogue.json","config.json","site-version.json",
    "QPJB App.png","apple-touch-icon-qpjb.png","qpjb-logo-fixed.svg",
    "preview/v2-eleve/parcours-sef-65-r1.html",
}
# Only the exact runtime resources of the validated V55 are public.
# The other audit files, reports and reconstruction tools remain private to the repository.
V55_RUNTIME={
    "quizz-parcours-fixe-preview.html",
    "qpjb-fixed-engine-v55.js",
    "qpjb-fixed-entry-v55.js",
    "qpjb-fixed-nav-v55.js",
    # Reference segments are build inputs, not public runtime resources.
}
TRAINING={
    "entrainement/index.html","entrainement/qp-training-corrige.html","entrainement/originaux.html",
    "entrainement/training-core.css","entrainement/training-integrated.css",
    "entrainement/training-originals.css","entrainement/training-app.js",
    "entrainement/training-originals.js","entrainement/training-originals-data.js",
    "entrainement/training-originals-integration.js",
    "entrainement/training-data-bootstrap.js","entrainement/training-data-bidding.js",
    "entrainement/training-data-play.js",
    "entrainement/training-bidding-presentation.js",
    # Keep this public URL for older clients; it is also the generator's source.
    "entrainement/training-data.js",
}
IMAGE_EXT={".png",".jpg",".jpeg",".gif",".webp",".svg",".ico"}
def safe_path(p):
    q=PurePosixPath(p)
    if not p or q.is_absolute() or '..' in q.parts or '\\' in p or str(q)!=p:
        raise ValueError("Unsafe path: "+p)
    return q
def local_url(url):
    u=urlsplit(url)
    if u.scheme or u.netloc or u.query or u.fragment:
        raise ValueError("Not a local catalogue URL: "+url)
    return str(safe_path(unquote(u.path.removeprefix('./'))))
def tracked(root):
    return set(subprocess.check_output(["git","ls-files","-z"],cwd=root)
               .decode("utf-8").rstrip("\0").split("\0"))
def mapping(root):
    paths=tracked(root)
    result={p:p for p in CORE|TRAINING|V55_RUNTIME}
    catalogue=json.loads((root/"catalogue.json").read_text(encoding="utf-8"))
    expected_pbn=set()
    for folder in catalogue["seances"]:
        for f in folder["fichiers"]:
            p=local_url(f["download_url"])
            if PurePosixPath(p).suffix.lower()!=".pbn" or PurePosixPath(p).parent.as_posix()!=folder["folder"]:
                raise ValueError("Unexpected PBN path: "+p)
            expected_pbn.add(p)
    actual_pbn={p for p in paths if PurePosixPath(p).suffix.lower()==".pbn"}
    if expected_pbn!=actual_pbn:
        raise ValueError("Catalogue PBN mismatch: "+str(expected_pbn^actual_pbn))
    expected_docs={local_url(f["url"]) for f in catalogue["images"]}
    actual_docs={p for p in paths if PurePosixPath(p).parent==PurePosixPath("Docs")
                 and PurePosixPath(p).suffix.lower() in IMAGE_EXT}
    if expected_docs!=actual_docs:
        raise ValueError("Catalogue images mismatch: "+str(expected_docs^actual_docs))
    for p in expected_pbn|expected_docs:
        result[p]=p
    for p in paths:
        q=PurePosixPath(p)
        if q.suffix.lower() in IMAGE_EXT and (q.parent==PurePosixPath("launch")
                or q.parent==PurePosixPath("entrainement/assets")):
            result[p]=p
    for dst,src in (LEGACY|PBN_LEGACY).items():
        if dst in result:
            raise ValueError("Alias conflicts with public source: "+dst)
        result[dst]=src
    for dst,src in result.items():
        safe_path(dst);safe_path(src)
        if src not in paths or not (root/src).is_file() or (root/src).is_symlink():
            raise ValueError("Missing or unsafe public source: "+src)
        if any(part.startswith('.') for part in PurePosixPath(dst).parts):
            raise ValueError("Hidden public source: "+dst)
    return result
def compile_quizz(root):
    """Keep the original script execution order without blocking script network requests."""
    source=(root/"quizz.html").read_text(encoding="utf-8")
    pattern=r'<script src="\./([^"?]+)(?:\?[^"]*)?"></script>'
    def inline(match):
        name=match.group(1)
        if name not in CORE|V55_RUNTIME or not name.endswith(".js"):
            raise ValueError("Unexpected quiz script: "+name)
        code=(root/name).read_text(encoding="utf-8")
        if re.search(r"</script",code,re.IGNORECASE):
            raise ValueError("Unsafe inline script: "+name)
        return "<script>\n"+code+"\n</script>"
    result,count=re.subn(pattern,inline,source)
    if count!=28:
        raise ValueError("Unexpected number of quiz dependencies: "+str(count))
    return result.encode("utf-8")

def compile_v55(root, *, packed=True):
    source=root/'v55-src'
    parts=json.loads((source/'assembly.json').read_text(encoding='utf-8'))
    chunks=[]
    for part in parts:
        if isinstance(part,str):
            chunks.append(part)
        elif 'unpacked' in part:
            if not packed:
                chunks.append(part['unpacked'])
        else:
            name=safe_path(part['file'])
            data=(source/name).read_bytes()
            if hashlib.sha256(data).hexdigest()!=part['sha256']:
                raise ValueError('V55 source integrity failure: '+str(name))
            chunks.append(data.decode('utf-8'))
    result=''.join(chunks)
    engine=(root/'qpjb-fixed-engine-v55.js').read_bytes()
    sri=base64.b64encode(hashlib.sha256(engine).digest()).decode('ascii')
    if result.count('integrity="sha256-'+sri+'"')!=1:
        raise ValueError('V55 engine integrity failure')
    return pack_v55(result) if packed else result.encode('utf-8')


def pack_v55(html):
    """Lossless gzip of the contiguous V55 runtime, including historical data.

    Keep JSON and JS sources byte-for-byte, execute classic scripts in their
    original order (including the SRI-protected engine). No extra data request
    or change to localStorage keys; the service worker caches the same URL.
    """
    start = html.index('<script id="training-data" type="application/json">')
    end = html.rindex('</body></html>')
    original = html[start:end]
    pattern = r'<script([^>]*)>([\s\S]*?)</script>'
    matches = list(re.finditer(pattern, original))
    if len(matches) != 31 or re.sub(pattern, '', original).strip():
        raise ValueError('Unexpected V55 runtime script layout')
    payload = []
    for match in matches:
        attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', match[1]))
        if set(attrs) - {'id', 'type', 'src', 'integrity'}:
            raise ValueError('Unsupported V55 runtime attribute')
        if ''.join(' '+k+'="'+v+'"' for k,v in attrs.items()) != match[1]:
            raise ValueError('Unrecognised V55 script attribute syntax')
        payload.append([attrs, match[2]])
    data = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    compressed = gzip.compress(data, compresslevel=9, mtime=0)
    if json.loads(gzip.decompress(compressed)) != payload:
        raise ValueError('V55 gzip round-trip failed')
    encoded = base64.b64encode(compressed).decode('ascii')
    boot = """<style>html.qpjb-fixed-boot body{visibility:hidden}html.qpjb-fixed-boot:after{content:'Chargement du parcours…';position:fixed;inset:0;display:grid;place-items:center;color:#e5d4f4;font:600 14px system-ui;pointer-events:none}html.qpjb-fixed-boot{overflow:hidden!important}</style><script>document.documentElement.classList.add('qpjb-fixed-boot')</script>"""
    loader = """<script>(async()=>{
      const marker=document.getElementById('qpjb-packed-runtime');
      try {
        let bytes;
        if(typeof Uint8Array.fromBase64==='function')bytes=Uint8Array.fromBase64(marker.textContent);
        else{const binary=atob(marker.textContent);bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);}
        const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        const scripts=JSON.parse(await new Response(stream).text());
        for(const [attrs,source] of scripts){
          const node=document.createElement('script');
          for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
          node.textContent=source;
          if(attrs.src){await new Promise((ok,fail)=>{node.onload=ok;node.onerror=()=>fail(new Error(attrs.src));marker.before(node)});}
          else marker.before(node);
        }
        if(!window.QPJBFixedPilot)throw new Error('Initialisation V55 incomplète');
        marker.remove();document.documentElement.classList.remove('qpjb-fixed-boot');
        performance.mark('qpjb-v55-ready');
        if(parent!==window)parent.postMessage({type:'qpjb-quizz-ready'},location.origin);
      }catch(error){
        console.error('QPJB V55 runtime',error);
        document.documentElement.classList.remove('qpjb-fixed-boot');
        const box=document.createElement('section');box.setAttribute('role','alert');
        box.style.cssText='max-width:520px;margin:2rem auto;padding:1rem';
        box.textContent='Impossible de charger le parcours. Tes sauvegardes sont intactes. Réessaie avec un navigateur récent.';
        const retry=document.createElement('button');retry.textContent='Réessayer';retry.onclick=()=>location.reload();box.append(retry);
        document.body.replaceChildren(box);
      }
    })()</script>"""
    result=html[:start]+'<script type="application/octet-stream" id="qpjb-packed-runtime">'+encoded+'</script>'+loader+html[end:]
    result=result.replace('</head>',boot+'</head>',1).encode('utf-8')
    before=len(html.encode('utf-8'))
    if len(result)>before*.4:
        raise ValueError('V55 packed size regression')
    print(f'V55_PACKED: {before} -> {len(result)} bytes; full runtime round-trip verified')
    return result

def build_thumbnails(root, out):
    """Generate only content-addressed derivatives of the verified public documents."""
    from PIL import Image, ImageOps
    catalogue = json.loads((root / "catalogue.json").read_text(encoding="utf-8"))
    generated = set()
    for entry in catalogue["images"]:
        if "thumb" not in entry:
            continue
        source = root / local_url(entry["url"])
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        relative = local_url(entry["thumb"])
        if relative != "media/thumbs/v1-" + digest + ".webp":
            raise ValueError("Invalid thumbnail identity: " + relative)
        target = out / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        if relative not in generated:
            with Image.open(source) as image:
                # Match object-fit:cover and preserve the original document for zoom.
                thumb = ImageOps.fit(ImageOps.exif_transpose(image).convert("RGB"),
                                     (270, 270), Image.Resampling.LANCZOS)
                thumb.save(target, "WEBP", quality=83, method=6)
            generated.add(relative)
    print("DOCUMENT_THUMBS:", len(generated), "files;",
          sum((out / p).stat().st_size for p in generated), "bytes")
    return generated

def build_splash(root, out):
    """Precompute the original browser canvas operation, including its centering."""
    from PIL import Image
    with Image.open(root / "QPJB App.png") as original:
        ratio = min(1, 700 / max(original.size))
        w, h = (max(1, int(n * ratio + .5)) for n in original.size)
        image = original.convert("RGB").resize((w,h), Image.Resampling.BILINEAR)
    bg = image.getpixel((0,0))
    fg = (94,37,157)
    if any(a == b for a,b in zip(bg,fg)):
        raise ValueError("Invalid splash source background")
    alpha = Image.new("L", (w,h))
    values = []
    for pixel in image.getdata():
        a = max(0, min(1, sum((b-p)/(b-f) for b,p,f in zip(bg,pixel,fg))/3))
        values.append(0 if a < .015 else int(a*255+.5))
    alpha.putdata(values)
    bounds = alpha.point(lambda a: 255 if a >= 105 else 0).getbbox()
    if not bounds:
        raise ValueError("Empty splash logo")
    x0,y0,x1,y1 = bounds
    def layer(color):
        rgba = Image.new("RGBA", (w,h), (*color,255))
        rgba.putalpha(alpha)
        buffer = io.BytesIO()
        rgba.save(buffer,"PNG",optimize=True)
        return "data:image/png;base64,"+base64.b64encode(buffer.getvalue()).decode("ascii")
    payload = {
        "background": list(bg), "x": round((w-x0-x1+1)/(2*w)*100,2),
        "y": round((h-y0-y1+1)/(2*h)*100,2),
        "purple": layer(fg), "blue": layer((91,147,210))
    }
    source = (root / "QPJB App.png").read_bytes()
    blob = hashlib.sha1(f"blob {len(source)}\0".encode()+source).hexdigest()
    relative = "media/splash/v1-" + blob + ".js"
    if "./"+relative not in (root/"index.html").read_text(encoding="utf-8"):
        raise ValueError("Update the versioned splash path in index.html for the new source")
    target = out / relative
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text("window.QPJB_SPLASH_V1="+json.dumps(payload,separators=(",",":"))+";\n",encoding="ascii")
    print("SPLASH_PRECOMPUTED:",target.stat().st_size,"bytes; background",bg,"offsets",payload["x"],payload["y"])
    return {relative}

def stamp_runtime_worker(out):
    """Namespace exact mutable runtime bytes; document/media identities stay separate."""
    worker=out/'service-worker.js'
    original=worker.read_bytes()
    # Do not let a catalogue-only revision force a re-download of the app.
    paths=(CORE|TRAINING|V55_RUNTIME)-{'service-worker.js','site-version.json','catalogue.json','config.json'}
    paths |= {p.relative_to(out).as_posix() for p in (out/'entrainement/assets').glob('*.webp')}
    manifest={p:hashlib.sha256((out/p).read_bytes()).hexdigest() for p in sorted(paths)}
    encoded=json.dumps(manifest,sort_keys=True,separators=(',',':'),ensure_ascii=True).encode()
    revision=hashlib.sha256(original+b'\0'+encoded).hexdigest()
    a=b"const CACHE = 'qpjb-v133-runtime-source';"
    b=b'const RUNTIME_HASHES = null;'
    if original.count(a)!=1 or original.count(b)!=1:
        raise ValueError('Missing unique runtime worker markers')
    worker.write_bytes(original.replace(a,("const CACHE = 'qpjb-v133-runtime-"+revision+"';").encode()).replace(b,b'const RUNTIME_HASHES = '+encoded+b';'))
    version_file=out/'site-version.json'
    version=json.loads(version_file.read_text(encoding='utf-8'))
    version['runtime']=revision
    version_file.write_text(json.dumps(version,separators=(',',':'))+'\n',encoding='utf-8')
    print('RUNTIME_CACHE:',revision,len(manifest),'resources')
    return revision

def build(root,out):
    root=root.resolve();out=out.resolve()
    if out==root or out in root.parents or out.exists():
        raise ValueError("Output must be a new directory outside the source root or a new subdirectory")
    files=mapping(root)
    out.mkdir(parents=True)
    for dst,src in sorted(files.items()):
        target=out/dst
        target.parent.mkdir(parents=True,exist_ok=True)
        if dst=="quizz.html":
            target.write_bytes(compile_quizz(root))
        elif dst=="quizz-parcours-fixe-preview.html":
            target.write_bytes(compile_v55(root))
        else:
            shutil.copyfile(root/src,target)
    stamp_runtime_worker(out)
    generated = build_thumbnails(root, out) | build_splash(root, out)
    # Generate DUP files from the same catalogue and exact verified PBN sources.
    dup = runpy.run_path(str(root / "scripts/build_dup.py"))
    generated |= dup["build"](root, out)
    dup["verify"](root, out)
    (out/".nojekyll").touch()
    count=len(files)+len(generated)+1
    size=sum(p.stat().st_size for p in out.rglob("*") if p.is_file())
    print(f"PUBLIC_SITE: {count} files, {size} bytes; {len(LEGACY)+len(PBN_LEGACY)} historical URL aliases")
    return files
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args()
    build(ROOT,args.output)



