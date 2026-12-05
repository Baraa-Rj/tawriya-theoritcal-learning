"use client";

// Replaces the root layout when it fails, so it cannot rely on globals.css or the font.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "1.5rem", lineHeight: 1.7 }}>
        <title>حدث خطأ</title>
        <h1>حدث خطأ غير متوقّع</h1>
        <p>نعتذر عن ذلك. حاول مرة أخرى بعد قليل.</p>
        <button type="button" onClick={() => retry()} style={{ padding: "0.5rem 1rem" }}>
          حاول مرة أخرى
        </button>
      </body>
    </html>
  );
}
