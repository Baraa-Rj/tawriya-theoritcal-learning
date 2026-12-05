import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { CurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/data/db";
import { createFakeBank, resetDb } from "./helpers";

// The action reads the session and request headers; control both here.
const session = vi.hoisted(() => ({ user: null as CurrentUser | null }));
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: async () => session.user }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }) }));

const { checkPracticeAnswer } = await import("@/lib/actions/practice");

let pub: Awaited<ReturnType<typeof createFakeBank>>;
let hidden: Awaited<ReturnType<typeof createFakeBank>>;

beforeAll(async () => {
  await resetDb();
  pub = await createFakeBank({ licenseStatus: "permitted", isActive: true });
  hidden = await createFakeBank({ licenseStatus: "unverified", isActive: true });
});

beforeEach(() => {
  session.user = null;
});

describe("checkPracticeAnswer", () => {
  it("tells right from wrong and reveals the key after answering", async () => {
    const id = pub.questionIds[0] ?? "";
    const { correctIndex } = await getDb().question.findUniqueOrThrow({ where: { id } });
    const right = await checkPracticeAnswer({ questionId: id, chosenIndex: correctIndex });
    expect(right).toMatchObject({ ok: true, isCorrect: true, correctIndex });
    const wrong = await checkPracticeAnswer({ questionId: id, chosenIndex: (correctIndex + 1) % 4 });
    expect(wrong).toMatchObject({ ok: true, isCorrect: false, correctIndex });
  });

  it("does not record anything for guests", async () => {
    expect(await getDb().attempt.count()).toBe(0);
  });

  it("records attempts and progress for signed-in learners", async () => {
    const user = await getDb().user.create({ data: { email: "a@example.com" } });
    session.user = { id: user.id, email: user.email, name: null, role: "learner" };
    const id = pub.questionIds[1] ?? "";
    const { correctIndex } = await getDb().question.findUniqueOrThrow({ where: { id } });
    await checkPracticeAnswer({ questionId: id, chosenIndex: (correctIndex + 1) % 4 });
    expect(await getDb().attempt.count({ where: { userId: user.id, mode: "practice" } })).toBe(1);
    const progress = await getDb().questionProgress.findUniqueOrThrow({
      where: { userId_questionId: { userId: user.id, questionId: id } },
    });
    expect(progress).toMatchObject({ seen: 1, right: 0, inMistakes: true });
  });

  it("records answers from the mistakes review with their mode", async () => {
    const user = await getDb().user.create({ data: { email: "m@example.com" } });
    session.user = { id: user.id, email: user.email, name: null, role: "learner" };
    await checkPracticeAnswer({ questionId: pub.questionIds[0], chosenIndex: 0, mode: "mistakes" });
    expect(await getDb().attempt.count({ where: { userId: user.id, mode: "mistakes" } })).toBe(1);
    expect(
      await checkPracticeAnswer({ questionId: pub.questionIds[0], chosenIndex: 0, mode: "exam" }),
    ).toEqual({
      ok: false,
      error: "invalid_input",
    });
  });

  it("refuses questions from banks that are not public", async () => {
    const res = await checkPracticeAnswer({ questionId: hidden.questionIds[0], chosenIndex: 0 });
    expect(res).toEqual({ ok: false, error: "not_found" });
  });

  it.each([
    [{}],
    [{ questionId: "x", chosenIndex: 4 }],
    [{ questionId: "x", chosenIndex: 1.5 }],
    [{ questionId: "", chosenIndex: 0 }],
    ["not an object"],
  ])("rejects invalid input %j", async (input) => {
    expect(await checkPracticeAnswer(input)).toEqual({ ok: false, error: "invalid_input" });
  });

  it("rate limits a single client", async () => {
    await getDb().rateLimit.deleteMany();
    const id = pub.questionIds[2] ?? "";
    const results = [];
    for (let i = 0; i < 121; i++) results.push(await checkPracticeAnswer({ questionId: id, chosenIndex: 0 }));
    expect(results.slice(0, 120).every((r) => r.ok)).toBe(true);
    expect(results[120]).toEqual({ ok: false, error: "rate_limited" });
  });
});
