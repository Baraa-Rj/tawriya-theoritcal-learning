import { crc32, deflateSync } from "node:zlib";

/**
 * Generates obviously fake "sign" images for seed data: plain purple shapes
 * on white (no real road sign is purple). No image files are committed.
 */
export type FakeShape = "circle" | "triangle" | "square" | "diamond" | "ring";

const SIZE = 96;
const PURPLE = [124, 58, 237, 255] as const;
const WHITE = [255, 255, 255, 255] as const;

function inside(shape: FakeShape, x: number, y: number): boolean {
  const r2 = x * x + y * y;
  switch (shape) {
    case "circle":
      return r2 <= 0.8 * 0.8;
    case "ring":
      return r2 <= 0.85 * 0.85 && r2 >= 0.55 * 0.55;
    case "square":
      return Math.abs(x) <= 0.7 && Math.abs(y) <= 0.7;
    case "diamond":
      return Math.abs(x) + Math.abs(y) <= 0.85;
    case "triangle":
      return y >= -0.75 && y <= 0.75 && Math.abs(x) <= ((y + 0.75) / 1.5) * 0.85;
  }
}

function chunk(type: string, data: Buffer): Buffer {
  const typed = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typed));
  return Buffer.concat([len, typed, crc]);
}

export function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

export function fakeSignPng(shape: FakeShape): Buffer {
  const rgba = new Uint8Array(SIZE * SIZE * 4);
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      const x = ((px + 0.5) / SIZE) * 2 - 1;
      const y = ((py + 0.5) / SIZE) * 2 - 1;
      rgba.set(inside(shape, x, y) ? PURPLE : WHITE, (py * SIZE + px) * 4);
    }
  }
  return encodePng(SIZE, SIZE, rgba);
}
