"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { PracticeSession as Session } from "./PracticeSession";

// The session reads localStorage on its first render, so it only renders in the browser.
const PracticeSession = dynamic(() => import("./PracticeSession").then((m) => m.PracticeSession), {
  ssr: false,
  loading: () => <p className="text-muted">جارٍ تحضير الأسئلة…</p>,
});

export function PracticeLoader(props: ComponentProps<typeof Session>) {
  return <PracticeSession {...props} />;
}
