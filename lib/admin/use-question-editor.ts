"use client";

import { useState } from "react";
import { saveQuestion, uploadQuestionImage } from "@/lib/actions/admin";
import type { QuestionEdit } from "@/lib/data/admin-queries";

export function useQuestionEditor(questionId: string, initial: QuestionEdit) {
  const [edit, setEdit] = useState<QuestionEdit>(initial);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const update = (patch: Partial<QuestionEdit>) => {
    setEdit((e) => ({ ...e, ...patch }));
    setStatus(null);
  };

  async function upload(file: File): Promise<string | null> {
    const form = new FormData();
    form.set("questionId", questionId);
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
    setBusy(true);
    const res = await saveQuestion(questionId, edit).catch(() => null);
    setBusy(false);
    setStatus(
      res?.ok ? { kind: "ok", text: "تم الحفظ." } : { kind: "error", text: res?.error ?? "تعذّر الحفظ" },
    );
  }

  return { edit, update, addQuestionImage, setOptionImage, save, status, busy };
}
