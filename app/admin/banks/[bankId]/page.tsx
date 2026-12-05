import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BankSettingsForm } from "@/components/admin/BankSettingsForm";
import { QuestionList } from "@/components/admin/QuestionList";
import { missingBankImages } from "@/lib/data/admin";
import { getBankAdmin, listBankQuestionsAdmin } from "@/lib/data/admin-queries";
import { isPublicBank } from "@/lib/data/license";

export const metadata: Metadata = { title: "إعدادات البنك" };

export default async function AdminBankPage(props: PageProps<"/admin/banks/[bankId]">) {
  const { bankId } = await props.params;
  const sp = await props.searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const bank = await getBankAdmin(bankId);
  if (!bank) notFound();
  const unverifiedOnly = first(sp.unverified) === "1";
  const q = first(sp.q);
  const [rows, missing] = await Promise.all([
    listBankQuestionsAdmin(bankId, { unverifiedOnly, q }),
    first(sp.check) === "images" ? missingBankImages(bankId) : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{bank.title}</h1>
        <p className={isPublicBank(bank) ? "font-bold text-ok" : "font-bold text-bad"}>
          {isPublicBank(bank) ? "ظاهر للعموم" : "مخفي عن العموم"} · الصور:{" "}
          {bank.imageStorage === "blob" ? "Vercel Blob" : "تخزين محلي"}
        </p>
        <p className="text-sm">
          {missing === null ? (
            <a href="?check=images" className="text-brand underline">
              فحص الصور الناقصة
            </a>
          ) : missing.length ? (
            `صور ناقصة (${missing.length}): ${missing
              .slice(0, 10)
              .map((k) => k.split("/").pop())
              .join("، ")}`
          ) : (
            "كل الصور موجودة."
          )}
        </p>
      </div>
      <BankSettingsForm bank={bank} />
      <QuestionList bankId={bankId} rows={rows} unverifiedOnly={unverifiedOnly} q={q} />
    </div>
  );
}
