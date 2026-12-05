import { beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/lib/data/db";
import { checkPracticeAnswer } from "@/lib/actions/practice";
import { createFakeBank, resetDb } from "./helpers";

let pub: Awaited<ReturnType<typeof createFakeBank>>;
let hidden: Awaited<ReturnType<typeof createFakeBank>>;

beforeAll(async () => {
  await resetDb();
  pub = await createFakeBank({ licenseStatus: "permitted", isActive: true });
  hidden = await createFakeBank({ licenseStatus: "unverified", isActive: true });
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
});
