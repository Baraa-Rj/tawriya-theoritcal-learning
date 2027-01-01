import type { Metadata } from "next";
import { NewBankForm } from "@/components/admin/NewBankForm";

export const metadata: Metadata = { title: "بنك جديد" };

export default function AdminNewBankPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">بنك جديد فارغ</h1>
      <p>لإضافة أسئلة تكتبها بنفسك. لاستيراد بنك من ملف استخدم «استيراد بنك».</p>
      <NewBankForm />
    </div>
  );
}
