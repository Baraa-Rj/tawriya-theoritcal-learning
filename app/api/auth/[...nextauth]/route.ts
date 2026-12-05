import type { NextRequest } from "next/server";
import { handlers } from "@/lib/auth";
import { allow, clientIp } from "@/lib/rate-limit";

export const GET = handlers.GET;

/** Sign-in/out POSTs are rate limited per IP. */
export async function POST(req: NextRequest) {
  if (!(await allow("authIp", clientIp(req.headers)))) {
    return new Response("Too many requests", { status: 429, headers: { "Retry-After": "900" } });
  }
  return handlers.POST(req);
}
