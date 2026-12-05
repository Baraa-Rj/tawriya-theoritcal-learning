import Link from "next/link";
import { connection } from "next/server";
import { BankRulesNote } from "@/components/landing/BankRulesNote";
import { getCurrentUser } from "@/lib/auth/session";
import { listPublicBanks, listPublicCategories } from "@/lib/data/public";
import { site } from "@/lib/site";

export default async function HomePage() {
  await connection();
  const [categories, banks, user] = await Promise.all([
    listPublicCategories(),
    listPublicBanks(),
    getCurrentUser(),
  ]);

  return (
    <div className="space-y-8">
      <section aria-labelledby="home-title" className="space-y-3">
        <h1 id="home-title" className="text-2xl font-bold">
          تدرّب على امتحان النظري (التؤوريا)
        </h1>
        <p className="text-muted">{site.description}</p>
        <Link
          href="/practice"
          className="inline-block rounded-md bg-brand px-5 py-3 font-bold text-white hover:bg-brand-strong"
        >
          ابدأ التدرّب
        </Link>
        <p className="text-sm text-muted">
          {user ? "تقدّمك محفوظ في حسابك." : "بدون تسجيل. تقدّمك يُحفظ على هذا الجهاز."}
        </p>
      </section>

      <section aria-labelledby="how-title" className="space-y-2">
        <h2 id="how-title" className="text-xl font-bold">
          كيف يعمل التدرّب هنا؟
        </h2>
        <ul className="list-disc space-y-1 ps-6">
          <li>اختر موضوعاً وأجب عن جولة من 20 سؤالاً، تبدأ بالأسئلة التي لم تجرّبها.</li>
          <li>تظهر الإجابة الصحيحة فور اختيارك.</li>
          <li>اكتب شرحك الخاص تحت كل سؤال، فكتابة القاعدة بكلماتك تثبّتها.</li>
          <li>الأسئلة التي تخطئ فيها تُحفظ لتراجعها لاحقاً.</li>
        </ul>
      </section>

      <section aria-labelledby="cats-title" className="space-y-2">
        <h2 id="cats-title" className="text-xl font-bold">
          فئات الرخص المتاحة
        </h2>
        {categories.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <li key={c.id} className="rounded-full border border-line bg-surface px-4 py-1">
                {c.nameAr}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">لا توجد بنوك أسئلة متاحة حالياً. نعمل على إضافة مصادر مرخّصة.</p>
        )}
      </section>

      {banks.length > 0 ? (
        <section aria-labelledby="exam-title" className="space-y-2">
          <h2 id="exam-title" className="text-xl font-bold">
            إعدادات الامتحان التجريبي
          </h2>
          <ul className="space-y-2">
            {banks.map((b) => (
              <BankRulesNote key={b.id} bank={b} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
