import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "./db";
import { publicBankWhere } from "./license";
import { toPublicAnswerKey, toPublicQuestion } from "./mappers";
import type {
  PublicAnswerKey,
  PublicBank,
  PublicCategory,
  PublicQuestion,
  PublicSign,
  PublicTopic,
} from "./types";

/**
 * Public read API. Everything a public route shows comes from here, and every
 * query is filtered by the licence gate (`publicBankWhere`). Do not add a
 * function to this file without that filter and a test for it.
 */

const DEFAULT_RULES = { questionCount: 30, passMark: 26, minutes: 40, verified: false } as const;

export async function listPublicCategories(): Promise<PublicCategory[]> {
  return getDb().licenseCategory.findMany({
    where: { banks: { some: publicBankWhere() } },
    select: { id: true, slug: true, nameAr: true },
    orderBy: { slug: "asc" },
  });
}

const bankInclude = { category: true, examRules: true } as const;

type BankRow = Prisma.QuestionBankGetPayload<{ include: typeof bankInclude }>;

function toPublicBank(b: BankRow): PublicBank {
  const rules = b.examRules;
  return {
    id: b.id,
    categorySlug: b.category.slug,
    categoryNameAr: b.category.nameAr,
    year: b.year,
    title: b.title,
    source: b.source,
    answerKeyMethod: b.answerKeyMethod,
    examRules: rules
      ? {
          questionCount: rules.questionCount,
          passMark: rules.passMark,
          minutes: rules.minutes,
          verified: rules.verified,
        }
      : { ...DEFAULT_RULES },
  };
}

export async function listPublicBanks(filter: { categorySlug?: string } = {}): Promise<PublicBank[]> {
  const banks = await getDb().questionBank.findMany({
    where: {
      ...publicBankWhere(),
      ...(filter.categorySlug ? { category: { slug: filter.categorySlug } } : {}),
    },
    include: bankInclude,
    orderBy: [{ year: "desc" }, { createdAt: "desc" }],
  });
  return banks.map(toPublicBank);
}

export async function getPublicBank(bankId: string): Promise<PublicBank | null> {
  const bank = await getDb().questionBank.findFirst({
    where: { id: bankId, ...publicBankWhere() },
    include: bankInclude,
  });
  return bank ? toPublicBank(bank) : null;
}

/** True when the bank exists and its content may be public. */
export async function isPublicBankId(bankId: string): Promise<boolean> {
  return (await getDb().questionBank.count({ where: { id: bankId, ...publicBankWhere() } })) > 0;
}

export async function getPublicTopic(bankId: string, topicId: string): Promise<PublicTopic | null> {
  const topics = await listPublicTopics(bankId);
  return topics.find((t) => t.id === topicId) ?? null;
}

export async function listPublicTopics(bankId: string): Promise<PublicTopic[]> {
  const topics = await getDb().topic.findMany({
    where: { bankId, bank: publicBankWhere() },
    include: { _count: { select: { questions: true } } },
    orderBy: { order: "asc" },
  });
  return topics.map((t) => ({
    id: t.id,
    slug: t.slug,
    nameAr: t.nameAr,
    order: t.order,
    questionCount: t._count.questions,
  }));
}

export async function listPublicQuestions(filter: {
  bankId?: string;
  topicId?: string;
  ids?: string[];
}): Promise<PublicQuestion[]> {
  const rows = await getDb().question.findMany({
    where: {
      bank: publicBankWhere(),
      ...(filter.bankId ? { bankId: filter.bankId } : {}),
      ...(filter.topicId ? { topicId: filter.topicId } : {}),
      ...(filter.ids ? { id: { in: filter.ids } } : {}),
    },
    orderBy: [{ bankId: "asc" }, { number: "asc" }],
  });
  return rows.map(toPublicQuestion);
}

export async function getPublicQuestion(id: string): Promise<PublicQuestion | null> {
  const row = await getDb().question.findFirst({ where: { id, bank: publicBankWhere() } });
  return row ? toPublicQuestion(row) : null;
}

export async function countPublicQuestions(): Promise<number> {
  return getDb().question.count({ where: { bank: publicBankWhere() } });
}

/** Server-side only: used to check an answer after the learner has submitted it. */
export async function getPublicAnswerKeys(questionIds: string[]): Promise<PublicAnswerKey[]> {
  if (questionIds.length === 0) return [];
  const rows = await getDb().question.findMany({
    where: { id: { in: questionIds }, bank: publicBankWhere() },
    select: { id: true, correctIndex: true, officialExplanation: true, answerVerified: true },
  });
  return rows.map(toPublicAnswerKey);
}

export async function listPublicSigns(bankId?: string): Promise<PublicSign[]> {
  return getDb().sign.findMany({
    where: { bank: publicBankWhere(), ...(bankId ? { bankId } : {}) },
    select: { id: true, code: true, imageKey: true, meaningAr: true },
    orderBy: { code: "asc" },
  });
}

/** Which topic and bank each public question belongs to (for progress per topic). */
export async function listPublicQuestionTopics(): Promise<{ id: string; bankId: string; topicId: string }[]> {
  return getDb().question.findMany({
    where: { bank: publicBankWhere() },
    select: { id: true, bankId: true, topicId: true },
    orderBy: [{ bankId: "asc" }, { number: "asc" }],
  });
}

/** Ids of public banks whose answer key is inferred (learners see a notice). */
export async function listInferredKeyBankIds(): Promise<string[]> {
  const banks = await getDb().questionBank.findMany({
    where: { ...publicBankWhere(), answerKeyMethod: "inferred_first_option" },
    select: { id: true },
  });
  return banks.map((b) => b.id);
}

/** Where a public bank's images live, or null when the bank is not public (the image gate). */
export async function publicBankImageStorage(bankId: string): Promise<"local" | "blob" | null> {
  const bank = await getDb().questionBank.findFirst({
    where: { id: bankId, ...publicBankWhere() },
    select: { imageStorage: true },
  });
  return bank?.imageStorage ?? null;
}
