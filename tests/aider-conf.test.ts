import { strict as assert } from "node:assert";
import { afterEach, describe, test } from "node:test";

import { aiderConf } from "../lib/scoring/signals/aider-conf";
import { makeFixture, removeFixture } from "./_helpers";

describe("aider_conf", () => {
  let fixture = "";
  afterEach(() => {
    if (fixture) removeFixture(fixture);
    fixture = "";
  });

  const pass = (conf: string) => {
    fixture = makeFixture({ ".aider.conf.yml": conf });
    return aiderConf.check(fixture).pass;
  };

  test("a command on the line counts", () => assert.equal(pass("test-cmd: bun run test\n"), 1));
  test("a block list of lint commands counts", () =>
    assert.equal(pass('lint-cmd:\n  - "python: flake8"\n  - "go: golangci-lint run"\n'), 1));
  test("a flow list counts, an empty one does not", () => {
    assert.equal(pass('lint-cmd: ["python: flake8"]\n'), 1);
    removeFixture(fixture);
    assert.equal(pass("lint-cmd: []\nmodel: sonnet\n"), 0.5);
  });
  test("a model choice alone is not useful", () => assert.equal(pass("model: sonnet\n"), 0.5));
});
