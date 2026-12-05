import type { ProgressMap } from "./progress";

/** Maps a range of question numbers to a topic (used when importing a bank). */
export interface TopicRange {
  slug: string;
  nameAr: string;
  from: number;
  to: number;
}

/** Slug of the range containing question number `n`, or null when none does. */
export function topicForNumber(ranges: readonly TopicRange[], n: number): string | null {
  return ranges.find((r) => n >= r.from && n <= r.to)?.slug ?? null;
}

export interface TopicStat {
  topicId: string;
  /** Questions in the topic. */
  total: number;
  /** Questions answered at least once. */
  answered: number;
  /** right / seen over all answers in the topic, or null when nothing was answered. */
  accuracy: number | null;
}

export function topicStats(
  topicIds: readonly string[],
  questions: readonly { id: string; topicId: string }[],
  progress: ProgressMap,
): TopicStat[] {
  return topicIds.map((topicId) => {
    const qs = questions.filter((q) => q.topicId === topicId);
    let seen = 0;
    let right = 0;
    let answered = 0;
    for (const q of qs) {
      const r = progress[q.id];
      if (!r) continue;
      answered += 1;
      seen += r.seen;
      right += r.right;
    }
    return { topicId, total: qs.length, answered, accuracy: seen ? right / seen : null };
  });
}
