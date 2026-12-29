import "./_next-cache";

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

import { cachedLiveScore, latestLiveScore } from "../lib/live-score/cached";
import { TooLargeError } from "../lib/live-score/hosts";
import type { ParsedRepo } from "../lib/repo-url";
import { cacheStore as store } from "./_next-cache";

const realFetch = globalThis.fetch;
beforeEach(() => store.clear());
afterEach(() => {
  globalThis.fetch = realFetch;
});

const repo = (owner: string, name: string): ParsedRepo =>
  ({ host: "github", owner, name, cloneUrl: "", canonicalUrl: `https://github.com/${owner}/${name}` }) as ParsedRepo;

// A public repo whose truncated root has more subtrees than listTree will walk.
function serveTooLarge(): string[] {
  const calls: string[] = [];
  globalThis.fetch = (async (input: string | URL) => {
    const url = String(input);
    calls.push(url);
    if (/\/repos\/[^/]+\/[^/]+$/.test(url)) return Response.json({ private: false, topics: [] });
    if (url.includes("/commits/HEAD")) return Response.json({ sha: "abc" });
    if (url.endsWith("?recursive=1")) return Response.json({ truncated: true, tree: [] });
    const tree = Array.from({ length: 501 }, (_, i) => ({ path: `d${i}`, type: "tree", mode: "040000", sha: `s${i}` }));
    return Response.json({ tree });
  }) as typeof fetch;
  return calls;
}

describe("latestLiveScore", () => {
  it("scores a new commit at once, and reuses the score of one it has seen", async (t) => {
    t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
    let sha = "one";
    const trees: string[] = [];
    globalThis.fetch = (async (input: string | URL) => {
      const url = String(input);
      if (/\/repos\/[^/]+\/[^/]+$/.test(url)) return Response.json({ private: false, topics: [] });
      if (url.includes("/commits/HEAD")) return Response.json({ sha });
      if (url.includes("/git/trees/")) {
        trees.push(url);
        const path = sha === "one" ? "main.py" : "AGENTS.md";
        return Response.json({ truncated: false, tree: [{ path, type: "blob", mode: "100644", sha: "b" }] });
      }
      return new Response("Run `npm test` before you push.");
    }) as typeof fetch;

    const before = await latestLiveScore(repo("o", "fixed"));
    await latestLiveScore(repo("o", "fixed"));
    assert.equal(trees.length, 1);

    sha = "two";
    t.mock.timers.tick(16_000);
    const after = await latestLiveScore(repo("o", "fixed"));
    assert.equal(after?.sha, "two");
    assert.ok((after?.overall ?? 0) > (before?.overall ?? 0));
  });

  it("spends one host call on a burst of views, and keeps the last score when the quota runs out", async (t) => {
    t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
    let heads = 0;
    let limited = false;
    globalThis.fetch = (async (input: string | URL) => {
      const url = String(input);
      if (url.includes("/commits/HEAD")) heads++;
      if (limited) return new Response(null, { status: 403, headers: { "x-ratelimit-remaining": "0" } });
      if (/\/repos\/[^/]+\/[^/]+$/.test(url)) return Response.json({ private: false, topics: [] });
      if (url.includes("/commits/HEAD")) return Response.json({ sha: "one" });
      if (url.includes("/git/trees/")) return Response.json({ truncated: false, tree: [] });
      return new Response("");
    }) as typeof fetch;

    for (let i = 0; i < 5; i++) await latestLiveScore(repo("o", "viral"));
    assert.equal(heads, 1);

    limited = true;
    t.mock.timers.tick(16_000);
    assert.equal((await latestLiveScore(repo("o", "viral")))?.sha, "one");
    await assert.rejects(latestLiveScore(repo("o", "never-scored")));
  });

  it("returns null for a repo the host doesn't know", async () => {
    globalThis.fetch = (async () => new Response(null, { status: 404 })) as typeof fetch;
    assert.equal(await latestLiveScore(repo("o", "gone")), null);
  });
});

describe("cachedLiveScore", () => {
  it("caches too-large and re-throws it without calling the host again", async () => {
    const calls = serveTooLarge();
    await assert.rejects(cachedLiveScore(repo("o", "big")), TooLargeError);
    const first = calls.length;
    assert.ok(first > 0);
    await assert.rejects(cachedLiveScore(repo("o", "big")), TooLargeError);
    assert.equal(calls.length, first);
  });

  it("shares one entry across owner/name casing", async () => {
    const calls = serveTooLarge();
    await assert.rejects(cachedLiveScore(repo("o", "big")), TooLargeError);
    const first = calls.length;
    await assert.rejects(cachedLiveScore(repo("O", "BIG")), TooLargeError);
    assert.equal(calls.length, first);
  });

  it("does not cache a transient failure", async () => {
    const calls: string[] = [];
    globalThis.fetch = (async (input: string | URL) => {
      calls.push(String(input));
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    await assert.rejects(cachedLiveScore(repo("o", "flaky")));
    const first = calls.length;
    await assert.rejects(cachedLiveScore(repo("o", "flaky")));
    assert.ok(calls.length > first);
    assert.equal(store.size, 0);
  });
});
