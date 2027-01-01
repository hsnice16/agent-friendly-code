import type { Metadata } from "next";

import { IntentLink } from "@/components/IntentLink";
import { PageHeader } from "@/components/PageHeader";
import { Panel, PanelHeading } from "@/components/Panel";
import { PromoteForm } from "@/components/PromoteForm";
import { PROMOTE_UPDATED } from "@/lib/constants/legal";
import { staticPageMetadata } from "@/lib/page-meta";
import { ADVERTISE_PATH, PROMOTE_DAYS, PROMOTE_PATH, PROMOTE_PRICE_USD, REFUNDS_ANCHOR } from "@/lib/sponsors/config";
import { dodoConfig } from "@/lib/sponsors/dodo";

export const metadata: Metadata = staticPageMetadata(PROMOTE_PATH);

const LIST = "m-0 ml-5 list-disc text-[14.5px] leading-relaxed text-ink-dim [&>li+li]:mt-1";

export default function PromotePage() {
  return (
    <>
      <PageHeader
        crumbs={{ current: { name: "Promote", path: PROMOTE_PATH } }}
        updated={PROMOTE_UPDATED}
        title="Promote your repo"
        lead={`$${PROMOTE_PRICE_USD} pins your repo to the top of the leaderboards for ${PROMOTE_DAYS} days, tagged Promoted. Its rank and score stay what the checks give it.`}
      />

      <Panel>
        <PanelHeading>What you get</PanelHeading>
        <ul className={LIST}>
          <li>
            Your repo at the top of the leaderboard on the home page and every agent&apos;s board, with its real rank
            and score. A click opens it on GitHub, GitLab or Bitbucket; the score links to its page here. If several
            repos are promoted, all show, in a new order each visit. Searches and filters show results only.
          </li>
          <li>
            Any public repo on the board, or any public GitHub repo Live Score can score: one not on the board yet is
            scored at checkout and shows without a rank.
          </li>
          <li>
            ${PROMOTE_PRICE_USD} once, in US dollars, for {PROMOTE_DAYS} days. Nothing renews; buying again for a repo
            already promoted adds its days after the current run. Dodo Payments adds any sales tax, GST or VAT at
            checkout.
          </li>
          <li>
            The ranking itself never changes: your repo keeps its own place further down too. The{" "}
            <IntentLink href={`${ADVERTISE_PATH}#${REFUNDS_ANCHOR}`} className="prose-link">
              rules and refund policy
            </IntentLink>{" "}
            are the same as for sponsor slots.
          </li>
        </ul>
      </Panel>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Promote a repo</PanelHeading>
          {/* Fixed at build: Vercel applies a changed env var only on a redeploy anyway. */}
          <PromoteForm open={dodoConfig()?.promoteProductId != null} />
        </Panel>
      </div>
    </>
  );
}
