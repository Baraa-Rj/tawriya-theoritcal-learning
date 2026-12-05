import { describe, expect, it } from "vitest";
import type { LicenseStatus } from "@/generated/prisma/enums";
import { isPublicBank, isPublicLicense, PUBLIC_LICENSE_STATUSES, publicBankWhere } from "@/lib/data/license";

describe("licence gate rules", () => {
  it("only permitted and official_public are public statuses", () => {
    expect([...PUBLIC_LICENSE_STATUSES].sort()).toEqual(["official_public", "permitted"]);
    expect(isPublicLicense("unverified")).toBe(false);
    expect(isPublicLicense("permitted")).toBe(true);
    expect(isPublicLicense("official_public")).toBe(true);
  });

  it.each<[LicenseStatus, boolean, boolean]>([
    ["unverified", true, false],
    ["unverified", false, false],
    ["permitted", true, true],
    ["permitted", false, false],
    ["official_public", true, true],
    ["official_public", false, false],
  ])("isPublicBank(%s, active=%s) is %s", (licenseStatus, isActive, expected) => {
    expect(isPublicBank({ licenseStatus, isActive })).toBe(expected);
  });

  it("publicBankWhere filters on active + public statuses and returns a fresh object", () => {
    const a = publicBankWhere();
    expect(a).toEqual({ isActive: true, licenseStatus: { in: ["permitted", "official_public"] } });
    expect(publicBankWhere()).not.toBe(a);
  });
});
