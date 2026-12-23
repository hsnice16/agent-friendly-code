export type Theme = "light" | "dark";

const KEY = "afc:theme";

/** The browser bar's colour: the page background, `--color-bg`. */
export const THEME_COLOR: Record<Theme, string> = { light: "#ffffff", dark: "#0a0a0a" };

// Both theme-color tags are keyed to the system setting; a choice overrides both.
const PAINT_BAR = `function b(t){var c=${JSON.stringify(THEME_COLOR)}[t];document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",c)})}`;

// Applied in <head> before first paint, or a stored dark choice would flash
// the system theme. No stored choice leaves the system setting in charge. The
// bar waits for DOMContentLoaded: the tags may come after this script.
export const THEME_SCRIPT = `(function(){${PAINT_BAR}try{var t=localStorage.getItem(${JSON.stringify(KEY)});if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);document.addEventListener("DOMContentLoaded",function(){b(t)})}}catch(e){}})()`;

export function currentTheme(): Theme {
  const set = document.documentElement.getAttribute("data-theme");
  if (set === "light" || set === "dark") return set;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** For documents React renders in the browser (an on-demand 404), where THEME_SCRIPT never runs. */
export function restoreTheme(): void {
  if (document.documentElement.hasAttribute("data-theme")) return;
  try {
    const stored = window.localStorage.getItem(KEY);
    if (stored !== "light" && stored !== "dark") return;
    document.documentElement.setAttribute("data-theme", stored);
    paintBar(stored);
  } catch {
    // Storage disabled: the system setting stands.
  }
}

/** Repaints the browser bar for a stored choice; Next re-inserts the system-keyed tags on navigation. */
export function paintStoredBar(): void {
  const set = document.documentElement.getAttribute("data-theme");
  if (set === "light" || set === "dark") paintBar(set);
}

function paintBar(theme: Theme): void {
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.setAttribute("content", THEME_COLOR[theme]);
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  paintBar(theme);
  try {
    window.localStorage.setItem(KEY, theme);
  } catch {
    // Private mode / storage disabled: the switch still holds for this page view.
  }
}
