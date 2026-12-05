import { expect, test } from "@playwright/test";
import { signInWithMagicLink, uniqueEmail, uniqueIp } from "./helpers";

test.use({ extraHTTPHeaders: { "x-forwarded-for": uniqueIp() } });

test.describe("sign-in", () => {
  test("signs in with a magic link and signs out", async ({ page }) => {
    await signInWithMagicLink(page, uniqueEmail("signin"));
    await page.getByRole("button", { name: "تسجيل الخروج" }).click();
    await expect(page.getByRole("link", { name: "تسجيل الدخول" })).toBeVisible();
  });

  test("rejects an invalid email address", async ({ page }) => {
    await page.goto("/signin");
    await page.getByLabel("البريد الإلكتروني").fill("not-an-email");
    await page.getByRole("button", { name: "أرسل رابط الدخول" }).click();
    await expect(page.locator("#email-error")).toContainText("أدخل بريداً إلكترونياً صحيحاً");
  });

  test("an invalid or used link shows an Arabic error", async ({ page }) => {
    await page.goto("/signin/error?error=Verification");
    await expect(page.getByText("انتهت صلاحية رابط الدخول")).toBeVisible();
  });

  test("offers to move guest progress into the account", async ({ page }) => {
    await page.goto("/practice");
    await page.locator('a[href^="/practice/"]').first().click();
    await page.getByRole("group", { name: "الخيارات" }).getByRole("button").first().click();
    await page.getByLabel("شرحي الخاص").fill("شرح من وضع الضيف");
    await expect(page.getByText("سجّل الدخول لحفظه في حسابك")).toBeVisible();
    await page.waitForTimeout(700); // note autosave

    await signInWithMagicLink(page, uniqueEmail("merge"));
    const banner = page.getByRole("complementary", { name: "نقل التقدّم" });
    await expect(banner).toBeVisible();
    await banner.getByRole("button", { name: "نقل التقدّم إلى حسابي" }).click();
    await expect(banner.getByRole("status")).toContainText("تم نقل تقدّمك إلى حسابك (1 سؤالاً)");
    expect(await page.evaluate(() => localStorage.getItem("tawriya:guest:v1"))).toBeNull();
  });

  test("signed-in notes are saved to the account", async ({ page }) => {
    await signInWithMagicLink(page, uniqueEmail("notes"));
    await page.goto("/practice");
    await page.locator('a[href^="/practice/"]').first().click();
    await page.getByRole("group", { name: "الخيارات" }).getByRole("button").first().click();
    await expect(page.getByText("يُحفظ في حسابك.")).toBeVisible();
    const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.status() === 200);
    await page.getByLabel("شرحي الخاص").fill("شرح في الحساب");
    await saved;
    // Answers and notes of signed-in learners are not kept in localStorage.
    expect(await page.evaluate(() => localStorage.getItem("tawriya:guest:v1"))).toBeNull();
  });
});
