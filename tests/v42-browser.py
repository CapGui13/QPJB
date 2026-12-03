"""V42 native browser receipt. Preserve V37 UI/storage/migration assertions;
check the live candidate's actual trajectory independently of frozen V37 decks.
Longitudinal difficulty efficacy is measured separately, not waived.
"""
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL, OLD_URL, ENGINE = sys.argv[1:4]
assert ENGINE in ("chromium", "webkit")
KEY = "qpjb-sef-parcours-v22"
observations = {}

def state(page):
    return page.evaluate("QPJBPilotV17.getState()")

def active(page):
    s = state(page)
    return s["reviewActive"] or s["course"]["active"]

def fresh(browser, url=URL, migrated=None):
    ctx = browser.new_context(reduced_motion="reduce", viewport={"width":1280,"height":900}, accept_downloads=True)
    if migrated is not None:
        ctx.add_init_script(script="if(location.origin === "+json.dumps(url.split("/QPJB/")[0])+" && !localStorage.getItem("+json.dumps(KEY)+")) localStorage.setItem("+json.dumps(KEY)+","+json.dumps(migrated)+");")
    p = ctx.new_page()
    errors=[]
    p.on("pageerror", lambda e: errors.append(e.stack or str(e)))
    p.on("dialog", lambda d: (errors.append(d.message), d.dismiss()))
    p.goto(url, wait_until="domcontentloaded")
    ready(p)
    return ctx,p,errors

def ready(p):
    p.wait_for_function("window.QPJBPilotV17 && document.getElementById('parcours-start')")
    expect(p.locator("#parcours-start")).to_be_enabled()

def start(p):
    p.locator("#parcours-start").click()
    expect(p.locator("#question-heading")).to_be_visible()
    assert active(p)

def answer(p, wrong=False):
    a=active(p)
    i=a["index"]
    q=p.evaluate("id=>QPJBPilotV17.getCard(id)", a["ids"][i])
    assert q["id"]==a["ids"][i]
    expect(p.locator("#step")).to_contain_text(f"{i+1} / 10")
    free=p.locator("#free-answer")
    expect(free).to_be_editable()
    if wrong:
        bad=next(c for c in q["choices"] if c!=q["answer"])
        free.fill(bad);free.press("Enter")
        expect(p.locator("#answers")).to_be_visible()
        p.get_by_role("button", name=re.compile(r"^Proposition \d+ : "+re.escape(bad)+r"$")).click()
    else:
        free.fill(q["answer"]);free.press("Enter")
    expect(p.locator("#answer-feedback")).to_be_visible()
    expect(p.locator('[aria-labelledby="feedback-explanation-heading"]')).to_contain_text(q["explain"])
    a=active(p)["answers"]
    r=a[i] if isinstance(a,list) else a[str(i)]
    assert r["result"]==("wrong" if wrong else "correct")
    assert bool(r["assisted"])==wrong
    return q

def next_q(p, keyboard=False):
    if keyboard:
        p.locator("#answer-feedback").focus()
        p.keyboard.press("Enter")
    else:
        p.locator("#next").click()

def reload_resume(p):
    before=active(p)
    assert before
    p.reload(wait_until="domcontentloaded");ready(p);start(p)
    after=active(p)
    for k in ("ids","answers","index"):
        assert before[k]==after[k],k

def block(p, wrong_count=0, resume=False):
    ids=active(p)["ids"]
    assert len(ids)==len(set(ids))==10
    for i in range(active(p)["index"],10):
        q=answer(p,i<wrong_count)
        assert q["id"]==ids[i]
        next_q(p,keyboard=i==0)
        if resume and i==2:
            reload_resume(p)
    expect(p.locator("#session-summary-title")).to_be_visible()
    return ids

def pace(p):
    return p.evaluate("QPJBParcours.difficultyPace(QPJBPilotV17.getState().course)")

