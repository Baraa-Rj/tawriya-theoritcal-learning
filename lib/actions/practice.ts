"use server";

import { z } from "zod";
import { getPublicAnswerKeys } from "@/lib/data/public";

const inputSchema = z.object({
  questionId: z.string().min(1).max(64),
  chosenIndex: z.number().int().min(0).max(3),
});

export type CheckAnswerResult =
  | {
      ok: true;
      isCorrect: boolean;
      correctIndex: number;
      officialExplanation: string | null;
      answerVerified: boolean;
    }
  | { ok: false; error: "invalid_input" | "not_found" };

/**
 * Checks a practice answer on the server. The correct answer is only revealed
 * after the learner has chosen, and only for questions from public banks.
 */
export async function checkPracticeAnswer(input: unknown): Promise<CheckAnswerResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_input" };
  const [key] = await getPublicAnswerKeys([parsed.data.questionId]);
  if (!key) return { ok: false, error: "not_found" };
  return {
    ok: true,
    isCorrect: key.correctIndex === parsed.data.chosenIndex,
    correctIndex: key.correctIndex,
    officialExplanation: key.officialExplanation,
    answerVerified: key.answerVerified,
  };
}
