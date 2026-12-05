import { z } from "zod";
import type { Question } from "@/generated/prisma/client";
import type { PublicAnswerKey, PublicQuestion } from "./types";

const optionsSchema = z.tuple([z.string(), z.string(), z.string(), z.string()]);
const optionImagesSchema = z
  .tuple([z.string().nullable(), z.string().nullable(), z.string().nullable(), z.string().nullable()])
  .nullable();

/** DB row → public question. Deliberately drops correctIndex and the explanation. */
export function toPublicQuestion(q: Question): PublicQuestion {
  return {
    id: q.id,
    bankId: q.bankId,
    topicId: q.topicId,
    number: q.number,
    text: q.text,
    options: optionsSchema.parse(q.options),
    images: q.images,
    optionImages: optionImagesSchema.parse(q.optionImages ?? null),
    answerVerified: q.answerVerified,
  };
}

export function toPublicAnswerKey(
  q: Pick<Question, "id" | "correctIndex" | "officialExplanation" | "answerVerified">,
): PublicAnswerKey {
  return {
    questionId: q.id,
    correctIndex: q.correctIndex,
    officialExplanation: q.officialExplanation,
    answerVerified: q.answerVerified,
  };
}
