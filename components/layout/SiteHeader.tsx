import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { site } from "@/lib/site";
import { UserMenu } from "./UserMenu";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-brand">
          {site.name}
        </Link>
        <nav aria-label="القائمة الرئيسية">
          <ul className="flex items-center gap-3 sm:gap-4">
            <li>
              <Link href="/practice" className="font-medium hover:text-brand">
                تدرّب
              </Link>
            </li>
            <li>
              <Link href="/exam" className="font-medium hover:text-brand">
                امتحان
              </Link>
            </li>
            <li>
              <UserMenu user={user} />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
