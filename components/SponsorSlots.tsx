"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type PointerEvent, type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { type SponsorPlacement, track } from "@/lib/analytics-events";
import { brandColor } from "@/lib/sponsors/brand-color";
import { ADVERTISE_PATH, SPONSOR_SLOTS } from "@/lib/sponsors/config";
import { sponsorLink } from "@/lib/sponsors/link";
import type { PublicSlot } from "@/lib/sponsors/slots";
import { MarqueePauseButton } from "./MarqueePauseButton";

type Live = Extract<PublicSlot, { open: false }>;

const OPEN: PublicSlot[] = Array.from({ length: SPONSOR_SLOTS }, (_, i) => ({ slot: i + 1, open: true }));

let request: Promise<PublicSlot[]> | null = null;

/**
 * Fetched in the browser, not rendered into the page: every page is
 * prerendered, and a sponsor change must not re-render them all. One request
 * per page load, shared by the rail and whichever strip is showing.
 */
function useSlots(): { slots: PublicSlot[]; loaded: boolean } {
  const path = usePathname();
  const [slots, setSlots] = useState<PublicSlot[]>(OPEN);
  const [loaded, setLoaded] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `path` retries on the next page; the layout's rail never remounts.
  useEffect(() => {
    // A failure isn't kept, so the next page tries again instead of showing nothing all visit.
    request ??= fetch("/api/sponsors")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .catch(() => {
        request = null;
        return [];
      });
    request.then((data: PublicSlot[]) => {
      if (data.length === SPONSOR_SLOTS) setSlots(data);
      setLoaded(true);
    });
  }, [path]);
  return { slots, loaded };
}

function useImpressions(ref: RefObject<HTMLElement | null>, slots: PublicSlot[], placement: SponsorPlacement) {
  const path = usePathname();
  // biome-ignore lint/correctness/useExhaustiveDependencies: `path` re-arms the count per page; the layout's rail survives client navigation.
  useEffect(() => {
    const el = ref.current;
    const live = slots.filter((s): s is Live => !s.open);
    if (!el || live.length === 0) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        for (const s of live) track({ name: "sponsor_impression", sponsor: s.name, slot: s.slot, placement });
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, slots, placement, path]);
}

// A pointer crossing the gutter on its way elsewhere isn't interest; one resting on a slot is.
const HOVER_MS = 600;
const hovered = new Set<string>();

/** One `sponsor_hover` per slot per page. Mouse only: a tap fires pointerenter too, and the click counts it. */
function useHover(slot: PublicSlot, placement: SponsorPlacement) {
  const path = usePathname();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    onPointerEnter: (e: PointerEvent) => {
      const key = `${path}|${placement}|${slot.slot}`;
      if (e.pointerType !== "mouse" || hovered.has(key)) return;
      timer.current = setTimeout(() => {
        hovered.add(key);
        track(
          slot.open
            ? { name: "sponsor_hover", slot: slot.slot, placement, kind: "open" }
            : { name: "sponsor_hover", slot: slot.slot, placement, kind: "sponsor", sponsor: slot.name },
        );
      }, HOVER_MS);
    },
    onPointerLeave: () => clearTimeout(timer.current),
  };
}

// Pages whose right gutter holds "On this page"; their rail sits left, in SectionRail.
const RIGHT_GUTTER_TAKEN = /^\/(repo|score)\/./;

/**
 * In a side gutter, only where it is wide enough. `side="left"` is the copy
 * SectionRail places beside a repo page's sections; the layout's copy steps
 * aside on those pages.
 */
export function SponsorRail({ side = "right" }: { side?: "left" | "right" }) {
  const { slots } = useSlots();
  const ref = useRef<HTMLElement>(null);
  const taken = RIGHT_GUTTER_TAKEN.test(usePathname() ?? "");
  useImpressions(ref, slots, "rail");
  if (side === "right" && taken) return null;

  return (
    <div
      className={`absolute bottom-0 hidden w-[208px] min-[1560px]:block ${
        side === "left" ? "top-0 right-full mr-10" : "top-10 left-full ml-4"
      }`}
    >
      {/* Sticks where "On this page" does, so the two line up on repo pages. */}
      <aside ref={ref} aria-label="Sponsors" className="sticky top-20">
        <Heading placement="rail" />
        <ul className="m-0 mt-2 grid list-none grid-cols-[minmax(0,1fr)] gap-2 p-0">
          {slots.map((s) => (
            <li key={s.slot}>
              <Slot slot={s} placement="rail" />
            </li>
          ))}
        </ul>
        <p className="m-0 mt-2 text-[11.5px] text-muted">Sponsorship never affects scores.</p>
      </aside>
    </div>
  );
}

/**
 * Below the rail's breakpoint: a strip that scrolls on its own and stops
 * under the pointer or a focused link. The slots don't fill a wide strip,
 * so each half repeats them; the second half is the loop's seam.
 *
 * `inline` marks one a page places itself, under its search box; the layout's
 * copy at the top of the page then hides (`sponsor-marquee-fallback`).
 */
