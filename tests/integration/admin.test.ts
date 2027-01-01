import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// In-memory stand-in for Vercel Blob, and a local storage root per test run.
const blob = vi.hoisted(() => new Map<string, { bytes: Uint8Array; contentType: string }>());
vi.hoisted(() => {
  process.env.BLOB_READ_WRITE_TOKEN = "test-token";
});
vi.mock("@/lib/storage/blob", () => ({
  BlobStorage: class {
    readonly kind = "blob";
    async put(key: string, bytes: Uint8Array, contentType: string) {
      blob.set(key, { bytes, contentType });
    }
    async get(key: string) {
      return blob.get(key) ?? null;
    }
    async delete(key: string) {
      blob.delete(key);
    }
  },
}));

const { getDb } = await import("@/lib/data/db");
const admin = await import("@/lib/data/admin");
const queries = await import("@/lib/data/admin-queries");
const { listPublicQuestions } = await import("@/lib/data/public");
const { validateImport } = await import("@/lib/import/validate");
const { fakeSignPng } = await import("@/prisma/fake-images");
const { resetDb } = await import("./helpers");

const meta = {
  title: "بنك مستورد تجريبي",
  year: 2000,
  source: "اختبار",
  permissionNote: "",
  categorySlug: "private",
  categoryNameAr: "خصوصي",
  answerKeyMethod: "inferred_first_option" as const,
  topicRanges: "1-2: موضوع أ\n3-3: موضوع ب",
};
const file = {
  questions: [1, 2, 3].map((n) => ({
    n,
    question: `سؤالٌ تجريبي ${n}`,
    options: ["أ", "ب", "ج", "د"],
    correctIndex: 0,
    images: n === 1 ? ["q001-0.png"] : [],
  })),
  signs: [{ code: "9100", image: "s9100.png", meaningAr: "إشارة تجريبية" }],
};
const settings = (over: Partial<Parameters<typeof admin.updateBankSettings>[1]> = {}) => ({
  title: meta.title,
  year: 2000,
  source: "اختبار",
  permissionNote: "إذن تجريبي",
  licenseStatus: "permitted" as const,
  answerKeyMethod: "inferred_first_option" as const,
  isActive: true,
  rules: { questionCount: 3, passMark: 2, minutes: 5, source: null, verified: false },
  ...over,
});

let bankId: string;
const png = fakeSignPng("square");

beforeAll(async () => {
  process.env.LOCAL_STORAGE_DIR = await mkdtemp(path.join(tmpdir(), "tawriya-admin-"));
});

beforeEach(async () => {
  await resetDb();
  blob.clear();
  const { plan } = validateImport(file, meta.topicRanges);
  if (!plan) throw new Error("plan");
  bankId = await admin.createBankFromImport(plan, meta);
});

describe("createBankFromImport", () => {
  it("creates an unverified, inactive bank that public routes cannot see", async () => {
    const bank = await getDb().questionBank.findUniqueOrThrow({
      where: { id: bankId },
      include: { topics: true },
    });
    expect(bank).toMatchObject({ licenseStatus: "unverified", isActive: false, imageStorage: "local" });
    expect(bank.topics.map((t) => t.nameAr).sort()).toEqual(["موضوع أ", "موضوع ب"]);
    expect(await listPublicQuestions({ bankId })).toEqual([]);
    const q1 = await getDb().question.findFirstOrThrow({ where: { bankId, number: 1 } });
    expect(q1).toMatchObject({ answerVerified: false, images: [`banks/${bankId}/q001-0.png`] });
    expect(q1.searchText).toBe("سؤال تجريبي 1 ا ب ج د");
  });
});

describe("storeBankImages and missingBankImages", () => {
  it("stores referenced real images and rejects the rest", async () => {
    const out = await admin.storeBankImages(bankId, [
      { name: "q001-0.png", bytes: png },
      { name: "other.png", bytes: png },
      { name: "s9100.png", bytes: new TextEncoder().encode("<svg/>") },
    ]);
    expect(out.stored).toEqual(["q001-0.png"]);
    expect(out.rejected.map((r) => r.name)).toEqual(["other.png", "s9100.png"]);
    expect(await admin.missingBankImages(bankId)).toEqual([`banks/${bankId}/s9100.png`]);
  });
});

