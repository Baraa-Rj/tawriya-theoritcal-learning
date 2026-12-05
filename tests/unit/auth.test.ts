import { describe, expect, it } from "vitest";
import { safeCallbackPath } from "@/lib/auth/callback";
import { emailSignInEnabled, magicLinkEmail } from "@/lib/auth/email";
import { parseServerEnv } from "@/lib/env";
import { clientIp } from "@/lib/rate-limit/policies";

const base = { DATABASE_URL: "postgres://u:p@h/db", AUTH_SECRET: "x".repeat(32) };

describe("safeCallbackPath (no open redirects)", () => {
  it.each([
    ["/practice", "/practice"],
    ["/practice?x=1", "/practice?x=1"],
    ["https://evil.example", "/"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["/a\r\nSet-Cookie: x", "/"],
    [undefined, "/"],
    [42, "/"],
  ])("%j → %j", (input, expected) => {
    expect(safeCallbackPath(input)).toBe(expected);
  });
});

describe("auth env", () => {
  it("requires a long AUTH_SECRET", () => {
    expect(() => parseServerEnv({ DATABASE_URL: base.DATABASE_URL })).toThrow(/AUTH_SECRET/);
    expect(() => parseServerEnv({ ...base, AUTH_SECRET: "short" })).toThrow(/AUTH_SECRET/);
  });

  it("requires both Google credentials or neither", () => {
    expect(() => parseServerEnv({ ...base, AUTH_GOOGLE_ID: "id" })).toThrow(/AUTH_GOOGLE_SECRET/);
    expect(parseServerEnv({ ...base, AUTH_GOOGLE_ID: "id", AUTH_GOOGLE_SECRET: "s" }).AUTH_GOOGLE_ID).toBe(
      "id",
    );
    expect(parseServerEnv({ ...base, AUTH_GOOGLE_ID: " " }).AUTH_GOOGLE_ID).toBeUndefined();
  });

  it("only enables email sign-in without a Resend key outside production", () => {
    expect(emailSignInEnabled(parseServerEnv({ ...base, NODE_ENV: "development" }))).toBe(true);
    expect(emailSignInEnabled(parseServerEnv({ ...base, NODE_ENV: "production" }))).toBe(false);
    expect(
      emailSignInEnabled(parseServerEnv({ ...base, NODE_ENV: "production", AUTH_RESEND_KEY: "k" })),
    ).toBe(true);
  });
});

describe("magicLinkEmail", () => {
  it("is Arabic, RTL, and escapes the link in HTML", () => {
    const m = magicLinkEmail('https://site.example/cb?a=1&b="2"');
    expect(m.subject).toContain("تسجيل الدخول");
    expect(m.html).toContain('dir="rtl"');
    expect(m.html).toContain("a=1&amp;b=&quot;2&quot;");
    expect(m.text).toContain('https://site.example/cb?a=1&b="2"');
  });
});

describe("clientIp", () => {
  const h = (values: Record<string, string>) => ({ get: (k: string) => values[k] ?? null });
  it("uses the first X-Forwarded-For address, then X-Real-IP", () => {
    expect(clientIp(h({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
    expect(clientIp(h({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(clientIp(h({}))).toBe("unknown");
  });
});
