"use client";

import { IntentLink } from "./IntentLink";
import { LINK } from "./link-class";

type Props = {
  items: { label: string; value: string; href?: string }[];
  className?: string;
};

/** One line per item, its figure on the right; an item with an `href` is one target. */
export function StatList({ items, className = "link-list" }: Props) {
  return (
    <ul className={className}>
      {items.map((s) => (
        <li key={s.label} className="flex items-baseline justify-between gap-3 link-row">
          {s.href ? (
            <IntentLink href={s.href} className={`${LINK} cover-link`}>
              {s.label}
            </IntentLink>
          ) : (
            <span>{s.label}</span>
          )}
          <span className="tabular-nums">{s.value}</span>
        </li>
      ))}
    </ul>
  );
}
