import type { Role } from "@/generated/prisma/enums";
import { getDb } from "./db";

/** Sets a user's role by email. Returns false when no such user exists. */
export async function setUserRole(email: string, role: Role): Promise<boolean> {
  const result = await getDb().user.updateMany({
    where: { email: email.trim().toLowerCase() },
    data: { role },
  });
  return result.count > 0;
}
