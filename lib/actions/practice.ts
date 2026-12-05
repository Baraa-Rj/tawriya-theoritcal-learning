"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { recordUserAnswer } from "@/lib/data/progress";
import { getPublicAnswerKeys } from "@/lib/data/public";
import { allow, clientIp } from "@/lib/rate-limit";

const inputSchema = z.object({
  questionId: z.string().min(1).max(64),
  chosenIndex: z.number().int().min(0).max(3),
  /** "mistakes" when answering in the mistakes review. */
  mode: z.enum(["practice", "mistakes"]).default("practice"),
});

export type CheckAnswerResult =
  | {
      ok: true;
      isCorrect: boolean;
      correctIndex: number;
      officialExplanation: string | null;
      answerVerified: boolean;
    }
  | { ok: false; error: "invalid_input" | "not_found" | "rate_limited" };

/**
 * Checks a practice answer on the server. The correct answer is only revealed
 * after the learner has chosen, and only for questions from public banks.
 * Signed-in learners' answers are recorded (attempts, progress, mistakes).
 */
export async function checkPracticeAnswer(input: unknown): Promise<CheckAnswerResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_input" };
  const user = await getCurrentUser();
  if (!(await allow("answer", user?.id ?? clientIp(await headers()))))
    return { ok: false, error: "rate_limited" };

  const [key] = await getPublicAnswerKeys([parsed.data.questionId]);
  if (!key) return { ok: false, error: "not_found" };
  const isCorrect = key.correctIndex === parsed.data.chosenIndex;
  if (user) {
    await recordUserAnswer({
      userId: user.id,
      questionId: key.questionId,
      chosenIndex: parsed.data.chosenIndex,
      isCorrect,
      mode: parsed.data.mode,
    });
  }
  return {
    ok: true,
    isCorrect,
    correctIndex: key.correctIndex,
    officialExplanation: key.officialExplanation,
    answerVerified: key.answerVerified,
  };
}
