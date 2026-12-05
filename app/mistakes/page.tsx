import type { Metadata } from "next";
import { connection } from "next/server";
import { GuestMistakesLoader } from "@/components/mistakes/GuestMistakesLoader";
import { PracticeLoader } from "@/components/practice/PracticeLoader";
import { REVIEW_BATCH } from "@/lib/review";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserNotes, getUserProgressAll } from "@/lib/data/progress";
import { listInferredKeyBankIds, listPublicQuestions } from "@/lib/data/public";
import { mistakeIds } from "@/lib/domain/progress";

export const metadata: Metadata = { title: "مراجعة الأخطاء" };

async function AccountMistakes({ userId }: { userId: string }) {
  const progress = await getUserProgressAll(userId);
  const ids = mistakeIds(progress).slice(0, REVIEW_BATCH);
  const [rows, notes, inferredBankIds] = await Promise.all([
    listPublicQuestions({ ids }),
    getUserNotes(userId, ids),
    listInferredKeyBankIds(),
  ]);
  const byId = new Map(rows.map((q) => [q.id, q]));
  const questions = ids.flatMap((id) => byId.get(id) ?? []);
  return (
    <PracticeLoader
      questions={questions}
      inferredBankIds={inferredBankIds}
      account={{ progress, notes }}
      mode="mistakes"
    />
  );
}

export default async function MistakesPage() {
  await connection();
  const user = await getCurrentUser();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">مراجعة الأخطاء</h1>
      <p className="text-muted">
        كل سؤال تخطئ فيه يدخل هذه القائمة، ويخرج منها بعد إجابتين صحيحتين متتاليتين. الأضعف أولاً.
      </p>
      {user ? <AccountMistakes userId={user.id} /> : <GuestMistakesLoader />}
    </div>
  );
}
