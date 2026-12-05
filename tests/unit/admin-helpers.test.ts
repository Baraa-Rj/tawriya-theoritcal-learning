import { describe, expect, it } from "vitest";
import { batchFiles } from "@/lib/admin/batch";
import { MAX_IMAGE_BYTES, sniffImageType } from "@/lib/storage/sniff";
import { fakeSignPng } from "@/prisma/fake-images";

describe("batchFiles", () => {
  const f = (size: number) => ({ size });
  it("limits files and bytes per batch", () => {
    expect(batchFiles([f(1), f(1), f(1)], 2, 100).map((b) => b.length)).toEqual([2, 1]);
    expect(batchFiles([f(60), f(60), f(10)], 10, 100).map((b) => b.length)).toEqual([1, 2]);
    expect(batchFiles([f(500)], 10, 100)).toEqual([[f(500)]]);
    expect(batchFiles([])).toEqual([]);
  });
});

describe("sniffImageType", () => {
  it("detects PNG, JPEG and WebP from bytes and rejects everything else", () => {
    expect(sniffImageType(fakeSignPng("circle"))).toBe("image/png");
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(sniffImageType(webp)).toBe("image/webp");
    expect(sniffImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImageType(new Uint8Array())).toBeNull();
    expect(MAX_IMAGE_BYTES).toBe(2 * 1024 * 1024);
  });
});
