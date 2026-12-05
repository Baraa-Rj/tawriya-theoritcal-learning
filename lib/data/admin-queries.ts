import { z } from "zod";
import { normalizeArabic, questionSearchText } from "@/lib/domain/arabic";
import { getDb } from "./db";
import { isPublicBank } from "./license";

/** Admin reads and question edits. Callers must check the admin role first. */

export async function listBanksAdmin() {
  const banks = await getDb().questionBank.findMany({
    include: { category: true, _count: { select: { questions: true } } },
    orderBy: { createdAt: "desc" },
  });
  const verified = await getDb().question.groupBy({
    by: ["bankId"],
    where: { answerVerified: true },
    _count: true,
  });
  const verifiedBy = new Map(verified.map((v) => [v.bankId, v._count]));
  return banks.map((b) => ({
    id: b.id,
    title: b.title,
    year: b.year,
    category: b.category.nameAr,
    licenseStatus: b.licenseStatus,
    isActive: b.isActive,
    isPublic: isPublicBank(b),
    questions: b._count.questions,
    verified: verifiedBy.get(b.id) ?? 0,
  }));
}

export async function getBankAdmin(bankId: string) {
  return getDb().questionBank.findUnique({
    where: { id: bankId },
    include: { category: true, examRules: true, topics: { orderBy: { order: "asc" } } },
  });
}

export async function listBankQuestionsAdmin(
  bankId: string,
  filter: { unverifiedOnly?: boolean; q?: string },
) {
  const words = filter.q ? normalizeArabic(filter.q).split(" ").filter(Boolean) : [];
  const number = filter.q && /^\d+$/.test(filter.q.trim()) ? Number(filter.q.trim()) : null;
  return getDb().question.findMany({
    where: {
      bankId,
      ...(filter.unverifiedOnly ? { answerVerified: false } : {}),
      ...(number !== null
        ? { number }
        : words.length
          ? { AND: words.map((w) => ({ searchText: { contains: w } })) }
          : {}),
    },
    select: { id: true, number: true, text: true, answerVerified: true, topic: { select: { nameAr: true } } },
    orderBy: { number: "asc" },
    take: 600,
  });
}

export async function getQuestionAdmin(questionId: string) {
  return getDb().question.findUnique({
    where: { id: questionId },
    include: { bank: { include: { topics: { orderBy: { order: "asc" } } } } },
  });
}

const optionImagesSchema = z.array(z.string().nullable()).length(4).nullable();

export const questionEditSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  options: z.array(z.string().trim().min(1).max(1000)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  answerVerified: z.boolean(),
  officialExplanation: z.string().trim().max(3000).nullable(),
  topicId: z.string().min(1),
  images: z.array(z.string()).max(10),
  optionImages: optionImagesSchema,
});
export type QuestionEdit = z.infer<typeof questionEditSchema>;

/** Saves an edited question. Image keys must belong to the question's own bank. */
export async function updateQuestionAdmin(questionId: string, edit: QuestionEdit): Promise<boolean> {
  const q = await getDb().question.findUnique({ where: { id: questionId }, select: { bankId: true } });
  if (!q) return false;
  const prefix = `banks/${q.bankId}/`;
  const keys = [...edit.images, ...(edit.optionImages ?? []).filter((k): k is string => Boolean(k))];
  if (keys.some((k) => !k.startsWith(prefix) || k.includes(".."))) return false;
  const topic = await getDb().topic.findFirst({ where: { id: edit.topicId, bankId: q.bankId } });
  if (!topic) return false;
  await getDb().question.update({
    where: { id: questionId },
    data: {
      ...edit,
      optionImages: edit.optionImages ?? undefined,
      searchText: questionSearchText({ text: edit.text, options: edit.options }),
    },
  });
  return true;
}

// --- Stats ------------------------------------------------------------------

export async function adminStats(days = 14) {
  const db = getDb();
  const since = new Date(Date.now() - (days - 1) * 86_400_000);
  since.setUTCHours(0, 0, 0, 0);
  const [learners, exams, perDay, hardest] = await Promise.all([
    db.user.count({ where: { role: "learner" } }),
    db.examSession.count({ where: { submittedAt: { not: null } } }),
    db.$queryRaw<{ day: Date; count: bigint }[]>`
      SELECT date_trunc('day', "createdAt") AS day, count(*) AS count
      FROM "Attempt" WHERE "createdAt" >= ${since} GROUP BY 1 ORDER BY 1`,
    db.$queryRaw<
      { id: string; number: number; text: string; bankTitle: string; attempts: bigint; accuracy: number }[]
    >`
      SELECT q."id", q."number", q."text", b."title" AS "bankTitle",
             count(*) AS attempts, avg(CASE WHEN a."isCorrect" THEN 1.0 ELSE 0.0 END)::float AS accuracy
      FROM "Attempt" a JOIN "Question" q ON q."id" = a."questionId" JOIN "QuestionBank" b ON b."id" = q."bankId"
      GROUP BY q."id", b."title" HAVING count(*) >= 5
      ORDER BY accuracy ASC, attempts DESC LIMIT 10`,
  ]);
  const counts = new Map(perDay.map((r) => [r.day.toISOString().slice(0, 10), Number(r.count)]));
  const attemptsPerDay = Array.from({ length: days }, (_, i) => {
    const day = new Date(since.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    return { day, count: counts.get(day) ?? 0 };
  });
  return {
    learners,
    exams,
    attemptsPerDay,
    hardest: hardest.map((h) => ({ ...h, attempts: Number(h.attempts) })),
  };
}
