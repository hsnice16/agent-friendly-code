import { strict as assert } from "node:assert";
import { afterEach, describe, test } from "node:test";

import { agentsMd } from "../../lib/scoring/signals/agents-md";
import { makeFixture, removeFixture } from "../_helpers";

describe("agentsMd signal", () => {
  let fixture = "";

  afterEach(() => {
    if (fixture) {
      removeFixture(fixture);
      fixture = "";
    }
  });

  test("pass=0 when no candidate file exists", () => {
    fixture = makeFixture({ "README.md": "irrelevant" });
    const r = agentsMd.check(fixture);

    assert.equal(r.pass, 0);
    assert.equal(r.matchedPath, undefined);
  });

  test("pass=0.2 for empty AGENTS.md", () => {
    fixture = makeFixture({ "AGENTS.md": "" });
    const r = agentsMd.check(fixture);

    assert.equal(r.pass, 0.2);
  });

  test("pass=0.5 for a very thin file (<200 chars)", () => {
    fixture = makeFixture({ "AGENTS.md": "Short notes." });
    assert.equal(agentsMd.check(fixture).pass, 0.5);
  });

  test("pass=0.8 for a moderate file (200 ≤ len < 800)", () => {
    fixture = makeFixture({ "AGENTS.md": "x".repeat(500) });
    assert.equal(agentsMd.check(fixture).pass, 0.8);
  });

  test("pass=1 for a substantive file (≥800 chars)", () => {
    fixture = makeFixture({ "AGENTS.md": "x".repeat(1200) });
    const r = agentsMd.check(fixture);

    assert.equal(r.pass, 1);
    assert.match(r.matchedPath ?? "", /AGENTS\.md$/);
  });

  test("falls back to CLAUDE.md when AGENTS.md is missing", () => {
    fixture = makeFixture({ "CLAUDE.md": "x".repeat(1000) });
    const r = agentsMd.check(fixture);

    assert.equal(r.pass, 1);
    assert.match(r.matchedPath ?? "", /CLAUDE\.md$/);
  });

  test("Cursor rule files are the cursor_rules check's, not this one's", () => {
    fixture = makeFixture({ ".cursor/rules/style.mdc": "Use Tailwind.", ".cursorrules": "x".repeat(1000) });
    const r = agentsMd.check(fixture);

    assert.equal(r.pass, 0);
    assert.equal(r.matchedPath, undefined);
  });

  test("an empty AGENTS.md does not hide a CLAUDE.md with content", () => {
    fixture = makeFixture({ "AGENTS.md": "  \n", "CLAUDE.md": "x".repeat(900) });
    const r = agentsMd.check(fixture);

    assert.equal(r.pass, 1);
    assert.match(r.matchedPath ?? "", /CLAUDE\.md$/);
  });

  test("a non-empty AGENTS.md still wins over a longer CLAUDE.md", () => {
    fixture = makeFixture({ "AGENTS.md": "Short notes.", "CLAUDE.md": "x".repeat(900) });
    const r = agentsMd.check(fixture);

    assert.equal(r.pass, 0.5);
    assert.match(r.matchedPath ?? "", /AGENTS\.md$/);
  });

  test("finds Claude Code's .claude/CLAUDE.md and .claude/AGENTS.md", () => {
    fixture = makeFixture({ ".claude/CLAUDE.md": "x".repeat(900) });
    assert.match(agentsMd.check(fixture).matchedPath ?? "", /\/\.claude\/CLAUDE\.md$/);
    removeFixture(fixture);

    fixture = makeFixture({ ".claude/AGENTS.md": "x".repeat(300) });
    assert.equal(agentsMd.check(fixture).pass, 0.8);
  });

  test("a root file comes before the .claude/ ones", () => {
    fixture = makeFixture({ "CLAUDE.md": "Short notes.", ".claude/CLAUDE.md": "x".repeat(900) });
    assert.doesNotMatch(agentsMd.check(fixture).matchedPath ?? "", /\.claude/);
  });

  test("pass=0.2 on the first empty file when every candidate is empty", () => {
    fixture = makeFixture({ "CLAUDE.md": "", "AGENT.md": "" });
    const r = agentsMd.check(fixture);

    assert.equal(r.pass, 0.2);
    assert.match(r.matchedPath ?? "", /CLAUDE\.md$/);
  });

  test("a directory named AGENTS.md is not a file, so CLAUDE.md beside it is read", () => {
    fixture = makeFixture({ "AGENTS.md/x": "", "CLAUDE.md": "x".repeat(900) });
    const r = agentsMd.check(fixture);

    assert.equal(r.pass, 1);
    assert.match(r.matchedPath ?? "", /CLAUDE\.md$/);
  });

  test("pass=0 when the only candidates are directories", () => {
    fixture = makeFixture({ "AGENTS.md/x": "", "CLAUDE.md/y": "" });
    assert.equal(agentsMd.check(fixture).pass, 0);
  });
  describe("per agent", () => {
    const full = "x".repeat(900);

    test("CLAUDE.md alone: no credit for the agents that read only AGENTS.md", () => {
      fixture = makeFixture({ "CLAUDE.md": full });
      const r = agentsMd.check(fixture);
      assert.equal(r.pass, 1);
      assert.deepEqual(r.byModel, { "gpt-5-codex": 0, "kimi-cli": 0, "gemini-cli": 0 });
    });

    test("AGENTS.md alone: every agent reads it", () => {
      fixture = makeFixture({ "AGENTS.md": full });
      assert.equal(agentsMd.check(fixture).byModel, undefined);
    });

    test("a thin CLAUDE.md beside a full AGENTS.md is what Claude Code reads", () => {
      fixture = makeFixture({ "AGENTS.md": full, "CLAUDE.md": "See AGENTS.md" });
      assert.deepEqual(agentsMd.check(fixture).byModel, { "claude-code": 0.5 });
    });

    test("CLAUDE.md that imports @AGENTS.md gives Claude Code its content", () => {
      fixture = makeFixture({ "AGENTS.md": full, "CLAUDE.md": "@AGENTS.md\n" });
      assert.equal(agentsMd.check(fixture).byModel, undefined);
    });

    test("Claude Code imports resolve from the importing file, anywhere in a line", () => {
      const cases: [Record<string, string>, number | undefined][] = [
        [{ ".claude/CLAUDE.md": "@../AGENTS.md" }, undefined],
        [{ ".claude/CLAUDE.md": "See @../AGENTS.md for the rules" }, undefined],
        [{ "CLAUDE.md": "Agent rules: read @AGENTS.md" }, undefined],
        [{ "CLAUDE.md": "@.claude/AGENTS.md", ".claude/AGENTS.md": "@../AGENTS.md" }, undefined],
        [{ ".claude/CLAUDE.md": "@AGENTS.md" }, 0.5],
        [{ "CLAUDE.md": "See `@AGENTS.md` and ``@AGENTS.md``" }, 0.5],
        [{ "CLAUDE.md": "```\n@AGENTS.md\n```" }, 0.5],
        [{ "CLAUDE.md": "@../AGENTS.md" }, 0.5],
        [{ "CLAUDE.md": "@/AGENTS.md" }, 0.5],
        [{ "CLAUDE.md": "mail me@AGENTS.md" }, 0.5],
      ];
      for (const [files, want] of cases) {
        fixture = makeFixture({ "AGENTS.md": full, ...files });
        assert.equal(agentsMd.check(fixture).byModel?.["claude-code"], want, JSON.stringify(files));
        removeFixture(fixture);
      }
      fixture = "";
    });

    test("imports that loop end, and a repeated one counts once", () => {
      fixture = makeFixture({ "AGENTS.md": "@CLAUDE.md", "CLAUDE.md": "@AGENTS.md ".repeat(5) });
      assert.equal(agentsMd.check(fixture).byModel, undefined);
    });

    test("a hostile CLAUDE.md is read in linear time", () => {
      fixture = makeFixture({
        "AGENTS.md": full,
        "CLAUDE.md": `${"`".repeat(500_000)}\n${"@AGENTS.md ".repeat(40_000)}`,
      });
      const start = performance.now();
      agentsMd.check(fixture);
      assert.ok(performance.now() - start < 2000);
    });

    test("AGENTS.override.md counts for Codex and Pi; .kimi-code/AGENTS.md for Kimi only", () => {
      fixture = makeFixture({ "AGENTS.override.md": full, ".kimi-code/AGENTS.md": full });
      assert.deepEqual(agentsMd.check(fixture).byModel, { "gpt-5-codex": 1, "kimi-cli": 1, pi: 1 });
    });

    test("an empty AGENTS.md hides CLAUDE.md from Pi", () => {
      fixture = makeFixture({ "AGENTS.md": "", "CLAUDE.md": full });
      assert.equal(agentsMd.check(fixture).byModel?.pi, 0.2);
    });

    test("Claude Code reads .claude/AGENTS.md when there is no CLAUDE.md", () => {
      fixture = makeFixture({ ".claude/AGENTS.md": full });
      assert.equal(agentsMd.check(fixture).byModel?.["claude-code"], undefined);
    });
  });
});
