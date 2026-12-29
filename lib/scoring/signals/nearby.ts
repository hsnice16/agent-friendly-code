import { readdirSync, realpathSync } from "node:fs";
import { join } from "node:path";

import { createResolver, entryKind, isFileEntry, isRealDir } from "./helpers";

// Folders holding samples, docs, fixtures or someone else's code: a manifest or
// config there describes that code, not the repo.
const SKIP = new Set([
  "bench",
  "benchmark",
  "benchmarks",
  "build",
  "demo",
  "demos",
  "deps",
  "dist",
  "doc",
  "docs",
  "e2e",
  "example",
  "examples",
  "extern",
  "external",
  "fixtures",
  "node_modules",
  "out",
  "playground",
  "reports",
  "sample",
  "samples",
  "site",
  "spec",
  "target",
  "template",
  "templates",
  "test",
  "testdata",
  "test-resources",
  "test_resources",
  "tests",
  "third-party",
  "third_party",
  "thirdparty",
  "tmp",
  "vendor",
  "website",
]);

export const isSkippedDir = (name: string) => SKIP.has(name.toLowerCase());

// A hostile root with thousands of folders must not cost thousands of listings.
export const MAX_CHILD_DIRS = 64;

/** Top-level folders a repo keeps its own code in (`src/`, `dotnet/`, `app/`), in a stable order. */
export function childDirs(repo: string): string[] {
  let entries: string[] = [];
  try {
    entries = readdirSync(repo).sort();
  } catch {
    return [];
  }

  const dirs: string[] = [];
  for (const e of entries) {
    if (dirs.length >= MAX_CHILD_DIRS) {
      break;
    }
    if (e.startsWith(".") || isSkippedDir(e)) {
      continue;
    }
    if (entryKind(repo, join(repo, e)) === "dir") {
      dirs.push(e);
    }
  }

  return dirs;
}

// Where monorepos keep their packages, one folder further down than `childDirs` looks.
const WORKSPACES = new Set(["apps", "crates", "libs", "modules", "packages", "services"]);

function workspaceDirs(repo: string): string[] {
  return childDirs(repo)
    .filter((d) => WORKSPACES.has(d.toLowerCase()))
    .flatMap((d) => childDirs(join(repo, d)).map((c) => `${d}/${c}`))
    .slice(0, MAX_CHILD_DIRS);
}

type NearSpec = {
  names?: readonly string[];
  /** Matched against each entry name, for names only a pattern describes (`*.slnx`). */
  patterns?: readonly RegExp[];
  /** "file" by default: a folder named like a config is not one. */
  kind?: "file" | "dir" | "any";
  /** A content check, for files only some of which count (`.editorconfig`). */
  accept?: (rel: string) => boolean;
};

/**
 * The first match at the root, else in a top-level folder. Root first, so a repo's
 * own file always wins over a subproject's. Returns the on-disk relative path.
 */
export function findNear(repo: string, spec: NearSpec): string | null {
  return findIn(repo, ["", ...childDirs(repo)], spec);
}

/** The same search in a monorepo's packages (`packages/core/`). By name only: Live Score fetches no contents there. */
export function findInWorkspaces(repo: string, spec: Omit<NearSpec, "accept">): string | null {
  return findIn(repo, workspaceDirs(repo), spec);
}

function findIn(repo: string, bases: string[], spec: NearSpec): string | null {
  const resolve = createResolver(repo);
  const kind = spec.kind ?? "file";
  const accept = spec.accept ?? (() => true);

  const fits = (rel: string) => {
    const abs = join(repo, rel);
    if (kind === "file" && !isFileEntry(repo, abs)) return false;
    if (kind === "dir" && entryKind(repo, abs) !== "dir") return false;
    return accept(rel);
  };

  for (const base of bases) {
    for (const name of spec.names ?? []) {
      const rel = resolve(base ? `${base}/${name}` : name);
      if (rel && fits(rel)) {
        return rel;
      }
    }

    if (!spec.patterns?.length) {
      continue;
    }

    let entries: string[] = [];
    try {
      entries = readdirSync(base ? join(repo, base) : repo).sort();
    } catch {
      continue;
    }

    for (const re of spec.patterns) {
      for (const e of entries) {
        const rel = base ? `${base}/${e}` : e;
        if (re.test(e) && fits(rel)) {
          return rel;
        }
      }
    }
  }

  return null;
}

// Bounded, so a repo without the folder doesn't cost a full walk.
const PARENT_DEPTH = 3;
const NO_DESCENT = new Set(["node_modules", ".git", "vendor", "target"]);

/** Every folder at one of these paths (`.cursor/rules`) in the repo or a subdirectory, the root's first. */
export function foldersNamed(repo: string, names: readonly string[]): string[] {
  const found: string[] = [];
  // Each real folder once: many links to one would have the caller read it per link, which is quadratic.
  const seen = new Set<string>();
  const own = new Set(names.map((n) => n.split("/")[0]));
  // One resolver for the whole scan: a fresh one re-lists every parent per folder,
  // which is quadratic on a root with thousands of folders.
  const resolve = createResolver(repo);
  const visit = (rel: string, depth: number) => {
    for (const name of names) {
      const dir = resolve(rel ? `${rel}/${name}` : name);
      if (!dir || entryKind(repo, join(repo, dir)) !== "dir") continue;
      const real = realpathSync.native(join(repo, dir));
      if (seen.has(real)) continue;
      seen.add(real);
      found.push(dir);
    }
    if (depth >= PARENT_DEPTH) return;

    let entries: string[] = [];
    try {
      entries = readdirSync(rel ? join(repo, rel) : repo).sort();
    } catch {}
    for (const e of entries) {
      if (NO_DESCENT.has(e) || own.has(e.toLowerCase())) continue;
      const child = rel ? `${rel}/${e}` : e;
      if (isRealDir(join(repo, child))) visit(child, depth + 1);
    }
  };

  visit("", 0);
  return found;
}