def feedback(p, choice, requested=None, effective=None):
    n=state(p)["course"]["completed"]
    expected=p.evaluate(r"""choice=>{
      const s=QPJBPilotV17.getState();
      const raw=JSON.parse(document.getElementById('training-data').textContent).exercises;
      const ex=QPJBRevisionsV17.prepare(QPJBEditorialS1.prepare(raw,QPJBPrerequis),QPJBPrerequis.byId);
      const source=Array.from(document.scripts).map(x=>x.textContent).find(x=>x.includes('function coherenceOptions()'));
      const match=source?.match(/function coherenceOptions\(\)\{[\s\S]*?\n\}/);
      if(!match)throw Error('Missing actual UI option source');
      const options=(0,eval)('('+match[0]+')()');
      const api=QPJBRevisionsV17.create(QPJBParcours,ex,QPJBPrerequis.byId,options);
      const copy=api.load(JSON.stringify(s));
      if(!QPJBParcours.adjustDifficulty(copy.course,choice))throw Error('Rejected independent vote');
      return {ids:api.start(copy).map(q=>q.id),review:!!copy.reviewActive};
    }""",choice)
    p.locator(f'[data-difficulty-feedback="{choice}"]').click()
    expect(p.locator("#question-heading")).to_be_visible()
    s=state(p)
    assert active(p)["ids"]==expected["ids"], ("UI/native selection mismatch",n,choice)
    assert bool(s["reviewActive"])==expected["review"], ("UI/native review mismatch",n,choice)
    votes=[v for v in s["course"]["difficultyFeedback"] if v["session"]==n]
    assert len(votes)==1 and votes[0]["choice"]==choice,votes
    if requested is not None:
        v=pace(p)
        assert v["requested"]==requested,(choice,v)
        if effective is not None:assert v["effective"]==effective,(choice,v)
    assert s["course"]["completed"]==n
    assert json.loads(p.evaluate("key=>localStorage.getItem(key)",KEY))["course"]["difficultyFeedback"]==s["course"]["difficultyFeedback"]

def revision(p, wrong_count=0):
    before=state(p)["course"]["completed"]
    assert state(p)["reviewActive"]
    block(p,wrong_count=wrong_count)
    assert state(p)["course"]["completed"]==before
    assert len(state(p)["reviews"])==before//5
    expect(p.locator("[data-difficulty-feedback]")).to_have_count(0)
    p.locator("#repeat").click()
    expect(p.locator("#question-heading")).to_be_visible()
    assert state(p)["course"]["active"] and not state(p)["reviewActive"]

def metrics(p, ids):
    return p.evaluate("""ids=>{
      const s=QPJBPilotV17.getState().course;
      const seen=new Set(s.journal.filter(e=>e.mode==='parcours').flatMap(e=>e.answers.filter(a=>a.result==='correct'&&!a.assisted&&!a.hadFreeError).map(a=>QPJBPrerequis.byId[a.id].concept)));
      return [ids.reduce((sum,id)=>sum+QPJBPilotV17.getCard(id).difficulty,0)/10,seen.size];
    }""",ids)

def export_progress(p):
    s=state(p)
    p.locator("#done-home").click()
    expect(p.locator("#progress-export")).to_be_visible()
    with p.expect_download() as info:
        p.locator("#progress-export").click()
    payload=json.loads(Path(info.value.path()).read_text())
    assert payload["guidedV17"]==s
    restored=p.evaluate("""data=>{
       const p=QPJBParcours.importProgress(JSON.stringify(data));
       return {completed:p.completed,difficultyFeedback:p.difficultyFeedback,journal:p.journal};
    }""",payload)
    for k in restored:
        assert restored[k]==s["course"][k],k
    print("PASS actual JSON export, engine import (no public import button)",flush=True)

