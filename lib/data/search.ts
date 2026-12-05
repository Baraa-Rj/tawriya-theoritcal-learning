import type { Prisma } from "@/generated/prisma/client";
import { normalizeArabic, type SearchQuery } from "@/lib/domain/arabic";
import { getDb } from "./db";
import { publicBankWhere } from "./license";
import { toPublicAnswerKey, toPublicQuestion } from "./mappers";
import type { PublicAnswerKey, PublicQuestion, PublicSign } from "./types";

export interface SearchHit {
  question: PublicQuestion;
  bankTitle: string;
  topicName: string;
  /** The bank's answer key is inferred (show a notice while the answer is unverified). */
  inferredKey: boolean;
  /** Search is a lookup tool: the answer is included, shown only when the learner asks. */
  answer: PublicAnswerKey;
}

export interface SearchResults {
  questions: SearchHit[];
  signs: (PublicSign & { bankId: string })[];
}

export const SEARCH_LIMIT = 30;

/** Licence-gated search over questions (number or words) and signs (number or meaning). */
export async function searchPublic(query: SearchQuery, limit: number = SEARCH_LIMIT): Promise<SearchResults> {
  if (query.kind === "empty") return { questions: [], signs: [] };
  const db = getDb();
  const textMatch: Prisma.QuestionWhereInput =
    query.kind === "number"
      ? { OR: [{ number: query.value }, { searchText: { contains: query.text } }] }
      : { AND: query.words.map((w) => ({ searchText: { contains: w } })) };

  const [rows, signs] = await Promise.all([
    db.question.findMany({
      where: { bank: publicBankWhere(), ...textMatch },
      include: {
        bank: { select: { title: true, answerKeyMethod: true } },
        topic: { select: { nameAr: true } },
      },
      orderBy: [{ bankId: "asc" }, { number: "asc" }],
      take: limit,
    }),
    db.sign.findMany({
      where: { bank: publicBankWhere(), ...(query.kind === "number" ? { code: query.text } : {}) },
      select: { id: true, bankId: true, code: true, imageKey: true, meaningAr: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const questions = rows
    .sort(
      (a, b) =>
        Number(query.kind === "number" && b.number === query.value) -
        Number(query.kind === "number" && a.number === query.value),
    )
    .map((r) => ({
      question: toPublicQuestion(r),
      bankTitle: r.bank.title,
      topicName: r.topic.nameAr,
      inferredKey: r.bank.answerKeyMethod === "inferred_first_option",
      answer: toPublicAnswerKey(r),
    }));
  const matchingSigns =
    query.kind === "number"
      ? signs
      : signs.filter((s) => {
          const meaning = normalizeArabic(s.meaningAr ?? "");
          return query.words.every((w) => meaning.includes(w));
        });
  return { questions, signs: matchingSigns };
}
