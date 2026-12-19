"""Inventory the original exercises without modifying their source or progress."""
import json
import re
from collections import Counter
from pathlib import Path
import unicodedata

ROOT = Path(__file__).resolve().parents[1] / "entrainement"
def load(name):
    raw = (ROOT / name).read_text(encoding="utf-8")
    return json.loads(raw[raw.index("=[")+1:raw.rindex("]")+1])

def norm(value):
    return re.sub(r"[^a-z0-9]+", "", unicodedata.normalize("NFKD", str(value)).lower())

originals = load("training-originals-data.js")
bidding = load("training-data-bidding.js")
play = load("training-data-play.js")
all_rows = originals + bidding + play
assert len(originals) == 139
assert len({x["id"] for x in all_rows}) == len(all_rows), "Duplicate storage ID"
assert Counter(x["category"] for x in originals) == {"encheres":92,"jeu_carte":22,"entame":22,"flanc":3}
for x in originals:
    assert x["prompt"].strip() and x["solution"].strip(), x["id"]
    assert x["situation"].strip() or x["contextSupplement"].strip(), x["id"]
    for field in ("shaSujet", "shaCorrige"):
        assert re.fullmatch(r"[a-f0-9]{64}", x[field]), (x["id"],field)
    matches = [y["id"] for y in bidding+play if norm(x["sourceId"]) == norm(y.get("sourceRef",""))]
    print(json.dumps({"id":x["id"],"category":x["category"],"prompt":x["prompt"],"solution":x["solution"],"source_matches":matches},ensure_ascii=False))
print("Inventory complete; source hashes are format-checked, not verified against PDFs.")
