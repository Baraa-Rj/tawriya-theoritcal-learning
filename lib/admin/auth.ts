import { getCurrentUser } from "@/lib/auth/session";

/** For Server Functions and route handlers: true only for signed-in admins. */
export async function isAdmin(): Promise<boolean> {
  return (await getCurrentUser())?.role === "admin";
}
