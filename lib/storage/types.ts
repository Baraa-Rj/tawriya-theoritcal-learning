export type StorageKind = "local" | "blob";

export interface StoredObject {
  bytes: Uint8Array;
  contentType: string;
}

/** Where question and sign images live. Keys look like "banks/<bankId>/q001-0.webp". */
export interface StorageAdapter {
  readonly kind: StorageKind;
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<StoredObject | null>;
  delete(key: string): Promise<void>;
}
