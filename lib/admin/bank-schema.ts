import { z } from "zod";
import { importMetaSchema } from "@/lib/import/schema";

/** Topic names, one per line: trimmed, blank lines dropped, duplicates removed. */
const topicLines = z
  .string()
  .max(5000)
  .transform((text) => [
    ...new Set(
      text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean),
    ),
  ])
  .pipe(
    z
      .array(z.string().max(100, "اسم الموضوع طويل جداً"))
      .min(1, "اكتب موضوعاً واحداً على الأقل")
      .max(30, "ثلاثون موضوعاً على الأكثر"),
  );

/** A bank created empty by an admin, to add questions to by hand. */
export const newBankSchema = importMetaSchema.omit({ topicRanges: true }).extend({
  topics: topicLines,
});
export type NewBank = z.infer<typeof newBankSchema>;
