"use client";

import { rowsItemList } from "@/lib/utils/board-item-list";
import type { RepoIdentity } from "@/lib/utils/repo-path";

import { JsonLd } from "./JsonLd";

/** Give it the same `rows` object as the table: the payload then carries the list once and a reference to it. */
export function HubListJsonLd({ rows, name }: { rows: RepoIdentity[]; name: string }) {
  return <JsonLd data={rowsItemList(rows, name)} />;
}
