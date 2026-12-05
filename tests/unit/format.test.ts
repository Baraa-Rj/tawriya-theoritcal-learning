import { describe, expect, it } from "vitest";
import { formatClock, toArabicDigits } from "@/lib/format";

describe("toArabicDigits", () => {
  it("converts western digits to Arabic-Indic", () => {
    expect(toArabicDigits(1234567890)).toBe("١٢٣٤٥٦٧٨٩٠");
    expect(toArabicDigits("سؤال 12")).toBe("سؤال ١٢");
  });
});

describe("formatClock", () => {
  it("formats minutes and seconds, rounding up partial seconds", () => {
    expect(formatClock(125_000)).toBe("02:05");
    expect(formatClock(1)).toBe("00:01");
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(-5)).toBe("00:00");
    expect(formatClock(3_725_000)).toBe("1:02:05");
  });
});
