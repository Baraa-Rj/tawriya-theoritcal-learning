import Link from "next/link";
import type { ProgressSummary } from "@/lib/domain/progress";
import { Percent } from "./Percent";

export function StatTiles({ summary, total }: { summary: ProgressSummary; total: number }) {
  return (
    <dl className="grid grid-cols-3 gap-2">
      <div className="rounded-lg border border-line bg-surface p-3">
        <dt className="text-sm text-muted">أجبت عن</dt>
        <dd className="text-xl font-bold">
          {summary.answered} <span className="text-sm font-normal text-muted">من {total}</span>
        </dd>
      </div>
      <div className="rounded-lg border border-line bg-surface p-3">
        <dt className="text-sm text-muted">الدقة</dt>
        <dd className="text-xl font-bold">
          <Percent value={summary.accuracy} />
        </dd>
      </div>
      <div className="rounded-lg border border-line bg-surface p-3">
        <dt className="text-sm text-muted">في قائمة الأخطاء</dt>
        <dd className="text-xl font-bold">
          {summary.mistakes > 0 ? (
            <Link href="/mistakes" className="text-brand underline">
              {summary.mistakes}
            </Link>
          ) : (
            0
          )}
        </dd>
      </div>
    </dl>
  );
}
