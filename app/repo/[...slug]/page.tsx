import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AgentInstructions } from "@/components/AgentInstructions";
import { AlternativesStrip } from "@/components/AlternativesStrip";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { GeneratorCallout } from "@/components/GeneratorCallout";
import { HashDetails } from "@/components/HashDetails";
import { JsonLd } from "@/components/JsonLd";
import { LiveScoreNudge } from "@/components/LiveScoreNudge";
import { ModelSuggestionsSwitch } from "@/components/ModelSuggestionsSwitch";
import { PerModelScores } from "@/components/PerModelScores";
import { PromoteNudge } from "@/components/PromoteNudge";
import { RepoAddOns } from "@/components/RepoAddOns";
import { RepoAgentsMdContentsView } from "@/components/RepoAgentsMdContentsView";
import { RepoHero } from "@/components/RepoHero";
import { RepoRecordView } from "@/components/RepoRecordView";
import { RepoReport } from "@/components/RepoReport";
import { Section, SectionRail } from "@/components/RepoSections";
import { RepoSummary } from "@/components/RepoSummary";
import type { NavSection } from "@/components/SectionNav";
import { SignalListCard } from "@/components/SignalListCard";
import { SignalRows } from "@/components/SignalRows";

import { exampleLinksForRepo } from "@/lib/agents-md-example-links";
import { longerThan } from "@/lib/agents-md-size";
import { checkRates } from "@/lib/check-rates";
import { STRENGTHS_GAPS_VISIBLE_LIMIT } from "@/lib/constants/scoring";
import { getModelScores } from "@/lib/db";
import { getAgentsMdExamples } from "@/lib/leaderboard-files";
import { repoAgentsMdContents } from "@/lib/repo-agents-md-contents";
import { repoRecord } from "@/lib/repo-record";
import { topImprovements } from "@/lib/scoring/scorer";
import { MODELS } from "@/lib/scoring/weights";
import { starterIfMissing } from "@/lib/starter-agents-md";
import { getTopicGroups } from "@/lib/topic-pages";
import { topicLabel, topicLinks } from "@/lib/topics";
import { agentInstructions, fileLength } from "@/lib/utils/agent-instructions";
import { groupByLanguage, hubPath, isHub, languageSlug } from "@/lib/utils/language";
import {
  agentFileShare,
  boardRanks,
  loadAbout,
  loadBoard,
  loadRepo,
  loadSignals,
  loadSummary,
} from "@/lib/utils/repo-page-data";
import { repoJsonLd, repoMetadata } from "@/lib/utils/repo-page-meta";
import { repoIdentity, repoPath } from "@/lib/utils/repo-path";
import { buildRepoReport } from "@/lib/utils/repo-report";
import { similarAndTopicRepos, similarNote } from "@/lib/utils/similar-repos";
import { suggestionSwitchProps } from "@/lib/utils/suggestion-switch";
import { APP_URL } from "@/lib/version";

type Params = { slug: string[] };

// Every repo is rendered at build: data/rank.db only changes with a deploy.
// Reading `searchParams` (`?model=`) would make every visit a fresh render.
export function generateStaticParams(): Params[] {
  return loadBoard().map((r) => ({ slug: [r.host, ...r.owner.split("/"), r.name] }));
}

// Other casings and former names fall through to app/repo-redirect/slug
// (see next.config.ts). Redirecting from here instead, the first visit came
// back as a 200 copy and later ones as a 308 without a Location.
export const dynamicParams = false;

