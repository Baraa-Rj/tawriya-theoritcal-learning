import { expect, type Page, test } from "@playwright/test";

async function startExam(page: Page) {
  await page.goto("/exam");
  await page.getByRole("button", { name: "ابدأ امتحاناً تجريبياً" }).first().click();
  await expect(page).toHaveURL(/\/exam\/[a-z0-9]+$/);
  await expect(page.getByRole("timer")).toBeVisible();
}

const nav = (page: Page) => page.getByRole("navigation", { name: "أسئلة الامتحان" });

test.describe("mock exam (guest)", () => {
  test("takes a full exam with the keyboard and reviews the results", async ({ page }) => {
    await startExam(page);
    const html = await page.content();
    expect(html).not.toContain("correctIndex");
    expect(html).not.toContain("correctPosition");

    const total = await nav(page).getByRole("button").count();
    expect(total).toBeGreaterThan(0);
    for (let i = 1; i <= total; i++) {
      await expect(page.getByText(`السؤال ${i} من ${total}`)).toBeVisible();
      await page.keyboard.press(String(((i - 1) % 4) + 1));
      await expect(nav(page).getByRole("button", { name: `السؤال ${i}، تمت الإجابة` })).toBeVisible();
      if (i < total) await page.keyboard.press("Enter");
    }
    await expect(page.getByText(`أجبت عن ${total} من ${total}`)).toBeVisible();
    await page.getByRole("button", { name: "تسليم الامتحان" }).click();

    await expect(page).toHaveURL(/\/results$/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/ناجح|لم تنجح هذه المرة/);
    await expect(page.getByText(new RegExp(`^\\d+ من ${total}$`))).toBeVisible();
    await expect(page.getByRole("heading", { name: "مراجعة الإجابات" })).toBeVisible();
    await page.getByLabel("الأخطاء فقط").uncheck();
    await expect(page.locator("ol > li")).toHaveCount(total);
  });

  test("asks before submitting with unanswered questions", async ({ page }) => {
    await startExam(page);
    await page.keyboard.press("2");
    await expect(nav(page).getByRole("button", { name: "السؤال 1، تمت الإجابة" })).toBeVisible();
    await page.getByRole("button", { name: "تسليم الامتحان" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("بلا إجابة");
    await dialog.getByRole("button", { name: "نعم، سلّم الامتحان" }).click();
    await expect(page).toHaveURL(/\/results$/, { timeout: 15_000 });
    await expect(page.getByText(/^\d+ من \d+$/)).toBeVisible();
  });

  test("keeps answers after a reload and offers to resume", async ({ page }) => {
    await startExam(page);
    const url = page.url();
    await page.keyboard.press("3");
    await expect(nav(page).getByRole("button", { name: "السؤال 1، تمت الإجابة" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.reload();
    await expect(nav(page).getByRole("button", { name: "السؤال 1، تمت الإجابة" })).toBeVisible();
    await page.goto("/exam");
    await page.getByRole("link", { name: "متابعة الامتحان الجاري" }).first().click();
    await expect(page).toHaveURL(url);
  });

  test("another visitor cannot open someone else's exam", async ({ page, browser }) => {
    await startExam(page);
    const other = await browser.newContext();
    const res = await (await other.newPage()).goto(page.url());
    expect(res?.status()).toBe(404);
    await other.close();
  });
});
