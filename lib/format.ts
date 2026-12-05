const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";

/** 12 → "١٢". */
export function toArabicDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => ARABIC_INDIC[Number(d)] ?? d);
}
