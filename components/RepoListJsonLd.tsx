"use client";

import { type PackedRows, unpackRows } from "@/lib/utils/pack-rows";
import { type RepoIdentity, repoPath } from "@/lib/utils/repo-path";
import { APP_URL } from "@/lib/version";

import { JsonLd } from "./JsonLd";

/** A page's schema.org node, its ItemList still without the items. */
export type RepoListPage = Record<string, unknown> & { mainEntity: Record<string, unknown> };

/**
 * JSON-LD for a page that lists repos. Give it the same `rows` object as the table:
 * the payload then carries the list once and a reference to it.
 */
export function RepoListJsonLd<T extends RepoIdentity>({
  page,
  rows,
  graph = false,
}: {
  page: RepoListPage;
  rows: PackedRows<T>;
  graph?: boolean;
}) {
  const node = {
    ...page,
    mainEntity: {
      ...page.mainEntity,
      itemListElement: unpackRows(rows).map((r, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: `${r.owner}/${r.name}`,
        url: `${APP_URL}${repoPath(r)}`,
      })),
    },
  };
  return <JsonLd data={graph ? { "@graph": [node] } : node} />;
}
