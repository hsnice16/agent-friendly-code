import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { rememberPromotedVisit, takePromotedVisit } from "../lib/sponsors/promoted-visits";

describe("promoted visits", () => {
  it("knows only the repos opened from a promoted row", () => {
    const sent = { repo: "github/Acme/App", house: false };
    rememberPromotedVisit({ host: "github", owner: "Acme", name: "App" }, sent);

    assert.equal(takePromotedVisit({ host: "gitlab", owner: "acme", name: "app" }), undefined);
    assert.equal(takePromotedVisit({ host: "github", owner: "acme", name: "other" }), undefined);
    assert.deepEqual(takePromotedVisit({ host: "github", owner: "acme", name: "app" }), sent);
    assert.equal(takePromotedVisit({ host: "github", owner: "acme", name: "app" }), undefined, "one visit only");
  });
});
