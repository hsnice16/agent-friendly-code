import { mkdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

import type { RepoHost } from "../clients/github";
import { createResolver, entryKind, MAX_READ_BYTES } from "../scoring/signals/helpers";
import { childDirs } from "../scoring/signals/nearby";
import { CONTENT_CANDIDATES, MAX_NEAR_FETCHES, NEAR_CONTENT_CANDIDATES } from "./content-files";
import {
  assertNotRateLimited,
  blobUrl,
  hostToken,
  listTree,
  MAX_FOLDERS,
  rawUrl,
  requestHeaders,
  TooLargeError,
  type TreeEntry,
} from "./hosts";
import { pooled, readCapped, timedFetch } from "./http";

// A tree can hold up to MAX_ENTRIES links, and each request or blob lookup is a
// call against the shared token. Past these caps a link keeps its placeholder,
// which the scorer reads exactly like a link it would not follow.
const MAX_LINK_LOOKUPS = 1000;
const MAX_BLOB_LOOKUPS = 50;

// One past PATH_MAX, so an over-long target still fails to link as it did uncapped.
const MAX_LINK_TARGET_BYTES = 4097;

// The only thing standing between an attacker-chosen path and the filesystem.
export function safeAbsolute(dest: string, path: string): string | null {
  if (!path || path.startsWith("/") || path.split("/").includes("..")) return null;
  const abs = join(dest, path);
  return resolve(abs).startsWith(resolve(dest) + sep) ? abs : null;
}

// A 404 at a pinned commit is final, so it is scored as unreadable and cached. A 5xx says
// nothing about the file, and an empty one would be cached as a wrong score.
function assertHostUp(res: Response, path: string): void {
  if (res.status >= 500) throw new Error(`${res.status} fetching ${path}`);
}

async function linkTargets(
  host: RepoHost,
  owner: string,
  name: string,
  ref: string,
  dest: string,
  symlinks: TreeEntry[],
  headers: Record<string, string>,
  deadline?: AbortSignal,
): Promise<Set<string>> {
  const placeholders = new Set(symlinks.slice(MAX_LINK_LOOKUPS).map((e) => e.path));
  const linked: string[] = [];
  let blobLookups = 0;

  const text = async (res: Response) => new TextDecoder().decode(await readCapped(res, MAX_LINK_TARGET_BYTES));

  await pooled(symlinks.slice(0, MAX_LINK_LOOKUPS), async (entry) => {
    // Never trim the target: vercel/ai commits "packages/ai/README.md\n", so git
    // leaves the link dangling. Trimming would repair it and invent a README the
    // real pipeline never sees.
    let target: string | null = null;

    const res = await timedFetch(rawUrl(host, owner, name, ref, entry.path), { headers }, deadline);
    assertNotRateLimited(host, res);
    assertHostUp(res, entry.path);
    if (res.ok) {
      target = await text(res);
    } else if (entry.sha && blobLookups < MAX_BLOB_LOOKUPS) {
      const blob = blobUrl(host, owner, name, entry.sha);
      if (blob) {
        blobLookups++;
        const blobHeaders = { ...headers, Accept: "application/vnd.github.raw+json" };
        const blobRes = await timedFetch(blob, { headers: blobHeaders }, deadline);
        assertNotRateLimited(host, blobRes);
        assertHostUp(blobRes, entry.path);
        if (blobRes.ok) target = await text(blobRes);
      }
    }

    const abs = safeAbsolute(dest, entry.path);

    // No target, an empty one, or one leading out of the tree (an absolute path,
    // ../, the root itself): keep the placeholder. Removing it would drop the
    // entry from `size`'s file count, which a clone still counts.
    if (!target || !abs || !resolve(dirname(abs), target).startsWith(resolve(dest) + sep)) {
      placeholders.add(entry.path);
      return;
    }

    try {
      rmSync(abs, { force: true });
      symlinkSync(target, abs);
      linked.push(entry.path);
    } catch {
      placeholders.add(entry.path);
      try {
        writeFileSync(abs, "");
      } catch {}
    }
  });

  // The check above reads one target as text. Links that each stay inside can
  // chain (`x -> y/../..`, `y -> ../../r`) to a real path outside, which only
  // exists once every link is written.
  const root = realpathSync.native(dest);
  for (const path of linked) {
    const abs = join(dest, path);
    let rel: string;
    try {
      rel = relative(root, realpathSync.native(abs));
    } catch {
      continue; // Dangling, as a clone has it.
    }
    if (rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
      placeholders.add(path);
      rmSync(abs, { force: true });
      writeFileSync(abs, "");
    }
  }

  return placeholders;
}

async function fetchContent(
  host: RepoHost,
  owner: string,
  name: string,
  ref: string,
  dest: string,
  headers: Record<string, string>,
  placeholders: Set<string>,
  deadline?: AbortSignal,
): Promise<void> {
  // realpathSync resolves symlinks in the *base* path too, so a /tmp dest comes
  // back as /private/tmp on macOS; relativising against `dest` would emit
  // ../../private/tmp/… and every fetch would 404 into an empty file.
  const root = realpathSync.native(dest);

  const near = ["", ...childDirs(dest)].flatMap((base) =>
    NEAR_CONTENT_CANDIDATES.map((c) => (base ? `${base}/${c}` : c)),
  );
  const nearStart = CONTENT_CANDIDATES.length;

  const resolveIn = createResolver(dest);
  const wanted = new Set<string>();
  let nearFetches = 0;
  for (const [i, candidate] of [...CONTENT_CANDIDATES, ...near].entries()) {
    // Root first, then folders in the scorer's own order: past the cap a hostile repo
    // (64 folders each holding every candidate) can only lose its last folders' configs.
    if (i >= nearStart && nearFetches >= MAX_NEAR_FETCHES) break;
    // The scorer's own case-insensitive lookup, then the OS follows any symlink:
    // whichever file scoring will actually read is the one we fetch.
    const hit = resolveIn(candidate);
    if (!hit || entryKind(dest, join(dest, hit)) !== "file") continue;
    try {
      const rel = relative(root, realpathSync.native(join(dest, hit)));
      // A placeholder's raw URL would serve a link the scorer never follows.
      if (!rel || rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel) || placeholders.has(rel)) continue;
      if (i >= nearStart && !wanted.has(rel)) nearFetches++;
      wanted.add(rel);
    } catch {}
  }

  await pooled([...wanted], async (path) => {
    const res = await timedFetch(rawUrl(host, owner, name, ref, path), { headers }, deadline);
    // A swallowed rate limit would cache an empty README as the score for an hour.
    assertNotRateLimited(host, res);
    assertHostUp(res, path);
    if (!res.ok) return;
    // The scorer reads no further than MAX_READ_BYTES either.
    writeFileSync(join(root, path), await readCapped(res, MAX_READ_BYTES));
  });
}

