import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin/auth";
import { bankImageStorageAdmin } from "@/lib/data/admin";
import { bankIdFromKey, storageFor } from "@/lib/storage";
import { assertValidKey } from "@/lib/storage/keys";

const notFound = () => new Response("Not found", { status: 404 });

/** Admin-only image access (any licence status). Never cached. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/admin/images/[...key]">) {
  if (!(await isAdmin())) return notFound();
  const key = (await ctx.params).key.join("/");
  try {
    assertValidKey(key);
  } catch {
    return notFound();
  }
  const bankId = bankIdFromKey(key);
  const kind = bankId ? await bankImageStorageAdmin(bankId) : null;
  const obj = kind ? await storageFor(kind).get(key) : null;
  if (!obj) return notFound();
  return new Response(Buffer.from(obj.bytes), {
    headers: {
      "Content-Type": obj.contentType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
