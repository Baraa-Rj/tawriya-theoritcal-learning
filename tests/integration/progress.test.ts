import { beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/lib/data/db";
import {
  getUserNotes,
  getUserProgress,
  mergeGuestIntoAccount,
  recordUserAnswer,
  saveUserNote,
} from "@/lib/data/progress";
import { setUserRole } from "@/lib/data/users";
import { createFakeBank, resetDb } from "./helpers";

let pub: Awaited<ReturnType<typeof createFakeBank>>;
let hidden: Awaited<ReturnType<typeof createFakeBank>>;
let userId: string;
const q = (i: number) => pub.questionIds[i] ?? "";

beforeAll(async () => {
  await resetDb();
  pub = await createFakeBank({ licenseStatus: "permitted", isActive: true, questions: 4 });
  hidden = await createFakeBank({ licenseStatus: "unverified", isActive: true });
  userId = (await getDb().user.create({ data: { email: "learner@example.com" } })).id;
});

describe("recordUserAnswer", () => {
  it("stores attempts and moves a question in and out of the mistakes list", async () => {
    const base = { userId, questionId: q(0), chosenIndex: 1, mode: "practice" as const };
    expect(await recordUserAnswer({ ...base, isCorrect: false })).toMatchObject({
      inMistakes: true,
      seen: 1,
    });
    expect(await recordUserAnswer({ ...base, isCorrect: true })).toMatchObject({
      inMistakes: true,
      streak: 1,
    });
    expect(await recordUserAnswer({ ...base, isCorrect: true })).toMatchObject({
      inMistakes: false,
      seen: 3,
    });
    expect(await getDb().attempt.count({ where: { userId, questionId: q(0) } })).toBe(3);
    expect((await getUserProgress(userId, [q(0)]))[q(0)]).toMatchObject({ seen: 3, right: 2 });
  });

  it("refuses questions from hidden banks", async () => {
    const res = await recordUserAnswer({
      userId,
      questionId: hidden.questionIds[0] ?? "",
      chosenIndex: 0,
      isCorrect: true,
      mode: "practice",
    });
    expect(res).toBeNull();
    expect(await getDb().attempt.count({ where: { questionId: hidden.questionIds[0] } })).toBe(0);
  });
});

describe("saveUserNote", () => {
  it("creates, updates and deletes the learner's note", async () => {
    expect(await saveUserNote(userId, q(1), "أولى")).toBe(true);
    expect(await saveUserNote(userId, q(1), "ثانية")).toBe(true);
    expect(await getUserNotes(userId, [q(1)])).toEqual({ [q(1)]: "ثانية" });
    expect(await saveUserNote(userId, q(1), "  ")).toBe(true);
    expect(await getUserNotes(userId, [q(1)])).toEqual({});
  });

  it("refuses notes on hidden questions", async () => {
    expect(await saveUserNote(userId, hidden.questionIds[0] ?? "", "x")).toBe(false);
  });
});

describe("mergeGuestIntoAccount", () => {
  it("merges counts and notes, and skips hidden or unknown questions", async () => {
    await saveUserNote(userId, q(2), "ملاحظة الحساب");
    const rec = { seen: 2, right: 1, streak: 0, inMistakes: true, lastSeenAt: Date.now() + 1000 };
    const counts = await mergeGuestIntoAccount(
      userId,
      {
        progress: { [q(0)]: rec, [q(3)]: rec, [hidden.questionIds[0] ?? ""]: rec, unknown: rec },
        notes: { [q(2)]: "ملاحظة الضيف", [hidden.questionIds[0] ?? ""]: "مخفي" },
      },
      2000,
    );
    expect(counts).toEqual({ progress: 2, notes: 1 });
    const progress = await getUserProgress(userId, [q(0), q(3)]);
    expect(progress[q(0)]).toMatchObject({ seen: 5, right: 3, inMistakes: true });
    expect(progress[q(3)]).toMatchObject({ seen: 2, right: 1 });
    expect((await getUserNotes(userId, [q(2)]))[q(2)]).toBe("ملاحظة الحساب\n\nملاحظة الضيف");
    expect(await getDb().questionProgress.count({ where: { questionId: hidden.questionIds[0] } })).toBe(0);
  });
});

describe("setUserRole", () => {
  it("promotes by email (case-insensitive) and reports unknown users", async () => {
    expect(await setUserRole("Learner@Example.com", "admin")).toBe(true);
    expect((await getDb().user.findUniqueOrThrow({ where: { id: userId } })).role).toBe("admin");
    expect(await setUserRole("nobody@example.com", "admin")).toBe(false);
  });
});
