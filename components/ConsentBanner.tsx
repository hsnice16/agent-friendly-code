"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  type ConsentChoice,
  inConsentRegion,
  OPEN_CONSENT_EVENT,
  readConsent,
  storeConsent,
} from "@/lib/analytics-consent";
import { startClarity, stopClarity } from "@/lib/clarity";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function ConsentBanner() {
  // Decided after mount: storage and time zone are unreadable on the server,
  // and the page is prerendered for every visitor.
  const [isOpen, setIsOpen] = useState(false);
  // The settings button, when it was what opened this. Null on the first visit, which takes no focus.
  const opener = useRef<HTMLElement | null>(null);
  const banner = useRef<HTMLElement>(null);

  useEffect(() => {
    if (readConsent() === null && inConsentRegion()) setIsOpen(true);
    const open = () => {
      opener.current = document.activeElement as HTMLElement | null;
      setIsOpen(true);
      banner.current?.focus();
    };
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  useEffect(() => {
    if (isOpen && opener.current) banner.current?.focus();
  }, [isOpen]);

  if (!isOpen) return null;

  const choose = (choice: ConsentChoice) => {
    storeConsent(choice);
    window.gtag?.("consent", "update", { analytics_storage: choice });
    if (choice === "granted") startClarity();
    else stopClarity();
    setIsOpen(false);
    opener.current?.focus();
    opener.current = null;
  };

  return (
    <section
      ref={banner}
      tabIndex={-1}
      aria-label="Analytics cookies"
      className="animate-pop-in fixed inset-x-3 bottom-3 z-40 rounded-card border border-line bg-surface p-3.5 shadow-lg sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[340px]"
    >
      <p className="m-0 text-[13.5px] leading-snug text-ink-dim">
        May we use analytics cookies to count visits and record how pages are used?{" "}
        <Link href="/privacy" prefetch={false} className="dim-link">
          Privacy
        </Link>
      </p>

      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => choose("granted")} className="btn-secondary flex-1">
          Accept
        </button>
        <button type="button" onClick={() => choose("denied")} className="btn-secondary flex-1">
          Decline
        </button>
      </div>
    </section>
  );
}
