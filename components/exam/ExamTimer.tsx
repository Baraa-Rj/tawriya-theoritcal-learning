import { formatClock } from "@/lib/format";

const ANNOUNCE_AT_MINUTES = [10, 5, 1];

/** Visible countdown; screen readers hear it only at 10, 5 and 1 minutes left. */
export function ExamTimer({ remaining }: { remaining: number }) {
  const minutesLeft = Math.ceil(remaining / 60_000);
  const low = remaining <= 5 * 60_000;
  const announce = ANNOUNCE_AT_MINUTES.includes(minutesLeft) && remaining % 60_000 > 58_000;
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted">الوقت المتبقي</span>
      <span
        role="timer"
        aria-label={`الوقت المتبقي ${formatClock(remaining)}`}
        dir="ltr"
        className={`rounded-md px-2 py-1 font-mono text-lg font-bold tabular-nums ${low ? "bg-bad-soft text-bad" : "bg-paper"}`}
      >
        {formatClock(remaining)}
      </span>
      <span className="sr-only" aria-live="polite">
        {announce ? `بقي ${minutesLeft} ${minutesLeft === 1 ? "دقيقة" : "دقائق"}` : ""}
      </span>
    </div>
  );
}
