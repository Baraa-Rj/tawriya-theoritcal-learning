import { z } from "zod";
import type { ProgressRecord } from "@/lib/domain/progress";

/** Guest progress kept in the browser. Validated on every load. */
export const NOTE_MAX_LENGTH = 2000;

const progressRecordSchema = z.object({
  seen: z.number().int().min(0),
  right: z.number().int().min(0),
  streak: z.number().int().min(0),
  inMistakes: z.boolean(),
  lastSeenAt: z.number().min(0),
}) satisfies z.ZodType<ProgressRecord>;

export const guestDataSchema = z.object({
  version: z.literal(1),
  progress: z.record(z.string().max(64), progressRecordSchema),
  notes: z.record(z.string().max(64), z.string().max(NOTE_MAX_LENGTH)),
});

export type GuestData = z.infer<typeof guestDataSchema>;

export const emptyGuestData = (): GuestData => ({ version: 1, progress: {}, notes: {} });

/** Parses stored JSON; returns null when it is missing, unreadable or invalid. */
export function parseGuestData(raw: string | null): GuestData | null {
  if (!raw) return null;
  try {
    const result = guestDataSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
