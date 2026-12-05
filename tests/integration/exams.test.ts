import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/lib/data/db";
import {
  ANSWER_GRACE_MS,
  claimGuestExams,
  createExamSession,
  getExamResult,
  getExamStatus,
  getExamView,
  saveExamAnswer,
  submitExamSession,
} from "@/lib/data/exams";
import { makeRng } from "@/lib/domain/rng";
import type { ExamOwner } from "@/lib/exam/types";
import { createFakeBank, resetDb } from "./helpers";

const guest: ExamOwner = { guestTokenHash: "a".repeat(64) };
const otherGuest: ExamOwner = { guestTokenHash: "b".repeat(64) };
const t0 = new Date("2026-06-01T10:00:00Z");
const at = (ms: number) => new Date(t0.getTime() + ms);

let bank: Awaited<ReturnType<typeof createFakeBank>>;

beforeEach(async () => {
  await resetDb();
  bank = await createFakeBank({ licenseStatus: "permitted", isActive: true, questions: 4 });
});

async function start(owner: ExamOwner = guest) {
  const s = await createExamSession(owner, bank.bankId, makeRng(1), t0);
  if (!s) throw new Error("exam not created");
  return s.id;
}

/** Display position of the correct answer for each question in the exam. */
async function correctPositions(id: string) {
  const s = await getDb().examSession.findUniqueOrThrow({ where: { id } });
  const items = s.items as { questionId: string; order: number[] }[];
  const keys = await getDb().question.findMany({ where: { id: { in: items.map((i) => i.questionId) } } });
  return items.map((i) => ({
    questionId: i.questionId,
    position: i.order.indexOf(keys.find((k) => k.id === i.questionId)?.correctIndex ?? -1),
  }));
}

describe("createExamSession", () => {
  it("refuses banks that are not public", async () => {
    const hidden = await createFakeBank({ licenseStatus: "unverified", isActive: true });
    expect(await createExamSession(guest, hidden.bankId, makeRng(1), t0)).toBeNull();
  });

  it("uses default rules, capped by the questions available", async () => {
    const s = await getDb().examSession.findUniqueOrThrow({ where: { id: await start() } });
    expect(s).toMatchObject({ questionCount: 4, passMark: 4 });
    expect(s.deadline.getTime() - s.startedAt.getTime()).toBe(40 * 60_000);
  });

  it("uses the bank's own rules", async () => {
    await getDb().examRules.create({
      data: { bankId: bank.bankId, questionCount: 2, passMark: 1, minutes: 10 },
    });
    const s = await getDb().examSession.findUniqueOrThrow({ where: { id: await start() } });
    expect(s).toMatchObject({ questionCount: 2, passMark: 1 });
    expect(s.deadline.getTime() - t0.getTime()).toBe(10 * 60_000);
  });
});

describe("getExamView", () => {
  it("never contains the answer key and belongs only to its owner", async () => {
    const id = await start();
    const view = await getExamView(id, guest, t0);
    expect(view?.questions).toHaveLength(4);
    expect(JSON.stringify(view)).not.toMatch(/correctIndex|correctPosition|officialExplanation/);
    expect(await getExamView(id, otherGuest)).toBeNull();
  });

  it("is hidden once the bank stops being public", async () => {
    const id = await start();
    await getDb().questionBank.update({ where: { id: bank.bankId }, data: { licenseStatus: "unverified" } });
    expect(await getExamView(id, guest)).toBeNull();
  });
});

describe("saveExamAnswer", () => {
  it("stores answers by display position and survives concurrent saves", async () => {
    const id = await start();
    const positions = await correctPositions(id);
    const results = await Promise.all(
      positions.map((p) => saveExamAnswer(id, guest, p.questionId, p.position, at(1000))),
    );
    expect(results).toEqual(["ok", "ok", "ok", "ok"]);
    const view = await getExamView(id, guest);
    expect(Object.keys(view?.answers ?? {})).toHaveLength(4);
  });

  it("rejects foreign questions, bad positions, other owners and late answers", async () => {
    const id = await start();
    const [first] = await correctPositions(id);
    const qid = first?.questionId ?? "";
    expect(await saveExamAnswer(id, guest, "not-in-exam", 0, at(1000))).toBe("invalid");
    expect(await saveExamAnswer(id, guest, qid, 7, at(1000))).toBe("invalid");
    expect(await saveExamAnswer(id, otherGuest, qid, 0, at(1000))).toBe("not_found");
    expect(await saveExamAnswer(id, guest, qid, 0, at(40 * 60_000 + ANSWER_GRACE_MS - 1))).toBe("ok");
    expect(await saveExamAnswer(id, guest, qid, 0, at(40 * 60_000 + ANSWER_GRACE_MS + 1))).toBe("closed");
  });
});

describe("submitExamSession and results", () => {
  it("scores on the server, once, and closes the exam", async () => {
    const id = await start();
    const positions = await correctPositions(id);
    for (const p of positions.slice(0, 3))
      await saveExamAnswer(id, guest, p.questionId, p.position, at(1000));
    expect(await getExamResult(id, guest)).toBeNull();
    expect(await submitExamSession(id, guest, at(2000))).toBe("submitted");
    expect(await submitExamSession(id, guest, at(3000))).toBe("already_submitted");
    expect(await saveExamAnswer(id, guest, positions[3]?.questionId ?? "", 0, at(4000))).toBe("closed");

    const result = await getExamResult(id, guest);
    expect(result).toMatchObject({ score: 3, total: 4, passMark: 4, passed: false });
    expect(result?.review?.map((r) => r.correctPosition)).toEqual(positions.map((p) => p.position));
    expect(result?.review?.[3]?.chosenPosition).toBeNull();
    expect(await getExamStatus(id, guest)).toBe("submitted");
  });

  it("reports expiry, and hides the review if the bank stops being public", async () => {
    const id = await start();
    expect(await getExamStatus(id, guest, at(41 * 60_000))).toBe("expired");
    await submitExamSession(id, guest, at(41 * 60_000));
    await getDb().questionBank.update({ where: { id: bank.bankId }, data: { isActive: false } });
    const result = await getExamResult(id, guest);
    expect(result).toMatchObject({ score: 0, review: null });
  });

  it("records exam answers for signed-in learners (unanswered count as mistakes)", async () => {
    const user = await getDb().user.create({ data: { email: "exam@example.com" } });
    const owner = { userId: user.id };
    const id = await start(owner);
    const [first, second] = await correctPositions(id);
    await saveExamAnswer(id, owner, first?.questionId ?? "", first?.position ?? 0, at(1000));
    await submitExamSession(id, owner, at(2000));
    expect(await getDb().attempt.count({ where: { userId: user.id, mode: "exam" } })).toBe(1);
    const missed = await getDb().questionProgress.findUniqueOrThrow({
      where: { userId_questionId: { userId: user.id, questionId: second?.questionId ?? "" } },
    });
    expect(missed).toMatchObject({ seen: 1, right: 0, inMistakes: true });
  });
});

describe("claimGuestExams", () => {
  it("moves a guest's exams to the account", async () => {
    const id = await start();
    const user = await getDb().user.create({ data: { email: "claim@example.com" } });
    expect(await claimGuestExams(guest.guestTokenHash, user.id)).toBe(1);
    expect(await getExamView(id, guest)).toBeNull();
    expect(await getExamView(id, { userId: user.id })).not.toBeNull();
  });
});
