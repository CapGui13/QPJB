"""Prove the published runtime identity is deterministic and change-sensitive."""
import hashlib
import json
import re
import runpy
import tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
builder=runpy.run_path(str(ROOT/'scripts/build_public_site.py'))
stamp=builder['stamp_runtime_worker']
files=(builder['CORE']|builder['TRAINING']|builder['V55_RUNTIME'])
source=(ROOT/'service-worker.js').read_bytes()

def make(out, runtime=b'old app', meta=b'old metadata'):
    out.mkdir()
    for name in files:
        p=out/name;p.parent.mkdir(parents=True,exist_ok=True)
        p.write_bytes(runtime if name=='entrainement/training-app.js' else meta if name in ('site-version.json','catalogue.json','config.json') else name.encode())
    (out/'service-worker.js').write_bytes(source)
    (out/'site-version.json').write_text(json.dumps({'revision':hashlib.sha1(meta).hexdigest()}))
    p=out/'entrainement/assets/JC-001.webp';p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b'asset')
    revision=stamp(out)
    worker=(out/'service-worker.js').read_text()
    expected=json.loads(re.search(r'^const RUNTIME_HASHES = (\{.*\});',worker,re.M).group(1))
    assert f"const CACHE = 'qpjb-v133-runtime-{revision}';" in worker
    assert json.loads((out/'site-version.json').read_text())['runtime']==revision
    assert set(expected)==files-{'service-worker.js','site-version.json','catalogue.json','config.json'}|{'entrainement/assets/JC-001.webp'}
    for f,digest in expected.items():assert digest==hashlib.sha256((out/f).read_bytes()).hexdigest(),f
    return revision,worker
with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)
    a,text=make(root/'a')
    b,other=make(root/'b',meta=b'new metadata only')
    c,changed=make(root/'c',runtime=b'changed app')
    assert a==b and text==other,'A metadata-only release must not discard the runtime cache'
    assert a!=c and text!=changed,'Different application bytes require a new cache namespace'
    assert (ROOT/'service-worker.js').read_bytes()==source,'Do not mutate source'
print('RUNTIME_CACHE_STAMP_PASS')
