"use client";

import { CaretDown, Check } from "@phosphor-icons/react";
import { type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

export type SelectMenuOption = {
  label: string;
  value: string;
  shortLabel?: string;
};

type Props = {
  label: string;
  value: string;
  options: SelectMenuOption[];
  onChange: (value: string) => void;
};

// Keeps an opened menu this far inside the viewport's edge.
const EDGE_PX = 8;

// The ARIA listbox pattern: focus moves to the list, and aria-activedescendant
// names the highlighted option, so screen readers announce option and selection.
export function SelectMenu({ label, options, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [alignEnd, setAlignEnd] = useState(true);
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const current = options[selectedIndex];

  // Right-aligned under its trigger unless that runs off the left edge, as the
  // first control in a wrapped toolbar on a phone would; a fixed side overflows
  // one edge or the other at some width.
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const list = listRef.current;
    if (!open || !wrap || !list) return;
    setAlignEnd(wrap.getBoundingClientRect().right - list.offsetWidth >= EDGE_PX);
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    listRef.current?.focus();

    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    // Not mousedown: iOS sends none for a tap on plain page.
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const openMenu = () => {
    setActive(selectedIndex);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    btnRef.current?.focus();
  };

  const select = (v: string) => {
    onChange(v);
    close();
  };

  const onTriggerKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openMenu();
    }
  };

  const onListKey = (e: KeyboardEvent) => {
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
    };

    if (e.key in moves) {
      e.preventDefault();
      setActive(moves[e.key]);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      select(options[active].value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={btnRef}
        type="button"
        aria-label={`${label}: ${current.label}`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={`${id}-list`}
        onKeyDown={onTriggerKey}
        // Safari doesn't focus a pressed button, so the list's blur would close it and the click reopen it.
        onMouseDown={(e) => open && e.preventDefault()}
        onClick={() => (open ? close() : openMenu())}
        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] text-ink-dim hover:bg-surface-hover hover:text-ink"
      >
        <span className="whitespace-nowrap">{current.shortLabel ?? current.label}</span>
        <CaretDown size={11} weight="bold" aria-hidden="true" className="text-muted" />
      </button>

      <div
        ref={listRef}
        id={`${id}-list`}
        role="listbox"
        tabIndex={-1}
        aria-label={label}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        inert={!open}
        onKeyDown={onListKey}
        // Tab, a screen reader or a window switch: closing after focus has
        // moved keeps `inert` from landing on the focused list.
        onBlur={(e) => {
          if (!wrapRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
        }}
        className={`absolute top-full z-30 mt-1 min-w-[220px] overflow-hidden rounded-md border border-line bg-surface shadow-md outline-none transition duration-150 ease-out ${
          alignEnd ? "right-0 origin-top-right" : "left-0 origin-top-left"
        } ${open ? "scale-100 opacity-100 pointer-events-auto" : "scale-95 opacity-0 pointer-events-none"}`}
      >
        {options.map((o, i) => {
          const selected = o.value === value;
          return (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the listbox handles keys via aria-activedescendant
            <div
              key={o.value}
              id={`${id}-${i}`}
              role="option"
              tabIndex={-1}
              aria-selected={selected}
              onClick={() => select(o.value)}
              onMouseEnter={() => setActive(i)}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left text-[13px] max-sm:min-h-[44px] ${
                open && i === active ? "bg-surface-hover text-ink" : selected ? "text-ink" : "text-ink-dim"
              }`}
            >
              <span>{o.label}</span>
              {selected && <Check size={12} weight="bold" aria-hidden="true" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
