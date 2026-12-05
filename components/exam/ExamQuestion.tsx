import { useEffect, useRef } from "react";
import { OptionButton } from "@/components/question/OptionButton";
import { QuestionImage } from "@/components/question/QuestionImage";
import type { ExamQuestionView } from "@/lib/exam/types";
import { letterAt } from "@/lib/practice/letters";

interface Props {
  question: ExamQuestionView;
  position: number;
  total: number;
  chosen: number | undefined;
  disabled: boolean;
  onChoose: (position: number) => void;
}

export function ExamQuestion({ question, position, total, chosen, disabled, onChoose }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), [question.questionId]);

  return (
    <article aria-labelledby={`eq-${question.questionId}`} className="space-y-4">
      <p className="text-sm text-muted">
        السؤال {position + 1} من {total}
      </p>
      <h2 id={`eq-${question.questionId}`} ref={headingRef} tabIndex={-1} className="text-lg font-bold">
        {question.text}
      </h2>
      {question.images.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {question.images.map((key, i) => (
            <QuestionImage key={key} imageKey={key} alt={`صورة السؤال ${i + 1}`} />
          ))}
        </div>
      ) : null}
      <div role="group" aria-label="الخيارات" className="space-y-2">
        {question.options.map((text, pos) => (
          <OptionButton
            key={pos}
            letter={letterAt(pos)}
            text={text}
            imageKey={question.optionImages?.[pos] ?? null}
            shortcut={pos + 1}
            state={chosen === pos ? "selected" : "idle"}
            disabled={disabled}
            onChoose={() => onChoose(pos)}
          />
        ))}
      </div>
    </article>
  );
}
