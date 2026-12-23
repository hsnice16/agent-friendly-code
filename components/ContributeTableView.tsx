"use client";

import { compactStars } from "@/lib/utils/format";
import { type PackedRows, unpackRows } from "@/lib/utils/pack-rows";
import { restoreRepoUrl } from "@/lib/utils/repo-file-url";
import { repoPath } from "@/lib/utils/repo-path";

import { IntentLink } from "./IntentLink";
import { ScoreNumber } from "./ScoreNumber";

// On a phone the repo, its score and whether it has an agent file are the pick; the rest is on the repo page.
const WIDE_ONLY = "wide-only";

function Mark({ on, title }: { on: boolean; title?: string }) {
  return on ? (
    <>
      {/* A glyph, not the icon: 200 SVGs, each in the page's HTML, were a third of the page. */}
      <span aria-hidden="true" className="text-ok">
        ✓
      </span>
      <span className="sr-only">Yes{title ? `: ${title}` : ""}</span>
    </>
  ) : (
    <>
      <span aria-hidden="true" className="text-muted">
        —
      </span>
      <span className="sr-only">No</span>
    </>
  );
}

export type ContributeTableRow = {
  host: string;
  owner: string;
  name: string;
  stars: number | null;
  score: number | null;
  agentFile: string | null;
  devSetup: boolean;
  preCommit: boolean;
  policy: string | null;
  /** Through shortenRepoUrl. */
  policyUrl: string | null;
  /** Only with showLanguage. */
  language?: string | null;
};

export type Props = {
  rows: PackedRows<ContributeTableRow>;
  caption: string;
  /** Off in a one-language section, where every row would repeat it. */
  showLanguage?: boolean;
  /** Whether any row has a policy, so the column shows. */
  policy: boolean;
};

export function ContributeTableView({ rows, caption, showLanguage = true, policy }: Props) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users can only scroll a focusable region
    <section className="table-wrap" tabIndex={0} aria-label={caption}>
      <table className={`data-table contribute-cells ${showLanguage ? "with-language" : ""} text-[14px]`}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-8 text-right">
              #
            </th>
            <th scope="col">Repo</th>
            {showLanguage && (
              <th scope="col" className={WIDE_ONLY}>
                Language
              </th>
            )}
            <th scope="col" className={`text-right ${WIDE_ONLY}`}>
              Stars
            </th>
            <th scope="col" className="text-right">
              Score
            </th>
            <th scope="col" className="text-center">
              Agent file
            </th>
            <th scope="col" className={`text-center ${WIDE_ONLY}`}>
              Dev setup
            </th>
            <th scope="col" className={`text-center ${WIDE_ONLY}`}>
              Pre-commit
            </th>
            {policy && (
              <th scope="col" className={WIDE_ONLY}>
                AI policy
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {unpackRows(rows).map((r, i) => (
            <tr key={repoPath(r)}>
              <td>{i + 1}</td>
              <td>
                <IntentLink href={repoPath(r)} className="font-medium ink-link cover-link">
                  {r.owner}/<wbr />
                  {r.name}
                </IntentLink>
              </td>
              {showLanguage && <td>{r.language ?? "—"}</td>}
              <td>{compactStars(r.stars)}</td>
              <td>
                <ScoreNumber score={r.score ?? 0} size="sm" />
              </td>
              <td title={r.agentFile ?? undefined}>
                <Mark on={r.agentFile != null} title={r.agentFile ?? undefined} />
              </td>
              <td>
                <Mark on={r.devSetup} />
              </td>
              <td>
                <Mark on={r.preCommit} />
              </td>
              {policy && (
                <td>
                  {r.policyUrl ? (
                    <a
                      href={restoreRepoUrl(r, r.policyUrl)}
                      target="_blank"
                      rel="nofollow noopener noreferrer"
                      className="prose-link"
                    >
                      {r.policy}
                      <span className="sr-only"> (new tab)</span>
                    </a>
                  ) : (
                    (r.policy ?? (r.host === "github" ? "none found" : "not scanned"))
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
