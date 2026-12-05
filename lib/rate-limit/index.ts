import { hitRateLimit } from "@/lib/data/rate-limit";
import { RATE_LIMITS, type RateLimitPolicy } from "./policies";

export { clientIp, RATE_LIMITS } from "./policies";

/** True when the request is within the policy's limit. */
export async function allow(policy: RateLimitPolicy, subject: string): Promise<boolean> {
  const { limit, windowMs } = RATE_LIMITS[policy];
  const result = await hitRateLimit(`${policy}:${subject}`, limit, windowMs);
  return result.allowed;
}
