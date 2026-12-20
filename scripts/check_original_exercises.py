#!/usr/bin/env python3
"""Check that the public original-exercise corpus and classifications remain intact."""
import json
import re
from pathlib import Path

root=Path(__file__).resolve().parents[1]
data=(root/"entrainement/training-originals-data.js").read_text(encoding="utf-8")
match=re.fullmatch(r"(?s).*?const QPJB_ORIGINALS=(\[.*\]);\s*",data)
if not match:
    raise SystemExit("Cannot locate original exercises payload")
items=json.loads(match.group(1))
ids=[x["id"] for x in items]
assert len(items)==139, f"Expected 139 exercises, got {len(items)}"
assert len(ids)==len(set(ids)), "Duplicate original exercise IDs"
counts={category:sum(x["category"]==category for x in items) for category in ("encheres","jeu_carte","entame","flanc")}
assert counts["encheres"]==92, f"Expected 92 bidding exercises, got {counts}"
assert counts=={"encheres":92,"jeu_carte":27,"entame":17,"flanc":3}, f"Unexpected categories: {counts}"
integration=(root/"entrainement/training-originals-integration.js").read_text(encoding="utf-8")
m=re.search(r"const ORIGINAL_TRAINING_THEMES\s*=\s*(\{.*?\});",integration,re.S)
assert m, "Original themes mapping missing"
themes=json.loads(m.group(1))
assert set(themes)==set(ids), f"Theme mapping differs from corpus: missing={len(set(ids)-set(themes))}, extra={len(set(themes)-set(ids))}"
for x in items:
    assert x.get("solution"), f"Missing solution for {x['id']}"
print(f"ORIGINAL_EXERCISES: {len(items)} verified; {counts}; unique IDs, solutions and themes intact")
