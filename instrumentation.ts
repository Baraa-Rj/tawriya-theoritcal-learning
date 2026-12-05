import { getServerEnv } from "@/lib/env";

/** Runs once when the server starts: fail fast on bad configuration. */
export function register() {
  getServerEnv();
}
