import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { shouldAnnounceRelease } from "../lib/release-notice";

function storage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    },
  };
}

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
});

describe("release announcement", () => {
  it("skips a first visit but counts it, so the next release shows", () => {
    storage();
    assert.equal(shouldAnnounceRelease("0.9.7"), false);
    assert.equal(shouldAnnounceRelease("0.9.8"), true);
  });

  it("shows once to a visitor from an earlier release", () => {
    storage({ "afc:release-seen": "0.9.6" });
    assert.equal(shouldAnnounceRelease("0.9.7"), true);
    assert.equal(shouldAnnounceRelease("0.9.7"), false);
  });

  it("stays quiet when storage is unavailable", () => {
    assert.equal(shouldAnnounceRelease("0.9.7"), false);
  });
});
