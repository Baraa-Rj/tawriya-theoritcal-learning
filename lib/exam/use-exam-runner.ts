"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { saveAnswer, submitExam } from "@/lib/actions/exam";
import { remainingMs } from "@/lib/domain/exam";
import type { ExamView } from "./types";

const ERRORS: Record<string, string> = {
  closed: "انتهى وقت الامتحان. جارٍ التسليم…",
  rate_limited: "طلبات كثيرة بسرعة. انتظر لحظة ثم أعد المحاولة.",
  default: "تعذّر حفظ إجابتك. تحقّق من الاتصال وأعد المحاولة.",
};

export function useExamRunner(view: ExamView) {
  const { serverNow } = view;
  // Server time minus device time, so a wrong device clock cannot change the deadline shown.
  const [offset] = useState(() => serverNow - Date.now());
  // Start from the server time so the server and browser render the same clock.
  const [now, setNow] = useState(serverNow);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>(view.answers);
  const [error, setError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();
  const submitted = useRef(false);
  const inFlight = useRef(new Set<Promise<unknown>>());

  const remaining = remainingMs(view.deadline, now);
  const total = view.questions.length;
  const current = view.questions[index];
  const answeredCount = view.questions.filter((q) => answers[q.questionId] !== undefined).length;

  const submit = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    startSubmit(async () => {
      // Let answers that are still being saved reach the server first.
      await Promise.allSettled([...inFlight.current]);
      await submitExam(view.id);
    });
  }, [view.id]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now() + offset), 1000);
    return () => clearInterval(timer);
  }, [offset]);

  // Time is up: submit. The server enforces the deadline regardless.
  useEffect(() => {
    if (remaining <= 0) submit();
  }, [remaining, submit]);

  const choose = useCallback(
    async (position: number) => {
      if (!current || submitted.current || remaining <= 0) return;
      const questionId = current.questionId;
      const previous = answers[questionId];
      setAnswers((a) => ({ ...a, [questionId]: position }));
      setError(null);
      const request = saveAnswer({ sessionId: view.id, questionId, position }).catch(() => "error");
      inFlight.current.add(request);
      const result = await request;
      inFlight.current.delete(request);
      if (result === "ok") return;
      setAnswers((a) => {
        const next = { ...a };
        if (previous === undefined) delete next[questionId];
        else next[questionId] = previous;
        return next;
      });
      setError(ERRORS[result] ?? ERRORS.default ?? null);
      if (result === "closed") submit();
    },
    [current, answers, remaining, view.id, submit],
  );

  const goTo = useCallback((i: number) => setIndex(Math.max(0, Math.min(total - 1, i))), [total]);

  return {
    index,
    current,
    total,
    answers,
    answeredCount,
    remaining,
    error,
    submitting,
    choose,
    goTo,
    submit,
  };
}
