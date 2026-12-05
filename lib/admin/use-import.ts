"use client";

import { useState } from "react";
import { checkImport, createImportedBank, type ImportCheck, uploadBankImages } from "@/lib/actions/admin";
import { batchFiles } from "./batch";

export type ImportStep = "form" | "checked" | "upload" | "done";

export function useImport() {
  const [step, setStep] = useState<ImportStep>("form");
  const [input, setInput] = useState<{ fileText: string; meta: Record<string, string> } | null>(null);
  const [result, setResult] = useState<ImportCheck | null>(null);
  const [bank, setBank] = useState<{ id: string; imageFiles: string[] } | null>(null);
  const [stored, setStored] = useState<string[]>([]);
  const [rejected, setRejected] = useState<{ name: string; reason: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run<T>(fn: () => Promise<T>): Promise<T | null> {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch {
      setError("حدث خطأ في الاتصال. حاول مرة أخرى.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function check(file: File, meta: Record<string, string>) {
    const fileText = await file.text();
    const res = await run(() => checkImport(fileText, meta));
    if (!res) return;
    setInput({ fileText, meta });
    setResult(res);
    setStep(res.ok ? "checked" : "form");
  }

  async function create() {
    if (!input) return;
    const res = await run(() => createImportedBank(input.fileText, input.meta));
    if (!res) return;
    if (!res.ok) return setError(res.error);
    setBank({ id: res.bankId, imageFiles: res.imageFiles });
    setStep(res.imageFiles.length ? "upload" : "done");
  }

  async function upload(files: File[]) {
    if (!bank) return;
    for (const batch of batchFiles(files)) {
      const form = new FormData();
      form.set("bankId", bank.id);
      batch.forEach((f) => form.append("files", f));
      const res = await run(() => uploadBankImages(form));
      if (!res) return;
      if ("ok" in res) return setError(res.error);
      setStored((s) => [...s, ...res.stored]);
      setRejected((r) => [...r, ...res.rejected]);
    }
    setStep("done");
  }

  return { step, result, bank, stored, rejected, busy, error, check, create, upload };
}
