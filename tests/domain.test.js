const test = require("node:test");
const assert = require("node:assert/strict");
const D = require("../src/domain.js");

const q = (n, options = ["a", "b", "c", "d"]) => ({ id: `q${n}`, n, options, correctIndex: 0 });

test("topicOf maps bank ranges", () => {
  assert.equal(D.topicOf(1), "signs");
  assert.equal(D.topicOf(171), "signs");
  assert.equal(D.topicOf(172), "rules");
  assert.equal(D.topicOf(393), "vehicle");
  assert.equal(D.topicOf(509), "junctions");
  assert.equal(D.topicOf(999), "other");
});

test("rng is deterministic for a seed", () => {
  const a = D.makeRng(42), b = D.makeRng(42);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});

test("presentQuestion keeps all options and pins 'all answers correct' last", () => {
  const item = D.presentQuestion(q(1, ["جميع الإجابات صحيحة", "x", "y", "z"]), D.makeRng(1));
  assert.deepEqual([...item.order].sort(), [0, 1, 2, 3]);
  assert.equal(item.order[3], 0);
});

test("presentQuestion does not always show the correct answer first", () => {
  const rng = D.makeRng(7);
  const firsts = new Set();
  for (let i = 0; i < 50; i++) firsts.add(D.presentQuestion(q(1), rng).order[0]);
  assert.ok(firsts.size > 1);
});

test("buildExam picks distinct questions up to size", () => {
  const bank = Array.from({ length: 100 }, (_, i) => q(i + 1));
  const exam = D.buildExam(bank, 30, D.makeRng(3));
  assert.equal(exam.length, 30);
  assert.equal(new Set(exam.map((e) => e.id)).size, 30);
  assert.equal(D.buildExam(bank.slice(0, 5), 30, D.makeRng(3)).length, 5);
});

test("scoreExam counts correct answers and applies the pass mark", () => {
  const bank = [q(1), q(2), q(3)];
  const byId = Object.fromEntries(bank.map((x) => [x.id, x]));
  const items = bank.map((x) => ({ id: x.id, order: [0, 1, 2, 3] }));
  const res = D.scoreExam(items, { q1: 0, q2: 2 }, byId, 2);
  assert.equal(res.correct, 1);
  assert.equal(res.passed, false);
  assert.deepEqual(res.wrong, ["q2", "q3"]);
});

test("recordAnswer: wrong answer enters mistakes, two correct in a row graduates", () => {
  let r = D.recordAnswer(undefined, false, 1);
  assert.equal(r.inMistakes, true);
  r = D.recordAnswer(r, true, 2);
  assert.equal(r.inMistakes, true);
  r = D.recordAnswer(r, false, 3);
  assert.equal(r.streak, 0);
  r = D.recordAnswer(r, true, 4);
  r = D.recordAnswer(r, true, 5);
  assert.equal(r.inMistakes, false);
  assert.equal(r.seen, 5);
  assert.equal(r.right, 3);
});

test("mistakeIds lists only questions in mistakes, weakest first", () => {
  const ids = D.mistakeIds({
    q1: { inMistakes: true, streak: 1, last: 1 },
    q2: { inMistakes: false, streak: 0, last: 1 },
    q3: { inMistakes: true, streak: 0, last: 5 },
  });
  assert.deepEqual(ids, ["q3", "q1"]);
});

test("topicStats aggregates accuracy per topic", () => {
  const bank = [q(1), q(2), q(200)];
  const stats = D.topicStats(bank, { q1: { seen: 2, right: 1 }, q200: { seen: 1, right: 1 } });
  const signs = stats.find((s) => s.id === "signs");
  assert.equal(signs.total, 2);
  assert.equal(signs.answered, 1);
  assert.equal(signs.accuracy, 0.5);
  assert.equal(stats.find((s) => s.id === "safety").accuracy, null);
});

test("validateBackup rejects foreign or broken files", () => {
  assert.equal(D.validateBackup(null).ok, false);
  assert.equal(D.validateBackup({ app: "other", progress: {} }).ok, false);
  assert.equal(D.validateBackup({ app: "tawriya-trainer" }).ok, false);
  assert.equal(D.validateBackup({ app: "tawriya-trainer", progress: {} }).ok, true);
});
