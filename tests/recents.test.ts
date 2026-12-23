import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { markSubmitted, readRecents, recordScore } from "../lib/live-score/recents";

const storage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

const repo = { host: "github", owner: "o", name: "n" };

describe("recordScore", () => {
  beforeEach(() => {
    Object.assign(globalThis, { window: { localStorage: storage(), sessionStorage: storage() } });
  });

  it("returns the earlier score once it moves, and keeps it across reloads", () => {
    assert.equal(recordScore({ ...repo, score: 62 }), null);
    assert.equal(recordScore({ ...repo, score: 71 }), 62);
    assert.equal(recordScore({ ...repo, score: 71 }), 62);
    assert.equal(readRecents().length, 1);
  });

  it("treats another spelling as the same repo", () => {
    recordScore({ ...repo, score: 62 });
    assert.equal(recordScore({ ...repo, owner: "O", score: 71 }), 62);
    assert.equal(readRecents().length, 1);
  });

  it("ignores a move too small to show", () => {
    recordScore({ ...repo, score: 62.01 });
    assert.equal(recordScore({ ...repo, score: 62.02 }), null);
  });

  it("leaves out a board repo someone is only browsing", () => {
    recordScore({ ...repo, score: 62, board: true });
    assert.deepEqual(readRecents(), []);

    markSubmitted({ ...repo, name: "N" });
    recordScore({ ...repo, score: 62, board: true });
    assert.equal(readRecents()[0]?.board, true);
  });

  it("reads entries saved before `previous` existed, and drops malformed ones", () => {
    window.localStorage.setItem("afc:recent-scores", JSON.stringify([{ ...repo, score: 50 }, null, { host: 1 }]));
    assert.deepEqual(readRecents(), [{ ...repo, score: 50 }]);
  });
});
