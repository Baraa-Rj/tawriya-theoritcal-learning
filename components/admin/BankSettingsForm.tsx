"use client";

import { type FormEvent, startTransition, useActionState } from "react";
import { saveBankSettings, type SettingsState } from "@/lib/actions/admin";
import type { getBankAdmin } from "@/lib/data/admin-queries";
import { ANSWER_KEY_LABELS, LICENSE_LABELS } from "@/lib/admin/labels";

type Bank = NonNullable<Awaited<ReturnType<typeof getBankAdmin>>>;
const field = "w-full rounded-md border border-line bg-surface p-2";

export function BankSettingsForm({ bank }: { bank: Bank }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveBankSettings, {});
  const r = bank.examRules;
  // Submit via a transition instead of the form `action` prop: React resets forms
  // after an action, which would silently undo the admin's choices after an error.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <input type="hidden" name="bankId" value={bank.id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="font-bold">العنوان</span>
          <input name="title" defaultValue={bank.title} required className={field} />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">السنة</span>
          <input name="year" type="number" defaultValue={bank.year} required className={field} />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">المصدر</span>
          <input name="source" defaultValue={bank.source} required className={field} />
        </label>
        <label className="block space-y-1">
          <span className="font-bold">مفتاح الإجابات</span>
          <select name="answerKeyMethod" defaultValue={bank.answerKeyMethod} className={field}>
            {Object.entries(ANSWER_KEY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="space-y-2 rounded-md border border-warn bg-warn-soft p-3">
        <legend className="px-1 font-bold">الترخيص (يتحكّم في ظهور البنك للعموم)</legend>
        <select name="licenseStatus" defaultValue={bank.licenseStatus} className={field}>
          {Object.entries(LICENSE_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <label className="block space-y-1">
          <span>ملاحظة الإذن أو المصدر الرسمي (مطلوبة لجعل البنك عاماً)</span>
          <textarea
            name="permissionNote"
            defaultValue={bank.permissionNote ?? ""}
            rows={2}
            className={field}
          />
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="isActive" defaultChecked={bank.isActive} className="size-5" />
          مفعّل
        </label>
        <p className="text-sm text-warn">
          يظهر البنك للمتعلّمين فقط إذا كان مفعّلاً وترخيصه «بإذن من المالك» أو «مصدر رسمي عام».
        </p>
      </fieldset>
      <fieldset className="grid gap-3 rounded-md border border-line p-3 sm:grid-cols-3">
        <legend className="px-1 font-bold">قواعد الامتحان التجريبي</legend>
        <label className="block space-y-1">
          <span>عدد الأسئلة</span>
          <input name="questionCount" type="number" defaultValue={r?.questionCount ?? 30} className={field} />
        </label>
        <label className="block space-y-1">
          <span>علامة النجاح</span>
          <input name="passMark" type="number" defaultValue={r?.passMark ?? 26} className={field} />
        </label>
        <label className="block space-y-1">
          <span>الدقائق</span>
          <input name="minutes" type="number" defaultValue={r?.minutes ?? 40} className={field} />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span>مصدر القواعد</span>
          <input name="rulesSource" defaultValue={r?.source ?? ""} className={field} />
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="rulesVerified"
            defaultChecked={r?.verified ?? false}
            className="size-5"
          />
          موثّقة من مصدر رسمي
        </label>
      </fieldset>
      {state.error ? (
        <p role="alert" className="rounded-md bg-bad-soft px-3 py-2 text-bad">
          {state.error}
        </p>
      ) : null}
      {state.message ? (
        <p role="status" className="rounded-md bg-ok-soft px-3 py-2 text-ok">
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-brand px-4 py-2 font-bold text-white disabled:opacity-60"
      >
        {pending ? "جارٍ الحفظ…" : "حفظ الإعدادات"}
      </button>
    </form>
  );
}
