import { beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/lib/data/db";
import { searchPublic } from "@/lib/data/search";
import { parseSearchQuery, questionSearchText } from "@/lib/domain/arabic";
import { createFakeBank, resetDb } from "./helpers";

let pub: Awaited<ReturnType<typeof createFakeBank>>;
let hidden: Awaited<ReturnType<typeof createFakeBank>>;
const search = (q: string, limit?: number) => searchPublic(parseSearchQuery(q), limit);

beforeAll(async () => {
  await resetDb();
  pub = await createFakeBank({ licenseStatus: "permitted", isActive: true, questions: 3 });
  hidden = await createFakeBank({ licenseStatus: "unverified", isActive: true, questions: 3 });
  // A distinctive fake question in each bank.
  for (const [bank, n] of [
    [pub, 12],
    [hidden, 13],
  ] as const) {
    const text = "سؤالٌ تجريبيٌّ عن الأَوْلَوِيَّة في الطريق";
    const options = ["أ", "ب", "ج", "د"];
    await getDb().question.create({
      data: {
        bankId: bank.bankId,
        topicId: bank.topicId,
        number: n,
        text,
        options,
        correctIndex: 1,
        searchText: questionSearchText({ text, options }),
      },
    });
  }
});

describe("searchPublic", () => {
  it("finds words regardless of harakat and alef/ta marbuta forms, only in public banks", async () => {
    const res = await search("اولويه الطريق");
    expect(res.questions.map((h) => h.question.number)).toEqual([12]);
    expect(res.questions[0]?.answer.correctIndex).toBe(1);
  });

  it("requires every word to match", async () => {
    expect((await search("اولوية غيرموجودة")).questions).toEqual([]);
  });

  it("puts an exact question-number match first", async () => {
    const res = await search("2");
    expect(res.questions[0]?.question.number).toBe(2);
    expect(res.questions.every((h) => h.question.bankId === pub.bankId)).toBe(true);
  });

  it("finds signs by number and by meaning, never from hidden banks", async () => {
    const pubSign = await getDb().sign.findUniqueOrThrow({ where: { id: pub.signId } });
    const hiddenSign = await getDb().sign.findUniqueOrThrow({ where: { id: hidden.signId } });
    expect((await search(pubSign.code)).signs.map((s) => s.id)).toEqual([pub.signId]);
    expect((await search(hiddenSign.code)).signs).toEqual([]);
    expect((await search("إشارة تجريبية")).signs.map((s) => s.id)).toEqual([pub.signId]);
  });

  it("returns nothing for an empty query and respects the limit", async () => {
    expect(await search("  ")).toEqual({ questions: [], signs: [] });
    expect((await search("سؤال", 2)).questions).toHaveLength(2);
  });
});
