"use client";

import { type FormEvent, useState } from "react";

const field = "w-full rounded-md border border-line bg-surface p-2";

export function ImportForm({
  busy,
  onCheck,
}: {
  busy: boolean;
  onCheck: (file: File, meta: Record<string, string>) => void;
}) {
  const [file, setFile] = useState<File | null>(null);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    data.delete("file");
    if (file) onCheck(file, Object.fromEntries([...data.entries()].map(([k, v]) => [k, String(v)])));
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block space-y-1">
        <span className="font-bold">ملف الأسئلة (JSON من سكربت الاستخراج)</span>
        <input
          name="file"
          type="file"
          accept="application/json,.json"
          required
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className={field}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="font-bold">عنوان البنك</span>
          <input name="title" required className={field} />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">السنة</span>
          <input
            name="year"
            type="number"
            required
            defaultValue={new Date().getFullYear()}
            className={field}
          />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">المصدر</span>
          <input name="source" required className={field} />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">طريقة مفتاح الإجابات</span>
          <select name="answerKeyMethod" defaultValue="inferred_first_option" className={field}>
            <option value="inferred_first_option">مستنتج (الخيار الأول صحيح دائماً)</option>
            <option value="explicit">مفتاح إجابات صريح في المصدر</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="font-bold">معرّف الفئة</span>
          <input name="categorySlug" required defaultValue="private" dir="ltr" className={field} />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">اسم الفئة</span>
          <input name="categoryNameAr" required defaultValue="خصوصي" className={field} />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="font-bold">ملاحظة الإذن (اختياري)</span>
        <input name="permissionNote" className={field} />
      </label>
      <label className="block space-y-1">
        <span className="font-bold">نطاقات المواضيع (اختياري، سطر لكل موضوع)</span>
        <textarea
          name="topicRanges"
          rows={4}
          placeholder={"1-171: اسم الموضوع الأول\n172-334: اسم الموضوع الثاني"}
          className={field}
        />
        <span className="text-sm text-muted">بدون نطاقات تُوضع كل الأسئلة في موضوع واحد «عام».</span>
      </label>
      <p className="text-sm text-muted">يُنشأ البنك دائماً بترخيص «غير موثّق» وغير مفعّل، فلا يظهر لأي متعلّم.</p>
      <button
        type="submit"
        disabled={busy || !file}
        className="rounded-md bg-brand px-4 py-2 font-bold text-white disabled:opacity-60"
      >
        {busy ? "جارٍ الفحص…" : "فحص الملف"}
      </button>
    </form>
  );
}
