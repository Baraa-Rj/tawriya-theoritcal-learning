import { PrismaAdapter } from "@auth/prisma-adapter";
import { getDb } from "./db";

/** Auth.js adapter backed by our Prisma client (users, accounts, sessions, tokens). */
export function authAdapter() {
  return PrismaAdapter(getDb());
}
