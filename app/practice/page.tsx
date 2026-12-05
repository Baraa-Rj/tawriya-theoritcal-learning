import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { InferredKeyBankNotice } from "@/components/practice/InferredKeyBankNotice";
import { listPublicBanks, listPublicTopics } from "@/lib/data/public";

export const metadata: Metadata = { title: "التدرّب حسب الموضوع" };

export default async function PracticeIndexPage() {
  await connection();
  const banks = await listPublicBanks();
  const withTopics = await Promise.all(
    banks.map(async (b) => ({ bank: b, topics: await listPublicTopics(b.id) })),
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">التدرّب حسب الموضوع</h1>
      {withTopics.length === 0 ? (
        <p className="rounded-md border border-line bg-surface p-4">لا توجد بنوك أسئلة متاحة حالياً.</p>
      ) : null}
      {withTopics.map(({ bank, topics }) => (
        <section key={bank.id} aria-labelledby={`bank-${bank.id}`} className="space-y-3">
          <div>
            <h2 id={`bank-${bank.id}`} className="text-xl font-bold">
              {bank.title}
            </h2>
            <p className="text-sm text-muted">
              {bank.categoryNameAr} · {bank.year} · المصدر: {bank.source}
            </p>
          </div>
          {bank.answerKeyMethod === "inferred_first_option" ? <InferredKeyBankNotice /> : null}
          <ul className="grid gap-2 sm:grid-cols-2">
            {topics.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/practice/${bank.id}/${t.id}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface p-4 hover:border-brand"
                >
                  <span className="font-bold">{t.nameAr}</span>
                  <span className="text-sm text-muted">عدد الأسئلة: {t.questionCount}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
