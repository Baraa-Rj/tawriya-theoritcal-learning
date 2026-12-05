import type { ServerEnv } from "@/lib/env";

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );

export function magicLinkEmail(url: string): { subject: string; text: string; html: string } {
  const subject = "رابط تسجيل الدخول إلى مدرّب التؤوريا";
  const text = `لتسجيل الدخول اضغط على الرابط التالي (صالح لمدة 24 ساعة):\n${url}\n\nإذا لم تطلب هذا الرابط فتجاهل هذه الرسالة.`;
  const safeUrl = escapeHtml(url);
  const html = `<!doctype html><html lang="ar" dir="rtl"><body style="font-family:system-ui,sans-serif;line-height:1.7">
<p>لتسجيل الدخول إلى <strong>مدرّب التؤوريا</strong> اضغط على الزر (الرابط صالح لمدة 24 ساعة):</p>
<p><a href="${safeUrl}" style="display:inline-block;background:#065f46;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">تسجيل الدخول</a></p>
<p style="color:#57534e">إذا لم تطلب هذا الرابط فتجاهل هذه الرسالة.</p></body></html>`;
  return { subject, text, html };
}

/** Email sign-in is available with a Resend key, or in development (link printed to the server log). */
export function emailSignInEnabled(env: ServerEnv): boolean {
  return Boolean(env.AUTH_RESEND_KEY) || env.NODE_ENV !== "production";
}

export async function deliverMagicLink(env: ServerEnv, to: string, url: string): Promise<void> {
  const message = magicLinkEmail(url);
  if (env.AUTH_RESEND_KEY) {
    const res = await fetch(`${env.AUTH_RESEND_API_URL.replace(/\/$/, "")}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.AUTH_RESEND_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.AUTH_EMAIL_FROM, to, ...message }),
    });
    if (!res.ok) throw new Error(`Resend responded ${res.status}`);
    return;
  }
  // Never log sign-in links in production.
  if (env.NODE_ENV === "production") throw new Error("Email sign-in is not configured (AUTH_RESEND_KEY).");
  console.info(`[auth] magic link for ${to}: ${url}`);
}
