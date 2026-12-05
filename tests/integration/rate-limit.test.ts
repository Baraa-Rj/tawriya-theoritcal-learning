import { beforeAll, describe, expect, it } from "vitest";
import { hitRateLimit } from "@/lib/data/rate-limit";
import { resetDb } from "./helpers";

beforeAll(resetDb);

describe("hitRateLimit", () => {
  it("allows up to the limit within a window, then blocks", async () => {
    const t0 = new Date("2026-01-01T00:00:00Z");
    expect((await hitRateLimit("t:a", 2, 60_000, t0)).allowed).toBe(true);
    expect((await hitRateLimit("t:a", 2, 60_000, new Date(t0.getTime() + 1000))).allowed).toBe(true);
    const third = await hitRateLimit("t:a", 2, 60_000, new Date(t0.getTime() + 2000));
    expect(third).toMatchObject({ allowed: false, count: 3 });
    expect(third.resetAt.toISOString()).toBe("2026-01-01T00:01:00.000Z");
  });

  it("starts a new window once the old one has expired", async () => {
    const t0 = new Date("2026-01-01T00:00:00Z");
    await hitRateLimit("t:b", 1, 60_000, t0);
    expect((await hitRateLimit("t:b", 1, 60_000, new Date(t0.getTime() + 10_000))).allowed).toBe(false);
    const later = await hitRateLimit("t:b", 1, 60_000, new Date(t0.getTime() + 61_000));
    expect(later).toMatchObject({ allowed: true, count: 1 });
  });

  it("keeps keys independent and is safe under concurrency", async () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const results = await Promise.all(Array.from({ length: 10 }, () => hitRateLimit("t:c", 5, 60_000, now)));
    expect(results.filter((r) => r.allowed)).toHaveLength(5);
    expect((await hitRateLimit("t:d", 5, 60_000, now)).count).toBe(1);
  });
});
