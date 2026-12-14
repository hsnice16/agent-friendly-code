"use client";

import { ArrowRight } from "@phosphor-icons/react";

import type { ScoreNudgePage } from "@/lib/analytics-events";

import { TrackedLink } from "./TrackedLink";

// Visitors arrive searching for something other than their own repo; the form
// lives on the home page and /score, so this only points at it.
// Client: see AGENTS.md → Conventions.
export function LiveScoreNudge({
  page,
  title = "Is your repo ready for AI agents?",
  className = "mt-3.5",
}: {
  page: ScoreNudgePage;
  title?: string;
  className?: string;
}) {
  return (
    // The button covers the card: visitors clicked the heading expecting it to go somewhere.
    <aside className={`callout relative flex flex-wrap items-center gap-x-4 gap-y-3 ${className}`}>
      <span aria-hidden="true" className="glyph size-10 bg-tip/10 text-tip">
        <span className="icon-gauge" />
      </span>
      {/* On phones a repo page's floating "On this page" button sits over the card's right end. */}
      <div className={`min-w-0 flex-1 ${page === "repo" ? "max-sm:pr-11" : ""}`}>
        <p className="m-0 text-[15px] font-semibold text-ink">{title}</p>
        <p className="m-0 mt-0.5 text-[13.5px] text-ink-dim">A score per agent and what to fix first, free.</p>
      </div>
      {/* `static!`: btn-sm is relative, which would shrink the cover back to the button. */}
      <TrackedLink
        href="/score"
        prefetch={false}
        event={{ name: "score_nudge_click", page }}
        className="group cover-link btn-primary btn-sm static! shrink-0 max-sm:w-full"
      >
        Score your repo
        <ArrowRight
          size={14}
          weight="bold"
          aria-hidden="true"
          className="transition-transform duration-150 group-hover:translate-x-0.5"
        />
      </TrackedLink>
    </aside>
  );
}
