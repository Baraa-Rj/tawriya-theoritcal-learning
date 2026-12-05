import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: { default: "الإدارة", template: "%s · الإدارة" },
  robots: { index: false },
};

/** Every admin page is checked on the server: non-admins get a 404. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <nav aria-label="قائمة الإدارة" className="flex flex-wrap gap-4 border-b border-line pb-3">
        <Link href="/admin" className="font-bold hover:text-brand">
          لوحة الإدارة
        </Link>
        <Link href="/admin/import" className="font-bold hover:text-brand">
          استيراد بنك
        </Link>
        <Link href="/admin/banks/new" className="font-bold hover:text-brand">
          بنك جديد
        </Link>
      </nav>
      {children}
    </div>
  );
}
