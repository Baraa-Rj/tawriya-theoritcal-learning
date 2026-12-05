import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { bankIdFromKey } from "@/lib/storage";
import { assertValidKey, contentTypeForKey } from "@/lib/storage/keys";
import { LocalStorage } from "@/lib/storage/local";
import { storageKindFor } from "@/lib/storage/policy";

describe("storageKindFor", () => {
  it("keeps unverified banks on local storage even when Blob is configured", () => {
    expect(storageKindFor("unverified", { blobConfigured: true })).toBe("local");
    expect(storageKindFor("unverified", { blobConfigured: false })).toBe("local");
  });

  it("uses Blob for licensed banks only when it is configured", () => {
    expect(storageKindFor("permitted", { blobConfigured: true })).toBe("blob");
    expect(storageKindFor("official_public", { blobConfigured: true })).toBe("blob");
    expect(storageKindFor("permitted", { blobConfigured: false })).toBe("local");
  });
});

describe("bankIdFromKey", () => {
  it("reads the bank id from bank-namespaced keys only", () => {
    expect(bankIdFromKey("banks/abc123/signs/9001.png")).toBe("abc123");
    expect(bankIdFromKey("seed/signs/9001.png")).toBeNull();
    expect(bankIdFromKey("banks/abc123")).toBeNull();
  });
});

describe("storage keys", () => {
  it.each(["banks/abc/q001-0.webp", "seed/signs/9001.png", "a.png"])("accepts %s", (key) => {
    expect(() => assertValidKey(key)).not.toThrow();
  });

  it.each(["../etc/passwd", "a/../../b.png", "/abs.png", "a//b.png", "", "a/./b.png", "spaces in.png"])(
    "rejects %j",
    (key) => {
      expect(() => assertValidKey(key)).toThrow(/Invalid storage key/);
    },
  );

  it("infers image content types", () => {
    expect(contentTypeForKey("a/b.webp")).toBe("image/webp");
    expect(contentTypeForKey("a/b.PNG")).toBe("image/png");
    expect(contentTypeForKey("a/b.bin")).toBe("application/octet-stream");
  });
});

describe("LocalStorage", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "tawriya-storage-"));
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("round-trips bytes and deletes them", async () => {
    const storage = new LocalStorage(dir);
    await storage.put("banks/x/img.png", new Uint8Array([1, 2, 3]), "image/png");
    const obj = await storage.get("banks/x/img.png");
    expect(obj && [...obj.bytes]).toEqual([1, 2, 3]);
    expect(obj?.contentType).toBe("image/png");
    await storage.delete("banks/x/img.png");
    expect(await storage.get("banks/x/img.png")).toBeNull();
  });

  it("returns null for missing keys and refuses traversal", async () => {
    const storage = new LocalStorage(dir);
    expect(await storage.get("missing.png")).toBeNull();
    await expect(storage.put("../escape.png", new Uint8Array(), "image/png")).rejects.toThrow();
  });
});
