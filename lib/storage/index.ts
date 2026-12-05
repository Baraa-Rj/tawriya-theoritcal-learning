import { getServerEnv } from "@/lib/env";
import { LocalStorage } from "./local";
import type { StorageAdapter } from "./types";

let local: LocalStorage | undefined;

/** Storage for reading images. The Blob adapter is added with the admin import. */
export function getReadStorage(): StorageAdapter {
  local ??= new LocalStorage(getServerEnv().LOCAL_STORAGE_DIR);
  return local;
}

/** Bank id from a key like "banks/<bankId>/…", or null for keys outside a bank. */
export function bankIdFromKey(key: string): string | null {
  const match = /^banks\/([a-z0-9]+)\//i.exec(key);
  return match?.[1] ?? null;
}
