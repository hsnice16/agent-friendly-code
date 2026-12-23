import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { packRows, unpackRows } from "../lib/utils/pack-rows";
import { restoreRepoUrl, shortenRepoUrl } from "../lib/utils/repo-file-url";

describe("packRows", () => {
  it("round-trips rows, null and false included", () => {
    const rows = [
      { name: "a", stars: 1, file: null, setup: false },
      { name: "b", stars: null, file: "AGENTS.md", setup: true },
    ];
    assert.deepEqual(unpackRows(packRows<(typeof rows)[number] | object>(rows)), rows);
  });

  it("packs an empty list", () => {
    assert.deepEqual(unpackRows(packRows([])), []);
  });
});

describe("shortenRepoUrl", () => {
  const repo = { host: "github", owner: "axios", name: "axios" };

  it("drops what the row already says, and restores it", () => {
    const url = "https://github.com/axios/axios/blob/v1.x/AGENTS.md#ai";
    assert.equal(shortenRepoUrl(repo, url), "blob/v1.x/AGENTS.md#ai");
    assert.equal(restoreRepoUrl(repo, "blob/v1.x/AGENTS.md#ai"), url);
  });

  it("leaves any other URL whole", () => {
    for (const url of ["https://github.com/axios/axios2/blob/main/A.md", "https://gitlab.com/axios/axios/-/blob/m/A"]) {
      assert.equal(shortenRepoUrl(repo, url), url);
      assert.equal(restoreRepoUrl(repo, url), url);
    }
  });
});
