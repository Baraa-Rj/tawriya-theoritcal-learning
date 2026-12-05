"use client";

import { saveNote } from "@/lib/actions/account";
import { type ProgressMap, type ProgressRecord, recordAnswer } from "@/lib/domain/progress";
import { loadGuestData, saveGuestData } from "@/lib/guest/store";

/** Where a practice session reads and writes progress: this device, or the account. */
export interface ProgressStore {
  readonly kind: "guest" | "account";
  progress(): ProgressMap;
  notes(): Record<string, string>;
  /** Called after the server checked an answer. Returns false if it could not be stored. */
  recordAnswer(questionId: string, isCorrect: boolean): boolean;
  saveNote(questionId: string, text: string): Promise<boolean>;
}

export interface AccountSnapshot {
  progress: ProgressMap;
  notes: Record<string, string>;
}

export function guestStore(): ProgressStore {
  return {
    kind: "guest",
    progress: () => loadGuestData().progress,
    notes: () => loadGuestData().notes,
    recordAnswer(questionId, isCorrect) {
      const data = loadGuestData();
      data.progress[questionId] = recordAnswer(data.progress[questionId], isCorrect, Date.now());
      return saveGuestData(data);
    },
    async saveNote(questionId, text) {
      const data = loadGuestData();
      if (text.trim()) data.notes[questionId] = text;
      else delete data.notes[questionId];
      return saveGuestData(data);
    },
  };
}

/** The server records signed-in answers itself; this keeps the local copy in step for new rounds. */
export function accountStore(initial: AccountSnapshot): ProgressStore {
  const progress: Record<string, ProgressRecord> = { ...initial.progress };
  return {
    kind: "account",
    progress: () => progress,
    notes: () => initial.notes,
    recordAnswer(questionId, isCorrect) {
      progress[questionId] = recordAnswer(progress[questionId], isCorrect, Date.now());
      return true;
    },
    async saveNote(questionId, text) {
      try {
        return (await saveNote({ questionId, text })).ok;
      } catch {
        return false;
      }
    },
  };
}
