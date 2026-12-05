import Link from "next/link";
import type { adminStats } from "@/lib/data/admin-queries";

type Stats = Awaited<ReturnType<typeof adminStats>>;

export function StatsPanel({ stats }: { stats: Stats }) {
  const max = Math.max(1, ...stats.attemptsPerDay.map((d) => d.count));
  return (
    <section aria-labelledby="stats-title" className="space-y-4">
      <h2 id="stats-title" className="text-xl font-bold">
        إحصاءات
      </h2>
      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-line bg-surface p-3">
          <dt className="text-sm text-muted">متعلّمون مسجّلون</dt>
          <dd className="text-2xl font-bold">{stats.learners}</dd>
        </div>
        <div className="rounded-lg border border-line bg-surface p-3">
          <dt className="text-sm text-muted">امتحانات مُسلَّمة</dt>
          <dd className="text-2xl font-bold">{stats.exams}</dd>
        </div>
      </dl>
      <div>
        <h3 className="font-bold">الإجابات يومياً (آخر {stats.attemptsPerDay.length} يوماً)</h3>
        <ol className="mt-2 space-y-1">
          {stats.attemptsPerDay.map((d) => (
            <li key={d.day} className="flex items-center gap-2 text-sm">
              <span className="w-24 shrink-0 text-muted" dir="ltr">
                {d.day}
              </span>
              <span
                className="h-3 rounded-sm bg-brand"
                style={{ width: `${(d.count / max) * 60}%` }}
                aria-hidden="true"
              />
              <span>{d.count}</span>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <h3 className="font-bold">الأسئلة الأصعب (5 محاولات على الأقل)</h3>
        {stats.hardest.length === 0 ? (
          <p className="text-sm text-muted">لا توجد بيانات كافية بعد.</p>
        ) : (
          <ol className="mt-2 space-y-1 text-sm">
            {stats.hardest.map((h) => (
              <li key={h.id}>
                <Link href={`/admin/questions/${h.id}`} className="text-brand underline">
                  {h.bankTitle} · رقم {h.number}
                </Link>{" "}
                · دقة {Math.round(h.accuracy * 100)}٪ من {h.attempts} محاولة
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
