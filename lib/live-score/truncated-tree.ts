import { pooled } from "./http";

export type GitHubNode = { path: string; type: string; mode: string; sha: string };

type Listing = { tree: GitHubNode[]; truncated?: boolean };

// Each is one API call against the shared token. Above any fixture (kotlin takes ~90).
const MAX_CALLS = 200;

/**
 * `?recursive=1` truncates mid-walk in *sorted* order, so a huge repo loses whatever
 * sorts last — for JetBrains/kotlin that was gradlew, LICENSE, CONTRIBUTING.md and
 * tests/, worth 26.8 points. Walks one subtree at a time instead, going a level deeper
 * into any that truncates too (kotlin's compiler/). Null when the repo is too large.
 */
export async function walkTruncated(
  root: string,
  list: (sha: string, recursive: boolean) => Promise<Listing>,
  maxEntries: number,
): Promise<GitHubNode[] | null> {
  const merged = new Map<string, GitHubNode>();
  const add = (nodes: GitHubNode[], base: string) => {
    const placed = nodes.map((e) => ({ ...e, path: base + e.path }));
    for (const e of placed) merged.set(e.path, e);
    return placed.filter((e) => e.type === "tree");
  };

  let level = add((await list(root, false)).tree, "");
  let spare = MAX_CALLS - level.length;
  if (spare < 0) return null;

  while (level.length > 0) {
    const cut: GitHubNode[] = [];
    await pooled(level, async (dir) => {
      if (merged.size > maxEntries) return;
      const whole = await list(dir.sha, true);
      add(whole.tree, `${dir.path}/`);
      if (whole.truncated) cut.push(dir);
    });
    if (merged.size > maxEntries) return null;

    level = [];
    // Sorted: which folders get the calls left must not depend on reply order.
    for (const dir of cut.sort((a, b) => (a.path < b.path ? -1 : 1))) {
      if (spare < 1) break;
      spare--;
      const children = add((await list(dir.sha, false)).tree, `${dir.path}/`);
      // Too wide to walk (azure-sdk-for-java's sdk/): its cut-short listing stands.
      if (children.length > spare) continue;
      spare -= children.length;
      level.push(...children);
    }
  }

  return [...merged.values()];
}
