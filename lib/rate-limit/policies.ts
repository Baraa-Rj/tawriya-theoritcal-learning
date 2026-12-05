/** Rate-limit policies. Keys are prefixed so different limits never collide. */
export const RATE_LIMITS = {
  /** Practice answer checks, per user or per IP. */
  answer: { limit: 120, windowMs: 60_000 },
  /** POSTs to the Auth.js endpoints, per IP. */
  authIp: { limit: 30, windowMs: 15 * 60_000 },
  /** Magic-link emails, per address. */
  authEmail: { limit: 5, windowMs: 15 * 60_000 },
  /** Starting mock exams, per user or guest. */
  examStart: { limit: 30, windowMs: 60 * 60_000 },
  /** Saving mock-exam answers, per user or guest. */
  examAnswer: { limit: 300, windowMs: 60_000 },
  /** Guest-progress merges and note saves, per user. */
  accountWrite: { limit: 120, windowMs: 60_000 },
} as const;

export type RateLimitPolicy = keyof typeof RATE_LIMITS;

/** First address in X-Forwarded-For (set by Vercel), else X-Real-IP, else "unknown". */
export function clientIp(headers: Pick<Headers, "get">): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
