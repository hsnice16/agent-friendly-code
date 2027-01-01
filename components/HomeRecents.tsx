"use client";

import { type ReactNode, useEffect, useState } from "react";

import { type RecentScore, readRecents } from "@/lib/live-score/recents";
import { liveScorePath, repoPath } from "@/lib/utils/repo-path";

import { IntentLink } from "./IntentLink";

/** A returning visitor's last repo, in place of `children` at the same height, so the board doesn't move. */
export function HomeRecents({ children }: { children: ReactNode }) {
  const [last, setLast] = useState<RecentScore | null>(null);

  useEffect(() => {
    setLast(readRecents()[0] ?? null);
  }, []);

  if (!last) return children;

  return (
    <p className="m-0 mt-2.5 flex items-baseline gap-x-1.5 max-sm:min-h-[49px] text-[13px] text-muted">
      <span className="shrink-0">Check again:</span>
      <IntentLink
        href={last.board ? repoPath(last) : liveScorePath(last)}
        className="min-w-0 truncate font-medium text-tip hover:text-ink"
      >
        {last.owner}/{last.name}
      </IntentLink>
      <span className="shrink-0 tabular-nums">was {last.score.toFixed(1)}</span>
      <IntentLink href="/score" className="ml-auto shrink-0 dim-link max-sm:hidden">
        All your scores
      </IntentLink>
    </p>
  );
}
