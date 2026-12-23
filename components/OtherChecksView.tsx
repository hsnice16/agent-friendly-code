"use client";

import { checkPath } from "@/lib/utils/check-slug";

import { IntentLink } from "./IntentLink";

export function OtherChecksView({ checks }: { checks: [id: string, label: string][] }) {
  return (
    <nav
      aria-label="Other checks"
      className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-muted"
    >
      <span>Other checks:</span>
      {checks.map(([id, label]) => (
        <IntentLink key={id} href={checkPath(id)} className="dim-link">
          {label}
        </IntentLink>
      ))}
    </nav>
  );
}
