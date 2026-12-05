import Link from "next/link";
import { site } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-brand">
          {site.name}
        </Link>
        <nav aria-label="القائمة الرئيسية">
          <ul className="flex gap-4">
            <li>
              <Link href="/practice" className="font-medium hover:text-brand">
                تدرّب
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
