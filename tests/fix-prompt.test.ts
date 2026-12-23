import assert from "node:assert/strict";
import { test } from "node:test";

import { fixPrompt } from "../lib/utils/fix-prompt";

const agent = { id: "claude-code", fixes: [["agents_md", 12.34]] as [string, number][] };
const base = { slug: "o/n", agent, appUrl: "https://example.com" };

test("the prompt names the repo, the agent, each fix and its guide", () => {
  const text = fixPrompt({ ...base, recheckPath: "/score/github/o/n" });
  assert.match(text, /Make o\/n easier for Claude Code/);
  assert.match(text, /1\. .+ \(\+12\.3 points\): .*CLAUDE\.md/);
  assert.match(text, /https:\/\/example\.com\/check\//);
  assert.ok(text.endsWith("https://example.com/score/github/o/n"));
});

test("a board repo's prompt doesn't promise a re-check", () => {
  assert.doesNotMatch(fixPrompt(base), /re-check/);
});
