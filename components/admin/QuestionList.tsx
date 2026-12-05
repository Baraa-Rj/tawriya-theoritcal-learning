import Link from "next/link";
import type { listBankQuestionsAdmin } from "@/lib/data/admin-queries";

type Row = Awaited<ReturnType<typeof listBankQuestionsAdmin>>[number];

export function QuestionList({
  bankId,
  rows,
  unverifiedOnly,
  q,
}: {
  bankId: string;
  rows: Row[];
  unverifiedOnly: boolean;
  q: string;
}) {
  return (
    <section aria-labelledby="questions-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="questions-title" className="text-xl font-bold">
          الأسئلة ({rows.length})
        </h2>
        <Link
          href={`/admin/banks/${bankId}/questions/new`}
          className="rounded-md bg-brand px-3 py-2 font-bold text-white"
        >
          إضافة سؤال
        </Link>
      </div>
      <form method="get" className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="admin-q">
          بحث في أسئلة البنك
        </label>
        <input
          id="admin-q"
          name="q"
          defaultValue={q}
          placeholder="رقم أو كلمة"
          className="min-w-0 flex-1 rounded-md border border-line bg-surface p-2"
        />
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="unverified"
            value="1"
            defaultChecked={unverifiedOnly}
            className="size-5"
          />
          غير الموثّقة فقط
        </label>
        <button type="submit" className="rounded-md border border-line bg-surface px-3 py-2">
          تصفية
        </button>
      </form>
      <ol className="divide-y divide-line rounded-md border border-line bg-surface">
        {rows.map((row) => (
          <li key={row.id}>
            <Link
              href={`/admin/questions/${row.id}?bank=${bankId}`}
              className="flex items-start gap-3 p-3 hover:bg-paper"
            >
              <span className="w-10 shrink-0 font-bold">{row.number}</span>
              <span className="flex-1">
                <span className="line-clamp-2">{row.text}</span>
                <span className="text-sm text-muted">{row.topic.nameAr}</span>
              </span>
              <span className={`shrink-0 text-sm font-bold ${row.answerVerified ? "text-ok" : "text-warn"}`}>
                {row.answerVerified ? "موثّق" : "غير موثّق"}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
