import type { AttemptMode } from "@/generated/prisma/enums";
import { mergeNote, mergeProgress } from "@/lib/domain/merge";
import { type ProgressMap, type ProgressRecord, recordAnswer } from "@/lib/domain/progress";
import { getDb } from "./db";
import { publicBankWhere } from "./license";

/** Per-learner progress, attempts and notes. Only questions from public banks are accepted. */

type ProgressRow = {
  questionId: string;
  seen: number;
  right: number;
  streak: number;
  inMistakes: boolean;
  lastSeenAt: Date;
};

const toRecord = (r: ProgressRow): ProgressRecord => ({
  seen: r.seen,
  right: r.right,
  streak: r.streak,
  inMistakes: r.inMistakes,
  lastSeenAt: r.lastSeenAt.getTime(),
});

const toData = (r: ProgressRecord) => ({ ...r, lastSeenAt: new Date(r.lastSeenAt) });

async function publicQuestionIds(ids: readonly string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const rows = await getDb().question.findMany({
    where: { id: { in: [...ids] }, bank: publicBankWhere() },
    select: { id: true },
  });
  return new Set(rows.map((r) => r.id));
}

export async function getUserProgress(userId: string, questionIds: readonly string[]): Promise<ProgressMap> {
  const rows = await getDb().questionProgress.findMany({
    where: { userId, questionId: { in: [...questionIds] } },
  });
  return Object.fromEntries(rows.map((r) => [r.questionId, toRecord(r)]));
}

/** All of the learner's progress on questions that are currently public. */
export async function getUserProgressAll(userId: string): Promise<ProgressMap> {
  const rows = await getDb().questionProgress.findMany({
    where: { userId, question: { bank: publicBankWhere() } },
  });
  return Object.fromEntries(rows.map((r) => [r.questionId, toRecord(r)]));
}

export async function getUserNotes(
  userId: string,
  questionIds: readonly string[],
): Promise<Record<string, string>> {
  const rows = await getDb().note.findMany({ where: { userId, questionId: { in: [...questionIds] } } });
  return Object.fromEntries(rows.map((r) => [r.questionId, r.text]));
}

/**
 * Stores an answer and updates the learner's progress (mistakes list included).
 * `chosenIndex: null` (an unanswered exam question) updates progress as wrong without an attempt row.
 */
export async function recordUserAnswer(input: {
  userId: string;
  questionId: string;
  chosenIndex: number | null;
  isCorrect: boolean;
  mode: AttemptMode;
  now?: Date;
}): Promise<ProgressRecord | null> {
  const now = input.now ?? new Date();
  if (!(await publicQuestionIds([input.questionId])).has(input.questionId)) return null;
  return getDb().$transaction(async (tx) => {
    if (input.chosenIndex !== null) {
      await tx.attempt.create({
        data: {
          userId: input.userId,
          questionId: input.questionId,
          chosenIndex: input.chosenIndex,
          isCorrect: input.isCorrect,
          mode: input.mode,
          createdAt: now,
        },
      });
    }
    const where = { userId_questionId: { userId: input.userId, questionId: input.questionId } };
    const existing = await tx.questionProgress.findUnique({ where });
    const next = recordAnswer(existing ? toRecord(existing) : undefined, input.isCorrect, now.getTime());
    await tx.questionProgress.upsert({
      where,
      create: { userId: input.userId, questionId: input.questionId, ...toData(next) },
      update: toData(next),
    });
    return next;
  });
}

/** Saves (or, when empty, deletes) the learner's own note. False for non-public questions. */
export async function saveUserNote(userId: string, questionId: string, text: string): Promise<boolean> {
  if (!(await publicQuestionIds([questionId])).has(questionId)) return false;
  const where = { userId_questionId: { userId, questionId } };
  if (!text.trim()) {
    await getDb().note.deleteMany({ where: { userId, questionId } });
    return true;
  }
  await getDb().note.upsert({ where, create: { userId, questionId, text }, update: { text } });
  return true;
}

/** Merges guest progress and notes into the account. Unknown or non-public questions are skipped. */
export async function mergeGuestIntoAccount(
  userId: string,
  guest: { progress: ProgressMap; notes: Readonly<Record<string, string>> },
  noteMaxLength: number,
): Promise<{ progress: number; notes: number }> {
  const allowed = await publicQuestionIds([...Object.keys(guest.progress), ...Object.keys(guest.notes)]);
  const progressIds = Object.keys(guest.progress).filter((id) => allowed.has(id));
  const noteIds = Object.keys(guest.notes).filter((id) => allowed.has(id) && guest.notes[id]?.trim());
  const [current, currentNotes] = await Promise.all([
    getUserProgress(userId, progressIds),
    getUserNotes(userId, noteIds),
  ]);

  await getDb().$transaction(async (tx) => {
    for (const questionId of progressIds) {
      const guestRecord = guest.progress[questionId];
      if (!guestRecord) continue;
      const merged = toData(mergeProgress(current[questionId], guestRecord));
      await tx.questionProgress.upsert({
        where: { userId_questionId: { userId, questionId } },
        create: { userId, questionId, ...merged },
        update: merged,
      });
    }
    for (const questionId of noteIds) {
      const text = mergeNote(currentNotes[questionId], guest.notes[questionId] ?? "", noteMaxLength);
      await tx.note.upsert({
        where: { userId_questionId: { userId, questionId } },
        create: { userId, questionId, text },
        update: { text },
      });
    }
  });
  return { progress: progressIds.length, notes: noteIds.length };
}
