import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { signInWithMagicLink, uniqueEmail, uniqueIp } from "./helpers";

test.use({ extraHTTPHeaders: { "x-forwarded-for": uniqueIp() } });

async function expectNoViolations(page: Page, label: string) {
  await page.evaluate(() => document.fonts.ready);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );
  expect(summary, `${label} has accessibility violations`).toEqual([]);
}

test.describe("accessibility (WCAG 2.1 A/AA, axe-core)", () => {
  test("public pages as a guest", async ({ page }) => {
    test.setTimeout(90_000);
    for (const path of [
      "/",
      "/practice",
      "/exam",
      "/mistakes",
      "/progress",
      "/search?q=7",
      "/signs",
      "/signin",
      "/no-such-page",
    ]) {
      await page.goto(path);
      await expectNoViolations(page, path);
    }
  });

  test("practice question, feedback and round summary", async ({ page }) => {
    await page.goto("/practice");
    await page.locator('a[href^="/practice/"]').first().click();
    await expect(page.getByRole("group", { name: "الخيارات" })).toBeVisible();
    await expectNoViolations(page, "practice question");
    await page.getByRole("group", { name: "الخيارات" }).getByRole("button").first().click();
    await expect(page.locator("article").getByRole("status")).toBeVisible();
    await expectNoViolations(page, "practice feedback");
  });

  test("mock exam and results", async ({ page }) => {
    await page.goto("/exam");
    await page.getByRole("button", { name: "ابدأ امتحاناً تجريبياً" }).first().click();
    await expect(page.getByRole("timer")).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press("1");
    await expectNoViolations(page, "exam");
    await page.getByRole("button", { name: "تسليم الامتحان" }).click();
    await expectNoViolations(page, "exam confirm");
    await page.getByRole("alertdialog").getByRole("button", { name: "نعم، سلّم الامتحان" }).click();
    await expect(page).toHaveURL(/\/results$/, { timeout: 15_000 });
    await page.getByLabel("الأخطاء فقط").uncheck();
    await expectNoViolations(page, "results");
  });

  test("signed-in pages", async ({ page }) => {
    await signInWithMagicLink(page, uniqueEmail("a11y"));
    for (const path of ["/", "/progress", "/mistakes"]) {
      await page.goto(path);
      await expectNoViolations(page, `${path} (signed in)`);
    }
  });
});