with sync_playwright() as pw:
    browser=getattr(pw,ENGINE).launch(headless=True)
    for mode in ("same","decrease","increase"):
        ctx,p,err=fresh(browser)
        start(p)
        for n in range(1,6):
            ids=block(p,resume=n==3)
            observed = metrics(p,ids)
            assert 1 <= observed[0] <= 5 and observed[1] > 0, (mode,n,observed)
            if n==1:
                assert observed==[1,5], ("protected first lesson",mode,observed)
            observations.setdefault(mode,[]).append(observed)
            print("OBSERVED",ENGINE,mode,n,observed,flush=True)
            expect(p.locator("#difficulty-feedback-info")).to_contain_text("Continuer conserve ce réglage")
            expect(p.locator("#difficulty-feedback-info")).to_contain_text("prérequis sont démontrés")
            want=0 if mode=="same" else min(n,4)*(1 if mode=="increase" else -1)
            feedback(p,mode,want)
        # Saturation at +4, mandatory revision, and pause after a wrong review.
        revision(p,wrong_count=1 if mode=="increase" else 0)
        if mode=="increase":
            # The next normal deck may revisit an attempted early card, but
            # never introduce a new card outside the native calendar after an erroneous revision.
            verdict=p.evaluate("""()=>{
              const s=QPJBPilotV17.getState().course;
              const seen=new Set(s.journal.filter(e=>e.mode==='parcours').flatMap(e=>e.answers.filter(a=>a.result!=='skipped').map(a=>a.id)));
              const raw=JSON.parse(document.getElementById('training-data').textContent).exercises;
              const exercises=QPJBRevisionsV17.prepare(QPJBEditorialS1.prepare(raw,QPJBPrerequis),QPJBPrerequis.byId);
              if(exercises.length!==3008)throw Error('Effective catalogue mismatch');
              return s.active.ids.every(id=>seen.has(id)||QPJBParcours.eligibility(QPJBPilotV17.getCard(id),s,exercises).eligible);
            }""")
            assert verdict,"new early card immediately after review error"
            for n in range(6,11):
                block(p,resume=n==7)
                if n==6:
                    feedback(p,"same",4,4)
                else:
                    feedback(p,"decrease",10-n)
            assert pace(p)["requested"]==0
            revision(p)
            block(p)
            assert pace(p)["requested"]==0
            export_progress(p)
        else:
            block(p)
            export_progress(p)
        assert not err,err
        print("PASS",ENGINE,mode,"actual UI",flush=True)
        ctx.close()

    for wrong,eff in [(1,1),(2,1),(3,0),(4,0)]:
        ctx,p,err=fresh(browser)
        start(p);block(p,wrong_count=wrong)
        expect(p.locator("#difficulty-feedback-info")).to_contain_text("modérée" if wrong<=2 else "suspendue")
        feedback(p,"increase",1,eff)
        # A second positive request cannot accelerate a fragile pupil merely
        # because a larger number of votes has accumulated.
        block(p,wrong_count=wrong)
        feedback(p,"increase",2,eff)
        if wrong>=3:
            assert pace(p)["lookahead"]==0
        assert not err,err
        ctx.close()
        print("PASS",ENGINE,"autonomous successes",10-wrong,flush=True)

    # Real V36 partial save generated with the old UI. Transfer exact storage
    # bytes to another origin: no fabricated mastery, vote or response.
    old,p,err=fresh(browser,OLD_URL)
    start(p);block(p)
    p.locator('[data-difficulty-feedback="increase"]').click()
    expect(p.locator("#question-heading")).to_be_visible()
    for _ in range(3):answer(p);next_q(p)
    legacy=state(p)
    raw=p.evaluate("key=>localStorage.getItem(key)",KEY)
    assert json.loads(raw)["course"]["active"]==legacy["course"]["active"]
    assert not err,err
    old.close()
    ctx,p,err=fresh(browser,migrated=raw)
    resumed=state(p)
    for k in ("active","journal","entries","difficultyFeedback","completed"):
        assert resumed["course"][k]==legacy["course"][k],k
    start(p)
    assert active(p)["index"]==3
    block(p);export_progress(p)
    assert not err,err
    ctx.close()
    print("PASS",ENGINE,"real V36 -> V37 migration",flush=True)
    print("OBSERVATIONS",json.dumps(observations),flush=True)
    browser.close()
