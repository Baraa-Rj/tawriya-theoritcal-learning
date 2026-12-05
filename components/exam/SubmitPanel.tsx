import { useState } from "react";

interface Props {
  unanswered: number;
  submitting: boolean;
  onSubmit: () => void;
}

/** Submit, with an inline confirmation when questions are unanswered (no browser dialogs). */
export function SubmitPanel({ unanswered, submitting, onSubmit }: Props) {
  const [confirming, setConfirming] = useState(false);

  if (confirming && unanswered > 0) {
    return (
      <div
        role="alertdialog"
        aria-labelledby="confirm-text"
        className="space-y-3 rounded-lg border border-warn bg-warn-soft p-4"
      >
        <p id="confirm-text" className="text-warn">
          لديك {unanswered} {unanswered === 1 ? "سؤال" : "أسئلة"} بلا إجابة، وستُحسب خاطئة. هل تريد التسليم
          الآن؟
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onSubmit}
            disabled={submitting}
            className="rounded-md bg-brand px-4 py-2 font-bold text-white"
          >
            {submitting ? "جارٍ التسليم…" : "نعم، سلّم الامتحان"}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="rounded-md border border-line bg-surface px-4 py-2"
          >
            العودة إلى الأسئلة
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={submitting}
      onClick={() => (unanswered > 0 ? setConfirming(true) : onSubmit())}
      className="w-full rounded-md border-2 border-brand bg-surface px-4 py-3 font-bold text-brand disabled:opacity-70"
    >
      {submitting ? "جارٍ التسليم…" : "تسليم الامتحان"}
    </button>
  );
}
