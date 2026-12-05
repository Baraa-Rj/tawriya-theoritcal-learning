import { describe, expect, it } from "vitest";
import { topicForNumber, type TopicRange, topicStats } from "@/lib/domain/topics";

// Fake ranges; real banks supply their own at import time.
const RANGES: TopicRange[] = [
  { slug: "a", nameAr: "موضوع تجريبي أ", from: 1, to: 10 },
  { slug: "b", nameAr: "موضوع تجريبي ب", from: 11, to: 20 },
];

describe("topicForNumber", () => {
  // legacy: "topicOf maps bank ranges"
  it("maps question numbers to ranges, inclusive at both ends", () => {
    expect(topicForNumber(RANGES, 1)).toBe("a");
    expect(topicForNumber(RANGES, 10)).toBe("a");
    expect(topicForNumber(RANGES, 11)).toBe("b");
    expect(topicForNumber(RANGES, 20)).toBe("b");
  });

  it("returns null outside every range", () => {
    expect(topicForNumber(RANGES, 0)).toBeNull();
    expect(topicForNumber(RANGES, 999)).toBeNull();
    expect(topicForNumber([], 1)).toBeNull();
  });
});

describe("topicStats", () => {
  // legacy: "topicStats aggregates accuracy per topic"
  it("aggregates accuracy per topic", () => {
    const questions = [
      { id: "q1", topicId: "a" },
      { id: "q2", topicId: "a" },
      { id: "q200", topicId: "b" },
    ];
    const progress = {
      q1: { seen: 2, right: 1, streak: 0, inMistakes: true, lastSeenAt: 1 },
      q200: { seen: 1, right: 1, streak: 1, inMistakes: false, lastSeenAt: 1 },
    };
    const stats = topicStats(["a", "b", "c"], questions, progress);
    expect(stats[0]).toEqual({ topicId: "a", total: 2, answered: 1, accuracy: 0.5 });
    expect(stats[1]).toEqual({ topicId: "b", total: 1, answered: 1, accuracy: 1 });
    expect(stats[2]).toEqual({ topicId: "c", total: 0, answered: 0, accuracy: null });
  });
});
