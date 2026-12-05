import { letterAt } from "@/lib/practice/letters";
import { AdminImage } from "./AdminImage";

interface Props {
  index: number;
  text: string;
  image: string | null;
  correct: boolean;
  onText: (text: string) => void;
  onCorrect: () => void;
  onImage: (file: File | null) => void;
}

export function OptionEditor({ index, text, image, correct, onText, onCorrect, onImage }: Props) {
  const letter = letterAt(index);
  return (
    <div
      className={`space-y-2 rounded-md border-2 p-3 ${correct ? "border-ok bg-ok-soft" : "border-line bg-surface"}`}
    >
      <div className="flex items-center gap-2">
        <input
          type="radio"
          name="correctIndex"
          checked={correct}
          onChange={onCorrect}
          aria-label={`الخيار ${letter} هو الإجابة الصحيحة`}
          className="size-5"
        />
        <label className="flex-1">
          <span className="sr-only">نص الخيار {letter}</span>
          <input
            value={text}
            onChange={(e) => onText(e.target.value)}
            className="w-full rounded-md border border-line bg-surface p-2"
          />
        </label>
        <span aria-hidden="true" className="font-bold">
          {letter}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {image ? (
          <AdminImage imageKey={image} alt={`صورة الخيار ${letter}`} onRemove={() => onImage(null)} />
        ) : null}
        <label>
          <span className="text-muted">{image ? "استبدال الصورة: " : "إضافة صورة: "}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => onImage(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>
    </div>
  );
}
