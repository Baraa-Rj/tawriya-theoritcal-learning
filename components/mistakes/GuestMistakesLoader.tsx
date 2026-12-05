"use client";

import dynamic from "next/dynamic";

// Reads localStorage on its first render, so it only renders in the browser.
const GuestMistakes = dynamic(() => import("./GuestMistakes").then((m) => m.GuestMistakes), {
  ssr: false,
  loading: () => <p className="text-muted">جارٍ تحميل الأخطاء…</p>,
});

export function GuestMistakesLoader() {
  return <GuestMistakes />;
}
