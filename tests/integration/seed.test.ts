import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/lib/data/db";
import { listPublicQuestions, listPublicSigns, listPublicTopics } from "@/lib/data/public";
import { LocalStorage } from "@/lib/storage/local";
import {
  FAKE_QUESTION_COUNT,
  FAKE_SIGN_CODES,
  FAKE_TOPIC_COUNT,
  fakeSignKey,
  seedFakeData,
} from "@/prisma/seed-data";
import { resetDb } from "./helpers";

let dir: string;
let storage: LocalStorage;

beforeAll(async () => {
  await resetDb();
  dir = await mkdtemp(path.join(tmpdir(), "tawriya-seed-"));
  storage = new LocalStorage(dir);
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("fake seed", () => {
  it("creates one permitted bank with 40 obviously fake questions, 4 topics and 5 signs", async () => {
    const { bankId } = await seedFakeData(getDb(), storage);
    const questions = await listPublicQuestions({ bankId });
    expect(questions).toHaveLength(FAKE_QUESTION_COUNT);
    expect(questions.every((q) => q.text.startsWith("سؤال تجريبي"))).toBe(true);
    expect(await listPublicTopics(bankId)).toHaveLength(FAKE_TOPIC_COUNT);
    expect((await listPublicSigns(bankId)).map((s) => s.code)).toEqual([...FAKE_SIGN_CODES]);
  });

  it("writes the fake sign images to storage under the bank's prefix", async () => {
    const bank = await getDb().questionBank.findFirstOrThrow();
    for (const code of FAKE_SIGN_CODES) {
      const obj = await storage.get(fakeSignKey(bank.id, code));
      expect(obj?.contentType).toBe("image/png");
    }
  });

  it("can be re-run without duplicating the bank", async () => {
    await seedFakeData(getDb(), storage);
    expect(await getDb().questionBank.count()).toBe(1);
    expect(await getDb().question.count()).toBe(FAKE_QUESTION_COUNT);
  });

  it("fills the normalised search text of every question", async () => {
    expect(await getDb().question.count({ where: { searchText: "" } })).toBe(0);
  });

  it("stores option images as 4 entries for the option-image question", async () => {
    const questions = await listPublicQuestions({});
    const withOptionImages = questions.filter((q) => q.optionImages !== null);
    expect(withOptionImages).toHaveLength(1);
    expect(withOptionImages[0]?.optionImages).toHaveLength(4);
  });
});
