#!/usr/bin/env python3
"""Presence reconciliation, not a classification of pedagogical correctness."""
import collections as C
import json
import pathlib
import sys
PROFILES = {'perfect','nearperfect','good85','medium70','weak50','buttons','reviewerror','assisted'}
findings = json.loads(pathlib.Path(sys.argv[1]).read_text())
assert len(findings) == 733 and len({f['findingRef'] for f in findings}) == 733

def trajectories(root):
    runs = {}
    for path in pathlib.Path(root).rglob('*.json'):
        r = json.loads(path.read_text())
        profile = r['profile']
        assert profile in PROFILES and profile not in runs and r['seed'] == 11 and r['limit'] == 65 and r['mode'] == 'candidate'
        assert len(r['rows']) == 78 and r['checks'] == 78
        ordinary = {row['n']:row['questions'] for row in r['rows'] if not row['review']}
        assert set(ordinary) == set(range(1,66))
        assert all(len(qs)==10 and len({q['id'] for q in qs})==10 for qs in ordinary.values())
        runs[profile] = ordinary
    assert set(runs) == PROFILES
    return runs

before, after = map(trajectories, sys.argv[2:4])
counts = C.defaultdict(C.Counter)
rows = []
for f in findings:
    profile = f['profile'].split(' / ')[0]
    course, card = f['course'], f['id']
    a = [i+1 for i,q in enumerate(before[profile][course]) if q['id']==card]
    b = [i+1 for i,q in enumerate(after[profile][course]) if q['id']==card]
    transition = f'{int(bool(a))}->{int(bool(b))}'
    counts[f['category']][transition] += 1
    rows.append({'ref':f['findingRef'],'category':f['category'],'course':course,'profile':profile,'id':card,'beforePosition':a,'afterPosition':b,'protected':f['protected']})
print(json.dumps({'warning':'Presence or displacement is not proof of persistence or resolution; coverage and ordering findings refer to a wider context than their anchor ID.', 'total':len(rows),'categories':{k:dict(v) for k,v in sorted(counts.items())},'findings':rows},ensure_ascii=False,indent=2))
