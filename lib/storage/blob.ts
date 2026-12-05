import { del, head, put } from "@vercel/blob";
import { assertValidKey, contentTypeForKey } from "./keys";
import type { StorageAdapter, StoredObject } from "./types";

/**
 * Vercel Blob. Blob URLs are public to anyone with the link, so only banks
 * whose licence is permitted/official_public may store images here
 * (enforced by storageKindFor and the relocation on licence changes).
 */
export class BlobStorage implements StorageAdapter {
  readonly kind = "blob" as const;

  constructor(private readonly token: string) {}

  async put(key: string, bytes: Uint8Array, contentType: string): Promise<void> {
    assertValidKey(key);
    await put(key, Buffer.from(bytes), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType,
      token: this.token,
    });
  }

  async get(key: string): Promise<StoredObject | null> {
    assertValidKey(key);
    try {
      const meta = await head(key, { token: this.token });
      const res = await fetch(meta.url);
      if (!res.ok) return null;
      return {
        bytes: new Uint8Array(await res.arrayBuffer()),
        contentType: meta.contentType || contentTypeForKey(key),
      };
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    assertValidKey(key);
    const meta = await head(key, { token: this.token }).catch(() => null);
    if (meta) await del(meta.url, { token: this.token });
  }
}
