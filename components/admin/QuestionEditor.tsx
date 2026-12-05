"use client";

import Link from "next/link";
import type { QuestionEdit } from "@/lib/admin/question-schema";
import { useQuestionEditor } from "@/lib/admin/use-question-editor";
import { AdminImage } from "./AdminImage";
import { OptionEditor } from "./OptionEditor";

const field = "w-full rounded-md border border-line bg-surface p-2";

interface Props {
  bankId: string;
  /** Omit to add new questions to the bank. */
  questionId?: string;
  initial: QuestionEdit;
  topics: { id: string; nameAr: string }[];
  inferredKey: boolean;
}

export function QuestionEditor({ bankId, questionId, initial, topics, inferredKey }: Props) {
  const ed = useQuestionEditor({ bankId, questionId }, initial);
  const e = ed.edit;
  const creating = !questionId;
  return (
    <form
      key={ed.formKey}
      onSubmit={(ev) => (ev.preventDefault(), void ed.save())}
      noValidate
      className="space-y-4"
    >
      <label className="block space-y-1">
        <span className="font-bold">نص السؤال</span>
        <textarea
          value={e.text}
          onChange={(x) => ed.update({ text: x.target.value })}
          rows={3}
          className={field}
        />
      </label>
      <div className="space-y-1">
        <p className="font-bold">صور السؤال</p>
        <div className="flex flex-wrap gap-3">
          {e.images.map((key, i) => (
            <AdminImage
              key={key}
              imageKey={key}
              alt={`صورة السؤال ${i + 1}`}
              onRemove={() => ed.update({ images: e.images.filter((k) => k !== key) })}
            />
          ))}
        </div>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="إضافة صورة للسؤال"
          onChange={(x) => x.target.files?.[0] && void ed.addQuestionImage(x.target.files[0])}
        />
      </div>
      <fieldset className="space-y-2">
        <legend className="font-bold">الخيارات (اختر الإجابة الصحيحة)</legend>
        {e.options.map((text, i) => (
          <OptionEditor
            key={i}
            index={i}
            text={text}
            image={e.optionImages?.[i] ?? null}
            correct={e.correctIndex === i}
            onText={(t) => ed.update({ options: e.options.map((o, j) => (j === i ? t : o)) })}
            onCorrect={() => ed.update({ correctIndex: i })}
            onImage={(f) => void ed.setOptionImage(i, f)}
          />
        ))}
      </fieldset>
      <label className="block space-y-1">
        <span className="font-bold">الموضوع</span>
        <select value={e.topicId} onChange={(x) => ed.update({ topicId: x.target.value })} className={field}>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nameAr}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span className="font-bold">الشرح الرسمي (من مصدر موثوق فقط)</span>
        <textarea
          value={e.officialExplanation ?? ""}
          onChange={(x) => ed.update({ officialExplanation: x.target.value || null })}
          rows={3}
          className={field}
        />
      </label>
      <label className="flex items-center gap-2 rounded-md border border-warn bg-warn-soft p-3">
        <input
          type="checkbox"
          checked={e.answerVerified}
          onChange={(x) => ed.update({ answerVerified: x.target.checked })}
          className="size-5"
        />
        <span>
          الإجابة موثّقة{inferredKey ? " (يختفي تنبيه «الإجابة مستنتجة» عن المتعلّمين لهذا السؤال)" : ""}
        </span>
      </label>
      {ed.status ? (
        <p
          role={ed.status.kind === "error" ? "alert" : "status"}
          className={`rounded-md px-3 py-2 ${ed.status.kind === "error" ? "bg-bad-soft text-bad" : "bg-ok-soft text-ok"}`}
        >
          {ed.status.text}
          {ed.status.kind === "ok" && ed.status.link ? (
            <>
              {" "}
              <Link href={ed.status.link.href} className="underline">
                {ed.status.link.label}
              </Link>
            </>
          ) : null}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={ed.busy}
        className="rounded-md bg-brand px-4 py-2 font-bold text-white disabled:opacity-60"
      >
        {ed.busy ? "جارٍ الحفظ…" : creating ? "إضافة السؤال" : "حفظ السؤال"}
      </button>
    </form>
  );
}
