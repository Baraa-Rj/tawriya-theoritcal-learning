import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "الصفحة غير موجودة" };

export default function NotFound() {
  return (
    <section aria-labelledby="nf-title" className="space-y-3">
      <h1 id="nf-title" className="text-2xl font-bold">
        الصفحة غير موجودة
      </h1>
      <p className="text-muted">ربما تغيّر الرابط أو حُذفت الصفحة.</p>
      <Link href="/" className="inline-block rounded-md bg-brand px-4 py-2 font-medium text-white">
        العودة إلى الصفحة الرئيسية
      </Link>
    </section>
  );
}
