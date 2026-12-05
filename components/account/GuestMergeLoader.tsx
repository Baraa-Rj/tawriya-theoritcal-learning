"use client";

import dynamic from "next/dynamic";

// Reads localStorage on its first render, so it only renders in the browser.
const GuestMergeBanner = dynamic(() => import("./GuestMergeBanner").then((m) => m.GuestMergeBanner), {
  ssr: false,
});

export function GuestMergeLoader({ guestExams }: { guestExams: number }) {
  return <GuestMergeBanner guestExams={guestExams} />;
}
