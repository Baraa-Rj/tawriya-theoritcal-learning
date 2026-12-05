import { expect, type Page, test } from "@playwright/test";
import { signInWithMagicLink, uniqueEmail, uniqueIp } from "./helpers";

const feedback = (page: Page) => page.locator("article").getByRole("status");

/** Answers practice questions with option 1 until one is wrong; returns the correct option's text. */
async function makeAMistake(page: Page): Promise<string> {
  await page.goto("/practice");
  await page.locator('a[href^="/practice/"]').first().click();
  const options = page.getByRole("group", { name: "الخيارات" });
  for (let i = 1; i <= 10; i++) {
    await expect(page.getByText(new RegExp(`السؤال ${i} من \\d+`))).toBeVisible();
    await options.getByRole("button").first().click();
    await expect(feedback(page)).toBeVisible();
    // First line only: "إجابة خاطئة. الإجابة الصحيحة: (د) <option text>" (an explanation may follow).
    const text = (await feedback(page).locator("p").first().textContent()) ?? "";
    if (text.includes("خاطئة")) return text.split(") ")[1]?.trim() ?? "";
    await page.getByRole("button", { name: /السؤال التالي|إنهاء الجولة/ }).click();
  }
  throw new Error("no wrong answer in the round");
}

async function answerCorrectly(page: Page, correctText: string) {
  await page.getByRole("group", { name: "الخيارات" }).getByRole("button", { name: correctText }).click();
  await expect(feedback(page)).toContainText("إجابة صحيحة");
  await page.getByRole("button", { name: "إنهاء الجولة" }).click();
}

test.describe("mistakes review (guest)", () => {
  test("a wrong answer enters the list and two correct answers in a row clear it", async ({ page }) => {
    const correctText = await makeAMistake(page);
    expect(correctText).toMatch(/نص خيار تجريبي/);

    await page.goto("/mistakes");
    await answerCorrectly(page, correctText);
    await expect(page.getByText("بقي في قائمة الأخطاء 1 سؤالاً")).toBeVisible();

    await page.getByRole("button", { name: "جولة أخطاء أخرى" }).click();
    await answerCorrectly(page, correctText);
    await expect(page.getByText("أفرغت قائمة الأخطاء")).toBeVisible();

    await page.goto("/mistakes");
    await expect(page.getByText("لا توجد أخطاء للمراجعة")).toBeVisible();
  });
});

test.describe("progress dashboard (guest)", () => {
  test("shows answered questions, mistakes, readiness and exam history", async ({ page }) => {
    await makeAMistake(page);
    await page.goto("/exam");
    await page.getByRole("button", { name: "ابدأ امتحاناً تجريبياً" }).first().click();
    await page.getByRole("button", { name: "تسليم الامتحان" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "نعم، سلّم الامتحان" }).click();
    await expect(page).toHaveURL(/\/results$/, { timeout: 15_000 });

    await page.goto("/progress");
    await expect(page.getByRole("heading", { name: "جاهز للامتحان؟" })).toBeVisible();
    await expect(page.getByText("أكمل 3 امتحانات تجريبية لنقدّر جاهزيتك (أكملت 1)")).toBeVisible();
    await expect(page.getByRole("link", { name: /^\d+$/ }).first()).toBeVisible(); // mistakes count links to /mistakes
    const history = page.getByRole("region", { name: "آخر الامتحانات التجريبية" });
    await expect(history.getByRole("link")).toHaveCount(1);
    await expect(history).toContainText("راسب");
  });
});

test.describe("signed in", () => {
  test.use({ extraHTTPHeaders: { "x-forwarded-for": uniqueIp() } });

  test("mistakes and the dashboard come from the account", async ({ page }) => {
    await signInWithMagicLink(page, uniqueEmail("mistakes"));
    const correctText = await makeAMistake(page);
    expect(await page.evaluate(() => localStorage.getItem("tawriya:guest:v1"))).toBeNull();

    await page.goto("/progress");
    await expect(page.getByText("تقدّمك محفوظ على هذا الجهاز فقط")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "1", exact: true })).toBeVisible();

    await page.goto("/mistakes");
    await answerCorrectly(page, correctText);
    await expect(page.getByText("بقي في قائمة الأخطاء 1 سؤالاً")).toBeVisible();
  });
});
