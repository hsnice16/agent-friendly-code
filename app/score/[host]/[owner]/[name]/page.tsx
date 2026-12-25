import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { AgentInstructions } from "@/components/AgentInstructions";
import { AlternativesStrip } from "@/components/AlternativesStrip";
import { BadgeCallout } from "@/components/BadgeCallout";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { GeneratorCallout } from "@/components/GeneratorCallout";
import { HashDetails } from "@/components/HashDetails";
import { LiveScoreUnavailable } from "@/components/LiveScoreUnavailable";
import { ModelSuggestionsSwitch } from "@/components/ModelSuggestionsSwitch";
import { Panel } from "@/components/Panel";
import { PerModelScores } from "@/components/PerModelScores";
import { PromoteNudge } from "@/components/PromoteNudge";
import { RepoAddOns } from "@/components/RepoAddOns";
import { RepoHero } from "@/components/RepoHero";
import { Section, SectionRail } from "@/components/RepoSections";
import { RepoSummary } from "@/components/RepoSummary";
import type { NavSection } from "@/components/SectionNav";
import { ShareScore } from "@/components/ShareScore";
import { SignalListCard } from "@/components/SignalListCard";
import { SignalRows } from "@/components/SignalRows";
import { TrackEvent } from "@/components/TrackEvent";
import { ALTERNATIVES_LIMIT, STRENGTHS_GAPS_VISIBLE_LIMIT } from "@/lib/constants/scoring";
import { getRepoByHostOwnerName, listLeaderboardOverall } from "@/lib/db";
import { type LiveTarget, latestLiveScore, parseLiveTarget } from "@/lib/live-score/cached";
import { TooLargeError } from "@/lib/live-score/hosts";
import { SUPPORTED_HOSTS } from "@/lib/live-score/supported";
import { topImprovements } from "@/lib/scoring/scorer";
import { MODELS } from "@/lib/scoring/weights";
import { starterIfMissing } from "@/lib/starter-agents-md";
import type { RepoRow } from "@/lib/types/db";
import { agentInstructions } from "@/lib/utils/agent-instructions";
import { hostLabel } from "@/lib/utils/format";
import { isModelId } from "@/lib/utils/model-id";
import { ogImage } from "@/lib/utils/og-image";
import { sanitizeDescription, sanitizeTopics, topicsColumn } from "@/lib/utils/repo-about";
import { agentFileShare } from "@/lib/utils/repo-page-data";
import { liveScorePath, repoPath, withQuery } from "@/lib/utils/repo-path";
import { summarizeScore } from "@/lib/utils/repo-summary";
import { scoreTier } from "@/lib/utils/score";
import { similarNote, similarRepos } from "@/lib/utils/similar-repos";
import { suggestionSwitchProps } from "@/lib/utils/suggestion-switch";
import { APP_URL, DEFAULT_OG_IMAGE, OG_DEFAULTS, TWITTER_DEFAULTS } from "@/lib/version";

// lib/live-score/score.ts and http.ts time out inside this cap.
export const maxDuration = 60;

type Params = LiveTarget;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const target = await params;
  const parsed = parseLiveTarget(target);
  if (!parsed) return {};
  const { host, owner, name } = target;
  // The same cached lookup the page makes, so a missing repo's tab doesn't name it as scored.
  // Skipped for board repos: the page only redirects those, and scoring them cold is the expensive case.
  const missing =
    SUPPORTED_HOSTS.includes(parsed.host) &&
    !getRepoByHostOwnerName(host, owner, name) &&
    (await latestLiveScore(parsed).catch(() => true)) === null;
  const title = missing ? "Couldn't score this repo" : `${owner}/${name} — Live Score`;
  const description = `How ready ${owner}/${name} is for AI coding agents, scored from its latest commit.`;
  const path = liveScorePath({ host, owner, name });
  // The card 404s for a host outside SUPPORTED_HOSTS.
  const image = SUPPORTED_HOSTS.includes(parsed.host)
    ? ogImage(path, `${owner}/${name} — agent-friendliness score`)
    : DEFAULT_OG_IMAGE;

  return {
    title,
    description,
    twitter: { ...TWITTER_DEFAULTS, images: [image], title, description },
    alternates: { canonical: path },
    // Unbounded URL space: robots.ts disallows /score/* for search crawlers and the sitemap stays on the repo pages.
    robots: { index: false, follow: true },
    openGraph: {
      ...OG_DEFAULTS,
      images: [image],
      title,
      description,
      url: path,
      type: "website",
    },
  };
}

