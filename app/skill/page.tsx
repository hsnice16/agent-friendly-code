import type { Metadata } from "next";

import { CopySnippet } from "@/components/CopySnippet";
import { ExternalLink } from "@/components/ExternalLink";
import { FaqSection } from "@/components/FaqSection";
import { IntentLink } from "@/components/IntentLink";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/PageHeader";
import { Panel, PanelHeading } from "@/components/Panel";
import { SkillsShRail } from "@/components/SkillsShRail";
import { PAGE_COPY, staticPageMetadata } from "@/lib/page-meta";
import { SIGNALS } from "@/lib/scoring/signals";
import { MODELS } from "@/lib/scoring/weights";
import { PUBLISHER_JSON_LD } from "@/lib/site-json-ld";
import { CLAUDE_HOOK_SNIPPET, CODEX_HOOK_SNIPPET, SCORE_BANDS, SKILL_FAQ } from "@/lib/skill-content";
import { agentList } from "@/lib/utils/agent-list";
import {
  ACTION_REPO_URL,
  APP_URL,
  NPM_URL,
  NPX_CMD,
  SKILL_INSTALL_CMD,
  SKILL_LISTING_URL,
  SKILL_REPO_URL,
} from "@/lib/version";

export const metadata: Metadata = staticPageMetadata("/skill");

const APPLICATION_JSON_LD = {
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": `${APP_URL}/skill#app`,
      url: SKILL_REPO_URL,
      sameAs: [SKILL_LISTING_URL, NPM_URL],
      isAccessibleForFree: true,
      name: "Agent Friendly Skill",
      description: PAGE_COPY["/skill"].description,
      publisher: PUBLISHER_JSON_LD,
      operatingSystem: "macOS, Linux, Windows",
      applicationCategory: "DeveloperApplication",
      license: "https://opensource.org/licenses/MIT",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      softwareRequirements: "Node.js 20.9+",
    },
  ],
};

