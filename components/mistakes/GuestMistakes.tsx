"use client";

import { useEffect, useState } from "react";
import { PracticeSession } from "@/components/practice/PracticeSession";
import { loadReviewQuestions, type ReviewQuestions } from "@/lib/actions/review";
import { mistakeIds } from "@/lib/domain/progress";
import { loadGuestData } from "@/lib/guest/store";
import { REVIEW_BATCH } from "@/lib/review";

type State = { status: "loading" } | { status: "error" } | { status: "ready"; data: ReviewQuestions };

/** Guests: the mistakes list lives on this device; the questions come from the (gated) server. */
export function GuestMistakes() {
  const [ids] = useState(() => mistakeIds(loadGuestData().progress).slice(0, REVIEW_BATCH));
  const [state, setState] = useState<State>({ status: "loading" });

  // Server Functions must not run during render, so the request starts after mount.
  useEffect(() => {
    if (ids.length === 0) return;
    let active = true;
    loadReviewQuestions(ids)
      .then((data) => active && setState({ status: "ready", data }))
      .catch(() => active && setState({ status: "error" }));
    return () => {
      active = false;
    };
  }, [ids]);

  if (ids.length === 0) {
    return <p className="rounded-md border border-line bg-surface p-4">لا توجد أخطاء للمراجعة. أحسنت!</p>;
  }
  if (state.status === "loading") return <p className="text-muted">جارٍ تحميل الأسئلة…</p>;
  if (state.status === "error") {
    return (
      <p role="alert" className="rounded-md bg-bad-soft px-4 py-3 text-bad">
        تعذّر تحميل الأسئلة. تحقّق من الاتصال وأعد تحميل الصفحة.
      </p>
    );
  }
  return (
    <PracticeSession
      questions={state.data.questions}
      inferredBankIds={state.data.inferredBankIds}
      account={null}
      mode="mistakes"
    />
  );
}
