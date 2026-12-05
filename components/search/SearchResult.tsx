import Link from "next/link";
import { InferredKeyNotice } from "@/components/question/InferredKeyNotice";
import { QuestionImage } from "@/components/question/QuestionImage";
import type { SearchHit } from "@/lib/data/search";
import { letterAt } from "@/lib/practice/letters";

export function SearchResult({ hit }: { hit: SearchHit }) {
  const { question: q, answer } = hit;
  return (
    <li className="space-y-3 rounded-lg border border-line bg-surface p-4">
      <p className="text-sm text-muted">
        رقم {q.number} · {hit.topicName} · {hit.bankTitle}
      </p>
      <h2 className="font-bold">{q.text}</h2>
      {q.images.map((key, i) => (
        <QuestionImage key={key} imageKey={key} alt={`صورة السؤال ${i + 1}`} size={160} />
      ))}
      <ol className="space-y-1">
        {q.options.map((text, i) => (
          <li key={i} className="flex gap-2">
            <span aria-hidden="true" className="font-bold">
              {letterAt(i)}.
            </span>
            <span>{text}</span>
            {q.optionImages?.[i as 0 | 1 | 2 | 3] ? (
              <QuestionImage
                imageKey={q.optionImages[i as 0 | 1 | 2 | 3] ?? ""}
                alt={`صورة الخيار ${letterAt(i)}`}
                size={80}
              />
            ) : null}
          </li>
        ))}
      </ol>
      <details className="rounded-md border border-line p-3">
        <summary className="cursor-pointer font-bold text-brand">إظهار الإجابة</summary>
        <div className="mt-2 space-y-2">
          <p className="font-bold text-ok">
            الإجابة الصحيحة: ({letterAt(answer.correctIndex)}){" "}
            {q.options[answer.correctIndex as 0 | 1 | 2 | 3]}
          </p>
          {answer.officialExplanation ? <p>الشرح الرسمي: {answer.officialExplanation}</p> : null}
          {hit.inferredKey && !answer.answerVerified ? <InferredKeyNotice /> : null}
        </div>
      </details>
      <Link href={`/practice/${q.bankId}/${q.topicId}`} className="inline-block text-brand underline">
        تدرّب على هذا الموضوع
      </Link>
    </li>
  );
}
