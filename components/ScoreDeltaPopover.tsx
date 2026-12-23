"use client";

import { Info } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState } from "react";

type Props = {
  current: number;
  previous: number;
  /** Formatted on the server: ICU output differs between Node and browsers. */
  scoredAt: string | null;
};

export function ScoreDeltaPopover({ current, previous, scoredAt }: Props) {
  const dialogId = useId();
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const diff = Math.round((current - previous) * 10) / 10;
  const down = diff < 0;

  const cancelClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleEnter = () => {
    cancelClose();
    setOpen(true);
  };

  const handleLeave = () => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => setOpen(false), 120);
  };

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    // iOS Safari neither focuses a tapped button nor fires its blur, so a tap
    // elsewhere is the only way to close it there.
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  useEffect(
    () => () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    },
    [],
  );

  return (
    <div ref={wrapRef} className="relative mt-1.5 inline-block">
      <button
        type="button"
        aria-expanded={open}
        onBlur={handleLeave}
        onFocus={handleEnter}
        aria-haspopup="dialog"
        aria-controls={dialogId}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onClick={() => {
          cancelClose();
          setOpen(true);
        }}
        className="tap-target group inline-flex cursor-pointer items-center gap-1 text-[12px] leading-none tabular-nums"
        aria-label={`${down ? "Down" : "Up"} ${Math.abs(diff).toFixed(1)} points from previous overall ${previous.toFixed(1)}. Activate or focus for score history.`}
      >
        <span className={down ? "font-medium text-bad" : "font-medium text-ok"}>
          {diff > 0 ? "+" : ""}
          {diff.toFixed(1)}
        </span>
        <span className="text-muted group-hover:text-ink"> · was {previous.toFixed(1)}</span>
        <Info size={12} aria-hidden="true" className="block shrink-0 text-muted group-hover:text-ink" />
      </button>

      <div
        id={dialogId}
        role="dialog"
        inert={!open}
        aria-label="Score history"
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        className={`absolute left-0 top-full z-30 mt-2 w-[220px] origin-top-left rounded-md border border-line bg-surface p-3 text-left text-[12.5px] shadow-md transition duration-150 ease-out sm:left-1/2 sm:origin-top sm:-translate-x-1/2 ${
          open ? "scale-100 opacity-100 pointer-events-auto" : "scale-95 opacity-0 pointer-events-none"
        }`}
      >
        <div className="mb-2 text-[12.5px] eyebrow text-muted">Score history</div>
        <dl className="space-y-1">
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Now</dt>
            <dd className="font-medium text-ink tabular-nums">{current.toFixed(1)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Previous</dt>
            <dd className="font-medium text-ink tabular-nums">{previous.toFixed(1)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Change</dt>
            <dd className={`font-medium tabular-nums ${down ? "text-bad" : "text-ok"}`}>
              {diff > 0 ? "+" : ""}
              {diff.toFixed(1)} pts
            </dd>
          </div>

          {scoredAt && (
            <div className="flex justify-between gap-2 border-t border-line pt-1.5">
              <dt className="text-muted">Scored</dt>
              <dd className="font-medium text-ink-soft">{scoredAt}</dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  );
}
