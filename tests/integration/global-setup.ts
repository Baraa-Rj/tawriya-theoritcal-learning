import { execFileSync } from "node:child_process";
import { assertTestDatabaseUrl } from "./test-db";

/** Applies all migrations to the test database once per run. */
export default function setup() {
  const url = assertTestDatabaseUrl(process.env.TEST_DATABASE_URL);
  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
}
