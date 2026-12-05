"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { mergeGuestProgress } from "@/lib/actions/account";
import { GUEST_STORAGE_KEY, loadGuestData } from "@/lib/guest/store";

const DISMISSED_KEY = `${GUEST_STORAGE_KEY}:merge-dismissed`;

function pendingGuestData(guestExams: number) {
  const data = loadGuestData();
  const count = Object.keys(data.progress).length + Object.keys(data.notes).length + guestExams;
  return count > 0 && localStorage.getItem(DISMISSED_KEY) !== "1" ? data : null;
}

/** After sign-in: offer to move progress (and guest mock exams) from this device into the account. */
export function GuestMergeBanner({ guestExams }: { guestExams: number }) {
  const router = useRouter();
  const [data] = useState(() => pendingGuestData(guestExams));
  const [status, setStatus] = useState<"offer" | "working" | "done" | "error" | "hidden">(
    data ? "offer" : "hidden",
  );
  const [moved, setMoved] = useState(0);

  if (!data || status === "hidden") return null;

  async function merge() {
    if (!data) return;
    setStatus("working");
    const result = await mergeGuestProgress(data).catch(() => null);
    if (!result?.ok) return setStatus("error");
    localStorage.removeItem(GUEST_STORAGE_KEY);
    localStorage.removeItem(DISMISSED_KEY);
    setMoved(result.progress);
    setStatus("done");
    router.refresh();
  }

  function dismiss() {
    localStorage.setItem(DISMISSED_KEY, "1");
    setStatus("hidden");
  }

  return (
    <aside
      aria-label="نقل التقدّم"
      className="mb-4 space-y-3 rounded-lg border border-brand bg-brand-soft p-4"
    >
      {status === "done" ? (
        <p role="status">تم نقل تقدّمك إلى حسابك ({moved} سؤالاً).</p>
      ) : (
        <>
          <p>لديك تقدّم محفوظ على هذا الجهاز. هل تريد نقله إلى حسابك ليبقى معك على كل أجهزتك؟</p>
          {status === "error" ? (
            <p role="alert" className="text-bad">
              تعذّر نقل التقدّم. حاول مرة أخرى.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void merge()}
              disabled={status === "working"}
              className="rounded-md bg-brand px-4 py-2 font-bold text-white disabled:opacity-70"
            >
              {status === "working" ? "جارٍ النقل…" : "نقل التقدّم إلى حسابي"}
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="rounded-md border border-line bg-surface px-4 py-2"
            >
              لا، شكراً
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
