import type { Metadata } from "next";
import Link from "next/link";

import { ExternalLink } from "@/components/ExternalLink";
import { IntentLink } from "@/components/IntentLink";
import { PageHeader } from "@/components/PageHeader";
import { Panel, PanelHeading } from "@/components/Panel";
import { legalDate, TERMS_UPDATED } from "@/lib/constants/legal";
import { staticPageMetadata } from "@/lib/page-meta";
import {
  ADVERTISE_PATH,
  PROMOTE_DAYS,
  PROMOTE_PATH,
  PROMOTE_PRICE_USD,
  REFUNDS_ANCHOR,
  SLOT_DAYS,
  SPONSOR_PRICE_USD,
} from "@/lib/sponsors/config";
import { APP_NAME, CONTACT_EMAIL, REPO_URL } from "@/lib/version";

const LAST_UPDATED = legalDate(TERMS_UPDATED);

export const metadata: Metadata = staticPageMetadata("/terms");

export default function TermsPage() {
  return (
    <>
      <PageHeader
        crumbs={{ current: { name: "Terms of use", path: "/terms" } }}
        title="Terms of use"
        lead={`What ${APP_NAME} is, how you may use it, and the limits of the information it provides.`}
      >
        <p className="mt-2 text-[13px] text-muted">Last updated: {LAST_UPDATED}.</p>
      </PageHeader>

      <Panel>
        <PanelHeading>Acceptance</PanelHeading>
        <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
          <span className="mr-0.5">{APP_NAME}</span> (the &ldquo;Service&rdquo;) is operated by Himanshu Singh, an
          individual in India. By accessing or using the Service, you agree to these Terms of Use. If you do not agree,
          do not use the Service.
        </p>
      </Panel>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>What we offer</PanelHeading>
          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            The Service is a free, public service that scores and ranks publicly accessible source-code repositories on
            GitHub, GitLab, and Bitbucket by static &ldquo;agent-friendliness&rdquo; signals — checks for certain files,
            their length and some of their contents, run against the files on each repository&apos;s default branch. The
            Service is an informational tool, provided as-is, on an as-available basis. The paid products are a sponsor
            slot and a repo promotion, described under &ldquo;Sponsors and payments&rdquo; below.
          </p>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-dim">
            The scoring is a directional signal derived from static heuristics. It is{" "}
            <strong className="text-ink">not</strong> a benchmark of how any AI coding agent actually performs on a
            repository, and it is not a substitute for your own evaluation.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Acceptable use</PanelHeading>
          <ul className="m-0 ml-5 list-disc text-[14.5px] leading-relaxed text-ink-dim">
            <li>
              Do not scrape, mirror, or abuse the Service or its API in ways that disrupt normal operation. Reasonable,
              polite programmatic access to the public endpoints is welcome.
            </li>
            <li className="mt-1">Do not use the Service to attempt to gain unauthorized access to any system.</li>
            <li className="mt-1">
              Do not submit content via linked GitHub issues that is unlawful, infringing, defamatory, or harmful.
            </li>
            <li className="mt-1">Do not misrepresent your affiliation with, or sponsorship by, the Service.</li>
          </ul>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Public scoring data</PanelHeading>
          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            Scores and signal results are computed by reading the latest commit of public repositories and running
            heuristics over its files. If you maintain a repository that appears here and believe its score is
            inaccurate, open an issue on the <ExternalLink href={`${REPO_URL}/issues`}>source repository</ExternalLink>{" "}
            and we will revisit it.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Intellectual property</PanelHeading>
          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            The Service&apos;s source code is released under the MIT License (see{" "}
            <ExternalLink href={`${REPO_URL}/blob/main/LICENSE`}>LICENSE</ExternalLink>). The textual content and visual
            design of this Service are © Himanshu Singh and provided for personal, non-commercial reading. All
            third-party trademarks (Claude Code, Grok Build, Cursor, Devin, Codex, Gemini, Kimi, Aider, OpenHands, Pi,
            GitHub, GitLab, Bitbucket, and others) belong to their respective owners.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Sponsors and payments</PanelHeading>
          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            A sponsor slot costs ${SPONSOR_PRICE_USD} (US dollars, plus any sales tax, GST or VAT added at checkout),
            paid once, and shows for {SLOT_DAYS} days; a repo promotion costs ${PROMOTE_PRICE_USD} on the same terms and
            shows for {PROMOTE_DAYS} days. Neither renews or is charged again. Slots are sold at{" "}
            <IntentLink href={ADVERTISE_PATH} className="prose-link">
              {ADVERTISE_PATH}
            </IntentLink>{" "}
            and promotions at{" "}
            <IntentLink href={PROMOTE_PATH} className="prose-link">
              {PROMOTE_PATH}
            </IntentLink>
            ; {ADVERTISE_PATH} states what may not be advertised and the{" "}
            <IntentLink href={`${ADVERTISE_PATH}#${REFUNDS_ANCHOR}`} className="prose-link">
              refund policy
            </IntentLink>
            ; those form part of these terms for buyers. Dodo Payments is the merchant of record and processes every
            payment. Neither affects scores or rankings: a promoted repo is pinned to the top of a leaderboard, tagged
            Promoted, showing the rank it already holds (none if it isn&apos;t on the board). We may remove a slot or
            promotion that breaks the rules, and refund it in full. Buyers are responsible for the content they link to.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Third-party links and content</PanelHeading>
          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            The Service links to repositories on third-party code hosts, to package registries, and to vendor
            documentation. We are not responsible for the content, policies, or availability of those third-party sites.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Disclaimer</PanelHeading>
          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            THE SERVICE IS PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; WITHOUT WARRANTIES OF ANY KIND,
            EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
            PURPOSE, AND NON-INFRINGEMENT. Scores may be inaccurate, out of date, or incomplete.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Limitation of liability</PanelHeading>
          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            To the maximum extent permitted by law, in no event shall the operator be liable for any indirect,
            incidental, special, consequential, or punitive damages, or any loss of profits, data, or goodwill, arising
            out of or in connection with your use of the Service.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Changes to these terms</PanelHeading>
          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            We may revise these Terms from time to time. The &ldquo;Last updated&rdquo; date reflects the most recent
            revision. Continued use of the Service after a change constitutes acceptance.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Governing law</PanelHeading>
          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            These Terms are governed by the laws of India, and the courts of India have jurisdiction over any dispute
            arising from them.
          </p>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Contact</PanelHeading>
          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            Questions or notices regarding these Terms:{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="prose-link">
              {CONTACT_EMAIL}
            </a>
            . See also our{" "}
            <Link href="/privacy" className="prose-link">
              Privacy Policy
            </Link>
            .
          </p>
        </Panel>
      </div>
    </>
  );
}
