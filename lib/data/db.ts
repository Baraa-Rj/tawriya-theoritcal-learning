import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getServerEnv } from "@/lib/env";

export type Db = PrismaClient;

const globalForPrisma = globalThis as unknown as { tawriyaPrisma?: PrismaClient };

/** One Prisma client (and connection pool) per process. */
export function getDb(): Db {
  globalForPrisma.tawriyaPrisma ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString: getServerEnv().DATABASE_URL }),
  });
  return globalForPrisma.tawriyaPrisma;
}