async function load(params: Promise<Params>) {
  const identity = repoIdentity((await params).slug);
  return identity ? loadRepo(identity.host, identity.owner, identity.name) : null;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const repo = await load(params);
  if (!repo) {
    return {};
  }

  return repoMetadata(repo, { signals: loadSignals(repo.id), summary: loadSummary(repo), about: loadAbout(repo) });
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const repo = await load(params);
  if (!repo) {
    notFound();
  }

  const id = repo.id;
  const path = repoPath(repo);

  const signals = loadSignals(id);
  const modelScores = getModelScores(id);
  const summary = loadSummary(repo);
  const about = loadAbout(repo);
  const board = loadBoard();
  const strip = similarAndTopicRepos({ ...repo, score: repo.overall_score }, board);
  const alternatives = strip.similar;
  const byTopic = strip.byTopic.map(({ row, shared }) => ({
    ...row,
    detail: `${row.language ?? "—"} · ${shared.map(topicLabel).join(", ")}`,
  }));
  const report = summary
    ? buildRepoReport({ repo, summary, board, signals, rates: checkRates(signals, repo.language) })
    : null;
  const instructions = agentInstructions(signals, agentFileShare(repo.language));
  const agentsMd = getAgentsMdExamples();
  const ownLength =
    instructions?.main?.state === "ok" ? fileLength(signals.find((s) => s.id === "agents_md")?.detail ?? null) : null;
  const record = repoRecord(repo, signals);
  const contents = repoAgentsMdContents(repo, ownLength);
  const starter = starterIfMissing(instructions, { ...repo, description: about.description }, signals);

  const slugOfLanguage = repo.language ? languageSlug(repo.language) : null;
  const hubs = groupByLanguage(board).filter(isHub);
  const hub = hubs.find((g) => g.slug === slugOfLanguage);
  const hubHref = hub ? hubPath(hub.slug) : undefined;
  const topicHrefs = topicLinks(
    about.topics,
    getTopicGroups(),
    hubs.map((g) => ({ slug: g.slug, href: hubPath(g.slug) })),
  );
  const agents = MODELS.map((m) => ({ id: m.id, label: m.label, suggestions: topImprovements(m.id, signals) }));
  const strengths = signals.filter((s) => s.pass >= 1).slice(0, STRENGTHS_GAPS_VISIBLE_LIMIT);
  const gaps = signals.filter((s) => s.pass === 0).slice(0, STRENGTHS_GAPS_VISIBLE_LIMIT);

  const slug = `${repo.owner}/${repo.name}`;
  // The badge and Action follow the scores, past which most visitors don't scroll.
  const sections: NavSection[] = [
    summary && { id: "overview", label: "At a glance" },
    { id: "has-missing", label: "What we found and didn't" },
    { id: "fix-first", label: "What to fix first" },
    { id: "agent-scores", label: "Score for each agent" },
    // The id predates the Action joining this card; links to it still land.
    { id: "embed-badge", label: "Add to your repo" },
    instructions && { id: "agent-instructions", label: "Agent instructions" },
    contents && { id: "agents-md-contents", label: "What the file covers" },
    record && { id: "on-record", label: "On record" },
    { id: "all-checks", label: "All checks" },
    report && { id: "compare", label: "How it compares" },
    { id: "similar", label: "Similar repos" },
  ].filter((x): x is NavSection => Boolean(x));

  const jsonLd = repoJsonLd(repo, { signals, summary, about });

  return (
    <>
      <JsonLd data={jsonLd} />
      <Breadcrumbs
        parents={hub && hubHref ? [{ name: hub.label, path: hubHref }] : []}
        current={{ name: slug, path }}
      />

      {/* Starts at the hero so the rail's top lines up with the first card. */}
      <div className="relative">
        <RepoHero
          repo={repo}
          about={about}
          topicLinks={topicHrefs}
          hasFixes={agents.some((a) => a.suggestions.length > 0)}
          language={hub && hubHref ? { label: hub.label, href: hubHref } : undefined}
        />
        <LiveScoreNudge page="repo" />

        {summary && (
          <Section id="overview">
            <RepoSummary summary={summary} />
          </Section>
        )}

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
            starterOn={starter ? "repo" : undefined}
          />
        </Section>

        <Section id="fix-first">
          <ModelSuggestionsSwitch {...suggestionSwitchProps(agents)} slug={slug} />
        </Section>

        <Section id="agent-scores">
          <PerModelScores modelScores={modelScores} signals={signals} ranks={boardRanks(id)} />
        </Section>

        <Section id="embed-badge">
          <RepoAddOns
            appUrl={APP_URL}
            host={repo.host}
            owner={repo.owner}
            name={repo.name}
            repoPagePath={path}
            score={repo.overall_score}
            page="repo"
          />
          <PromoteNudge url={repo.url} page="repo" />
        </Section>

        {instructions && (
          <Section id="agent-instructions">
            <AgentInstructions
              data={instructions}
              slug={slug}
              repo={repo}
              starter={starter}
              starterOn="repo"
              examples={exampleLinksForRepo(agentsMd, repo)}
              longerThan={ownLength == null ? undefined : longerThan(ownLength, agentsMd.rows)}
            />
            {starter && <GeneratorCallout page="repo" className="mt-4" starterOn="repo" />}
          </Section>
        )}

        {contents && (
          <Section id="agents-md-contents">
            <RepoAgentsMdContentsView contents={contents} />
          </Section>
        )}

        {record && (
          <Section id="on-record">
            <RepoRecordView slug={slug} record={record} />
          </Section>
        )}

        <Section id="all-checks">
          {/* Collapsed: "What we found and didn't" already shows the headline checks. */}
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

        {report && (
          <Section id="compare">
            <RepoReport slug={slug} report={report} hubHref={hubHref} />
          </Section>
        )}

        <Section id="similar">
          <AlternativesStrip
            language={hub?.label ?? repo.language}
            hubHref={hubHref}
            alternatives={[...alternatives, ...byTopic]}
            note={[
              similarNote(repo, alternatives),
              byTopic.length > 0 && "Then repos tagged with the same GitHub topics.",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        </Section>

        <SectionRail sections={sections} />
      </div>
    </>
  );
}
