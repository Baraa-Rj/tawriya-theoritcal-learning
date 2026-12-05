import { z } from "zod";

/**
 * The editable fields of a question, shared by the admin editor (browser-side
 * checks with readable messages) and the Server Functions (the real check).
 */
export const questionEditSchema = z.object({
  text: z.string().trim().min(1, "اكتب نص السؤال").max(2000, "نص السؤال طويل جداً"),
  options: z
    .array(z.string().trim().min(1, "اكتب نص الخيارات الأربعة").max(1000, "نص الخيار طويل جداً"))
    .length(4),
  correctIndex: z.number().int().min(0, "اختر الإجابة الصحيحة").max(3, "اختر الإجابة الصحيحة"),
  answerVerified: z.boolean(),
  officialExplanation: z.string().trim().max(3000, "الشرح طويل جداً").nullable(),
  topicId: z.string().min(1, "اختر الموضوع"),
  images: z.array(z.string()).max(10, "عشر صور على الأكثر"),
  optionImages: z.array(z.string().nullable()).length(4).nullable(),
});
export type QuestionEdit = z.infer<typeof questionEditSchema>;

/** A blank question for the "new question" form. No answer is pre-selected (-1). */
export function blankQuestion(topicId: string): QuestionEdit {
  return {
    text: "",
    options: ["", "", "", ""],
    correctIndex: -1,
    answerVerified: false,
    officialExplanation: null,
    topicId,
    images: [],
    optionImages: null,
  };
}

/** First readable problem with an edit, or null when it is valid. */
export function questionEditProblem(edit: unknown): string | null {
  const parsed = questionEditSchema.safeParse(edit);
  return parsed.success ? null : (parsed.error.issues[0]?.message ?? "بيانات غير صالحة");
}
