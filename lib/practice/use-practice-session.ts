"use client";

import { useCallback, useState } from "react";
import { type CheckAnswerResult, checkPracticeAnswer } from "@/lib/actions/practice";
import type { PublicQuestion } from "@/lib/data/types";
import { presentQuestion } from "@/lib/domain/exam";
import { pickPracticeRound } from "@/lib/domain/practice";
import { recordAnswer } from "@/lib/domain/progress";
import { makeRng } from "@/lib/domain/rng";
import { loadGuestData, saveGuestData } from "@/lib/guest/store";

export type CheckedAnswer = Extract<CheckAnswerResult, { ok: true }>;
export interface RoundItem {
  question: PublicQuestion;
  /** order[position] = original option index shown at that position. */
  order: number[];
}
export interface AnsweredItem {
  chosen: number;
  result: CheckedAnswer;
}

function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? Date.now();
}

function newRound(questions: readonly PublicQuestion[]): RoundItem[] {
  const rng = makeRng(randomSeed());
  const picked = pickPracticeRound(questions, loadGuestData().progress, rng);
  return picked.map((q) => ({ question: q, order: presentQuestion(q, rng).order }));
}

/** Client-only (reads localStorage on first render): load it with ssr: false. */
export function usePracticeSession(questions: readonly PublicQuestion[]) {
  const [round, setRound] = useState<RoundItem[]>(() => newRound(questions));
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnsweredItem>>({});
  const [notes, setNotes] = useState<Record<string, string>>(() => loadGuestData().notes);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storageOk, setStorageOk] = useState(true);

  const current = round[index];
  const finished = round.length > 0 && index >= round.length;

  const answer = useCallback(
    async (position: number) => {
      if (!current || answers[current.question.id] || pending) return;
      const chosen = current.order[position];
      if (chosen === undefined) return;
      setPending(true);
      setError(null);
      try {
        const result = await checkPracticeAnswer({ questionId: current.question.id, chosenIndex: chosen });
        if (!result.ok) {
          setError("تعذّر التحقق من الإجابة. حاول مرة أخرى.");
          return;
        }
        setAnswers((prev) => ({ ...prev, [current.question.id]: { chosen, result } }));
        const data = loadGuestData();
        data.progress[current.question.id] = recordAnswer(
          data.progress[current.question.id],
          result.isCorrect,
          Date.now(),
        );
        setStorageOk(saveGuestData(data));
      } catch {
        setError("تعذّر الاتصال بالخادم. تحقّق من الاتصال وحاول مرة أخرى.");
      } finally {
        setPending(false);
      }
    },
    [current, answers, pending],
  );

  const next = useCallback(() => {
    if (current && answers[current.question.id]) setIndex((i) => i + 1);
  }, [current, answers]);

  const setNote = useCallback((questionId: string, text: string) => {
    setNotes((prev) => ({ ...prev, [questionId]: text }));
    const data = loadGuestData();
    if (text.trim()) data.notes[questionId] = text;
    else delete data.notes[questionId];
    setStorageOk(saveGuestData(data));
  }, []);

  const restart = useCallback(() => {
    setRound(newRound(questions));
    setIndex(0);
    setAnswers({});
    setError(null);
  }, [questions]);

  const correctCount = Object.values(answers).filter((a) => a.result.isCorrect).length;

  return {
    round,
    index,
    current,
    finished,
    answers,
    notes,
    pending,
    error,
    storageOk,
    correctCount,
    answer,
    next,
    setNote,
    restart,
  };
}
