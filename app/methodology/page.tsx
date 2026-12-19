import type { Metadata } from "next";

import { CodeText } from "@/components/CodeText";
import { ExternalLink } from "@/components/ExternalLink";
import { FaqSection } from "@/components/FaqSection";
import { IntentLink } from "@/components/IntentLink";
import { LiveScoreNudge } from "@/components/LiveScoreNudge";
import { PageHeader } from "@/components/PageHeader";
import { Panel, PanelHeading } from "@/components/Panel";
import { weightsChangedText } from "@/lib/changelog";
import { sourceLabel } from "@/lib/leaderboard-model-panel";
import { introLabel } from "@/lib/model-labels";
import { staticPageMetadata } from "@/lib/page-meta";
import { SIGNALS } from "@/lib/scoring/signals";
import { MODELS } from "@/lib/scoring/weights";
import { checkPath } from "@/lib/utils/check-path";
import { APP_NAME } from "@/lib/version";
import { METHODOLOGY_FAQ } from "./faq";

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
          Scores come from <strong className="text-ink">file checks</strong>: whether a file exists, and how long it is.
          No agent is run. Each agent&apos;s weights follow <strong className="text-ink">its own docs</strong> (Sources,
          under each agent) but aren&apos;t yet measured against real runs; that is v1.0.0 on the{" "}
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
            <code className="font-mono text-[12.5px] text-ink">1.0</code>. For the instructions file and skills, each
            agent's pass counts only the files its docs say it reads: a CLAUDE.md earns nothing from Codex.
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

          <ul className="m-0 list-none p-0">
            {SIGNALS.map((s) => (
              <li
                key={s.id}
                className="flex flex-col gap-2 py-3 link-row sm:grid sm:grid-cols-[160px_1fr] sm:items-start sm:gap-5"
              >
                <div className="text-[14.5px]">
                  <IntentLink href={checkPath(s.id)} className="font-medium ink-link cover-link">
                    {s.label}
                  </IntentLink>
                  <div className="mt-0.5 font-mono text-[11.5px] text-muted">{s.id}</div>
                </div>

                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <div className="text-sm text-ink-dim">
                    <CodeText text={s.description} />
                  </div>
                  <div className="mt-1.5 text-[13px] text-muted">
                    <strong className="text-ink-dim">Improve:</strong> <CodeText text={s.improveSuggestion} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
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

          <ul className="m-0 list-none p-0">
            {MODELS.map((m) => (
              <li key={m.id} id={`model-${m.id}`} className="scroll-mt-20 border-b border-line py-3 last:border-b-0">
                <div className="text-[15px] font-medium">{introLabel(m.id)}</div>
                <div className="mt-1 text-[13.5px] text-ink-dim">
                  <CodeText text={m.rationale} />
                </div>

                {m.sources.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[12.5px] text-muted">
                    <span>Sources:</span>

                    {m.sources.map((url) => (
                      <ExternalLink key={url} href={url} title={url}>
                        {sourceLabel(url)}
                      </ExternalLink>
                    ))}
                  </div>
                )}

                <details className="mt-2 text-[13px] text-muted">
                  {/* The padding makes a 44px tap target; the margin gives the space back. */}
                  <summary className="-my-2.5 cursor-pointer py-2.5 hover:text-ink">Weights</summary>

                  <pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-surface-2 px-3 py-2 font-mono text-xs leading-relaxed">
                    {Object.entries(m.weights)
                      .sort(([, a], [, b]) => b - a)
                      .map(([k, v]) => `${k.padEnd(16)} ${v.toFixed(2)}`)
                      .join("\n")}
                  </pre>
                </details>
              </li>
            ))}
          </ul>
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
