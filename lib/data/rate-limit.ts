import { getDb } from "./db";

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  resetAt: Date;
}

/**
 * Fixed-window rate limit stored in Postgres (works across serverless instances).
 * One atomic upsert per hit: the window restarts once it has expired.
 */
export async function hitRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: Date = new Date(),
): Promise<RateLimitResult> {
  const expiredBefore = new Date(now.getTime() - windowMs);
  const rows = await getDb().$queryRaw<{ count: number; windowStart: Date }[]>`
    INSERT INTO "RateLimit" ("key", "windowStart", "count") VALUES (${key}, ${now}, 1)
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."windowStart" <= ${expiredBefore} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."windowStart" <= ${expiredBefore} THEN ${now} ELSE "RateLimit"."windowStart" END
    RETURNING "count", "windowStart"`;
  const row = rows[0];
  if (!row) throw new Error("rate limit upsert returned no row");
  return {
    allowed: row.count <= limit,
    count: row.count,
    resetAt: new Date(row.windowStart.getTime() + windowMs),
  };
}

/** Removes windows that ended long ago. Safe to call occasionally. */
export async function pruneRateLimits(olderThan: Date): Promise<number> {
  return getDb()
    .rateLimit.deleteMany({ where: { windowStart: { lt: olderThan } } })
    .then((r) => r.count);
}
