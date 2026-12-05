import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";
import type { Role } from "@/generated/prisma/enums";
import { authAdapter } from "@/lib/data/auth-adapter";
import { getServerEnv } from "@/lib/env";
import { allow } from "@/lib/rate-limit";
import { deliverMagicLink, emailSignInEnabled } from "./email";

/** Which sign-in methods are configured (for the sign-in page). */
export function authMethods() {
  const env = getServerEnv();
  return { google: Boolean(env.AUTH_GOOGLE_ID), email: emailSignInEnabled(env) };
}

// Built lazily per request, so `next build` does not need the secrets.
export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const env = getServerEnv();
  const providers = [];
  if (env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET) {
    providers.push(Google({ clientId: env.AUTH_GOOGLE_ID, clientSecret: env.AUTH_GOOGLE_SECRET }));
  }
  if (emailSignInEnabled(env)) {
    providers.push(
      Resend({
        apiKey: env.AUTH_RESEND_KEY,
        from: env.AUTH_EMAIL_FROM,
        async sendVerificationRequest({ identifier, url }) {
          if (!(await allow("authEmail", identifier))) throw new Error("Too many sign-in emails");
          await deliverMagicLink(env, identifier, url);
        },
      }),
    );
  }
  return {
    adapter: authAdapter(),
    secret: env.AUTH_SECRET,
    trustHost: true,
    session: { strategy: "database", maxAge: 30 * 24 * 60 * 60 },
    providers,
    pages: { signIn: "/signin", verifyRequest: "/signin/check-email", error: "/signin/error" },
    callbacks: {
      session({ session, user }) {
        session.user.id = user.id;
        session.user.role = (user as { role?: Role }).role ?? "learner";
        return session;
      },
    },
  };
});
