import type { CheckedAnswer } from "@/lib/practice/use-practice-session";
import { InferredKeyNotice } from "./InferredKeyNotice";

interface Props {
  result: CheckedAnswer;
  correctLetter: string;
  correctText: string;
  inferredKey: boolean;
}

export function Feedback({ result, correctLetter, correctText, inferredKey }: Props) {
  return (
    <div role="status" className="space-y-2">
      <p
        className={`rounded-md px-4 py-3 font-bold ${result.isCorrect ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}
      >
        {result.isCorrect
          ? "إجابة صحيحة."
          : `إجابة خاطئة. الإجابة الصحيحة: (${correctLetter}) ${correctText}`}
      </p>
      {result.officialExplanation ? (
        <p className="rounded-md border border-line bg-surface px-4 py-3">
          <span className="font-bold">الشرح الرسمي: </span>
          {result.officialExplanation}
        </p>
      ) : null}
      {inferredKey && !result.answerVerified ? <InferredKeyNotice /> : null}
    </div>
  );
}
