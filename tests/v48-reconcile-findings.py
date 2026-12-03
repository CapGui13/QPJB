#!/usr/bin/env python3
"""Compare audited relevance finding presence against V47/V48 result archives.
Presence is not a verdict of pedagogical correctness; position is ignored.
Usage: python tests/v48-reconcile-findings.py consolidation.zip v48-relevance-*.zip > receipt.json
"""
import collections
import json
import sys
import zipfile

PROFILES = {'perfect','nearperfect','good85','medium70','weak50','buttons','reviewerror','assisted'}


def load_archive(path, member=None):
    with zipfile.ZipFile(path) as archive:
        names = [name for name in archive.namelist() if name.endswith('.json')]
        if member is None:
            if len(names) != 1:
                raise ValueError(f'{path}: expected one result JSON, found {names}')
            member = names[0]
        return json.loads(archive.read(member))


def reconcile(findings, runs):
    expected = {(mode, profile) for mode in ('reference','candidate') for profile in PROFILES}
    decks = {}
    for run in runs:
        mode, profile = key = run['mode'], run['profile']
        if key not in expected or key in decks or run['seed'] != 11 or run['limit'] != 65:
            raise ValueError(f'invalid or duplicate trajectory: {key}')
        field = 'oldIds' if mode == 'reference' else 'ids'
        by_course = {row['course']: row[field] for row in run['comparisons']}
        if len(run['comparisons']) != 65 or set(by_course) != set(range(1,66)) or any(len(ids) != 10 or len(set(ids)) != 10 for ids in by_course.values()):
            raise ValueError(f'invalid course coverage: {key}')
        actual = {row['n']: [q['id'] for q in row['questions']] for row in run['rows'] if not row['review']}
        if actual != by_course:
            raise ValueError(f'actual trajectory mismatch: {key}')
        decks[key] = by_course
    if set(decks) != expected:
        raise ValueError(f'missing trajectories: {sorted(expected - set(decks))}')
    rows = []
    seen = set()
    for f in findings:
        if f['category'] != 'pertinence_rappels':
            continue
        ref, course, card = f['findingRef'], f['course'], f['id']
        profile = f['profile'].split(' / ')[0]
        if ref in seen or profile not in PROFILES or course not in range(1,66):
            raise ValueError(f'invalid finding: {ref}')
        seen.add(ref)
        before = card in decks['reference',profile][course]
        after = card in decks['candidate',profile][course]
        rows.append(dict(ref=ref, course=course, profile=profile, id=card, kind=f['kind'], before=before, after=after))
    if len(rows) != 165:
        raise ValueError(f'expected 165 relevance findings, got {len(rows)}')
    counts = collections.Counter(f'{int(r["before"])}->{int(r["after"])}' for r in rows)
    return dict(note='Presence of an audited ID at the same course/profile is not proof of persistence or resolution of its cause.', total=len(rows), transitions=dict(sorted(counts.items())), residualByCourse=dict(sorted(collections.Counter(r['course'] for r in rows if r['after']).items())), findings=rows)


if __name__ == '__main__':
    if len(sys.argv) != 18:
        raise SystemExit(__doc__)
    result = reconcile(load_archive(sys.argv[1], 'findings.json'), [load_archive(p) for p in sys.argv[2:]])
    print(json.dumps(result, ensure_ascii=False, indent=2))
