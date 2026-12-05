"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { ProgressDashboard as Dashboard } from "./ProgressDashboard";

// Guests' progress lives in localStorage, so the dashboard renders in the browser.
const ProgressDashboard = dynamic(() => import("./ProgressDashboard").then((m) => m.ProgressDashboard), {
  ssr: false,
  loading: () => <p className="text-muted">جارٍ تحميل تقدّمك…</p>,
});

export function DashboardLoader(props: ComponentProps<typeof Dashboard>) {
  return <ProgressDashboard {...props} />;
}
