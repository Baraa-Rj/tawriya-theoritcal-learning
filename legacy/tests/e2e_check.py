"""End-to-end check of the built single-file app in headless Chrome."""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]  # repo root (build/, dist/)
APP = (ROOT / "dist" / "tawriya.html").as_uri()
SHOTS = ROOT / "build" / "shots"
SHOTS.mkdir(parents=True, exist_ok=True)
bank = {q["id"]: q for q in json.loads((ROOT / "build" / "questions.json").read_text(encoding="utf-8"))}
failures = []


def check(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond:
        failures.append(msg)


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1100, "height": 900}, locale="ar")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(APP)

    check(page.locator("text=امتحان تجريبي").first.is_visible(), "home renders")
    check(page.evaluate("document.documentElement.dir") == "rtl", "page is RTL")
    check(page.evaluate("window.BANK.length") == 509, "bank has 509 questions")
    page.screenshot(path=str(SHOTS / "1-home.png"), full_page=True)

    # all embedded images decode
    broken = page.evaluate("""async () => {
      const bad = [];
      for (const [k, v] of Object.entries(window.IMAGES)) {
        const ok = await new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth > 0); i.onerror = () => r(false); i.src = v; });
        if (!ok) bad.push(k);
      }
      return bad;
    }""")
    check(not broken, f"all {page.evaluate('Object.keys(window.IMAGES).length')} images decode (broken: {broken[:3]})")

    # ---- topic practice: answer one right, one wrong ----
    page.locator(".topic-row button", has_text="ابدأ").first.click()
    page.screenshot(path=str(SHOTS / "2-practice-question.png"), full_page=True)
    qnum = int(page.locator(".q-head .muted").inner_text().split("رقم ")[1].split(" ")[0])
    q = bank[f"q{qnum:03d}"]
    correct_text = q["options"][0]
    opt = page.locator(".opt", has_text=correct_text).first
    opt.click()
    check(page.locator(".feedback.good").is_visible(), "correct answer shows green feedback")
    page.locator("#note").fill("قاعدة تجريبية")
    page.locator(".btn", has_text="التالي ←").click()
    qnum2 = int(page.locator(".q-head .muted").inner_text().split("رقم ")[1].split(" ")[0])
    q2 = bank[f"q{qnum2:03d}"]
    wrong_text = q2["options"][1]
    page.locator(".opt", has_text=wrong_text).first.click()
    check(page.locator(".feedback.bad").is_visible(), "wrong answer shows red feedback")
    check(page.locator(".opt.correct").count() == 1, "correct option highlighted after a wrong answer")
    page.screenshot(path=str(SHOTS / "3-practice-wrong.png"), full_page=True)
    saved = page.evaluate("JSON.parse(localStorage.getItem('tawriya-trainer.v1'))")
    check(saved["progress"][q["id"]]["right"] == 1, "progress saved for correct answer")
    check(saved["progress"][q2["id"]]["inMistakes"] is True, "wrong answer added to mistakes")
    check(saved["notes"].get(q["id"]) == "قاعدة تجريبية", "own explanation saved")

    # correct answer must not always be shown in position 1
    positions = page.evaluate("""() => {
      const D = window.Domain, rng = D.makeRng(99), c = [0,0,0,0];
      for (const q of window.BANK) { const it = D.presentQuestion(q, rng); c[it.order.indexOf(q.correctIndex)]++; }
      return c;
    }""")
    check(min(positions) > 60, f"correct answer spread across positions {positions}")

    # ---- home -> mistakes count ----
    page.locator("text=→ الرئيسية").click()
    check("1" in page.locator(".stat").nth(2).inner_text(), "home shows 1 question in mistakes")

    # ---- exam: answer everything with option shown first, submit ----
    page.locator(".action.primary").click()
    check(page.locator("#timer").is_visible(), "exam timer visible")
    for i in range(30):
        page.locator(".opt").first.click()
        if i < 29:
            page.locator(".btn", has_text="التالي ←").click()
    page.screenshot(path=str(SHOTS / "4-exam-question.png"), full_page=True)
    page.locator(".btn.primary", has_text="تسليم").click()
    check(page.locator(".result-score").is_visible(), "exam results shown")
    page.screenshot(path=str(SHOTS / "5-exam-result.png"), full_page=True)
    score = page.locator(".result-score").inner_text()
    print("   exam score with 'always pick the top option':", score)
    hist = page.evaluate("JSON.parse(localStorage.getItem('tawriya-trainer.v1')).history")
    check(len(hist) == 1 and hist[0]["total"] == 30, "exam stored in history")

    # ---- search ----
    page.locator("text=الرئيسية").first.click()
    page.locator("text=بحث في البنك").click()
    page.locator("input[type=search]").fill("302")
    check(page.locator(".result-list button").count() >= 1, "search by sign number finds results")
    page.locator(".result-list button").first.click()
    check(page.locator(".q-text").is_visible(), "search result opens the question")

    # ---- option images question (q003) via search ----
    page.locator("text=→ الرئيسية").click()
    page.locator("text=بحث في البنك").click()
    page.locator("input[type=search]").fill("انعطاف إلى اليسار أمامك")
    page.locator(".result-list button").first.click()
    check(page.locator(".opt img").count() == 4, "sign-choice question shows 4 option images")
    page.screenshot(path=str(SHOTS / "6-option-images.png"), full_page=True)

    # ---- mobile layout ----
    mobile = browser.new_page(viewport={"width": 390, "height": 844})
    mobile.goto(APP)
    mobile.locator(".topic-row button").nth(4).click()
    mobile.screenshot(path=str(SHOTS / "7-mobile-diagram.png"), full_page=True)
    overflow = mobile.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    check(not overflow, "no horizontal overflow on mobile")

    check(not errors, f"no console errors ({errors[:3]})")
    browser.close()

print("\nFAILURES:", failures if failures else "none")
sys.exit(1 if failures else 0)
