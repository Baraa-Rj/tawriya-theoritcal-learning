"use client";

import { emptyGuestData, type GuestData, parseGuestData } from "./schema";

export const GUEST_STORAGE_KEY = "tawriya:guest:v1";

/** Loads guest data. Invalid data is moved aside (not deleted) and a fresh record starts. */
export function loadGuestData(): GuestData {
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    const parsed = parseGuestData(raw);
    if (raw && !parsed) window.localStorage.setItem(`${GUEST_STORAGE_KEY}:corrupt`, raw);
    return parsed ?? emptyGuestData();
  } catch {
    return emptyGuestData();
  }
}

/** Returns false when the browser refuses to store (private mode, quota). */
export function saveGuestData(data: GuestData): boolean {
  try {
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
