"use client";

import Link from "next/link";
import { useState } from "react";
import { type ProgressMap, progressSummary } from "@/lib/domain/progress";
import { topicStats } from "@/lib/domain/topics";
import { loadGuestData } from "@/lib/guest/store";
import type { DashboardBank, ExamHistoryEntry } from "@/lib/progress-types";
import { ExamHistory } from "./ExamHistory";
import { ReadinessCard } from "./ReadinessCard";
import { StatTiles } from "./StatTiles";
import { TopicProgress } from "./TopicProgress";

interface Props {
  banks: DashboardBank[];
  history: ExamHistoryEntry[];
  /** Signed-in learner's progress; null for guests (read from this device). */
  account: ProgressMap | null;
}

export function ProgressDashboard({ banks, history, account }: Props) {
  const [progress] = useState<ProgressMap>(() => account ?? loadGuestData().progress);

  return (
    <div className="space-y-6">
      {!account ? (
        <p className="rounded-md border border-line bg-surface p-3 text-sm">
          تقدّمك محفوظ على هذا الجهاز فقط.{" "}
          <Link href="/signin?callbackUrl=/progress" className="text-brand underline">
            سجّل الدخول
          </Link>{" "}
          لتحفظه في حسابك.
        </p>
      ) : null}
      <ReadinessCard history={history} />
      {banks.map((bank) => {
        const ids = bank.topics.flatMap((t) => t.questionIds);
        const questions = bank.topics.flatMap((t) => t.questionIds.map((id) => ({ id, topicId: t.id })));
        const stats = topicStats(
          bank.topics.map((t) => t.id),
          questions,
          progress,
        );
        return (
          <section key={bank.id} aria-labelledby={`pb-${bank.id}`} className="space-y-3">
            <h2 id={`pb-${bank.id}`} className="text-lg font-bold">
              {bank.title}
            </h2>
            <StatTiles summary={progressSummary(progress, ids)} total={ids.length} />
            <TopicProgress bankId={bank.id} topics={bank.topics} stats={stats} />
          </section>
        );
      })}
      <ExamHistory history={history} />
    </div>
  );
}
