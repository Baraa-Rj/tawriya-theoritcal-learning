import type { LicenseStatus } from "@/generated/prisma/enums";
import { isPublicLicense } from "@/lib/data/license";
import type { StorageKind } from "./types";

/**
 * Which store a bank's images may go to.
 *
 * Blob URLs are reachable by anyone who has the link, so images from a bank
 * whose licence is not `permitted` / `official_public` are never uploaded
 * there, whatever the environment.
 */
export function storageKindFor(licenseStatus: LicenseStatus, opts: { blobConfigured: boolean }): StorageKind {
  if (!isPublicLicense(licenseStatus)) return "local";
  return opts.blobConfigured ? "blob" : "local";
}
