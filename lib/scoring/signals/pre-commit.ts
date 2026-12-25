import { join } from "node:path";

import { createResolver, readSafe, walkFind } from "./helpers";
import { isSkippedDir } from "./nearby";
import type { Signal } from "./types";

const LEFTHOOK = ["yml", "yaml", "toml", "json", "jsonc"].flatMap((ext) => [
  `lefthook.${ext}`,
  `.lefthook.${ext}`,
  `.config/lefthook.${ext}`,
]);

const CANDIDATES = [
  ".pre-commit-config.yaml",
  // pre-commit itself reads only `.yaml`; prek reads both, and `prek.toml`.
  ".pre-commit-config.yml",
  "prek.toml",
  ".husky",
  ".vite-hooks",
  ".huskyrc",
  ".huskyrc.json",
  ...LEFTHOOK,
  ".simple-git-hooks.js",
  ".simple-git-hooks.cjs",
  ".simple-git-hooks.mjs",
  ".simple-git-hooks.json",
  "simple-git-hooks.js",
  "simple-git-hooks.cjs",
  "simple-git-hooks.mjs",
  "simple-git-hooks.json",
  ".rusty-hook.toml",
  "rusty-hook.toml",
  ".overcommit.yml",
  "captainhook.json",
  "grumphp.yml",
  "grumphp.yaml",
  "grumphp.yml.dist",
  "grumphp.yaml.dist",
  "grumphp.dist.yml",
  "grumphp.dist.yaml",
  "hk.pkl",
];

// simple-git-hooks and yorkie read a top-level key; Husky up to v4 read `husky.hooks`.
function packageJsonHooks(text: string): boolean {
  try {
    const pkg = JSON.parse(text);
    return !!pkg && typeof pkg === "object" && !!(pkg["simple-git-hooks"] || pkg.gitHooks || pkg.husky?.hooks);
  } catch {
    return false;
  }
}

// [ \t], not \s: with `m`, \s spans newlines and a file of blank lines goes quadratic.
const CARGO_HUSKY_RE = /^[ \t]*cargo-husky[ \t]*=/m;

// Git never runs a hook from the tree, so a repo without a framework commits the script
// (`.githooks/pre-commit`, `tools/pre-push`) and a setup step copies, links or points
// `core.hooksPath` at it. The name is git's own, so it is enough without
// reading the file, except that a source extension also needs a hooks folder: `src/commands/pre-commit.ts` is a program.
const HOOK_SCRIPT_RE =
  /(^|\/)(pre-(commit|push)(\.(sh|bash|ps1))?|(\.[\w-]*hooks|git-?hooks|hooks)\/pre-(commit|push)\.(py|rb|pl|[cm]?js|ts)|(\.[\w-]*hooks|git-?hooks)\/pre-(commit|push)\/[^/]+)$/;
// Scripts here are run by an agent or a CI job, not by git.
const NOT_GIT = new Set([".agents", ".claude", ".codex", ".cursor", ".gemini", ".openhands", ".github", "skills"]);

function hookScript(repo: string): string | null {
  const [hit] = walkFind(
    repo,
    (rel) =>
      HOOK_SCRIPT_RE.test(rel) &&
      !rel
        .split("/")
        .slice(0, -1)
        .some((d) => isSkippedDir(d) || NOT_GIT.has(d)),
    4,
    1,
  );
  return hit ?? null;
}

export const preCommit: Signal = {
  id: "pre_commit",
  label: "Pre-commit / git hooks",
  description: "Pre-commit hooks catch problems before the agent waits on CI.",
  improveSuggestion:
    "Set up pre-commit (.pre-commit-config.yaml), husky, or lefthook to run format+lint on every commit.",
  check: (repo) => {
    const resolve = createResolver(repo);
    let m = CANDIDATES.map(resolve).find(Boolean) ?? null;

    if (!m) {
      const pkg = resolve("package.json");
      if (pkg && packageJsonHooks(readSafe(join(repo, pkg), repo))) m = pkg;
    }

    if (!m) {
      const cargo = resolve("Cargo.toml");
      if (cargo && CARGO_HUSKY_RE.test(readSafe(join(repo, cargo), repo))) m = cargo;
    }

    if (m) {
      return {
        pass: 1,
        matchedPath: m,
        id: "pre_commit",
        label: "Pre-commit / git hooks",
        detail: "Hook framework configured",
      };
    }

    const script = hookScript(repo);
    if (script) {
      return {
        pass: 1,
        id: "pre_commit",
        matchedPath: script,
        label: "Pre-commit / git hooks",
        detail: "Hook script committed",
      };
    }

    return {
      pass: 0,
      id: "pre_commit",
      label: "Pre-commit / git hooks",
      detail: "No hook config or committed hook script detected",
    };
  },
};
