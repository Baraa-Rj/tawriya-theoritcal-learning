import { describe, expect, it } from "vitest";
import {
  acceptsAnswers,
  buildExam,
  DEFAULT_EXAM_RULES,
  type DomainQuestion,
  effectivePassMark,
  inDisplayOrder,
  originalAt,
  positionOf,
  presentQuestion,
  remainingMs,
  scoreExam,
  unansweredCount,
} from "@/lib/domain/exam";
import { makeRng } from "@/lib/domain/rng";

const q = (n: number, options = ["a", "b", "c", "d"]): DomainQuestion => ({
  id: `q${n}`,
  options,
  correctIndex: 0,
});

describe("presentQuestion", () => {
  // legacy: "presentQuestion keeps all options and pins 'all answers correct' last"
  it("keeps all options and pins 'all answers correct' last", () => {
    const item = presentQuestion(q(1, ["جميع الإجابات صحيحة", "x", "y", "z"]), makeRng(1));
    expect([...item.order].sort()).toEqual([0, 1, 2, 3]);
    expect(item.order[3]).toBe(0);
  });

  it("also pins the spelling without hamza", () => {
    const item = presentQuestion(q(1, ["x", "جميع الاجابات صحيحة", "y", "z"]), makeRng(5));
    expect(item.order[3]).toBe(1);
  });

  // legacy: "presentQuestion does not always show the correct answer first"
  it("does not always show the correct answer first", () => {
    const rng = makeRng(7);
    const firsts = new Set<number | undefined>();
    for (let i = 0; i < 50; i++) firsts.add(presentQuestion(q(1), rng).order[0]);
    expect(firsts.size).toBeGreaterThan(1);
  });
});

describe("buildExam", () => {
  // legacy: "buildExam picks distinct questions up to size"
  it("picks distinct questions up to size", () => {
    const bank = Array.from({ length: 100 }, (_, i) => q(i + 1));
    const exam = buildExam(bank, 30, makeRng(3));
    expect(exam).toHaveLength(30);
    expect(new Set(exam.map((e) => e.id)).size).toBe(30);
    expect(buildExam(bank.slice(0, 5), 30, makeRng(3))).toHaveLength(5);
  });

  it("is reproducible with the same seed", () => {
    const bank = Array.from({ length: 50 }, (_, i) => q(i + 1));
    expect(buildExam(bank, 10, makeRng(11))).toEqual(buildExam(bank, 10, makeRng(11)));
  });
});

describe("scoreExam", () => {
  // legacy: "scoreExam counts correct answers and applies the pass mark"
  it("counts correct answers and applies the pass mark", () => {
    const bank = [q(1), q(2), q(3)];
    const byId = Object.fromEntries(bank.map((x) => [x.id, x]));
    const items = bank.map((x) => ({ id: x.id, order: [0, 1, 2, 3] }));
    const res = scoreExam(items, { q1: 0, q2: 2 }, byId, 2);
    expect(res.correct).toBe(1);
    expect(res.total).toBe(3);
    expect(res.passed).toBe(false);
    expect(res.wrong).toEqual(["q2", "q3"]);
  });

  it("passes exactly at the pass mark", () => {
    const byId = { q1: q(1), q2: q(2) };
    const items = [
      { id: "q1", order: [0, 1, 2, 3] },
      { id: "q2", order: [0, 1, 2, 3] },
    ];
    expect(scoreExam(items, { q1: 0, q2: 0 }, byId, 2).passed).toBe(true);
  });

  it("throws on a question that is not in the lookup", () => {
    expect(() => scoreExam([{ id: "nope", order: [0, 1, 2, 3] }], {}, {}, 1)).toThrow(/nope/);
  });
});

describe("exam helpers", () => {
  it("caps the pass mark at the number of questions", () => {
    expect(effectivePassMark(26, 30)).toBe(26);
    expect(effectivePassMark(26, 10)).toBe(10);
  });

  it("counts unanswered items", () => {
    const items = [
      { id: "a", order: [0, 1, 2, 3] },
      { id: "b", order: [0, 1, 2, 3] },
    ];
    expect(unansweredCount(items, { a: 0 })).toBe(1);
    expect(unansweredCount(items, {})).toBe(2);
  });

  it("default rules are 30 / 26 / 40 and frozen", () => {
    expect(DEFAULT_EXAM_RULES).toEqual({ questionCount: 30, passMark: 26, minutes: 40 });
    expect(Object.isFrozen(DEFAULT_EXAM_RULES)).toBe(true);
  });
});

describe("display order helpers", () => {
  const order = [2, 0, 3, 1];

  it("maps between display positions and original indexes", () => {
    expect(originalAt(order, 0)).toBe(2);
    expect(originalAt(order, 4)).toBeNull();
    expect(positionOf(order, 1)).toBe(3);
    expect(positionOf(order, 9)).toBeNull();
  });

  it("reorders values into display order", () => {
    expect(inDisplayOrder(["a", "b", "c", "d"], order)).toEqual(["c", "a", "d", "b"]);
    expect(() => inDisplayOrder(["a"], [1])).toThrow(/Bad option index/);
    expect(() => inDisplayOrder(["a"], [-1])).toThrow(/Bad option index/);
  });
});

describe("deadline helpers", () => {
  it("never reports negative time left", () => {
    expect(remainingMs(1000, 400)).toBe(600);
    expect(remainingMs(1000, 5000)).toBe(0);
  });

  it("accepts answers until the deadline plus grace", () => {
    expect(acceptsAnswers(1000, 1000, 0)).toBe(true);
    expect(acceptsAnswers(1000, 1004, 5)).toBe(true);
    expect(acceptsAnswers(1000, 1006, 5)).toBe(false);
  });
});
