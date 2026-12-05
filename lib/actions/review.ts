"use server";

import { z } from "zod";
import { listInferredKeyBankIds, listPublicQuestions } from "@/lib/data/public";
import type { PublicQuestion } from "@/lib/data/types";
import { REVIEW_BATCH } from "@/lib/review";

const idsSchema = z.array(z.string().min(1).max(64)).max(REVIEW_BATCH);

export interface ReviewQuestions {
  /** In the order requested; questions that are not public are left out. */
  questions: PublicQuestion[];
  inferredBankIds: string[];
}

/** Loads public questions by id (guest mistakes live on the device; their questions come from here). */
export async function loadReviewQuestions(ids: unknown): Promise<ReviewQuestions> {
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success || parsed.data.length === 0) return { questions: [], inferredBankIds: [] };
  const [rows, inferredBankIds] = await Promise.all([
    listPublicQuestions({ ids: parsed.data }),
    listInferredKeyBankIds(),
  ]);
  const byId = new Map(rows.map((q) => [q.id, q]));
  const questions = parsed.data.flatMap((id) => {
    const q = byId.get(id);
    return q ? [q] : [];
  });
  return { questions, inferredBankIds };
}
