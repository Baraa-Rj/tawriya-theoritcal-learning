import type { AnswerKeyMethod, ImageStorage, LicenseStatus } from "@/generated/prisma/enums";
import { questionSearchText } from "@/lib/domain/arabic";
import type { ImportMeta } from "@/lib/import/schema";
import type { ImportPlan } from "@/lib/import/validate";
import { bankImageKey, blobConfigured, storageFor } from "@/lib/storage";
import { storageKindFor } from "@/lib/storage/policy";
import { MAX_IMAGE_BYTES, sniffImageType } from "@/lib/storage/sniff";
import { getDb } from "./db";

/**
 * Admin data access. Not licence-gated (admins see every bank).
 * EVERY caller must check the admin role first (see lib/actions/admin.ts).
 */

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["$transaction"]>[0]>[0];
type BankMeta = Omit<ImportMeta, "topicRanges">;

/** The category (created if new) and the bank row, always unverified, inactive and on local storage. */
async function createBankRecord(tx: Tx, meta: BankMeta) {
  const category = await tx.licenseCategory.upsert({
    where: { slug: meta.categorySlug },
    update: {},
    create: { slug: meta.categorySlug, nameAr: meta.categoryNameAr },
  });
  return tx.questionBank.create({
    data: {
      categoryId: category.id,
      year: meta.year,
      title: meta.title,
      source: meta.source,
      permissionNote: meta.permissionNote || null,
      answerKeyMethod: meta.answerKeyMethod,
      licenseStatus: "unverified",
      isActive: false,
      imageStorage: "local",
    },
  });
}

/** Creates an empty bank with the given topics, for questions added by hand. */
export async function createEmptyBank(meta: BankMeta, topics: string[]): Promise<string> {
  return getDb().$transaction(async (tx) => {
    const bank = await createBankRecord(tx, meta);
    await tx.topic.createMany({
      data: topics.map((nameAr, i) => ({ bankId: bank.id, slug: `topic-${i + 1}`, nameAr, order: i + 1 })),
    });
    return bank.id;
  });
}

/** Creates the bank (always unverified and inactive), its topics and questions. */
export async function createBankFromImport(plan: ImportPlan, meta: ImportMeta): Promise<string> {
  return getDb().$transaction(async (tx) => {
    const bank = await createBankRecord(tx, meta);
    const topicIds: Record<string, string> = {};
    for (const t of plan.topics) {
      topicIds[t.slug] = (await tx.topic.create({ data: { bankId: bank.id, ...t } })).id;
    }
    const key = (f: string) => bankImageKey(bank.id, f);
    await tx.question.createMany({
      data: plan.questions.map((q) => ({
        bankId: bank.id,
        topicId: topicIds[plan.topicOf[q.n] ?? ""] ?? "",
        number: q.n,
        text: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        images: q.images.map(key),
        optionImages: q.optionImages ? q.optionImages.map((f) => (f ? key(f) : null)) : undefined,
        answerVerified: false,
        searchText: questionSearchText({ text: q.question, options: q.options }),
      })),
    });
    if (plan.signs.length) {
      await tx.sign.createMany({
        data: plan.signs.map((s) => ({
          bankId: bank.id,
          code: s.code,
          imageKey: key(s.image),
          meaningAr: s.meaningAr,
        })),
      });
    }
    return bank.id;
  });
}

/** Every image key the bank's questions and signs reference. */
export async function referencedImageKeys(bankId: string): Promise<Set<string>> {
  const [questions, signs] = await Promise.all([
    getDb().question.findMany({ where: { bankId }, select: { images: true, optionImages: true } }),
    getDb().sign.findMany({ where: { bankId }, select: { imageKey: true } }),
  ]);
  const keys = new Set<string>();
  for (const q of questions) {
    q.images.forEach((k) => keys.add(k));
    if (Array.isArray(q.optionImages)) q.optionImages.forEach((k) => typeof k === "string" && keys.add(k));
  }
  signs.forEach((s) => keys.add(s.imageKey));
  return keys;
}

export interface UploadOutcome {
  stored: string[];
  rejected: { name: string; reason: string }[];
}

