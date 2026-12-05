import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { site } from "@/lib/site";
import { UserMenu } from "./UserMenu";

const LINKS = [
  { href: "/practice", label: "تدرّب" },
  { href: "/exam", label: "امتحان" },
  { href: "/mistakes", label: "الأخطاء" },
  { href: "/signs", label: "الإشارات" },
  { href: "/progress", label: "تقدّمي" },
] as const;

/** Phones: name + account on the first row, navigation on its own row. Wider screens: one row. */
export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/" className="order-1 text-lg font-bold whitespace-nowrap text-brand">
          {site.name}
        </Link>
        <div className="order-2 flex items-center gap-4 whitespace-nowrap sm:order-3">
          <Link href="/search" className="font-medium hover:text-brand">
            بحث
          </Link>
          <UserMenu user={user} />
        </div>
        <nav aria-label="القائمة الرئيسية" className="order-3 w-full sm:order-2 sm:w-auto">
          <ul className="flex items-center justify-between gap-3 sm:justify-start sm:gap-5">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="font-medium whitespace-nowrap hover:text-brand">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
