import type { Metadata } from "next";
import { connection } from "next/server";
import { SearchForm } from "@/components/search/SearchForm";
import { SearchResult } from "@/components/search/SearchResult";
import { SignCard } from "@/components/signs/SignCard";
import { searchPublic } from "@/lib/data/search";
import { parseSearchQuery } from "@/lib/domain/arabic";

export const metadata: Metadata = { title: "بحث" };

export default async function SearchPage(props: PageProps<"/search">) {
  await connection();
  const { q } = await props.searchParams;
  const raw = (Array.isArray(q) ? q[0] : q) ?? "";
  const query = parseSearchQuery(raw);
  const results = await searchPublic(query);
  const count = results.questions.length + results.signs.length;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">بحث</h1>
      <SearchForm defaultValue={raw} />
      {query.kind === "empty" ? (
        <p className="text-muted">ابحث برقم السؤال أو رقم الإشارة أو كلمة من نص السؤال.</p>
      ) : (
        <p role="status" className="text-muted">
          {count === 0 ? "لا توجد نتائج. جرّب كلمة أخرى." : `${count} نتيجة`}
        </p>
      )}
      {results.signs.length > 0 ? (
        <section aria-labelledby="sign-results" className="space-y-2">
          <h2 id="sign-results" className="text-lg font-bold">
            إشارات
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {results.signs.map((s) => (
              <SignCard key={s.id} sign={s} />
            ))}
          </ul>
        </section>
      ) : null}
      {results.questions.length > 0 ? (
        <section aria-labelledby="question-results" className="space-y-2">
          <h2 id="question-results" className="text-lg font-bold">
            أسئلة
          </h2>
          <ul className="space-y-3">
            {results.questions.map((hit) => (
              <SearchResult key={hit.question.id} hit={hit} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
