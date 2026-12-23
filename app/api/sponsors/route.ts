import { NextResponse } from "next/server";
import { cachedSlots } from "@/lib/sponsors/cached";
import { SPONSORS_CACHE_CONTROL } from "@/lib/sponsors/config";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await cachedSlots(), {
      headers: { "Cache-Control": SPONSORS_CACHE_CONTROL },
    });
  } catch {
    // The row is optional; a store outage must not show as a broken page.
    return NextResponse.json([], { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
