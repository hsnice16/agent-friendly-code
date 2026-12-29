import { NextResponse } from "next/server";
import { listLeaderboardOverall } from "@/lib/db";

// `data/rank.db` ships inside the deployment, so this response cannot change
// until the next deploy. Dynamic, any query string would re-serialise the whole table.
export const dynamic = "force-static";

export function GET() {
  return NextResponse.json(listLeaderboardOverall());
}
