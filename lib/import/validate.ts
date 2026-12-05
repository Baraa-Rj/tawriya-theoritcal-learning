import { type TopicRange, topicForNumber } from "@/lib/domain/topics";
import {
  type ImportQuestion,
  importFileSchema,
  importQuestionSchema,
  type ImportSign,
  importSignSchema,
} from "./schema";

export interface ImportError {
  /** 1-based row in the file ("questions" or "signs"), when the error is about one row. */
  row?: number;
  questionNumber?: number;
  where: "file" | "questions" | "signs" | "topics";
  message: string;
}

export interface ImportPlan {
  questions: ImportQuestion[];
  signs: ImportSign[];
  topics: { slug: string; nameAr: string; order: number }[];
  /** question number → topic slug */
  topicOf: Record<number, string>;
  /** Every image file the questions and signs reference. */
  imageFiles: string[];
}

export const FALLBACK_TOPIC = { slug: "general", nameAr: "عام", order: 1 } as const;
const RANGE_LINE = /^\s*(\d+)\s*-\s*(\d+)\s*:\s*(.+?)\s*$/;

/** "1-171: الإشارات" per line → ranges. Empty text → no ranges (one "عام" topic). */
export function parseTopicRanges(text: string): { ranges: TopicRange[]; errors: ImportError[] } {
  const ranges: TopicRange[] = [];
  const errors: ImportError[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const m = RANGE_LINE.exec(line);
    const from = Number(m?.[1]);
    const to = Number(m?.[2]);
    if (!m || from > to) {
      errors.push({
        row: i + 1,
        where: "topics",
        message: `سطر غير صالح: «${line.trim()}» (الصيغة: 1-171: اسم الموضوع)`,
      });
      return;
    }
    const overlap = ranges.find((r) => from <= r.to && to >= r.from);
    if (overlap)
      errors.push({
        row: i + 1,
        where: "topics",
        message: `النطاق ${from}-${to} يتداخل مع ${overlap.from}-${overlap.to}`,
      });
    ranges.push({ slug: `topic-${ranges.length + 1}`, nameAr: m[3] ?? "", from, to });
  });
  return { ranges, errors };
}

function rowIssues(
  where: "questions" | "signs",
  row: number,
  n: number | undefined,
  issues: { path: PropertyKey[]; message: string }[],
) {
  return issues.map((iss) => ({
    row,
    ...(n === undefined ? {} : { questionNumber: n }),
    where,
    message: `${iss.path.join(".") || "السطر"}: ${iss.message}`,
  }));
}

/** Validates an import file without touching the database. */
export function validateImport(
  raw: unknown,
  topicRangesText: string,
): { plan: ImportPlan | null; errors: ImportError[] } {
  const file = importFileSchema.safeParse(raw);
  if (!file.success)
    return {
      plan: null,
      errors: [
        { where: "file", message: "الملف ليس بصيغة المستخرج (مصفوفة أسئلة أو { questions, signs })." },
      ],
    };
  const rawQuestions = Array.isArray(file.data) ? file.data : file.data.questions;
  const rawSigns = Array.isArray(file.data) ? [] : (file.data.signs ?? []);
  const { ranges, errors } = parseTopicRanges(topicRangesText);

  const questions: ImportQuestion[] = [];
  const seen = new Set<number>();
  rawQuestions.forEach((item, i) => {
    const n =
      typeof item === "object" && item && "n" in item && typeof item.n === "number" ? item.n : undefined;
    const parsed = importQuestionSchema.safeParse(item);
    if (!parsed.success) return void errors.push(...rowIssues("questions", i + 1, n, parsed.error.issues));
    if (seen.has(parsed.data.n))
      errors.push({
        row: i + 1,
        questionNumber: parsed.data.n,
        where: "questions",
        message: "رقم سؤال مكرر",
      });
    seen.add(parsed.data.n);
    questions.push(parsed.data);
  });
  if (rawQuestions.length === 0) errors.push({ where: "questions", message: "لا توجد أسئلة في الملف." });

  const signs: ImportSign[] = [];
  rawSigns.forEach((item, i) => {
    const parsed = importSignSchema.safeParse(item);
    if (parsed.success) signs.push(parsed.data);
    else errors.push(...rowIssues("signs", i + 1, undefined, parsed.error.issues));
  });

  const topicOf: Record<number, string> = {};
  for (const q of questions) {
    const slug = ranges.length ? topicForNumber(ranges, q.n) : FALLBACK_TOPIC.slug;
    if (slug) topicOf[q.n] = slug;
    else
      errors.push({ questionNumber: q.n, where: "topics", message: `السؤال ${q.n} خارج كل نطاقات المواضيع` });
  }

  const imageFiles = [
    ...new Set([
      ...questions.flatMap((q) => [
        ...q.images,
        ...(q.optionImages ?? []).filter((x): x is string => Boolean(x)),
      ]),
      ...signs.map((s) => s.image),
    ]),
  ].sort();
  const topics = ranges.length
    ? ranges.map((r, i) => ({ slug: r.slug, nameAr: r.nameAr, order: i + 1 }))
    : [{ ...FALLBACK_TOPIC }];

  return errors.length
    ? { plan: null, errors }
    : { plan: { questions, signs, topics, topicOf, imageFiles }, errors };
}
