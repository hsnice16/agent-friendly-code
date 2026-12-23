import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { HostPill } from "@/components/HostPill";
import { IntentLink } from "@/components/IntentLink";
import { Panel, PanelHeading } from "@/components/Panel";
import { ScoreNumber } from "@/components/ScoreNumber";
import type { RepoHost } from "@/lib/clients/github";
import { isRegistry } from "@/lib/clients/registries";
import { SUPPORTED_HOSTS } from "@/lib/live-score/supported";
import { lookupPackage } from "@/lib/package-lookup";
import { PACKAGE_PATH, packagePath } from "@/lib/utils/package-path";
import { liveScorePath, repoPath } from "@/lib/utils/repo-path";
import { DEFAULT_OG_IMAGE, OG_DEFAULTS, TWITTER_DEFAULTS } from "@/lib/version";

// Metadata and the page both need the answer; one registry call serves both.
const lookup = cache(lookupPackage);

// Params arrive with `%2F` still encoded, so a scoped npm name (`@types/node`) would never match.
function decodeName(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ registry: string; name: string }>;
}): Promise<Metadata> {
  const { registry, name: raw } = await params;
  const name = decodeName(raw);
  // Here too, or the 404 keeps this page's title.
  if (!isRegistry(registry) || name === null || (await lookup(registry, name)).status === "not_found") {
    notFound();
  }

  const title = `${registry}/${name}`;
  const path = packagePath(registry, name);
  const description = `How ready the ${registry} package "${name}" and its source repo are for AI coding agents.`;

  // Never indexed, scored or not: the page is a pointer to the source repo's
  // page, and filling it with that repo's numbers would only make a near-copy
  // competing with it in search. `follow` still passes the link on.
  return {
    robots: { index: false, follow: true },
    title,
    description,
    twitter: { ...TWITTER_DEFAULTS, images: [DEFAULT_OG_IMAGE], title, description },
    alternates: { canonical: path },
    openGraph: {
      ...OG_DEFAULTS,
      images: [DEFAULT_OG_IMAGE],
      title,
      description,
      url: path,
      type: "article",
    },
  };
}

export default async function Page({ params }: { params: Promise<{ registry: string; name: string }> }) {
  const { registry, name: raw } = await params;
  const name = decodeName(raw);

  if (!isRegistry(registry) || name === null) {
    notFound();
  }

  const result = await lookup(registry, name);
  if (result.status === "not_found") {
    notFound();
  }

  return (
    <>
      <Breadcrumbs
        parents={[{ name: "Packages", path: PACKAGE_PATH }]}
        current={{ name: `${registry}/${name}`, path: packagePath(registry, name) }}
      />

      <Panel>
        {/* Not a heading: it would come before the h1. */}
        <p className="m-0 mb-3.5 text-[12.5px] eyebrow text-muted">Package</p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-[13px] text-muted">{registry}</span>
          <span className="text-muted">/</span>
          <h1 className="m-0 break-all text-[22px] font-semibold tracking-tight">{name}</h1>
        </div>
      </Panel>

      {result.status === "scored" && (
        <div className="mt-3.5">
          <Panel>
            <PanelHeading>Score</PanelHeading>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2 break-all text-[16px] font-semibold">
                  {result.repo.owner}/{result.repo.name}
                  <HostPill host={result.repo.host} />
                </div>

                <IntentLink
                  href={repoPath(result.repo)}
                  className="tap-target mt-2 inline-flex items-center gap-1 text-sm dim-link"
                >
                  See the full score <ArrowRight size={14} weight="bold" aria-hidden="true" />
                </IntentLink>
              </div>

              <ScoreNumber score={result.repo.overall_score ?? 0} size="xl" />
            </div>
          </Panel>
        </div>
      )}

      {result.status === "not_scored" && (
        <div className="mt-3.5">
          <Panel>
            <PanelHeading>Not scored yet</PanelHeading>

            <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
              This package comes from{" "}
              <strong className="break-all text-ink">
                {result.repo.host}/{result.repo.owner}/{result.repo.name}
              </strong>
              , but that repo isn&apos;t on the leaderboard yet.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {/* No prefetch: the target scores the repo through host API calls. */}
              {SUPPORTED_HOSTS.includes(result.repo.host as RepoHost) && (
                <Link href={liveScorePath(result.repo)} prefetch={false} className="btn-primary btn-sm">
                  Score it now
                </Link>
              )}
              <a target="_blank" href={result.contact_url} rel="noopener noreferrer" className="btn-secondary btn-sm">
                Ask us to add it <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
              </a>
            </div>
          </Panel>
        </div>
      )}

      {result.status === "unavailable" && (
        <div className="mt-3.5">
          <Panel>
            <PanelHeading>Couldn&apos;t reach {registry}</PanelHeading>
            <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
              The registry didn&apos;t answer, so we can&apos;t tell which repo this package comes from. Refresh in a
              minute to try again.
            </p>
          </Panel>
        </div>
      )}

      {result.status === "unresolved" && (
        <div className="mt-3.5">
          <Panel>
            <PanelHeading>Couldn&apos;t find the source repo</PanelHeading>

            <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
              <span className="mr-1">{registry}</span> doesn&apos;t list a source repo for this package, or it lists one
              we can&apos;t read (such as a folder in a larger repo, or a self-hosted git server).
            </p>

            <a
              target="_blank"
              href={result.contact_url}
              rel="noopener noreferrer"
              className="mt-4 btn-secondary btn-sm"
            >
              Tell us the right link <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
            </a>
          </Panel>
        </div>
      )}
    </>
  );
}
