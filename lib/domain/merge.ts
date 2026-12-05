import type { ProgressRecord } from "./progress";

/**
 * Merge a guest's progress on one question into the account's record.
 * Counts add up; streak and mistakes state come from whichever was answered last.
 */
export function mergeProgress(account: ProgressRecord | undefined, guest: ProgressRecord): ProgressRecord {
  if (!account) return { ...guest };
  const latest = guest.lastSeenAt > account.lastSeenAt ? guest : account;
  return {
    seen: account.seen + guest.seen,
    right: account.right + guest.right,
    streak: latest.streak,
    inMistakes: latest.inMistakes,
    lastSeenAt: latest.lastSeenAt,
  };
}

/** Keep both notes when they differ (account note first), within maxLength. */
export function mergeNote(account: string | undefined, guest: string, maxLength: number): string {
  const a = account?.trim() ?? "";
  const g = guest.trim();
  if (!a) return g.slice(0, maxLength);
  if (!g || a.includes(g)) return a.slice(0, maxLength);
  return `${a}\n\n${g}`.slice(0, maxLength);
}