export default function SkillPage() {
  return (
    <>
      <JsonLd data={APPLICATION_JSON_LD} />
      <SkillsShRail />

      <PageHeader
        crumbs={{ current: { name: "Agent Skill", path: "/skill" } }}
        title="Agent Friendly Skill: score the repo you're in"
        lead={`A score for each of ${MODELS.length} agents, locally and offline, and a suggested model class.`}
      />

      <Panel tone="tip">
        <PanelHeading tone="tip" icon="play">
          Run it once
        </PanelHeading>
        <p className="m-0 mb-3 text-[14.5px] leading-relaxed text-ink-dim">
          No install and no agent needed. In the repo&apos;s top folder, with Node 20.9 or later:
        </p>

        <CopySnippet text={NPX_CMD} highlight="tip" event={{ name: "copy_install", tool: "npx" }} />

        <p className="mt-3 text-[12.5px] text-muted">
          Prints every agent&apos;s score and the top fixes, and writes nothing to the repo. In CI, add{" "}
          <code className="text-ink-dim">--min-score 70</code> to fail the job below that score.
        </p>
      </Panel>

      <div className="mt-3.5">
        <Panel tone="tip">
          <PanelHeading tone="tip" icon="download">
            Install the skill
          </PanelHeading>
          <p className="m-0 mb-3 text-[14.5px] leading-relaxed text-ink-dim">
            The{" "}
            <ExternalLink href="https://github.com/vercel-labs/skills" tone="ink">
              vercel-labs/skills
            </ExternalLink>{" "}
            CLI adds the skill to every agent you have set up.
          </p>

          <CopySnippet text={SKILL_INSTALL_CMD} highlight="tip" event={{ name: "copy_install", tool: "skill" }} />

          <p className="mt-3 text-[12.5px] text-muted">
            Then run <code className="text-ink-dim">/agent-friendly</code> (or however your agent runs skills) from the
            repo&apos;s top folder. You get all {MODELS.length} scores ({agentList()}) whichever agent runs it. For a
            public GitHub repo,{" "}
            <IntentLink href="/score" className="prose-link">
              Live Score
            </IntentLink>{" "}
            gives the same scores with no install.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>How it works</PanelHeading>

          <ol className="m-0 ml-5 list-decimal text-[14.5px] leading-relaxed text-ink-dim">
            <li>
              The agent runs <code className="text-ink-dim">node &lt;skill-dir&gt;/dist/index.js .</code>, one bundled
              file that needs only Node and never uses the network.
            </li>
            <li>
              It scores the current folder and warns if it has no project file (such as{" "}
              <code className="text-ink-dim">package.json</code>, <code className="text-ink-dim">go.mod</code>, a README
              or <code className="text-ink-dim">.git</code>), so the wrong folder can&apos;t quietly score low.
            </li>
            <li>
              It runs the same{" "}
              <IntentLink href="/methodology" className="prose-link">
                {SIGNALS.length} checks
              </IntentLink>{" "}
              as this site and scores each agent with the same weights.
            </li>
            <li>
              It names the agent the repo is best set up for and suggests a model class from the table below. Switching
              models is up to you.
            </li>
          </ol>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Which model for which score</PanelHeading>

          <p className="m-0 mb-3 text-[13px] text-muted">
            A model class, not a provider. Pick the exact model and switch with{" "}
            <code className="text-ink-dim">/model</code> (or your agent&apos;s equivalent).
          </p>

          {/* biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users can only scroll a focusable region */}
          <section className="table-wrap" tabIndex={0} aria-label="Suggested model class for each score band">
            <table className="data-table text-[13.5px]">
              <caption className="sr-only">Suggested model class for each score band</caption>
              <thead>
                <tr>
                  <th scope="col">Band</th>
                  <th scope="col">Score</th>
                  <th scope="col">Suggested model</th>
                </tr>
              </thead>

              <tbody>
                {SCORE_BANDS.map((b) => (
                  <tr key={b.band}>
                    <td className="font-medium text-ink">{b.band}</td>
                    <td className="whitespace-nowrap tabular-nums text-ink-dim">{b.range}</td>
                    <td className="text-ink-dim">{b.recommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel tone="info">
          <PanelHeading tone="info" icon="play">
            Optional: score at the start of every session
          </PanelHeading>
          <p className="m-0 mb-3 text-[14.5px] leading-relaxed text-ink-dim">
            Add a session-start hook to the matching settings file:
          </p>

          <p className="m-0 mb-1.5 text-[12.5px] font-medium text-muted">
            Claude Code · <code className="text-ink-dim">.claude/settings.json</code>
          </p>
          <CopySnippet
            text={CLAUDE_HOOK_SNIPPET}
            label="Claude Code hook"
            highlight="info"
            event={{ name: "copy_install", tool: "skill_hook" }}
          />

          <p className="mt-3 mb-1.5 text-[12.5px] font-medium text-muted">
            Codex CLI · <code className="text-ink-dim">.codex/hooks.json</code>
          </p>
          <CopySnippet
            text={CODEX_HOOK_SNIPPET}
            label="Codex CLI hook"
            highlight="info"
            event={{ name: "copy_install", tool: "skill_hook" }}
          />

          <p className="mt-3 text-[12.5px] text-muted">
            In other agents, run <code className="text-ink-dim">/agent-friendly</code> whenever you want a fresh score.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <FaqSection heading="FAQ" items={SKILL_FAQ} />
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Source</PanelHeading>

          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            <ExternalLink href={SKILL_REPO_URL} iconSize={12}>
              {SKILL_REPO_URL.replace(/^https:\/\//, "")}
            </ExternalLink>{" "}
            — MIT-licensed. Its scorer is a copy of this site&apos;s, shared with{" "}
            <ExternalLink href={ACTION_REPO_URL}>agent-friendly-action</ExternalLink>.
          </p>
        </Panel>
      </div>
    </>
  );
}
