"use client";

import { useId, useState } from "react";
import type { PublicSign } from "@/lib/data/types";
import { normalizeArabic } from "@/lib/domain/arabic";
import { SignCard } from "./SignCard";

export function SignGrid({ signs }: { signs: PublicSign[] }) {
  const id = useId();
  const [filter, setFilter] = useState("");
  const needle = normalizeArabic(filter);
  const shown = needle
    ? signs.filter((s) => normalizeArabic(`${s.code} ${s.meaningAr ?? ""}`).includes(needle))
    : signs;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <label htmlFor={id} className="font-bold">
          تصفية حسب الرقم أو المعنى
        </label>
        <input
          id={id}
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full rounded-md border border-line bg-surface p-3"
        />
      </div>
      <p className="text-sm text-muted" aria-live="polite">
        {shown.length} إشارة
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {shown.map((s) => (
          <SignCard key={s.id} sign={s} />
        ))}
      </ul>
    </div>
  );
}
