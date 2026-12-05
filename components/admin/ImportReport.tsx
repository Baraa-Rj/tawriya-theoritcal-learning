import type { ImportCheck } from "@/lib/actions/admin";

export function ImportReport({ result }: { result: ImportCheck }) {
  if (!result.ok) {
    return (
      <section
        aria-labelledby="errors-title"
        role="alert"
        className="space-y-2 rounded-md border border-bad bg-bad-soft p-3"
      >
        <h2 id="errors-title" className="font-bold text-bad">
          في الملف {result.errors.length} خطأ. لم يُنشأ أي شيء.
        </h2>
        <ul className="max-h-80 list-disc space-y-1 overflow-auto ps-6 text-sm">
          {result.errors.map((e, i) => (
            <li key={i}>
              {e.row ? `السطر ${e.row}` : ""}
              {e.questionNumber ? ` (سؤال ${e.questionNumber})` : ""}
              {e.row || e.questionNumber ? ": " : ""}
              {e.message}
            </li>
          ))}
        </ul>
      </section>
    );
  }
  const s = result.summary;
  if (!s) return null;
  return (
    <section aria-labelledby="preview-title" className="space-y-2 rounded-md border border-ok bg-ok-soft p-3">
      <h2 id="preview-title" className="font-bold text-ok">
        الملف سليم
      </h2>
      <p>
        {s.questions} سؤالاً · {s.signs} إشارة · {s.imageFiles.length} صورة مطلوبة
      </p>
      <ul className="list-disc ps-6 text-sm">
        {s.topics.map((t) => (
          <li key={t.nameAr}>
            {t.nameAr}: {t.count} سؤالاً
          </li>
        ))}
      </ul>
    </section>
  );
}
