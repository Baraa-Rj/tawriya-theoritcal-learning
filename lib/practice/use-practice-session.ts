"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type CheckAnswerResult, checkPracticeAnswer } from "@/lib/actions/practice";
import type { PublicQuestion } from "@/lib/data/types";
import { presentQuestion } from "@/lib/domain/exam";
import { PRACTICE_ROUND_SIZE, pickPracticeRound } from "@/lib/domain/practice";
import { mistakeIds } from "@/lib/domain/progress";
import { makeRng } from "@/lib/domain/rng";
import { type AccountSnapshot, accountStore, guestStore, type ProgressStore } from "./progress-store";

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

const NOTE_SAVE_DELAY_MS = 500;

export type PracticeMode = "practice" | "mistakes";

/** Questions still in the mistakes list, weakest first. */
function mistakesRound(questions: readonly PublicQuestion[], store: ProgressStore): PublicQuestion[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  return mistakeIds(store.progress())
    .flatMap((id) => byId.get(id) ?? [])
    .slice(0, PRACTICE_ROUND_SIZE);
}

function newRound(
  questions: readonly PublicQuestion[],
  store: ProgressStore,
  mode: PracticeMode,
): RoundItem[] {
  const rng = makeRng(randomSeed());
  const picked =
    mode === "mistakes"
      ? mistakesRound(questions, store)
      : pickPracticeRound(questions, store.progress(), rng);
  return picked.map((q) => ({ question: q, order: presentQuestion(q, rng).order }));
}

/**
 * Client-only (reads localStorage on first render): load it with ssr: false.
 * `account` is the signed-in learner's progress; without it, progress stays on this device.
 */
export function usePracticeSession(
  questions: readonly PublicQuestion[],
  account: AccountSnapshot | null,
  mode: PracticeMode = "practice",
) {
  const [store] = useState<ProgressStore>(() => (account ? accountStore(account) : guestStore()));
  const [round, setRound] = useState<RoundItem[]>(() => newRound(questions, store, mode));
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnsweredItem>>({});
  const [notes, setNotes] = useState<Record<string, string>>(() => store.notes());
  const noteTimers = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; text: string }>());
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
        const result = await checkPracticeAnswer({
          questionId: current.question.id,
          chosenIndex: chosen,
          mode,
        });
        if (!result.ok) {
          setError(
            result.error === "rate_limited"
              ? "أجبت عن أسئلة كثيرة بسرعة. انتظر دقيقة ثم حاول مرة أخرى."
              : "تعذّر التحقق من الإجابة. حاول مرة أخرى.",
          );
          return;
        }
        setAnswers((prev) => ({ ...prev, [current.question.id]: { chosen, result } }));
        setStorageOk(store.recordAnswer(current.question.id, result.isCorrect));
      } catch {
        setError("تعذّر الاتصال بالخادم. تحقّق من الاتصال وحاول مرة أخرى.");
      } finally {
        setPending(false);
      }
    },
    [current, answers, pending, store, mode],
  );

  const next = useCallback(() => {
    if (current && answers[current.question.id]) setIndex((i) => i + 1);
  }, [current, answers]);

  const flushNote = useCallback(
    async (questionId: string, text: string) => {
      noteTimers.current.delete(questionId);
      setStorageOk(await store.saveNote(questionId, text));
    },
    [store],
  );

  // Notes are saved shortly after typing stops; pending saves are flushed on leave.
  const setNote = useCallback(
    (questionId: string, text: string) => {
      setNotes((prev) => ({ ...prev, [questionId]: text }));
      const pendingSave = noteTimers.current.get(questionId);
      if (pendingSave) clearTimeout(pendingSave.timer);
      const timer = setTimeout(() => void flushNote(questionId, text), NOTE_SAVE_DELAY_MS);
      noteTimers.current.set(questionId, { timer, text });
    },
    [flushNote],
  );

  useEffect(() => {
    const timers = noteTimers.current;
    return () => {
      for (const [questionId, { timer, text }] of timers) {
        clearTimeout(timer);
        void store.saveNote(questionId, text);
      }
      timers.clear();
    };
  }, [store]);

  const restart = useCallback(() => {
    setRound(newRound(questions, store, mode));
    setIndex(0);
    setAnswers({});
    setError(null);
  }, [questions, store, mode]);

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
    storeKind: store.kind,
    /** Questions (of those loaded) still in the mistakes list. */
    mistakesLeft: mistakesRound(questions, store).length,
    correctCount,
    answer,
    next,
    setNote,
    restart,
  };
}
