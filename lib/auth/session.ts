import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@/generated/prisma/enums";
import { auth } from "./index";

export interface CurrentUser {
  id: string;
  email: string | null;
  name: string | null;
  role: Role;
}

/** The signed-in user, looked up once per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const u = session?.user;
  if (!u?.id) return null;
  return { id: u.id, email: u.email ?? null, name: u.name ?? null, role: u.role };
});

/** Signed-in user, or a redirect to the sign-in page. */
export async function requireUser(callbackUrl = "/"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return user;
}

/** Admin only. Everyone else gets a 404, so admin pages are not discoverable. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") notFound();
  return user;
}
