"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { claimGuestExams } from "@/lib/data/exams";
import { mergeGuestIntoAccount, saveUserNote } from "@/lib/data/progress";
import { guestTokenHashFromCookie } from "@/lib/exam/owner";
import { guestDataSchema, NOTE_MAX_LENGTH } from "@/lib/guest/schema";
import { allow } from "@/lib/rate-limit";

const MAX_ENTRIES = 5000;

const mergeInput = guestDataSchema.refine(
  (d) => Object.keys(d.progress).length <= MAX_ENTRIES && Object.keys(d.notes).length <= MAX_ENTRIES,
  "too many entries",
);

export type MergeResult =
  { ok: true; progress: number; notes: number; exams: number } | { ok: false; error: string };

/** Moves the guest progress from this device into the signed-in account. */
export async function mergeGuestProgress(input: unknown): Promise<MergeResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "unauthenticated" };
  const parsed = mergeInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_input" };
  if (!(await allow("accountWrite", user.id))) return { ok: false, error: "rate_limited" };
  const counts = await mergeGuestIntoAccount(user.id, parsed.data, NOTE_MAX_LENGTH);
  const tokenHash = await guestTokenHashFromCookie();
  const exams = tokenHash ? await claimGuestExams(tokenHash, user.id) : 0;
  return { ok: true, ...counts, exams };
}

const noteInput = z.object({
  questionId: z.string().min(1).max(64),
  text: z.string().max(NOTE_MAX_LENGTH),
});

/** Saves the signed-in learner's own explanation for a question. */
export async function saveNote(input: unknown): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  const parsed = noteInput.safeParse(input);
  if (!user || !parsed.success) return { ok: false };
  if (!(await allow("accountWrite", user.id))) return { ok: false };
  return { ok: await saveUserNote(user.id, parsed.data.questionId, parsed.data.text) };
}
