import type { QuestionEdit } from "@/lib/admin/question-schema";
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

/** Image keys must belong to the bank, and the topic must be one of the bank's topics. */
async function refsBelongToBank(bankId: string, edit: QuestionEdit): Promise<boolean> {
  const prefix = `banks/${bankId}/`;
  const keys = [...edit.images, ...(edit.optionImages ?? []).filter((k): k is string => Boolean(k))];
  if (keys.some((k) => !k.startsWith(prefix) || k.includes(".."))) return false;
  return Boolean(await getDb().topic.findFirst({ where: { id: edit.topicId, bankId } }));
}

function questionData(edit: QuestionEdit) {
  return {
    ...edit,
    optionImages: edit.optionImages ?? undefined,
    searchText: questionSearchText({ text: edit.text, options: edit.options }),
  };
}

/** Saves an edited question. Image keys must belong to the question's own bank. */
export async function updateQuestionAdmin(questionId: string, edit: QuestionEdit): Promise<boolean> {
  const q = await getDb().question.findUnique({ where: { id: questionId }, select: { bankId: true } });
  if (!q || !(await refsBelongToBank(q.bankId, edit))) return false;
  await getDb().question.update({ where: { id: questionId }, data: questionData(edit) });
  return true;
}

/**
 * Adds a question written by an admin to a bank. It gets the next free number
 * in the bank. Returns null when the bank, topic or an image key is not valid.
 */
export async function createQuestionAdmin(
  bankId: string,
  edit: QuestionEdit,
): Promise<{ id: string; number: number } | null> {
  const bank = await getDb().questionBank.findUnique({ where: { id: bankId }, select: { id: true } });
  if (!bank || !(await refsBelongToBank(bankId, edit))) return null;
  // Two admins adding at once can race for the same number: retry on the unique clash.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { _max } = await getDb().question.aggregate({ where: { bankId }, _max: { number: true } });
    try {
      return await getDb().question.create({
        data: { bankId, number: (_max.number ?? 0) + 1, ...questionData(edit) },
        select: { id: true, number: true },
      });
    } catch (e) {
      if ((e as { code?: string }).code !== "P2002") throw e;
    }
  }
  return null;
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
