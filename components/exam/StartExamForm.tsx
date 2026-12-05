"use client";

import { useActionState } from "react";
import { startExam, type StartExamState } from "@/lib/actions/exam";

export function StartExamForm({ bankId }: { bankId: string }) {
  const [state, action, pending] = useActionState<StartExamState, FormData>(startExam, {});
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="bankId" value={bankId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-brand px-5 py-3 font-bold text-white disabled:opacity-70"
      >
        {pending ? "جارٍ التحضير…" : "ابدأ امتحاناً تجريبياً"}
      </button>
      {state.error ? (
        <p role="alert" className="text-bad">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
