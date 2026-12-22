"""Native Chromium receipt: real guided UI, 65 lessons + 13 reviews, then error/recovery.
Run with: python tests/v36-browser.py http://127.0.0.1:8765/QPJB/quizz.html
No application state injection; read-only diagnostics select the correct/incorrect bids.
"""
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = sys.argv[1]
ENGINE = sys.argv[2] if len(sys.argv) > 2 else 'chromium'
assert ENGINE in ('chromium', 'webkit')
EXPECTED_VERSION = sys.argv[3] if len(sys.argv) > 3 else 'V36'
assert EXPECTED_VERSION in ('V36', 'V37')
ROOT = Path(__file__).resolve().parents[1]
MANIFEST = json.loads((ROOT / "audit/v36/reserves.json").read_text(encoding="utf-8"))
V38_DISPLAY_FILE = ROOT / "audit/v38/v36-context-expectations.json"
V38_DISPLAY = json.loads(V38_DISPLAY_FILE.read_text(encoding="utf-8")) if V38_DISPLAY_FILE.exists() else None
EXPECTED_FIRST = ["SEF-N023-1","SEF-Q685-B-004","SEF-Q400-A-018","SEF-N012-1","SEF-EDITORIAL-S1-V15-20H","SEF-PN26-M1-001","SEF-EDITORIAL-S1-V5-07","SEF-Q400-A-010","SEF-EDITORIAL-S1-V5-09","SEF-006-1"]

def state(page):
    return page.evaluate("QPJBPilotV17.getState()")

def active(page):
    s = state(page)
    return s["reviewActive"] or s["course"]["active"]

def fresh(browser):
    context = browser.new_context(reduced_motion="reduce", viewport={"width":1280,"height":900})
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("dialog", lambda d: (errors.append(d.message), d.dismiss()))
    page.goto(URL, wait_until="domcontentloaded")
    page.wait_for_function("window.QPJBPilotV17 && document.getElementById('parcours-start')")
    expect(page.locator("#parcours-start")).to_be_enabled()
    return context, page, errors

def start(page):
    page.locator("#parcours-start").click()
    expect(page.locator("#question-heading")).to_be_visible()
    assert active(page), "Guided session not initialized"

def answer(page, wrong=False):
    a = active(page)
    i = a["index"]
    q = page.evaluate("id => QPJBPilotV17.getCard(id)", a["ids"][i])
    assert q and q["id"] == a["ids"][i]
    expect(page.locator("#step")).to_contain_text(f"{i + 1} / {len(a['ids'])}")
    free = page.locator("#free-answer")
    expect(free).to_be_visible()
    expect(free).to_be_editable()
    if wrong:
        bad = next(c for c in q["choices"] if c != q["answer"])
        free.fill(bad)
        free.press("Enter")
        expect(page.locator("#answers")).to_be_visible()
        # The real rendered buttons expose their bids via accessible labels.
        choice = page.locator("#answers button").and_(
            page.get_by_role("button", name=re.compile(r"^Proposition \d+ : " + re.escape(bad) + r"$"))
        )
        expect(choice).to_have_count(1)
        choice.click()
    else:
        free.fill(q["answer"])
        free.press("Enter")
    expect(page.locator("#answer-feedback")).to_be_visible()
    expect(page.locator('[aria-labelledby="feedback-explanation-heading"]')).to_contain_text(q["explain"])
    expect(page.locator("#next")).to_be_enabled()
    saved = active(page)["answers"]
    actual = saved[i] if isinstance(saved, list) else saved[str(i)]
    # Normal course records identify the card by index; review records also store id.
    assert active(page)["ids"][i] == q["id"], (q["id"], actual)
    if "id" in actual:
        assert actual["id"] == q["id"], (q["id"], actual)
    assert actual["result"] == ("wrong" if wrong else "correct"), actual
    assert actual["choice"] == (bad if wrong else q["answer"]), actual
    assert bool(actual["assisted"]) == wrong, actual
    return q

def next_question(page, keyboard=False):
    if keyboard:
        page.locator("#answer-feedback").focus()
        page.keyboard.press("Enter")
    else:
        page.locator("#next").click()

