import { beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/data/db";
import { createExamSession, listExamHistory, submitExamSession } from "@/lib/data/exams";
import { getUserProgressAll, recordUserAnswer } from "@/lib/data/progress";
import { listInferredKeyBankIds, listPublicQuestionTopics } from "@/lib/data/public";
import { makeRng } from "@/lib/domain/rng";
import { createFakeBank, resetDb } from "./helpers";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
const { loadReviewQuestions } = await import("@/lib/actions/review");

let pub: Awaited<ReturnType<typeof createFakeBank>>;
let hidden: Awaited<ReturnType<typeof createFakeBank>>;
let userId: string;

beforeAll(async () => {
  await resetDb();
  pub = await createFakeBank({ licenseStatus: "permitted", isActive: true, questions: 3 });
  hidden = await createFakeBank({ licenseStatus: "permitted", isActive: true, questions: 2 });
  userId = (await getDb().user.create({ data: { email: "dash@example.com" } })).id;
  for (const questionId of [...pub.questionIds, ...hidden.questionIds]) {
    await recordUserAnswer({ userId, questionId, chosenIndex: 0, isCorrect: false, mode: "practice" });
  }
  // The second bank stops being public after the learner answered its questions.
  await getDb().questionBank.update({ where: { id: hidden.bankId }, data: { licenseStatus: "unverified" } });
});

describe("dashboard data", () => {
  it("only returns progress on questions that are still public", async () => {
    expect(Object.keys(await getUserProgressAll(userId)).sort()).toEqual([...pub.questionIds].sort());
  });

  it("maps public questions to topics and lists inferred-key banks", async () => {
    const map = await listPublicQuestionTopics();
    expect(map.map((q) => q.id).sort()).toEqual([...pub.questionIds].sort());
    expect(map.every((q) => q.topicId === pub.topicId)).toBe(true);
    expect(await listInferredKeyBankIds()).toEqual([]);
    await getDb().questionBank.update({
      where: { id: pub.bankId },
      data: { answerKeyMethod: "inferred_first_option" },
    });
    expect(await listInferredKeyBankIds()).toEqual([pub.bankId]);
    await getDb().questionBank.update({ where: { id: pub.bankId }, data: { answerKeyMethod: "explicit" } });
  });

  it("lists the owner's submitted exams, newest first", async () => {
    const owner = { userId };
    const t = (m: number) => new Date(Date.UTC(2026, 0, 1, 0, m));
    const a = await createExamSession(owner, pub.bankId, makeRng(1), t(0));
    const b = await createExamSession(owner, pub.bankId, makeRng(2), t(10));
    await createExamSession(owner, pub.bankId, makeRng(3), t(20)); // never submitted
    await createExamSession({ guestTokenHash: "c".repeat(64) }, pub.bankId, makeRng(4), t(0));
    await submitExamSession(a?.id ?? "", owner, t(5));
    await submitExamSession(b?.id ?? "", owner, t(15));
    const history = await listExamHistory(owner, 10);
    expect(history.map((h) => h.id)).toEqual([b?.id, a?.id]);
    expect(history[0]).toMatchObject({ score: 0, total: 3, passed: false });
    expect(await listExamHistory(owner, 1)).toHaveLength(1);
  });
});

describe("loadReviewQuestions", () => {
  it("keeps the requested order and drops non-public or unknown questions", async () => {
    const [q1, q2] = pub.questionIds;
    const res = await loadReviewQuestions([q2, hidden.questionIds[0], "unknown", q1]);
    expect(res.questions.map((q) => q.id)).toEqual([q2, q1]);
    expect(JSON.stringify(res)).not.toContain("correctIndex");
  });

  it("returns nothing for invalid input", async () => {
    expect(await loadReviewQuestions("x")).toEqual({ questions: [], inferredBankIds: [] });
    expect(await loadReviewQuestions(Array.from({ length: 101 }, (_, i) => `q${i}`))).toEqual({
      questions: [],
      inferredBankIds: [],
    });
  });
});
