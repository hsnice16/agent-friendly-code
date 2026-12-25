import { CHANGELOG } from "@/lib/changelog";
import { HOSTS_TEXT, pageRanks } from "@/lib/leaderboard-meta";
import type { LeaderboardView } from "@/lib/leaderboard-view";
import type { LeaderboardStats } from "@/lib/types/db";
import { checkSubPath } from "@/lib/utils/check-path";
import { GENERATOR_PATH } from "@/lib/utils/generator-path";
import { GUIDE_PATH } from "@/lib/utils/guide-path";
import { PACKAGE_PATH } from "@/lib/utils/package-path";
import { APP_VERSION } from "@/lib/version";

import { BoardKeyStat } from "./BoardKeyStat";
import { HomeJsonLd } from "./HomeJsonLd";
import { HomeRecents } from "./HomeRecents";
import { IntentLink } from "./IntentLink";
import { LeaderboardBoard } from "./LeaderboardBoard";
import { LiveScoreForm } from "./LiveScoreForm";
import { PAGE_LEAD, PageHeader } from "./PageHeader";
import { ReleaseAnnouncement } from "./ReleaseAnnouncement";
import { SponsorMarquee } from "./SponsorSlots";
import { TrackedLink } from "./TrackedLink";

const CTA = "font-medium text-tip hover:text-ink";
const HOME_REPO_INPUT = "home-repo-url";

type Props = {
  view: LeaderboardView;
  stats: LeaderboardStats;
};

export function HomeLeaderboard({ view, stats }: Props) {
  if (view.page > 1) {
    const { first, last } = pageRanks(view);
    return (
      <>
        <HomeJsonLd view={view} contentChangedAt={stats.contentChangedAt} />
        <PageHeader
          title={`Leaderboard: ranks ${first}–${last}`}
          lead={
            <>
              Page {view.page} of {view.totalPages}, ranked by the average of every agent&rsquo;s score.{" "}
              <IntentLink href="/" className="prose-link">
                Back to the top repos
              </IntentLink>
            </>
          }
        />
        <LeaderboardBoard view={view} stats={stats} rationale={false} />
      </>
    );
  }

  return (
    <>
      <HomeJsonLd view={view} contentChangedAt={stats.contentChangedAt} />

      <PageHeader title="Which public repos are easiest for AI coding agents to work in?">
        {/* Under the h1, not the subtitle: heatmaps showed the form below it went unseen.
            It stacks below `sm`, so the copy stays short to keep the board near the fold. */}
        <div className="callout mt-3 max-w-[640px]">
          <div className="flow-root sm:flex sm:items-center sm:gap-3">
            <span aria-hidden="true" className="glyph size-8 bg-tip/10 text-tip max-sm:float-left max-sm:mr-2.5">
              <span className="icon-link" />
            </span>
            {/* A label, so the click visitors aimed at this line lands in the field. */}
            <label
              htmlFor={HOME_REPO_INPUT}
              className="m-0 cursor-text text-[15px] leading-snug font-semibold text-ink"
            >
              Is your repo ready for AI agents? Paste a GitHub URL to score it.
            </label>
          </div>
          <LiveScoreForm page="home" className="mt-3" inputId={HOME_REPO_INPUT} />
          <HomeRecents>
            <p className="m-0 mt-2.5 text-[13px] text-muted">
              No AGENTS.md yet?{" "}
              <TrackedLink
                href={GENERATOR_PATH}
                prefetch={false}
                event={{ name: "generator_cta_click", page: "home" }}
                className={CTA}
              >
                Draft one from your repo →
              </TrackedLink>
            </p>
          </HomeRecents>
        </div>
        <SponsorMarquee inline className="mt-4" />

        {/* This and the two below are hidden on phones, where they pushed the board below the fold. */}
        <p className={`mt-4 max-sm:hidden ${PAGE_LEAD}`}>
          {/* Visitors click this line expecting a link. */}
          Repos from {HOSTS_TEXT},{" "}
          <IntentLink href="/methodology" className="prose-link">
            scored on what each agent looks for
          </IntentLink>
          , then ranked.
        </p>
        <BoardKeyStat wideOnly />

        <p className="mt-3 hidden max-w-[68ch] text-[13px] text-muted sm:block">
          Or check an{" "}
          <IntentLink href={PACKAGE_PATH} className={CTA}>
            npm / PyPI / Cargo package
          </IntentLink>
          , run the{" "}
          <IntentLink href="/skill" className={CTA} event={{ name: "skill_cta_click", page: "home" }}>
            agent skill
          </IntentLink>{" "}
          locally, or add the{" "}
          <IntentLink href="/action" className={CTA} event={{ name: "action_cta_click", page: "home" }}>
            GitHub Action
          </IntentLink>{" "}
          to score every pull request. Making your own repo agent-friendly? Start with the{" "}
          {/* Worded like the searches that land here wanting the guide hub. */}
          <IntentLink href={GUIDE_PATH} className={CTA}>
            agent-friendly codebase best practices
          </IntentLink>{" "}
          and{" "}
          <IntentLink href={checkSubPath("agents_md", "examples")} className={CTA}>
            AGENTS.md examples
          </IntentLink>
          .
        </p>
      </PageHeader>

      {/* Only while the deployed version has its changelog entry. It points at
          the section that release is about, so move it when the next is cut. */}
      {CHANGELOG[0]?.label === APP_VERSION && <ReleaseAnnouncement version={APP_VERSION} title={CHANGELOG[0].title} />}

      <LeaderboardBoard view={view} stats={stats} sponsors={false} />
    </>
  );
}
