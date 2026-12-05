import { accuracy, type ProgressMap } from "./progress";
import { type Rng, shuffle } from "./rng";

export const PRACTICE_ROUND_SIZE = 20;

/**
 * Choose the questions for a practice round: unseen questions first (in random
 * order), then seen ones from weakest to strongest accuracy.
 */
export function pickPracticeRound<T extends { id: string }>(
  pool: readonly T[],
  progress: ProgressMap,
  rng: Rng,
  size: number = PRACTICE_ROUND_SIZE,
): T[] {
  const unseen = shuffle(
    pool.filter((q) => !progress[q.id]),
    rng,
  );
  // A stored record with no answers counts as 0% (weakest).
  const score = (id: string) => accuracy(progress[id]) ?? 0;
  const seen = pool.filter((q) => progress[q.id]).sort((a, b) => score(a.id) - score(b.id));
  return unseen.concat(seen).slice(0, size);
}
