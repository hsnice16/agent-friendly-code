import { cachedLogo } from "@/lib/sponsors/cached";
import { LOGO_CACHE_CONTROL } from "@/lib/sponsors/config";
import { BOOKING_ID } from "@/lib/sponsors/validate";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const found = BOOKING_ID.test(id) ? await cachedLogo(id).catch(() => null) : null;
  // Cached briefly so guessed ids are answered by the CDN, not the store.
  if (!found) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, s-maxage=60" } });

  return new Response(new Uint8Array(Buffer.from(found.base64, "base64")), {
    headers: {
      "Content-Type": found.type,
      "Cache-Control": LOGO_CACHE_CONTROL,
      // Uploaded bytes: never let a browser sniff them into something runnable. The sandbox CSP is in next.config.ts.
      "X-Content-Type-Options": "nosniff",
    },
  });
}
