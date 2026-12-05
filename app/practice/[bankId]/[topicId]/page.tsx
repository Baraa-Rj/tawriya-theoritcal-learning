import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PracticeLoader } from "@/components/practice/PracticeLoader";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserNotes, getUserProgress } from "@/lib/data/progress";
import { getPublicBank, getPublicTopic, listPublicQuestions } from "@/lib/data/public";

export async function generateMetadata(props: PageProps<"/practice/[bankId]/[topicId]">): Promise<Metadata> {
  const { bankId, topicId } = await props.params;
  const topic = await getPublicTopic(bankId, topicId);
  return { title: topic ? `تدرّب: ${topic.nameAr}` : "التدرّب" };
}

export default async function PracticeTopicPage(props: PageProps<"/practice/[bankId]/[topicId]">) {
  const { bankId, topicId } = await props.params;
  const [bank, topic] = await Promise.all([getPublicBank(bankId), getPublicTopic(bankId, topicId)]);
  if (!bank || !topic) notFound();
  const [questions, user] = await Promise.all([listPublicQuestions({ bankId, topicId }), getCurrentUser()]);
  const ids = questions.map((q) => q.id);
  const account = user
    ? { progress: await getUserProgress(user.id, ids), notes: await getUserNotes(user.id, ids) }
    : null;

  return (
    <div className="space-y-4">
      <nav aria-label="مسار التنقل" className="text-sm">
        <Link href="/practice" className="text-brand underline">
          المواضيع
        </Link>
        <span aria-hidden="true"> / </span>
        <span>{topic.nameAr}</span>
      </nav>
      <h1 className="text-2xl font-bold">{topic.nameAr}</h1>
      <PracticeLoader
        questions={questions}
        inferredBankIds={bank.answerKeyMethod === "inferred_first_option" ? [bank.id] : []}
        account={account}
      />
    </div>
  );
}
