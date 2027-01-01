"use client";

import { type FormEvent, startTransition, useActionState } from "react";
import { createBank, type SettingsState } from "@/lib/actions/admin";
import { ANSWER_KEY_LABELS } from "@/lib/admin/labels";

const field = "w-full rounded-md border border-line bg-surface p-2";

/** Creates an empty bank; on success the Server Function opens the bank's page. */
export function NewBankForm() {
  const [state, action, pending] = useActionState<SettingsState, FormData>(createBank, {});
  // Submit via a transition so React keeps the admin's input after a validation error.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };
  return (
    <form onSubmit={submit} className="space-y-3">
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
          <span className="font-bold">مفتاح الإجابات</span>
          <select name="answerKeyMethod" defaultValue="explicit" className={field}>
            {Object.entries(ANSWER_KEY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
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
        <span className="font-bold">المواضيع (سطر لكل موضوع)</span>
        <textarea name="topics" rows={5} placeholder={"الإشارات\nقواعد السير\nالمركبة"} className={field} />
      </label>
      <p className="text-sm text-muted">
        يُنشأ البنك فارغاً بترخيص «غير موثّق» وغير مفعّل، فلا يظهر لأي متعلّم حتى تراجعه وتغيّر إعداداته.
      </p>
      {state.error ? (
        <p role="alert" className="rounded-md bg-bad-soft px-3 py-2 text-bad">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-brand px-4 py-2 font-bold text-white disabled:opacity-60"
      >
        {pending ? "جارٍ الإنشاء…" : "إنشاء البنك"}
      </button>
    </form>
  );
}
