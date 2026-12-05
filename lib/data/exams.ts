import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import {
  acceptsAnswers,
  buildExam,
  DEFAULT_EXAM_RULES,
  effectivePassMark,
  inDisplayOrder,
  originalAt,
  positionOf,
  scoreExam,
} from "@/lib/domain/exam";
import type { Rng } from "@/lib/domain/rng";
import type { ExamOwner, ExamQuestionView, ExamResultView, ExamView } from "@/lib/exam/types";
import { getDb } from "./db";
import { isPublicBank, publicBankWhere } from "./license";
import { recordUserAnswer } from "./progress";

/** Server-side mock exams: generation, answers, deadline and scoring never leave the server. */

export const ANSWER_GRACE_MS = 5_000;

const itemsSchema = z.array(
  z.object({ questionId: z.string(), order: z.array(z.number().int().min(0).max(3)).length(4) }),
);
const answersSchema = z.record(z.string(), z.number().int().min(0).max(3));

const ownerWhere = (owner: ExamOwner): Prisma.ExamSessionWhereInput =>
  "userId" in owner ? { userId: owner.userId } : { guestToken: owner.guestTokenHash, userId: null };

const ownerData = (owner: ExamOwner) =>
  "userId" in owner ? { userId: owner.userId } : { guestToken: owner.guestTokenHash };

/** Creates an exam from a public bank, or returns null when the bank is not public or empty. */
export async function createExamSession(
  owner: ExamOwner,
  bankId: string,
  rng: Rng,
  now: Date = new Date(),
): Promise<{ id: string } | null> {
  const db = getDb();
  const bank = await db.questionBank.findFirst({
    where: { id: bankId, ...publicBankWhere() },
    include: { examRules: true },
  });
  if (!bank) return null;
  const rules = bank.examRules ?? DEFAULT_EXAM_RULES;
  const questions = await db.question.findMany({ where: { bankId }, select: { id: true, options: true } });
  if (questions.length === 0) return null;
  const items = buildExam(questions, rules.questionCount, rng);
  const session = await db.examSession.create({
    data: {
      ...ownerData(owner),
      bankId,
      items: items.map((i) => ({ questionId: i.id, order: i.order })),
      answers: {},
      questionCount: items.length,
      passMark: effectivePassMark(rules.passMark, items.length),
      startedAt: now,
      deadline: new Date(now.getTime() + rules.minutes * 60_000),
    },
  });
  return { id: session.id };
}

/** The owner's unfinished, unexpired exam for a bank, if any. */
export async function findActiveExam(owner: ExamOwner, bankId: string, now: Date = new Date()) {
  return getDb().examSession.findFirst({
    where: { ...ownerWhere(owner), bankId, submittedAt: null, deadline: { gt: now } },
    select: { id: true, deadline: true },
    orderBy: { startedAt: "desc" },
  });
}

async function loadSession(sessionId: string, owner: ExamOwner) {
  const session = await getDb().examSession.findFirst({
    where: { id: sessionId, ...ownerWhere(owner) },
    include: {
      bank: { select: { title: true, licenseStatus: true, isActive: true, answerKeyMethod: true } },
    },
  });
  if (!session) return null;
  return {
    ...session,
    items: itemsSchema.parse(session.items),
    answers: answersSchema.parse(session.answers),
  };
}

export type ExamStatus = "running" | "expired" | "submitted";

export async function getExamStatus(sessionId: string, owner: ExamOwner, now: Date = new Date()) {
  const s = await getDb().examSession.findFirst({
    where: { id: sessionId, ...ownerWhere(owner) },
    select: { submittedAt: true, deadline: true },
  });
  if (!s) return null;
  if (s.submittedAt) return "submitted" as const;
  return acceptsAnswers(s.deadline.getTime(), now.getTime(), ANSWER_GRACE_MS)
    ? ("running" as const)
    : ("expired" as const);
}

async function questionViews(items: z.infer<typeof itemsSchema>) {
  const rows = await getDb().question.findMany({ where: { id: { in: items.map((i) => i.questionId) } } });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return items.map(({ questionId, order }) => {
    const q = byId.get(questionId);
    if (!q) throw new Error(`Exam question missing: ${questionId}`);
    const optionImages = Array.isArray(q.optionImages) ? (q.optionImages as (string | null)[]) : null;
    const view: ExamQuestionView = {
      questionId,
      number: q.number,
      text: q.text,
      options: inDisplayOrder(q.options, order),
      images: q.images,
      optionImages: optionImages ? inDisplayOrder(optionImages, order) : null,
    };
    return {
      view,
      order,
      correctIndex: q.correctIndex,
      explanation: q.officialExplanation,
      verified: q.answerVerified,
    };
  });
}

/** What the exam page needs. Null if not found, not the owner's, or the bank is no longer public. */
export async function getExamView(
  sessionId: string,
  owner: ExamOwner,
  now: Date = new Date(),
): Promise<ExamView | null> {
  const s = await loadSession(sessionId, owner);
  if (!s || !isPublicBank(s.bank)) return null;
  const questions = await questionViews(s.items);
  const answers: Record<string, number> = {};
  for (const { questionId, order } of s.items) {
    const original = s.answers[questionId];
    const pos = original === undefined ? null : positionOf(order, original);
    if (pos !== null) answers[questionId] = pos;
  }
  return {
    id: s.id,
    bankTitle: s.bank.title,
    startedAt: s.startedAt.getTime(),
    deadline: s.deadline.getTime(),
    serverNow: now.getTime(),
    questions: questions.map((q) => q.view),
    answers,
  };
}

