# 0.10.0 — maintainer ownership + at-scale discovery

**Status**: planned

01 and 02 both add an external touchpoint — OAuth sessions with per-user DB writes, and a userscript probing registry pages — so they ship in one cut.

## Tasks

- [01-opt-out-claim-flow.md](./01-opt-out-claim-flow.md) — OAuth so maintainers can claim or opt out of their listing. First touchpoint that writes to the DB on behalf of a user.
- [02-package-registry-overlay.md](./02-package-registry-overlay.md) — per-registry leaderboards on the dashboard + a browser userscript that renders the badge inline on npmjs.com / PyPI / crates.io. Builds on the v0.3.0 lookup endpoint.

## Shipped since 0.9.7, owed a changelog line

- Live Score results for a repo scoring mid or good that doesn't show the badge offer it beside the score, not only at the foot of the page.
- A package whose source repo is on GitHub but not on the leaderboard links straight to its Live Score.
- An `.aider.conf.yml` that lists `lint-cmd` or `test-cmd` as a YAML block list now gets full credit, as `read:` already did.
- `/llms-full.txt`: the full text of every guide and check in one file, for agents that read a site through one fetch.
- Each agent's score counts only the instruction files and skill folders its docs say it reads: no CLAUDE.md credit for Codex, Kimi Code CLI or Gemini CLI, Claude Code graded on CLAUDE.md and its imports and on `.claude/skills/`, and each agent's own skill folders counted for it. Weight change: Claude Code now weighs skills (0.4); record it as the release's `weightChange`.
