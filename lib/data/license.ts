import type { LicenseStatus, Prisma } from "@/generated/prisma/client";

/**
 * THE LICENCE GATE.
 *
 * Only banks with one of these statuses, and marked active, may be served on
 * public routes. Every public query in lib/data/public.ts filters with
 * `publicBankWhere()`; tests in tests/integration/license-gate.test.ts prove it.
 */
export const PUBLIC_LICENSE_STATUSES = [
  "permitted",
  "official_public",
] as const satisfies readonly LicenseStatus[];

export function isPublicLicense(status: LicenseStatus): boolean {
  return (PUBLIC_LICENSE_STATUSES as readonly LicenseStatus[]).includes(status);
}

export function isPublicBank(bank: { licenseStatus: LicenseStatus; isActive: boolean }): boolean {
  return bank.isActive && isPublicLicense(bank.licenseStatus);
}

/** Prisma filter for banks whose content may be public. Returns a fresh object each call. */
export function publicBankWhere(): Prisma.QuestionBankWhereInput {
  return { isActive: true, licenseStatus: { in: [...PUBLIC_LICENSE_STATUSES] } };
}
