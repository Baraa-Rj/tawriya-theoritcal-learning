import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Load the same env files as Next.js (without overriding real env vars, e.g. in CI).
for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Optional so `prisma generate` works without a database (e.g. on install).
    url: process.env.DATABASE_URL ?? "",
  },
});
