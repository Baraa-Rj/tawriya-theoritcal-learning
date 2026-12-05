"use client";

import { useState } from "react";
import { createQuestion, saveQuestion, uploadQuestionImage } from "@/lib/actions/admin";
import { blankQuestion, type QuestionEdit, questionEditProblem } from "./question-schema";

export type EditorStatus =
  { kind: "ok"; text: string; link?: { href: string; label: string } } | { kind: "error"; text: string };

/**
 * State for the admin question form. With a questionId it edits that question;
 * without one it adds new questions to the bank and clears the form after each.
 */
export function useQuestionEditor(target: { bankId: string; questionId?: string }, initial: QuestionEdit) {
  const [edit, setEdit] = useState<QuestionEdit>(initial);
  const [status, setStatus] = useState<EditorStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const update = (patch: Partial<QuestionEdit>) => {
    setEdit((e) => ({ ...e, ...patch }));
    setStatus(null);
  };

  async function upload(file: File): Promise<string | null> {
    const form = new FormData();
    form.set("bankId", target.bankId);
    form.set("file", file);
    setBusy(true);
    const res = await uploadQuestionImage(form).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setStatus({ kind: "error", text: res && !res.ok ? res.error : "تعذّر الرفع" });
      return null;
    }
    return res.key;
  }

  async function addQuestionImage(file: File) {
    const key = await upload(file);
    if (key) update({ images: [...edit.images, key] });
  }

  async function setOptionImage(index: number, file: File | null) {
    const key = file ? await upload(file) : null;
    if (file && !key) return;
    const next = [...(edit.optionImages ?? [null, null, null, null])];
    next[index] = key;
    update({ optionImages: next.every((k) => k === null) ? null : next });
  }

  async function save() {
    const problem = questionEditProblem(edit);
    if (problem) return setStatus({ kind: "error", text: problem });
    setBusy(true);
    if (target.questionId) {
      const res = await saveQuestion(target.questionId, edit).catch(() => null);
      setStatus(
        res?.ok ? { kind: "ok", text: "تم الحفظ." } : { kind: "error", text: res?.error ?? "تعذّر الحفظ" },
      );
    } else {
      const res = await createQuestion(target.bankId, edit).catch(() => null);
      if (res?.ok) {
        // Keep the topic: questions are usually added one topic at a time.
        setEdit(blankQuestion(edit.topicId));
        setFormKey((k) => k + 1); // clears the file inputs
        setStatus({
          kind: "ok",
          text: `أُضيف السؤال رقم ${res.number}.`,
          link: { href: `/admin/questions/${res.questionId}`, label: "فتحه للتعديل" },
        });
      } else setStatus({ kind: "error", text: res && !res.ok ? res.error : "تعذّرت الإضافة" });
    }
    setBusy(false);
  }

  return { edit, update, addQuestionImage, setOptionImage, save, status, busy, formKey };
}
