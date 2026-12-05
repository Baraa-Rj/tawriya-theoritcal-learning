"use client";

import Link from "next/link";
import { useImport } from "@/lib/admin/use-import";
import { ImageUpload } from "./ImageUpload";
import { ImportForm } from "./ImportForm";
import { ImportReport } from "./ImportReport";

export function ImportWizard() {
  const im = useImport();
  return (
    <div className="space-y-5">
      {im.error ? (
        <p role="alert" className="rounded-md bg-bad-soft px-4 py-2 text-bad">
          {im.error}
        </p>
      ) : null}
      {im.step === "form" ? <ImportForm busy={im.busy} onCheck={(f, m) => void im.check(f, m)} /> : null}
      {im.result ? <ImportReport result={im.result} /> : null}
      {im.step === "checked" ? (
        <button
          type="button"
          disabled={im.busy}
          onClick={() => void im.create()}
          className="rounded-md bg-brand px-4 py-2 font-bold text-white disabled:opacity-60"
        >
          {im.busy ? "جارٍ الإنشاء…" : "إنشاء البنك (غير موثّق وغير مفعّل)"}
        </button>
      ) : null}
      {im.step === "upload" && im.bank ? (
        <ImageUpload
          required={im.bank.imageFiles}
          busy={im.busy}
          stored={im.stored}
          onUpload={(f) => void im.upload(f)}
        />
      ) : null}
      {im.step === "done" && im.bank ? (
        <section role="status" className="space-y-2 rounded-md border border-ok bg-ok-soft p-3">
          <p className="font-bold">
            أُنشئ البنك
            {im.bank.imageFiles.length
              ? ` ورُفعت ${im.stored.length} من ${im.bank.imageFiles.length} صورة`
              : ""}
            .
          </p>
          {im.rejected.length ? (
            <ul className="list-disc ps-6 text-sm text-bad">
              {im.rejected.map((r) => (
                <li key={r.name}>
                  {r.name}: {r.reason}
                </li>
              ))}
            </ul>
          ) : null}
          <Link href={`/admin/banks/${im.bank.id}`} className="inline-block text-brand underline">
            فتح إعدادات البنك
          </Link>
        </section>
      ) : null}
    </div>
  );
}
