import { describe, expect, it } from "vitest";
import { accuracy, GRADUATE_AFTER, mistakeIds, progressSummary, recordAnswer } from "@/lib/domain/progress";

const rec = (over: Partial<Parameters<typeof recordAnswer>[0] & object> = {}) => ({
  seen: 1,
  right: 0,
  streak: 0,
  inMistakes: true,
  lastSeenAt: 1,
  ...over,
});

describe("recordAnswer", () => {
  // legacy: "recordAnswer: wrong answer enters mistakes, two correct in a row graduates"
  it("wrong answer enters mistakes, two correct in a row graduates", () => {
    let r = recordAnswer(undefined, false, 1);
    expect(r.inMistakes).toBe(true);
    r = recordAnswer(r, true, 2);
    expect(r.inMistakes).toBe(true);
    r = recordAnswer(r, false, 3);
    expect(r.streak).toBe(0);
    r = recordAnswer(r, true, 4);
    r = recordAnswer(r, true, 5);
    expect(r.inMistakes).toBe(false);
    expect(r.seen).toBe(5);
    expect(r.right).toBe(3);
    expect(r.lastSeenAt).toBe(5);
  });

  it("graduates after exactly GRADUATE_AFTER correct answers", () => {
    expect(GRADUATE_AFTER).toBe(2);
  });

  it("a correct first answer never enters the mistakes list", () => {
    const r = recordAnswer(undefined, true, 10);
    expect(r).toEqual({ seen: 1, right: 1, streak: 1, inMistakes: false, lastSeenAt: 10 });
  });

  it("does not modify the previous record", () => {
    const before = rec();
    recordAnswer(before, true, 2);
    expect(before).toEqual(rec());
  });
});

describe("mistakeIds", () => {
  // legacy: "mistakeIds lists only questions in mistakes, weakest first"
  it("lists only questions in mistakes, weakest first", () => {
    const ids = mistakeIds({
      q1: rec({ streak: 1, lastSeenAt: 1 }),
      q2: rec({ inMistakes: false, lastSeenAt: 1 }),
      q3: rec({ streak: 0, lastSeenAt: 5 }),
    });
    expect(ids).toEqual(["q3", "q1"]);
  });

  it("breaks ties by least recently seen", () => {
    const ids = mistakeIds({ a: rec({ lastSeenAt: 9 }), b: rec({ lastSeenAt: 3 }) });
    expect(ids).toEqual(["b", "a"]);
  });
});

describe("accuracy", () => {
  it("is right / seen, or null when never answered", () => {
    expect(accuracy(undefined)).toBeNull();
    expect(accuracy({ seen: 0, right: 0 })).toBeNull();
    expect(accuracy({ seen: 4, right: 3 })).toBe(0.75);
  });
});

describe("progressSummary", () => {
  it("counts answered questions, mistakes and accuracy over the given ids", () => {
    const progress = {
      a: rec({ seen: 2, right: 1, inMistakes: true }),
      b: rec({ seen: 2, right: 2, inMistakes: false }),
      other: rec({ seen: 10, right: 0 }),
    };
    expect(progressSummary(progress, ["a", "b", "c"])).toEqual({ answered: 2, mistakes: 1, accuracy: 0.75 });
    expect(progressSummary(progress, ["c"])).toEqual({ answered: 0, mistakes: 0, accuracy: null });
  });
});
