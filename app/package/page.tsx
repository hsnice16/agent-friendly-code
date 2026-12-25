import type { Metadata } from "next";

import { IntentLink } from "@/components/IntentLink";
import { PackageLookupForm } from "@/components/PackageLookupForm";
import { PageHeader } from "@/components/PageHeader";
import { Panel, PanelHeading } from "@/components/Panel";
import { getTopPackagesByRegistry } from "@/lib/db";
import { staticPageMetadata } from "@/lib/page-meta";
import { PACKAGE_PATH, packagePath } from "@/lib/utils/package-path";

export const metadata: Metadata = staticPageMetadata(PACKAGE_PATH);

const EXAMPLES = [
  { registry: "npm", name: "axios" },
  { registry: "npm", name: "react" },
  { registry: "cargo", name: "serde" },
  { registry: "pypi", name: "requests" },
] as const;

const TOP_REGISTRIES = ["npm", "pypi", "cargo"] as const;
const TOP_LIMIT_PER_REGISTRY = 6;

export default function PackageIndexPage() {
  const topRows = TOP_REGISTRIES.flatMap((registry) =>
    getTopPackagesByRegistry(registry, TOP_LIMIT_PER_REGISTRY).map((row) => ({ registry, ...row })),
  ).sort((a, b) => b.score - a.score);

  return (
    <>
      <PageHeader
        crumbs={{ current: { name: "Packages", path: PACKAGE_PATH } }}
        title="Packages"
        lead="Type an npm, PyPI or crates.io package name to see how ready its source repo is for AI coding agents."
      />

      <Panel tone="tip">
        <PanelHeading tone="tip" icon="package">
          Look up a package
        </PanelHeading>

        <PackageLookupForm />

        <p className="mt-3 text-[13.5px] text-muted">
          Want JSON instead?{" "}
          <code className="wrap-anywhere text-ink-dim">/api/package/&lt;registry&gt;/&lt;name&gt;</code>
        </p>
      </Panel>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>Try one</PanelHeading>

          <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
            {EXAMPLES.map(({ registry, name }) => (
              <li key={`${registry}/${name}`}>
                <IntentLink href={packagePath(registry, name)} className="block tile text-ink">
                  <span className="font-mono text-[13px] text-muted">{registry}</span>
                  <span className="mx-1.5 text-muted">/</span>
                  <span className="font-medium">{name}</span>
                </IntentLink>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-3.5">
        <Panel>
          <PanelHeading>What if a package has no score yet?</PanelHeading>
          <p className="m-0 text-[14.5px] leading-relaxed text-ink-dim">
            The page shows the source repo we found, a button to score it now if it is on GitHub, and a{" "}
            <strong className="text-ink">ready-made GitHub issue</strong> asking us to add it to the leaderboard. If the
            package lists no source link we can read, the issue asks you for one.
          </p>
        </Panel>
      </div>

      {topRows.length > 0 && (
        <>
          <hr className="my-9 border-0 border-t border-dotted border-line" />

          <Panel>
            <PanelHeading>Top-scoring packages in each registry</PanelHeading>

            <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
              {topRows.map((row) => (
                <li key={`${row.registry}/${row.name}`}>
                  <IntentLink
                    href={packagePath(row.registry, row.name)}
                    className="flex items-center justify-between tile text-ink"
                  >
                    <span className="truncate">
                      <span className="font-mono text-[13px] text-muted">{row.registry}</span>
                      <span className="mx-1.5 text-muted">/</span>
                      <span className="font-medium">{row.name}</span>
                    </span>
                    <span className="ml-3 shrink-0 tabular-nums text-[13px] text-muted">{row.score.toFixed(1)}</span>
                  </IntentLink>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      )}
    </>
  );
}
