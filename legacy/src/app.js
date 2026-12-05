/* UI layer: renders views, keeps state in localStorage. Logic lives in domain.js. */
(function () {
  "use strict";

  const D = window.Domain;
  const BANK = window.BANK;
  const IMAGES = window.IMAGES || {};
  const byId = Object.fromEntries(BANK.map((q) => [q.id, q]));
  const LETTERS = ["أ", "ب", "ج", "د"];
  const STORE_KEY = "tawriya-trainer.v1";
  const ROUND_SIZE = 20;
  const app = document.getElementById("app");

  /* ---------- storage ---------- */
  function freshState() {
    return { progress: {}, notes: {}, history: [], settings: Object.assign({}, D.DEFAULT_SETTINGS) };
  }
  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return freshState();
      const parsed = JSON.parse(raw);
      const s = freshState();
      return {
        progress: parsed.progress || s.progress,
        notes: parsed.notes || s.notes,
        history: Array.isArray(parsed.history) ? parsed.history : s.history,
        settings: Object.assign(s.settings, parsed.settings || {}),
      };
    } catch (e) {
      return freshState();
    }
  }
  let state = load();
  let storageWarned = false;
  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      if (!storageWarned) toast("تعذّر حفظ التقدم في هذا المتصفح. استخدم «نسخة احتياطية» لحفظه في ملف.");
      storageWarned = true;
    }
  }

  /* ---------- tiny DOM helper ---------- */
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === "class") node.className = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (k === "html") node.innerHTML = v; // only used with static strings
      else node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }
  function mount(...nodes) {
    stopTimer();
    app.replaceChildren(...nodes.filter(Boolean));
    window.scrollTo(0, 0);
  }
  function toast(msg) {
    const t = el("div", { class: "toast", role: "status" }, msg);
    document.body.append(t);
    setTimeout(() => t.remove(), 3200);
  }
  function img(name, cls) {
    const src = IMAGES[name];
    if (!src) return null;
    return el("img", { src, alt: "صورة السؤال", class: cls || null, onclick: () => zoom(src) });
  }
  function zoom(src) {
    const box = el("div", { class: "lightbox", onclick: () => box.remove() }, el("img", { src, alt: "" }));
    document.body.append(box);
  }
  function pct(x) { return x == null ? "—" : Math.round(x * 100) + "٪"; }
  function topicLabel(n) {
    const t = D.TOPICS.find((x) => x.id === D.topicOf(n));
    return t ? t.label : "";
  }
  const rng = D.makeRng((Date.now() ^ (Math.random() * 1e9)) >>> 0);

  /* ---------- header / footer ---------- */
  function header(title) {
    return el("header", { class: "top" },
      el("h1", {}, title || "مدرّب التؤوريا", el("small", {}, "خصوصي · بنك 2026 · " + BANK.length + " سؤالاً")),
      title ? el("button", { class: "link-btn", onclick: () => confirmLeave() }, "→ الرئيسية") : null);
  }
  function footer() {
    return el("footer", { class: "foot" },
      "أداة دراسة شخصية. الأسئلة من بنك أسئلة مدرسة مكاوي (خصوصي 2026). في البنك الأصلي الإجابة الصحيحة هي الخيار الأول دائماً، والتطبيق يخلط ترتيب الخيارات.");
  }

  /* ---------- home ---------- */
  function renderHome() {
    session = null;
    const answered = Object.keys(state.progress).length;
    let seen = 0, right = 0;
    for (const r of Object.values(state.progress)) { seen += r.seen; right += r.right; }
    const mistakes = D.mistakeIds(state.progress);
    const last = state.history[state.history.length - 1];
    const s = state.settings;

    const stats = el("div", { class: "stats" },
      el("div", { class: "stat" }, el("b", {}, `${answered}/${BANK.length}`), el("span", {}, "أسئلة جرّبتها")),
      el("div", { class: "stat" }, el("b", {}, pct(seen ? right / seen : null)), el("span", {}, "نسبة الإجابات الصحيحة")),
      el("div", { class: "stat" }, el("b", {}, mistakes.length), el("span", {}, "في قائمة الأخطاء")),
      el("div", { class: "stat" }, el("b", {}, last ? `${last.correct}/${last.total}` : "—"), el("span", {}, "آخر امتحان تجريبي")));

    const actions = el("div", { class: "actions" },
      el("button", { class: "action primary", onclick: startExam },
        el("strong", {}, "امتحان تجريبي"),
        el("span", {}, `${s.examSize} سؤالاً · ${s.timerOn ? s.timerMinutes + " دقيقة" : "بدون وقت"} · النجاح ${s.passMark}`)),
      el("button", { class: "action", onclick: startMistakes, disabled: mistakes.length === 0 },
        el("strong", {}, "مراجعة الأخطاء"),
        el("span", {}, mistakes.length ? `${mistakes.length} سؤالاً · يخرج السؤال بعد إجابتين صحيحتين متتاليتين` : "لا توجد أخطاء بعد")),
      el("button", { class: "action", onclick: renderBrowse },
        el("strong", {}, "بحث في البنك"), el("span", {}, "ابحث برقم السؤال أو رقم الإشارة أو كلمة")),
      el("button", { class: "action", onclick: renderSettings },
        el("strong", {}, "الإعدادات والنسخ الاحتياطي"), el("span", {}, "عدد الأسئلة، علامة النجاح، الوقت، حفظ التقدم")));

    const topics = el("div", { class: "card" }, el("h2", {}, "تدريب حسب الموضوع"),
      el("p", { class: "muted small" }, `جولات من ${ROUND_SIZE} سؤالاً مع تصحيح فوري. الأسئلة التي لم تجرّبها تأتي أولاً.`),
      ...D.topicStats(BANK, state.progress).map((t) =>
        el("div", { class: "topic-row" },
          el("div", {}, el("strong", {}, t.label),
            el("div", { class: "muted small" }, `${t.answered}/${t.total} · الدقة ${pct(t.accuracy)}`)),
          el("button", { class: "btn", onclick: () => startTopic(t.id) }, "ابدأ"),
          el("div", { class: "bar" }, el("i", { style: `width:${(t.answered / t.total) * 100}%` })))));

    mount(header(), stats, actions, topics, renderHistoryCard(), footer());
  }

  function renderHistoryCard() {
    if (!state.history.length) return null;
    const rows = state.history.slice(-8).reverse().map((h) =>
      el("div", { class: "row small", style: "padding:4px 0" },
        el("span", {}, new Date(h.date).toLocaleDateString("ar")),
        el("span", { class: "spacer" }),
        el("strong", { style: `color:var(${h.passed ? "--good" : "--bad"})` }, `${h.correct}/${h.total} ${h.passed ? "ناجح" : "راسب"}`)));
    return el("div", { class: "card" }, el("h2", {}, "آخر الامتحانات التجريبية"), ...rows);
  }

  /* ---------- sessions ---------- */
  let session = null;
  let timerId = null;
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

  function confirmLeave() {
    if (session && session.mode === "exam" && !session.finished) {
      if (!session.leaveArmed) {
        session.leaveArmed = true;
        toast("الامتحان لم يُسلَّم. اضغط «الرئيسية» مرة أخرى للخروج بدون حفظ.");
        return;
      }
    }
    renderHome();
  }

  function startExam() {
    const s = state.settings;
    session = {
      mode: "exam", title: "امتحان تجريبي", items: D.buildExam(BANK, s.examSize, rng),
      index: 0, answers: {}, deadline: s.timerOn ? Date.now() + s.timerMinutes * 60000 : null,
    };
    renderQuestion();
  }
  function startTopic(topicId) {
    const t = D.TOPICS.find((x) => x.id === topicId);
    const pool = BANK.filter((q) => q.n >= t.from && q.n <= t.to);
    const unseen = D.shuffle(pool.filter((q) => !state.progress[q.id]), rng);
    const seen = pool.filter((q) => state.progress[q.id])
      .sort((a, b) => (state.progress[a.id].right / state.progress[a.id].seen) - (state.progress[b.id].right / state.progress[b.id].seen));
    const picked = unseen.concat(seen).slice(0, ROUND_SIZE);
    startPractice(picked.map((q) => q.id), t.label, "practice");
  }
  function startMistakes() {
    startPractice(D.mistakeIds(state.progress), "مراجعة الأخطاء", "mistakes");
  }
  function startPractice(ids, title, mode) {
    if (!ids.length) { toast("لا توجد أسئلة هنا."); return; }
    session = { mode, title, items: ids.map((id) => D.presentQuestion(byId[id], rng)), index: 0, answers: {}, correct: 0 };
    renderQuestion();
  }

  /* ---------- question view ---------- */
  function renderQuestion() {
    const item = session.items[session.index];
    const q = byId[item.id];
    const isExam = session.mode === "exam";
    const chosen = session.answers[item.id];
    const revealed = !isExam && chosen !== undefined;

    const head = el("div", { class: "q-head" },
      el("span", { class: "pill" }, topicLabel(q.n)),
      el("span", { class: "muted small" }, `سؤال ${session.index + 1} من ${session.items.length} · رقم ${q.n} في البنك`),
      isExam && session.deadline ? el("span", { class: "timer", id: "timer" }) : null);

    const images = (q.images || []).length
      ? el("div", { class: "q-images" }, ...q.images.map((n) => img(n)))
      : null;

    const options = el("div", { class: "options", role: "list" },
      ...item.order.map((orig, pos) => {
        let cls = "opt";
        if (isExam && chosen === orig) cls += " selected";
        if (revealed) {
          if (orig === q.correctIndex) cls += " correct";
          else if (orig === chosen) cls += " wrong";
        }
        const optImg = q.optionImages && q.optionImages[orig] ? img(q.optionImages[orig]) : null;
        return el("button", {
          class: cls, disabled: revealed, "data-pos": pos,
          "aria-label": `الخيار ${LETTERS[pos]}: ${q.options[orig]}`,
          onclick: () => choose(orig),
        }, el("span", { class: "key" }, LETTERS[pos]), el("span", {}, q.options[orig]), optImg);
      }));

    const parts = [header(session.title), el("div", { class: "card" }, head, el("div", { class: "q-text" }, q.question), images, options,
      revealed ? feedback(q, chosen) : null,
      revealed ? noteBox(q.id) : null,
      controls())];
    if (isExam) parts.push(examDots());
    parts.push(footer());
    mount(...parts);
    if (isExam && session.deadline) startTimer();
  }

  function feedback(q, chosen) {
    const ok = chosen === q.correctIndex;
    return el("div", { class: "feedback " + (ok ? "good" : "bad") },
      ok ? "إجابة صحيحة." : "إجابة خاطئة. الصحيح: " + q.options[q.correctIndex]);
  }

  function noteBox(id) {
    const ta = el("textarea", { id: "note", placeholder: "لماذا هذه الإجابة صحيحة؟ اكتب القاعدة بكلماتك…" });
    ta.value = state.notes[id] || "";
    ta.addEventListener("input", () => {
      const v = ta.value.trim();
      if (v) state.notes[id] = ta.value; else delete state.notes[id];
      save();
    });
    return el("div", { class: "note" },
      el("label", { for: "note" }, "شرحك بكلماتك"),
      !state.notes[id] ? el("div", { class: "hint" }, "كتابة الشرح بنفسك هي ما يثبّت القاعدة.") : null,
      ta);
  }

  function controls() {
    const isExam = session.mode === "exam";
    const last = session.index === session.items.length - 1;
    const item = session.items[session.index];
    const answered = session.answers[item.id] !== undefined;
    if (isExam) {
      const unanswered = session.items.filter((it) => session.answers[it.id] === undefined).length;
      return el("div", { class: "row", style: "margin-top:16px" },
        el("button", { class: "btn", disabled: session.index === 0, onclick: () => go(-1) }, "→ السابق"),
        el("span", { class: "spacer" }),
        el("button", { class: "btn", disabled: last, onclick: () => go(1) }, "التالي ←"),
        el("button", { class: "btn primary", onclick: submitExam },
          unanswered ? `تسليم (${unanswered} بلا إجابة)` : "تسليم الامتحان"));
    }
    return el("div", { class: "row", style: "margin-top:16px" },
      el("span", { class: "muted small" }, `صحيح ${session.correct} من ${Object.keys(session.answers).length}`),
      el("span", { class: "spacer" }),
      el("button", { class: "btn primary", disabled: !answered, onclick: () => (last ? finishPractice() : go(1)) },
        last ? "إنهاء الجولة" : "التالي ←"));
  }

  function examDots() {
    return el("div", { class: "card" }, el("div", { class: "muted small" }, "انتقل إلى سؤال:"),
      el("div", { class: "nav-dots" }, ...session.items.map((it, i) => {
        let cls = session.answers[it.id] !== undefined ? "answered" : "";
        if (i === session.index) cls += " current";
        return el("button", { class: cls, onclick: () => { session.index = i; renderQuestion(); } }, i + 1);
      })));
  }

  function go(step) {
    session.index = Math.max(0, Math.min(session.items.length - 1, session.index + step));
    renderQuestion();
  }

  function choose(orig) {
    const item = session.items[session.index];
    if (session.mode === "exam") {
      session.answers[item.id] = orig;
      session.leaveArmed = false;
      renderQuestion();
      return;
    }
    if (session.answers[item.id] !== undefined) return;
    session.answers[item.id] = orig;
    const ok = orig === byId[item.id].correctIndex;
    if (ok) session.correct += 1;
    state.progress[item.id] = D.recordAnswer(state.progress[item.id], ok, Date.now());
    save();
    renderQuestion();
  }

  function finishPractice() {
    const total = session.items.length;
    const remaining = D.mistakeIds(state.progress).length;
    mount(header(session.title),
      el("div", { class: "card" },
        el("div", { class: "result-score " + (session.correct / total >= 0.85 ? "pass" : "fail") }, `${session.correct}/${total}`),
        el("p", {}, session.mode === "mistakes"
          ? `بقي في قائمة الأخطاء ${remaining} سؤالاً.`
          : "الأسئلة التي أخطأت فيها أُضيفت إلى «مراجعة الأخطاء»."),
        el("div", { class: "row" },
          el("button", { class: "btn primary", onclick: renderHome }, "الرئيسية"),
          session.mode === "mistakes" && remaining ? el("button", { class: "btn", onclick: startMistakes }, "جولة أخطاء أخرى") : null)),
      footer());
  }

  /* ---------- exam timer & submit ---------- */
  function startTimer() {
    const node = document.getElementById("timer");
    const tick = () => {
      const left = Math.max(0, session.deadline - Date.now());
      const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
      if (node) {
        node.textContent = `${m}:${String(s).padStart(2, "0")}`;
        node.classList.toggle("low", left < 5 * 60000);
      }
      if (left <= 0) { stopTimer(); toast("انتهى الوقت. تم تسليم الامتحان."); submitExam(true); }
    };
    tick();
    timerId = setInterval(tick, 1000);
  }

  function submitExam(force) {
    const unanswered = session.items.filter((it) => session.answers[it.id] === undefined).length;
    if (unanswered && force !== true && !session.submitArmed) {
      session.submitArmed = true;
      toast(`لديك ${unanswered} سؤالاً بلا إجابة. اضغط «تسليم» مرة أخرى للتأكيد.`);
      return;
    }
    stopTimer();
    session.finished = true;
    const s = state.settings;
    const passMark = Math.min(s.passMark, session.items.length);
    const res = D.scoreExam(session.items, session.answers, byId, passMark);
    const now = Date.now();
    for (const it of session.items) {
      const ok = session.answers[it.id] === byId[it.id].correctIndex;
      state.progress[it.id] = D.recordAnswer(state.progress[it.id], ok, now);
    }
    state.history.push({ date: now, correct: res.correct, total: res.total, passed: res.passed });
    save();
    renderResults(res, passMark);
  }

  function renderResults(res, passMark) {
    const review = res.wrong.map((id) => {
      const q = byId[id];
      const yours = session.answers[id];
      return el("div", { class: "review-item" },
        el("div", { class: "muted small" }, `رقم ${q.n} · ${topicLabel(q.n)}`),
        el("div", { style: "font-weight:600" }, q.question),
        (q.images || []).length ? el("div", { class: "q-images" }, ...q.images.map((n) => img(n))) : null,
        el("div", { class: "ans yours" }, "إجابتك: " + (yours === undefined ? "بلا إجابة" : q.options[yours])),
        el("div", { class: "ans right" }, "الصحيح: " + q.options[q.correctIndex]),
        noteBox(id));
    });
    mount(header("نتيجة الامتحان"),
      el("div", { class: "card" },
        el("div", { class: "result-score " + (res.passed ? "pass" : "fail") }, `${res.correct}/${res.total}`),
        el("p", {}, res.passed ? `ناجح (علامة النجاح ${passMark}).` : `راسب. تحتاج ${passMark} إجابة صحيحة على الأقل.`),
        el("p", { class: "muted small" }, "كل سؤال أخطأت فيه أُضيف إلى «مراجعة الأخطاء»."),
        el("div", { class: "row" },
          el("button", { class: "btn primary", onclick: startExam }, "امتحان جديد"),
          el("button", { class: "btn", onclick: renderHome }, "الرئيسية"))),
      res.wrong.length ? el("div", { class: "card" }, el("h2", {}, `الأسئلة الخاطئة (${res.wrong.length})`), ...review) : null,
      footer());
  }

  /* ---------- browse / search ---------- */
  function normalize(s) {
    return s.replace(/[ً-ْـ]/g, "").replace(/[إأآا]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase();
  }
  const searchIndex = BANK.map((q) => ({ id: q.id, n: q.n, text: normalize(q.question + " " + q.options.join(" ")) }));

  function renderBrowse() {
    const input = el("input", { type: "search", placeholder: "مثال: 302 أو «حق الأولوية» أو «سكة حديد»", "aria-label": "بحث" });
    const list = el("div", { class: "result-list" });
    const run = () => {
      const term = normalize(input.value.trim());
      list.replaceChildren();
      if (!term) return;
      const hits = /^\d+$/.test(term)
        ? searchIndex.filter((x) => String(x.n) === term || x.text.includes(term))
        : searchIndex.filter((x) => x.text.includes(term));
      list.append(el("div", { class: "muted small" }, `${hits.length} نتيجة`));
      for (const h of hits.slice(0, 60)) {
        const q = byId[h.id];
        list.append(el("button", { onclick: () => startPractice([q.id], "سؤال " + q.n, "practice") },
          el("span", { class: "muted small" }, `#${q.n} · `), q.question));
      }
    };
    input.addEventListener("input", run);
    mount(header("بحث في البنك"), el("div", { class: "card" }, input, list), footer());
    input.focus();
  }

  /* ---------- settings & backup ---------- */
  function renderSettings() {
    const s = state.settings;
    const num = (key, min, max) => {
      const i = el("input", { type: "number", min, max, value: s[key] });
      i.addEventListener("change", () => {
        const v = Math.round(Number(i.value));
        if (!Number.isFinite(v) || v < min || v > max) { i.value = s[key]; toast(`القيمة يجب أن تكون بين ${min} و ${max}.`); return; }
        s[key] = v;
        if (s.passMark > s.examSize) s.passMark = s.examSize;
        save();
      });
      return i;
    };
    const timerOn = el("input", { type: "checkbox" });
    timerOn.checked = s.timerOn;
    timerOn.addEventListener("change", () => { s.timerOn = timerOn.checked; save(); });

    const file = el("input", { type: "file", accept: "application/json", style: "display:none" });
    file.addEventListener("change", () => importBackup(file.files[0]));

    let resetArmed = false;
    const resetBtn = el("button", { class: "btn ghost", style: "color:var(--bad)" }, "مسح كل التقدم");
    resetBtn.addEventListener("click", () => {
      if (!resetArmed) { resetArmed = true; resetBtn.textContent = "اضغط مرة أخرى للتأكيد (لا يمكن التراجع)"; return; }
      state = freshState(); save(); toast("تم مسح التقدم."); renderHome();
    });

    mount(header("الإعدادات"),
      el("div", { class: "card settings" }, el("h2", {}, "الامتحان التجريبي"),
        el("label", {}, "عدد الأسئلة", num("examSize", 5, 60)),
        el("label", {}, "علامة النجاح (عدد الإجابات الصحيحة)", num("passMark", 1, 60)),
        el("label", {}, "تفعيل الوقت", timerOn),
        el("label", {}, "مدة الامتحان (دقائق)", num("timerMinutes", 5, 120)),
        el("p", { class: "muted small" }, "القيم الافتراضية (30 سؤالاً، 26 للنجاح، 40 دقيقة) مأخوذة من مصادر غير رسمية. تأكد منها في مدرسة السياقة.")),
      el("div", { class: "card" }, el("h2", {}, "نسخة احتياطية"),
        el("p", { class: "muted small" }, "التقدم محفوظ في هذا المتصفح فقط. احفظ نسخة في ملف لنقلها إلى جهاز آخر."),
        el("div", { class: "row" },
          el("button", { class: "btn primary", onclick: exportBackup }, "تنزيل نسخة احتياطية"),
          el("button", { class: "btn", onclick: () => file.click() }, "استيراد نسخة"),
          file, el("span", { class: "spacer" }), resetBtn)),
      footer());
  }

  function exportBackup() {
    const data = Object.assign({ app: "tawriya-trainer", version: 1, exportedAt: new Date().toISOString() }, state);
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
    const a = el("a", { href: URL.createObjectURL(blob), download: `tawriya-backup-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function importBackup(f) {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      let obj;
      try { obj = JSON.parse(reader.result); } catch (e) { toast("الملف غير صالح."); return; }
      const v = D.validateBackup(obj);
      if (!v.ok) { toast(v.error); return; }
      state = { progress: obj.progress, notes: obj.notes || {}, history: obj.history || [], settings: Object.assign({}, D.DEFAULT_SETTINGS, obj.settings || {}) };
      save(); toast("تم استيراد النسخة."); renderHome();
    };
    reader.readAsText(f);
  }

  /* ---------- keyboard ---------- */
  document.addEventListener("keydown", (e) => {
    const box = document.querySelector(".lightbox");
    if (box && e.key === "Escape") { box.remove(); return; }
    if (!session || session.finished || e.target.closest("textarea, input")) return;
    const k = "1234".indexOf(e.key) >= 0 ? Number(e.key) - 1 : LETTERS.indexOf(e.key);
    if (k >= 0) {
      const btn = app.querySelector(`.opt[data-pos="${k}"]:not([disabled])`);
      if (btn) { btn.click(); e.preventDefault(); }
    } else if (e.key === "Enter") {
      const next = app.querySelector(".row .btn.primary:not([disabled])");
      if (next && session.mode !== "exam") { next.click(); e.preventDefault(); }
    }
  });

  renderHome();
})();
