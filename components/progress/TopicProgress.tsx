import Link from "next/link";
import type { TopicStat } from "@/lib/domain/topics";
import { Percent } from "./Percent";

interface Props {
  bankId: string;
  topics: { id: string; nameAr: string }[];
  stats: TopicStat[];
}

export function TopicProgress({ bankId, topics, stats }: Props) {
  return (
    <ul className="space-y-2">
      {topics.map((t, i) => {
        const s = stats[i];
        if (!s) return null;
        const covered = s.total ? s.answered / s.total : 0;
        return (
          <li key={t.id} className="space-y-1 rounded-md border border-line bg-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <Link href={`/practice/${bankId}/${t.id}`} className="font-bold hover:text-brand">
                {t.nameAr}
              </Link>
              <span className="text-sm">
                الدقة: <Percent value={s.accuracy} />
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={`أجبت عن ${s.answered} من ${s.total} في ${t.nameAr}`}
              aria-valuemin={0}
              aria-valuemax={s.total}
              aria-valuenow={s.answered}
              className="h-2 overflow-hidden rounded-full bg-line"
            >
              <div className="h-full bg-brand" style={{ width: `${Math.round(covered * 100)}%` }} />
            </div>
            <p className="text-sm text-muted">
              أجبت عن {s.answered} من {s.total}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
