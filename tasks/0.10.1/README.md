# 0.10.1 — more files recognised

**Status**: released

A patch, so the maintainer opt-out and registry work, now [0.11.0](../0.11.0/README.md), keeps a minor of its own. No weights changed, but scores move at the next rescore because the checks find more files. The action and skill 0.1.17 carry the same scorer.

## Shipped

- `npx agent-friendly-code` scores the repo you are in with one command, and `--min-score` fails a CI job below a score you choose.
- Git hooks committed as a script (`.githooks/pre-commit`, `tools/pre-push`, `ui/.husky/pre-commit`) and Vite+ hooks now count.
- Tests, linter, type config and manifests are found in a monorepo's packages; more license, contributing, mise and Poetry files are recognised.
- Skills grouped in subfolders count for Grok Build and Pi, flat `.md` skills for Kimi Code CLI and OpenHands, and `AGENTS.override.md` for Pi.
- Repo pages say "What we didn't find" instead of "What it's missing": a check that finds no file isn't proof there is none.
- Devin's AGENTS.md limit is corrected to 64 KiB across the guides and the size report.
- The skill page suggests current model families, and the benchmarks guide has the December Terminal-Bench 4.1 standings and OpenAI's SWE-Bench Pro retraction.
- After a sponsor or promotion checkout, the page opens at the result; a slot someone else took no longer uses up one of your tries, and an unusable logo is refused as you pick it.
- Live Score and Promote accept the SSH link GitHub's Code button copies (`git@github.com:owner/name.git`).
