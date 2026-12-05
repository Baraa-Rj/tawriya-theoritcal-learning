import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { QuestionEditor } from "@/components/admin/QuestionEditor";
import { blankQuestion } from "@/lib/admin/question-schema";
import { getBankAdmin } from "@/lib/data/admin-queries";
import { isPublicBank } from "@/lib/data/license";

export const metadata: Metadata = { title: "إضافة سؤال" };

export default async function AdminNewQuestionPage(props: PageProps<"/admin/banks/[bankId]/questions/new">) {
  const { bankId } = await props.params;
  const bank = await getBankAdmin(bankId);
  if (!bank) notFound();
  const firstTopic = bank.topics[0];
  return (
    <div className="space-y-4">
      <Link href={`/admin/banks/${bank.id}`} className="text-brand underline">
        ← {bank.title}
      </Link>
      <h1 className="text-2xl font-bold">إضافة سؤال</h1>
      <p className="rounded-md border border-warn bg-warn-soft p-3">
        اكتب أسئلة من مصدر تملك حق استخدامه فقط، واختر الإجابة الصحيحة بنفسك. يأخذ السؤال الرقم التالي في
        البنك.
        {isPublicBank(bank) ? " هذا البنك ظاهر للعموم: سيظهر السؤال للمتعلّمين فور إضافته." : ""}
      </p>
      {firstTopic ? (
        <QuestionEditor
          bankId={bank.id}
          topics={bank.topics.map((t) => ({ id: t.id, nameAr: t.nameAr }))}
          inferredKey={bank.answerKeyMethod === "inferred_first_option"}
          initial={blankQuestion(firstTopic.id)}
        />
      ) : (
        <p role="alert">لا توجد مواضيع في هذا البنك، لذلك لا يمكن إضافة أسئلة إليه.</p>
      )}
    </div>
  );
}
