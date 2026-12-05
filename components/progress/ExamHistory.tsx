import Link from "next/link";
import { type ExamHistoryEntry, formatDate } from "@/lib/progress-types";

export function ExamHistory({ history }: { history: ExamHistoryEntry[] }) {
  return (
    <section aria-labelledby="history-title" className="space-y-2">
      <h2 id="history-title" className="text-lg font-bold">
        آخر الامتحانات التجريبية
      </h2>
      {history.length === 0 ? (
        <p className="text-muted">لم تُكمل امتحاناً تجريبياً بعد.</p>
      ) : (
        <ol className="space-y-2">
          {history.map((e) => (
            <li key={e.id}>
              <Link
                href={`/exam/${e.id}/results`}
                className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface p-3 hover:border-brand"
              >
                <span>
                  <span className="font-bold">
                    {e.score} من {e.total}
                  </span>{" "}
                  <span className="text-sm text-muted">· {formatDate(e.submittedAt)}</span>
                </span>
                <span className={`text-sm font-bold ${e.passed ? "text-ok" : "text-bad"}`}>
                  {e.passed ? "ناجح" : "راسب"}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
