import { describe, expect, it } from "vitest";
import { emptyGuestData, NOTE_MAX_LENGTH, parseGuestData } from "@/lib/guest/schema";

const valid = {
  version: 1,
  progress: { q1: { seen: 2, right: 1, streak: 0, inMistakes: true, lastSeenAt: 1700000000000 } },
  notes: { q1: "ملاحظة" },
};

describe("parseGuestData", () => {
  it("accepts valid stored data", () => {
    expect(parseGuestData(JSON.stringify(valid))).toEqual(valid);
  });

  it("returns null for missing, unparsable or invalid data", () => {
    expect(parseGuestData(null)).toBeNull();
    expect(parseGuestData("{not json")).toBeNull();
    expect(parseGuestData(JSON.stringify({ ...valid, version: 2 }))).toBeNull();
    expect(parseGuestData(JSON.stringify({ ...valid, progress: { q1: { seen: -1 } } }))).toBeNull();
    expect(
      parseGuestData(JSON.stringify({ ...valid, notes: { q1: "x".repeat(NOTE_MAX_LENGTH + 1) } })),
    ).toBeNull();
  });

  it("starts empty", () => {
    expect(emptyGuestData()).toEqual({ version: 1, progress: {}, notes: {} });
  });
});
