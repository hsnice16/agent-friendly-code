# 0.10.3 — forms that keep what you typed

**Status**: released

A patch, with action and skill 0.1.18: the scorer lists a folder once however many symlinks reach it, and drops a `.gitignore` line it can't compile. No weights or checks changed.

## Shipped

- After a declined payment, the promote form still has your repo filled in, and the sponsor form keeps your text when you open the Terms and come back.
- npm packages that give their repo as `owner/name`, such as `eslint-config-next`, are found on the package page and API.
- The Live Score form works again after you leave a slow scoring for another link, and says so when the leaderboard can't load.
- The starter AGENTS.md no longer calls a `Rakefile` or `Cargo.toml` "a reproducible environment".
- "Checks passed" on a repo page moves keyboard focus to the list it opens.
