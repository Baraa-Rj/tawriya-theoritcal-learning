import { describe, expect, it } from "vitest";
import type { Question } from "@/generated/prisma/client";
import { toPublicAnswerKey, toPublicQuestion } from "@/lib/data/mappers";

const row = (over: Partial<Question> = {}): Question => ({
  id: "q1",
  bankId: "b1",
  topicId: "t1",
  number: 1,
  text: "سؤال تجريبي ١",
  options: ["أ", "ب", "ج", "د"],
  correctIndex: 2,
  images: [],
  optionImages: null,
  answerVerified: false,
  officialExplanation: "شرح تجريبي",
  searchText: "",
  createdAt: new Date(0),
  updatedAt: new Date(0),
  ...over,
});

describe("toPublicQuestion", () => {
  it("drops the correct answer and explanation", () => {
    const q = toPublicQuestion(row());
    expect(q).not.toHaveProperty("correctIndex");
    expect(q).not.toHaveProperty("officialExplanation");
    expect(q.options).toEqual(["أ", "ب", "ج", "د"]);
  });

  it("parses option images (4 nullable keys)", () => {
    const q = toPublicQuestion(row({ optionImages: ["a.png", null, "c.png", null] }));
    expect(q.optionImages).toEqual(["a.png", null, "c.png", null]);
  });

  it("rejects malformed rows instead of passing them through", () => {
    expect(() => toPublicQuestion(row({ options: ["only", "three", "options"] }))).toThrow();
    expect(() => toPublicQuestion(row({ optionImages: ["a.png"] }))).toThrow();
  });
});

describe("toPublicAnswerKey", () => {
  it("exposes the key only through this explicit mapper", () => {
    expect(toPublicAnswerKey(row())).toEqual({
      questionId: "q1",
      correctIndex: 2,
      officialExplanation: "شرح تجريبي",
      answerVerified: false,
    });
  });
});
