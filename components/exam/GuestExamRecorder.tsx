"use client";

import { useEffect } from "react";
import { guestStore } from "@/lib/practice/progress-store";

const RECORDED_KEY = "tawriya:guest:v1:exams-recorded";

/** Guests: add this exam's results to the progress kept on this device (once per exam). */
export function GuestExamRecorder({
  examId,
  outcomes,
}: {
  examId: string;
  outcomes: { questionId: string; isCorrect: boolean }[];
}) {
  useEffect(() => {
    try {
      const recorded: string[] = JSON.parse(localStorage.getItem(RECORDED_KEY) ?? "[]");
      if (recorded.includes(examId)) return;
      const store = guestStore();
      for (const o of outcomes) store.recordAnswer(o.questionId, o.isCorrect);
      localStorage.setItem(RECORDED_KEY, JSON.stringify([...recorded, examId].slice(-50)));
    } catch {
      // Storage unavailable: the exam result itself is safe on the server.
    }
  }, [examId, outcomes]);
  return null;
}