/** Stores uploaded images that the bank references, in the bank's current storage. */
export async function storeBankImages(
  bankId: string,
  files: { name: string; bytes: Uint8Array }[],
  allowedKeys?: Set<string>,
): Promise<UploadOutcome> {
  const bank = await getDb().questionBank.findUniqueOrThrow({
    where: { id: bankId },
    select: { imageStorage: true },
  });
  const allowed = allowedKeys ?? (await referencedImageKeys(bankId));
  const storage = storageFor(bank.imageStorage);
  const out: UploadOutcome = { stored: [], rejected: [] };
  for (const f of files) {
    const key = bankImageKey(bankId, f.name);
    const type = sniffImageType(f.bytes);
    if (!allowed.has(key)) out.rejected.push({ name: f.name, reason: "الصورة غير مستخدمة في هذا البنك" });
    else if (f.bytes.byteLength > MAX_IMAGE_BYTES)
      out.rejected.push({ name: f.name, reason: "حجم الصورة أكبر من 2MB" });
    else if (!type) out.rejected.push({ name: f.name, reason: "ليست صورة PNG أو JPEG أو WebP" });
    else {
      await storage.put(key, f.bytes, type);
      out.stored.push(f.name);
    }
  }
  return out;
}

/** Referenced images that are not in storage yet. */
export async function missingBankImages(bankId: string): Promise<string[]> {
  const bank = await getDb().questionBank.findUniqueOrThrow({
    where: { id: bankId },
    select: { imageStorage: true },
  });
  const storage = storageFor(bank.imageStorage);
  const missing: string[] = [];
  for (const key of await referencedImageKeys(bankId)) {
    if (!(await storage.get(key))) missing.push(key);
  }
  return missing.sort();
}

/** Copies every referenced image from one store to another. Returns keys that could not be read. */
async function copyImages(bankId: string, from: ImageStorage, to: ImageStorage): Promise<string[]> {
  const source = storageFor(from);
  const target = storageFor(to);
  const failed: string[] = [];
  for (const key of await referencedImageKeys(bankId)) {
    const obj = await source.get(key);
    if (obj) await target.put(key, obj.bytes, obj.contentType);
    else failed.push(key);
  }
  return failed;
}

export interface BankSettingsInput {
  title: string;
  year: number;
  source: string;
  permissionNote: string | null;
  licenseStatus: LicenseStatus;
  answerKeyMethod: AnswerKeyMethod;
  isActive: boolean;
  rules: {
    questionCount: number;
    passMark: number;
    minutes: number;
    source: string | null;
    verified: boolean;
  };
}

export type SettingsOutcome = { ok: true; warning?: string } | { ok: false; error: string };

/**
 * Saves bank settings. When the licence changes, images move so that only
 * permitted/official_public banks ever have images in (public) Blob storage.
 */
export async function updateBankSettings(bankId: string, input: BankSettingsInput): Promise<SettingsOutcome> {
  const db = getDb();
  const bank = await db.questionBank.findUniqueOrThrow({ where: { id: bankId } });
  const target = storageKindFor(input.licenseStatus, { blobConfigured: blobConfigured() });
  const { rules, ...fields } = input;
  const save = (imageStorage: ImageStorage) =>
    db.$transaction([
      db.questionBank.update({ where: { id: bankId }, data: { ...fields, imageStorage } }),
      db.examRules.upsert({ where: { bankId }, create: { bankId, ...rules }, update: rules }),
    ]);

  if (target === bank.imageStorage) {
    await save(target);
    return { ok: true };
  }
  if (target === "blob") {
    // Becoming public: copy first; change nothing if any image is missing.
    const failed = await copyImages(bankId, "local", "blob");
    if (failed.length)
      return { ok: false, error: `لم يُحفظ التغيير: ${failed.length} صورة غير موجودة محلياً.` };
    await save("blob");
    return { ok: true };
  }
  // Becoming non-public: close the gate first, then pull images out of Blob.
  await save("blob");
  const failed = await copyImages(bankId, "blob", "local");
  if (failed.length) {
    return { ok: true, warning: `تعذّر نقل ${failed.length} صورة من Blob؛ بقيت هناك. احذفها يدوياً.` };
  }
  const blob = storageFor("blob");
  for (const key of await referencedImageKeys(bankId)) await blob.delete(key);
  await db.questionBank.update({ where: { id: bankId }, data: { imageStorage: "local" } });
  return { ok: true };
}

/** Storage kind of any bank (admin image route). */
export async function bankImageStorageAdmin(bankId: string): Promise<ImageStorage | null> {
  const bank = await getDb().questionBank.findUnique({
    where: { id: bankId },
    select: { imageStorage: true },
  });
  return bank?.imageStorage ?? null;
}
