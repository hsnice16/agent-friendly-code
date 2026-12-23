"use client";

import { X } from "@phosphor-icons/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { shouldAnnounceRelease } from "@/lib/release-notice";

type Props = {
  version: string;
  /** Newest changelog headline. */
  title: string;
};

export function ReleaseAnnouncement({ version, title }: Props) {
  // Never set during the server render — localStorage is unreadable there, and
  // deciding at render time would hydrate a mismatch.
  const [isOpen, setIsOpen] = useState(false);

  const dismiss = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    // Marked seen on show, not on dismiss: a reload should not repeat it.
    if (shouldAnnounceRelease(version)) setIsOpen(true);
  }, [version]);

  useEffect(() => {
    if (!isOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, dismiss]);

  if (!isOpen) return null;

  return (
    // Zero height, so the card floats over what is above the board instead of pushing the
    // board down. Not sticky: pinned to a short phone's foot it lands on the Score button.
    <div className="relative z-30">
      <div
        // Not a dialog: it steals no focus and blocks nothing, so it must not
        // announce itself as one. `status` reads it out without interrupting.
        role="status"
        aria-live="polite"
        aria-label="What's new"
        // On the right from `sm`, where the intro's short lines leave room.
        className="animate-pop-in absolute bottom-3 left-0 w-[280px] max-w-full rounded-card border border-line bg-surface p-3.5 shadow-lg sm:right-0 sm:left-auto"
      >
        <span
          aria-hidden="true"
          className="absolute -bottom-[5px] left-6 h-2 w-2 rotate-45 border-line border-r border-b bg-surface sm:right-6 sm:left-auto"
        />

        <div className="flex items-start justify-between gap-3">
          <p className="m-0 text-[12.5px] eyebrow text-info">
            New in <span className="normal-case">v{version}</span>
          </p>

          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss what's new"
            className="tap-target -mr-1 -mt-1 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-ink"
          >
            <X size={13} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <p className="m-0 mt-1.5 text-[14.5px] font-semibold leading-snug tracking-tight text-ink">{title}</p>

        <Link href="/changelog" onClick={dismiss} className="tap-target mt-2.5 inline-block text-[13px] arrow-link">
          See what shipped →
        </Link>
      </div>
    </div>
  );
}
