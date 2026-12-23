"use client";

import { Moon, Sun } from "@phosphor-icons/react";
import { useEffect, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";

import { track } from "@/lib/analytics-events";
import { applyTheme, currentTheme, paintStoredBar, restoreTheme, type Theme } from "@/lib/theme";

// The running circle; a second click starts another, and only the latest may clean up.
let sweeping: ViewTransition | null = null;
// Where it's headed: `data-theme` changes only once the transition captures, so a
// double click read from it would pick the same theme twice.
let target: Theme | null = null;

export function ThemeToggle() {
  // Unknown until mount: the server can't see the visitor's theme. The icons
  // switch by CSS, so only the label waits.
  const [theme, setTheme] = useState<Theme | null>(null);
  useLayoutEffect(restoreTheme, []);
  useEffect(() => {
    setTheme(currentTheme());
    // Until a choice is stored, the system setting can change under an open page.
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => setTheme(currentTheme());
    system.addEventListener("change", follow);
    // Next re-inserts the system-keyed theme-color tags on navigation, after any effect of ours.
    const bar = new MutationObserver(paintStoredBar);
    bar.observe(document.head, { childList: true });
    paintStoredBar();
    return () => {
      system.removeEventListener("change", follow);
      bar.disconnect();
    };
  }, []);

  function toggle(box: DOMRect) {
    const to: Theme = (target ?? currentTheme()) === "dark" ? "light" : "dark";
    const swap = () => {
      applyTheme(to);
      // Synchronously, so the transition's "after" snapshot has the new label too.
      flushSync(() => setTheme(to));
    };
    track({ name: "theme_switch", to });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) return swap();

    // Dark grows as a circle from the button to the farthest corner; light
    // shrinks it back in, so each click runs the other way.
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const root = document.documentElement;
    const grow = to === "dark";
    root.classList.add("theme-sweep");
    root.classList.toggle("theme-sweep-in", !grow);
    target = to;
    const t = document.startViewTransition(swap);
    sweeping = t;
    // Grows from the button's edge, not a point, so no dark dot sits on it first; shrinks
    // all the way, or the old button's dark disc shows over the new one at the end.
    const at = `at ${x}px ${y}px`;
    const full = `circle(${r}px ${at})`;
    let circle: Animation | undefined;
    t.ready
      .then(() => {
        circle = root.animate(
          { clipPath: grow ? [`circle(${box.width / 2}px ${at})`, full] : [full, `circle(0px ${at})`] },
          {
            duration: 800,
            // Chrome paints one more frame after the last; unfilled, the old theme flashes back whole.
            fill: "forwards",
            easing: grow ? "cubic-bezier(0.33, 1, 0.68, 1)" : "cubic-bezier(0.65, 0, 0.35, 1)",
            pseudoElement: grow ? "::view-transition-new(root)" : "::view-transition-old(root)",
          },
        );
      })
      .catch(() => {});

    // While it runs, Chrome sends every click to <html>, not what's under it. One on the
    // button's spot turns the circle around; any other ends it and lands where it was aimed.
    const clickThrough = (e: MouseEvent) => {
      if (sweeping !== t || e.target !== root) return;
      const hit = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
      if (hit) return toggle(box);
      t.skipTransition();
      // Dispatched, not `.click()`: over an icon the element is an SVG, which has none.
      t.finished.finally(() =>
        document
          .elementFromPoint(e.clientX, e.clientY)
          ?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })),
      );
    };
    document.addEventListener("click", clickThrough);
    const done = () => {
      document.removeEventListener("click", clickThrough);
      // Filled, it would also clip the next switch's snapshot.
      circle?.cancel();
      if (sweeping !== t) return;
      target = null;
      root.classList.remove("theme-sweep", "theme-sweep-in");
    };
    t.finished.then(done, done);
  }

  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={(e) => {
        // No hover colour until the pointer moves: it would fade in as the circle closes, like a glitch.
        e.currentTarget.dataset.swept = "";
        toggle(e.currentTarget.getBoundingClientRect());
      }}
      onPointerMove={(e) => (e.movementX || e.movementY) && delete e.currentTarget.dataset.swept}
      aria-label={theme ? `Switch to ${next} theme` : "Switch theme"}
      title={theme ? `Switch to ${next} theme` : undefined}
      // Opposite BackToTop; from 1600px as far left of the content as RepoSections' rail sits right of it.
      // Below xl it stacks with the right-hand buttons instead (`theme-fab` in globals.css).
      className="theme-fab fixed bottom-6 left-6 z-30 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-ink-dim shadow-sm not-data-swept:hover:bg-surface-hover not-data-swept:hover:text-ink-soft min-[1600px]:left-[calc(50%-610px)]"
    >
      <Moon size={18} weight="bold" aria-hidden="true" className="dark:hidden" />
      <Sun size={18} weight="bold" aria-hidden="true" className="hidden dark:block" />
    </button>
  );
}
