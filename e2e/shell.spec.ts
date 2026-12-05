import { expect, test } from "@playwright/test";

test.describe("layout shell", () => {
  test("is Arabic, right-to-left, and uses the self-hosted Arabic font", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("lang", "ar");
    await expect(html).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const fontFamily = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(fontFamily).toMatch(/IBM Plex Sans Arabic/i);
    await page.evaluate(() => document.fonts.ready);
  });

  test("lays out right-to-left without horizontal scrolling", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    // In RTL the site name sits at the start of the header, i.e. on the right.
    const viewport = page.viewportSize();
    const brand = await page.getByRole("banner").getByRole("link").first().boundingBox();
    expect(viewport && brand).toBeTruthy();
    if (viewport && brand) {
      expect(brand.x + brand.width).toBeGreaterThan(viewport.width * 0.6);
    }
  });

  test("offers a keyboard skip link to the main content", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard navigation is checked on desktop");
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "تخطَّ إلى المحتوى" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });

  test("shows an Arabic 404 page", async ({ page }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "الصفحة غير موجودة" })).toBeVisible();
    await page.getByRole("link", { name: "العودة إلى الصفحة الرئيسية" }).click();
    await expect(page).toHaveURL("/");
  });

  test("loads nothing from third-party origins", async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? "http://localhost").origin;
    const foreign: string[] = [];
    page.on("request", (req) => {
      const url = new URL(req.url());
      if (url.protocol.startsWith("http") && url.origin !== origin) foreign.push(req.url());
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(foreign).toEqual([]);
  });
});
