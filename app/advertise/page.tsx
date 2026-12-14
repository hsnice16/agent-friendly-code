import type { Metadata } from "next";

import { AdvertiseForm } from "@/components/AdvertiseForm";
import { ExternalLink } from "@/components/ExternalLink";
import { IntentLink } from "@/components/IntentLink";
import { PageHeader } from "@/components/PageHeader";
import { Panel, PanelHeading } from "@/components/Panel";
import { ADVERTISE_UPDATED } from "@/lib/constants/legal";
import { staticPageMetadata } from "@/lib/page-meta";
import { ADVERTISE_PATH, REFUNDS_ANCHOR, SLOT_DAYS, SPONSOR_PRICE_USD, SPONSOR_SLOTS } from "@/lib/sponsors/config";
import { dodoConfig } from "@/lib/sponsors/dodo";
import { APP_HOST, CONTACT_EMAIL } from "@/lib/version";

export const metadata: Metadata = staticPageMetadata(ADVERTISE_PATH);

const BODY = "m-0 text-[14.5px] leading-relaxed text-ink-dim";
const LIST = "m-0 ml-5 list-disc text-[14.5px] leading-relaxed text-ink-dim [&>li+li]:mt-1";

function Mail() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="prose-link">
      {CONTACT_EMAIL}
    </a>
  );
}

export default function AdvertisePage() {
  return (
    <>
      <PageHeader
        crumbs={{ current: { name: "Advertise", path: ADVERTISE_PATH } }}
        updated={ADVERTISE_UPDATED}
        title="Advertise on Agent Friendly Code"
        lead={`$${SPONSOR_PRICE_USD} puts your logo, name, a line about what you do and a link on every page for ${SLOT_DAYS} days. ${SPONSOR_SLOTS} slots. Sponsorship never affects scores.`}
      />

      <Panel>
        <PanelHeading>Price and what you get</PanelHeading>
        <ul className={LIST}>
          <li>
            Your slot on every page: beside the content on wide screens, in a scrolling row near the top on laptops and
            phones. Seen by developers choosing and setting up AI coding agents.
          </li>
          <li>
            ${SPONSOR_PRICE_USD} once, in US dollars, for {SLOT_DAYS} days. Nothing renews or is charged again; to stay
            on, book again when it ends. Dodo Payments may show the price in your local currency, and adds any sales
            tax, GST or VAT at checkout.
          </li>
          <li>
            Live a few minutes after payment, with no review queue. We count your slot&apos;s views and clicks, and your
            link carries <code>?ref={APP_HOST}</code> so visits show in your own analytics. The link is marked{" "}
            <code>rel=&quot;sponsored&quot;</code>, and there are no tracking pixels.
          </li>
          <li>
            Sponsorship never affects scores, rankings or which repos are listed. Scores come only from{" "}
            <IntentLink href="/methodology" className="prose-link">
              the published checks
            </IntentLink>
            .
          </li>
        </ul>
      </Panel>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Book a slot</PanelHeading>
          {/* Fixed at build: Vercel applies a changed env var only on a redeploy anyway. */}
          <AdvertiseForm open={dodoConfig() !== null} />
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>What can&apos;t be advertised</PanelHeading>
          <p className={`${BODY} mb-2`}>A slot is removed, and refunded, if it links to or promotes:</p>
          <ul className={LIST}>
            <li>malware, phishing, scams, or anything illegal where it is offered;</li>
            <li>adult content, gambling, weapons, or drugs;</li>
            <li>hate, harassment, or deceptive claims, including impersonating another brand;</li>
            <li>a page that later redirects somewhere breaking these rules.</li>
          </ul>
        </Panel>
      </div>

      <div className="mt-3.5 scroll-mt-20" id={REFUNDS_ANCHOR}>
        <Panel>
          <PanelHeading>Refund policy</PanelHeading>
          <ul className={LIST}>
            <li>
              It&apos;s a single payment, so there is nothing to cancel. Once your slot is live, the unused part of the{" "}
              {SLOT_DAYS} days isn&apos;t refunded.
            </li>
            <li>If no slot is free by the time your payment arrives, it&apos;s refunded automatically.</li>
            <li>If we remove your slot for breaking the rules above, you&apos;re refunded in full.</li>
            <li>If your slot doesn&apos;t go live because of a problem on our side, you&apos;re refunded in full.</li>
            <li>
              To ask for a refund, email <Mail /> from the address you paid with. We reply within 3 working days, and
              refunds go back to the original payment method.
            </li>
          </ul>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Payments</PanelHeading>
          <p className={BODY}>
            <ExternalLink href="https://dodopayments.com">Dodo Payments</ExternalLink> is the merchant of record: it
            takes the payment, handles tax and sends the receipt. We never see your card details. See the{" "}
            <IntentLink href="/terms" className="prose-link">
              terms
            </IntentLink>{" "}
            and{" "}
            <IntentLink href="/privacy" className="prose-link">
              privacy policy
            </IntentLink>
            . Questions: <Mail />.
          </p>
        </Panel>
      </div>
    </>
  );
}