/**
 * Build a directory `scoreRepo()` reads identically to a `git clone` of `ref`.
 *
 * Every path exists; only the files a signal reads carry real bytes. Callers own
 * cleanup — wrap in try/finally with rmSync.
 */
export async function materialize(
  host: RepoHost,
  owner: string,
  name: string,
  ref: string,
  dest: string,
  deadline?: AbortSignal,
): Promise<void> {
  const token = hostToken(host);
  const headers = requestHeaders(host, token);
  const entries = await listTree(host, owner, name, ref, token, deadline);

  if (tooManyFolders(entries)) throw new TooLargeError(host);

  mkdirSync(dest, { recursive: true });
  onDisk++;
  try {
    const symlinks = placeholdersOrTooLarge(entries, dest, host);
    const placeholders = await linkTargets(host, owner, name, ref, dest, symlinks, headers, deadline);
    await fetchContent(host, owner, name, ref, dest, headers, placeholders, deadline);
  } finally {
    onDisk--;
  }
}

/** Counts parents too: Bitbucket lists only so deep, and a file's path creates every folder above it. */
function tooManyFolders(entries: TreeEntry[]): boolean {
  const folders = new Set<string>();
  for (const { kind, path } of entries) {
    let dir = kind === "dir" ? path : path.slice(0, Math.max(0, path.lastIndexOf("/")));
    while (dir && !folders.has(dir)) {
      folders.add(dir);
      if (folders.size > MAX_FOLDERS) return true;
      dir = dir.slice(0, Math.max(0, dir.lastIndexOf("/")));
    }
  }
  return false;
}

// Trees sharing this instance's disk.
let onDisk = 0;

const UNWRITABLE = new Set(["ENAMETOOLONG", "EEXIST", "EISDIR", "ENOTDIR"]);

function placeholdersOrTooLarge(entries: TreeEntry[], dest: string, host: RepoHost): TreeEntry[] {
  try {
    return writePlaceholders(entries, dest);
  } catch (err) {
    // Names the filesystem can't hold, two that decode to one path, or more files than fit.
    // Refused like an oversized tree, so the answer is cached: any other throw re-lists the
    // tree, hundreds of API calls, on every request.
    const code = (err as NodeJS.ErrnoException).code ?? "";
    // A disk other trees helped fill says nothing about this one.
    if (UNWRITABLE.has(code) || (code === "ENOSPC" && onDisk === 1)) throw new TooLargeError(host);
    throw err;
  }
}

/** Creates every path empty, and returns the symlinks still to resolve. */
function writePlaceholders(entries: TreeEntry[], dest: string): TreeEntry[] {
  const symlinks: TreeEntry[] = [];

  for (const entry of entries) {
    const abs = safeAbsolute(dest, entry.path);
    if (!abs) continue;

    if (entry.kind === "dir") {
      mkdirSync(abs, { recursive: true });
      continue;
    }

    mkdirSync(dirname(abs), { recursive: true });
    // Placeholder first, symlinks included: a link to a file counts as one file
    // either way, so a failed target lookup degrades instead of dropping the
    // entry from `size`'s count.
    writeFileSync(abs, "");
    if (entry.kind === "symlink") symlinks.push(entry);
  }

  return symlinks;
}
