import Link from "next/link";
import { QuestionImage } from "@/components/question/QuestionImage";
import type { PublicSign } from "@/lib/data/types";

export function SignCard({ sign }: { sign: PublicSign }) {
  return (
    <li className="flex flex-col items-center gap-2 rounded-lg border border-line bg-surface p-3 text-center">
      <QuestionImage imageKey={sign.imageKey} alt={`الإشارة رقم ${sign.code}`} size={96} />
      <p className="font-bold" dir="ltr">
        {sign.code}
      </p>
      <p className="text-sm">
        {sign.meaningAr ?? <span className="text-muted">المعنى غير مذكور في المصدر</span>}
      </p>
      <Link href={`/search?q=${encodeURIComponent(sign.code)}`} className="text-sm text-brand underline">
        أسئلة عن هذه الإشارة
      </Link>
    </li>
  );
}
