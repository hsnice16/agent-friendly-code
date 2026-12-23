import { NextResponse } from "next/server";
import { BOARD_CACHE_CONTROL } from "@/lib/constants/cache";
import { getModelScores, getRepo, getSignalResults } from "@/lib/db";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": BOARD_CACHE_CONTROL };

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id: idStr } = await ctx.params;
  // Digits only: `0x10`, ` 1` and `1e0` would each be another CDN key for one repo.
  const id = /^[1-9]\d{0,9}$/.test(idStr) ? Number(idStr) : 0;

  if (id === 0) {
    return NextResponse.json({ error: "bad id" }, { status: 400 });
  }

  const repo = getRepo(id);
  if (!repo) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  return NextResponse.json(
    {
      repo,
      signals: getSignalResults(id),
      modelScores: getModelScores(id),
    },
    { headers: HEADERS },
  );
}
