"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createExamSession,
  saveExamAnswer,
  submitExamSession,
  type SaveAnswerResult,
} from "@/lib/data/exams";
import { makeRng } from "@/lib/domain/rng";
import { currentExamOwner, ensureExamOwner } from "@/lib/exam/owner";
import type { ExamOwner } from "@/lib/exam/types";
import { allow } from "@/lib/rate-limit";
import { randomInt } from "node:crypto";

const ownerKey = (o: ExamOwner) => ("userId" in o ? `u:${o.userId}` : `g:${o.guestTokenHash}`);
const id = z.string().min(1).max(64);

export interface StartExamState {
  error?: string;
}

/** Generates a mock exam on the server and opens it. */
export async function startExam(_prev: StartExamState, formData: FormData): Promise<StartExamState> {
  const parsed = id.safeParse(formData.get("bankId"));
  if (!parsed.success) return { error: "اختر بنك أسئلة." };
  const owner = await ensureExamOwner();
  if (!(await allow("examStart", ownerKey(owner)))) {
    return { error: "بدأت امتحانات كثيرة خلال ساعة. حاول لاحقاً." };
  }
  const session = await createExamSession(owner, parsed.data, makeRng(randomInt(2 ** 31)));
  if (!session) return { error: "هذا البنك غير متاح." };
  redirect(`/exam/${session.id}`);
}

const answerInput = z.object({
  sessionId: id,
  questionId: id,
  position: z.number().int().min(0).max(3),
});

export async function saveAnswer(input: unknown): Promise<SaveAnswerResult | "rate_limited"> {
  const parsed = answerInput.safeParse(input);
  const owner = await currentExamOwner();
  if (!parsed.success || !owner) return "invalid";
  if (!(await allow("examAnswer", ownerKey(owner)))) return "rate_limited";
  return saveExamAnswer(parsed.data.sessionId, owner, parsed.data.questionId, parsed.data.position);
}

/** Submits and opens the results. Also used by the client when the timer runs out. */
export async function submitExam(sessionId: unknown): Promise<void> {
  const parsed = id.safeParse(sessionId);
  const owner = await currentExamOwner();
  if (!parsed.success || !owner) redirect("/exam");
  await submitExamSession(parsed.data, owner);
  redirect(`/exam/${parsed.data}/results`);
}
