import { beforeAll, describe, expect, it } from "vitest";
import type { LicenseStatus } from "@/generated/prisma/enums";
import { getDb } from "@/lib/data/db";
import {
  countPublicQuestions,
  getPublicAnswerKeys,
  getPublicBank,
  getPublicQuestion,
  getPublicTopic,
  isPublicBankId,
  listPublicBanks,
  listPublicCategories,
  listPublicQuestions,
  listPublicSigns,
  listPublicTopics,
} from "@/lib/data/public";
import { createFakeBank, resetDb } from "./helpers";

type Fixture = Awaited<ReturnType<typeof createFakeBank>> & { status: LicenseStatus; isActive: boolean };

const STATUSES: LicenseStatus[] = ["unverified", "permitted", "official_public"];
const isPublic = (f: Fixture) => f.isActive && f.status !== "unverified";

let banks: Fixture[] = [];
const pub = () => banks.filter(isPublic);
const hidden = () => banks.filter((b) => !isPublic(b));

beforeAll(async () => {
  await resetDb();
  banks = [];
  for (const status of STATUSES) {
    for (const isActive of [true, false]) {
      const fixture = await createFakeBank({ licenseStatus: status, isActive, questions: 3 });
      banks.push({ ...fixture, status, isActive });
    }
  }
});

describe("licence gate: public data layer", () => {
  it("fixtures cover every status × active combination (2 public, 4 hidden)", () => {
    expect(banks).toHaveLength(6);
    expect(pub()).toHaveLength(2);
    expect(hidden()).toHaveLength(4);
  });

  it("an unverified bank yields zero public questions, even when active", async () => {
    for (const bank of banks.filter((b) => b.status === "unverified")) {
      expect(await listPublicQuestions({ bankId: bank.bankId })).toEqual([]);
      expect(await listPublicTopics(bank.bankId)).toEqual([]);
      expect(await listPublicSigns(bank.bankId)).toEqual([]);
      expect(await getPublicBank(bank.bankId)).toBeNull();
    }
  });

  it("listPublicQuestions returns exactly the questions of permitted/official_public active banks", async () => {
    const ids = (await listPublicQuestions({})).map((q) => q.id).sort();
    expect(ids).toEqual(
      pub()
        .flatMap((b) => b.questionIds)
        .sort(),
    );
  });

  it("countPublicQuestions counts only public questions", async () => {
    expect(await countPublicQuestions()).toBe(pub().length * 3);
  });

  it("listPublicQuestions ignores hidden banks even when asked for their ids or topics", async () => {
    for (const bank of hidden()) {
      expect(await listPublicQuestions({ ids: bank.questionIds })).toEqual([]);
      expect(await listPublicQuestions({ topicId: bank.topicId })).toEqual([]);
    }
  });

  it("getPublicQuestion returns null for every hidden question", async () => {
    for (const id of hidden().flatMap((b) => b.questionIds)) {
      expect(await getPublicQuestion(id)).toBeNull();
    }
    for (const id of pub().flatMap((b) => b.questionIds)) {
      expect(await getPublicQuestion(id)).not.toBeNull();
    }
  });

  it("getPublicAnswerKeys never reveals answers from hidden banks", async () => {
    const hiddenIds = hidden().flatMap((b) => b.questionIds);
    expect(await getPublicAnswerKeys(hiddenIds)).toEqual([]);
    const publicIds = pub().flatMap((b) => b.questionIds);
    const keys = await getPublicAnswerKeys([...publicIds, ...hiddenIds]);
    expect(keys.map((k) => k.questionId).sort()).toEqual([...publicIds].sort());
  });

  it("listPublicBanks, listPublicTopics and listPublicSigns only expose public banks", async () => {
    expect((await listPublicBanks()).map((b) => b.id).sort()).toEqual(
      pub()
        .map((b) => b.bankId)
        .sort(),
    );
    for (const bank of hidden()) expect(await listPublicTopics(bank.bankId)).toEqual([]);
    expect((await listPublicSigns()).map((s) => s.id).sort()).toEqual(
      pub()
        .map((b) => b.signId)
        .sort(),
    );
  });

  it("listPublicCategories hides categories that only have hidden banks", async () => {
    const db = getDb();
    const lonely = await db.licenseCategory.create({ data: { slug: "truck", nameAr: "شحن" } });
    const hiddenBank = hidden()[0];
    expect(hiddenBank).toBeDefined();
    await db.questionBank.update({ where: { id: hiddenBank?.bankId }, data: { categoryId: lonely.id } });
    expect((await listPublicCategories()).map((c) => c.slug)).toEqual(["private"]);
  });

  it("isPublicBankId and getPublicTopic follow the gate", async () => {
    for (const bank of pub()) {
      expect(await isPublicBankId(bank.bankId)).toBe(true);
      expect(await getPublicTopic(bank.bankId, bank.topicId)).not.toBeNull();
    }
    for (const bank of hidden()) {
      expect(await isPublicBankId(bank.bankId)).toBe(false);
      expect(await getPublicTopic(bank.bankId, bank.topicId)).toBeNull();
    }
    expect(await isPublicBankId("does-not-exist")).toBe(false);
  });

  it("public questions never carry the correct answer or explanation", async () => {
    const [question] = await listPublicQuestions({});
    expect(question).toBeDefined();
    expect(question).not.toHaveProperty("correctIndex");
    expect(question).not.toHaveProperty("officialExplanation");
  });

  it("reacts immediately when an admin changes the licence status", async () => {
    const bank = banks.find((b) => b.status === "unverified" && b.isActive);
    expect(bank).toBeDefined();
    if (!bank) return;
    const db = getDb();
    await db.questionBank.update({ where: { id: bank.bankId }, data: { licenseStatus: "permitted" } });
    expect(await listPublicQuestions({ bankId: bank.bankId })).toHaveLength(3);
    await db.questionBank.update({ where: { id: bank.bankId }, data: { licenseStatus: "unverified" } });
    expect(await listPublicQuestions({ bankId: bank.bankId })).toEqual([]);
  });
});
