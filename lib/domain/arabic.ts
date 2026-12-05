/**
 * Arabic text normalisation for search: the same word should match however
 * it is written (with or without harakat, any alef form, ة or ه, ى or ي).
 */

// Harakat, tanween, shadda, sukun, superscript alef, Quranic marks, tatweel.
const DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
const ALEF_FORMS = /[آأإٱ]/g; // آ أ إ ٱ
const ARABIC_INDIC = /[٠-٩]/g;
const EXTENDED_ARABIC_INDIC = /[۰-۹]/g;

export function normalizeArabic(input: string): string {
  return input
    .normalize("NFKC") // presentation forms (e.g. ﻻ) → base letters
    .replace(DIACRITICS, "")
    .replace(ALEF_FORMS, "ا")
    .replace(/ة/g, "ه") // ة → ه
    .replace(/ى/g, "ي") // ى → ي
    .replace(ARABIC_INDIC, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(EXTENDED_ARABIC_INDIC, (d) => String(d.charCodeAt(0) - 0x06f0))
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export type SearchQuery =
  { kind: "empty" } | { kind: "number"; value: number; text: string } | { kind: "words"; words: string[] };

export const MAX_QUERY_LENGTH = 100;

/** A query of digits only searches question and sign numbers (and text); otherwise every word must match. */
export function parseSearchQuery(raw: string): SearchQuery {
  const text = normalizeArabic(raw.slice(0, MAX_QUERY_LENGTH));
  if (!text) return { kind: "empty" };
  if (/^\d+$/.test(text)) return { kind: "number", value: Number(text), text };
  const words = [...new Set(text.split(" ").filter((w) => w.length >= 2))].slice(0, 8);
  return words.length > 0 ? { kind: "words", words } : { kind: "empty" };
}

/** The normalised text a question is searched by. */
export function questionSearchText(q: { text: string; options: readonly string[] }): string {
  return normalizeArabic([q.text, ...q.options].join(" "));
}
