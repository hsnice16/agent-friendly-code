# 0.10.0 — promoted repos and per-agent files

**Status**: released

The maintainer opt-out and registry work planned here moved to [0.11.0](../0.11.0/README.md). The action and skill 0.1.15 carry the scorer and Claude Code weight changes; the action 0.1.16 drops the required secret.

## Shipped

- Sponsor checkout no longer keeps the buyer's email.
- The release notice shows only to visitors from an earlier release.
- "Add to your repo" (badge and Action) now sits right after the agent scores on repo and Live Score pages.
- A floating light/dark switch; the site follows the system setting until it is used.
- 66 more repos on the leaderboard, picked from the most-starred projects of the past 18 months.
- Promote a repo: $10 pins a public repo (off the board: GitHub only) to the top of the leaderboards for 30 days, tagged Promoted, showing its real rank and score; the ranking itself is unchanged. Every repo and Live Score page offers it.
- Live Score results for a repo scoring mid or good that doesn't show the badge offer it beside the score, not only at the foot of the page.
- Scoped npm packages (like `@types/node`) open their package page instead of "not found".
- While no repo is promoted, the site's own repo fills the spot as a labelled example.
- `/api/repo/<id>` accepts plain digits only; `0x10`, `1e0` or a padded id returns 400.
- A package whose source repo is on GitHub but not on the leaderboard links straight to its Live Score.
- An `.aider.conf.yml` that lists `lint-cmd` or `test-cmd` as a YAML block list now gets full credit, as `read:` already did.
- `/llms-full.txt`: the full text of every guide and check in one file, for agents that read a site through one fetch.
- A Live Score link pasted into Claude, ChatGPT or Perplexity opens for them; robots.txt kept their fetchers out of `/score/`.
- Each agent's score counts only the instruction files and skill folders its docs say it reads: no CLAUDE.md credit for Codex, Kimi Code CLI or Gemini CLI, Claude Code graded on CLAUDE.md and its imports and on `.claude/skills/`, and each agent's own skill folders counted for it. Weight change: Claude Code now weighs skills (0.4).
- When npm, PyPI or crates.io does not answer, a package page says so and `/api/package/…` returns 503 with status `unavailable`, instead of claiming the package lists no source repo.
- Live Score reads the latest commit instead of an hour-old one, so a pushed fix shows within seconds.
- "Since your earlier check" on a repo you scored before, and your last repo on the home page. Board repos you submit now count too.
- "Copy fixes" turns an agent's fix list into a prompt for that agent.
- The AGENTS.md generator opens on the draft.
- Repo pages keep the last real score change instead of losing it at the next daily rescore.
- The Stars and Score headers sort the boards.
- Repo pages name the agents an instructions file doesn't reach.
- Guides: AGENTS.md in Antigravity, AGENTS.md in OpenCode, and Claude Code rules vs CLAUDE.md vs skills vs hooks. The CLAUDE.md guide now covers length limits and how to shorten one.
- Topic pages show which agent their repos are best set up for, and link real AGENTS.md files from that topic. Language pages without an examples page link theirs too.
- The GitHub Action (0.1.16) needs no secret, has `comment: on-change`, and no longer fails on pull requests from forks.
