import type { Metadata } from "next";

import { FaqSection } from "@/components/FaqSection";
import { IntentLink } from "@/components/IntentLink";
import { LiveScoreNudge } from "@/components/LiveScoreNudge";
import { AgentWeightsView, ChecksView } from "@/components/MethodologyViews";
import { PageHeader } from "@/components/PageHeader";
import { Panel, PanelHeading } from "@/components/Panel";
import { weightsChangedText } from "@/lib/changelog";
import { sourceLabel } from "@/lib/leaderboard-model-panel";
import { introLabel } from "@/lib/model-labels";
import { staticPageMetadata } from "@/lib/page-meta";
import { SIGNALS } from "@/lib/scoring/signals";
import { MODELS } from "@/lib/scoring/weights";
import { APP_NAME } from "@/lib/version";
import { METHODOLOGY_FAQ } from "./faq";

const WEIGHT_IDS = Object.keys(MODELS[0].weights);

export const metadata: Metadata = staticPageMetadata("/methodology");

export default function MethodologyPage() {
  return (
    <>
      <PageHeader
        crumbs={{ current: { name: "Methodology", path: "/methodology" } }}
        title={`How ${APP_NAME} scores repos`}
        lead="What we check, the formula, and what we can't check yet."
      >
        <p className="mt-2 mb-0 text-[13px] text-muted">{weightsChangedText()}</p>
        <p className="mt-1 mb-0 text-[13px] text-muted">
          Who builds it, and how the site is made:{" "}
          <IntentLink href="/about#how-its-made" className="prose-link">
            About
          </IntentLink>
          .
        </p>
      </PageHeader>

      <Panel tone="warn">
        <PanelHeading tone="warn" icon="flask">
          Weights from docs, not yet tested
        </PanelHeading>

        <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
          Scores come from <strong className="text-ink">file checks</strong>: whether a file exists, how long it is and,
          for some, what it contains. No agent is run. Each agent&apos;s weights follow{" "}
          <strong className="text-ink">its own docs</strong> (Sources, under each agent) but aren&apos;t yet measured
          against real runs; that is v1.0.0 on the{" "}
          <IntentLink href="/roadmap" className="prose-link">
            roadmap
          </IntentLink>
          . Treat scores as a guide, not a verdict.
        </p>
      </Panel>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Score formula</PanelHeading>
          <section
            // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users can only scroll a focusable region
            tabIndex={0}
            aria-label="Score formula"
            className="overflow-x-auto rounded-lg border border-line bg-surface-2"
          >
            <pre className="m-0 px-4 py-3.5 font-mono text-[13px] leading-relaxed text-ink-dim">
              {`per-agent score = Σ(check.pass × agent.weight[check]) / Σ(agent.weight) × 100
overall         = mean(per-agent scores)
improvement     = closing a gap unlocks  (1 - pass) × weight / Σweight × 100  points`}
            </pre>
          </section>

          <p className="mt-3 text-[13.5px] leading-relaxed text-ink-dim">
            <code className="font-mono text-[12.5px] text-ink">check.pass</code> is a number from{" "}
            <code className="font-mono text-[12.5px] text-ink">0</code> to{" "}
            <code className="font-mono text-[12.5px] text-ink">1</code>, so a check can pass in part: a short README
            gets <code className="font-mono text-[12.5px] text-ink">0.3</code>, a long one{" "}
            <code className="font-mono text-[12.5px] text-ink">1.0</code>. Skills, and the instructions file for Claude
            Code, Codex, Gemini CLI, Kimi Code CLI and Pi, are graded per agent: a CLAUDE.md earns nothing from Codex.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Checks ({SIGNALS.length})</PanelHeading>

          <p className="mt-2 mb-1 text-[13.5px] leading-relaxed text-ink-dim">
            File names can be any case: <code className="font-mono text-[12.5px] text-ink">readme.md</code> and{" "}
            <code className="font-mono text-[12.5px] text-ink">README.MD</code> both count as a README.
          </p>

          <ChecksView
            checks={SIGNALS.map((s) => ({
              id: s.id,
              label: s.label,
              description: s.description,
              fix: s.improveSuggestion,
            }))}
          />
        </Panel>
      </div>

      <div id="agents" className="mt-3.5 scroll-mt-20">
        <Panel>
          <PanelHeading>AI agents and their weights ({MODELS.length})</PanelHeading>

          <nav aria-label="Agents" className="mt-2 mb-1 flex flex-wrap gap-x-3 gap-y-1 text-[13px]">
            {MODELS.map((m) => (
              <a key={m.id} href={`#model-${m.id}`} className="dim-link">
                {m.label}
              </a>
            ))}
          </nav>

          <AgentWeightsView
            checks={WEIGHT_IDS}
            agents={MODELS.map((m) => ({
              id: m.id,
              label: introLabel(m.id),
              rationale: m.rationale,
              sources: m.sources.map((url): [string, string] => [url, sourceLabel(url)]),
              weights: Object.entries(m.weights)
                .sort(([, a], [, b]) => b - a)
                .map(([id, weight]): [number, number] => [WEIGHT_IDS.indexOf(id), weight]),
            }))}
          />
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>What we don&apos;t check yet</PanelHeading>
          <ul className="m-0 ml-5 list-disc text-[14.5px] leading-relaxed text-ink-dim">
            <li>Whether tests pass. We only check that they exist.</li>
            <li>Whether the linter runs without errors.</li>

            <li>Whether the dev setup (Makefile, Dockerfile) works end to end.</li>

            <li>
              Commit history, such as activity or contributor count. Clones are{" "}
              <code className="rounded border border-line bg-surface-2 px-1 py-0.5 font-mono text-xs">
                --depth 1 --single-branch
              </code>
              , and history says more about a repo&apos;s health than about how agents work in it.
            </li>

            <li>How well agents do on the repo. That comes with the v1.0.0 benchmark.</li>
          </ul>
        </Panel>
      </div>

      <div className="mt-3.5">
        <FaqSection heading="Questions" items={METHODOLOGY_FAQ} />
      </div>
      <LiveScoreNudge page="methodology" title="See these checks run on your repo" className="mt-5" />
    </>
  );
}
