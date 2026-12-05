import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ExamRunner } from "@/components/exam/ExamRunner";
import { getExamStatus, getExamView, submitExamSession } from "@/lib/data/exams";
import { currentExamOwner } from "@/lib/exam/owner";

export const metadata: Metadata = { title: "امتحان تجريبي" };

export default async function ExamPage(props: PageProps<"/exam/[sessionId]">) {
  const { sessionId } = await props.params;
  const owner = await currentExamOwner();
  if (!owner) notFound();
  const status = await getExamStatus(sessionId, owner);
  if (!status) notFound();
  if (status === "expired") await submitExamSession(sessionId, owner);
  if (status !== "running") redirect(`/exam/${sessionId}/results`);

  const view = await getExamView(sessionId, owner);
  if (!view) notFound();
  return (
    <div className="space-y-2">
      <h1 className="sr-only">امتحان تجريبي: {view.bankTitle}</h1>
      <ExamRunner view={view} />
    </div>
  );
}
