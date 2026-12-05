import { QuestionImage } from "./QuestionImage";

export type OptionState = "idle" | "selected" | "correct" | "wrong" | "dimmed";

const STYLES: Record<OptionState, string> = {
  idle: "border-line bg-surface hover:border-brand",
  selected: "border-brand bg-brand-soft",
  correct: "border-ok bg-ok-soft",
  wrong: "border-bad bg-bad-soft",
  dimmed: "border-line bg-surface opacity-80",
};

const STATE_LABEL: Partial<Record<OptionState, string>> = {
  selected: "إجابتك",
  correct: "الإجابة الصحيحة",
  wrong: "إجابتك (خاطئة)",
};

const LABEL_COLOR: Partial<Record<OptionState, string>> = {
  selected: "text-brand",
  correct: "text-ok",
  wrong: "text-bad",
};

interface Props {
  letter: string;
  text: string;
  imageKey: string | null;
  shortcut: number;
  state: OptionState;
  disabled: boolean;
  onChoose: () => void;
}

export function OptionButton({ letter, text, imageKey, shortcut, state, disabled, onChoose }: Props) {
  const label = STATE_LABEL[state];
  return (
    <button
      type="button"
      onClick={onChoose}
      disabled={disabled}
      aria-keyshortcuts={String(shortcut)}
      aria-pressed={state === "selected" ? true : undefined}
      data-state={state}
      className={`flex w-full items-start gap-3 rounded-lg border-2 p-3 text-start transition-colors disabled:cursor-default ${STYLES[state]}`}
    >
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-paper font-bold"
      >
        {letter}
      </span>
      <span className="flex flex-1 flex-col gap-2">
        <span>
          <span className="sr-only">الخيار {letter}: </span>
          {text}
        </span>
        {imageKey ? <QuestionImage imageKey={imageKey} alt={`صورة الخيار ${letter}`} size={160} /> : null}
        {label ? <span className={`text-sm font-bold ${LABEL_COLOR[state] ?? ""}`}>{label}</span> : null}
      </span>
    </button>
  );
}