export function SponsorMarquee({ inline = false, className = "" }: { inline?: boolean; className?: string }) {
  const { slots, loaded } = useSlots();
  const ref = useRef<HTMLElement>(null);
  useImpressions(ref, slots, "strip");
  const [paused, setPaused] = useState(false);
  const half = [...slots, ...slots];
  return (
    <aside
      ref={ref}
      aria-label="Sponsors"
      data-sponsor-inline={inline || undefined}
      className={`min-[1560px]:hidden ${inline ? "" : "sponsor-marquee-fallback"} ${className}`}
    >
      <Heading placement="strip">
        <MarqueePauseButton paused={paused} onToggle={() => setPaused((p) => !p)} />
      </Heading>
      {/* The repeated links would ride in every prerendered page; the track waits for the data. */}
      {!loaded ? (
        <div className="mt-1.5 h-10" />
      ) : (
        // Padding, cancelled by the margin, gives the pills' glow room inside the clip; the
        // padding overlaps its neighbours, so only the pills take the pointer.
        // biome-ignore lint/a11y/noStaticElementInteractions: not a control; it re-scrolls a focused pill once the strip stops and can scroll.
        <div
          className="sponsor-marquee-mask pointer-events-none -mt-0.5 -mb-6 overflow-hidden pt-2 pb-6 motion-reduce:overflow-x-auto has-[:focus-visible]:overflow-x-auto"
          onFocus={(e) => {
            const pill = e.target;
            requestAnimationFrame(() => pill.scrollIntoView({ inline: "nearest", block: "nearest" }));
          }}
        >
          <div data-paused={paused || undefined} className="sponsor-marquee flex w-max">
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                aria-hidden={copy === 1 || undefined}
                className={`m-0 flex list-none gap-2 p-0 pr-2 ${copy === 1 ? "motion-reduce:hidden" : ""}`}
              >
                {half.map((s, i) => (
                  <li
                    // biome-ignore lint/suspicious/noArrayIndexKey: the list repeats the same slots by design
                    key={i}
                    aria-hidden={i >= slots.length || undefined}
                    className={`pointer-events-auto shrink-0 ${i >= slots.length ? "motion-reduce:hidden" : ""}`}
                  >
                    <Slot slot={s} placement="strip" hidden={copy === 1 || i >= slots.length} />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}

function Heading({ placement, children }: { placement: SponsorPlacement; children?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-[12px] text-muted">
      {/* info and tip both clear 4.5:1 for small text in each theme. */}
      <span>
        <span className="bg-linear-to-r from-info to-tip bg-clip-text font-semibold text-transparent">Sponsored</span>
        {children}
      </span>
      <Link
        href={ADVERTISE_PATH}
        prefetch={false}
        onClick={() => track({ name: "advertise_click", placement, from: "heading" })}
        className="arrow-link tap-target"
      >
        Advertise here →
      </Link>
    </div>
  );
}

/** `hidden`: a repeat in the loop, kept out of the tab order and the accessibility tree. */
function Slot({
  slot,
  placement,
  hidden = false,
}: {
  slot: PublicSlot;
  placement: SponsorPlacement;
  hidden?: boolean;
}) {
  const a11y = hidden ? { tabIndex: -1, "aria-hidden": true } : {};
  const hover = useHover(slot, placement);
  const size = placement === "rail" ? "w-full py-2" : "h-10 w-max max-w-[480px] py-1";

  if (slot.open) {
    return (
      <Link
        // One URL for every open slot: a ?slot= variant per slot on every page is crawl waste.
        href={ADVERTISE_PATH}
        prefetch={false}
        onClick={() => track({ name: "advertise_click", placement, from: "open_slot" })}
        className={`sponsor-open group flex items-center gap-2.5 px-2.5 text-[13px] ${size}`}
        {...hover}
        {...a11y}
      >
        <span aria-hidden="true" className={`sponsor-plus ${placement === "strip" ? "size-7!" : ""}`}>
          +
        </span>
        {/* Soft so it doesn't compete with the heading; hover brings it to full strength. */}
        <span className="bg-linear-to-r from-slot-from to-slot-to bg-clip-text text-transparent group-hover:from-info group-hover:to-tip">
          {placement === "rail" ? "Your logo here" : "Your app here · Advertise"}
        </span>
      </Link>
    );
  }
  return <SponsorCard sponsor={slot} placement={placement} size={size} a11y={{ ...hover, ...a11y }} />;
}

function SponsorCard({
  sponsor,
  placement,
  size,
  a11y,
}: {
  sponsor: Live;
  placement: SponsorPlacement;
  size: string;
  a11y: Record<string, unknown>;
}) {
  const [brand, setBrand] = useState<string | null>(null);
  const pill = placement === "strip";
  const link = sponsorLink(sponsor.url);

  return (
    <a
      href={link.href}
      target="_blank"
      rel="sponsored noopener noreferrer"
      title={link.host}
      onClick={() => track({ name: "sponsor_click", sponsor: sponsor.name, slot: sponsor.slot, placement })}
      // The tint is the sponsor's own colour, so it can only be set at runtime.
      style={brand ? ({ "--brand": brand } as React.CSSProperties) : undefined}
      // Only the rail card lifts: the strip's clip would cut a lifted pill.
      className={`sponsor-card flex items-center gap-2.5 px-2.5 ${pill ? "" : "hover:-translate-y-px"} ${size}`}
      {...a11y}
    >
      {/* biome-ignore lint/performance/noImgElement: a 32px logo already capped at 100 KB; nothing for next/image to gain. */}
      <img
        src={`/api/sponsors/logo/${sponsor.id}`}
        alt=""
        width={32}
        height={32}
        onLoad={(e) => setBrand(brandColor(e.currentTarget))}
        className={`shrink-0 rounded-lg object-contain ${pill ? "size-7" : "size-8"}`}
      />
      <span className={`min-w-0 ${pill ? "flex items-baseline gap-1.5" : ""}`}>
        <span className={`block text-[13.5px] font-semibold text-ink ${pill ? "shrink-0" : "truncate"}`}>
          {sponsor.name}
        </span>
        <span
          className={`text-[12px] leading-snug text-ink-dim ${pill ? "truncate" : "line-clamp-2 block break-words"}`}
        >
          {sponsor.tagline}
        </span>
        <span className="sr-only"> (sponsored, {link.host}, opens in a new tab)</span>
      </span>
    </a>
  );
}
