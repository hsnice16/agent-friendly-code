import { readdirSync } from "node:fs";
import { join } from "node:path";

import { createResolver, entryKind, isFileEntry, isRealDir, resolveRelative } from "./helpers";
import type { Signal } from "./types";

const LABEL = "Cursor rules (.cursor/rules)";

// Grok Build's desktop app reads `.mdc` (not `.md`) in `.cursor/rules/`, its
// subfolders, and any subdirectory's `.cursor/rules/` (Cursor CLI changelog). The
// search stops at the tests check's depth so a repo without rules doesn't cost a full walk.
const PARENT_DEPTH = 3;
const SUBFOLDER_DEPTH = 3;
const SKIP = new Set(["node_modules", ".git", "vendor", "target"]);

function list(repo: string, rel: string): string[] {
  try {
    // Sorted: readdir order is filesystem-dependent, and the first hit becomes matchedPath.
    return readdirSync(join(repo, rel)).sort();
  } catch {
    return [];
  }
}

function mdcFiles(repo: string, rel: string, depth: number, out: string[]): void {
  for (const e of list(repo, rel)) {
    const child = `${rel}/${e}`;
    const kind = entryKind(repo, join(repo, child));
    if (kind === "dir") {
      if (depth < SUBFOLDER_DEPTH && isRealDir(join(repo, child))) mdcFiles(repo, child, depth + 1, out);
    } else if (e.toLowerCase().endsWith(".mdc") && isFileEntry(repo, join(repo, child))) {
      out.push(child);
    }
  }
}

/** Every `.cursor/rules/` folder, the root one first. */
function rulesDirs(repo: string): string[] {
  const found: string[] = [];
  // One resolver for the whole scan: a fresh one re-lists every parent per folder,
  // which is quadratic on a root with thousands of folders.
  const resolve = createResolver(repo);
  const visit = (rel: string, depth: number) => {
    const dir = resolve(rel ? `${rel}/.cursor/rules` : ".cursor/rules");
    if (dir && entryKind(repo, join(repo, dir)) === "dir") found.push(dir);
    if (depth >= PARENT_DEPTH) return;

    for (const e of list(repo, rel || ".")) {
      if (SKIP.has(e) || e.toLowerCase() === ".cursor") continue;
      const child = rel ? `${rel}/${e}` : e;
      if (isRealDir(join(repo, child))) visit(child, depth + 1);
    }
  };

  visit("", 0);
  return found;
}

export const cursorRules: Signal = {
  label: LABEL,
  id: "cursor_rules",
  description: "Grok Build's project rules: `.cursor/rules/*.mdc`, or the legacy `.cursorrules`.",
  improveSuggestion:
    "Add `.cursor/rules/*.mdc` files describing how Grok Build should work in this repo (architecture, conventions, naming). Its docs call the single `.cursorrules` file legacy and say it will be deprecated.",
  check: (repo) => {
    const dirs = rulesDirs(repo);
    const mdc: string[] = [];
    for (const d of dirs) mdcFiles(repo, d, 0, mdc);

    if (mdc.length > 0) {
      const onlyRoot = mdc.every((p) => p.toLowerCase().startsWith(".cursor/rules/"));

      return {
        pass: 1,
        label: LABEL,
        id: "cursor_rules",
        matchedPath: mdc[0],
        detail: `${mdc.length} .mdc file${mdc.length === 1 ? "" : "s"} in ${onlyRoot ? ".cursor/rules/" : ".cursor/rules/ folders"}`,
      };
    }

    const legacy = resolveRelative(repo, ".cursorrules");
    if (legacy && isFileEntry(repo, join(repo, legacy))) {
      return {
        pass: 0.5,
        label: LABEL,
        id: "cursor_rules",
        matchedPath: legacy,
        detail: "Only the legacy .cursorrules — Grok Build's docs say it will be deprecated",
      };
    }

    return {
      pass: 0,
      label: LABEL,
      id: "cursor_rules",
      detail: "No .cursor/rules/*.mdc or .cursorrules",
    };
  },
};
