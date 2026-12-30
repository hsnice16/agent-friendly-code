import { getModelScores, getRepoByHostOwnerName } from "../db-repos";
import { TooLargeError } from "../live-score/hosts";
import { SUPPORTED_HOSTS } from "../live-score/supported";
import { type ParsedRepo, parseRepoUrl } from "../repo-url";
import { boardRanks } from "../utils/repo-page-data";
import { liveScorePath, repoPath } from "../utils/repo-path";
import { REPO_URL } from "../version";
import type { PendingPromotion, PublicPromotion } from "./promoted";

type PromoteTarget = Omit<PendingPromotion, "id">;

/** `latestLiveScore`; passed in so tests needn't clone. */
type LiveScorer = (parsed: ParsedRepo) => Promise<{
  fullName?: string;
  overall: number;
  stars: number | null;
  description: string | null;
  modelScores: { modelId: string; score: number }[];
} | null>;

export function boardTarget(host: string, owner: string, name: string): PromoteTarget | null {
  const row = getRepoByHostOwnerName(host, owner, name);
  if (row?.overall_score == null) return null;
  return {
    host: row.host,
    owner: row.owner,
    name: row.name,
    stars: row.stars,
    description: row.description ?? null,
    url: row.url,
    path: repoPath(row),
    scores: {
      overall: row.overall_score,
      models: Object.fromEntries(getModelScores(row.id).map((m) => [m.modelId, m.score])),
    },
    ranks: Object.fromEntries(Object.entries(boardRanks(row.id)).map(([board, r]) => [board, r.rank])),
    ...(row.badge_embedded ? { badge: true } : {}),
  };
}

/** This site's own repo, shown while nothing is sold, so visitors see what a promotion looks like. */
export function housePromotion(): PublicPromotion[] {
  const [owner, name] = new URL(REPO_URL).pathname.split("/").filter(Boolean);
  const own = boardTarget("github", owner, name);
  return own ? [{ ...own, house: true }] : [];
}

/** The board's copy when the repo is on it; else a Live Score, which can take up to a minute. */
export async function promoteTarget(url: string, live: LiveScorer): Promise<PromoteTarget | { error: string }> {
  const parsed = parseRepoUrl(url);
  if (!parsed) return { error: "Paste a GitHub, GitLab or Bitbucket repo link." };
  const { host, owner, name } = parsed;

  const onBoard = boardTarget(host, owner, name);
  if (onBoard) return onBoard;

  if (!SUPPORTED_HOSTS.includes(host)) return { error: "Only GitHub repos off the board can be promoted for now." };
  try {
    const score = await live(parsed);
    if (!score) return { error: "That repo is private or doesn't exist." };
    // Under a former name the same repo would miss its board row, and could show twice.
    const current = (score.fullName && parseRepoUrl(`https://github.com/${score.fullName}`)) || parsed;
    const renamed = boardTarget(host, current.owner, current.name);
    if (renamed) return renamed;
    const models = Object.fromEntries(score.modelScores.map((m) => [m.modelId, m.score]));
    return {
      host,
      owner: current.owner,
      name: current.name,
      stars: score.stars,
      description: score.description,
      url: current.canonicalUrl,
      path: liveScorePath(current),
      scores: { overall: score.overall, models },
      ranks: {},
    };
  } catch (err) {
    if (err instanceof TooLargeError) return { error: "That repo is too large to score." };
    throw err;
  }
}
