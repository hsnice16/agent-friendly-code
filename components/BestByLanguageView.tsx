"use client";

import type { LanguageBest } from "@/lib/best-by-language";
import { compactStars } from "@/lib/utils/format";
import { hubPath } from "@/lib/utils/language";
import { repoPath } from "@/lib/utils/repo-path";

import { IntentLink } from "./IntentLink";
import { ScoreNumber } from "./ScoreNumber";

// Client for payload size (AGENTS.md → Conventions).
export function BestByLanguageView({ rows, agent }: { rows: LanguageBest[]; agent: string }) {
  const title = `Best repo for ${agent} in each language`;
  return (
    <section className="mt-8 mb-4">
      <h2 id="best-by-language" className="m-0 mb-3 text-[18px] font-semibold tracking-tight">
        {title}
      </h2>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users scroll it */}
      <section className="table-wrap" tabIndex={0} aria-label={title}>
        <table className="data-table text-[14px]">
          <thead>
            <tr>
              <th scope="col">Language</th>
              <th scope="col">Repo</th>
              <th scope="col" className="wide-only text-right">
                Stars
              </th>
              <th scope="col" className="text-right">
                Score
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug}>
                <th scope="row" className="font-medium">
                  <IntentLink href={hubPath(r.slug)} className="prose-link">
                    {r.label}
                  </IntentLink>
                </th>
                <td>
                  <IntentLink href={repoPath(r)} className="ink-link cover-link [overflow-wrap:anywhere]">
                    {r.owner}/{r.name}
                  </IntentLink>
                </td>
                <td className="wide-only whitespace-nowrap text-right tabular-nums">{compactStars(r.stars)}</td>
                <td className="text-right">
                  <ScoreNumber score={r.score} size="sm" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </section>
  );
}
