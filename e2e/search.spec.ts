import { expect, test } from "@playwright/test";

test.describe("search and sign library", () => {
  test("finds a question by keyword despite harakat and reveals the answer on request", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "بحث", exact: true }).click();
    await page.getByRole("searchbox").fill("تَجْرِيبِيّ ١٢");
    await page.getByRole("button", { name: "بحث", exact: true }).click();
    await expect(page).toHaveURL(/\/search\?q=/);
    const result = page.getByRole("listitem").filter({ hasText: "سؤال تجريبي ١٢" });
    await expect(result).toBeVisible();
    await expect(result.getByText("الإجابة الصحيحة")).toBeHidden();
    await result.getByText("إظهار الإجابة").click();
    await expect(result.getByText("الإجابة الصحيحة")).toBeVisible();
  });

  test("finds a question by number and says when nothing matches", async ({ page }) => {
    await page.goto("/search?q=7");
    await expect(page.getByText("رقم 7 ·").first()).toBeVisible();
    await page.goto(`/search?q=${encodeURIComponent("كلمةغيرموجودة")}`);
    await expect(page.getByRole("status")).toContainText("لا توجد نتائج");
  });

  test("lists signs and filters them by number or meaning", async ({ page }) => {
    await page.goto("/signs");
    await expect(page.getByRole("img", { name: /الإشارة رقم/ })).toHaveCount(5);
    await page.getByLabel("تصفية حسب الرقم أو المعنى").fill("٩٠٠٣");
    await expect(page.getByRole("img", { name: /الإشارة رقم/ })).toHaveCount(1);
    await page.getByLabel("تصفية حسب الرقم أو المعنى").fill("تجريبية ٥");
    await expect(page.getByText("9005")).toBeVisible();
    await page.getByRole("link", { name: "أسئلة عن هذه الإشارة" }).click();
    await expect(page).toHaveURL(/\/search\?q=9005/);
  });
});
