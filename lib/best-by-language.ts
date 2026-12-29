import { boardLeader } from "./leaderboard-meta";
import type { LeaderboardRow } from "./types/db";
import { groupByLanguage, isHub } from "./utils/language";

export type LanguageBest = Pick<LeaderboardRow, "host" | "owner" | "name" | "stars"> & {
  slug: string;
  label: string;
  score: number;
};

/** The leader in each language with a page of its own, most repos first. `rows` in rank order. */
export function languageLeaders(rows: LeaderboardRow[]): { slug: string; label: string; top: LeaderboardRow }[] {
  return groupByLanguage(rows)
    .filter(isHub)
    .flatMap(({ slug, label, rows: group }) => {
      const top = boardLeader(group);
      return top ? [{ slug, label, top }] : [];
    });
}

/** Only the fields the table shows: they ship in the page's payload. */
export function bestByLanguage(rows: LeaderboardRow[]): LanguageBest[] {
  return languageLeaders(rows).map(({ slug, label, top: { host, owner, name, stars, score } }) => ({
    slug,
    label,
    host,
    owner,
    name,
    stars,
    score: score ?? 0,
  }));
}
