import { type ContributeRow, hasPolicies } from "@/lib/contribute";
import { type PackedRows, packRows } from "@/lib/utils/pack-rows";
import { shortenRepoUrl } from "@/lib/utils/repo-file-url";

import { type ContributeTableRow, ContributeTableView, type Props } from "./ContributeTableView";

/** Rows are cut to the table's columns before they cross to the client view: every prop ships in the payload. */
export function contributeTableRows(rows: ContributeRow[], showLanguage = true): PackedRows<ContributeTableRow> {
  return packRows(
    rows.map((r) => ({
      host: r.host,
      owner: r.owner,
      name: r.name,
      stars: r.stars,
      score: r.score,
      agentFile: r.agentFile,
      devSetup: r.devSetup,
      preCommit: r.preCommit,
      policy: r.policy?.label ?? null,
      policyUrl: r.policy?.url ? shortenRepoUrl(r, r.policy.url) : null,
      ...(showLanguage ? { language: r.language } : {}),
    })),
  );
}

export function ContributeTable({
  rows,
  showLanguage,
  caption,
}: Omit<Props, "rows" | "policy"> & { rows: ContributeRow[] }) {
  return (
    <ContributeTableView
      rows={contributeTableRows(rows, showLanguage)}
      policy={hasPolicies(rows)}
      caption={caption}
      showLanguage={showLanguage}
    />
  );
}
