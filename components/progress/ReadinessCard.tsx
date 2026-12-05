import Link from "next/link";
import { examReadiness } from "@/lib/domain/readiness";
import type { ExamHistoryEntry } from "@/lib/progress-types";

export function ReadinessCard({ history }: { history: ExamHistoryEntry[] }) {
  const r = examReadiness(history);
  const style =
    r.status === "ready"
      ? "border-ok bg-ok-soft"
      : r.status === "not_yet"
        ? "border-warn bg-warn-soft"
        : "border-line bg-surface";
  return (
    <section aria-labelledby="ready-title" className={`space-y-2 rounded-lg border-2 p-4 ${style}`}>
      <h2 id="ready-title" className="text-lg font-bold">
        جاهز للامتحان؟
      </h2>
      <p>
        {r.status === "ready"
          ? `نعم على الأرجح: نجحت في آخر ${r.passedInRow} امتحانات تجريبية.`
          : r.status === "not_yet"
            ? `ليس بعد: تحتاج النجاح في آخر ${r.needed} امتحانات تجريبية متتالية (نجحت في ${r.passedInRow}).`
            : `أكمل ${r.needed} امتحانات تجريبية لنقدّر جاهزيتك (أكملت ${r.exams}).`}
      </p>
      <p className="text-sm text-muted">
        تقدير تقريبي من الامتحانات التجريبية فقط، وإعداداتها قد لا تطابق الامتحان الرسمي.
      </p>
      <Link href="/exam" className="inline-block rounded-md bg-brand px-4 py-2 font-bold text-white">
        امتحان تجريبي
      </Link>
    </section>
  );
}
