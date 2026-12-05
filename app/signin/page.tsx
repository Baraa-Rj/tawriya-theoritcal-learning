import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmailSignInForm } from "@/components/auth/EmailSignInForm";
import { signInWithGoogle } from "@/lib/actions/auth";
import { authMethods } from "@/lib/auth";
import { safeCallbackPath } from "@/lib/auth/callback";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default async function SignInPage(props: PageProps<"/signin">) {
  const { callbackUrl: raw } = await props.searchParams;
  const callbackUrl = safeCallbackPath(Array.isArray(raw) ? raw[0] : raw);
  if (await getCurrentUser()) redirect(callbackUrl);
  const methods = authMethods();

  return (
    <section aria-labelledby="signin-title" className="mx-auto max-w-md space-y-5">
      <h1 id="signin-title" className="text-2xl font-bold">
        تسجيل الدخول
      </h1>
      <p className="text-muted">
        سجّل الدخول لحفظ تقدّمك وأخطائك وشروحك في حسابك والوصول إليها من أي جهاز. التدرّب بدون حساب متاح دائماً.
      </p>
      {methods.google ? (
        <form action={signInWithGoogle}>
          <input type="hidden" name="callbackUrl" value={callbackUrl} />
          <button
            type="submit"
            className="w-full rounded-md border-2 border-line bg-surface px-4 py-3 font-bold hover:border-brand"
          >
            المتابعة باستخدام Google
          </button>
        </form>
      ) : null}
      {methods.google && methods.email ? (
        <p className="text-center text-sm text-muted" aria-hidden="true">
          أو
        </p>
      ) : null}
      {methods.email ? <EmailSignInForm callbackUrl={callbackUrl} /> : null}
      {!methods.google && !methods.email ? (
        <p className="rounded-md border border-line bg-surface p-4">تسجيل الدخول غير متاح حالياً.</p>
      ) : null}
    </section>
  );
}
