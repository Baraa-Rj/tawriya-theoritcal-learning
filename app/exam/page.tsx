import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { StartExamForm } from "@/components/exam/StartExamForm";
import { findActiveExam } from "@/lib/data/exams";
import { listPublicBanks } from "@/lib/data/public";
import { currentExamOwner } from "@/lib/exam/owner";

export const metadata: Metadata = { title: "امتحان تجريبي" };

export default async function ExamStartPage() {
  await connection();
  const [banks, owner] = await Promise.all([listPublicBanks(), currentExamOwner()]);
  const active = owner ? await Promise.all(banks.map((b) => findActiveExam(owner, b.id))) : [];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">امتحان تجريبي</h1>
        <p className="text-muted">
          أسئلة عشوائية من البنك بوقت محدّد. يُصحَّح الامتحان على الخادم عند التسليم، وتظهر الإجابات الصحيحة بعده
          فقط.
        </p>
      </div>
      {banks.length === 0 ? (
        <p className="rounded-md border border-line bg-surface p-4">لا توجد بنوك أسئلة متاحة حالياً.</p>
      ) : null}
      <ul className="space-y-4">
        {banks.map((bank, i) => {
          const r = bank.examRules;
          const running = active[i];
          return (
            <li key={bank.id} className="space-y-3 rounded-lg border border-line bg-surface p-4">
              <h2 className="text-lg font-bold">{bank.title}</h2>
              <p>
                {r.questionCount} سؤالاً · {r.minutes} دقيقة · النجاح بـ {r.passMark} إجابة صحيحة
              </p>
              {!r.verified ? (
                <p className="text-sm text-warn">هذه الإعدادات افتراضية ولم نتحقق منها من مصدر رسمي بعد.</p>
              ) : null}
              {running ? (
                <Link
                  href={`/exam/${running.id}`}
                  className="inline-block rounded-md bg-brand px-5 py-3 font-bold text-white"
                >
                  متابعة الامتحان الجاري
                </Link>
              ) : (
                <StartExamForm bankId={bank.id} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
