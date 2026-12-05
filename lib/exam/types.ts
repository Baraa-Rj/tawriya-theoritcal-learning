/** Shapes sent to the browser during and after a mock exam. */

/** A question as shown in the exam: options already in display order, no answer key. */
export interface ExamQuestionView {
  questionId: string;
  number: number;
  text: string;
  options: string[];
  images: string[];
  optionImages: (string | null)[] | null;
}

export interface ExamView {
  id: string;
  bankTitle: string;
  startedAt: number;
  deadline: number;
  /** Server time when this view was generated (the client corrects its clock with it). */
  serverNow: number;
  questions: ExamQuestionView[];
  /** { [questionId]: display position chosen } */
  answers: Record<string, number>;
}

export interface ExamReviewItem extends ExamQuestionView {
  chosenPosition: number | null;
  correctPosition: number;
  officialExplanation: string | null;
  answerVerified: boolean;
}

export interface ExamResultView {
  id: string;
  bankTitle: string;
  score: number;
  total: number;
  passMark: number;
  passed: boolean;
  startedAt: number;
  submittedAt: number;
  inferredKey: boolean;
  /** Null when the bank is no longer public: the score stays, the questions are hidden. */
  review: ExamReviewItem[] | null;
}

export type ExamOwner = { userId: string } | { guestTokenHash: string };
