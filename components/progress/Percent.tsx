import { formatPercent } from "@/lib/progress-types";

/** Isolated so the bidi algorithm renders "15٪" the same after Arabic text as on its own. */
export function Percent({ value }: { value: number | null }) {
  return (
    <span dir="ltr" className="inline-block">
      {formatPercent(value)}
    </span>
  );
}
