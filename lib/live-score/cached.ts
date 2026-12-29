import { unstable_cache } from "next/cache";
import { cache } from "react";
import { LIVE_CACHE_SECONDS } from "../constants/cache";
import { HOST_DOMAINS, isHost } from "../constants/hosts";
import { type ParsedRepo, parseRepoUrl, type RepoHost } from "../repo-url";
import { APP_VERSION } from "../version";
import { hostToken, resolveCommit, TooLargeError } from "./hosts";
import { liveScore } from "./score";

// A string, not a symbol: unstable_cache round-trips values through JSON.
const TOO_LARGE = "too-large";

export type LiveTarget = { host: string; owner: string; name: string };

// Lowercased (hosts match names case-insensitively), so every spelling shares an entry.
const repoArgs = (p: ParsedRepo) => [p.host, p.owner.toLowerCase(), p.name.toLowerCase()] as const;

const headCommit = (host: RepoHost, owner: string, name: string) =>
  resolveCommit(host, owner, name, "HEAD", hostToken(host));

// Each lookup spends the shared GitHub quota, and a popular link is opened many times a minute.
const HEAD_FRESH_MS = 15_000;
const MAX_HEADS = 1000;
const heads = new Map<string, { sha: string | null; at: number }>();

// Once per request: the page and its metadata both ask.
const headNow = cache(async (host: RepoHost, owner: string, name: string) => {
  const key = `${host}/${owner}/${name}`;
  const known = heads.get(key);
  if (known && Date.now() - known.at < HEAD_FRESH_MS) return known.sha;
  try {
    const sha = await headCommit(host, owner, name);
    if (heads.size >= MAX_HEADS) heads.clear();
    heads.set(key, { sha, at: Date.now() });
    return sha;
  } catch (err) {
    // Host down or quota spent: the last commit's score beats an error page.
    if (known?.sha) return known.sha;
    throw err;
  }
});

// `?model=` makes the Live Score route dynamic, so the score is cached here
// instead. Throws aren't cached; too-large is costly to rediscover, so it is
// stored as a value and re-thrown. The version is in the key because a release
// can change the scoring of an unchanged commit.
// Once per request as well: unstable_cache lets a cold page and its metadata both score.
// Keyed by URL because cache() compares arguments by identity.
const scoreCommit = cache(async (url: string, sha: string) => {
  const parsed = parseRepoUrl(url);
  if (!parsed) return null;
  const result = await unstable_cache(
    () =>
      liveScore(parsed, sha).catch((err: unknown) => {
        if (err instanceof TooLargeError) return TOO_LARGE;
        throw err;
      }),
    ["live-score", APP_VERSION, ...repoArgs(parsed), sha],
    { revalidate: LIVE_CACHE_SECONDS },
  )();
  if (typeof result === "string") throw new TooLargeError(parsed.host);
  return result;
});

const scoreAt = async (parsed: ParsedRepo, sha: string | null) => (sha ? scoreCommit(parsed.canonicalUrl, sha) : null);

/**
 * The score of the latest commit. The commit is looked up at most seconds ago: an expired
 * unstable_cache entry is served once more while it refreshes, so a visitor
 * re-checking a fix would be shown the score from before it.
 */
export async function latestLiveScore(parsed: ParsedRepo) {
  return scoreAt(parsed, await headNow(...repoArgs(parsed)));
}

/** Up to an hour behind, for the badge and card, which are fetched far more often than read. */
export async function cachedLiveScore(parsed: ParsedRepo) {
  const args = repoArgs(parsed);
  const sha = await unstable_cache(() => headCommit(...args), ["live-head", ...args], {
    revalidate: LIVE_CACHE_SECONDS,
  })();
  return scoreAt(parsed, sha);
}

// Every miss here is a tree-API call and a cold function, and the routes are
// crawler-reachable regardless of robots.txt. GitHub, GitLab and Bitbucket all
// restrict slugs to this alphabet, so anything else is a probe. `.` and `..`
// fit it but would walk the API path upwards. 100 is GitHub's repo-name limit
// (owners stop at 39), and the hosts' others are lower.
const SLUG = /^(?!\.+$)[A-Za-z0-9._-]{1,100}$/;

export function parseLiveTarget({ host, owner, name }: LiveTarget): ParsedRepo | null {
  if (!isHost(host) || !SLUG.test(owner) || !SLUG.test(name)) return null;
  const parsed = parseRepoUrl(`https://${HOST_DOMAINS[host]}/${owner}/${name}`);
  return parsed && parsed.host === host ? parsed : null;
}
