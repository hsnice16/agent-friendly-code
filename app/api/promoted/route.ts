import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { SPONSORS_CACHE_CONTROL } from "@/lib/sponsors/config";
import { boardTarget, housePromotion } from "@/lib/sponsors/promote-target";
import { type PublicPromotion, publicPromotions } from "@/lib/sponsors/promoted";
import { liveScorePath } from "@/lib/utils/repo-path";

export const dynamic = "force-dynamic";

// A query string misses the CDN; this keeps such requests off the store's quota.
// Keyed by the minute: past `revalidate` alone, the first reader after a quiet spell is
// served the old value, which could bring back an ended or refunded placement.
const cachedPromotions = unstable_cache((_minute: number) => publicPromotions(), ["promoted:public"], {
  revalidate: 60,
});

export async function GET() {
  let sold: PublicPromotion[];
  try {
    sold = await cachedPromotions(Math.floor(Date.now() / 60_000));
  } catch {
    // An error, not the house row, so the page keeps its own and asks again on the next board.
    return NextResponse.json([], { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  // Scores and ranks as the board has them now, not as they were at checkout. A repo that
  // has since left the board has no rank or repo page.
  const fresh = sold.map((p) => boardTarget(p.host, p.owner, p.name) ?? { ...p, ranks: {}, path: liveScorePath(p) });
  return NextResponse.json(fresh.length > 0 ? fresh : housePromotion(), {
    headers: { "Cache-Control": SPONSORS_CACHE_CONTROL },
  });
}
