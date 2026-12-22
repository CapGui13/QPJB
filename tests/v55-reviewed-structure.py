import hashlib,json,runpy,tempfile
from pathlib import Path
p=Path(__file__).resolve().parents[1]
compare=runpy.run_path(str(p/'scripts/v55-reviewed-structure.py'))['compare']
def sha(b):return hashlib.sha256(b).hexdigest()
v55_public='quizz-parcours-fixe-preview.html'
def make(root,manifest,rows,packed=b"packed",unpacked=b"same"):
    root.mkdir(exist_ok=True)
    (root/'manifest.json').write_text(json.dumps({**manifest,v55_public:sha(packed)}))
    (root/'storage-expressions.json').write_text(json.dumps(rows))
    (root/'v55-packed.html').write_bytes(packed)
    (root/'v55-unpacked.html').write_bytes(unpacked)
def rejects(fn):
    try:fn()
    except AssertionError:return
    raise AssertionError("Unexpected structural acceptance")
with tempfile.TemporaryDirectory() as d:
    a,b=Path(d)/'a',Path(d)/'b'
    baseline={'index.html':'old','quizz.html':'unchanged'}
    old={'index.html':[{'line':10,'expression':'localStorage.getItem("progress")'}]}
    same={'index.html':[{'line':25,'expression':'localStorage.getItem("progress")'}]}
    allowed={'base':'trusted','publicChanges':{'index.html':{'before':'old','after':'new'}},'storageChanges':{}}
    make(a,baseline,old);make(b,baseline,same)
    assert compare(a,b,allowed,'trusted')['public']==0
    modified={'index.html':'new','quizz.html':'unchanged'}
    make(b,modified,same)
    assert compare(a,b,allowed,'trusted')['public']==1
    rejects(lambda:compare(a,b,allowed,'stale'))
    make(b,{'index.html':'new','quizz.html':'changed'},same)
    rejects(lambda:compare(a,b,allowed,'trusted'))
    make(b,modified,{'index.html':[{'line':25,'expression':'localStorage.clear()'}]})
    rejects(lambda:compare(a,b,allowed,'trusted'))
    make(b,modified,same,b'altered')
    rejects(lambda:compare(a,b,allowed,'trusted'))
    make(b,modified,same,b'packed',b'altered')
    rejects(lambda:compare(a,b,allowed,'trusted'))
    # Both independently reviewed V55 forms must match exactly, and the packed
    # form must match the public archive. Storage expressions stay protected.
    pair_p={'before':sha(b'packed'),'after':sha(b'new packed')}
    pair_u={'before':sha(b'same'),'after':sha(b'new unpacked')}
    approved={**allowed,'publicChanges':{**allowed['publicChanges'],v55_public:pair_p},
              'v55Changes':{'v55-packed.html':pair_p,'v55-unpacked.html':pair_u}}
    make(b,modified,same,b'new packed',b'new unpacked')
    assert compare(a,b,approved,'trusted')=={'public':2,'storage':0,'v55':2,'base':'trusted'}
    rejects(lambda:compare(a,b,{**approved,'v55Changes':{'v55-packed.html':pair_p}},'trusted'))
    rejects(lambda:compare(a,b,{**approved,'v55Changes':{'v55-packed.html':pair_p,'v55-unpacked.html':{**pair_u,'before':sha(b'other old')}}},'trusted'))
    rejects(lambda:compare(a,b,approved,'stale'))
    make(b,modified,same,b'new packed',b'other unpacked')
    rejects(lambda:compare(a,b,approved,'trusted'))
    make(b,modified,same,b'other packed',b'new unpacked')
    rejects(lambda:compare(a,b,approved,'trusted'))
    make(b,modified,{'index.html':[{'line':25,'expression':'localStorage.clear()'}]},b'new packed',b'new unpacked')
    rejects(lambda:compare(a,b,approved,'trusted'))
    make(b,modified,same,b'new packed',b'new unpacked')
    manifest=json.loads((b/'manifest.json').read_text())
    manifest[v55_public]=sha(b'fake public packed')
    (b/'manifest.json').write_text(json.dumps(manifest))
    rejects(lambda:compare(a,b,approved,'trusted'))
    # A missing approved change also fails when the overall candidate changes.
    make(b,modified,same)
    rejects(lambda:compare(a,b,approved,'trusted'))
print('V55_REVIEWED_GATE_PASS')
