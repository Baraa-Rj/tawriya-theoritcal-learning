import { describe, expect, it } from "vitest";
import { parseEnv, parseServerEnv } from "@/lib/env";

describe("parseEnv", () => {
  it("applies defaults when optional values are missing", () => {
    expect(parseEnv({})).toEqual({
      NODE_ENV: "development",
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    });
  });

  it("accepts valid values", () => {
    const env = parseEnv({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://example.org" });
    expect(env.NODE_ENV).toBe("production");
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://example.org");
  });

  it("rejects an invalid site URL with a readable message", () => {
    expect(() => parseEnv({ NEXT_PUBLIC_SITE_URL: "not a url" })).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });

  it("rejects an unknown NODE_ENV", () => {
    expect(() => parseEnv({ NODE_ENV: "staging" })).toThrow(/NODE_ENV/);
  });
});

describe("parseServerEnv", () => {
  it("requires DATABASE_URL", () => {
    expect(() => parseServerEnv({})).toThrow(/DATABASE_URL/);
  });

  const secret = { AUTH_SECRET: "x".repeat(32) };

  it("rejects a non-Postgres DATABASE_URL", () => {
    expect(() => parseServerEnv({ ...secret, DATABASE_URL: "mysql://u:p@h/db" })).toThrow(/DATABASE_URL/);
  });

  it("accepts postgres and postgresql URLs", () => {
    expect(parseServerEnv({ ...secret, DATABASE_URL: "postgres://u:p@h:5432/db" }).DATABASE_URL).toMatch(
      /^postgres:/,
    );
    expect(parseServerEnv({ ...secret, DATABASE_URL: "postgresql://u:p@h/db" }).DATABASE_URL).toMatch(
      /^postgresql:/,
    );
  });
});