export type SaveAnswerResult = "ok" | "not_found" | "closed" | "invalid";

/** Stores one answer, atomically, only while the exam is open and only for its own questions. */
export async function saveExamAnswer(
  sessionId: string,
  owner: ExamOwner,
  questionId: string,
  position: number,
  now: Date = new Date(),
): Promise<SaveAnswerResult> {
  const s = await loadSession(sessionId, owner);
  if (!s) return "not_found";
  const item = s.items.find((i) => i.questionId === questionId);
  const original = item ? originalAt(item.order, position) : null;
  if (original === null) return "invalid";
  const graceBefore = new Date(now.getTime() - ANSWER_GRACE_MS);
  const updated = await getDb().$executeRaw`
    UPDATE "ExamSession"
    SET "answers" = jsonb_set("answers", ARRAY[${questionId}]::text[], to_jsonb(${original}::int))
    WHERE "id" = ${s.id} AND "submittedAt" IS NULL AND "deadline" >= ${graceBefore}`;
  return updated === 1 ? "ok" : "closed";
}

/**
 * Submits (or auto-submits after the deadline) and scores on the server.
 * Idempotent: a second call returns without scoring again.
 */
export async function submitExamSession(
  sessionId: string,
  owner: ExamOwner,
  now: Date = new Date(),
): Promise<"submitted" | "already_submitted" | "not_found"> {
  const s = await loadSession(sessionId, owner);
  if (!s) return "not_found";
  const keys = await getDb().question.findMany({
    where: { id: { in: s.items.map((i) => i.questionId) } },
    select: { id: true, correctIndex: true },
  });
  const byId = Object.fromEntries(keys.map((k) => [k.id, k]));
  const items = s.items.map((i) => ({ id: i.questionId, order: i.order }));

  // Claim the session and read its final answers in one statement, so an answer
  // saved concurrently is either scored or rejected, never lost.
  const answers = await getDb().$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ answers: unknown }[]>`
      UPDATE "ExamSession" SET "submittedAt" = ${now}
      WHERE "id" = ${s.id} AND "submittedAt" IS NULL
      RETURNING "answers"`;
    const row = rows[0];
    if (!row) return null;
    const final = answersSchema.parse(row.answers);
    const result = scoreExam(items, final, byId, s.passMark);
    await tx.examSession.update({
      where: { id: s.id },
      data: { score: result.correct, passed: result.passed },
    });
    return final;
  });
  if (!answers) return "already_submitted";

  if (s.userId) {
    for (const { questionId } of s.items) {
      const chosen = answers[questionId];
      await recordUserAnswer({
        userId: s.userId,
        questionId,
        chosenIndex: chosen ?? null,
        isCorrect: chosen === byId[questionId]?.correctIndex,
        mode: "exam",
        now,
      });
    }
  }
  return "submitted";
}

/** Score and, while the bank is public, the full review. Null until submitted. */
export async function getExamResult(sessionId: string, owner: ExamOwner): Promise<ExamResultView | null> {
  const s = await loadSession(sessionId, owner);
  if (!s?.submittedAt || s.score === null || s.passed === null) return null;
  const visible = isPublicBank(s.bank);
  const review = visible
    ? (await questionViews(s.items)).map(({ view, order, correctIndex, explanation, verified }) => {
        const chosen = s.answers[view.questionId];
        return {
          ...view,
          chosenPosition: chosen === undefined ? null : positionOf(order, chosen),
          correctPosition: positionOf(order, correctIndex) ?? 0,
          officialExplanation: explanation,
          answerVerified: verified,
        };
      })
    : null;
  return {
    id: s.id,
    bankTitle: s.bank.title,
    score: s.score,
    total: s.questionCount,
    passMark: s.passMark,
    passed: s.passed,
    startedAt: s.startedAt.getTime(),
    submittedAt: s.submittedAt.getTime(),
    inferredKey: s.bank.answerKeyMethod === "inferred_first_option",
    review,
  };
}

/** After sign-in: exams taken as a guest on this device move to the account. */
export async function claimGuestExams(guestTokenHash: string, userId: string): Promise<number> {
  const res = await getDb().examSession.updateMany({
    where: { guestToken: guestTokenHash, userId: null },
    data: { userId, guestToken: null },
  });
  return res.count;
}

/** Exams taken as a guest on this device that are not yet linked to an account. */
export async function countGuestExams(guestTokenHash: string): Promise<number> {
  return getDb().examSession.count({ where: { guestToken: guestTokenHash, userId: null } });
}

export interface ExamHistoryEntry {
  id: string;
  bankTitle: string;
  score: number;
  total: number;
  passMark: number;
  passed: boolean;
  submittedAt: number;
}

/** Submitted exams of this owner, newest first. */
export async function listExamHistory(owner: ExamOwner, limit = 10): Promise<ExamHistoryEntry[]> {
  const rows = await getDb().examSession.findMany({
    where: { ...ownerWhere(owner), submittedAt: { not: null }, score: { not: null }, passed: { not: null } },
    orderBy: { submittedAt: "desc" },
    take: limit,
    select: {
      id: true,
      score: true,
      questionCount: true,
      passMark: true,
      passed: true,
      submittedAt: true,
      bank: { select: { title: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    bankTitle: r.bank.title,
    score: r.score ?? 0,
    total: r.questionCount,
    passMark: r.passMark,
    passed: r.passed ?? false,
    submittedAt: r.submittedAt?.getTime() ?? 0,
  }));
}
