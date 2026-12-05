import type { NextRequest } from "next/server";
import { publicBankImageStorage } from "@/lib/data/public";
import { bankIdFromKey, storageFor } from "@/lib/storage";
import { assertValidKey } from "@/lib/storage/keys";

const notFound = () => new Response("Not found", { status: 404 });

/**
 * Serves question and sign images. The licence gate applies here too: an
 * image is only served when its bank is public (active + permitted/official).
 */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/images/[...key]">) {
  const { key: parts } = await ctx.params;
  const key = parts.join("/");
  try {
    assertValidKey(key);
  } catch {
    return notFound();
  }
  const bankId = bankIdFromKey(key);
  const kind = bankId ? await publicBankImageStorage(bankId) : null;
  if (!kind) return notFound();

  const obj = await storageFor(kind).get(key);
  if (!obj) return notFound();
  return new Response(Buffer.from(obj.bytes), {
    headers: {
      "Content-Type": obj.contentType,
      // Short cache: a bank's licence can change, and the gate must apply again.
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
