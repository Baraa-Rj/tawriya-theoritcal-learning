import { describe, expect, it } from "vitest";
import { fakeSignPng } from "@/prisma/fake-images";

describe("fakeSignPng", () => {
  it.each(["circle", "triangle", "square", "diamond", "ring"] as const)(
    "produces a 96×96 PNG (%s)",
    (shape) => {
      const png = fakeSignPng(shape);
      expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      expect(png.readUInt32BE(16)).toBe(96);
      expect(png.readUInt32BE(20)).toBe(96);
    },
  );
});
