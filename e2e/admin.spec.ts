import { execFileSync } from "node:child_process";
import { deflateSync } from "node:zlib";
import { expect, test } from "@playwright/test";
import { signInWithMagicLink, uniqueEmail, uniqueIp } from "./helpers";

test.use({ extraHTTPHeaders: { "x-forwarded-for": uniqueIp() } });

/** A tiny valid PNG (fake image, generated here; no files committed). */
function tinyPng(): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const b of buf) c = (crcTable[(c ^ b) & 0xff] ?? 0) ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), 8 + data.length);
    return out;
  };
  const ihdr = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.from([0, 120, 40, 200]))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

test("admin imports a fake bank, verifies an answer and publishes it", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "admin flow runs once, on desktop");
  test.setTimeout(90_000);
  const email = uniqueEmail("admin");
  const title = `بنك إدارة تجريبي ${Date.now()}`;

  await signInWithMagicLink(page, email);
  expect((await page.goto("/admin"))?.status()).toBe(404);
  execFileSync("npx", ["tsx", "scripts/grant-admin.ts", email], { stdio: "pipe" });
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "لوحة الإدارة" })).toBeVisible();

  await page.getByRole("link", { name: "استيراد بنك" }).click();
  const questions = [1, 2].map((n) => ({
    n,
    question: `سؤال إدارة تجريبي ${n}`,
    options: ["خيار 1", "خيار 2", "خيار 3", "خيار 4"],
    correctIndex: 0,
    images: n === 1 ? ["q001-0.png"] : [],
  }));
  await page.getByLabel("ملف الأسئلة").setInputFiles({
    name: "bank.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(questions)),
  });
  await page.getByLabel("عنوان البنك", { exact: true }).fill(title);
  await page.getByLabel("السنة", { exact: true }).fill("2000");
  await page.getByLabel("المصدر", { exact: true }).fill("بيانات اختبار");
  await page.getByRole("button", { name: "فحص الملف" }).click();
  await expect(page.getByText("الملف سليم")).toBeVisible();
  await expect(page.getByText("2 سؤالاً · 0 إشارة · 1 صورة مطلوبة")).toBeVisible();

  await page.getByRole("button", { name: /إنشاء البنك/ }).click();
  await page
    .getByLabel(/اختر صور البنك/)
    .setInputFiles({ name: "q001-0.png", mimeType: "image/png", buffer: tinyPng() });
  await expect(page.getByText("مطابقة: 1 من 1")).toBeVisible();
  await page.getByRole("button", { name: "رفع الصور" }).click();
  await expect(page.getByRole("status").filter({ hasText: "أُنشئ البنك" })).toContainText("رُفعت 1 من 1 صورة");
  await page.getByRole("link", { name: "فتح إعدادات البنك" }).click();
  await expect(page.getByText("مخفي عن العموم")).toBeVisible();

  // Hidden from learners while unverified.
  await page.goto("/practice");
  await expect(page.getByText(title)).toHaveCount(0);

  // Verify one answer in the editor.
  await page.goBack();
  await page.getByRole("link", { name: /سؤال إدارة تجريبي 1/ }).click();
  await page.getByLabel(/الإجابة موثّقة/).check();
  await page.getByRole("button", { name: "حفظ السؤال" }).click();
  await expect(page.getByRole("status").filter({ hasText: "تم الحفظ" })).toBeVisible();

  // Add a question written by the admin (fake text); the form checks it first.
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await page.getByRole("link", { name: "إضافة سؤال" }).click();
  await page.getByRole("button", { name: "إضافة السؤال" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "اكتب نص السؤال" })).toBeVisible();
  await page.getByLabel("نص السؤال").fill("سؤال إدارة تجريبي 3");
  for (const [i, letter] of ["أ", "ب", "ج", "د"].entries()) {
    await page.getByLabel(`نص الخيار ${letter}`).fill(`خيار جديد ${i + 1}`);
  }
  await page.getByRole("button", { name: "إضافة السؤال" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "اختر الإجابة الصحيحة" })).toBeVisible();
  await page.getByLabel("الخيار ج هو الإجابة الصحيحة").check();
  await page
    .getByLabel("إضافة صورة للسؤال")
    .setInputFiles({ name: "new.png", mimeType: "image/png", buffer: tinyPng() });
  await expect(page.getByRole("img", { name: "صورة السؤال 1" })).toBeVisible();
  await page.getByRole("button", { name: "إضافة السؤال" }).click();
  await expect(page.getByRole("status").filter({ hasText: "أُضيف السؤال رقم 3" })).toBeVisible();
  await expect(page.getByLabel("نص السؤال")).toHaveValue("");
  await page.getByRole("link", { name: "فتحه للتعديل" }).click();
  await expect(page.getByRole("heading", { name: "السؤال رقم 3" })).toBeVisible();
  await expect(page.getByLabel("الخيار ج هو الإجابة الصحيحة")).toBeChecked();

  // Publish: needs a permission note.
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await page.getByRole("combobox").filter({ hasText: "ترخيص غير موثّق" }).selectOption("permitted");
  await page.getByLabel("مفعّل").check();
  await page.getByRole("button", { name: "حفظ الإعدادات" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "ملاحظة الإذن" })).toBeVisible();
  await page.getByLabel(/ملاحظة الإذن/).fill("إذن تجريبي للاختبار");
  await page.getByRole("button", { name: "حفظ الإعدادات" }).click();
  await expect(page.getByRole("status").filter({ hasText: "تم الحفظ" })).toBeVisible();

  await page.goto("/practice");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

