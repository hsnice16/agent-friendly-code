import { strict as assert } from "node:assert";
import { afterEach, describe, test } from "node:test";

import { preCommit } from "../../lib/scoring/signals/pre-commit";
import { makeFixture, removeFixture } from "../_helpers";

describe("preCommit signal", () => {
  let fixture = "";

  afterEach(() => {
    if (fixture) {
      removeFixture(fixture);
      fixture = "";
    }
  });

  test("pass=0 with no hook framework", () => {
    fixture = makeFixture({ "README.md": "none" });
    assert.equal(preCommit.check(fixture).pass, 0);
  });

  test("pass=1 for lefthook.yml", () => {
    fixture = makeFixture({ "lefthook.yml": "pre-commit:\n  commands: {}" });
    assert.equal(preCommit.check(fixture).pass, 1);
  });

  test("pass=1 for .pre-commit-config.yaml", () => {
    fixture = makeFixture({ ".pre-commit-config.yaml": "repos: []" });
    assert.equal(preCommit.check(fixture).pass, 1);
  });

  test("pass=1 for a .husky directory", () => {
    fixture = makeFixture({ ".husky/pre-commit": "#!/bin/sh" });
    assert.equal(preCommit.check(fixture).pass, 1);
  });

  test("pass=1 for prek.toml", () => {
    fixture = makeFixture({
      "prek.toml": "repos = []",
    });
    const r = preCommit.check(fixture);

    assert.equal(r.pass, 1);
  });

  test("pass=1 for .lefthook.yml", () => {
    fixture = makeFixture({
      ".lefthook.yml": "pre-commit: {}",
    });
    const r = preCommit.check(fixture);

    assert.equal(r.pass, 1);
  });

  for (const path of [
    "tools/pre-push",
    ".githooks/pre-commit",
    "ui/.husky/pre-commit",
    "apps/api/.husky/pre-commit",
    "src/etc/pre-push.sh",
    ".build/git/git-hooks/pre-commit/100-check.sh",
  ]) {
    test(`pass=1 for a committed hook script at ${path}`, () => {
      fixture = makeFixture({ [path]: "#!/bin/sh" });
      const r = preCommit.check(fixture);
      assert.equal(r.pass, 1);
      assert.equal(r.matchedPath, path);
    });
  }

  for (const path of [
    "tests/fixtures/.husky/pre-commit",
    ".claude/hooks/pre-commit.sh",
    ".github/scripts/pre-commit.sh",
    "docs/pre-commit",
    "docs/pre-commit.md",
    "src/pre-commit/index.ts",
    "src/commands/pre-commit.ts",
    "lib/pre-commit.js",
    "src/react-hooks/pre-push/index.ts",
    ".githooks/commit-msg",
  ]) {
    test(`pass=0 for ${path}`, () => {
      fixture = makeFixture({ [path]: "x" });
      assert.equal(preCommit.check(fixture).pass, 0);
    });
  }

  test("pass=1 for lefthook.toml", () => {
    fixture = makeFixture({
      "lefthook.toml": "",
    });
    const r = preCommit.check(fixture);

    assert.equal(r.pass, 1);
  });
});
