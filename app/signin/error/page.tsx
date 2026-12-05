import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "تعذّر تسجيل الدخول" };

const MESSAGES: Record<string, string> = {
  Verification: "انتهت صلاحية رابط الدخول أو استُخدم من قبل. اطلب رابطاً جديداً.",
  AccessDenied: "لم يُسمح بتسجيل الدخول بهذا الحساب.",
  Configuration: "حدث خطأ في إعدادات تسجيل الدخول. حاول لاحقاً.",
};

export default async function SignInErrorPage(props: PageProps<"/signin/error">) {
  const { error } = await props.searchParams;
  const code = Array.isArray(error) ? error[0] : error;
  return (
    <section aria-labelledby="err-title" className="mx-auto max-w-md space-y-3">
      <h1 id="err-title" className="text-2xl font-bold">
        تعذّر تسجيل الدخول
      </h1>
      <p>{(code && MESSAGES[code]) ?? "حدث خطأ أثناء تسجيل الدخول. حاول مرة أخرى."}</p>
      <Link href="/signin" className="inline-block rounded-md bg-brand px-4 py-2 font-bold text-white">
        العودة إلى تسجيل الدخول
      </Link>
    </section>
  );
}
