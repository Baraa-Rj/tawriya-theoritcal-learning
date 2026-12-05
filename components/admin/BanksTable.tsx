import Link from "next/link";
import type { listBanksAdmin } from "@/lib/data/admin-queries";
import { LICENSE_LABELS } from "@/lib/admin/labels";

type Bank = Awaited<ReturnType<typeof listBanksAdmin>>[number];

export function BanksTable({ banks }: { banks: Bank[] }) {
  if (banks.length === 0) return <p className="text-muted">لا توجد بنوك بعد.</p>;
  return (
    <ul className="space-y-2">
      {banks.map((b) => (
        <li key={b.id}>
          <Link
            href={`/admin/banks/${b.id}`}
            className="block space-y-1 rounded-md border border-line bg-surface p-3 hover:border-brand"
          >
            <span className="block font-bold">
              {b.title} ({b.category}، {b.year})
            </span>
            <span className="block text-sm">
              {LICENSE_LABELS[b.licenseStatus]} · {b.isActive ? "مفعّل" : "غير مفعّل"} ·{" "}
              <span className={b.isPublic ? "font-bold text-ok" : "font-bold text-bad"}>
                {b.isPublic ? "ظاهر للعموم" : "مخفي عن العموم"}
              </span>
            </span>
            <span className="block text-sm text-muted">
              {b.questions} سؤالاً · إجابات موثّقة: {b.verified}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
