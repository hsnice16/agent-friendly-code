import type { MouseEvent, ReactNode } from "react";

import { compactStars } from "@/lib/utils/format";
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
  onClick,
  onOpenClick,
  children,
}: {
  repo: Repo;
  href: string;
  label: string;
  score: number | null;
  onClick?: (e: MouseEvent) => void;
  onOpenClick?: () => void;
  /** Tags after the host pill. */
  children?: ReactNode;
}) {
  const description = sanitizeDescription(repo.description);
  return (
    <>
      <td>
        <IntentLink href={href} aria-label={label} className="ink-link cover-link" onClick={onClick}>
          {repo.owner}/<wbr />
          {repo.name}
        </IntentLink>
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
        <ScoreCell score={score} />
      </td>
      {/* Below `sm` the table would scroll sideways; the repo page links the host anyway. */}
      <td>
        <a
          href={repo.url}
          rel="noopener noreferrer"
          target="_blank"
          aria-label={`Open ${repo.owner}/${repo.name} on ${repo.host} (new tab)`}
          className="dim-link"
          onClick={onOpenClick}
        >
          open <span aria-hidden="true" className="icon-out" />
        </a>
      </td>
    </>
  );
}
