/** Consecutive correct answers needed to leave the mistakes list. */
export const GRADUATE_AFTER = 2;

export interface ProgressRecord {
  seen: number;
  right: number;
  streak: number;
  inMistakes: boolean;
  /** Epoch milliseconds of the last answer. */
  lastSeenAt: number;
}

export type ProgressMap = Readonly<Record<string, ProgressRecord>>;

const EMPTY: ProgressRecord = { seen: 0, right: 0, streak: 0, inMistakes: false, lastSeenAt: 0 };

/**
 * Update one question's progress after an answer. A wrong answer puts the
 * question in the mistakes list; GRADUATE_AFTER correct answers in a row take it out.
 */
export function recordAnswer(
  record: ProgressRecord | undefined,
  isCorrect: boolean,
  now: number,
): ProgressRecord {
  const r: ProgressRecord = { ...EMPTY, ...record };
  r.seen += 1;
  r.lastSeenAt = now;
  if (isCorrect) {
    r.right += 1;
    r.streak += 1;
    if (r.inMistakes && r.streak >= GRADUATE_AFTER) r.inMistakes = false;
  } else {
    r.streak = 0;
    r.inMistakes = true;
  }
  return r;
}

/** Ids in the mistakes list, weakest first (lowest streak, then least recently seen). */
export function mistakeIds(progress: ProgressMap): string[] {
  return Object.entries(progress)
    .filter(([, r]) => r.inMistakes)
    .sort(([, a], [, b]) => a.streak - b.streak || a.lastSeenAt - b.lastSeenAt)
    .map(([id]) => id);
}

/** right / seen, or null when never answered. */
export function accuracy(record: Pick<ProgressRecord, "seen" | "right"> | undefined): number | null {
  return record && record.seen > 0 ? record.right / record.seen : null;
}
