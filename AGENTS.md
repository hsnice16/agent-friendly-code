# AGENTS.md

Instructions for AI coding agents working on this repo. `CLAUDE.md` points here. Human contributors: PR workflow in [CONTRIBUTING.md](./CONTRIBUTING.md).

## What this is

Scores how ready a repo is for AI coding agents, one score per agent (`model` in the code), because the right scaffolding differs between agents. This repo is the website and the canonical scorer; [`agent-friendly-skill`](https://github.com/hsnice16/agent-friendly-skill) and [`agent-friendly-action`](https://github.com/hsnice16/agent-friendly-action) vendor it. Product overview: [README.md](./README.md). Scoring formula: `/methodology` on the running app.

## Stack

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4 (`@theme` tokens in `app/globals.css`, no config file), Phosphor Icons (the only icon library), `better-sqlite3` on `data/rank.db`, the `git` CLI for shallow clones. Node ≥ 22 is the runtime (Vercel's serverless runtime, so no Bun-only APIs); Bun is optional as a local package manager. Biome lints and formats; lefthook runs the pre-commit jobs.

## Commands

```bash
bun install
bun run prepare-hooks  # once — pre-commit hooks (CONTRIBUTING.md → Checks)
bun run dev            # http://localhost:3000
bun run test
bun x tsc --noEmit
bun run score <url|path>
bun run seed           # reconcile data/rank.db with scripts/seed-list.ts, then rescore every seed
bun run seed-packages  # only the /package page's popular-package chips (`seed` runs it too)
bun run init-db        # optional: add the newer columns and indexes to an older DB (core tables apply on open)
bun run audit-seeds    # forks / mirrors / archived / renamed / gone / stale seeds (needs GITHUB_TOKEN)
bun run badge-adopters # repos whose README shows their own badge, on or off the board (needs GITHUB_TOKEN)
bun run file-census    # agent-file paths across the board via the GitHub tree API (needs GITHUB_TOKEN)
bun run parity-check   # live-score path must equal `bun run score` (--pr for the PR subset)
bun run check-db-leaks # local paths / tokens in data/rank.db or the files named — run before committing
bun run indexnow       # submit sitemap URLs to IndexNow (--since <ISO time>, --dry-run)
bun run takedown pay_… # take a sponsor slot or promotion down when Dodo refuses the refund (usage in the script)
bun run agents-md-adoption # rebuild data/agents-md-adoption.json and agent-file-history.json from every committed rank.db (not in a shallow clone)
bun run agents-md-contents # sections, commands and links in each board AGENTS.md as of its last scoring (needs GITHUB_TOKEN)
```

Set `RANK_DB_PATH` to work on a copy of the database; `data/rank.db` is rewritten on `main` daily.

## Layout

```text
app/          routes: pages, API (app/api), OG cards (app/og, one route per page path), CSV and Atom routes, robots.ts, sitemap.ts, llms.txt, llms-full.txt (guide and check text, built from their content)
components/   presentational React components
lib/
  scoring/    signals (one file each, plus shared helpers), weights.ts (MODELS), scorer.ts — pure, vendored by the siblings
  live-score/ /score/…: host tree API → materialized directory → scoreRepo
  clients/    git clone, host APIs, package registries, language names
  constants/  hosts, board and sort keys, score thresholds, page sizes and limits, cache headers, legal-page dates
  db.ts       the only import path for queries; re-exports the query modules (schema in db-schema.ts);
              db-snapshot.ts reads old rank.db copies read-only (importing db.ts migrates rank.db)
  types/      DB row shapes (`RepoRow`, `LeaderboardRow`)
  utils/      URL builders, page titles, formatting, repo-page builders
  check-content/  prose for each /check/<slug> page, keyed by signal id
  framework-guides/, language-guides/  per-framework and per-language AGENTS.md guide content
  sponsors/   paid sponsor slots and repo promotions: Upstash store, Dodo Payments checkout and webhook, input checks
  guides/     /guide/<slug> articles as typed data; `{{stat}}` tokens fill from guides/stats.ts
  version.ts  app and sibling constants (APP_URL, SIBLING_VERSION, install snippets, OG defaults)
  changelog*.ts, roadmap.ts  what /changelog and /roadmap render
scripts/      CLI entry points (run with tsx)
public/       README screenshots (demo/) and the IndexNow key file, which must match scripts/indexnow.ts
proxy.ts      /language/<spelling> and the retired /language/<x>/agents → canonical hub
tests/        node --test suites; fixtures/repo-meta/ holds recorded host API responses
tasks/        per-version task files
data/rank.db  committed database, refreshed by .github/workflows/scheduled-rescore.yml
data/agents-md-adoption.json  AGENTS.md adoption series, rebuilt from rank.db's git history by the same workflow
data/agent-file-history.json  per repo, the first snapshot each agent file was found in; rebuilt with the series
data/file-census.json  agent-file paths in the board's GitHub repos as of its last run (`bun run file-census`, by hand)
data/ai-policy.json   each project's stance on AI contributions, classified by hand from the census
data/agents-md-contents.json  what each board AGENTS.md / CLAUDE.md contains, derived counts only (`bun run agents-md-contents`, by hand)
```

## I/O boundary

- `lib/scoring/` is pure: it reads the tree it is given, nothing else.
- External I/O lives in `lib/clients/`, `lib/live-score/`, `lib/sponsors/` and `lib/db*.ts`. All SQL is in `lib/db-*.ts`, parameterised.
- `app/` and `scripts/` are thin wrappers. Components don't fetch; pages fetch and pass props. Exceptions, since pages are prerendered: sponsor slots and promoted repos are fetched in the browser (`SponsorSlots`, `AdvertiseForm`, `PromotedRepos`) so a sale doesn't re-render them, a board re-cut, and `LiveScoreForm` for a GitLab or Bitbucket link, read `/api/board` (`lib/use-board-data.ts`), and `lib/utils/cached-redirect.ts` fetches the prerendered 404.

## Conventions

- **Exact-pinned deps** (no `^`, no `latest`) — scoring must be deterministic.
- **Server components by default.** Prefer `<Link>` and query params over client state. Exceptions, both because the page is prerendered: repo pages never read `?model=` (`ModelSuggestionsSwitch` reads it in the browser), and the boards never read search params: search, filter and sort run in `BoardClient` over `/api/board`, an internal payload whose order must match `listLeaderboard` (`tests/board.test.ts`).
- **Markup-heavy parts render as client components fed data** (`SiteHeader`, `SiteFooter`, `NotFoundView`, and the `*View` files behind repo sections and hub tables). The RSC payload carries a server component's whole rendered tree but only a client component's props, and payload bytes are billed as ISR reads. The prerendered HTML is unchanged. The server wrapper trims rows to the fields rendered (`packRows` for a long table, so column names ship once) and resolves anything server-only, and text that is the same on every page stays out of props: a view looks up check labels and fix text in `lib/signal-text.ts` and check URLs with `check-slug.ts`. A view imports only client-safe modules: no `lib/scoring/signals`, `scorer`, `db`, `ai-policy` (the whole dataset) or `MODELS` (every agent's sources); `tests/client-boundary.test.ts` fails on one. A value other than a component, exported from a `"use client"` file, reaches the server as a reference, not the value; share it from a plain module (`stance-chip.ts`).
- **One place per URL shape.** Build repo URLs with `lib/utils/repo-path.ts`, check URLs with `check-path.ts`, board URLs with `leaderboard-href.ts`, links to a file on its host with `repo-file-url.ts`, report URLs with `report-path.ts`; guide, contribute, generator and package URLs each have their own `*-path.ts`.
- **Page metadata.** Static-page titles and descriptions live in `PAGE_COPY` (`lib/page-meta.ts`); a page whose title or description carries live counts builds them in `generateMetadata` from a `lib/` helper instead. Length caps come from `lib/utils/page-title.ts`. Next.js shallow-merges `openGraph` / `twitter`, so a page that sets either re-spreads `OG_DEFAULTS` / `TWITTER_DEFAULTS` and sets an image: `ogImage(path, alt)` (`lib/utils/og-image.ts`) for a card under `app/og/`, else `DEFAULT_OG_IMAGE`. The Organization / WebSite nodes render only on the home page (`lib/site-json-ld.ts` says why); elsewhere a publisher is `PUBLISHER_JSON_LD`.
- **Indexing.** A board page is `/`, `/model/<id>` or `…/page/<n>`; a searched, filtered or sorted view is the same prerendered page re-cut in the browser, so its canonical is the board. `…/page/<n>` keeps its own canonical but is `noindex, follow` (`leaderboard-meta.ts`). Never a robots.txt `Disallow` for them, which would hide the canonical. Package pages are noindex and stay out of the sitemap. Training and bulk crawlers, and crawlers that send few visitors, are kept off `/repo/`, `/topic/` and `/og/` (`app/robots.ts`).
- **Signal IDs** (`agents_md`, `tests`, …) are stable. Renaming one is a migration.
- **Path lookups** in signals go through `firstExisting` / `firstFile` / `resolveRelative` / `createResolver` (`helpers.ts`), or `findNear` (`nearby.ts`) for the root and one folder down (`findInWorkspaces` for a monorepo's packages, by name only), never `existsSync(join(…))`. They match case-insensitively (`readme.md`, `README.MD`) so Linux CI and macOS agree, and must not depend on `readdir` order.
- **A signal that reads a file's contents** adds it to `lib/live-score/content-files.ts` (`NEAR_CONTENT_CANDIDATES` if it is read one folder down too). Live Score fetches only those, and scores any other file as empty.
- **An empty AGENTS.md / CLAUDE.md** (`agents_md` pass 0.2) does not count as having one wherever a share is shown.
- **Copy that names a leading repo** picks it with `boardLeader` (`leaderboard-meta.ts`), which skips repos under `LEAD_MIN_STARS`, and words it with `leaderSentence` (`LeaderClause` in page leads).
- **Analytics.** GA and Clarity load only when `location.host` is `APP_HOST`, so `bun run dev`, `next start` and previews send nothing. Events are typed in `lib/analytics-events.ts`; a call to action sends one through `IntentLink`'s `event` (or `TrackedLink`), and says where it sits in `page`, a param GA already reports. A new param needs a custom dimension in GA first.
- **Browser storage.** A `"use client"` component may use `localStorage` or `sessionStorage` (no accounts), through a `lib/` helper (`live-score/recents.ts`, `release-notice.ts`, `analytics-consent.ts`, `theme.ts`, `sponsors/draft.ts`) wrapped in try/catch, read after mount so server HTML matches (`ThemeScript` reads it before paint, to set `data-theme` and the theme-color tags).
- **Tailwind utilities and `@theme` tokens**; no hex in JSX, no static inline styles, no `@apply`. A class string repeated in 3+ components, or many times on one page, may become a plain-CSS `@utility` in `globals.css` (`card`, `pill`, `check-row`…): in a server component every class string ships twice per page, in the HTML and the RSC payload.
- **Shared UI.** Every page opens with `PageHeader` (breadcrumbs on sub-pages; `updated` shows the byline and must equal the JSON-LD `dateModified` and the sitemap `lastmod`, all from one helper (`lib/page-dates.ts`; `guideModified` for guides): the later of the page's copy date and what it lists, never a board-wide count. Editing a page's prose means bumping its copy date: `COPY` there, `CHECK_CONTENT[id].updated`, the guide's `updated` or the sitemap's `*_UPDATED`). Controls use the `btn-primary` / `btn-secondary` / `field` utilities (`btn-sm` beside text or inside a card), data tables `table-wrap` + `data-table`, FAQs `FaqSection` (visible questions and FAQPage JSON-LD from one list, which Google needs to match), tags `chip`, standalone "X →" links `arrow-link`. Panel tones have fixed meanings (`Panel.tsx`), and a toned `PanelHeading` takes an `icon` (a CSS-mask utility in `globals.css`); a new variant is a new shared style, not a one-off.
- **Interaction.** A row, list item or tile that leads somewhere is one target, like a board row: its main link gets `cover-link` (inside `data-table`, `link-row` or `tile`), so all of it highlights on hover. A link in a list or table is an `IntentLink`, which prefetches on hover, focus or touch instead of in the viewport. `link-row` brings its own divider and height; don't add `py-*` or `divide-y`. A row that keeps its own height and dividers (`fix-row`, `check-row`) takes `link-target` instead. Text links are `ink-link`, `dim-link`, `prose-link` (in muted prose) or `arrow-link`: hover changes the colour, never adds an underline. Motion stays CSS-only (bar the theme switch's view transition) and off under `prefers-reduced-motion`.
- **Comments say why, never what.** The shallow-clone note in `lib/clients/git.ts` is the model.
- **File length**: `.ts` / `.tsx` under `app/`, `components/`, `lib/` stay ≤ 300 lines (pre-commit enforced). `scripts/` is exempt.
- **Brand**: "Agent Friendly Code" in UI copy; `agent-friendly-code` as slug and `User-Agent`.
- **Tests that touch the DB** import `tests/_temp-db.ts` before anything that loads `lib/db.ts`, or they open the committed database.

## Versions, changelog, roadmap

- `APP_VERSION` (`lib/version.ts`) and `package.json` `version` change only when cutting a release, together with a new bucket in `lib/changelog.ts`. The number is also hard-coded in the `README.md` release badge and the `SessionStart` hook in `.claude/settings.json`.
- The changelog lists user-facing capabilities only: something a visitor, API caller or listed maintainer can see or call. CI, tests, refactors, dep bumps and contributor docs stay in `tasks/` and the PR.
- When a roadmap item ships, remove it from `lib/roadmap.ts` in the same change. Every roadmap item points at a real `tasks/` file.
- Work since the last release that is owed a changelog line is listed in the next version's `tasks/<version>/README.md`.

## Sibling repos

`../agent-friendly-action/` (PR score-diff Action) and `../agent-friendly-skill/` (agent skill) each vendor `lib/scoring/` into `src/scoring/` and ship one `@vercel/ncc` bundle (`dist/`; the skill's under `skills/agent-friendly/`). The three copies are kept in sync by hand.

**Whenever you change `lib/scoring/`** or the constants it imports from `lib/constants/scoring.ts`, in both siblings: copy the changed files (same layout), keeping each sibling's deliberate prunes (listed in its AGENTS.md, e.g. `MODEL_BY_ID` in `weights.ts`), rebuild `dist/`, and, if scores or output change, add a line under "Unreleased" in `CHANGELOG.md`. Their CI checks `dist/` against `src/` but cannot see upstream drift. If a sibling is not checked out, say so; never skip it silently.

Both siblings release the same major. `SIBLING_VERSION` in `lib/version.ts` builds `ACTION_USES` and `SKILL_INSTALL_CMD`; the major is also written in `skills-lock.json` (`ref`), `README.md`, **Leave alone** below, and the `/action` and `/skill` FAQ copy (`app/action/faq.ts`, `lib/skill-content.ts`). Change them together, only when both siblings cut a new major.

## Adding a signal

1. Add `lib/scoring/signals/<kebab-id>.ts` implementing `Signal` (with `improveSuggestion`), using the `helpers.ts` / `nearby.ts` resolvers. A file it reads the contents of goes in `lib/live-score/content-files.ts`. Where agents read different files for it, grade each agent on its own in `byModel` (and `modelSuggestion`), as `agents-md.ts` and `agent-skills.ts` do; the scorer and the stored `signal_result.by_model` carry it.
2. Register it in `SIGNALS` (`signals/index.ts`) and give it a weight in **every** model in `weights.ts` (missing means 0).
3. Copy its label and fix text into `SIGNAL_TEXT` (`lib/signal-text.ts`; `tests/signal-text.test.ts` fails until they match). Write its `/check/<slug>` prose in `lib/check-content/`, and its panel headings in `questions.ts` there. Its `scoring` lines restate the signal's thresholds by hand; keep them in step.
4. Update the hard-coded signal count in `README.md`, the count and list in `app/methodology/faq.ts`, and the counts in the skill's `README.md` and `SKILL.md`.
5. Mirror to both siblings (above), then `bun run seed`.

## Adding a page

List it in `app/sitemap.ts` and `app/llms.txt/route.ts`. A share card of its own is a route under `app/og/` at the page's path (reports: a `CARDS` entry in `app/og/report/[slug]/route.tsx`), referenced with `ogImage`.

## Adding a model

1. Add a `ModelProfile` to `MODELS` in `weights.ts`, with `sources` and a weight for every signal. Boards, pills, the sitemap, `/methodology` and repo pages pick it up.
2. Update the agent lists that don't derive from `MODELS` (`agentList()`): `app/terms/page.tsx`, `README.md` and `MODEL_LABEL` (`lib/model-labels.ts`, for client views). Grep the count as a word and a digit and `OpenHands` to find them. `tasks/` and `lib/changelog.ts` are historical; leave them.
3. Existing repos have no `model_score` rows for it until rescored, and every query that joins `model_score` (its board, Live Score's similar repos) returns nothing. Run `scheduled-rescore.yml` via `workflow_dispatch` on deploy. Reweighting a model leaves stored scores stale the same way.
4. Mirror the weights to both siblings, and update the skill's hard-coded agent count and list (`README.md`, `AGENTS.md`, `SKILL.md`, `package.json`, `USAGE` in `src/index.ts`).

A renamed agent keeps its `id`, URLs and signal ids; put the old name in `FORMER_LABEL` (`lib/model-labels.ts`) so the pages that introduce it say "New (formerly Old)".

## Adding a host

1. `parseRepoUrl` in `lib/repo-url.ts`.
2. `fetchRepoMetaOrPrivate` (`lib/clients/github.ts`): the host's API (token from `process.env.<HOST>_TOKEN`), language through `canonicalLanguage` / `primaryLanguage`, description and topics through `sanitizeDescription` / `sanitizeTopics`, `"private"` for non-public repos, and a recorded response in `tests/fixtures/repo-meta/`.
3. A seed in `scripts/seed-list.ts`; label and domain in `lib/constants/hosts.ts`.
4. Live Score: URL builders in `lib/live-score/hosts.ts`, a fixture in `scripts/parity-check.ts`, and only once parity is green the id in `SUPPORTED_HOSTS` (`lib/live-score/supported.ts`). `/score/[host]/[owner]/[name]` takes one segment per field, so nested namespaces need a route change.

## Security

- Clones are `git clone --depth 1 --single-branch`, no submodules. Nothing from a clone is ever executed or installed.
- Repo contents are untrusted. The scorer never follows a symlink out of the tree, never descends into a linked folder in its walks, lists a folder once however many links reach it, reads only regular files, stops at `MAX_READ_BYTES` (1 MiB), and keeps every pattern linear on a hostile file (`gemini-md.ts` says why); the siblings run it on local trees. The materializer writes a placeholder for any link target outside the tree.
- `/score/[host]/[owner]/[name]`, its OG card, the badge for a repo off the board and `/api/promoted/checkout` turn visitor input into host API calls and a temp directory. `parseRepoUrl` (`lib/repo-url.ts`, wrapped by `parseLiveTarget` in `lib/live-score/cached.ts`) and `safeAbsolute` (`lib/live-score/materialize.ts`) are the guards; `tests/live-*.test.ts` and `tests/symlink-containment.test.ts` cover them. Never weaken either.
- Private repos are never scored, live or by CLI, even when the token can read them.
- `dangerouslySetInnerHTML` appears only in `components/JsonLd.tsx` (server-built JSON-LD, `<` escaped) and `BoardPendingScript.tsx` / `ThemeScript.tsx` (constant strings). Owner-written repo descriptions and topics reach JSON-LD only after `lib/utils/repo-about.ts` sanitises them, and never reach OG images.
- `data/rank.db` is public, freed pages included: `bun run check-db-leaks` must pass before committing it.
- No auth. Requests write in two places: a package → repo alias cache, off Vercel only, for a name valid on its registry; and sponsor slots and promotions in the Upstash store (`lib/sponsors/`), only from a signed Dodo webhook whose payment Dodo confirms bought that product at its US-dollar price (one that can't be shown is refunded only if its booking id carries our signature), or a validated checkout (a slot hold or a pending promotion), one live hold per visitor and 3 checkouts an hour (8 a day; one lost to another buyer's hold counts only towards the day) across both, keyed on a keyed hash of the IP (an IPv6 /64, with 24 a day for its /48), never the IP itself. A sponsor's link must be public `https:` on a plain a–z domain, no word in its text may mix Latin with Cyrillic or Greek, and its logo, never animated, is served only once paid, as the type its bytes sniff to, with `nosniff` and a sandbox CSP. Auth arrives with `tasks/0.11.0/01-opt-out-claim-flow.md`; gate DB writes per user then.
- Sponsorship never affects scores: nothing in `lib/sponsors/` is read by scoring, ranking or the seed list.
- Secrets live in env vars only (`.env.example`). The production `GITHUB_TOKEN` must be read-only.
- Missing: rate limits on the public API and the live-scored routes (each new slug, and each commit lookup, spends the shared GitHub quota), and sandboxing the cloner.

## Leave alone

- Per-model weights. Rationales cite each agent's docs (`MODELS[].sources`); values change only with a fresh docs audit or the benchmark harness (`tasks/1.0.0/03-benchmark-harness.md`).
- The SQLite schema's simplicity and the I/O boundary. Flag before restructuring.
- `.claude/skills/agent-friendly/` — installed by `npx skills add hsnice16/agent-friendly-skill#v0 --agent claude-code -y` (pinned in `skills-lock.json`); reinstall, don't edit.

## Claude Code hooks and skills

- `SessionStart` prints the release and the changelog rule.
- `Stop` runs `.claude/hooks/stop-guard.sh`: if watched source paths changed, it blocks once per distinct uncommitted diff and asks for the `post-change-check` skill (docs sync, then `code-review`, then `quality-check`).

## Before you finish

`bun run test`, `bun x tsc --noEmit`, `bun x biome check .`; for scoring changes `bun run score https://github.com/honojs/hono`; for UI changes a pass over the affected pages at mobile and desktop widths, light and dark.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
