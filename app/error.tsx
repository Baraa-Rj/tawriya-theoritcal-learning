"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section aria-labelledby="err-title" className="space-y-3" role="alert">
      <h1 id="err-title" className="text-2xl font-bold">
        حدث خطأ غير متوقّع
      </h1>
      <p className="text-muted">نعتذر عن ذلك. حاول مرة أخرى بعد قليل.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-md bg-brand px-4 py-2 font-medium text-white"
      >
        حاول مرة أخرى
      </button>
    </section>
  );
}
