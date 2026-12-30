import type { RepoRow } from "@/lib/types/db";
import { formatDate } from "@/lib/utils/format";
import { type RepoAboutData, repoAbout } from "@/lib/utils/repo-about";

import { type HeroProps, RepoHeroView } from "./RepoHeroView";

/** The repo row is cut to what the hero shows: a client view's props are its payload. */
export function RepoHero({
  repo,
  about,
  ...rest
}: Omit<HeroProps, "repo" | "about" | "scored"> & {
  repo: RepoRow;
  /** Parsed from `repo` when not passed; the repo page passes the copy it already has. */
  about?: RepoAboutData;
}) {
  const hero = {
    owner: repo.owner,
    name: repo.name,
    host: repo.host,
    url: repo.url,
    stars: repo.stars,
    language: repo.language,
    default_branch: repo.default_branch,
    overall_score: repo.overall_score,
    previous_overall_score: repo.previous_overall_score,
    badge_embedded: repo.badge_embedded,
  };

  const at = repo.last_scored_at;
  const scored = at
    ? { iso: new Date(at * 1000).toISOString(), date: formatDate(at), time: formatDate(at, { time: true }) }
    : null;

  return <RepoHeroView repo={hero} scored={scored} about={about ?? repoAbout(repo)} {...rest} />;
}
