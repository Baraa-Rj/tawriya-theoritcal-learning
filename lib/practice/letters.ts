/** Arabic option labels in display order. */
export const OPTION_LETTERS = ["أ", "ب", "ج", "د"] as const;

export function letterAt(position: number): string {
  return OPTION_LETTERS[position] ?? String(position + 1);
}

/** Maps keyboard keys 1-4 (Western or Arabic-Indic digits) to a position 0-3. */
export function positionFromKey(key: string): number | null {
  const pos = "1234".indexOf(key) >= 0 ? "1234".indexOf(key) : "١٢٣٤".indexOf(key);
  return pos >= 0 ? pos : null;
}
