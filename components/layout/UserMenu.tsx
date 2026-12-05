import Link from "next/link";
import { signOutAction } from "@/lib/actions/auth";
import type { CurrentUser } from "@/lib/auth/session";

export function UserMenu({ user }: { user: CurrentUser | null }) {
  if (!user) {
    return (
      <Link href="/signin" className="font-medium hover:text-brand">
        تسجيل الدخول
      </Link>
    );
  }
  return (
    <form action={signOutAction} className="flex items-center gap-2">
      <span className="hidden max-w-40 truncate text-sm text-muted sm:inline" dir="auto">
        {user.name ?? user.email}
      </span>
      <button type="submit" className="font-medium hover:text-brand">
        تسجيل الخروج
      </button>
    </form>
  );
}
