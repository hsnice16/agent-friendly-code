"use client";

import { List, X } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { IntentLink } from "./IntentLink";
import { VersionPill } from "./VersionPill";

type NavLink = { href: string; label: string };

export function MobileNav({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };

    // Tabbing past the last link would otherwise leave the menu open over the page.
    const onFocusOut = (e: FocusEvent) => {
      // Null in Safari when a button or link is pressed: closing then would undo the press.
      const to = e.relatedTarget as Node | null;
      if (to && !wrapRef.current?.contains(to)) setOpen(false);
    };
    const wrap = wrapRef.current;

    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    wrap?.addEventListener("focusout", onFocusOut);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
      wrap?.removeEventListener("focusout", onFocusOut);
    };
  }, [open]);

  useEffect(() => {
    if (open) firstLinkRef.current?.focus();
  }, [open]);

  return (
    <div ref={wrapRef} className="relative md:hidden">
      <button
        ref={btnRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav-menu"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close menu" : "Open menu"}
        // The after: inset makes a 44px tap target without growing the button.
        className="relative inline-flex h-7 w-7 items-center justify-center rounded-md border border-line bg-surface-2 text-ink-dim after:absolute after:-inset-1.5 hover:bg-surface-hover hover:text-ink"
      >
        {open ? <X size={16} weight="bold" aria-hidden="true" /> : <List size={16} weight="bold" aria-hidden="true" />}
      </button>

      {/* Always mounted so closing can fade too; `invisible` takes it out of the tab order.
          Visibility flips at once on open, or the first link is still hidden when it's focused. */}
      <nav
        id="mobile-nav-menu"
        aria-label="Primary"
        className={`absolute right-0 top-full z-30 mt-2 min-w-[180px] origin-top-right overflow-hidden rounded-lg border border-line bg-surface shadow-lg duration-150 ease-out ${
          open
            ? "visible scale-100 opacity-100 transition-[opacity,scale]"
            : "invisible scale-95 opacity-0 transition-[opacity,scale,visibility]"
        }`}
      >
        {links.map((l, i) => (
          <IntentLink
            key={l.href}
            href={l.href}
            onClick={() => setOpen(false)}
            ref={i === 0 ? firstLinkRef : undefined}
            className="block px-3.5 py-2.5 text-[13px] text-ink-dim hover:bg-surface-hover hover:text-ink"
          >
            {l.label}
          </IntentLink>
        ))}

        <div aria-hidden="true" className="border-t border-line" />
        <div className="flex items-center justify-between px-3.5 py-2 text-[11.5px] text-muted">
          <span>Build</span>
          <VersionPill />
        </div>
      </nav>
    </div>
  );
}
