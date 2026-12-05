import type { ImageStorage } from "@/generated/prisma/enums";
import { getServerEnv } from "@/lib/env";
import { BlobStorage } from "./blob";
import { LocalStorage } from "./local";
import type { StorageAdapter } from "./types";

let local: LocalStorage | undefined;

export function localStorageAdapter(): LocalStorage {
  local ??= new LocalStorage(getServerEnv().LOCAL_STORAGE_DIR);
  return local;
}

export function blobConfigured(): boolean {
  return Boolean(getServerEnv().BLOB_READ_WRITE_TOKEN);
}

/** The adapter for a storage kind. Blob requires BLOB_READ_WRITE_TOKEN. */
export function storageFor(kind: ImageStorage): StorageAdapter {
  if (kind === "local") return localStorageAdapter();
  const token = getServerEnv().BLOB_READ_WRITE_TOKEN;
  if (!token) throw new Error("BLOB_READ_WRITE_TOKEN is not set");
  return new BlobStorage(token);
}

/** Bank id from a key like "banks/<bankId>/…", or null for keys outside a bank. */
export function bankIdFromKey(key: string): string | null {
  const match = /^banks\/([a-z0-9]+)\//i.exec(key);
  return match?.[1] ?? null;
}

export const bankImageKey = (bankId: string, fileName: string) => `banks/${bankId}/${fileName}`;
