import { describe, expect, it } from "vitest";
import { examReadiness, READY_AFTER_PASSES } from "@/lib/domain/readiness";

const exams = (...passed: boolean[]) => passed.map((p) => ({ passed: p }));

describe("examReadiness", () => {
  it("needs 3 passed mock exams in a row", () => {
    expect(READY_AFTER_PASSES).toBe(3);
    expect(examReadiness(exams(true, true, true))).toEqual({ status: "ready", passedInRow: 3 });
    expect(examReadiness(exams(true, true, true, false))).toEqual({ status: "ready", passedInRow: 3 });
  });

  it("is not ready when one of the latest failed", () => {
    expect(examReadiness(exams(true, false, true, true))).toEqual({
      status: "not_yet",
      passedInRow: 1,
      needed: 3,
    });
    expect(examReadiness(exams(false, true, true))).toEqual({ status: "not_yet", passedInRow: 0, needed: 3 });
  });

  it("asks for more exams when there are too few", () => {
    expect(examReadiness([])).toEqual({ status: "not_enough", exams: 0, needed: 3 });
    expect(examReadiness(exams(true, true))).toEqual({ status: "not_enough", exams: 2, needed: 3 });
    expect(examReadiness(exams(true), 1)).toEqual({ status: "ready", passedInRow: 1 });
  });
});
