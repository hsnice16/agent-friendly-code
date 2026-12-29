import type { MouseEvent, ReactNode } from "react";
import type { BoardRow } from "@/lib/board";
import { HOST_LABELS, type Host } from "@/lib/constants/hosts";
import type { SortDir, SortKey } from "@/lib/constants/sort";
import type { ModelId } from "@/lib/scoring/weights";
import type { PublicPromotion } from "@/lib/sponsors/promoted";
import { repoPath } from "@/lib/utils/repo-path";
import { BadgeAdoptedTag } from "./BadgeAdoptedTag";
import { BoardRowCells } from "./BoardRowCells";
import { IntentLink } from "./IntentLink";
import { Medal } from "./Medal";
import { PromotedRows } from "./PromotedRepos";
import { SortHeader } from "./SortHeader";

/** What a row shows; both a database row and a browser board row fit it. */
type TableRow = Omit<BoardRow, "id" | "description"> & { description?: string | null; rank?: number };

type Props = {
  q: string;
  page: number;
  rows: TableRow[];
  totalPages: number;
  activeLabel: string;
  host: Host | "all";
  badge?: boolean;
  /** Where `rows` (already the page's slice) start, for rows that carry no `rank`. */
  startIdx: number;
  clearSearchHref: string;
  /** Clears the search in place instead of following `clearSearchHref`. */
  onClearSearch?: () => void;
  clearBadgeHref?: string;
  onClearBadge?: () => void;
  /** Rows are about to be replaced by a re-cut that is still loading. */
  busy?: boolean;
  /** Rows show as placeholders until the re-cut loads (styled by `data-board-pending`). */
  loading?: boolean;
  /** Replaces the rows, e.g. when the board data failed to load. */
  notice?: ReactNode;
  /** Promoted repos head the rows, but not on a filtered cut, where they'd read as matches. */
  promoted?: { on: ModelId | "overall"; house: PublicPromotion[] };
  /** Makes the Stars and Score headers sort; the hubs' tables leave it out. */
  sorting?: { sort: SortKey; dir: SortDir; onSort: (sort: SortKey) => void };
};

// On the body, not each row: the board's HTML repeats a row's classes per row.
// Not on the notice row, whose cell keeps its own padding.
const ROW_CELLS =
  "board-cells *:[&>td]:border-b *:[&>td]:border-line *:[&>td]:px-3 *:[&>td]:py-[13px] *:[&>td]:text-[15px] *:last:[&>td]:border-b-0 sm:*:[&>td]:px-[18px]";

export function LeaderboardTable({
  q,
  host,
  badge = false,
  page,
  rows,
  startIdx,
  totalPages,
  activeLabel,
  clearSearchHref,
  onClearSearch,
  clearBadgeHref,
  onClearBadge,
  busy = false,
  loading = false,
  notice,
  promoted,
  sorting,
}: Props) {
  const inPlace = (fn?: () => void) =>
    fn
      ? (e: MouseEvent) => {
          e.preventDefault();
          fn();
          // The link goes with the empty state. Keyboard only (`detail` 0): on a phone it would open the keyboard.
          if (e.detail === 0) document.getElementById("repo-search")?.focus();
        }
      : undefined;
  const clearSearch = inPlace(onClearSearch);

  return (
    // `relative`: the cells' sr-only labels are absolute, and without it they escape the scroller and widen the page.
    <div
      aria-busy={busy || loading || undefined}
      className={`relative overflow-x-auto rounded-xl border border-line bg-surface transition-opacity ${busy ? "opacity-60" : ""}`}
    >
      <table className="w-full border-separate border-spacing-0">
        <caption className="sr-only">
          Leaderboard — page {page} of {totalPages} for {activeLabel}
          {host !== "all" ? `, ${HOST_LABELS[host]} repos` : ""}
          {badge ? ", only repos showing the badge" : ""}
          {q ? `, filtered by "${q}"` : ""}
        </caption>

        <thead>
          <tr className="bg-surface-2 [&>th]:border-b [&>th]:border-line [&>th]:px-3 [&>th]:py-3 [&>th]:text-[11.5px] [&>th]:font-semibold [&>th]:uppercase [&>th]:tracking-[0.08em] [&>th]:text-muted sm:[&>th]:px-[18px]">
            <th scope="col" className="w-[56px] text-left">
              <span className="sr-only">Rank</span>
            </th>
            <th scope="col" className="text-left">
              Repo
            </th>
            <SortHeader label="Stars" sortKey="stars" sorting={sorting} className="hidden sm:table-cell" />
            <SortHeader label="Score" sortKey="score" sorting={sorting} />
            <th scope="col" className="hidden w-[90px] text-left sm:table-cell">
              <span className="sr-only">External link</span>
            </th>
          </tr>
        </thead>

        <tbody data-board-rows className={notice || rows.length === 0 ? undefined : ROW_CELLS}>
          {notice ? (
            <tr>
              <td colSpan={5} className="p-11 text-center text-[13px] text-muted">
                {notice}
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={5} className="p-11 text-center text-[13px] text-muted">
                {q ? (
                  <>
                    No {host === "all" ? "" : `${HOST_LABELS[host]} `}repos match &ldquo;
                    <strong data-clarity-mask="true" className="wrap-anywhere text-ink">
                      {q}
                    </strong>
                    &rdquo;{badge && " with the badge on"}.{" "}
                    <IntentLink href={clearSearchHref} onClick={clearSearch} className="prose-link">
                      Clear search
                    </IntentLink>
                    {badge && clearBadgeHref && (
                      <>
                        {" "}
                        or{" "}
                        <IntentLink href={clearBadgeHref} onClick={inPlace(onClearBadge)} className="prose-link">
                          include repos without it
                        </IntentLink>
                      </>
                    )}
                    .
                  </>
                ) : badge ? (
                  <>
                    No {host === "all" ? "" : `${HOST_LABELS[host]} `}repo on this board shows the badge yet.{" "}
                    {clearBadgeHref ? (
                      <IntentLink href={clearBadgeHref} onClick={inPlace(onClearBadge)} className="prose-link">
                        Show every {host === "all" ? "" : `${HOST_LABELS[host]} `}repo
                      </IntentLink>
                    ) : null}
                  </>
                ) : (
                  <>
                    No repos yet. Run <code>bun run seed</code>.
                  </>
                )}
              </td>
            </tr>
          ) : (
            <>
              {promoted && !q && !badge && host === "all" && (
                <PromotedRows model={promoted.on} house={promoted.house} />
              )}
              {rows.map((r, i) => {
                const rank = r.rank ?? startIdx + i + 1;
                return (
                  <tr
                    // biome-ignore lint/suspicious/noArrayIndexKey: stable position keeps ScoreBar mounted so its transition runs across re-renders
                    key={i}
                  >
                    <td>
                      <Medal rank={rank} />
                    </td>
                    <BoardRowCells
                      repo={r}
                      href={repoPath(r)}
                      label={`View ${r.owner}/${r.name} details`}
                      score={r.score}
                    >
                      {r.badge_embedded ? <BadgeAdoptedTag /> : null}
                    </BoardRowCells>
                  </tr>
                );
              })}
            </>
          )}
        </tbody>
      </table>
    </div>
  );
}
