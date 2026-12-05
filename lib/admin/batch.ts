export const BATCH_FILES = 20;
export const BATCH_BYTES = 3 * 1024 * 1024;

/** Splits files into upload batches that each stay under the request size limit. */
export function batchFiles<T extends { size: number }>(
  files: readonly T[],
  maxFiles = BATCH_FILES,
  maxBytes = BATCH_BYTES,
): T[][] {
  const batches: T[][] = [];
  let current: T[] = [];
  let size = 0;
  for (const f of files) {
    if (current.length && (current.length >= maxFiles || size + f.size > maxBytes)) {
      batches.push(current);
      current = [];
      size = 0;
    }
    current.push(f);
    size += f.size;
  }
  if (current.length) batches.push(current);
  return batches;
}
