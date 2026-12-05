import { useId } from "react";
import { NOTE_MAX_LENGTH } from "@/lib/guest/schema";

interface Props {
  value: string;
  onChange: (text: string) => void;
}

/** The learner's own explanation, saved on this device. */
export function NoteBox({ value, onChange }: Props) {
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="font-bold">
        شرحي الخاص
      </label>
      <textarea
        id={id}
        value={value}
        maxLength={NOTE_MAX_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        placeholder="لماذا هذه الإجابة صحيحة؟ اكتب القاعدة بكلماتك…"
        className="w-full rounded-md border border-line bg-surface p-3"
      />
      <p className="text-sm text-muted">يُحفظ على هذا الجهاز فقط.</p>
    </div>
  );
}
