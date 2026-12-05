"use client";

import { useEffect } from "react";
import { useExamRunner } from "@/lib/exam/use-exam-runner";
import type { ExamView } from "@/lib/exam/types";
import { positionFromKey } from "@/lib/practice/letters";
import { ExamNavigator } from "./ExamNavigator";
import { ExamQuestion } from "./ExamQuestion";
import { ExamTimer } from "./ExamTimer";
import { SubmitPanel } from "./SubmitPanel";

export function ExamRunner({ view }: { view: ExamView }) {
  const r = useExamRunner(view);

  // Keyboard: 1-4 choose, Enter goes to the next question.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest("textarea, input, select") || e.ctrlKey || e.metaKey || e.altKey) return;
      const pos = positionFromKey(e.key);
      if (pos !== null) {
        e.preventDefault();
        void r.choose(pos);
      } else if (e.key === "Enter" && target?.tagName !== "BUTTON" && target?.tagName !== "A") {
        r.goTo(r.index + 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [r]);

  if (!r.current) return null;

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper py-2">
        <ExamTimer remaining={r.remaining} />
        <span className="text-sm text-muted">
          أجبت عن {r.answeredCount} من {r.total}
        </span>
      </div>
      {r.error ? (
        <p role="alert" className="rounded-md bg-bad-soft px-4 py-3 text-bad">
          {r.error}
        </p>
      ) : null}
      <ExamQuestion
        question={r.current}
        position={r.index}
        total={r.total}
        chosen={r.answers[r.current.questionId]}
        disabled={r.submitting || r.remaining <= 0}
        onChoose={(pos) => void r.choose(pos)}
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => r.goTo(r.index - 1)}
          disabled={r.index === 0}
          className="flex-1 rounded-md border border-line bg-surface px-4 py-3 font-bold disabled:opacity-50"
        >
          السابق
        </button>
        <button
          type="button"
          onClick={() => r.goTo(r.index + 1)}
          disabled={r.index === r.total - 1}
          className="flex-1 rounded-md bg-brand px-4 py-3 font-bold text-white disabled:opacity-50"
        >
          التالي
        </button>
      </div>
      <ExamNavigator questions={view.questions} answers={r.answers} index={r.index} onGo={r.goTo} />
      <SubmitPanel unanswered={r.total - r.answeredCount} submitting={r.submitting} onSubmit={r.submit} />
    </div>
  );
}
