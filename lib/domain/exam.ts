import { type Rng, shuffle } from "./rng";

/** The parts of a question the study logic needs. */
export interface DomainQuestion {
  id: string;
  options: readonly string[];
  correctIndex: number;
}

/** A question as presented: `order[k]` is the original option index shown at position k. */
export interface ExamItem {
  id: string;
  order: number[];
}

/** { [questionId]: original option index chosen } */
export type Answers = Readonly<Record<string, number>>;

export interface ExamResult {
  correct: number;
  total: number;
  passed: boolean;
  /** Ids answered wrongly or left unanswered, in exam order. */
  wrong: string[];
}

export interface ExamRulesInput {
  questionCount: number;
  passMark: number;
  minutes: number;
}

/** Fallback rules. NOT verified against an official source; banks store their own. */
export const DEFAULT_EXAM_RULES: Readonly<ExamRulesInput> = Object.freeze({
  questionCount: 30,
  passMark: 26,
  minutes: 40,
});

const ALL_CORRECT = /جميع ال(ا|إ)جابات صحيحة/;

/**
 * Present a question with its options in a random order.
 * Options like "all answers are correct" are kept last so they still read naturally.
 */
export function presentQuestion(question: Pick<DomainQuestion, "id" | "options">, rng: Rng): ExamItem {
  const pinned: number[] = [];
  const free: number[] = [];
  question.options.forEach((text, i) => {
    if (ALL_CORRECT.test(text)) pinned.push(i);
    else free.push(i);
  });
  return { id: question.id, order: shuffle(free, rng).concat(pinned) };
}

/** Picks up to `size` distinct questions at random and shuffles each one's options. */
export function buildExam(
  questions: readonly Pick<DomainQuestion, "id" | "options">[],
  size: number,
  rng: Rng,
): ExamItem[] {
  const picked = shuffle(questions, rng).slice(0, Math.min(size, questions.length));
  return picked.map((q) => presentQuestion(q, rng));
}

/** The pass mark can never exceed the number of questions actually in the exam. */
export function effectivePassMark(passMark: number, itemCount: number): number {
  return Math.min(passMark, itemCount);
}

export function scoreExam(
  items: readonly ExamItem[],
  answers: Answers,
  byId: Readonly<Record<string, Pick<DomainQuestion, "correctIndex">>>,
  passMark: number,
): ExamResult {
  let correct = 0;
  const wrong: string[] = [];
  for (const item of items) {
    const q = byId[item.id];
    if (!q) throw new Error(`Unknown question in exam: ${item.id}`);
    if (answers[item.id] === q.correctIndex) correct += 1;
    else wrong.push(item.id);
  }
  return { correct, total: items.length, passed: correct >= passMark, wrong };
}

export function unansweredCount(items: readonly ExamItem[], answers: Answers): number {
  return items.filter((it) => answers[it.id] === undefined).length;
}
