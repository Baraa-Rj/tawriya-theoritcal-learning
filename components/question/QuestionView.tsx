import { useEffect, useRef } from "react";
import { letterAt } from "@/lib/practice/letters";
import type { AnsweredItem, RoundItem } from "@/lib/practice/use-practice-session";
import { Feedback } from "./Feedback";
import { NoteBox } from "./NoteBox";
import { type OptionState, OptionButton } from "./OptionButton";
import { QuestionImage } from "./QuestionImage";

interface Props {
  item: RoundItem;
  position: number;
  total: number;
  answered: AnsweredItem | undefined;
  pending: boolean;
  inferredKey: boolean;
  note: string;
  savedTo: "guest" | "account";
  onAnswer: (position: number) => void;
  onNote: (text: string) => void;
  onNext: () => void;
}

function optionState(original: number, answered: AnsweredItem | undefined): OptionState {
  if (!answered) return "idle";
  if (original === answered.result.correctIndex) return "correct";
  if (original === answered.chosen) return "wrong";
  return "dimmed";
}

export function QuestionView(props: Props) {
  const { item, position, total, answered, pending, inferredKey, note, savedTo, onAnswer, onNote, onNext } =
    props;
  const { question, order } = item;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  // Move focus to the new question for keyboard and screen-reader users.
  useEffect(() => headingRef.current?.focus(), [question.id]);
  useEffect(() => {
    if (answered) nextRef.current?.focus();
  }, [answered]);

  const correctPos = answered ? order.indexOf(answered.result.correctIndex) : -1;

  return (
    <article aria-labelledby={`q-${question.id}`} className="space-y-4">
      <p className="text-sm text-muted">
        السؤال {position + 1} من {total} · رقم {question.number} في البنك
      </p>
      <h2 id={`q-${question.id}`} ref={headingRef} tabIndex={-1} className="text-lg font-bold">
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
        {order.map((original, pos) => (
          <OptionButton
            key={original}
            letter={letterAt(pos)}
            text={question.options[original as 0 | 1 | 2 | 3]}
            imageKey={question.optionImages?.[original as 0 | 1 | 2 | 3] ?? null}
            shortcut={pos + 1}
            state={optionState(original, answered)}
            disabled={Boolean(answered) || pending}
            onChoose={() => onAnswer(pos)}
          />
        ))}
      </div>
      {answered ? (
        <>
          <Feedback
            result={answered.result}
            correctLetter={letterAt(correctPos)}
            correctText={question.options[answered.result.correctIndex as 0 | 1 | 2 | 3]}
            inferredKey={inferredKey}
          />
          <NoteBox value={note} onChange={onNote} savedTo={savedTo} />
          <button
            ref={nextRef}
            type="button"
            onClick={onNext}
            className="w-full rounded-md bg-brand px-4 py-3 font-bold text-white hover:bg-brand-strong"
          >
            {position + 1 < total ? "السؤال التالي" : "إنهاء الجولة"}
          </button>
        </>
      ) : (
        <p className="text-sm text-muted">اختر إجابة، أو استخدم المفاتيح 1 إلى 4.</p>
      )}
    </article>
  );
}
