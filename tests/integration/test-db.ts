/** Guards against running destructive test helpers on a non-test database. */
export function assertTestDatabaseUrl(url: string | undefined): string {
  if (!url) {
    throw new Error(
      "TEST_DATABASE_URL is not set. Start Postgres (docker compose up -d) and set it in .env.local.",
    );
  }
  const name = new URL(url).pathname.replace(/^\//, "");
  if (!name.endsWith("_test")) {
    throw new Error(`Refusing to use database "${name}" for tests: its name must end with "_test".`);
  }
  return url;
}
