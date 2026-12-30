import { type RepoIdentity, repoKey } from "../utils/repo-path";

type Sent = { repo: string; house: boolean };

// Memory, not storage: it tells a promotion's visitors from search visitors without keeping
// anything about them. The cost is a missed count after a reload or in a new tab.
const visits = new Map<string, Sent>();

/** `sent` is what the row's own events carry, so every event of one promotion names it alike. */
export function rememberPromotedVisit(repo: RepoIdentity, sent: Sent): void {
  visits.set(repoKey(repo), sent);
}

/** Cleared as it's read: coming back later by search isn't the promotion's doing. */
export function takePromotedVisit(repo: RepoIdentity): Sent | undefined {
  const sent = visits.get(repoKey(repo));
  visits.delete(repoKey(repo));
  return sent;
}
