import { describe, expect, it } from "vitest";
import { batchFiles } from "@/lib/admin/batch";
import { newBankSchema } from "@/lib/admin/bank-schema";
import { blankQuestion, questionEditProblem } from "@/lib/admin/question-schema";
import { MAX_IMAGE_BYTES, sniffImageType } from "@/lib/storage/sniff";
import { fakeSignPng } from "@/prisma/fake-images";

describe("batchFiles", () => {
  const f = (size: number) => ({ size });
  it("limits files and bytes per batch", () => {
    expect(batchFiles([f(1), f(1), f(1)], 2, 100).map((b) => b.length)).toEqual([2, 1]);
    expect(batchFiles([f(60), f(60), f(10)], 10, 100).map((b) => b.length)).toEqual([1, 2]);
    expect(batchFiles([f(500)], 10, 100)).toEqual([[f(500)]]);
    expect(batchFiles([])).toEqual([]);
  });
});

describe("sniffImageType", () => {
  it("detects PNG, JPEG and WebP from bytes and rejects everything else", () => {
    expect(sniffImageType(fakeSignPng("circle"))).toBe("image/png");
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(sniffImageType(webp)).toBe("image/webp");
    expect(sniffImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImageType(new Uint8Array())).toBeNull();
    expect(MAX_IMAGE_BYTES).toBe(2 * 1024 * 1024);
  });
});

describe("question form schema", () => {
  const filled = {
    ...blankQuestion("t1"),
    text: "سؤال تجريبي ١",
    options: ["خيار ١", "خيار ٢", "خيار ٣", "خيار ٤"],
    correctIndex: 2,
  };

  it("starts blank with no answer chosen", () => {
    expect(blankQuestion("t1")).toMatchObject({ topicId: "t1", correctIndex: -1, answerVerified: false });
  });

  it("explains the first problem in Arabic", () => {
    expect(questionEditProblem(blankQuestion("t1"))).toBe("اكتب نص السؤال");
    expect(questionEditProblem({ ...filled, options: ["أ", "", "ج", "د"] })).toBe("اكتب نص الخيارات الأربعة");
    expect(questionEditProblem({ ...filled, correctIndex: -1 })).toBe("اختر الإجابة الصحيحة");
    expect(questionEditProblem({ ...filled, topicId: "" })).toBe("اختر الموضوع");
    expect(questionEditProblem(null)).toBeTruthy();
    expect(questionEditProblem(filled)).toBeNull();
  });
});

describe("new bank schema", () => {
  const base = {
    title: "بنك تجريبي",
    year: "2026",
    source: "مكتوب يدوياً",
    categorySlug: "private",
    categoryNameAr: "خصوصي",
    answerKeyMethod: "explicit",
  };
  it("turns topic lines into unique names", () => {
    const parsed = newBankSchema.parse({ ...base, topics: " موضوع أ \n\nموضوع ب\nموضوع أ\n" });
    expect(parsed).toMatchObject({ year: 2026, permissionNote: "", topics: ["موضوع أ", "موضوع ب"] });
  });
  it("needs at least one topic", () => {
    const res = newBankSchema.safeParse({ ...base, topics: "\n \n" });
    expect(res.success ? null : res.error.issues[0]?.message).toBe("اكتب موضوعاً واحداً على الأقل");
  });
});
