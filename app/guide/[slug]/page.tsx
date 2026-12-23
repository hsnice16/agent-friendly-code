import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CodeText } from "@/components/CodeText";
import { DotLinks } from "@/components/DotLinks";
import { FaqSection } from "@/components/FaqSection";
import { GuideSections } from "@/components/GuideSections";
import { JsonLd } from "@/components/JsonLd";
import { LiveScoreNudge } from "@/components/LiveScoreNudge";
import { PageHeader } from "@/components/PageHeader";
import { SourceLinks } from "@/components/SourceLinks";
import { languageExampleLinks } from "@/lib/agents-md-example-links";
import { AUTHOR_JSON_LD } from "@/lib/author";
import { GUIDES, guideBySlug } from "@/lib/guides";
import { guideModified } from "@/lib/guides/modified";
import { fillStats, getGuideStats } from "@/lib/guides/stats";
import { getAgentsMdExamples } from "@/lib/leaderboard-files";
import { distinctSourceLabels } from "@/lib/leaderboard-model-panel";
import { PUBLISHER_JSON_LD } from "@/lib/site-json-ld";
import { GUIDE_CRUMB, guidePath } from "@/lib/utils/guide-path";
import { ogImage } from "@/lib/utils/og-image";
import { pageTitle } from "@/lib/utils/page-title";
import { APP_URL, OG_DEFAULTS, TWITTER_DEFAULTS } from "@/lib/version";

type Params = Promise<{ slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const g = guideBySlug((await params).slug);
  if (!g) return {};
  const stats = getGuideStats();
  const title = fillStats(g.title, stats);
  const description = fillStats(g.description, stats);
  const path = guidePath(g.slug);

  const image = ogImage(path, title);
  return {
    title: pageTitle(title),
    description,
    alternates: { canonical: path },
    twitter: { ...TWITTER_DEFAULTS, images: [image], title, description },
    openGraph: { ...OG_DEFAULTS, images: [image], title, description, url: path, type: "article" },
  };
}

export default async function GuidePage({ params }: { params: Params }) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();

  const stats = getGuideStats();
  const fill = (text: string) => fillStats(text, stats);
  const path = guidePath(g.slug);
  const modified = guideModified(g);
  const title = fill(g.title);

  return (
    <>
      <JsonLd
        data={{
          "@type": "TechArticle",
          headline: title,
          description: fill(g.description),
          url: `${APP_URL}${path}`,
          image: `${APP_URL}${ogImage(path, title).url}`,
          about: g.about.map((name) => ({ "@type": "Thing", name })),
          citation: g.sources,
          datePublished: g.published,
          dateModified: modified,
          author: AUTHOR_JSON_LD,
          publisher: PUBLISHER_JSON_LD,
        }}
      />
      <PageHeader
        crumbs={{ parents: [GUIDE_CRUMB], current: { name: g.name, path } }}
        title={title}
        lead={<CodeText text={fill(g.lead)} />}
        updated={modified}
      />

      <div className="flex flex-col gap-3.5">
        <GuideSections
          sections={g.sections}
          url={`${APP_URL}${path}`}
          fill={fill}
          examples={getAgentsMdExamples().rows}
        />

        {g.faq && g.faq.length > 0 && (
          <FaqSection heading="Questions people ask" items={g.faq.map((f) => ({ q: fill(f.q), a: fill(f.a) }))} />
        )}
      </div>
      <LiveScoreNudge page="guide" className="mt-5" />

      {g.sources.length > 0 && (
        <p className="mt-5 mb-0 text-[13px] text-muted">
          From the docs: <SourceLinks urls={g.sources} labels={distinctSourceLabels(g.sources)} />
        </p>
      )}
      {g.languageExamples && (
        <p className="mt-2 mb-0 text-[13px] text-muted">
          AGENTS.md examples by language: <DotLinks links={languageExampleLinks(getAgentsMdExamples())} />
        </p>
      )}
      <p className="mt-2 mb-0 text-[13px] text-muted">
        Related: <DotLinks links={g.related} />
      </p>
    </>
  );
}
