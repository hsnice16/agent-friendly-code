"use client";

import { ArrowRight } from "@phosphor-icons/react";

import { TrackedLink } from "./TrackedLink";

// Most visitors land on a repo page from a search for that repo, not their own;
// the form lives on the home page and /score, so this only points at it.
// Client: see AGENTS.md → Conventions.
export function LiveScoreNudge() {
  return (
    // The button covers the card: visitors clicked the heading expecting it to go somewhere.
    <aside className="callout relative mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-3">
      <span aria-hidden="true" className="glyph size-10 bg-tip/10 text-tip">
        <span className="icon-gauge" />
      </span>
      {/* On phones the floating "On this page" button sits over the card's right end. */}
      <div className="min-w-0 flex-1 max-sm:pr-11">
        <p className="m-0 text-[15px] font-semibold text-ink">Is your repo ready for AI agents?</p>
        <p className="m-0 mt-0.5 text-[13.5px] text-ink-dim">A score per agent and what to fix first, free.</p>
      </div>
      {/* `static!`: btn-sm is relative, which would shrink the cover back to the button. */}
      <TrackedLink
        href="/score"
        event={{ name: "score_nudge_click" }}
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
