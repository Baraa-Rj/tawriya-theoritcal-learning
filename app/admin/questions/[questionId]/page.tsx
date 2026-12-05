import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { QuestionEditor } from "@/components/admin/QuestionEditor";
import { getQuestionAdmin } from "@/lib/data/admin-queries";

export const metadata: Metadata = { title: "تحرير سؤال" };

export default async function AdminQuestionPage(props: PageProps<"/admin/questions/[questionId]">) {
  const { questionId } = await props.params;
  const q = await getQuestionAdmin(questionId);
  if (!q) notFound();
  const optionImages = Array.isArray(q.optionImages) ? (q.optionImages as (string | null)[]) : null;
  return (
    <div className="space-y-4">
      <Link href={`/admin/banks/${q.bankId}`} className="text-brand underline">
        ← {q.bank.title}
      </Link>
      <h1 className="text-2xl font-bold">السؤال رقم {q.number}</h1>
      <QuestionEditor
        bankId={q.bankId}
        questionId={q.id}
        topics={q.bank.topics.map((t) => ({ id: t.id, nameAr: t.nameAr }))}
        inferredKey={q.bank.answerKeyMethod === "inferred_first_option"}
        initial={{
          text: q.text,
          options: q.options,
          correctIndex: q.correctIndex,
          answerVerified: q.answerVerified,
          officialExplanation: q.officialExplanation,
          topicId: q.topicId,
          images: q.images,
          optionImages,
        }}
      />
    </div>
  );
}
