import Link from "next/link";
import type { PracticeMode } from "@/lib/practice/use-practice-session";

interface Props {
  correct: number;
  total: number;
  mode: PracticeMode;
  mistakesLeft: number;
  onRestart: () => void;
}

export function RoundSummary({ correct, total, mode, mistakesLeft, onRestart }: Props) {
  const reviewing = mode === "mistakes";
  const canContinue = !reviewing || mistakesLeft > 0;
  return (
    <section
      aria-labelledby="summary-title"
      className="space-y-4 rounded-lg border border-line bg-surface p-4"
    >
      <h2 id="summary-title" className="text-xl font-bold">
        انتهت الجولة
      </h2>
      <p className="text-3xl font-bold" aria-label={`${correct} إجابات صحيحة من ${total}`}>
        {correct} من {total}
      </p>
      <p className="text-muted">
        {reviewing
          ? mistakesLeft > 0
            ? `بقي في قائمة الأخطاء ${mistakesLeft} سؤالاً. يخرج السؤال من القائمة بعد إجابتين صحيحتين متتاليتين.`
            : "أفرغت قائمة الأخطاء. أحسنت!"
          : "الأسئلة التي أخطأت فيها أُضيفت إلى قائمة الأخطاء للمراجعة لاحقاً."}
      </p>
      <div className="flex flex-wrap gap-2">
        {canContinue ? (
          <button
            type="button"
            onClick={onRestart}
            className="rounded-md bg-brand px-4 py-2 font-bold text-white hover:bg-brand-strong"
          >
            {reviewing ? "جولة أخطاء أخرى" : "جولة جديدة"}
          </button>
        ) : null}
        <Link
          href={reviewing ? "/progress" : "/practice"}
          className="rounded-md border border-line px-4 py-2 font-bold"
        >
          {reviewing ? "تقدّمي" : "اختر موضوعاً آخر"}
        </Link>
      </div>
    </section>
  );
}
