type ChangelogEntry = {
  date: string;
  label: string;
  title: string;
  /** User-facing capabilities shipped in this release, newest-first. */
  highlights: string[];
  /** Set when the release changed a number in lib/scoring/weights.ts; /methodology dates the weights from it. */
  weightChange?: string;
};

export const CHANGELOG: ChangelogEntry[] = [
  {
    label: "0.10.2",
    date: "2026-12-29",
    title: "Score your repo from any ranking",
    highlights: [
      "Score your repo straight from any agent's ranking or AGENTS.md examples page: paste the link there.",
      "See the best repo in each language on every agent's ranking.",
      "What to put in an AGENTS.md for Electron and PyTorch, with real files from each.",
      "Live Score reads every folder it can of very large repos such as Kotlin, and asks you to retry when a host fails to send a file instead of scoring it as empty.",
    ],
  },
  {
    label: "0.10.1",
    date: "2026-12-25",
    title: "More files recognised",
    highlights: [
      "Git hooks committed as a script (`.githooks/pre-commit`, `tools/pre-push`, `ui/.husky/pre-commit`) and Vite+ hooks now count.",
      "Tests, linter, type config and manifests are found in a monorepo's packages; more license, contributing, mise and Poetry files are recognised.",
      "Skills grouped in subfolders count for Grok Build and Pi, flat `.md` skills for Kimi Code CLI and OpenHands, and `AGENTS.override.md` for Pi.",
      "`npx agent-friendly-code` scores the repo you are in with one command, and `--min-score` fails a CI job below a score you choose.",
      "After a sponsor or promotion checkout, the page opens at the result; a slot someone else took no longer uses up one of your tries, and an unusable logo is refused as you pick it.",
      "Live Score and Promote accept the SSH link GitHub's Code button copies (`git@github.com:owner/name.git`).",
      'Repo pages say "What we didn\'t find" instead of "What it\'s missing": a check that finds no file isn\'t proof there is none.',
      "Devin's AGENTS.md limit is corrected to 64 KiB across the guides and the size report.",
      "The skill page suggests current model families, and the benchmarks guide has the December Terminal-Bench 4.1 standings and OpenAI's SWE-Bench Pro retraction.",
    ],
  },
  {
    label: "0.10.0",
    date: "2026-12-23",
    title: "Promoted repos and a dark mode switch",
    weightChange: "Claude Code now counts agent skills",
    highlights: [
      "Promote a repo at `/promote`: $10 pins a public repo to the top of the leaderboards for 30 days, tagged Promoted, with its real rank and score. Rankings and scores never change. A repo off the board must be on GitHub.",
      "Each agent's score counts only the instruction files and skill folders its docs say it reads: no CLAUDE.md credit for Codex, Kimi Code CLI or Gemini CLI; Claude Code is graded on CLAUDE.md, its imports and `.claude/skills/`, and now weighs skills (0.4).",
      "A light/dark switch on every page; the site follows your system setting until you use it.",
      "66 more repos on the leaderboard, from the most-starred projects of the past 18 months.",
      "`/llms-full.txt` has the full text of every guide and check in one file, and Claude, ChatGPT and Perplexity can open Live Score links.",
      '"Add to your repo" (badge and Action) sits right after the agent scores on repo and Live Score pages.',
      "Package pages: scoped npm names such as `@types/node` work, a GitHub repo not on the board links to its Live Score, and a registry that doesn't answer is reported as such (`/api/package/<registry>/<name>` returns 503).",
      "An `.aider.conf.yml` that lists `lint-cmd` or `test-cmd` as a YAML block list gets full credit, and `/api/repo/<id>` accepts plain digits only.",
      "Sponsor checkout no longer keeps the buyer's email.",
      'Live Score reads the latest commit, so a pushed fix shows within seconds. It shows the change since your earlier check, your last repo waits on the home page, and "Copy fixes" turns an agent\'s fix list into a prompt for it.',
      "Three guides: AGENTS.md in Antigravity, AGENTS.md in OpenCode, and Claude Code rules vs CLAUDE.md vs skills vs hooks. The CLAUDE.md guide covers length limits and how to shorten one.",
      "Topic pages show which agent their repos are best set up for and link real AGENTS.md files from that topic.",
      "The Stars and Score headers sort the boards. Repo pages name the agents an instructions file doesn't reach and keep the last real score change.",
      "The GitHub Action needs no secret, can stay quiet when no check changed, and reports to the job summary on pull requests from forks.",
    ],
  },
  {
    label: "0.9.7",
    date: "2026-12-15",
    title: "Sponsor slots and Grok Build",
    highlights: [
      "Sponsor slots at `/advertise`: $20 shows a logo, name and link on every page for 30 days, live once the payment clears. Sponsorship never affects scores, rankings or which repos are listed.",
      "Cursor is listed as Grok Build, its new name (`/model/cursor` and the check URLs are unchanged); its setup panel, check pages and guides follow the new docs, including what its terminal UI reads. The OpenHands setup script and legacy `.cursorrules` fix text now match their docs.",
      "AGENTS.md guides for C++, C#, Dart, JavaScript, Kotlin, PHP, Ruby and Swift on their examples pages.",
      'On repo pages, each fix in "What to fix first" and each row in "All checks" opens its check page; the whole "Score your repo" card is one link.',
    ],
  },
  {
    label: "0.9.6",
    date: "2026-11-27",
    title: "What your AGENTS.md covers",
    weightChange: "Cursor and Devin AGENTS.md and Kimi Code CLI size reweighted",
    highlights: [
      "Reweights after a fresh audit of each agent's docs: Cursor and Devin count AGENTS.md for more (0.8 → 1.0 and 0.6 → 0.9), and Kimi Code CLI repo size a little more (0.4 → 0.5).",
      "The agent comparison pages are folded into `/agents` as one table of pair averages; `/compare` links redirect there.",
      "Repo pages with an AGENTS.md or CLAUDE.md say what it covers against every file on the board: its sections and the common ones it lacks, its test command, what it links to, and its never / do not / avoid lines.",
      'Repo pages have an "On record" section: when the board first found each agent file, agent files below the root, which agents read them, and the project\'s AI contribution policy. Each summary tile opens the page it describes.',
      "Two new reports, each with a CSV: which popular repos ship agent skills, with a trend, and what the board's AGENTS.md and CLAUDE.md files contain, section by section.",
      'A guide to why a coding agent ignores AGENTS.md, with each agent\'s load rules, limits and how to confirm the file loaded; agent boards end with a "Set up a repo for <agent>" panel from the same docs.',
      "`/agents` has a matrix of which agent reads which instructions file, each cell linked to its docs, with how many repos have each file.",
      "AGENTS.md examples lead with languages and offer every file as a CSV; each language page opens with a real file and a one-line `curl` to copy it. Language hubs with enough repos say which agent their repos suit best.",
      "Agent boards open with the ranking after a one-line summary naming the best repo with 100+ stars; later pages hold 50 rows. Topic pages open with the top repo and the checks their repos most often miss.",
      "The AGENTS.md generator is linked across the site, and repo pages and Live Score results without an AGENTS.md open their starter draft in place.",
      "Check pages: copyable pre-commit, Husky and Lefthook configs with a Claude Code hook that blocks `--no-verify`; every SKILL.md frontmatter field with an example skill; and AGENTS.md vs CLAUDE.md covers the `@AGENTS.md` import and the symlink.",
      "Guides, check pages and reports show who wrote them and when they last changed, link each claim to the agent's docs, and have share images. A page's \"Updated\" date moves only when its own text or repos change.",
      "Scoring fixes: a hostile `.gitignore`, folder links or thousands of folders can no longer stall Live Score, the Action or the skill; a folder named like an agent file, `LICENSE` or `CONTRIBUTING.md` no longer counts as that file; the dev-environment check counts each tool once.",
      "`/changelog.xml`, an Atom feed of releases, and `/about`, which lists the work behind the site and where AI is used.",
    ],
  },
  {
    label: "0.9.5",
    date: "2026-11-20",
    title: "Every language's own files count",
    highlights: [
      "The checks recognise each language's standard files, so a well set-up repo passes whatever it is written in: every ESLint, Prettier and Biome config name, Checkstyle, Spotless, detekt and ktlint in Java and Kotlin builds, .NET, F# and Kotlin rules in `.editorconfig`, `.slnx` solutions, PHPStan and Psalm, Dart, C and C++ as typed languages, and more (issues #20 and #21).",
      "The manifest, linter and type checks also look one folder down (`src/`, `dotnet/`). Tests kept beside the code earn full credit, and a language toolchain such as `Cargo.toml` or `go.mod` counts as one-command setup.",
      'Live Score switches agents in "What to fix first" instantly. Its "Couldn\'t score this repo" page points private repos to the agent skill, and a GitLab or Bitbucket repo already on the board opens its page.',
      "Eight guides at `/guide/<slug>`: CLAUDE.md, copilot-instructions.md, one instructions file for every agent, AGENTS.md vs skills, AGENTS.md in a monorepo, Windsurf rules, llms.txt vs AGENTS.md, and coding agent benchmarks.",
      "`/compare/<a>-vs-<b>` for ten agent pairs, and `/language/<slug>/agents` for the seven largest languages.",
      "`/report/agents-md-size` (how long real AGENTS.md and CLAUDE.md files are) and `/report/ai-contribution-policy` (what 120 projects say about AI-assisted contributions).",
      "`/contribute`: open source projects with a CONTRIBUTING guide, tests and CI, by language, leaving out those that refuse AI contributions.",
      "`/agents-md-generator`, and Live Score results offer the same starter AGENTS.md, plus CLAUDE.md and Gemini CLI stubs.",
      '`/agents` answers "does <agent> read AGENTS.md?" for every agent, now including Copilot, Antigravity, OpenCode, Devin Desktop and Kiro.',
      "AGENTS.md examples for React, Vue, Laravel, Android, Flutter, Angular, Spring Boot, .NET, React Native and iOS, and Swift, C# and Dart language pages.",
      "The leaderboards have a Badge filter (`?badge=1`) showing only repos that display the Agent Friendly Code badge.",
      'Repo pages are lighter: "Similar repos" also matches GitHub topics, the badge and the GitHub Action share one "Add to your repo" card, and the footer links the language and topic hubs.',
      'A package its registry doesn\'t list gets a "Package not found" page, and `/api/package/<registry>/<name>` answers it with HTTP 404.',
      "Check pages say how agents use tests, linters, hooks, dev setup and CI; /check/agents-md and /check/cursor-rules explain the format and best practices.",
    ],
  },
  {
    label: "0.9.4",
    date: "2026-11-04",
    title: "Guides for agent-ready repos",
    highlights: [
      "`/guide` — how to make a codebase agent-friendly: every check grouped into what to do, with how many leaderboard repos pass it.",
      "What to put in an AGENTS.md for Go, Python, TypeScript, Rust and Java repos and for Next.js, FastAPI, Django and Rails projects, from each tool's docs, beside real examples. AGENTS.md examples also have a page per language.",
      "Cursor rules and GEMINI.md each get a page comparing them with AGENTS.md: which agents read each, and when you need both.",
      "`/report/agents-md` — how many popular repos have an AGENTS.md or CLAUDE.md, tracked since April 2026, by language, with a CSV to cite.",
      "Repo pages without a usable AGENTS.md offer a starter one to copy, built from the files the checks found.",
      "The leaderboards load faster and show 12 rows a page. Search, the platform filter and sorting update instantly, and later pages have their own address (`/page/2`); old `?page=` and `?model=` links redirect.",
      "A Live Score of a very large GitHub repo offers a retry when part of its file list fails to load, instead of scoring without those files.",
      "Microsoft Clarity records heatmaps with typed text masked; visitors from the EEA, UK and Switzerland are asked first and can change their answer on /privacy, which also lists what Google Analytics counts.",
    ],
  },
  {
    label: "0.9.3",
    date: "2026-10-24",
    title: "Every agent checked against its docs",
    weightChange: "agent skills check added; Devin weighs Cursor rules",
    highlights: [
      "A new check, agent skills: `.agents/skills/<name>/SKILL.md`, which Codex, Cursor, Devin, Gemini CLI, Kimi Code CLI, OpenHands and Pi load when a task matches.",
      "Each agent's weights, rationale and read list re-checked against its current docs. GPT-5 Codex is now Codex and Kimi CLI is Kimi Code CLI; `/agents` shows that Cursor, Devin, OpenHands and Pi also read CLAUDE.md.",
      "Cursor rules in subfolders, or in a subdirectory's own `.cursor/rules/`, now count, as do `.claude/CLAUDE.md`, `.devin/blueprint.yaml` and `.cursor/environment.json`. A GEMINI.md that imports AGENTS.md is measured with it.",
      "The Aider check no longer passes on `.aider.conf.yaml`, which Aider never loads, and gives full credit only to a config that sets a test, lint or read option.",
    ],
  },
  {
    label: "0.9.2",
    date: "2026-10-22",
    title: "Share your score",
    highlights: [
      "Share a Live Score — a share button sends the result to X, LinkedIn or Bluesky, or copies the link, and the post previews with the repo's own score card.",
      "Live Score results offer the README badge, and the badge now works for any public GitHub repo, not only leaderboard repos.",
      "Repo pages point to Live Score for scoring your own repo, and the agent skill shows it is listed on skills.sh.",
      "A GitHub rate limit during a Live Score offers a retry instead of a score built from missing files.",
      "The Aider config check's fix adds `auto-test`, which Aider needs before it runs tests after edits.",
      "Pages fit phones down to 320px: leaderboard scores stay on screen and suggested fixes keep their full width.",
    ],
  },
  {
    label: "0.9.1",
    date: "2026-10-21",
    title: "Which file each agent reads",
    highlights: [
      "`/agents` — which repo files each AI coding agent reads, per its own docs, and how many leaderboard repos have each.",
      "AGENTS.md vs CLAUDE.md — `/check/agents-md/vs-claude-md` says which to use, which agents read each, and what Claude Code does when a repo has both. The AGENTS.md check page lists what to put in the file and what to leave out.",
      "The AGENTS.md check uses the first of AGENTS.md, CLAUDE.md and AGENT.md with content, so an empty AGENTS.md no longer hides a full CLAUDE.md. `docker-compose.yaml` and `.github/CONTRIBUTING.adoc` now count; a directory named like a checked file no longer does.",
      "Live Score pages get the repo page's section menu, agent files panel, file links under All checks, and the pull-request Action snippet.",
      'Repo page titles name the host, descriptions lead with the repo\'s own, and "Same topics, any language" links up to six repos that share its topics.',
      "Every page's footer lists every agent board, language, check and topic.",
      "Visitors from the EEA, UK and Switzerland are asked before Google Analytics sets cookies.",
    ],
  },
  {
    label: "0.9.0",
    date: "2026-10-16",
    title: "Repo pages that answer for every agent",
    highlights: [
      "Agent boards — `/model/<id>` ranks every repo for one agent and opens with what that agent reads: its four weightiest checks, their pass rates, and how many repos have its own file.",
      "Repo pages show the repo's description and topics, which agent files it has (linked to the file), each agent's score with the repo's rank on that agent's board, and how it compares with the leaderboard and its language.",
      "AGENTS.md examples — `/check/agents-md/examples` lists every AGENTS.md and CLAUDE.md on the leaderboard, linked to the file, with its length, stars and score.",
      "Topic pages — `/topic/<slug>` ranks repos sharing a topic once enough of them do; `/topics` lists them. Every repo is on a language page too, with small languages under `/language/other`.",
      "Score your repo from the home page — the Live Score form sits in the home hero, and a result names the agent the repo is best set up for.",
      'Check details read the same everywhere: "14,688 characters", "2 GitHub Actions workflows", and check descriptions in plain language. Scores are unchanged.',
      'Pages fit a phone screen without sideways scrolling, and an unexpected error offers "Try again" instead of a bare error page.',
    ],
  },
  {
    label: "0.8.0",
    date: "2026-10-10",
    title: "Browse repos by language",
    highlights: [
      "Language hubs — `/language` lists every language, and `/language/<slug>` ranks that language's repos and shows the checks they most often miss. Similar repos on a repo page are now the ones scoring closest to it, not the language's top three.",
      "Readable repo URLs — a repo page now lives at `/repo/<host>/<owner>/<name>` instead of `/repo/:id`. Old numeric links redirect, and the address works in any letter case.",
      "Renamed repos keep their page — when a tracked repo is renamed or moves to another owner, its old page address redirects to the new one, and old badge and `/api/score` URLs keep answering.",
      "The AGENTS.md / CLAUDE.md check no longer passes on Cursor rule files. `.cursor/rules` and `.cursorrules` count only under the Cursor rules check, as `/methodology` describes.",
      "Repos dropped from the tracked list leave the leaderboard at the next rescore, and a weekly check flags tracked repos that were renamed, archived, deleted or made private.",
      "The pull-request workflow shown on a repo page targets that repo's default branch, and only appears for GitHub repos.",
    ],
  },
  {
    label: "0.7.0",
    date: "2026-08-25",
    title: "Score any repo on the fly",
    weightChange: "Kimi CLI weight profile added",
    highlights: [
      "On-demand scoring at `/score` — paste any public GitHub repository URL and get its full score in about a second, even if the leaderboard has never indexed it. Same signals, same per-model breakdown, same suggestions as an indexed repo page. Already-indexed repos redirect to their canonical repo page.",
      "Scored without cloning — the repo is reconstructed from GitHub's tree API rather than `git clone`, so a score costs one API call and a handful of small file fetches. Results are cached for an hour, and nothing about a scored repo is stored.",
      "Recent scores on `/score` — the repos you have scored are kept in your own browser and listed for one-click return. They are never sent anywhere.",
      "Every live score carries the commit it was computed from, so a cached result says exactly what it reflects.",
      "The home page now tells you once, on your first visit after a release, what that release shipped — then stays quiet until the next one.",
      "Kimi CLI is the ninth scored agent — its own weight profile on `/methodology`, leaderboard view, and `?model=kimi-cli` badge.",
    ],
  },
  {
    label: "0.6.0",
    date: "2026-05-20",
    title: "Auto-refresh — scores stay fresh on their own",
    highlights: [
      "Scheduled rescoring — a 6-hourly GitHub Actions cron re-runs `bun run seed` over every tracked repo, commits the refreshed `data/rank.db` to `main`, and Vercel redeploys. Scores stay current without anyone re-running the seed by hand. The job skips the commit when no `overall_score` actually changed.",
      "Score-delta on the repo page — `/repo/:id` shows a `+N.N` / `-N.N` diff (green/red) under the overall score so a regression since the last rescore is visible at a glance. Hover or focus reveals a score-history popover with the previous value, the change, and the absolute scored-at date. Hidden on a repo's first scoring.",
      "16 new seed repos in the curated set so the cron has more material to refresh on each cycle.",
    ],
  },
  {
    label: "0.5.0",
    date: "2026-05-02",
    title: "Scorer ships outside the dashboard",
    highlights: [
      'PR score-diff GitHub Action — `hsnice16/agent-friendly-action` on the GitHub Marketplace. Scores base + head locally inside CI and posts a single PR comment with the overall delta + per-signal breakdown. Vendored scorer (works even if the dashboard is down); opt-in via `AGENTS_BADGE_TOKEN`. Repo detail pages now show a copy-paste workflow snippet under "Catch score regressions on every PR".',
      "Portable agent skill — `npx skills add hsnice16/agent-friendly-skill#v0` installs into any vercel-labs/skills-compatible host (Claude Code, Codex, Cursor, Cline, Copilot, Continue, Roo Code, …). Scores the user's current repo locally with a vendored scorer and recommends a model — produces identical output regardless of which host invokes it.",
      "Dedicated integration pages on the dashboard — `/action` (workflow snippet + Marketplace link + FAQ) and `/skill` (install command, score → model mapping, optional `SessionStart` hook snippets for Claude Code and Codex).",
      'Public `GET /api/score?host=<host>&repo=<owner>/<name>` — natural lookup endpoint for any tool that has a repo URL but not the dashboard\'s internal id. Returns `{ repo, signals, modelScores }` on 200, `{ error: "not_indexed" }` on 404. Built for external integrators; the action and the skill score locally.',
    ],
  },
  {
    label: "0.4.0",
    date: "2026-04-27",
    title: "Credible scores + better discoverability",
    weightChange: "Devin, GPT-5 Codex and Cursor reweighted; four agent-specific checks added",
    highlights: [
      "Per-model rationales now cite each agent's official documentation — `/methodology` renders a Sources panel under every model, and the 'illustrative weights' framing is gone. Reweights: Devin CI 1.0 → 0.7, Codex AGENTS.md 0.7 → 0.9, Cursor AGENTS.md 0.6 → 0.8.",
      "Four new agent-specific instruction-file signals — `.cursor/rules/*.mdc` (Cursor), `GEMINI.md` (Gemini CLI), `.openhands/setup.sh` (OpenHands), `.aider.conf.yml` (Aider). Each is a per-agent boost on the model that reads it.",
      "`/about` page — independent project, no vendor affiliation, links from the footer; gives the methodology a human face for both readers and LLM crawlers.",
      "`/llms.txt` markdown manifest — Perplexity / Claude / ChatGPT-search can ingest the site's pages and public API endpoints cleanly.",
      "Per-repo Open Graph images — sharing a `/repo/:id` URL renders a 1200×630 preview with the repo + score instead of the default site card.",
    ],
  },
  {
    label: "0.3.0",
    date: "2026-04-25",
    title: "Embeddable scores + broader coverage",
    weightChange: "Gemini CLI, Aider, OpenHands and Pi weight profiles added",
    highlights: [
      "Embeddable score badges — `/api/badge/<host>/<owner>/<name>.svg` returns an SVG you can drop into a README; per-model variants via `?model=<id>`. Repo detail pages show a copy-paste markdown snippet.",
      "Package lookup — `/package` page (registry dropdown + name input) and `/api/package/<registry>/<name>` JSON resolve npm / PyPI / Cargo packages to their source repo's score; unscored ones get a pre-filled GitHub-issue link to request scoring.",
      "Same-language alternatives — repo detail pages show up to 3 alternative repos (same host + same language) ranked for the selected model.",
      "Broader agent coverage — Gemini CLI, Aider, OpenHands, and Pi added to the per-model leaderboard with illustrative weights, flagged as such on `/methodology`.",
      "Smoother leaderboard navigation — `ScoreBar` fills animate between pages instead of popping in.",
    ],
  },
  {
    label: "0.2.0",
    date: "2026-04-24",
    title: "Complete the dogfood",
    highlights: [
      "This project scores ≥90 on its own rubric — overall 90.6, with each per-model score within 3 pts of the overall.",
      "Leaderboard rows are fully clickable — click anywhere in a row to open the repo detail page (the external open link still goes to the host).",
      "Curated set expanded ~5× — ~125 repos now ranked across JS/TS, Python, Rust, Go, JVM, C/C++, Swift, Ruby, Dart, language runtimes, AI-native models, and coding agents (up from ~25 at 0.1.0).",
      "Desktop leaderboard shows 32 rows per page (mobile keeps 16), with pagination moved below the list so the toolbar stays clean.",
      "Floating back-to-top button appears in the bottom-right when you're near the end of a long page.",
      "Leaderboard footer shows the total number of tracked repos and when they were last scored.",
    ],
  },
  {
    label: "0.1.0",
    date: "2026-04-22",
    title: "First public release",
    highlights: [
      "Public leaderboard ranking open-source repos by agent-friendliness across GitHub, GitLab, and Bitbucket.",
      "Per-model scoring — separate ranking for Claude Code, Cursor, Devin, and GPT-5 Codex, each with its own signal weights.",
      "Repo detail page — score breakdown per signal and the top improvements ranked by score-gain for the selected model.",
      "Methodology page explaining what's measured today and what isn't.",
      "Leaderboard controls — live search, host filter (GitHub / GitLab / Bitbucket), rank + stars sort, paginated results.",
      "Light + dark theme that follows the OS preference; mobile-friendly layout down to 320-px viewports.",
      "JSON API — `GET /api/repos` and `GET /api/repo/:id` for programmatic access.",
      "MIT licensed — free to reuse, adapt, and self-host.",
    ],
  },
];

export const LATEST_RELEASE_DATE = CHANGELOG[0].date;

export function weightsChangedText(): string {
  const last = CHANGELOG.find((e) => e.weightChange);
  return last
    ? `Weights last changed: ${last.date} (v${last.label}, ${last.weightChange}).`
    : `No weight changes recorded since the first release; latest release ${CHANGELOG[0].date} (v${CHANGELOG[0].label}).`;
}
