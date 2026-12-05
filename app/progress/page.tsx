import type { Metadata } from "next";
import { connection } from "next/server";
import { DashboardLoader } from "@/components/progress/DashboardLoader";
import { getCurrentUser } from "@/lib/auth/session";
import { listExamHistory } from "@/lib/data/exams";
import { getUserProgressAll } from "@/lib/data/progress";
import { listPublicBanks, listPublicQuestionTopics, listPublicTopics } from "@/lib/data/public";
import { currentExamOwner } from "@/lib/exam/owner";
import type { DashboardBank } from "@/lib/progress-types";

export const metadata: Metadata = { title: "تقدّمي" };

async function dashboardBanks(): Promise<DashboardBank[]> {
  const [banks, questionTopics] = await Promise.all([listPublicBanks(), listPublicQuestionTopics()]);
  return Promise.all(
    banks.map(async (b) => {
      const topics = await listPublicTopics(b.id);
      return {
        id: b.id,
        title: b.title,
        topics: topics.map((t) => ({
          id: t.id,
          nameAr: t.nameAr,
          questionIds: questionTopics.filter((q) => q.topicId === t.id).map((q) => q.id),
        })),
      };
    }),
  );
}

export default async function ProgressPage() {
  await connection();
  const [user, owner, banks] = await Promise.all([getCurrentUser(), currentExamOwner(), dashboardBanks()]);
  const [history, account] = await Promise.all([
    owner ? listExamHistory(owner, 10) : Promise.resolve([]),
    user ? getUserProgressAll(user.id) : Promise.resolve(null),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">تقدّمي</h1>
      {banks.length === 0 ? (
        <p className="rounded-md border border-line bg-surface p-4">لا توجد بنوك أسئلة متاحة حالياً.</p>
      ) : (
        <DashboardLoader banks={banks} history={history} account={account} />
      )}
    </div>
  );
}
