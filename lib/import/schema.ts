import { z } from "zod";

/** Image file names as written by scripts/extract_images.py (e.g. q006-o1.webp). */
export const imageFileName = z
  .string()
  .max(100)
  .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*\.(webp|png|jpe?g)$/i, "اسم ملف صورة غير صالح");

const text = z.string().trim().min(1, "نص فارغ");

/** One question as produced by scripts/extract_questions.py + extract_images.py. */
export const importQuestionSchema = z.object({
  n: z.number().int().positive("رقم السؤال يجب أن يكون موجباً"),
  question: text.max(2000),
  options: z.array(text.max(1000)).length(4, "يجب أن يكون للسؤال 4 خيارات بالضبط"),
  correctIndex: z.number().int().min(0).max(3),
  images: z.array(imageFileName).max(10).optional().default([]),
  optionImages: z.array(imageFileName.nullable()).length(4).nullable().optional().default(null),
});

export const importSignSchema = z.object({
  code: z.string().trim().min(1).max(20),
  image: imageFileName,
  meaningAr: z.string().trim().max(500).nullable().optional().default(null),
});

/** The file is either the extractor's array, or { questions, signs }. */
export const importFileSchema = z.union([
  z.array(z.unknown()),
  z.object({ questions: z.array(z.unknown()), signs: z.array(z.unknown()).optional() }),
]);

export const importMetaSchema = z.object({
  title: z.string().trim().min(1, "العنوان مطلوب").max(200),
  year: z.coerce.number().int().min(2000).max(2100),
  source: z.string().trim().min(1, "المصدر مطلوب").max(300),
  permissionNote: z.string().trim().max(1000).optional().default(""),
  categorySlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{2,40}$/, "معرّف الفئة: أحرف لاتينية صغيرة وأرقام وشرطات"),
  categoryNameAr: z.string().trim().min(1, "اسم الفئة مطلوب").max(100),
  answerKeyMethod: z.enum(["explicit", "inferred_first_option"]),
  topicRanges: z.string().max(5000).optional().default(""),
});

export type ImportQuestion = z.infer<typeof importQuestionSchema>;
export type ImportSign = z.infer<typeof importSignSchema>;
export type ImportMeta = z.infer<typeof importMetaSchema>;
