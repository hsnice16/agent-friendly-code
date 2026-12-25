import { strict as assert } from "node:assert";
import { afterEach, describe, test } from "node:test";

import { agentSkills } from "../../lib/scoring/signals/agent-skills";
import { cpuMs, makeFixture, removeFixture } from "../_helpers";

describe("agentSkills signal", () => {
  let fixture = "";

  afterEach(() => {
    if (fixture) {
      removeFixture(fixture);
      fixture = "";
    }
  });

  test("pass=0 without .agents/skills", () => {
    fixture = makeFixture({ "README.md": "irrelevant" });
    const r = agentSkills.check(fixture);

    assert.equal(r.pass, 0);
    assert.equal(r.matchedPath, undefined);
  });

  test("pass=1 and a count for each folder with a SKILL.md", () => {
    fixture = makeFixture({
      ".agents/skills/release/SKILL.md": "---\nname: release\n---\n",
      ".agents/skills/test/SKILL.md": "---\nname: test\n---\n",
      ".agents/skills/draft/notes.md": "no SKILL.md here",
    });
    const r = agentSkills.check(fixture);

    assert.equal(r.pass, 1);
    assert.equal(r.matchedPath, ".agents/skills/release/SKILL.md");
    assert.equal(r.detail, "2 skills in .agents/skills/");
  });

  test("a SKILL.md directly in .agents/skills/ or a folder named SKILL.md is not a skill", () => {
    fixture = makeFixture({ ".agents/skills/SKILL.md": "x", ".agents/skills/a/SKILL.md/x": "" });
    assert.equal(agentSkills.check(fixture).pass, 0);
  });

  test("Claude Code's .claude/skills is not .agents/skills, but counts for the agents that read it", () => {
    fixture = makeFixture({ ".claude/skills/release/SKILL.md": "x" });
    const r = agentSkills.check(fixture);
    assert.equal(r.pass, 0);
    assert.deepEqual(r.byModel, { "claude-code": 1, cursor: 1, devin: 1 });
  });

  test(".agents/skills counts for every agent that reads it, not for Claude Code", () => {
    fixture = makeFixture({ ".agents/skills/release/SKILL.md": "x" });
    const r = agentSkills.check(fixture);
    assert.equal(r.pass, 1);
    assert.deepEqual(r.byModel, { "claude-code": 0 });
  });

  test("an agent's own folder counts only for it", () => {
    fixture = makeFixture({ ".pi/skills/release/SKILL.md": "x", ".kimi-code/skills/deploy.md": "x" });
    const r = agentSkills.check(fixture);
    assert.equal(r.pass, 0);
    assert.deepEqual(r.byModel, { "kimi-cli": 1, pi: 1 });
  });

  test("a bare .md counts only in a folder that takes one", () => {
    fixture = makeFixture({ ".pi/skills/release.md": "x", ".openhands/microagents/repo.md": "x" });
    assert.deepEqual(agentSkills.check(fixture).byModel, { openhands: 1 });
  });

  test("no skills anywhere: no per-agent results", () => {
    fixture = makeFixture({ "README.md": "x" });
    assert.equal(agentSkills.check(fixture).byModel, undefined);
  });

  test("skills grouped in subfolders count for the agents that search recursively", () => {
    fixture = makeFixture({ ".agents/skills/team/deploy/SKILL.md": "x" });
    assert.deepEqual(agentSkills.check(fixture).byModel, { cursor: 1, pi: 1 });
  });

  test("a flat .md in .agents/skills counts for Kimi Code CLI and OpenHands", () => {
    fixture = makeFixture({ ".agents/skills/commit.md": "x" });
    assert.deepEqual(agentSkills.check(fixture).byModel, { "kimi-cli": 1, openhands: 1 });
  });

  test("thousands of subprojects without a skill stay cheap", () => {
    fixture = makeFixture(Object.fromEntries(Array.from({ length: 3000 }, (_, i) => [`d${i}/.agents/skills/x`, ""])));
    const ms = cpuMs(() => agentSkills.check(fixture));
    assert.ok(ms < 3000, `${ms.toFixed(0)}ms`);
  });

  test("a README in a skills folder is not a skill", () => {
    fixture = makeFixture({ ".agents/skills/README.md": "x" });
    assert.equal(agentSkills.check(fixture).byModel, undefined);
  });

  test("a subproject's skills folder counts for Grok Build only", () => {
    fixture = makeFixture({ "packages/web/.agents/skills/deploy/SKILL.md": "x" });
    assert.deepEqual(agentSkills.check(fixture).byModel, { cursor: 1 });
  });
});
