import { type RepoIdentity, repoKey } from "../utils/repo-path";

export type RecentScore = {
  host: string;
  name: string;
  owner: string;
  score: number;
  /** The score before it last changed, across this visitor's own checks. */
  previous?: number;
  /** On the leaderboard, so it links straight to its repo page. */
  board?: boolean;
};

const KEY = "afc:recent-scores";
const SUBMITTED_KEY = "afc:submitted-repo";

const RECENTS_LIMIT = 10;

// Scores show one decimal, so a smaller move would read as "71.0 → 71.0".
const sameScore = (a: number, b: number) => a.toFixed(1) === b.toFixed(1);

// Per-visitor and client-only on purpose. A shared list would be the one
// uncacheable read *and* write on the hot path, and it would publicly broadcast
// what repos strangers are scoring.
export function readRecents(): RecentScore[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((r): r is RecentScore => {
        const v = r as Partial<RecentScore> | null;
        return (
          typeof v?.host === "string" &&
          typeof v?.owner === "string" &&
          typeof v?.name === "string" &&
          typeof v?.score === "number" &&
          (v.previous === undefined || typeof v.previous === "number")
        );
      })
      .slice(0, RECENTS_LIMIT);
  } catch {
    return [];
  }
}

/** Marks the repo a visitor asked to score, so its board page can tell them from someone browsing. */
export function markSubmitted(repo: RepoIdentity): void {
  try {
    window.sessionStorage.setItem(SUBMITTED_KEY, repoKey(repo));
  } catch {}
}

function wasSubmitted(repo: RepoIdentity): boolean {
  try {
    return window.sessionStorage.getItem(SUBMITTED_KEY) === repoKey(repo);
  } catch {
    return false;
  }
}

/**
 * Records a score and returns the one it replaced, if it moved. A board page
 * counts only for a repo this visitor submitted or already has on the list:
 * browsing the board isn't scoring.
 */
export function recordScore({ host, owner, name, score, board }: Omit<RecentScore, "previous">): number | null {
  const key = repoKey({ host, owner, name });
  const all = readRecents();
  const last = all.find((r) => repoKey(r) === key);
  if (board && !last && !wasSubmitted({ host, owner, name })) return null;

  const previous = last && !sameScore(last.score, score) ? last.score : last?.previous;
  const entry: RecentScore = {
    host,
    owner,
    name,
    score,
    ...(previous !== undefined && { previous }),
    ...(board && { board }),
  };
  try {
    const rest = all.filter((r) => repoKey(r) !== key);
    window.localStorage.setItem(KEY, JSON.stringify([entry, ...rest].slice(0, RECENTS_LIMIT)));
  } catch {}
  return previous !== undefined && !sameScore(previous, score) ? previous : null;
}
