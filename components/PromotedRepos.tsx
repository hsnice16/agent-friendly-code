"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics-events";
import { isPlainClick } from "@/lib/board-location";
import type { ModelId } from "@/lib/scoring/weights";
import { PROMOTE_PATH } from "@/lib/sponsors/config";
import type { PublicPromotion } from "@/lib/sponsors/promoted";
import { rememberPromotedVisit } from "@/lib/sponsors/promoted-visits";
import { hostLabel } from "@/lib/utils/format";
import { BadgeAdoptedTag } from "./BadgeAdoptedTag";
import { BoardRowCells } from "./BoardRowCells";
import { Medal } from "./Medal";
import { TrackedLink } from "./TrackedLink";

const slug = (p: PublicPromotion) => `${p.host}/${p.owner}/${p.name}`;
const params = (p: PublicPromotion) => ({ repo: slug(p), house: Boolean(p.house) });

/** Every promotion shows; a fresh order per visit keeps any one buyer from always leading. */
function shuffle(all: PublicPromotion[]): PublicPromotion[] {
  const copy = [...all];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Views, not renders: a board re-renders its rows on every search cleared or page turned.
const counted = new Set<string>();

// Per visit, not per render: a board re-cut or agent switch keeps the same order.
let picked: Promise<PublicPromotion[]> | null = null;
// The board remounts these rows on every page turn or cleared search; starting
// from the last result instead of the house row keeps sold rows from blinking.
let resolved: PublicPromotion[] | null = null;
function loadPromoted(): Promise<PublicPromotion[]> {
  picked ??= fetch("/api/promoted")
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    })
    .then((all) => {
      resolved = shuffle(all);
      return resolved;
    })
    .catch(() => {
      // Retry on the next board rather than show the house row all visit.
      picked = null;
      return [];
    });
  return picked;
}

/** Promoted rows at the head of a board's table. Each keeps its real rank; the rows below are unchanged. */
export function PromotedRows({ model, house }: { model: ModelId | "overall"; house: PublicPromotion[] }) {
  // `resolved` is null on the hydrating render, so it still matches the server.
  const [rows, setRows] = useState(() => (resolved?.length ? resolved : house));
  // Until the answer is in, the house row may be about to give way to a sold one, so it isn't counted.
  const [settled, setSettled] = useState(false);
  const first = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    let live = true;
    loadPromoted().then((r) => {
      if (!live) return;
      if (r.length > 0) setRows(r);
      setSettled(true);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const table = first.current?.parentElement;
    if (!table || !settled) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const p = rows.find((r) => slug(r) === (e.target as HTMLElement).dataset.promo);
          if (!e.isIntersecting || !p) continue;
          io.unobserve(e.target);
          const key = `${location.pathname}|${slug(p)}`;
          if (counted.has(key)) continue;
          counted.add(key);
          track({ name: "promoted_impression", ...params(p) });
        }
      },
      { threshold: 0.5 },
    );
    for (const row of table.querySelectorAll("tr[data-promo]")) io.observe(row);
    return () => io.disconnect();
  }, [rows, settled]);

  return rows.map((p, i) => {
    const rank = p.ranks[model];
    const score = model === "overall" ? p.scores.overall : (p.scores.models[model] ?? p.scores.overall);
    return (
      <tr key={slug(p)} data-promo={slug(p)} ref={i === 0 ? first : undefined}>
        <td>
          <PromotedTag house={Boolean(p.house)} />
          {rank ? (
            <Medal rank={rank} />
          ) : (
            <span role="img" aria-label="Not on the board" className="rank-box">
              –
            </span>
          )}
        </td>
        <BoardRowCells
          repo={p}
          href={p.path}
          label={`Open ${p.owner}/${p.name} on ${hostLabel(p.host)} (promoted, new tab)`}
          score={score}
          promoted={{
            paid: !p.house,
            onOpen: () => track({ name: "promoted_open_click", ...params(p) }),
            onScore: (e) => {
              // Another tab has its own memory, so a mark left here would only catch a later, unrelated visit.
              if (isPlainClick(e)) rememberPromotedVisit(p, params(p));
              track({ name: "promoted_click", ...params(p) });
            },
          }}
        >
          {p.badge && <BadgeAdoptedTag />}
        </BoardRowCells>
      </tr>
    );
  });
}

/** Above the row's cover link, so its own hover card and click win. */
function PromotedTag({ house }: { house: boolean }) {
  const what = house
    ? "An example: what a promoted repo looks like. Its rank and score come from the checks, like every row."
    : "A paid spot at the top. Its rank and score come from the checks, like every row.";
  return (
    <TrackedLink
      href={PROMOTE_PATH}
      prefetch={false}
      event={{ name: "promote_nudge_click", page: "board", at: "tag" }}
      aria-label={`Promoted: ${what} Promote your repo`}
      data-own-target
      // In the corner the row's padding leaves empty, so it takes no space of its own.
      // On touch the 13px chip grows its hit area down and right, so a near miss doesn't open the repo.
      className="group/tag max-sm:after:absolute max-sm:after:top-0 max-sm:after:-right-3 max-sm:after:-bottom-3 max-sm:after:left-0 absolute top-0 left-0 z-10 hover:z-20 focus-visible:z-20 rounded-br-md bg-linear-to-r from-promo-from to-promo-to px-1.5 py-[2px] text-[9px] leading-none font-semibold tracking-[0.08em] text-accent-ink uppercase"
    >
      Promoted
      {/* Part of the link, and padded rather than margined: the pointer can cross to the card without leaving the hover. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-full left-0 pt-1.5 opacity-0 transition duration-200 ease-out group-hover/tag:pointer-events-auto group-hover/tag:opacity-100 group-focus-visible/tag:opacity-100 motion-reduce:transition-none"
      >
        <span className="block w-[248px] translate-y-1 scale-[0.98] rounded-lg border border-line bg-surface px-3 py-2.5 text-left text-[12.5px] leading-snug font-normal tracking-normal text-ink-dim normal-case shadow-lg transition duration-200 ease-out group-hover/tag:translate-y-0 group-hover/tag:scale-100 group-focus-visible/tag:translate-y-0 group-focus-visible/tag:scale-100 motion-reduce:transition-none">
          <span className="block font-semibold text-ink">Promoted</span>
          <span className="mt-0.5 block">{what}</span>
          <span className="mt-1.5 block promo-text font-semibold">Promote your repo →</span>
        </span>
      </span>
    </TrackedLink>
  );
}

export function PromoteLink() {
  return (
    <TrackedLink
      href={PROMOTE_PATH}
      prefetch={false}
      event={{ name: "promote_nudge_click", page: "board", at: "intro" }}
      className="tap-target shrink-0 promo-text text-[13px] font-semibold hover:opacity-90"
    >
      Promote your repo →
    </TrackedLink>
  );
}
