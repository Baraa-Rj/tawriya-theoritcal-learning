import type { AnswerKeyMethod, LicenseStatus } from "@/generated/prisma/enums";

export const LICENSE_LABELS: Record<LicenseStatus, string> = {
  unverified: "ترخيص غير موثّق",
  permitted: "بإذن من المالك",
  official_public: "مصدر رسمي عام",
};

export const ANSWER_KEY_LABELS: Record<AnswerKeyMethod, string> = {
  explicit: "مفتاح إجابات صريح في المصدر",
  inferred_first_option: "مستنتج (الخيار الأول صحيح دائماً)",
};
