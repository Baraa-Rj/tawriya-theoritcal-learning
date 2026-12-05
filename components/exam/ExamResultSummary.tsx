import Link from "next/link";
import type { ExamResultView } from "@/lib/exam/types";
import { formatClock } from "@/lib/format";

export function ExamResultSummary({ result }: { result: ExamResultView }) {
  return (
    <section
      aria-labelledby="result-title"
      className={`space-y-3 rounded-lg border-2 p-4 ${result.passed ? "border-ok bg-ok-soft" : "border-bad bg-bad-soft"}`}
    >
      <h1 id="result-title" className="text-2xl font-bold">
        {result.passed ? "ناجح" : "لم تنجح هذه المرة"}
      </h1>
      <p className="text-3xl font-bold" aria-label={`${result.score} إجابة صحيحة من ${result.total}`}>
        {result.score} من {result.total}
      </p>
      <p>
        علامة النجاح: {result.passMark} إجابة صحيحة على الأقل · المدة:{" "}
        {formatClock(result.submittedAt - result.startedAt)}
      </p>
      <p className="text-sm text-muted">{result.bankTitle}</p>
      <Link href="/exam" className="inline-block rounded-md bg-brand px-4 py-2 font-bold text-white">
        امتحان جديد
      </Link>
    </section>
  );
}
