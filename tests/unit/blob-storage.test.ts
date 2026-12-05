import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => new Map<string, { bytes: Buffer; contentType: string }>());
vi.mock("@vercel/blob", () => ({
  put: vi.fn(async (key: string, body: Buffer, opts: { contentType: string; access: string }) => {
    if (opts.access !== "public") throw new Error("unexpected access");
    store.set(key, { bytes: body, contentType: opts.contentType });
    return { url: `https://blob.test/${key}` };
  }),
  head: vi.fn(async (key: string) => {
    const obj = store.get(key);
    if (!obj) throw new Error("not found");
    return { url: `https://blob.test/${key}`, contentType: obj.contentType };
  }),
  del: vi.fn(async (url: string) => void store.delete(url.replace("https://blob.test/", ""))),
}));
vi.stubGlobal("fetch", async (url: string) => {
  const obj = store.get(url.replace("https://blob.test/", ""));
  return obj ? new Response(new Uint8Array(obj.bytes)) : new Response(null, { status: 404 });
});

const { BlobStorage } = await import("@/lib/storage/blob");

describe("BlobStorage", () => {
  beforeEach(() => store.clear());

  it("puts, gets and deletes objects by key", async () => {
    const s = new BlobStorage("token");
    await s.put("banks/b1/a.png", new Uint8Array([1, 2]), "image/png");
    expect(await s.get("banks/b1/a.png")).toEqual({
      bytes: new Uint8Array([1, 2]),
      contentType: "image/png",
    });
    await s.delete("banks/b1/a.png");
    expect(await s.get("banks/b1/a.png")).toBeNull();
    await expect(s.delete("banks/b1/missing.png")).resolves.toBeUndefined();
  });

  it("rejects unsafe keys", async () => {
    await expect(new BlobStorage("t").put("../x.png", new Uint8Array(), "image/png")).rejects.toThrow();
  });
});
