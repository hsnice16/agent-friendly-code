import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

import { findLeaks } from "../lib/db-leaks";

const bytes = (s: string) => Buffer.from(s, "latin1");

describe("findLeaks", () => {
  test("passes repo-relative paths and URLs", () => {
    assert.deepEqual(findLeaks(bytes("AGENTS.md\x00.cursor/rules\x00https://github.com/task-runner/task-runner")), []);
  });

  // The shape of the 2026-04 leak: a record-header letter right before the path.
  test("flags an absolute path glued to a header byte", () => {
    const leaks = findLeaks(bytes("\x01t/Users/someone/project/tmp-clones/x/README.md"));
    assert.equal(leaks.length, 1);
    assert.equal(leaks[0].label, "local path");
    assert.equal(leaks[0].offset, 2);
  });

  test("flags Linux, macOS temp and Windows paths", () => {
    const labels = findLeaks(bytes("/home/runner/x /var/folders/ab/T/x C:\\Users\\x")).map((l) => l.label);
    assert.deepEqual(labels, ["local path", "local path", "local path"]);
  });

  test("flags tokens and private keys", () => {
    const labels = findLeaks(
      bytes(`ghp_${"a".repeat(36)} glpat-${"b".repeat(20)} AKIA${"C".repeat(16)} -----BEGIN RSA PRIVATE ${"KEY"}-----`),
    ).map((l) => l.label);
    assert.deepEqual(labels, ["GitHub token", "GitLab token", "AWS key", "private key"]);
  });

  test("flags Google, npm and Stripe keys", () => {
    const labels = findLeaks(bytes(`AIza${"d".repeat(35)} npm_${"e".repeat(36)} sk_live_${"f".repeat(24)}`)).map(
      (l) => l.label,
    );
    assert.deepEqual(labels, ["Google API key", "npm token", "Stripe key"]);
  });

  test("flags stateless installation tokens and credentials in a URL", () => {
    const labels = findLeaks(
      bytes(`ghs_123456_${"a".repeat(20)}.${"b".repeat(20)} https://x-access-token:${"c".repeat(12)}@github.com`),
    ).map((l) => l.label);
    assert.deepEqual(labels, ["GitHub token", "credentials in a URL"]);
  });

  test("passes a repo's own home folder", () => {
    assert.deepEqual(findLeaks(bytes("src/home/Home.test.tsx")), []);
  });

  test("passes prefixes that are only words", () => {
    assert.deepEqual(findLeaks(bytes("npm_config_cache sk_live_short AIzaShort")), []);
  });

  test("reports a token by its prefix only", () => {
    assert.equal(findLeaks(bytes(`ghp_${"a".repeat(36)}`))[0].match, "ghp_aaaa…");
  });

  test("replaces unprintable bytes in the reported match", () => {
    assert.match(findLeaks(bytes("/Users/x\x00\x01y"))[0].match, /^\/Users\/x\?\?y$/);
  });
});

// The publish job re-checks the artifact with grep, since it runs no dependency
// code; a pattern added to one list only would pass there unseen.
describe("scheduled-rescore grep", () => {
  const yaml = readFileSync(".github/workflows/scheduled-rescore.yml", "utf8");
  const grep = new RegExp(yaml.match(/grep -aqE '([^']+)'/)![1]);

  test("flags every leak findLeaks flags, and nothing it passes", () => {
    const samples = [
      "/Users/x",
      "/home/runner/x",
      `ghs_123456_${"a".repeat(20)}.${"b".repeat(20)}`,
      `https://x-access-token:${"a".repeat(12)}@github.com`,
      "/var/folders/x",
      "/private/var/x",
      "/tmp/afc-x",
      "C:\\Users\\x",
      `ghp_${"a".repeat(36)}`,
      `github_pat_${"a".repeat(22)}`,
      `glpat-${"b".repeat(20)}`,
      `AKIA${"C".repeat(16)}`,
      `AIza${"d".repeat(35)}`,
      `npm_${"e".repeat(36)}`,
      `sk_live_${"f".repeat(24)}`,
      `sk-ant-${"g".repeat(20)}`,
      `xoxb-${"h".repeat(10)}`,
      `dodo_live_${"i".repeat(16)}`,
      `whsec_${"j".repeat(24)}`,
      `-----BEGIN RSA PRIVATE ${"KEY"}-----`,
      "AGENTS.md https://github.com/task-runner/task-runner",
      "npm_config_cache sk_live_short AIzaShort",
    ];
    for (const s of samples) assert.equal(grep.test(s), findLeaks(bytes(s)).length > 0, s);
  });
});
