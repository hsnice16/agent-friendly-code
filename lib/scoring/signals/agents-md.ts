import { join, posix } from "node:path";

import { fenceEnds } from "./gemini-md";
import { characters, firstFile, isFileEntry, readSafe, resolveRelative } from "./helpers";
import type { Signal, SignalResult } from "./types";

// Only Claude Code reads the `.claude/` names, so a root file wins over them.
const CANDIDATES = ["AGENTS.md", "CLAUDE.md", "AGENT.md", ".claude/CLAUDE.md", ".claude/AGENTS.md"];
const LABEL = "AGENTS.md / CLAUDE.md";

// Agents whose docs name only these files; the rest are scored on the shared list.
// AGENTS.override.md replaces AGENTS.md for Codex.
const OWN_FILES: Record<string, string[]> = {
  "gpt-5-codex": ["AGENTS.override.md", "AGENTS.md"],
  "kimi-cli": ["AGENTS.md", ".kimi-code/AGENTS.md"],
  "gemini-cli": ["AGENTS.md"],
};

// Pi stops at the first file that exists, so an empty one hides the next.
const PI_FILES = ["AGENTS.override.md", "AGENTS.md", "CLAUDE.md"];

// Claude Code reads AGENTS.md only when there is no CLAUDE.md, or through a CLAUDE.md
// import: a CLAUDE.md that just links to AGENTS.md leaves it unread.
const CLAUDE_FILES = ["CLAUDE.md", ".claude/CLAUDE.md"];

// Anywhere in a line, unlike Gemini CLI's. Bounded, since a long run of backticks
// would otherwise backtrack quadratically.
const CLAUDE_IMPORT = /(?:^|\s)@(\S+)/g;
const CODE_SPAN = /(`{1,8})[^`]*\1/g;

type Found = { matched: string | null; len: number };

// An empty stub must not hide a full file after it.
function firstWithContent(repo: string, candidates: string[]): Found {
  let matched: string | null = null;
  let len = 0;

  for (const c of candidates) {
    const hit = firstFile(repo, [c]);
    if (!hit) continue;

    const n = readSafe(hit, repo).trim().length;
    if (!matched || n > 0) {
      matched = hit;
      len = n;
    }
    if (n > 0) break;
  }

  return { matched, len };
}

function piReads(repo: string): Found {
  const matched = firstFile(repo, PI_FILES);
  return { matched, len: matched ? readSafe(matched, repo).trim().length : 0 };
}

/** Length of a file plus what it imports. Claude Code resolves an import from the importing file's folder. */
function claudeLength(repo: string, rel: string, seen: Set<string>): number {
  const text = readSafe(join(repo, rel), repo).trim();
  const lines = text.split("\n");
  const ends = fenceEnds(lines);
  let len = text.length;

  for (let i = 0; i < lines.length; i++) {
    if (ends[i] >= 0) {
      i = ends[i];
      continue;
    }

    for (const [, path] of lines[i].replace(CODE_SPAN, "`").matchAll(CLAUDE_IMPORT)) {
      if (path.startsWith("/")) continue;
      const target = posix.join(posix.dirname(rel), path).toLowerCase();
      // Only these: the live-score path fetches no other file's content.
      if (seen.has(target) || !CANDIDATES.some((c) => c.toLowerCase() === target)) continue;
      seen.add(target);

      const hit = resolveRelative(repo, target);
      if (hit && isFileEntry(repo, join(repo, hit))) len += claudeLength(repo, hit, seen) - path.length - 1;
    }
  }

  return len;
}

function claudeReads(repo: string): Found {
  const files = CLAUDE_FILES.flatMap((c) => {
    const rel = resolveRelative(repo, c);
    return rel && isFileEntry(repo, join(repo, rel)) ? [rel] : [];
  });
  if (files.length === 0) return firstWithContent(repo, ["AGENTS.md", ".claude/AGENTS.md"]);

  const seen = new Set(files.map((f) => f.toLowerCase()));
  const len = files.reduce((n, f) => n + claudeLength(repo, f, seen), 0);
  return { matched: join(repo, files[0]), len };
}

function grade({ matched, len }: Found): Omit<SignalResult, "id" | "label"> {
  if (!matched) return { pass: 0, detail: "No agent instructions file found" };
  if (len === 0) return { pass: 0.2, matchedPath: matched, detail: "File exists but empty" };
  if (len < 200) return { pass: 0.5, matchedPath: matched, detail: `File exists (${characters(len)}) — thin` };
  if (len < 800) return { pass: 0.8, matchedPath: matched, detail: `File exists (${characters(len)})` };
  return { pass: 1, matchedPath: matched, detail: `Substantive (${characters(len)})` };
}

export const agentsMd: Signal = {
  label: LABEL,
  id: "agents_md",
  description: "An instructions file for agents, with real content.",
  improveSuggestion:
    "Add an AGENTS.md covering project goals, layout, setup commands, and conventions. Aim for 800+ chars of real guidance (not boilerplate).",
  modelSuggestion: {
    "claude-code":
      "Put the instructions in CLAUDE.md, or add an `@AGENTS.md` line to it: Claude Code reads only CLAUDE.md when both exist. Aim for 800+ chars of real guidance.",
  },
  check: (repo) => {
    const shared = grade(firstWithContent(repo, CANDIDATES));

    const byModel: Record<string, number> = {};
    const own: [string, Found][] = [
      ...Object.entries(OWN_FILES).map(([id, files]): [string, Found] => [id, firstWithContent(repo, files)]),
      ["claude-code", claudeReads(repo)],
      ["pi", piReads(repo)],
    ];
    for (const [id, found] of own) {
      const pass = grade(found).pass;
      if (pass !== shared.pass) byModel[id] = pass;
    }

    return {
      ...shared,
      label: LABEL,
      id: "agents_md",
      ...(Object.keys(byModel).length > 0 ? { byModel } : {}),
    };
  },
};