describe("updateBankSettings: images follow the licence", () => {
  it("refuses to make a bank public while images are missing", async () => {
    const res = await admin.updateBankSettings(bankId, settings());
    expect(res.ok).toBe(false);
    expect((await getDb().questionBank.findUniqueOrThrow({ where: { id: bankId } })).licenseStatus).toBe(
      "unverified",
    );
  });

  it("copies images to Blob when public, and back (deleting from Blob) when unverified again", async () => {
    await admin.storeBankImages(bankId, [
      { name: "q001-0.png", bytes: png },
      { name: "s9100.png", bytes: png },
    ]);
    expect(await admin.updateBankSettings(bankId, settings())).toEqual({ ok: true });
    let bank = await getDb().questionBank.findUniqueOrThrow({
      where: { id: bankId },
      include: { examRules: true },
    });
    expect(bank).toMatchObject({ licenseStatus: "permitted", imageStorage: "blob" });
    expect(bank.examRules).toMatchObject({ questionCount: 3, passMark: 2 });
    expect(blob.size).toBe(2);
    expect(await listPublicQuestions({ bankId })).toHaveLength(3);

    expect(await admin.updateBankSettings(bankId, settings({ licenseStatus: "unverified" }))).toEqual({
      ok: true,
    });
    bank = await getDb().questionBank.findUniqueOrThrow({
      where: { id: bankId },
      include: { examRules: true },
    });
    expect(bank).toMatchObject({ licenseStatus: "unverified", imageStorage: "local" });
    expect(blob.size).toBe(0);
    expect(await admin.missingBankImages(bankId)).toEqual([]);
  });
});

describe("createEmptyBank", () => {
  it("creates a hidden bank with ordered topics and no questions", async () => {
    const id = await admin.createEmptyBank({ ...meta, answerKeyMethod: "explicit", permissionNote: "" }, [
      "موضوع ١",
      "موضوع ٢",
    ]);
    const bank = await getDb().questionBank.findUniqueOrThrow({
      where: { id },
      include: { topics: { orderBy: { order: "asc" } }, _count: { select: { questions: true } } },
    });
    expect(bank).toMatchObject({
      licenseStatus: "unverified",
      isActive: false,
      imageStorage: "local",
      answerKeyMethod: "explicit",
      _count: { questions: 0 },
    });
    expect(bank.topics.map((t) => [t.slug, t.nameAr, t.order])).toEqual([
      ["topic-1", "موضوع ١", 1],
      ["topic-2", "موضوع ٢", 2],
    ]);
    // Same category as the imported bank: reused, not duplicated.
    expect(await getDb().licenseCategory.count()).toBe(1);
  });
});

