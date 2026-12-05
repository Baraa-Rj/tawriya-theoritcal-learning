/** How many consecutive passed mock exams count as "ready". */
export const READY_AFTER_PASSES = 3;

export type Readiness =
  | { status: "not_enough"; exams: number; needed: number }
  | { status: "ready"; passedInRow: number }
  | { status: "not_yet"; passedInRow: number; needed: number };

/**
 * "Ready for the exam?" from mock-exam results, newest first:
 * ready when the last READY_AFTER_PASSES exams were all passed.
 */
export function examReadiness(
  history: readonly { passed: boolean }[],
  needed: number = READY_AFTER_PASSES,
): Readiness {
  if (history.length < needed) return { status: "not_enough", exams: history.length, needed };
  let passedInRow = 0;
  for (const exam of history) {
    if (!exam.passed) break;
    passedInRow += 1;
  }
  return passedInRow >= needed
    ? { status: "ready", passedInRow }
    : { status: "not_yet", passedInRow, needed };
}
