import { createHash, randomBytes } from "node:crypto";

export const GUEST_COOKIE = "tawriya_guest";

/** A new random guest token (stored only in an httpOnly cookie). */
export const newGuestToken = () => randomBytes(32).toString("base64url");

/** Only the hash is stored in the database. */
export const hashGuestToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const isWellFormedToken = (value: string | undefined): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