def finish_block(page, check_resume=False):
    ids = list(active(page)["ids"])
    assert len(ids) == len(set(ids)) == 10
    for i, expected in enumerate(ids):
        q = answer(page)
        assert q["id"] == expected
        if check_resume and i == 2:
            before = active(page)
            # Advance normally, reload mid-session and resume from the saved next question.
            next_question(page, keyboard=True)
            after = active(page)
            assert after["index"] == 3 and len(after["answers"]) == 3
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function("window.QPJBPilotV17 && document.getElementById('parcours-start')")
            start(page)
            restored = active(page)
            assert restored["ids"] == ids and restored["answers"] == after["answers"] and restored["index"] == 3
            continue
        next_question(page, keyboard=i == 0)
    expect(page.locator("#session-summary-title")).to_be_visible()
    return ids

with sync_playwright() as pw:
    browser = getattr(pw, ENGINE).launch(headless=True)
    ctx, page, errors = fresh(browser)
    expect(page).to_have_title("QPJB — Quiz libre" if EXPECTED_VERSION == "V37" else "QPJB — Quizz · Enchères V36")
    assert len(MANIFEST["rows"]) == 34
    audit = page.evaluate("""rows => rows.map(row => {
      const q = QPJBPilotV17.getCard(row.id);
      if (!q) return {id: row.id, error: "missing"};
      return {id: row.id, explain: q.explain, context: QPJBAuctionNotesV17.displayContext(q, QPJBEditorialS1.displayContext(q)), rawContext: q.context ?? ''};
    })""", MANIFEST["rows"])
    for row, actual in zip(MANIFEST["rows"], audit):
        assert actual.get("explain") == row["apres"], row["id"]
        if "context" in row:
            assert actual["rawContext"] == row["context"], row["id"] + " raw context"
            assert actual["context"] == (V38_DISPLAY[row["id"]] if V38_DISPLAY is not None else row["context"]), row["id"] + " displayed context"
    start(page)
    assert active(page)["ids"] == EXPECTED_FIRST
    total = 0
    reviews = 0
    for session in range(78):
        was_review = bool(state(page)["reviewActive"])
        finish_block(page, check_resume=session == 0)
        total += 10
        reviews += int(was_review)
        s = state(page)
        print(f'PASS block {session + 1}/78: questions={total}, reviews={reviews}', flush=True)
        if session % 6 == 5:
            assert s["course"]["completed"] == (session + 1) // 6 * 5
            assert len(s["reviews"]) == (session + 1) // 6
        if session == 77:
            break
        if was_review:
            page.locator("#repeat").click()
        else:
            page.locator('[data-difficulty-feedback="same"]').click()
        expect(page.locator("#question-heading")).to_be_visible()
    s = state(page)
    assert total == 780 and reviews == 13 and s["course"]["completed"] == 65 and len(s["reviews"]) == 13
    assert not s["course"]["active"] and not s["reviewActive"] and not page.evaluate("QPJBPilotV17.reviewDue()")
    assert not errors, errors
    print(json.dumps({"profile":"perfect","questions":total,"lessons":65,"reviews":13,"page_errors":errors}))
    ctx.close()

    ctx, page, errors = fresh(browser)
    start(page)
    answer(page, wrong=True)
    next_question(page)
    for i in range(1,10):
        answer(page)
        next_question(page)
    expect(page.locator("#session-summary-title")).to_be_visible()
    page.locator('[data-difficulty-feedback="same"]').click()
    expect(page.locator("#question-heading")).to_be_visible()
    second = active(page)["ids"]
    assert second != ["SEF-PN26-M1-002","SEF-PN26-M1-004","SEF-Q400-A-026","SEF-EDITORIAL-S2-V2-04","SEF-022-1","SEF-028-1","SEF-016-1","SEF-EDITORIAL-S2-V2-08","SEF-V410-022","SEF-PN26-M1-005"], "No adaptation after an error"
    finish_block(page, check_resume=True)
    assert state(page)["course"]["completed"] == 2
    assert not errors, errors
    print(json.dumps({"profile":"error","questions":20,"lessons":2,"page_errors":errors}))
    ctx.close()
    browser.close()
