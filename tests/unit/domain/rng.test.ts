import { describe, expect, it } from "vitest";
import { makeRng, shuffle } from "@/lib/domain/rng";

describe("makeRng", () => {
  // legacy: "rng is deterministic for a seed"
  it("is deterministic for a seed", () => {
    const a = makeRng(42);
    const b = makeRng(42);
    for (let i = 0; i < 5; i++) expect(a()).toBe(b());
  });

  it("produces values in [0, 1) and differs between seeds", () => {
    const rng = makeRng(1);
    const values = Array.from({ length: 1000 }, rng);
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true);
    expect(makeRng(1)()).not.toBe(makeRng(2)());
  });
});

describe("shuffle", () => {
  it("returns a permutation without modifying the input", () => {
    const input = [1, 2, 3, 4, 5, 6];
    const out = shuffle(input, makeRng(9));
    expect(input).toEqual([1, 2, 3, 4, 5, 6]);
    expect([...out].sort()).toEqual(input);
  });

  it("handles empty and single-item lists", () => {
    expect(shuffle([], makeRng(1))).toEqual([]);
    expect(shuffle(["x"], makeRng(1))).toEqual(["x"]);
  });
});
