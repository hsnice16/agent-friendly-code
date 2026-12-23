"use client";

import { useEffect } from "react";

import { DRAFT_PARAM, INSTRUCTIONS_ID, STARTER_ID } from "@/lib/utils/generator-path";

export type StarterPage = "repo" | "score";

/** Opens the starter and moves focus into it, as following the fragment would have. */
function openStarter(): boolean {
  const starter = document.getElementById(STARTER_ID);
  if (!(starter instanceof HTMLDetailsElement)) return false;
  starter.open = true;
  starter.scrollIntoView({ block: "start" });
  starter.querySelector("summary")?.focus({ preventScroll: true });
  return true;
}

/** A link to this page's starter AGENTS.md. A real `#` link, so it still jumps without JS. */
export function StarterLink({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <a
      href={`#${STARTER_ID}`}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !openStarter()) return;
        e.preventDefault();
        history.pushState(null, "", `#${STARTER_ID}`);
      }}
    >
      {children}
    </a>
  );
}

/**
 * A link to the draft from the generator or elsewhere: a closed `<details>` doesn't
 * open on its own, and a repo with an AGENTS.md has no draft, so it lands on
 * the panel that says so. Render once per page.
 */
export function OpenStarterOnHash() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const asked = url.searchParams.has(DRAFT_PARAM);
    if (!asked && url.hash !== `#${STARTER_ID}`) return;
    // Out of the address, so a copied link or a reload is the plain page.
    if (asked) {
      url.searchParams.delete(DRAFT_PARAM);
      window.history.replaceState(window.history.state, "", url);
    }
    if (openStarter()) return;
    document.getElementById(INSTRUCTIONS_ID)?.scrollIntoView({ block: "start" });
  }, []);
  return null;
}
