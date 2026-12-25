import assert from "node:assert/strict";
import { test } from "node:test";

import { hookFrameworkCounts } from "../lib/check-breakdowns";
import type { SignalFile } from "../lib/types/db";

test("each matched hook path is named after its framework", () => {
  for (const [matchedPath, framework] of [
    [".pre-commit-config.yaml", "pre-commit"],
    ["prek.toml", "pre-commit"],
    ["ui/.husky/pre-commit", "Husky"],
    [".vite-hooks", "Vite+"],
    ["web/.vite-hooks/pre-commit", "Vite+"],
    [".lefthook.yml", "Lefthook"],
    ["package.json", "package.json hooks"],
    ["tools/pre-push", "own script"],
    [".githooks/pre-commit/10-lint", "own script"],
  ]) {
    const files = [{ pass: 1, matchedPath }] as SignalFile[];
    assert.deepEqual(hookFrameworkCounts(files), [{ framework, count: 1 }], matchedPath);
  }
});
