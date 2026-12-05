"use client";

import { useEffect } from "react";
import { QuestionView } from "@/components/question/QuestionView";
import type { PublicQuestion } from "@/lib/data/types";
import { positionFromKey } from "@/lib/practice/letters";
import type { AccountSnapshot } from "@/lib/practice/progress-store";
import { type PracticeMode, usePracticeSession } from "@/lib/practice/use-practice-session";
import { RoundSummary } from "./RoundSummary";

interface Props {
  questions: PublicQuestion[];
  /** Banks whose answer key is inferred: their unverified answers carry a notice. */
  inferredBankIds: string[];
  mode?: PracticeMode;
  /** Signed-in learner's progress; null for guests (progress stays on this device). */
  account: AccountSnapshot | null;
}

export function PracticeSession({ questions, inferredBankIds, account, mode = "practice" }: Props) {
  const s = usePracticeSession(questions, account, mode);

  // Keyboard: 1-4 answer, Enter goes to the next question (not while typing a note).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest("textarea, input, select") || e.ctrlKey || e.metaKey || e.altKey) return;
      const pos = positionFromKey(e.key);
      if (pos !== null) {
        e.preventDefault();
        void s.answer(pos);
      } else if (e.key === "Enter" && target?.tagName !== "BUTTON" && target?.tagName !== "A") {
        s.next();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s]);

  if (s.round.length === 0) {
    return (
      <p className="rounded-md border border-line bg-surface p-4">
        {mode === "mistakes" ? "لا توجد أخطاء للمراجعة. أحسنت!" : "لا توجد أسئلة في هذا الموضوع بعد."}
      </p>
    );
  }
  if (s.finished) {
    return (
      <RoundSummary
        correct={s.correctCount}
        total={s.round.length}
        mode={mode}
        mistakesLeft={s.mistakesLeft}
        onRestart={s.restart}
      />
    );
  }
  const current = s.current;
  if (!current) return null;

  return (
    <div className="space-y-3">
      <progress
        className="h-2 w-full accent-brand"
        max={s.round.length}
        value={s.index}
        aria-label={`التقدّم في الجولة: ${s.index} من ${s.round.length}`}
      />
      {s.error ? (
        <p role="alert" className="rounded-md bg-bad-soft px-4 py-3 text-bad">
          {s.error}
        </p>
      ) : null}
      {!s.storageOk ? (
        <p role="alert" className="rounded-md bg-warn-soft px-4 py-3 text-warn">
          {s.storeKind === "account"
            ? "تعذّر حفظ شرحك في حسابك. حاول مرة أخرى."
            : "تعذّر حفظ تقدّمك في هذا المتصفح."}
        </p>
      ) : null}
      <QuestionView
        item={current}
        position={s.index}
        total={s.round.length}
        answered={s.answers[current.question.id]}
        pending={s.pending}
        inferredKey={inferredBankIds.includes(current.question.bankId)}
        note={s.notes[current.question.id] ?? ""}
        savedTo={s.storeKind}
        onAnswer={(pos) => void s.answer(pos)}
        onNote={(text) => s.setNote(current.question.id, text)}
        onNext={s.next}
      />
    </div>
  );
}
