import type { MouseEvent, ReactNode } from "react";

import { compactStars, hostLabel } from "@/lib/utils/format";
import { sanitizeDescription } from "@/lib/utils/repo-about";

import { HostPill } from "./HostPill";
import { IntentLink } from "./IntentLink";
import { OwnRepoTag } from "./OwnRepoTag";
import { ScoreCell } from "./ScoreCell";

type Repo = {
  host: string;
  owner: string;
  name: string;
  url: string;
  stars: number | null;
  description?: string | null;
};

/** Every cell after the rank, shared by board rows and promoted rows so the two can't drift. */
export function BoardRowCells({
  repo,
  href,
  label,
  score,
  promoted,
  children,
}: {
  repo: Repo;
  href: string;
  label: string;
  score: number | null;
  /** The row opens the repo on its host, which is what a promotion buys; `href` moves to the score. */
  promoted?: { paid: boolean; onOpen: () => void; onScore: (e: MouseEvent) => void };
  /** Tags after the host pill. */
  children?: ReactNode;
}) {
  const description = sanitizeDescription(repo.description);
  // A promoted link sends no `noreferrer`, so the host's traffic page shows the buyer visits from here.
  const rel = promoted ? `${promoted.paid ? "sponsored " : ""}noopener` : "noopener noreferrer";
  return (
    <>
      <td>
        {promoted ? (
          <a
            href={repo.url}
            rel={rel}
            target="_blank"
            aria-label={label}
            className="ink-link cover-link"
            onClick={promoted.onOpen}
          >
            {repo.owner}/<wbr />
            {repo.name}
            {/* Phones hide the last column, and with it the sign that the row leaves the site. */}
            <span aria-hidden="true" className="icon-out ml-1 sm:hidden" />
          </a>
        ) : (
          <IntentLink href={href} aria-label={label} className="ink-link cover-link">
            {repo.owner}/<wbr />
            {repo.name}
          </IntentLink>
        )}
        <OwnRepoTag repo={repo} />
        <HostPill host={repo.host} />
        {children}
        {/* No title tooltip: the row's link overlay covers it, and the repo page has the full text. */}
        {description && <p className="row-desc">{description}</p>}
      </td>
      <td>
        <span>{compactStars(repo.stars)}</span>
      </td>
      <td>
        {promoted ? (
          <IntentLink
            href={href}
            aria-label={`Score ${(score ?? 0).toFixed(1)}: see what ${repo.owner}/${repo.name} was checked on`}
            className="tap-target relative block transition-opacity hover:opacity-70"
            data-own-target
            onClick={promoted.onScore}
          >
            <ScoreCell score={score} />
          </IntentLink>
        ) : (
          <ScoreCell score={score} />
        )}
      </td>
      {/* Below `sm` the table would scroll sideways; the repo page links the host anyway. */}
      <td>
        <a
          href={repo.url}
          rel={rel}
          target="_blank"
          // A promoted row's name already is this link.
          {...(promoted
            ? { "aria-hidden": true, tabIndex: -1 }
            : { "aria-label": `Open ${repo.owner}/${repo.name} on ${hostLabel(repo.host)} (new tab)` })}
          className="dim-link"
          onClick={promoted?.onOpen}
        >
          open <span aria-hidden="true" className="icon-out" />
        </a>
      </td>
    </>
  );
}
