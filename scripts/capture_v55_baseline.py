"""Capture the immutable V55 refactoring baseline; no application writes."""
import hashlib, json, re, sys, runpy
from pathlib import Path
root=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve()
out.mkdir(parents=True,exist_ok=False)
builder=runpy.run_path(str(root/'scripts/build_public_site.py'))
builder['build'](root,out/'public')
def digest(data): return hashlib.sha256(data).hexdigest()
manifest={p.relative_to(out/'public').as_posix():digest(p.read_bytes()) for p in sorted((out/'public').rglob('*')) if p.is_file()}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2,sort_keys=True)+'\n')
raw=builder['compile_v55'](root,packed=False)
packed=builder['compile_v55'](root)
assert packed==(out/'public/quizz-parcours-fixe-preview.html').read_bytes()
(out/'v55-unpacked.html').write_bytes(raw)
(out/'v55-packed.html').write_bytes(packed)
# Inventory source expressions, not merely literal keys: dynamic keys and wrappers matter.
inventory={}
pattern=re.compile(r'localStorage|sessionStorage|testStorage|qpjb-preview-v55:|fixedRevealKey')
for p in sorted((out/'public').rglob('*')):
    if p.suffix not in ('.html','.js'): continue
    source=raw.decode() if p.name=='quizz-parcours-fixe-preview.html' else p.read_text(encoding='utf-8')
    matches=[]
    for n,line in enumerate(source.splitlines(),1):
        for m in pattern.finditer(line):
            matches.append({'line':n,'expression':line[max(0,m.start()-100):m.end()+180]})
    if matches: inventory[p.relative_to(out/'public').as_posix()]=matches
(out/'storage-expressions.json').write_text(json.dumps(inventory,ensure_ascii=False,indent=2)+'\n')
print('BASELINE',len(manifest),'files',len(inventory),'storage-bearing files',digest(raw),digest(packed))
