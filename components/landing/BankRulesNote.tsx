import type { PublicBank } from "@/lib/data/types";

/** Mock-exam settings of a bank, with an honest note when they are unverified. */
export function BankRulesNote({ bank }: { bank: PublicBank }) {
  const r = bank.examRules;
  return (
    <li className="space-y-1 rounded-md border border-line bg-surface p-3">
      <p className="font-bold">
        {bank.title} ({bank.categoryNameAr}، {bank.year})
      </p>
      <p>
        الامتحان التجريبي هنا: {r.questionCount} سؤالاً، والنجاح بـ {r.passMark} إجابة صحيحة على الأقل، خلال{" "}
        {r.minutes} دقيقة.
      </p>
      {!r.verified ? (
        <p className="text-sm text-warn">
          هذه القيم افتراضية ولم نتحقق منها من مصدر رسمي بعد. تأكّد من شروط الامتحان في مدرسة السياقة.
        </p>
      ) : null}
    </li>
  );
}
