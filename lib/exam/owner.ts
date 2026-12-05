import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth/session";
import { getServerEnv } from "@/lib/env";
import { GUEST_COOKIE, hashGuestToken, isWellFormedToken, newGuestToken } from "./guest-token";
import type { ExamOwner } from "./types";

/** The current exam owner: the signed-in user, else the guest cookie (if any). */
export async function currentExamOwner(): Promise<ExamOwner | null> {
  const user = await getCurrentUser();
  if (user) return { userId: user.id };
  const token = (await cookies()).get(GUEST_COOKIE)?.value;
  return isWellFormedToken(token) ? { guestTokenHash: hashGuestToken(token) } : null;
}

/** Like currentExamOwner, but creates the guest cookie. Server Functions only. */
export async function ensureExamOwner(): Promise<ExamOwner> {
  const owner = await currentExamOwner();
  if (owner) return owner;
  const token = newGuestToken();
  (await cookies()).set(GUEST_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: getServerEnv().NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  return { guestTokenHash: hashGuestToken(token) };
}

/** The guest token hash from the cookie, ignoring any signed-in user (used when merging). */
export async function guestTokenHashFromCookie(): Promise<string | null> {
  const token = (await cookies()).get(GUEST_COOKIE)?.value;
  return isWellFormedToken(token) ? hashGuestToken(token) : null;
}
