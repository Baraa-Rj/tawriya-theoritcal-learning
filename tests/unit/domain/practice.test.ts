import { describe, expect, it } from "vitest";
import { pickPracticeRound, PRACTICE_ROUND_SIZE } from "@/lib/domain/practice";
import type { ProgressRecord } from "@/lib/domain/progress";
import { makeRng } from "@/lib/domain/rng";

const pool = Array.from({ length: 30 }, (_, i) => ({ id: `q${i + 1}` }));
const rec = (seen: number, right: number): ProgressRecord => ({
  seen,
  right,
  streak: 0,
  inMistakes: false,
  lastSeenAt: 1,
});

describe("pickPracticeRound", () => {
  it("defaults to rounds of 20", () => {
    expect(PRACTICE_ROUND_SIZE).toBe(20);
    expect(pickPracticeRound(pool, {}, makeRng(1))).toHaveLength(20);
  });

  it("puts unseen questions first, then seen ones from weakest to strongest", () => {
    const progress = { q1: rec(2, 2), q2: rec(2, 0), q3: rec(4, 2) };
    const round = pickPracticeRound(pool.slice(0, 5), progress, makeRng(2), 10).map((q) => q.id);
    expect(round.slice(0, 2).sort()).toEqual(["q4", "q5"]);
    expect(round.slice(2)).toEqual(["q2", "q3", "q1"]);
  });

  it("returns fewer questions when the pool is small, and none for an empty pool", () => {
    expect(pickPracticeRound(pool.slice(0, 3), {}, makeRng(3))).toHaveLength(3);
    expect(pickPracticeRound([], {}, makeRng(3))).toEqual([]);
  });

  it("treats a stored record with no answers as 0% accuracy (weakest)", () => {
    const progress = { q1: rec(2, 1), q2: rec(0, 0), q3: rec(1, 1) };
    const round = pickPracticeRound(pool.slice(0, 3), progress, makeRng(6), 10).map((q) => q.id);
    expect(round).toEqual(["q2", "q1", "q3"]);
  });

  it("shuffles the unseen questions", () => {
    const a = pickPracticeRound(pool, {}, makeRng(4)).map((q) => q.id);
    const b = pickPracticeRound(pool, {}, makeRng(5)).map((q) => q.id);
    expect(a).not.toEqual(b);
  });
});
