import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ExamResultSummary } from "@/components/exam/ExamResultSummary";
import { GuestExamRecorder } from "@/components/exam/GuestExamRecorder";
import { ReviewList } from "@/components/exam/ReviewList";
import { getExamResult, getExamStatus, submitExamSession } from "@/lib/data/exams";
import { currentExamOwner } from "@/lib/exam/owner";

export const metadata: Metadata = { title: "نتيجة الامتحان" };

export default async function ExamResultsPage(props: PageProps<"/exam/[sessionId]/results">) {
  const { sessionId } = await props.params;
  const owner = await currentExamOwner();
  if (!owner) notFound();
  const status = await getExamStatus(sessionId, owner);
  if (!status) notFound();
  if (status === "running") redirect(`/exam/${sessionId}`);
  if (status === "expired") await submitExamSession(sessionId, owner);

  const result = await getExamResult(sessionId, owner);
  if (!result) notFound();
  return (
    <div className="space-y-6">
      <ExamResultSummary result={result} />
      {"guestTokenHash" in owner && result.review ? (
        <GuestExamRecorder
          examId={result.id}
          outcomes={result.review.map((r) => ({
            questionId: r.questionId,
            isCorrect: r.chosenPosition === r.correctPosition,
          }))}
        />
      ) : null}
      {result.review ? (
        <ReviewList items={result.review} inferredKey={result.inferredKey} />
      ) : (
        <p className="rounded-md border border-line bg-surface p-4">
          مراجعة الأسئلة غير متاحة لهذا البنك حالياً.
        </p>
      )}
    </div>
  );
}
