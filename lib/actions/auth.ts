"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { z } from "zod";
import { signIn, signOut } from "@/lib/auth";
import { safeCallbackPath } from "@/lib/auth/callback";
import { allow, clientIp } from "@/lib/rate-limit";

export interface SignInState {
  error?: string;
}

const emailSchema = z.object({
  email: z.email().max(254),
  callbackUrl: z.string().max(500).optional(),
});

async function ipAllowed(): Promise<boolean> {
  return allow("authIp", clientIp(await headers()));
}

export async function signInWithEmail(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = emailSchema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    callbackUrl: formData.get("callbackUrl") ?? undefined,
  });
  if (!parsed.success) return { error: "أدخل بريداً إلكترونياً صحيحاً." };
  if (!(await ipAllowed())) return { error: "محاولات كثيرة. حاول مرة أخرى بعد ربع ساعة." };
  try {
    await signIn("resend", {
      email: parsed.data.email,
      redirectTo: safeCallbackPath(parsed.data.callbackUrl),
    });
  } catch (err) {
    // signIn redirects by throwing; only Auth.js errors are handled here.
    if (err instanceof AuthError) return { error: "تعذّر إرسال رابط الدخول. حاول مرة أخرى بعد قليل." };
    throw err;
  }
  return {};
}

export async function signInWithGoogle(formData: FormData): Promise<void> {
  if (!(await ipAllowed())) return;
  await signIn("google", { redirectTo: safeCallbackPath(formData.get("callbackUrl")) });
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
