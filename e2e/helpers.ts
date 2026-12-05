import { expect, type Page } from "@playwright/test";
import { MOCK_RESEND_URL } from "../playwright.config";

export const uniqueEmail = (tag: string) =>
  `e2e-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

/** A distinct client IP per test, so per-IP rate limits don't accumulate across runs. */
export const uniqueIp = () => `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 250) + 1).join(".")}`;

async function waitForMagicLink(email: string): Promise<string> {
  for (let i = 0; i < 50; i++) {
    const res = await fetch(`${MOCK_RESEND_URL}/emails?to=${encodeURIComponent(email)}`);
    const emails = (await res.json()) as { text: string }[];
    const link = emails.at(-1)?.text.match(/https?:\/\/\S+/)?.[0];
    if (link) return link;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`No magic link for ${email}`);
}

/** Signs in through the real magic-link flow (email delivered to the Resend mock). */
export async function signInWithMagicLink(page: Page, email: string): Promise<void> {
  await page.goto("/signin");
  await page.getByLabel("البريد الإلكتروني").fill(email);
  await page.getByRole("button", { name: "أرسل رابط الدخول" }).click();
  await expect(page.getByRole("heading", { name: "تحقّق من بريدك الإلكتروني" })).toBeVisible({
    timeout: 15_000,
  });
  await page.goto(await waitForMagicLink(email));
  await expect(page.getByRole("button", { name: "تسجيل الخروج" })).toBeVisible();
}
