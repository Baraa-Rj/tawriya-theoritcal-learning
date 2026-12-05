/** Shown while a bank's answer key is inferred and this answer is not verified yet. */
export function InferredKeyNotice() {
  return (
    <p className="rounded-md border border-warn bg-warn-soft px-4 py-3 text-sm text-warn">
      تنبيه: الإجابة الصحيحة لهذا السؤال مستنتجة من ترتيب الخيارات في المصدر، ولم يتم التحقق منها بعد.
    </p>
  );
}
