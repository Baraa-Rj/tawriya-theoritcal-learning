"use client";

import { useState } from "react";
import type { ExamReviewItem } from "@/lib/exam/types";
import { ReviewItem } from "./ReviewItem";

export function ReviewList({ items, inferredKey }: { items: ExamReviewItem[]; inferredKey: boolean }) {
  const [onlyWrong, setOnlyWrong] = useState(true);
  const indexed = items.map((item, index) => ({ item, index }));
  const shown = onlyWrong
    ? indexed.filter(({ item }) => item.chosenPosition !== item.correctPosition)
    : indexed;
  return (
    <section aria-labelledby="review-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="review-title" className="text-xl font-bold">
          مراجعة الإجابات
        </h2>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={onlyWrong}
            onChange={(e) => setOnlyWrong(e.target.checked)}
            className="size-5"
          />
          الأخطاء فقط
        </label>
      </div>
      {shown.length === 0 ? <p className="text-muted">لا توجد أخطاء. أحسنت!</p> : null}
      <ol className="space-y-3">
        {shown.map(({ item, index }) => (
          <ReviewItem key={item.questionId} item={item} index={index} inferredKey={inferredKey} />
        ))}
      </ol>
    </section>
  );
}
