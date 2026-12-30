"use client";

import { ArrowDown } from "@phosphor-icons/react";
import { Fragment, useEffect, useRef } from "react";

import { track } from "@/lib/analytics-events";
import { PROMOTE_PATH } from "@/lib/sponsors/config";
import { takePromotedVisit } from "@/lib/sponsors/promoted-visits";
import type { RepoRow } from "@/lib/types/db";
import { compactStars } from "@/lib/utils/format";
import type { RepoAboutData } from "@/lib/utils/repo-about";
import { scoreTier, TIER_TEXT_CLASS } from "@/lib/utils/score";

import { BadgeAdoptedTag } from "./BadgeAdoptedTag";
import { HostPill } from "./HostPill";
import { IntentLink } from "./IntentLink";
import { OwnRepoTag } from "./OwnRepoTag";
import { OwnScoreChange } from "./OwnScoreChange";
import { Panel } from "./Panel";
import { RepoAbout } from "./RepoAbout";
import { ScoreDeltaPopover } from "./ScoreDeltaPopover";
import { TrackedLink } from "./TrackedLink";

export type HeroRepo = Pick<
  RepoRow,
  | "owner"
  | "name"
  | "host"
  | "url"
  | "stars"
  | "language"
  | "default_branch"
  | "overall_score"
  | "previous_overall_score"
  | "badge_embedded"
>;

export type HeroProps = {
  repo: HeroRepo;
  /** Formatted on the server, as `formatDate` needs. */
  scored: { iso: string; date: string; time: string } | null;
  about: RepoAboutData;
  commitSha?: string;
  /** The hub to link, when the repo's language has one. */
  language?: { label: string; href: string };
  topicLinks?: Record<string, string>;
  /** Some agent has a fix listed under `#fix-first`. */
  hasFixes?: boolean;
};

// `commitSha` is the live-score path: there is no "last scored" when the page
// render *is* the scoring, so the commit is the only honest freshness fact.
export function RepoHeroView({ repo, scored, about, commitSha, language, topicLinks, hasFixes }: HeroProps) {
  const promoted = useRef<ReturnType<typeof takePromotedVisit>>(undefined);
  // biome-ignore lint/correctness/useExhaustiveDependencies: once per visit to the page
  useEffect(() => {
    // `??=`: React's dev double-run would find it already taken.
    promoted.current ??= takePromotedVisit(repo);
  }, []);
  const overall = repo.overall_score ?? 0;
  const overallTier = scoreTier(overall);

  const prev = repo.previous_overall_score;
  const hasDelta = prev != null && repo.overall_score != null && Math.abs(repo.overall_score - prev) >= 0.05;
  const page = commitSha ? "live_score" : "repo";

  return (
    <Panel padding={false}>
      <div className="flex flex-col gap-5 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6 sm:py-6">
        <div className="min-w-0 flex-1">
          {/* The pills sit beside the h1, not in it: inside, its text read "owner/nameGitHub".
              `[&>span]:ml-0`: OwnRepoTag's own margin would indent it when it wraps under the h1. */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 [&>span]:ml-0">
            <h1 className="m-0 min-w-0 break-words text-[20px] font-semibold tracking-tight sm:text-[22px]">
              {repo.owner}/{repo.name}
            </h1>
            <HostPill host={repo.host} />
            {repo.badge_embedded ? <BadgeAdoptedTag /> : null}
            <OwnRepoTag repo={repo} />
          </div>

          <a
            target="_blank"
            href={repo.url}
            rel="noopener noreferrer"
            onClick={() => {
              if (promoted.current) track({ name: "promoted_host_click", ...promoted.current });
            }}
            className="tap-target mt-1 block wrap-anywhere text-sm text-muted hover:text-ink"
          >
            {/* Breaks after a slash before mid-name. */}
            {repo.url.split("/").map((part, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed string's parts never reorder.
              <Fragment key={i}>
                {i > 0 && (
                  <>
                    /<wbr />
                  </>
                )}
                {part}
              </Fragment>
            ))}
            <span className="sr-only"> (new tab)</span>
          </a>

          <RepoAbout about={about} topicLinks={topicLinks} />

          <dl className="mt-3.5 flex flex-wrap gap-x-6 gap-y-1 text-[13.5px] text-muted">
            <div>
              <dt className="inline">Stars: </dt>
              <dd className="inline font-medium text-ink">{compactStars(repo.stars, false)}</dd>
            </div>

            {repo.language && (
              <div>
                <dt className="inline">Language: </dt>
                <dd className="inline font-medium text-ink">
                  {language ? (
                    <IntentLink href={language.href} className="tap-target font-medium ink-link">
                      {language.label}
                    </IntentLink>
                  ) : (
                    repo.language
                  )}
                </dd>
              </div>
            )}

            <div>
              <dt className="inline">Default branch: </dt>
              <dd className="inline font-medium text-ink">{repo.default_branch ?? "—"}</dd>
            </div>

            <div>
              {commitSha ? (
                <>
                  <dt className="inline">Commit: </dt>
                  <dd className="inline font-medium font-mono text-ink">{commitSha.slice(0, 7)}</dd>
                </>
              ) : (
                <>
                  <dt className="inline">Last scored: </dt>
                  {/* A date, not "3h ago": the page is rendered once per deploy, and a
                      relative time would freeze at whatever it said then. */}
                  <dd className="inline font-medium text-ink">
                    {scored ? <time dateTime={scored.iso}>{scored.date}</time> : "—"}
                  </dd>
                </>
              )}
            </div>
          </dl>
        </div>

        <div className="min-w-[110px] shrink-0 text-left sm:text-center">
          <div
            role="img"
            aria-label={`Overall score ${overall.toFixed(1)} out of 100`}
            className={`text-[36px] font-bold leading-none tracking-tight tabular-nums sm:text-[42px] ${TIER_TEXT_CLASS[overallTier]}`}
          >
            {overall.toFixed(1)}
          </div>
          {hasDelta && prev != null && repo.overall_score != null && (
            <ScoreDeltaPopover current={repo.overall_score} previous={prev} scoredAt={scored?.time ?? null} />
          )}
          <OwnScoreChange
            host={repo.host}
            owner={repo.owner}
            name={repo.name}
            score={overall}
            board={commitSha ? undefined : true}
            hidden={hasDelta}
          />
          <div className="mt-2 text-[12.5px] eyebrow text-muted">Overall</div>
          {hasFixes && (
            <IntentLink href="#fix-first" event={{ name: "fix_list_click", page }} className="btn-primary btn-sm mt-3">
              See what to fix
              <ArrowDown size={14} weight="bold" aria-hidden="true" />
            </IntentLink>
          )}
          {/* Up here: most visitors never scroll to the card below. */}
          <TrackedLink
            rel="nofollow"
            href={`${PROMOTE_PATH}?repo=${encodeURIComponent(repo.url)}`}
            prefetch={false}
            event={{ name: "promote_nudge_click", page, at: "hero" }}
            className="tap-target mt-2.5 block promo-text text-[12.5px] font-semibold hover:opacity-90"
          >
            Promote this repo →
          </TrackedLink>
        </div>
      </div>
    </Panel>
  );
}
