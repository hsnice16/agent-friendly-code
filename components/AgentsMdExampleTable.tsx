import type { ExampleRow } from "@/lib/agents-md-examples";
import { type PackedRows, packRows } from "@/lib/utils/pack-rows";
import { shortenRepoUrl } from "@/lib/utils/repo-file-url";

import { AgentsMdExampleTableView, type ExampleTableRow, type Props } from "./AgentsMdExampleTableView";

/** Rows cut to the columns shown: a client view's props are its payload (AGENTS.md → Conventions). */
export function exampleTableRows(rows: ExampleRow[], showLanguage: boolean): PackedRows<ExampleTableRow> {
  return packRows(
    rows.map((r) => ({
      host: r.host,
      owner: r.owner,
      name: r.name,
      file: r.file,
      fileUrl: r.fileUrl && shortenRepoUrl(r, r.fileUrl),
      length: r.length,
      stars: r.stars,
      score: r.score,
      ...(showLanguage ? { language: r.language } : {}),
    })),
  );
}

export function AgentsMdExampleTable({
  rows,
  showLanguage = true,
  caption,
}: Omit<Props, "rows"> & { rows: ExampleRow[] }) {
  return (
    <AgentsMdExampleTableView
      rows={exampleTableRows(rows, showLanguage)}
      caption={caption}
      showLanguage={showLanguage}
    />
  );
}
