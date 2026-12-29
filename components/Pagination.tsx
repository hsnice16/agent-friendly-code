import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import type { MouseEvent } from "react";

import { IntentLink } from "./IntentLink";

type Props = {
  page: number;
  label?: string;
  totalPages: number;
  hrefFor: (page: number) => string;
  /** Called before the link is followed; it may `preventDefault` to page in place. */
  onPageClick?: (page: number, e: MouseEvent) => void;
};

const BASE =
  "inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[13px] font-medium max-sm:min-h-[44px]";

const ACTIVE = "border-line bg-surface text-ink-dim hover:bg-surface-hover hover:text-ink";
const DISABLED = "cursor-not-allowed border-line/60 bg-transparent text-muted/60";

export function Pagination({ page, hrefFor, totalPages, label = "Pages", onPageClick }: Props) {
  const iconSize = 12;
  const canPrev = page > 1;
  const canNext = page < totalPages;

  const follow = (to: number) =>
    onPageClick &&
    ((e: MouseEvent<HTMLAnchorElement>) => {
      onPageClick(to, e);
      // Paged in place to either end, the link becomes a span and drops keyboard focus.
      const ends = to === 1 || to === totalPages;
      if (e.detail === 0 && e.defaultPrevented && ends) e.currentTarget.closest("nav")?.focus({ preventScroll: true });
    });

  const Prev = canPrev ? (
    <IntentLink
      rel="prev"
      scroll={!onPageClick}
      href={hrefFor(page - 1)}
      className={`${BASE} ${ACTIVE}`}
      onClick={follow(page - 1)}
    >
      <ArrowLeft size={iconSize} aria-hidden="true" />
      <span>Prev</span>
    </IntentLink>
  ) : (
    <span aria-disabled="true" className={`${BASE} ${DISABLED}`}>
      <ArrowLeft size={iconSize} aria-hidden="true" />
      <span>Prev</span>
    </span>
  );

  const Next = canNext ? (
    <IntentLink
      rel="next"
      scroll={!onPageClick}
      href={hrefFor(page + 1)}
      className={`${BASE} ${ACTIVE}`}
      onClick={follow(page + 1)}
    >
      <span>Next</span>
      <ArrowRight size={iconSize} aria-hidden="true" />
    </IntentLink>
  ) : (
    <span aria-disabled="true" className={`${BASE} ${DISABLED}`}>
      <span>Next</span>
      <ArrowRight size={iconSize} aria-hidden="true" />
    </span>
  );

  return (
    <nav aria-label={label} tabIndex={-1} className="flex items-center gap-2">
      {Prev}

      <span className="text-[13px] tabular-nums text-muted">
        {page} / {totalPages}
      </span>
      {Next}
    </nav>
  );
}
