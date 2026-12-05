import { describe, expect, it } from "vitest";
import { normalizeArabic, parseSearchQuery, questionSearchText } from "@/lib/domain/arabic";

describe("normalizeArabic", () => {
  it("removes harakat, shadda, tanween and tatweel", () => {
    expect(normalizeArabic("السَّيَّارَةُ")).toBe(normalizeArabic("السياره"));
    expect(normalizeArabic("مـــرور")).toBe("مرور");
    expect(normalizeArabic("سريعاً")).toBe("سريعا");
  });

  it("unifies alef forms, ta marbuta and alef maksura", () => {
    expect(normalizeArabic("إشارة أولوية آمنة ٱلطريق")).toBe("اشاره اولويه امنه الطريق");
    expect(normalizeArabic("على مستوى")).toBe("علي مستوي");
  });

  it("maps presentation forms and Arabic-Indic digits", () => {
    expect(normalizeArabic("ﻻ")).toBe("لا");
    expect(normalizeArabic("٣٠٢ و ۴")).toBe("302 و 4");
  });

  it("drops punctuation, collapses spaces and lowercases Latin", () => {
    expect(normalizeArabic("  حق  الأولوية؟! (ABS) ")).toBe("حق الاولويه abs");
  });
});

describe("parseSearchQuery", () => {
  it("treats digits as a number search", () => {
    expect(parseSearchQuery(" ٣٠٢ ")).toEqual({ kind: "number", value: 302, text: "302" });
  });

  it("splits words, drops 1-letter and duplicate words, keeps at most 8", () => {
    expect(parseSearchQuery("حق الأولوية و حق")).toEqual({ kind: "words", words: ["حق", "الاولويه"] });
    expect(parseSearchQuery("aa bb cc dd ee ff gg hh ii jj")).toMatchObject({ kind: "words" });
    const q = parseSearchQuery("aa bb cc dd ee ff gg hh ii jj");
    expect(q.kind === "words" && q.words.length).toBe(8);
  });

  it("is empty for blank or meaningless input", () => {
    expect(parseSearchQuery("")).toEqual({ kind: "empty" });
    expect(parseSearchQuery(" ؟! ")).toEqual({ kind: "empty" });
    expect(parseSearchQuery("و")).toEqual({ kind: "empty" });
  });

  it("ignores anything beyond the maximum length", () => {
    expect(parseSearchQuery(`${"ب".repeat(100)} زائد`)).toEqual({ kind: "words", words: ["ب".repeat(100)] });
  });
});

describe("questionSearchText", () => {
  it("combines the question and its options, normalised", () => {
    expect(questionSearchText({ text: "ما معنى الإشارة؟", options: ["قِف", "تمهّل"] })).toBe(
      "ما معني الاشاره قف تمهل",
    );
  });
});
