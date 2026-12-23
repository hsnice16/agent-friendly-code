"use client";

import { ArrowRight, Megaphone } from "@phosphor-icons/react";

import { PROMOTE_DAYS, PROMOTE_PATH, PROMOTE_PRICE_USD } from "@/lib/sponsors/config";

import { TrackedLink } from "./TrackedLink";

// Client: see AGENTS.md → Conventions.
export function PromoteNudge({ url, page }: { url: string; page: "repo" | "live_score" }) {
  return (
    <aside className="relative mt-3.5 nudge-card rounded-xl border border-promo-soft/35 bg-promo-soft/5 p-4">
      <span aria-hidden="true" className="glyph size-10 bg-promo-soft/10 text-promo-from">
        <Megaphone size={20} weight="duotone" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[15px] font-semibold text-ink">Promote this repo</p>
        <p className="m-0 mt-0.5 text-[13.5px] text-ink-dim">
          ${PROMOTE_PRICE_USD} puts it at the top of the home and agent leaderboards for {PROMOTE_DAYS} days. Its rank
          and score stay as they are.
        </p>
      </div>
      {/* `static!`: btn-sm is relative, which would shrink the cover back to the button. */}
      <TrackedLink
        rel="nofollow"
        href={`${PROMOTE_PATH}?repo=${encodeURIComponent(url)}`}
        prefetch={false}
        event={{ name: "promote_nudge_click", page, at: "card" }}
        className="group cover-link btn-primary btn-sm static! shrink-0 border-transparent bg-linear-to-r from-promo-from to-promo-to text-accent-ink hover:opacity-90 max-sm:w-full"
      >
        Promote it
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
