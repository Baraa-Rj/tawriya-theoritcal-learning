import { existsSync } from "node:fs";
import { getDb } from "../lib/data/db";
import { getServerEnv } from "../lib/env";
import { LocalStorage } from "../lib/storage/local";
import { seedFakeData } from "./seed-data";

for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

async function main() {
  const env = getServerEnv();
  // The fake bank is `permitted`, so it would be public: never seed production by accident.
  if (env.NODE_ENV === "production" && process.env.ALLOW_FAKE_SEED !== "1") {
    throw new Error(
      "Refusing to seed fake data with NODE_ENV=production (set ALLOW_FAKE_SEED=1 to override).",
    );
  }
  const db = getDb();
  try {
    const { bankId } = await seedFakeData(db, new LocalStorage(env.LOCAL_STORAGE_DIR));
    console.log(`Seeded fake bank ${bankId}`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
