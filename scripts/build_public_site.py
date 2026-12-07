#!/usr/bin/env python3
"""Build a Pages directory from an explicit set of public resources.
The input must be the verified checkout, with its generated catalogue.
Do not copy the source repository or development directories wholesale.
"""
import argparse
import base64
import hashlib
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
CORE={
    "index.html","quizz.html","quizz-parcours.js","quizz-editorial-s1.js","quizz-prerequis.js","quizz-revisions-v17.js","quizz-auction-notes-v17.js","quizz-session-plan.js","quizz-pedagogie-initiation.js","quizz-pedagogie-intermediaire.js","quizz-pedagogie-avancee.js","parcours-recommandations.js","quizz-apprentissage-concepts.js","quizz-diagnostic-erreurs.js","quizz-remediation.js","quizz-professeur.js",
    "quizz-durable-m1-adaptation.js","quizz-durable-m1-guard.js","quizz-durable-m2-data.js","quizz-durable-m2-remediation.js","quizz-durable-m3-maitrise.js","quizz-durable-m4-transfert.js","quizz-durable-m5-lecons.js","quizz-durable-integration.js","quizz-coherence-m3-prerequis.js","quizz-coherence-m2-ordre.js","quizz-coherence-m5-study.js","quizz-coherence-study-ui.js",
    "service-worker.js","site-update.js","qpjb-design-tokens.css","qpjb-bridge-ui.css",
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
    *{f"audit/v55-preview/parts/{i:02}.txt" for i in range(14)},
}
TRAINING={
    "entrainement/index.html","entrainement/qp-training-corrige.html","entrainement/originaux.html",
    "entrainement/training-core.css","entrainement/training-integrated.css",
    "entrainement/training-originals.css","entrainement/training-app.js",
    "entrainement/training-originals.js","entrainement/training-originals-data.js",
    "entrainement/training-data-bootstrap.js","entrainement/training-data-bidding.js",
    "entrainement/training-data-play.js",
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
    for dst,src in LEGACY.items():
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
def compile_v55(root):
    """Assemble the validated candidate at build time, never in the browser."""
    raw=b"".join((root/f"audit/v55-preview/parts/{i:02}.txt").read_bytes() for i in range(14))
    expected="2f8d7f1770ee9c48d406479ec85213c33ca1d97e561994ef8bc1c1c5181c605e"
    if len(raw)!=12443538 or hashlib.sha256(raw).hexdigest()!=expected:
        raise ValueError("V55 reference payload integrity failure")
    html=raw.decode("utf-8")
    a=html.index("function createFixedEngine(program, cards) {")
    b=html.index("const fixedData=JSON.parse(document.getElementById('fixed-data').textContent);",a)
    script=html.rindex("<script>",0,a)
    if "</script>" in html[script:a]:
        raise ValueError("Unexpected V55 script boundary")
    engine=html[a:b].encode("utf-8")
    if engine!=(root/"qpjb-fixed-engine-v55.js").read_bytes():
        raise ValueError("V55 engine integrity failure")
    sri=base64.b64encode(hashlib.sha256(engine).digest()).decode("ascii")
    tag=f'<script src="./qpjb-fixed-engine-v55.js?v=55-fast1" integrity="sha256-{sri}"></script>\n'
    modular=html[:script]+tag+html[script:a]+html[b:]
    end=modular.rindex("</body></html>")
    if modular[end+len("</body></html>"):].strip():
        raise ValueError("Unexpected V55 document ending")
    nav='<script src="./qpjb-fixed-nav-v55.js?v=55-fast1"></script>'
    result=modular[:end]+nav+modular[end:]
    # Reversibility: only the verified externalisation and navigation tag differ.
    inverse=result.replace(nav,"",1).replace(tag,"",1)
    inverse=inverse[:a]+engine.decode("utf-8")+inverse[a:]
    if inverse.encode("utf-8")!=raw:
        raise ValueError("V55 compilation changed reference content")
    # Explicit UI-only correction after verifying the pristine reference and reversible extraction.
    old_parser="function normalizeBid(input){\n const raw=String(input||'').trim();if(!raw)return null;\n const value=raw.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/œ/gi,'oe').toUpperCase().replace(/[\\s.'’_\\-]/g,'');\n if(['P','PAS','PASS','PASSE'].includes(value))return 'Passe';\n if(['X','DBL','DOUBLE','CONTRE','CTRE'].includes(value))return 'Contre';\n if(['XX','RDBL','REDOUBLE','SURCONTRE'].includes(value))return 'Surcontre';\n const m=value.match(/^([1-7])(.+)$/);if(!m)return null;\n const aliases={'♣':'♣',T:'♣',TREFLE:'♣',TREFLES:'♣',CLUB:'♣',CLUBS:'♣','♦':'♦',K:'♦',D:'♦',CARREAU:'♦',CARREAUX:'♦',DIAMOND:'♦',DIAMONDS:'♦','♥':'♥',C:'♥',H:'♥',COEUR:'♥',COEURS:'♥',HEART:'♥',HEARTS:'♥','♠':'♠',P:'♠',S:'♠',PIQUE:'♠',PIQUES:'♠',SPADE:'♠',SPADES:'♠',SA:'SA',NT:'SA',SANSATOUT:'SA',SANSATOUTS:'SA',NOTRUMP:'SA'};\n const suit=aliases[m[2]];return suit?m[1]+suit:null;\n}\n"
    french_parser="function normalizeBid(input){\n const raw=String(input||'').trim();if(!raw)return null;\n const value=raw.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/œ/gi,'oe').toUpperCase().replace(/[\\s.'’_\\-]/g,'');\n if(['P','PAS','PASSE'].includes(value))return 'Passe';\n if(['X','CONTRE','CTRE'].includes(value))return 'Contre';\n if(['XX','SURCONTRE'].includes(value))return 'Surcontre';\n const m=value.match(/^([1-7])(.+)$/);if(!m)return null;\n const aliases={'♣':'♣',T:'♣',TREFLE:'♣',TREFLES:'♣','♦':'♦',K:'♦',CARREAU:'♦',CARREAUX:'♦','♥':'♥',C:'♥',COEUR:'♥',COEURS:'♥','♠':'♠',P:'♠',PIQUE:'♠',PIQUES:'♠',SA:'SA',SANSATOUT:'SA',SANSATOUTS:'SA'};\n const suit=aliases[m[2]];return suit?m[1]+suit:null;\n}\n"
    if result.count(old_parser)!=1:
        raise ValueError("Unexpected V55 keyboard parser")
    result=result.replace(old_parser,french_parser,1)
    return result.encode("utf-8")

def build(root,out):
    root=root.resolve();out=out.resolve()
    if out==root or out in root.parents or out.exists():
        raise ValueError("Output must be a new directory outside the source root or a new subdirectory")
    files=mapping(root)
    out.mkdir(parents=True)
    for dst,src in sorted(files.items()):
        target=out/dst
        target.parent.mkdir(parents=True,exist_ok=True)
        if dst=="quizz-parcours-fixe-preview.html":
            target.write_bytes(compile_v55(root))
        else:
            shutil.copyfile(root/src,target)
    (out/".nojekyll").touch()
    count=len(files)+1
    size=sum(p.stat().st_size for p in out.rglob("*") if p.is_file())
    print(f"PUBLIC_SITE: {count} files, {size} bytes; {len(LEGACY)} historical URL aliases")
    return files
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args()
    build(ROOT,args.output)
