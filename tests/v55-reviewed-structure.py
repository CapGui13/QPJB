import json,runpy,tempfile
from pathlib import Path
p=Path(__file__).resolve().parents[1]
compare=runpy.run_path(str(p/'scripts/v55-reviewed-structure.py'))['compare']
storage_hashes=runpy.run_path(str(p/'scripts/v55-reviewed-structure.py'))['storage_hashes']
def make(root,manifest,rows,packed=b"packed"):
    root.mkdir(exist_ok=True)
    (root/'manifest.json').write_text(json.dumps(manifest))
    (root/'storage-expressions.json').write_text(json.dumps(rows))
    (root/'v55-packed.html').write_bytes(packed)
    (root/'v55-unpacked.html').write_bytes(b"same")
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
    make(b,{'index.html':'new','quizz.html':'unchanged'},same)
    assert compare(a,b,allowed,'trusted')['public']==1
    rejects(lambda:compare(a,b,allowed,'stale'))
    make(b,{'index.html':'new','quizz.html':'changed'},same)
    rejects(lambda:compare(a,b,allowed,'trusted'))
    make(b,{'index.html':'new','quizz.html':'unchanged'},{'index.html':[{'line':25,'expression':'localStorage.clear()'}]})
    rejects(lambda:compare(a,b,allowed,'trusted'))
    make(b,{'index.html':'new','quizz.html':'unchanged'},same,b'altered')
    rejects(lambda:compare(a,b,allowed,'trusted'))
print('V55_REVIEWED_GATE_PASS')
