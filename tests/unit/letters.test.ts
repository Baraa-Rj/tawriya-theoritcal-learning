import { describe, expect, it } from "vitest";
import { letterAt, OPTION_LETTERS, positionFromKey } from "@/lib/practice/letters";

describe("option letters and keys", () => {
  it("labels options أ ب ج د", () => {
    expect(OPTION_LETTERS).toEqual(["أ", "ب", "ج", "د"]);
    expect(letterAt(2)).toBe("ج");
    expect(letterAt(9)).toBe("10");
  });

  it("maps 1-4 in Western and Arabic-Indic digits", () => {
    expect(positionFromKey("1")).toBe(0);
    expect(positionFromKey("4")).toBe(3);
    expect(positionFromKey("١")).toBe(0);
    expect(positionFromKey("٤")).toBe(3);
    expect(positionFromKey("5")).toBeNull();
    expect(positionFromKey("Enter")).toBeNull();
  });
});
