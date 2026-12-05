import type { AnswerKeyMethod } from "@/generated/prisma/enums";

/** Shapes returned by the public data layer. Safe to pass to client components. */

export type FourStrings = [string, string, string, string];
export type FourImageKeys = [string | null, string | null, string | null, string | null];

export interface PublicCategory {
  id: string;
  slug: string;
  nameAr: string;
}

export interface PublicExamRules {
  questionCount: number;
  passMark: number;
  minutes: number;
  /** False while the rules are defaults not checked against an official source. */
  verified: boolean;
}

export interface PublicBank {
  id: string;
  categorySlug: string;
  categoryNameAr: string;
  year: number;
  title: string;
  source: string;
  answerKeyMethod: AnswerKeyMethod;
  examRules: PublicExamRules;
}

export interface PublicTopic {
  id: string;
  slug: string;
  nameAr: string;
  order: number;
  questionCount: number;
}

/** A question as learners see it before answering: no correct answer, no explanation. */
export interface PublicQuestion {
  id: string;
  bankId: string;
  topicId: string;
  number: number;
  text: string;
  options: FourStrings;
  images: string[];
  optionImages: FourImageKeys | null;
  answerVerified: boolean;
}

/** Revealed only after the learner has answered (or the exam is submitted). */
export interface PublicAnswerKey {
  questionId: string;
  correctIndex: number;
  officialExplanation: string | null;
  answerVerified: boolean;
}

export interface PublicSign {
  id: string;
  code: string;
  imageKey: string;
  meaningAr: string | null;
}
