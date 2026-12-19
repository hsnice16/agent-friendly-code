import { CHECK_EXAMPLES_LIMIT, CHECK_MISSING_LIMIT } from "./constants/scoring";
import { dbVersion, listLeaderboardOverall, listSignalPasses } from "./db";
import { MODELS, type ModelProfile } from "./scoring/weights";
import type { LeaderboardRow } from "./types/db";
import { HAS_FILE_PASS } from "./utils/agent-instructions";
import { groupByLanguage, isHub } from "./utils/language";
import { weightShare } from "./utils/readers";

export type PassCounts = {
  total: number;
  full: number;
  partial: number;
  none: number;
  /** For an agent-file check, the repos that have the file with content: an empty one passes 0.2. */
  present: number;
};

type CheckStats = PassCounts & {
  /** Highest-scoring repos that pass in full. */
  examples: LeaderboardRow[];
  /** Most-starred repos that fail outright. */
  missing: LeaderboardRow[];
  languages: { slug: string; label: string; counts: PassCounts }[];
  agents: { model: ModelProfile; share: number }[];
};

function count(passes: number[]): PassCounts {
  const full = passes.filter((p) => p >= 1).length;
  const none = passes.filter((p) => p === 0).length;
  const present = passes.filter((p) => p >= HAS_FILE_PASS).length;
  return { total: passes.length, full, none, partial: passes.length - full - none, present };
}

export function fullRate(c: PassCounts): number {
  return c.total === 0 ? 0 : c.full / c.total;
}

function computeCheckStats(signalId: string, board: LeaderboardRow[]): CheckStats {
  const passOf = new Map(listSignalPasses(signalId).map((r) => [r.repoId, r.pass]));
  // Leaderboard order is score-descending, which `examples` relies on.
  const rows = board.filter((r) => passOf.has(r.id));
  const pass = (r: LeaderboardRow) => passOf.get(r.id) ?? 0;

  return {
    ...count(rows.map(pass)),
    examples: rows.filter((r) => pass(r) >= 1).slice(0, CHECK_EXAMPLES_LIMIT),
    missing: rows
      .filter((r) => pass(r) === 0)
      .sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0))
      .slice(0, CHECK_MISSING_LIMIT),
    languages: groupByLanguage(rows)
      .filter(isHub)
      .map((g) => ({ slug: g.slug, label: g.label, counts: count(g.rows.map(pass)) })),
    agents: MODELS.map((model) => ({ model, share: weightShare(model, signalId) }))
      .filter((a) => a.share > 0)
      .sort((a, b) => b.share - a.share),
  };
}

/** One agent's view of a check: the files its docs name, not the shared ones. */
export function getModelPassCounts(signalId: string, modelId: string): PassCounts {
  const passOf = new Map(listSignalPasses(signalId, modelId).map((r) => [r.repoId, r.pass]));
  return count(getBoard().flatMap((r) => (passOf.has(r.id) ? [passOf.get(r.id) ?? 0] : [])));
}

// Per process, not React `cache`: that resets per page, and every repo page of
// a static build asks for every check. Keyed on dbVersion, not the board's
// stats: a same-second save or a signal-only change leaves those unchanged.
let memo: { key: string; board: LeaderboardRow[]; byId: Map<string, CheckStats> } | null = null;

function memoFor(): NonNullable<typeof memo> {
  const key = dbVersion();
  if (memo?.key !== key) {
    memo = { key, board: listLeaderboardOverall(), byId: new Map() };
  }
  return memo;
}

function getBoard(): LeaderboardRow[] {
  return memoFor().board;
}

export function getCheckStats(signalId: string): CheckStats {
  const memo = memoFor();
  let stats = memo.byId.get(signalId);
  if (!stats) {
    stats = computeCheckStats(signalId, memo.board);
    memo.byId.set(signalId, stats);
  }
  return stats;
}
