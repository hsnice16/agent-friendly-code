import Link from "next/link";
import { type ComponentProps, memo, useEffect, useRef } from "react";

import { type BoardQuery, isRecut } from "@/lib/board";
import type { ModelId } from "@/lib/scoring/weights";
import { leaderboardHref } from "@/lib/utils/leaderboard-href";

import { IntentLink } from "./IntentLink";
import { pillClass } from "./pill-class";

type BoardId = ModelId | "overall";

function NoPrefetchLink(props: Omit<ComponentProps<typeof Link>, "prefetch">) {
  return <Link {...props} prefetch={false} />;
}

type Props = {
  agents: { id: BoardId; label: string }[];
  selected: BoardId;
  /** Each pill keeps the current search, filter and sort. */
  query: BoardQuery;
};

/**
 * Agent pills fed labels by the server, so the client bundle skips the
 * weights. Memoized: the board re-renders on every keystroke.
 */
export const BoardAgentPills = memo(function BoardAgentPills({ agents, selected, query }: Props) {
  // A re-cut address changes with every keystroke; only the plain boards are
  // worth fetching ahead, and only on intent: in the viewport every pill fetched
  // another whole board.
  const Pill = isRecut(query) ? NoPrefetchLink : IntentLink;
  const row = useRef<HTMLElement>(null);
  // On a phone the row scrolls, and a board reached from search can be one
  // whose pill starts off screen. Once per mount: each board is its own page.
  // scrollLeft, not scrollIntoView, which can also move the page.
  useEffect(() => {
    const nav = row.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, []);
  return (
    <nav ref={row} aria-label="Pick an AI agent" className="mb-4 pill-row">
      {agents.map((a) => (
        <Pill
          key={a.id}
          href={leaderboardHref({ ...query, model: a.id, page: 1 })}
          aria-current={selected === a.id ? "true" : undefined}
          className={pillClass(selected === a.id)}
        >
          {a.label}
        </Pill>
      ))}
    </nav>
  );
});
