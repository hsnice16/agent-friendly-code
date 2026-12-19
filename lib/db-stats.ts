import { db } from "./db-connection";
import type { LeaderboardStats, SignalFile, SignalPassRate } from "./types/db";

export function getSignalPassRates(repoIds: number[]): SignalPassRate[] {
  if (repoIds.length === 0) return [];
  return db
    .prepare(
      `SELECT signal_id AS id, label, AVG(pass) AS rate FROM signal_result
        WHERE repo_id IN (${repoIds.map(() => "?").join(", ")})
        GROUP BY signal_id ORDER BY rate, signal_id`,
    )
    .all(...repoIds) as SignalPassRate[];
}

// A database not rescored since by_model was added has no column for it yet.
// Only a hit is kept: a write in this process may add the column later.
let byModelColumn = false;
export function byModelSql(): string {
  byModelColumn ||= !!db.prepare("SELECT 1 FROM pragma_table_info('signal_result') WHERE name = 'by_model'").get();
  return byModelColumn ? "by_model" : "NULL";
}

/** With `modelId`, the pass that agent gets, where it reads other files than the shared check. */
export function listSignalPasses(signalId: string, modelId?: string): { repoId: number; pass: number }[] {
  const sql = `SELECT repo_id AS repoId, pass, ${byModelSql()} AS byModel FROM signal_result WHERE signal_id = ?`;
  const rows = db.prepare(sql).all(signalId) as { repoId: number; pass: number; byModel: string | null }[];
  return rows.map(({ repoId, pass, byModel }) => ({
    repoId,
    pass: (modelId && byModel ? (JSON.parse(byModel) as Record<string, number>)[modelId] : undefined) ?? pass,
  }));
}

export function listSignalFiles(signalId: string): SignalFile[] {
  const sql =
    "SELECT repo_id AS repoId, pass, detail, matched_path AS matchedPath FROM signal_result WHERE signal_id = ?";
  return db.prepare(sql).all(signalId) as SignalFile[];
}

export function getLeaderboardStats(): LeaderboardStats {
  return db
    .prepare(
      `SELECT COUNT(*) AS count, MAX(last_scored_at) AS lastScoredAt, MAX(content_changed_at) AS contentChangedAt
       FROM repo WHERE overall_score IS NOT NULL`,
    )
    .get() as LeaderboardStats;
}
