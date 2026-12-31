"""Reproduce the exact audit on the pinned #769 base (path argument).
Editorial changes only: unchanged IDs, hands, indices and historical pick identity.
"""
import json,re,sys
from fractions import Fraction
from pathlib import Path
def load(path):
    s=Path(path).read_text().strip()
    assert s.startswith('D.play=') and s.endswith(';')
    return json.loads(s[7:-1])
old=load(sys.argv[1])
new=load(Path(__file__).resolve().parents[1]/'entrainement/training-data-play.js')
changed=set()
allowed={'options','prompt','explanation','playPretryHints'}
assert len(old)==len(new)==188
for a,b in zip(old,new):
    assert a['id']==b['id']
    delta={k for k in set(a)|set(b) if a.get(k)!=b.get(k)}
    if delta:
        assert delta<=allowed and a['exerciseFormat']=='carte_qcm'
        assert a['answerIndex']==b['answerIndex']
        assert len(a['options'])==len(b['options'])==4 and len(set(b['options']))==4
        changed.add(a['id'])
    assert a.keys()==b.keys()
def longest(rows):
    token=re.compile(r'^(?:[♠♥♦♣]\s*(?:10|[ARDV2-9])|(?:10|[ARDV2-9])\s*[♠♥♦♣]|Nord|Sud|Est|Ouest)$',re.I)
    q=[x for x in rows if len(x.get('options',[]))==4 and not all(token.fullmatch(o.strip()) for o in x['options'])]
    assert len(q)==48
    score=Fraction(0)
    unique=0
    for x in q:
        lens=list(map(len,x['options']));m=max(lens)
        if lens[x['answerIndex']]==m:
            score+=Fraction(1,lens.count(m))
            unique+=int(lens.count(m)==1)
    return score,unique
assert len(changed)==35
assert longest(old)==(Fraction(61,2),30)
assert longest(new)==(Fraction(41,2),19)
print('35 editorial changes / 48 prose QCM; longest-only',longest(old),'→',longest(new),'keys and source indices unchanged')
