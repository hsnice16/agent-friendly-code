import type { Metadata } from "next";

import { ActionEmbed } from "@/components/ActionEmbed";
import { ExternalLink } from "@/components/ExternalLink";
import { FaqSection } from "@/components/FaqSection";
import { IntentLink } from "@/components/IntentLink";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/PageHeader";
import { Panel, PanelHeading } from "@/components/Panel";
import { PAGE_COPY, staticPageMetadata } from "@/lib/page-meta";
import { PUBLISHER_JSON_LD } from "@/lib/site-json-ld";
import { ACTION_REPO_URL, ACTION_USES, APP_URL } from "@/lib/version";

import { ACTION_FAQ } from "./faq";

export const metadata: Metadata = staticPageMetadata("/action");

const CODE = "rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted";

const APPLICATION_JSON_LD = {
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": `${APP_URL}/action#app`,
      url: ACTION_REPO_URL,
      operatingSystem: "Linux",
      isAccessibleForFree: true,
      description: PAGE_COPY["/action"].description,
      name: "Agent Friendly Action",
      publisher: PUBLISHER_JSON_LD,
      applicationCategory: "DeveloperApplication",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      softwareRequirements: "GitHub Actions, Node.js 24",
      license: "https://opensource.org/licenses/MIT",
    },
  ],
};

export default function ActionPage() {
  return (
    <>
      <JsonLd data={APPLICATION_JSON_LD} />

      <PageHeader
        crumbs={{ current: { name: "GitHub Action", path: "/action" } }}
        title="Agent Friendly Action: score every pull request"
        lead={
          <>
            Comments on every pull request with how it changes your score for each agent, for example &ldquo;this PR
            drops your Claude Code score by 4.1 points because it removed CI config&rdquo;. It runs in your CI and needs
            no secret.
          </>
        }
      />

      <ActionEmbed actionUses={ACTION_USES} highlight="tip" />

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>How it works</PanelHeading>
          <ol className="m-0 ml-5 list-decimal text-[14.5px] leading-relaxed text-ink-dim">
            <li>
              <code className={CODE}>actions/checkout</code> with <code className="text-ink-dim">fetch-depth: 0</code>{" "}
              gives the action the pull request and its target branch's history.
            </li>

            <li>
              It scores both with the{" "}
              <IntentLink href="/methodology" className="prose-link">
                same checks and weights
              </IntentLink>{" "}
              as this site, fetching the target commit if it is missing.
            </li>

            <li>
              It posts or updates one comment, marked with{" "}
              <code className={CODE}>{"<!-- agent-friendly-action -->"}</code>. When it posts none, the report is in the
              run&apos;s job summary.
            </li>
          </ol>
        </Panel>
      </div>

      <div className="mt-3.5">
        <FaqSection heading="FAQ" items={ACTION_FAQ} />
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Source</PanelHeading>

          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            <ExternalLink href={ACTION_REPO_URL} iconSize={12}>
              {ACTION_REPO_URL.replace(/^https:\/\//, "")}
            </ExternalLink>{" "}
            — MIT-licensed. Listed on the{" "}
            <ExternalLink href="https://github.com/marketplace/actions/agent-friendly-score-diff">
              GitHub Marketplace
            </ExternalLink>{" "}
            under Code Quality / Continuous Integration.
          </p>
        </Panel>
      </div>
    </>
  );
}