function Unsupported({ host }: { host: string }) {
  const label = hostLabel(host);

  return (
    <Panel>
      <TrackEvent event={{ name: "live_score_result", outcome: "unsupported" }} />
      <h1 className="m-0 text-[19px] font-semibold tracking-tight">{label} repos can&apos;t be scored live yet</h1>
      <p className="mt-2 max-w-[64ch] text-[14.5px] text-ink-dim">
        {`This page can't stay within ${label}'s API limits, and a wrong score is worse than none. GitHub repos work today.`}
      </p>
      <Link href="/score" className="mt-3.5 inline-block text-[14px] dim-link">
        ← Try a GitHub repo
      </Link>
    </Panel>
  );
}

export default async function LiveScorePage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { host, owner, name } = await params;
  const query = await searchParams;
  const model = typeof query.model === "string" ? query.model : undefined;

  const parsed = parseLiveTarget({ host, owner, name });
  if (!parsed) notFound();

  // Indexed repos get the canonical page: better SEO, and it absorbs the popular
  // repos that are also the most expensive to score cold.
  const indexed = getRepoByHostOwnerName(host, owner, name);
  if (indexed) permanentRedirect(withQuery(repoPath(indexed), query));

  if (!SUPPORTED_HOSTS.includes(parsed.host)) return <Unsupported host={host} />;

  let score: Awaited<ReturnType<typeof latestLiveScore>>;
  try {
    score = await latestLiveScore(parsed);
  } catch (err) {
    if (err instanceof TooLargeError) {
      return <LiveScoreUnavailable outcome="too_large" reason="Too big to score here." />;
    }
    // Everything else is transient — a rate limit, a host blip — so error.tsx offers a retry.
    throw err;
  }

  // A 404 status, not a 200 page: link previews would otherwise unfurl "not found" as a result.
  if (!score) notFound();

  const signals = score.signals;
  // Every agent's list ships with the page, so a pill switches in the browser; a
  // `?model=` round trip would re-run the score.
  const agents = MODELS.map((m) => ({ id: m.id, label: m.label, suggestions: topImprovements(m.id, signals) }));
  const strengths = signals.filter((s) => s.pass >= 1).slice(0, STRENGTHS_GAPS_VISIBLE_LIMIT);
  const gaps = signals.filter((s) => s.pass === 0).slice(0, STRENGTHS_GAPS_VISIBLE_LIMIT);

  const repo: RepoRow = {
    id: -1,
    host,
    name,
    owner,
    url: parsed.canonicalUrl,
    stars: score.stars,
    language: score.language,
    last_scored_at: null,
    content_changed_at: null,
    overall_score: score.overall,
    previous_overall_score: null,
    default_branch: score.defaultBranch,
    badge_embedded: score.badgeEmbedded ? 1 : 0,
    // Re-sanitised: an hour-cached result may predate these fields or their rules.
    description: sanitizeDescription(score.description),
    topics: topicsColumn(sanitizeTopics(score.topics)),
  };
  const alternatives = similarRepos({ ...repo, score: score.overall }, listLeaderboardOverall(), ALTERNATIVES_LIMIT);

  const instructions = agentInstructions(signals, agentFileShare(score.language));
  // Built from matched paths and the sanitised description, never file contents.
  const starter = starterIfMissing(instructions, repo, signals);
  const slug = `${owner}/${name}`;
  const path = liveScorePath({ host, owner, name });
  // A low score is not one an owner wants on show yet.
  const showBadgeCallout = !score.badgeEmbedded && scoreTier(score.overall) !== "low";
  // The repo page's order, less "How it compares", which ranks against the board.
  const sections: NavSection[] = [
    { id: "overview", label: "At a glance" },
    { id: "has-missing", label: "What we found and didn't" },
    { id: "fix-first", label: "What to fix first" },
    { id: "agent-scores", label: "Score for each agent" },
    { id: "embed-badge", label: "Add to your repo" },
    instructions && { id: "agent-instructions", label: "Agent instructions" },
    { id: "all-checks", label: "All checks" },
    { id: "similar", label: "Similar repos" },
  ].filter((x): x is NavSection => Boolean(x));

  return (
    <>
      <Breadcrumbs parents={[{ name: "Live Score", path: "/score" }]} current={{ name: slug, path }} />

      <TrackEvent
        event={{
          name: "live_score_result",
          outcome: "scored",
          tier: scoreTier(score.overall),
          repo: `${host}/${slug}`,
        }}
      />

      <div className="relative">
        <RepoHero repo={repo} commitSha={score.sha} hasFixes={agents.some((a) => a.suggestions.length > 0)} />

        <Section id="overview">
          <RepoSummary summary={summarizeScore(score.modelScores, signals)} />
          {showBadgeCallout && (
            <div className="mt-4">
              <BadgeCallout
                appUrl={APP_URL}
                host={host}
                owner={owner}
                name={name}
                repoPagePath={path}
                score={score.overall}
              />
            </div>
          )}
        </Section>

        <Section id="has-missing" className="grid grid-cols-1 items-stretch gap-3.5 md:grid-cols-2">
          <SignalListCard
            items={strengths}
            variant="strength"
            empty={{ chip: "bad", text: "Nothing passes fully yet." }}
          />
          <SignalListCard
            items={gaps}
            variant="gap"
            empty={{ chip: "ok", text: "Every check found something." }}
            starterOn={starter ? "score" : undefined}
          />
        </Section>

        <Section id="fix-first">
          <ModelSuggestionsSwitch
            {...suggestionSwitchProps(agents)}
            slug={slug}
            recheckPath={path}
            initial={isModelId(model) ? model : undefined}
          />
        </Section>

        <Section id="agent-scores">
          <PerModelScores modelScores={score.modelScores} signals={signals} />
        </Section>

        <Section id="embed-badge">
          <RepoAddOns
            appUrl={APP_URL}
            host={host}
            owner={owner}
            name={name}
            repoPagePath={path}
            score={score.overall}
            page="live_score"
          />
          <PromoteNudge url={parsed.canonicalUrl} page="live_score" />
        </Section>

        {instructions && (
          <Section id="agent-instructions">
            <AgentInstructions
              data={instructions}
              slug={slug}
              repo={repo}
              starter={starter}
              starterOn="score"
              companions
            />
            {starter && <GeneratorCallout page="score" className="mt-4" starterOn="score" />}
          </Section>
        )}

        <Section id="all-checks">
          <HashDetails
            id="all-checks"
            summary={
              <h2 className="m-0 text-[12.5px] eyebrow text-muted">
                All {signals.length} checks · {signals.filter((s) => s.pass >= 1).length} passed
              </h2>
            }
          >
            <SignalRows signals={signals} repo={repo} />
          </HashDetails>
        </Section>

        <Section id="similar">
          <AlternativesStrip
            language={score.language}
            alternatives={alternatives}
            note={similarNote(repo, alternatives)}
          />
        </Section>

        <SectionRail
          sections={sections}
          action={(align) => <ShareScore slug={slug} score={score.overall} url={`${APP_URL}${path}`} align={align} />}
        />
      </div>
    </>
  );
}
