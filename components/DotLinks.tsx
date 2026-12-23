"use client";

import { IntentLink } from "./IntentLink";

export function DotLinks({ links }: { links: { href: string; label: string }[] }) {
  return links.map((l, i) => (
    <span key={l.href}>
      {i > 0 && " · "}
      <IntentLink href={l.href} className="prose-link">
        {l.label}
      </IntentLink>
    </span>
  ));
}
