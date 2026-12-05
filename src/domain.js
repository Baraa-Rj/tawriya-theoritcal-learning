/* Pure study logic: no DOM, no storage. Works in the browser and in Node tests. */
(function (root) {
  "use strict";

  const TOPICS = [
    { id: "signs", label: "الإشارات والشاخصات", from: 1, to: 171 },
    { id: "rules", label: "قوانين السير", from: 172, to: 334 },
    { id: "safety", label: "السياقة الآمنة", from: 335, to: 392 },
    { id: "vehicle", label: "معرفة المركبة", from: 393, to: 474 },
    { id: "junctions", label: "المفترقات وحق الأولوية (رسومات)", from: 475, to: 509 },
  ];

  const DEFAULT_SETTINGS = Object.freeze({ examSize: 30, passMark: 26, timerMinutes: 40, timerOn: true });
  const GRADUATE_AFTER = 2; // consecutive correct answers needed to leave the mistakes list

  function topicOf(n) {
    const t = TOPICS.find((x) => n >= x.from && n <= x.to);
    return t ? t.id : "other";
  }

  /** Mulberry32: small seedable PRNG so exam generation is testable. */
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /**
   * Present a question with its options in a random order.
   * Returns { id, order } where order[k] is the original option index shown at position k.
   * Options like "all answers are correct" are kept last so they still read naturally.
   */
  function presentQuestion(question, rng) {
    const pinned = [];
    const free = [];
    question.options.forEach((text, i) => {
      if (/جميع ال(ا|إ)جابات صحيحة/.test(text)) pinned.push(i);
      else free.push(i);
    });
    return { id: question.id, order: shuffle(free, rng).concat(pinned) };
  }

  function buildExam(questions, size, rng) {
    const picked = shuffle(questions, rng).slice(0, Math.min(size, questions.length));
    return picked.map((q) => presentQuestion(q, rng));
  }

  /** answers: { [questionId]: originalOptionIndex } */
  function scoreExam(items, answers, byId, passMark) {
    let correct = 0;
    const wrong = [];
    for (const item of items) {
      const q = byId[item.id];
      if (answers[item.id] === q.correctIndex) correct += 1;
      else wrong.push(item.id);
    }
    return { correct, total: items.length, passed: correct >= passMark, wrong };
  }

  /**
   * Update one question's progress record after an answer.
   * record: { seen, right, streak, inMistakes, last }
   * In mistakes review, a question leaves the list after GRADUATE_AFTER correct answers in a row.
   */
  function recordAnswer(record, isCorrect, now) {
    const r = Object.assign({ seen: 0, right: 0, streak: 0, inMistakes: false, last: 0 }, record);
    r.seen += 1;
    r.last = now;
    if (isCorrect) {
      r.right += 1;
      r.streak += 1;
      if (r.inMistakes && r.streak >= GRADUATE_AFTER) r.inMistakes = false;
    } else {
      r.streak = 0;
      r.inMistakes = true;
    }
    return r;
  }

  function mistakeIds(progress) {
    return Object.keys(progress)
      .filter((id) => progress[id].inMistakes)
      .sort((a, b) => (progress[a].streak - progress[b].streak) || (progress[a].last - progress[b].last));
  }

  function topicStats(questions, progress) {
    return TOPICS.map((t) => {
      const qs = questions.filter((q) => q.n >= t.from && q.n <= t.to);
      let seen = 0, right = 0, answered = 0;
      for (const q of qs) {
        const r = progress[q.id];
        if (!r) continue;
        answered += 1;
        seen += r.seen;
        right += r.right;
      }
      return { id: t.id, label: t.label, total: qs.length, answered, accuracy: seen ? right / seen : null };
    });
  }

  /** Validate an imported backup; returns { ok, error }. */
  function validateBackup(obj) {
    if (!obj || typeof obj !== "object") return { ok: false, error: "الملف ليس نسخة احتياطية صالحة." };
    if (obj.app !== "tawriya-trainer") return { ok: false, error: "هذا الملف ليس من هذا التطبيق." };
    if (typeof obj.progress !== "object" || obj.progress === null) return { ok: false, error: "بيانات التقدم مفقودة." };
    return { ok: true };
  }

  const api = {
    TOPICS, DEFAULT_SETTINGS, GRADUATE_AFTER,
    topicOf, makeRng, shuffle, presentQuestion, buildExam, scoreExam,
    recordAnswer, mistakeIds, topicStats, validateBackup,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Domain = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
