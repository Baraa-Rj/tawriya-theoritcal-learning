import { expect, type Page, test } from "@playwright/test";

async function openFirstTopic(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "ابدأ التدرّب" }).click();
  await expect(page).toHaveURL(/\/practice$/);
  await page.locator('a[href^="/practice/"]').first().click();
  await expect(page.getByRole("group", { name: "الخيارات" })).toBeVisible();
}

test.describe("guest practice", () => {
  test("answers with the keyboard, gets instant feedback and finishes a round", async ({ page }) => {
    await openFirstTopic(page);
    const total = Number((await page.getByText(/السؤال 1 من \d+/).textContent())?.match(/من (\d+)/)?.[1]);
    expect(total).toBeGreaterThan(0);

    for (let i = 1; i <= total; i++) {
      await expect(page.getByText(new RegExp(`السؤال ${i} من ${total}`))).toBeVisible();
      await page.keyboard.press(String(((i - 1) % 4) + 1));
      await expect(page.locator("article").getByRole("status")).toContainText(/إجابة (صحيحة|خاطئة)/);
      await expect(page.locator('[data-state="correct"]')).toHaveCount(1);
      await page.keyboard.press("Enter");
    }
    await expect(page.getByRole("heading", { name: "انتهت الجولة" })).toBeVisible();

    const progress = await page.evaluate(() => JSON.parse(localStorage.getItem("tawriya:guest:v1") ?? "{}"));
    expect(Object.keys(progress.progress ?? {})).toHaveLength(total);
  });

  test("never sends the correct answer before the learner answers", async ({ page }) => {
    await openFirstTopic(page);
    expect(await page.content()).not.toContain("correctIndex");
  });

  test("saves my own explanation on this device", async ({ page }) => {
    await openFirstTopic(page);
    await page.getByRole("group", { name: "الخيارات" }).getByRole("button").first().click();
    await page.getByLabel("شرحي الخاص").fill("ملاحظة تجريبية");
    // Notes are saved shortly after typing stops.
    await expect
      .poll(() =>
        page.evaluate(() =>
          Object.values(JSON.parse(localStorage.getItem("tawriya:guest:v1") ?? "{}").notes ?? {}),
        ),
      )
      .toContain("ملاحظة تجريبية");
  });

  test("serves images only for public banks", async ({ page, request }) => {
    await page.goto("/practice");
    const href = await page.locator('a[href^="/practice/"]').first().getAttribute("href");
    const bankId = href?.split("/")[2];
    expect(bankId).toBeTruthy();
    const ok = await request.get(`/api/images/banks/${bankId}/signs/9001.png`);
    expect(ok.status()).toBe(200);
    expect(ok.headers()["content-type"]).toBe("image/png");
    expect((await request.get("/api/images/banks/unknownbank/signs/9001.png")).status()).toBe(404);
  });

  test("unknown banks and topics are 404", async ({ page }) => {
    const res = await page.goto("/practice/nope/nope");
    expect(res?.status()).toBe(404);
  });
});