test("admin creates an empty bank and adds a question to it", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "admin flow runs once, on desktop");
  test.setTimeout(60_000);
  const email = uniqueEmail("admin-bank");
  const title = `بنك فارغ تجريبي ${Date.now()}`;
  await signInWithMagicLink(page, email);
  execFileSync("npx", ["tsx", "scripts/grant-admin.ts", email], { stdio: "pipe" });

  await page.goto("/admin");
  await page.getByRole("link", { name: "بنك جديد" }).click();
  await page.getByLabel("عنوان البنك", { exact: true }).fill(title);
  await page.getByLabel("المصدر", { exact: true }).fill("بيانات اختبار");
  await page.getByRole("button", { name: "إنشاء البنك" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "موضوعاً واحداً" })).toBeVisible();
  await expect(page.getByLabel("عنوان البنك", { exact: true })).toHaveValue(title);
  await page.getByLabel(/المواضيع/).fill("موضوع تجريبي أ\nموضوع تجريبي ب");
  await page.getByRole("button", { name: "إنشاء البنك" }).click();

  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("مخفي عن العموم")).toBeVisible();
  await expect(page.getByRole("heading", { name: "الأسئلة (0)" })).toBeVisible();
  await page.getByRole("link", { name: "إضافة سؤال" }).click();
  await expect(page.getByRole("heading", { name: "إضافة سؤال" })).toBeVisible();
  await page.getByRole("combobox").selectOption({ label: "موضوع تجريبي ب" });
  await page.getByLabel("نص السؤال").fill("سؤال تجريبي ١");
  for (const [i, letter] of ["أ", "ب", "ج", "د"].entries()) {
    await page.getByLabel(`نص الخيار ${letter}`).fill(`خيار ${i + 1}`);
  }
  await page.getByLabel("الخيار ب هو الإجابة الصحيحة").check();
  await page.getByRole("button", { name: "إضافة السؤال" }).click();
  await expect(page.getByRole("status").filter({ hasText: "أُضيف السؤال رقم 1" })).toBeVisible();
  await page.getByRole("link", { name: `← ${title}` }).click();
  await expect(page.getByRole("heading", { name: "الأسئلة (1)" })).toBeVisible();
  await expect(page.getByText("موضوع تجريبي ب")).toBeVisible();
});
