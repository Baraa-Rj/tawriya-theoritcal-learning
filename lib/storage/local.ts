import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { assertValidKey, contentTypeForKey } from "./keys";
import type { StorageAdapter, StoredObject } from "./types";

/**
 * Stores files on the local disk (default: data/storage, git-ignored).
 * Used in development, and ALWAYS for banks whose licence is unverified.
 */
export class LocalStorage implements StorageAdapter {
  readonly kind = "local" as const;

  constructor(private readonly root: string) {}

  private resolve(key: string): string {
    assertValidKey(key);
    const full = path.resolve(this.root, key);
    if (!full.startsWith(path.resolve(this.root) + path.sep)) {
      throw new Error(`Storage key escapes the root: ${key}`);
    }
    return full;
  }

  // Content type is derived from the key's extension when reading.
  async put(key: string, bytes: Uint8Array, _contentType: string): Promise<void> {
    const file = this.resolve(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, bytes);
  }

  async get(key: string): Promise<StoredObject | null> {
    try {
      const bytes = await readFile(this.resolve(key));
      return { bytes, contentType: contentTypeForKey(key) };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw err;
    }
  }

  async delete(key: string): Promise<void> {
    await rm(this.resolve(key), { force: true });
  }
}
