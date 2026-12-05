import type { Metadata } from "next";
import { ImportWizard } from "@/components/admin/ImportWizard";

export const metadata: Metadata = { title: "استيراد بنك" };

export default function ImportPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">استيراد بنك أسئلة</h1>
      <ol className="list-decimal space-y-1 ps-6 text-sm text-muted">
        <li>اختر ملف JSON الناتج عن سكربتات الاستخراج وأدخل بيانات البنك، ثم افحصه.</li>
        <li>إن كان سليماً، أنشئ البنك. يُنشأ دائماً غير موثّق وغير مفعّل.</li>
        <li>ارفع الصور التي يحتاجها البنك.</li>
      </ol>
      <ImportWizard />
    </div>
  );
}
