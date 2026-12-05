import { z } from "zod";

/**
 * Environment variables, validated with Zod.
 *
 * - `getEnv()`: values safe for any context, including the build (static pages).
 * - `getServerEnv()`: adds server-only secrets. Validated once at server start
 *   (instrumentation.ts) and lazily by the data layer.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
});

const postgresUrl = z
  .string()
  .regex(/^postgres(ql)?:\/\//, "must be a postgres:// or postgresql:// connection string");

export const serverEnvSchema = envSchema.extend({
  DATABASE_URL: postgresUrl,
  /** Root folder for the local storage adapter (dev, and all unverified banks). */
  LOCAL_STORAGE_DIR: z.string().min(1).default("data/storage"),
});

export type Env = z.infer<typeof envSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

function parseWith<T extends z.ZodType>(schema: T, source: Record<string, string | undefined>): z.infer<T> {
  const result = schema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment variables:\n${details}`);
  }
  return result.data;
}

export function parseEnv(source: Record<string, string | undefined>): Env {
  return parseWith(envSchema, source);
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  return parseWith(serverEnvSchema, source);
}

let cached: Env | undefined;
let cachedServer: ServerEnv | undefined;

export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

export function getServerEnv(): ServerEnv {
  cachedServer ??= parseServerEnv(process.env);
  return cachedServer;
}
