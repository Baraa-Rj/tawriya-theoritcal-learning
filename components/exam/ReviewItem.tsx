import { InferredKeyNotice } from "@/components/question/InferredKeyNotice";
import { QuestionImage } from "@/components/question/QuestionImage";
import type { ExamReviewItem } from "@/lib/exam/types";
import { letterAt } from "@/lib/practice/letters";

function optionStyle(pos: number, item: ExamReviewItem): { className: string; label?: string } {
  if (pos === item.correctPosition) return { className: "border-ok bg-ok-soft", label: "الإجابة الصحيحة" };
  if (pos === item.chosenPosition) return { className: "border-bad bg-bad-soft", label: "إجابتك (خاطئة)" };
  return { className: "border-line bg-surface" };
}

export function ReviewItem({
  item,
  index,
  inferredKey,
}: {
  item: ExamReviewItem;
  index: number;
  inferredKey: boolean;
}) {
  const correct = item.chosenPosition === item.correctPosition;
  return (
    <li className="space-y-3 rounded-lg border border-line bg-surface p-4">
      <p className="text-sm text-muted">
        السؤال {index + 1} · رقم {item.number} في البنك ·{" "}
        <span className={correct ? "font-bold text-ok" : "font-bold text-bad"}>
          {correct ? "صحيح" : item.chosenPosition === null ? "بلا إجابة" : "خطأ"}
        </span>
      </p>
      <h3 className="font-bold">{item.text}</h3>
      {item.images.map((key, i) => (
        <QuestionImage key={key} imageKey={key} alt={`صورة السؤال ${i + 1}`} />
      ))}
      <ul className="space-y-2">
        {item.options.map((text, pos) => {
          const style = optionStyle(pos, item);
          const image = item.optionImages?.[pos] ?? null;
          return (
            <li key={pos} className={`flex items-start gap-3 rounded-md border-2 p-3 ${style.className}`}>
              <span aria-hidden="true" className="font-bold">
                {letterAt(pos)}
              </span>
              <span className="flex flex-1 flex-col gap-1">
                <span>{text}</span>
                {image ? (
                  <QuestionImage imageKey={image} alt={`صورة الخيار ${letterAt(pos)}`} size={120} />
                ) : null}
                {style.label ? <span className="text-sm font-bold">{style.label}</span> : null}
              </span>
            </li>
          );
        })}
      </ul>
      {item.officialExplanation ? (
        <p>
          <span className="font-bold">الشرح الرسمي: </span>
          {item.officialExplanation}
        </p>
      ) : null}
      {inferredKey && !item.answerVerified ? <InferredKeyNotice /> : null}
    </li>
  );
}
