import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, describe, it } from "node:test";

import { listTree, RateLimitedError, TooLargeError } from "../lib/live-score/hosts";
import { materialize } from "../lib/live-score/materialize";

const base = mkdtempSync(join(tmpdir(), "afc-rl-"));
after(() => rmSync(base, { recursive: true, force: true }));

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

// First matching pattern wins; anything unmatched is a 404.
function route(table: [RegExp, () => Response][]) {
  globalThis.fetch = (async (input: string | URL) => {
    const url = String(input);
    for (const [pattern, reply] of table) if (pattern.test(url)) return reply();
    return new Response("nf", { status: 404 });
  }) as typeof fetch;
}

const status = (code: number) => () => new Response("", { status: code });
const dir = { path: "src", type: "tree", mode: "040000", sha: "s1" };
const readme = { path: "README.md", type: "blob", mode: "100644", sha: "r1" };

describe("a spent quota surfaces as RateLimitedError, never as a missing tree or file", () => {
  for (const code of [403, 429]) {
    it(`GitHub tree listing (${code})`, async () => {
      route([[/git\/trees/, status(code)]]);
      await assert.rejects(listTree("github", "o", "n", "abc"), RateLimitedError);
    });

    it(`GitHub truncated-tree root (${code})`, async () => {
      route([
        [/\?recursive=1$/, () => Response.json({ truncated: true, tree: [] })],
        [/git\/trees\/abc$/, status(code)],
      ]);
      await assert.rejects(listTree("github", "o", "n", "abc"), RateLimitedError);
    });

    it(`GitHub truncated-tree subtree (${code})`, async () => {
      route([
        [/trees\/abc\?recursive=1$/, () => Response.json({ truncated: true, tree: [] })],
        [/git\/trees\/abc$/, () => Response.json({ tree: [dir] })],
        [/git\/trees\/s1/, status(code)],
      ]);
      await assert.rejects(listTree("github", "o", "n", "abc"), RateLimitedError);
    });

    it(`GitLab pagination (${code})`, async () => {
      route([[/gitlab\.com/, status(code)]]);
      await assert.rejects(listTree("gitlab", "o", "n", "abc"), RateLimitedError);
    });

    it(`content fetch during materialize (${code})`, async () => {
      route([
        [/git\/trees\/abc/, () => Response.json({ truncated: false, tree: [readme] })],
        [/raw\.githubusercontent\.com/, status(code)],
      ]);
      await assert.rejects(materialize("github", "o", "n", "abc", join(base, `m${code}`)), RateLimitedError);
    });
  }

  for (const code of [500, 503]) {
    it(`a listed file the host fails to serve is an error, never an empty file (${code})`, async () => {
      route([
        [/git\/trees\/abc/, () => Response.json({ truncated: false, tree: [readme] })],
        [/raw\.githubusercontent\.com/, status(code)],
      ]);
      await assert.rejects(materialize("github", "o", "n", "abc", join(base, `f${code}`)), /fetching README\.md/);
    });
  }

  // Throwing would never be cached, so one such repo could spend the quota on reloads.
  it("a listed file that answers 404 at the pinned commit is left unreadable", async () => {
    route([[/git\/trees\/abc/, () => Response.json({ truncated: false, tree: [readme] })]]);
    const dest = join(base, "f404");
    await materialize("github", "o", "n", "abc", dest);
    assert.equal(readFileSync(join(dest, "README.md"), "utf8"), "");
  });

  it("a symlink the host fails to serve is an error, never a dangling link", async () => {
    route([
      [/git\/trees\/abc/, () => Response.json({ truncated: false, tree: [{ ...readme, mode: "120000" }] })],
      [/raw\.githubusercontent\.com/, status(503)],
    ]);
    await assert.rejects(materialize("github", "o", "n", "abc", join(base, "l503")), /503/);
  });

  it("walks a level deeper into a subtree that is itself truncated", async () => {
    const lib = { path: "lib", type: "tree", mode: "040000", sha: "s2" };
    route([
      [/trees\/abc\?recursive=1$/, () => Response.json({ truncated: true, tree: [] })],
      [/git\/trees\/abc$/, () => Response.json({ tree: [dir, readme] })],
      [/git\/trees\/s1\?recursive=1$/, () => Response.json({ truncated: true, tree: [readme] })],
      [/git\/trees\/s1$/, () => Response.json({ tree: [readme, lib] })],
      [/git\/trees\/s2/, () => Response.json({ truncated: false, tree: [{ ...readme, path: "z.md" }] })],
    ]);
    const paths = (await listTree("github", "o", "n", "abc")).map((e) => e.path).sort();
    assert.deepEqual(paths, ["README.md", "src", "src/README.md", "src/lib", "src/lib/z.md"]);
  });

  it("stops at the call cap when every level truncates", async () => {
    let calls = 0;
    route([
      [/git\/trees\/.*\?recursive=1$/, () => Response.json({ truncated: true, tree: [], n: calls++ })],
      [/git\/trees\//, () => Response.json({ tree: [dir], n: calls++ })],
    ]);
    await listTree("github", "o", "n", "abc");
    assert.ok(calls <= 202, `${calls} calls`);
  });

  it("keeps a too-wide folder's cut-short listing instead of refusing the repo", async () => {
    const wide = Array.from({ length: 300 }, (_, i) => ({ ...dir, path: `p${i}`, sha: `w${i}` }));
    route([
      [/trees\/abc\?recursive=1$/, () => Response.json({ truncated: true, tree: [] })],
      [/git\/trees\/abc$/, () => Response.json({ tree: [dir, readme] })],
      [
        /git\/trees\/s1\?recursive=1$/,
        () => Response.json({ truncated: true, tree: [{ ...readme, path: "p0/a.md" }] }),
      ],
      [/git\/trees\/s1$/, () => Response.json({ tree: wide })],
    ]);
    const paths = (await listTree("github", "o", "n", "abc")).map((e) => e.path);
    assert.ok(paths.includes("README.md") && paths.includes("src/p0/a.md") && paths.includes("src/p299"));
  });

  it("refuses a root with more folders than the call cap", async () => {
    const wide = Array.from({ length: 300 }, (_, i) => ({ ...dir, path: `p${i}`, sha: `w${i}` }));
    route([
      [/trees\/abc\?recursive=1$/, () => Response.json({ truncated: true, tree: [] })],
      [/git\/trees\/abc$/, () => Response.json({ tree: wide })],
    ]);
    await assert.rejects(listTree("github", "o", "n", "abc"), TooLargeError);
  });

  it("a 404 tree stays a plain error", async () => {
    route([]);
    await assert.rejects(listTree("github", "o", "n", "abc"), (err) => !(err instanceof RateLimitedError));
  });
});
