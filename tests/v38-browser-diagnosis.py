"""Diagnostic only: execute the full unchanged native browser recipe, collecting
all five-session snapshot discrepancies rather than stopping at the first one.
The historical snapshot remains a strict failure at the end. Any other
assertion fails immediately. Never overwrite ROWS or change runtime state.
"""
import json
import sys
from pathlib import Path
src=Path(__file__).with_name("v37-browser.py").read_text()
anchor="            assert metrics(p,ids)==list(ROWS[mode][n-1]),(mode,n,metrics(p,ids))"
assert src.count(anchor)==1
replacement="""            actual=metrics(p,ids)
            expected=list(ROWS[mode][n-1])
            cards=p.evaluate("ids=>ids.map(id=>({id,difficulty:QPJBPilotV17.getCard(id).difficulty,concept:QPJBPrerequis.byId[id].concept}))",ids)
            row={"mode":mode,"lesson":n,"expected":expected,"actual":actual,"cards":cards,"pace":pace(p)}
            snapshots.append(row)
            print("BUTTON_SNAPSHOT "+json.dumps(row,ensure_ascii=False),flush=True)
            if actual!=expected:
                discrepancies.append(row)
"""
src=src.replace(anchor,replacement)
snapshots=[]
discrepancies=[]
try:
    exec(compile(src,"v37-browser.py","exec"),globals())
finally:
    print("BUTTON_DIAGNOSIS "+json.dumps({"rows":snapshots,"discrepancies":discrepancies},ensure_ascii=False),flush=True)
assert not discrepancies,("Historical snapshot mismatches (all collected)",[(r["mode"],r["lesson"],r["expected"],r["actual"]) for r in discrepancies])