describe("question editing and admin lists", () => {
  it("updates text, key and search text; rejects foreign images and topics", async () => {
    const q = await getDb().question.findFirstOrThrow({ where: { bankId, number: 2 } });
    const edit = {
      text: "نصٌ مُعدَّل",
      options: ["1", "2", "3", "4"],
      correctIndex: 2,
      answerVerified: true,
      officialExplanation: null,
      topicId: q.topicId,
      images: [],
      optionImages: null,
    };
    expect(await queries.updateQuestionAdmin(q.id, edit)).toBe(true);
    expect(await getDb().question.findUniqueOrThrow({ where: { id: q.id } })).toMatchObject({
      correctIndex: 2,
      answerVerified: true,
      searchText: "نص معدل 1 2 3 4",
    });
    expect(await queries.updateQuestionAdmin(q.id, { ...edit, images: ["banks/otherbank/x.png"] })).toBe(
      false,
    );
    expect(await queries.updateQuestionAdmin(q.id, { ...edit, topicId: "nope" })).toBe(false);
    expect(await queries.updateQuestionAdmin("missing", edit)).toBe(false);

    const [listed] = await queries.listBanksAdmin();
    expect(listed).toMatchObject({ id: bankId, questions: 3, verified: 1, isPublic: false });
    expect(
      (await queries.listBankQuestionsAdmin(bankId, { unverifiedOnly: true })).map((r) => r.number),
    ).toEqual([1, 3]);
    expect((await queries.listBankQuestionsAdmin(bankId, { q: "3" })).map((r) => r.number)).toEqual([3]);
    expect((await queries.listBankQuestionsAdmin(bankId, { q: "مُعدّل" })).map((r) => r.number)).toEqual([2]);
  });

  it("adds admin-written questions with the next numbers, gated like any other", async () => {
    const topic = await getDb().topic.findFirstOrThrow({ where: { bankId, nameAr: "موضوع ب" } });
    const edit = {
      text: "سؤالٌ تجريبي جديد",
      options: ["خيار ١", "خيار ٢", "خيار ٣", "خيار ٤"],
      correctIndex: 3,
      answerVerified: true,
      officialExplanation: null,
      topicId: topic.id,
      images: [] as string[],
      optionImages: null,
    };
    // Two at once still get distinct numbers.
    const [a, b] = await Promise.all([
      queries.createQuestionAdmin(bankId, edit),
      queries.createQuestionAdmin(bankId, { ...edit, text: "سؤال تجريبي آخر" }),
    ]);
    expect([a?.number, b?.number].sort()).toEqual([4, 5]);
    const saved = await getDb().question.findUniqueOrThrow({ where: { id: a?.id ?? "" } });
    expect(saved).toMatchObject({ bankId, topicId: topic.id, correctIndex: 3, answerVerified: true });
    expect(saved.searchText).toBe("سؤال تجريبي جديد خيار 1 خيار 2 خيار 3 خيار 4");

    expect(await queries.createQuestionAdmin(bankId, { ...edit, images: ["banks/other/x.png"] })).toBeNull();
    expect(await queries.createQuestionAdmin(bankId, { ...edit, topicId: "nope" })).toBeNull();
    expect(await queries.createQuestionAdmin("missing", edit)).toBeNull();
    expect(await getDb().question.count({ where: { bankId } })).toBe(5);

    // Unverified bank: still hidden; published: served like the imported ones.
    expect(await listPublicQuestions({ bankId })).toEqual([]);
    await admin.storeBankImages(bankId, [
      { name: "q001-0.png", bytes: png },
      { name: "s9100.png", bytes: png },
    ]);
    expect(await admin.updateBankSettings(bankId, settings())).toEqual({ ok: true });
    expect((await listPublicQuestions({ bankId })).map((q) => q.number)).toContain(4);
    // Image keys of the bank itself are accepted.
    expect(
      await queries.createQuestionAdmin(bankId, { ...edit, images: [`banks/${bankId}/edit-x.png`] }),
    ).toMatchObject({
      number: 6,
    });
  });

  it("reports stats", async () => {
    const user = await getDb().user.create({ data: { email: "s@example.com" } });
    const q = await getDb().question.findFirstOrThrow({ where: { bankId, number: 1 } });
    await getDb().attempt.createMany({
      data: Array.from({ length: 6 }, (_, i) => ({
        userId: user.id,
        questionId: q.id,
        chosenIndex: 0,
        isCorrect: i === 0,
        mode: "practice" as const,
      })),
    });
    const stats = await queries.adminStats(14);
    expect(stats.learners).toBe(1);
    expect(stats.attemptsPerDay).toHaveLength(14);
    expect(stats.attemptsPerDay.at(-1)?.count).toBe(6);
    expect(stats.hardest[0]).toMatchObject({ id: q.id, attempts: 6 });
    expect(stats.hardest[0]?.accuracy).toBeCloseTo(1 / 6);
  });
});
