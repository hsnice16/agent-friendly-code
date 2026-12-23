import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { checkoutOutcome } from "../lib/sponsors/checkout-return";
import { clearDraft, readDraft, saveDraft } from "../lib/sponsors/draft";

describe("return from checkout", () => {
  it("claims a payment or a failure only when Dodo stated one", () => {
    const of = (q: string) => checkoutOutcome(new URLSearchParams(q));
    assert.equal(of("status=succeeded"), "paid");
    assert.equal(of("status=failed"), "failed");
    assert.equal(of("status=cancelled"), "failed");
    for (const q of ["", "status=processing", "status=new_value"]) assert.equal(of(q), "pending", q);
  });

  it("keeps the form's text for the tab, and survives junk or no storage", () => {
    assert.equal(readDraft(), null, "no window");
    const m = new Map<string, string>();
    const sessionStorage = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => m.set(k, v),
      removeItem: (k: string) => m.delete(k),
    };
    Object.assign(globalThis, { window: { sessionStorage } });
    const draft = { name: "Acme", tagline: "Tools", url: "https://acme.dev" };
    saveDraft(draft);
    assert.deepEqual(readDraft(), draft);
    m.set([...m.keys()][0], '{"name":1}');
    assert.equal(readDraft(), null);
    clearDraft();
    assert.equal(m.size, 0);
  });
});
