import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import type { ReactNode } from "react";
import { GuestMergeLoader } from "@/components/account/GuestMergeLoader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SkipLink } from "@/components/layout/SkipLink";
import { getCurrentUser } from "@/lib/auth/session";
import { countGuestExams } from "@/lib/data/exams";
import { guestTokenHashFromCookie } from "@/lib/exam/owner";
import { getEnv } from "@/lib/env";
import { site } from "@/lib/site";
import "./globals.css";

// next/font downloads the font at build time and serves it from our own origin.
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  // Two weights keep the font download small (font-medium falls back to 400).
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-arabic",
});

export const metadata: Metadata = {
  metadataBase: new URL(getEnv().NEXT_PUBLIC_SITE_URL),
  title: { default: `${site.name} · ${site.tagline}`, template: `%s · ${site.name}` },
  description: site.description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#065f46",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const guestHash = user ? await guestTokenHashFromCookie() : null;
  const guestExams = guestHash ? await countGuestExams(guestHash) : 0;
  return (
    <html lang="ar" dir="rtl" className={arabic.variable}>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <SkipLink />
        <SiteHeader />
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 focus:outline-none"
        >
          {user ? <GuestMergeLoader guestExams={guestExams} /> : null}
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
