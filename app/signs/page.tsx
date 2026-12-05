import type { Metadata } from "next";
import { connection } from "next/server";
import { SignGrid } from "@/components/signs/SignGrid";
import { listPublicSigns } from "@/lib/data/public";

export const metadata: Metadata = { title: "مكتبة الإشارات" };

export default async function SignsPage() {
  await connection();
  const signs = (await listPublicSigns()).sort((a, b) =>
    a.code.localeCompare(b.code, "en", { numeric: true }),
  );
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">مكتبة الإشارات</h1>
      <p className="text-muted">الإشارات ومعانيها كما وردت في بنوك الأسئلة المتاحة.</p>
      {signs.length === 0 ? (
        <p className="rounded-md border border-line bg-surface p-4">لا توجد إشارات متاحة حالياً.</p>
      ) : (
        <SignGrid signs={signs} />
      )}
    </div>
  );
}
