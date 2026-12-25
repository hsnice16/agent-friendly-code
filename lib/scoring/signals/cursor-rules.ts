import { readdirSync } from "node:fs";
import { join } from "node:path";

import { entryKind, isFileEntry, isRealDir, resolveRelative } from "./helpers";
import { foldersNamed } from "./nearby";
import type { Signal } from "./types";

const LABEL = "Cursor rules (.cursor/rules)";

// Grok Build's desktop app reads `.mdc` (not `.md`) in `.cursor/rules/`, its
// subfolders, and any subdirectory's `.cursor/rules/` (Cursor CLI changelog).
const SUBFOLDER_DEPTH = 3;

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

export const cursorRules: Signal = {
  label: LABEL,
  id: "cursor_rules",
  description: "Grok Build's project rules: `.cursor/rules/*.mdc`, or the legacy `.cursorrules`.",
  improveSuggestion:
    "Add `.cursor/rules/*.mdc` files describing how Grok Build should work in this repo (architecture, conventions, naming). Its docs call the single `.cursorrules` file legacy and say it will be deprecated.",
  check: (repo) => {
    const dirs = foldersNamed(repo, [".cursor/rules"]);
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
