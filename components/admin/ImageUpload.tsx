"use client";

import { useState } from "react";

interface Props {
  required: string[];
  busy: boolean;
  stored: string[];
  onUpload: (files: File[]) => void;
}

/** Pick the extracted image files; only the ones the bank needs are sent, in small batches. */
export function ImageUpload({ required, busy, stored, onUpload }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const needed = new Set(required);
  const matched = files.filter((f) => needed.has(f.name));
  const missing = required.filter((name) => !files.some((f) => f.name === name));

  return (
    <section aria-labelledby="images-title" className="space-y-3">
      <h2 id="images-title" className="text-lg font-bold">
        رفع الصور ({required.length})
      </h2>
      <label className="block space-y-1">
        <span>اختر صور البنك (يمكن اختيار المجلد كاملاً)</span>
        <input
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => setFiles([...(e.target.files ?? [])])}
          className="w-full rounded-md border border-line bg-surface p-2"
        />
      </label>
      <p className="text-sm">
        مطابقة: {matched.length} من {required.length}
        {missing.length ? ` · ناقصة: ${missing.slice(0, 8).join("، ")}${missing.length > 8 ? "…" : ""}` : ""}
      </p>
      <p className="text-sm text-muted" aria-live="polite">
        {busy || stored.length ? `رُفعت ${stored.length} من ${matched.length}` : ""}
      </p>
      <button
        type="button"
        disabled={busy || matched.length === 0}
        onClick={() => onUpload(matched)}
        className="rounded-md bg-brand px-4 py-2 font-bold text-white disabled:opacity-60"
      >
        {busy ? "جارٍ الرفع…" : "رفع الصور"}
      </button>
    </section>
  );
}
