"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isAdmin } from "@/lib/admin/auth";
import {
  createBankFromImport,
  storeBankImages,
  type UploadOutcome,
  updateBankSettings,
} from "@/lib/data/admin";
import { getQuestionAdmin, questionEditSchema, updateQuestionAdmin } from "@/lib/data/admin-queries";
import { importMetaSchema } from "@/lib/import/schema";
import { type ImportError, validateImport } from "@/lib/import/validate";
import { bankImageKey } from "@/lib/storage";
import { sniffImageType } from "@/lib/storage/sniff";

const FORBIDDEN = { ok: false as const, error: "غير مسموح" };
const MAX_JSON_CHARS = 3_000_000;

export interface ImportCheck {
  ok: boolean;
  errors: ImportError[];
  summary: {
    questions: number;
    signs: number;
    topics: { nameAr: string; count: number }[];
    imageFiles: string[];
  } | null;
}

function check(fileText: unknown, meta: unknown) {
  const m = importMetaSchema.safeParse(meta);
  const metaErrors: ImportError[] = m.success
    ? []
    : m.error.issues.map((i) => ({ where: "file", message: `${i.path.join(".")}: ${i.message}` }));
  if (typeof fileText !== "string" || fileText.length > MAX_JSON_CHARS) {
    return {
      meta: null,
      plan: null,
      errors: [...metaErrors, { where: "file" as const, message: "الملف كبير جداً أو غير صالح." }],
    };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(fileText);
  } catch {
    return {
      meta: null,
      plan: null,
      errors: [...metaErrors, { where: "file" as const, message: "الملف ليس JSON صالحاً." }],
    };
  }
  const { plan, errors } = validateImport(raw, m.success ? m.data.topicRanges : "");
  return { meta: m.success ? m.data : null, plan, errors: [...metaErrors, ...errors] };
}

/** Step 1: validate and preview. Nothing is written. */
export async function checkImport(fileText: unknown, meta: unknown): Promise<ImportCheck> {
  if (!(await isAdmin()))
    return { ok: false, errors: [{ where: "file", message: "غير مسموح" }], summary: null };
  const { plan, errors } = check(fileText, meta);
  const summary = plan
    ? {
        questions: plan.questions.length,
        signs: plan.signs.length,
        topics: plan.topics.map((t) => ({
          nameAr: t.nameAr,
          count: Object.values(plan.topicOf).filter((s) => s === t.slug).length,
        })),
        imageFiles: plan.imageFiles,
      }
    : null;
  return { ok: errors.length === 0, errors: errors.slice(0, 200), summary };
}

/** Step 2: create the bank (always unverified and inactive). Validates again on the server. */
export async function createImportedBank(
  fileText: unknown,
  meta: unknown,
): Promise<{ ok: true; bankId: string; imageFiles: string[] } | { ok: false; error: string }> {
  if (!(await isAdmin())) return FORBIDDEN;
  const { plan, meta: m, errors } = check(fileText, meta);
  if (!plan || !m || errors.length) return { ok: false, error: "الملف فيه أخطاء. صحّحها ثم أعد المحاولة." };
  const bankId = await createBankFromImport(plan, m);
  revalidatePath("/admin");
  return { ok: true, bankId, imageFiles: plan.imageFiles };
}

/** Step 3: upload images in small batches (keeps each request under hosting limits). */
export async function uploadBankImages(
  formData: FormData,
): Promise<UploadOutcome | { ok: false; error: string }> {
  if (!(await isAdmin())) return FORBIDDEN;
  const bankId = z.string().min(1).max(64).safeParse(formData.get("bankId"));
  if (!bankId.success) return { ok: false, error: "بنك غير صالح" };
  const files = formData
    .getAll("files")
    .filter((f): f is File => f instanceof File)
    .slice(0, 50);
  const payload = await Promise.all(
    files.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })),
  );
  return storeBankImages(bankId.data, payload);
}

const settingsSchema = z
  .object({
    bankId: z.string().min(1),
    title: z.string().trim().min(1).max(200),
    year: z.coerce.number().int().min(2000).max(2100),
    source: z.string().trim().min(1).max(300),
    permissionNote: z
      .string()
      .trim()
      .max(1000)
      .transform((v) => v || null),
    licenseStatus: z.enum(["unverified", "permitted", "official_public"]),
    answerKeyMethod: z.enum(["explicit", "inferred_first_option"]),
    isActive: z.literal("on").optional().transform(Boolean),
    questionCount: z.coerce.number().int().min(1).max(200),
    passMark: z.coerce.number().int().min(1).max(200),
    minutes: z.coerce.number().int().min(1).max(300),
    rulesSource: z
      .string()
      .trim()
      .max(300)
      .transform((v) => v || null),
    rulesVerified: z.literal("on").optional().transform(Boolean),
  })
  .refine((v) => v.passMark <= v.questionCount, {
    message: "علامة النجاح أكبر من عدد الأسئلة",
    path: ["passMark"],
  })
  .refine((v) => v.licenseStatus === "unverified" || Boolean(v.permissionNote), {
    message: "اكتب ملاحظة الإذن أو المصدر الرسمي قبل جعل البنك عاماً",
    path: ["permissionNote"],
  });

export interface SettingsState {
  ok?: boolean;
  message?: string;
  error?: string;
}

export async function saveBankSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  if (!(await isAdmin())) return { error: "غير مسموح" };
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join("، ") };
  const { bankId, questionCount, passMark, minutes, rulesSource, rulesVerified, ...fields } = parsed.data;
  const res = await updateBankSettings(bankId, {
    ...fields,
    rules: { questionCount, passMark, minutes, source: rulesSource, verified: rulesVerified },
  });
  revalidatePath(`/admin/banks/${bankId}`);
  if (!res.ok) return { error: res.error };
  return { ok: true, message: res.warning ?? "تم الحفظ." };
}

export async function saveQuestion(
  questionId: unknown,
  edit: unknown,
): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdmin())) return FORBIDDEN;
  const id = z.string().min(1).max(64).safeParse(questionId);
  const parsed = questionEditSchema.safeParse(edit);
  if (!id.success || !parsed.success) return { ok: false, error: "بيانات غير صالحة" };
  const ok = await updateQuestionAdmin(id.data, parsed.data);
  revalidatePath(`/admin/questions/${id.data}`);
  return ok ? { ok } : { ok: false, error: "تعذّر الحفظ (صورة أو موضوع غير صالح)" };
}

const EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" } as const;

/** Uploads a replacement image for one question; returns its key (saved with the question). */
export async function uploadQuestionImage(
  formData: FormData,
): Promise<{ ok: true; key: string } | { ok: false; error: string }> {
  if (!(await isAdmin())) return FORBIDDEN;
  const questionId = z.string().min(1).max(64).safeParse(formData.get("questionId"));
  const file = formData.get("file");
  if (!questionId.success || !(file instanceof File)) return { ok: false, error: "بيانات غير صالحة" };
  const question = await getQuestionAdmin(questionId.data);
  if (!question) return { ok: false, error: "السؤال غير موجود" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImageType(bytes);
  if (!type) return { ok: false, error: "ليست صورة PNG أو JPEG أو WebP" };
  const name = `edit-${question.number}-${randomUUID().slice(0, 8)}.${EXT[type]}`;
  const key = bankImageKey(question.bankId, name);
  const res = await storeBankImages(question.bankId, [{ name, bytes }], new Set([key]));
  return res.stored.length
    ? { ok: true, key }
    : { ok: false, error: res.rejected[0]?.reason ?? "تعذّر الرفع" };
}
