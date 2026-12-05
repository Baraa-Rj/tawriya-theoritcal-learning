import { describe, expect, it } from "vitest";
import { toArabicDigits } from "@/lib/format";

describe("toArabicDigits", () => {
  it("converts western digits to Arabic-Indic", () => {
    expect(toArabicDigits(1234567890)).toBe("١٢٣٤٥٦٧٨٩٠");
    expect(toArabicDigits("سؤال 12")).toBe("سؤال ١٢");
  });
});
