"use client";

import { useState } from "react";
import { brandColor } from "@/lib/sponsors/brand-color";

type Props = { name: string; tagline: string; logoUrl: string | null };

/** The card as visitors will see it: in the rail on wide screens, as a pill in the strip below that. */
export function SponsorPreview({ name, tagline, logoUrl }: Props) {
  const [brand, setBrand] = useState<string | null>(null);
  const shownName = name || "Your name";
  const shownTagline = tagline || "What it does, in a line";
  const tint = brand && logoUrl ? ({ "--brand": brand } as React.CSSProperties) : undefined;

  const mark = (size: string) =>
    logoUrl ? (
      // biome-ignore lint/performance/noImgElement: a local blob: preview, which next/image can't load.
      <img
        src={logoUrl}
        alt=""
        width={32}
        height={32}
        onLoad={(e) => setBrand(brandColor(e.currentTarget))}
        className={`${size} shrink-0 rounded-lg object-contain`}
      />
    ) : (
      <span
        aria-hidden="true"
        className={`${size} grid shrink-0 place-items-center rounded-lg bg-surface-2 text-[13px] font-semibold text-muted`}
      >
        {(name.trim()[0] ?? "A").toUpperCase()}
      </span>
    );

  return (
    <div
      aria-label={`Preview: ${shownName}, ${shownTagline}`}
      role="img"
      className="rounded-[14px] border border-line bg-surface p-4"
    >
      <p className="m-0 text-[11.5px] font-semibold uppercase tracking-wide text-muted">Preview</p>

      <p className="m-0 mt-3 text-[12px] text-muted">Beside the content</p>
      <div className="mt-1.5 w-full max-w-[208px]">
        <div className="flex items-baseline justify-between gap-3 text-[11.5px] text-muted">
          <span>Sponsored</span>
          <span>Advertise here →</span>
        </div>
        <div style={tint} className="sponsor-card mt-2 flex items-center gap-2.5 px-2.5 py-2">
          {mark("size-8")}
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-semibold text-ink">{shownName}</span>
            <span className="line-clamp-2 block break-words text-[12px] leading-snug text-ink-dim">{shownTagline}</span>
          </span>
        </div>
        <div className="sponsor-open mt-2 flex items-center gap-2.5 px-2.5 py-2 text-[13px] opacity-60">
          <span aria-hidden="true" className="sponsor-plus">
            +
          </span>
          Your logo here
        </div>
      </div>

      <p className="m-0 mt-4 text-[12px] text-muted">On laptops and phones</p>
      <div style={tint} className="sponsor-card mt-1.5 flex h-10 w-max max-w-full items-center gap-2.5 px-2.5 py-1">
        {mark("size-7")}
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className="shrink-0 text-[13.5px] font-semibold text-ink">{shownName}</span>
          <span className="truncate text-[12px] text-ink-dim">{shownTagline}</span>
        </span>
      </div>
    </div>
  );
}
