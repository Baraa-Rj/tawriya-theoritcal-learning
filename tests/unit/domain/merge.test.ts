import { describe, expect, it } from "vitest";
import { mergeNote, mergeProgress } from "@/lib/domain/merge";
import type { ProgressRecord } from "@/lib/domain/progress";

const rec = (over: Partial<ProgressRecord>): ProgressRecord => ({
  seen: 1,
  right: 1,
  streak: 1,
  inMistakes: false,
  lastSeenAt: 100,
  ...over,
});

describe("mergeProgress", () => {
  it("takes the guest record when the account has none", () => {
    const guest = rec({ seen: 3 });
    const merged = mergeProgress(undefined, guest);
    expect(merged).toEqual(guest);
    expect(merged).not.toBe(guest);
  });

  it("adds counts and keeps the state of the most recent answer", () => {
    const account = rec({ seen: 4, right: 3, streak: 2, inMistakes: false, lastSeenAt: 100 });
    const guest = rec({ seen: 2, right: 0, streak: 0, inMistakes: true, lastSeenAt: 200 });
    expect(mergeProgress(account, guest)).toEqual({
      seen: 6,
      right: 3,
      streak: 0,
      inMistakes: true,
      lastSeenAt: 200,
    });
  });

  it("keeps the account state when it is more recent (or equally recent)", () => {
    const account = rec({ streak: 3, inMistakes: false, lastSeenAt: 300 });
    const guest = rec({ streak: 0, inMistakes: true, lastSeenAt: 300 });
    expect(mergeProgress(account, guest)).toMatchObject({ streak: 3, inMistakes: false, lastSeenAt: 300 });
  });
});

describe("mergeNote", () => {
  it("uses whichever note exists", () => {
    expect(mergeNote(undefined, " ملاحظة ", 100)).toBe("ملاحظة");
    expect(mergeNote("حساب", "", 100)).toBe("حساب");
  });

  it("does not duplicate a note already contained in the account note", () => {
    expect(mergeNote("القاعدة: قف", "قف", 100)).toBe("القاعدة: قف");
  });

  it("keeps both different notes, account first, within the length limit", () => {
    expect(mergeNote("أ", "ب", 100)).toBe("أ\n\nب");
    expect(mergeNote("أأأ", "ببب", 5)).toBe("أأأ\n\n");
    expect(mergeNote(undefined, "طويل جداً", 4)).toBe("طويل");
  });
});
