import Link from "next/link";

interface Props {
  correct: number;
  total: number;
  onRestart: () => void;
}

export function RoundSummary({ correct, total, onRestart }: Props) {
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
      <p className="text-muted">الأسئلة التي أخطأت فيها أُضيفت إلى قائمة الأخطاء للمراجعة لاحقاً.</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRestart}
          className="rounded-md bg-brand px-4 py-2 font-bold text-white hover:bg-brand-strong"
        >
          جولة جديدة
        </button>
        <Link href="/practice" className="rounded-md border border-line px-4 py-2 font-bold">
          اختر موضوعاً آخر
        </Link>
      </div>
    </section>
  );
}
