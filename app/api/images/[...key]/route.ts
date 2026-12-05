import type { NextRequest } from "next/server";
import { isPublicBankId } from "@/lib/data/public";
import { bankIdFromKey, getReadStorage } from "@/lib/storage";
import { assertValidKey } from "@/lib/storage/keys";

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
    return new Response("Not found", { status: 404 });
  }
  const bankId = bankIdFromKey(key);
  if (!bankId || !(await isPublicBankId(bankId))) return new Response("Not found", { status: 404 });

  const obj = await getReadStorage().get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(obj.bytes), {
    headers: {
      "Content-Type": obj.contentType,
      // Short cache: a bank's licence can change, and the gate must apply again.
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
