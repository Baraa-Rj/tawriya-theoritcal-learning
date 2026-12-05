import { describe, expect, it } from "vitest";
import { importMetaSchema } from "@/lib/import/schema";
import { FALLBACK_TOPIC, parseTopicRanges, validateImport } from "@/lib/import/validate";

const q = (n: number, over: Record<string, unknown> = {}) => ({
  id: `q${n}`,
  n,
  page: 1,
  question: `سؤال تجريبي ${n}`,
  options: ["أ", "ب", "ج", "د"],
  correctIndex: 0,
  ...over,
});

describe("parseTopicRanges", () => {
  it("parses one range per line", () => {
    const { ranges, errors } = parseTopicRanges("1-10: موضوع أ\n\n11-20 : موضوع ب");
    expect(errors).toEqual([]);
    expect(ranges).toEqual([
      { slug: "topic-1", nameAr: "موضوع أ", from: 1, to: 10 },
      { slug: "topic-2", nameAr: "موضوع ب", from: 11, to: 20 },
    ]);
  });

  it("reports bad lines, reversed and overlapping ranges", () => {
    const { errors } = parseTopicRanges("abc\n10-1: x\n1-10: a\n5-12: b");
    expect(errors.map((e) => e.row)).toEqual([1, 2, 4]);
  });
});

describe("validateImport", () => {
  it("accepts the extractor array and falls back to one topic", () => {
    const { plan, errors } = validateImport([q(1, { images: ["q001-0.webp"] }), q(2)], "");
    expect(errors).toEqual([]);
    expect(plan?.topics).toEqual([FALLBACK_TOPIC]);
    expect(plan?.topicOf).toEqual({ 1: "general", 2: "general" });
    expect(plan?.imageFiles).toEqual(["q001-0.webp"]);
  });

  it("accepts { questions, signs } and maps topics by number", () => {
    const { plan } = validateImport(
      {
        questions: [q(1, { optionImages: ["a.png", null, "b.png", null] }), q(15)],
        signs: [{ code: "9001", image: "s.png", meaningAr: "إشارة تجريبية" }],
      },
      "1-10: أ\n11-20: ب",
    );
    expect(plan?.topicOf).toEqual({ 1: "topic-1", 15: "topic-2" });
    expect(plan?.imageFiles).toEqual(["a.png", "b.png", "s.png"]);
    expect(plan?.signs).toHaveLength(1);
  });

  it("reports per-row errors with the row and question number", () => {
    const { plan, errors } = validateImport(
      [
        q(1),
        q(2, { options: ["x", "y"] }),
        q(1),
        q(3, { correctIndex: 9 }),
        q(4, { images: ["../evil.webp"] }),
        "junk",
      ],
      "",
    );
    expect(plan).toBeNull();
    expect(errors.map((e) => [e.row, e.questionNumber])).toEqual([
      [2, 2],
      [3, 1],
      [4, 3],
      [5, 4],
      [6, undefined],
    ]);
  });

  it("reports questions outside every topic range, bad signs, and empty or invalid files", () => {
    expect(validateImport([q(50)], "1-10: أ").errors[0]?.message).toContain("خارج");
    expect(validateImport({ questions: [q(1)], signs: [{ code: "" }] }, "").errors[0]?.where).toBe("signs");
    expect(validateImport([], "").errors[0]?.message).toContain("لا توجد أسئلة");
    expect(validateImport("nope", "").errors[0]?.where).toBe("file");
  });
});

describe("importMetaSchema", () => {
  it("validates the bank details", () => {
    const ok = importMetaSchema.safeParse({
      title: "بنك تجريبي",
      year: "2026",
      source: "مصدر",
      categorySlug: "private",
      categoryNameAr: "خصوصي",
      answerKeyMethod: "inferred_first_option",
    });
    expect(ok.success && ok.data.year).toBe(2026);
    expect(importMetaSchema.safeParse({ title: "", year: 1, categorySlug: "Bad Slug" }).success).toBe(false);
  });
});
