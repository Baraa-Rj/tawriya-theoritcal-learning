import type { Metadata } from "next";

export const metadata: Metadata = { title: "تحقّق من بريدك" };

export default function CheckEmailPage() {
  return (
    <section aria-labelledby="check-title" className="mx-auto max-w-md space-y-3">
      <h1 id="check-title" className="text-2xl font-bold">
        تحقّق من بريدك الإلكتروني
      </h1>
      <p>أرسلنا إليك رابطاً لتسجيل الدخول. الرابط صالح لمدة 24 ساعة ويُستخدم مرة واحدة.</p>
      <p className="text-muted">إن لم تجد الرسالة خلال دقائق، ابحث في مجلد الرسائل غير المرغوب فيها.</p>
    </section>
  );
}
