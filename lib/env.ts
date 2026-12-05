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

const optional = z
  .string()
  .optional()
  .transform((v) => (v?.trim() ? v.trim() : undefined));

export const serverEnvSchema = envSchema
  .extend({
    DATABASE_URL: postgresUrl,
    /** Root folder for the local storage adapter (dev, and all unverified banks). */
    LOCAL_STORAGE_DIR: z.string().min(1).default("data/storage"),
    /** Signs session cookies and tokens. Generate with `openssl rand -base64 32`. */
    AUTH_SECRET: z.string().min(32, "must be at least 32 characters"),
    AUTH_GOOGLE_ID: optional,
    AUTH_GOOGLE_SECRET: optional,
    /** Resend API key for magic-link emails. Without it, email sign-in only works in development. */
    AUTH_RESEND_KEY: optional,
    AUTH_EMAIL_FROM: z.string().min(3).default("مدرّب التؤوريا <onboarding@resend.dev>"),
    /** Vercel Blob token. Only banks with a public licence ever store images there. */
    BLOB_READ_WRITE_TOKEN: optional,
    /** Resend API base URL (e2e tests point this at a local mock). */
    AUTH_RESEND_API_URL: z.url().default("https://api.resend.com"),
  })
  .superRefine((env, ctx) => {
    if (Boolean(env.AUTH_GOOGLE_ID) !== Boolean(env.AUTH_GOOGLE_SECRET)) {
      ctx.addIssue({
        code: "custom",
        path: ["AUTH_GOOGLE_SECRET"],
        message: "set both AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET, or neither",
      });
    }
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
