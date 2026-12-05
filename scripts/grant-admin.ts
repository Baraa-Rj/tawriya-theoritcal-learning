/**
 * Grants (or revokes) the admin role: `npm run admin:grant -- someone@example.com [--revoke]`.
 * The user must have signed in at least once.
 */
import { existsSync } from "node:fs";
import { setUserRole } from "../lib/data/users";

for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

async function main() {
  const email = process.argv[2];
  const revoke = process.argv.includes("--revoke");
  if (!email || !email.includes("@")) throw new Error("Usage: npm run admin:grant -- <email> [--revoke]");
  const ok = await setUserRole(email, revoke ? "learner" : "admin");
  if (!ok) throw new Error(`No user with email ${email}. They must sign in once first.`);
  console.log(`${email} is now ${revoke ? "a learner" : "an admin"}.`);
  process.exit(0);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
