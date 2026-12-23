import { GUIDE_PATH, guidePath } from "../utils/guide-path";
import type { Guide } from "./types";

const RULES = "https://antigravity.google/docs/rules";
const DISCOVERY = "https://antigravity.google/docs/customization-discovery";
const FROM_CLAUDE = "https://antigravity.google/docs/migration/claude-code";
const CONTEXT = "https://antigravity.google/docs/cli/commands/context";

const RENAME = ["git mv CLAUDE.md AGENTS.md", "echo '@AGENTS.md' > CLAUDE.md   # keeps Claude Code working"].join("\n");

const RULE = [
  "---",
  "trigger: glob",
  'globs: "src/api/**/*.ts"',
  'description: "Validation and error rules for the HTTP API."',
  "---",
  "",
  "# API rules",
  "",
  "- Validate every request body with the schema in `src/api/schemas/`.",
  "- Return errors in the shape of `ApiError`.",
].join("\n");

export const ANTIGRAVITY_AGENTS_MD: Guide = {
  slug: "antigravity-agents-md",
  name: "AGENTS.md in Antigravity",
  title: "AGENTS.md in Google Antigravity: what it reads",
  description:
    "Antigravity reads AGENTS.md and GEMINI.md with no setting, but not CLAUDE.md or files in subfolders. Where each goes, size limits, and how to check.",
  lead: "Yes, Google Antigravity reads AGENTS.md with no setting, in the app, the CLI and the IDE. It also reads GEMINI.md and `.agents/rules/*.md`, and combines everything it finds from the folder you opened up to the repo root. It does not read a project's CLAUDE.md, or an AGENTS.md in a subfolder below the one you opened.",
  published: "2026-12-23",
  updated: "2026-12-23",
  about: ["Google Antigravity", "AGENTS.md", "GEMINI.md", "AI coding agents"],
  sections: [
    {
      id: "files",
      heading: "Which instruction files does Antigravity read?",
      blocks: [
        {
          kind: "table",
          caption: "Instruction files Google Antigravity reads, and when each loads",
          head: ["File", "Where", "When it loads"],
          rows: [
            [
              "`AGENTS.md`, `GEMINI.md`",
              `The folder you opened and each parent up to the repo root, or \`.agents/\` in any of them ([docs](${RULES}#directory-scoped-rules))`,
              "Always. No frontmatter needed",
            ],
            [
              "`.agents/rules/*.md`",
              `The same folders; files directly in \`rules/\` only, not its subfolders ([docs](${RULES}#global-rules))`,
              "As its `trigger` says",
            ],
            [
              "`~/.gemini/AGENTS.md`, `~/.gemini/GEMINI.md`",
              `Your home directory, for every project ([docs](${RULES}#global-rules))`,
              "Always",
            ],
            [
              "`CLAUDE.md`",
              `Not read in a project ([docs](${FROM_CLAUDE}#does-antigravity-read-workspace-claudemd-files-automatically))`,
              "Never",
            ],
          ],
        },
        {
          kind: "p",
          text: `Outside a Git or Jujutsu repo, only the opened folder is checked ([docs](${DISCOVERY}#workspace-folders-and-parent-directories)).`,
        },
      ],
    },
    {
      id: "precedence",
      heading: "AGENTS.md or GEMINI.md: which one wins in Antigravity?",
      blocks: [
        {
          kind: "p",
          text: `Neither. Rules add up instead of replacing each other: Antigravity loads every one it finds ([docs](${DISCOVERY}#which-customization-wins)). The docs don't say which it follows when two disagree, so don't rely on a package file overriding the root one.`,
        },
        {
          kind: "p",
          text: "Keep shared instructions in AGENTS.md, which most other agents read too. Add a GEMINI.md only for lines meant for Google's tools; a copy of AGENTS.md is one more file to keep in step.",
        },
      ],
    },
    {
      id: "claude-md",
      heading: "How do you use an existing CLAUDE.md in Antigravity?",
      tone: "tip",
      blocks: [
        {
          kind: "p",
          text: `Google's advice is to rename it to AGENTS.md. The \`/migrate-agent-settings\` command imports your global \`~/.claude/CLAUDE.md\` but skips a project's CLAUDE.md and \`.claude/rules/\` ([docs](${FROM_CLAUDE}#does-antigravity-read-workspace-claudemd-files-automatically)). If people on the repo use Claude Code too, leave a one-line CLAUDE.md that imports the renamed file:`,
        },
        { kind: "snippet", caption: "At the repo root", text: RENAME },
      ],
    },
    {
      id: "rules",
      heading: "How do .agents/rules files work?",
      blocks: [
        {
          kind: "p",
          text: "Use one for instructions that matter only for some files or tasks. Each file must start with frontmatter holding a valid `trigger`:",
        },
        {
          kind: "table",
          caption: "Trigger values for an Antigravity rule file",
          head: ["`trigger`", "The rule loads", "Also needs"],
          rows: [
            ["`always_on`", "Every turn. AGENTS.md does the same without frontmatter", "—"],
            ["`glob`", "When the agent works with a matching file", "`globs`, comma-separated"],
            [
              "`model_decision`",
              "When the task fits; until then the agent sees only its path and description",
              "`description`",
            ],
            ["`manual`", "When you @-mention it; the CLI doesn't support that", "—"],
          ],
        },
        { kind: "snippet", caption: ".agents/rules/api.md", text: RULE },
        {
          kind: "p",
          text: `A rule with no frontmatter, or a misspelled trigger such as \`alwaysOn\`, is dropped with no message ([docs](${RULES}#yaml-frontmatter-and-activation-modes)). A Claude Code rule copied over as is fails this way: change its \`paths:\` list to \`trigger: glob\` and \`globs:\`.`,
        },
      ],
    },
    {
      id: "check",
      heading: "How do you check which rules Antigravity loaded?",
      blocks: [
        {
          kind: "list",
          items: [
            `App: Settings, pick the project under Projects, then scroll to Customizations. It lists the rules and the tokens they use ([docs](${DISCOVERY}#check-what-antigravity-loaded)).`,
            `CLI: \`/context\` shows the tokens your rules use and lists the files behind them by path ([docs](${CONTEXT}#understand-the-context-breakdown)).`,
            `IDE and extensions: the … menu on the agent panel, Customizations, then the Rules tab ([docs](${RULES}#managing-rules-in-antigravity-ide-and-extensions)).`,
          ],
        },
        {
          kind: "p",
          text: `Rules are reread before each turn, so an edit applies to your next message without a restart ([docs](${DISCOVERY}#when-changes-take-effect)).`,
        },
      ],
    },
    {
      id: "not-loading",
      heading: "Why isn't Antigravity loading my AGENTS.md?",
      tone: "warn",
      blocks: [
        {
          kind: "list",
          items: [
            `It's in a subfolder. With the repo root open, \`packages/web/AGENTS.md\` never loads, even when the agent edits files there ([docs](${DISCOVERY}#workspace-folders-and-parent-directories)). Open that folder instead, or use a \`glob\` rule at the root.`,
            `It's too long. Each file is cut at 24,000 bytes. All always-on rules share 20,000 tokens; past that, the largest are replaced by a pointer the agent can choose to open ([docs](${RULES}#size-limits-and-token-budgets)).`,
            `It points at another file with \`@docs/api.md\`. Antigravity treats that as a reference, not an import. To pull the text in, write \`@[API rules](docs/api.md)\` ([docs](${RULES}#file-includes)).`,
          ],
        },
      ],
    },
  ],
  faq: [
    {
      q: "Does Antigravity read CLAUDE.md?",
      a: "Not in a project. Its docs say it ignores workspace CLAUDE.md files, and suggest renaming them to AGENTS.md or moving them into `.agents/rules/`.",
    },
    {
      q: "Where do global rules go in Antigravity?",
      a: "In `~/.gemini/AGENTS.md` or `~/.gemini/GEMINI.md`, which apply to every project. Rules with a trigger go in `~/.gemini/config/rules/`.",
    },
    {
      q: "Is it .agent/rules or .agents/rules?",
      a: "`.agents/rules/`. Antigravity still reads the older `.agent/rules/`, but its docs say to use `.agents/` for new projects.",
    },
    {
      q: "Does Gemini CLI read AGENTS.md the same way?",
      a: "No. Gemini CLI reads only GEMINI.md until you list AGENTS.md in its `context.fileName` setting. Antigravity needs no setting.",
    },
  ],
  sources: [RULES, DISCOVERY, FROM_CLAUDE, CONTEXT, "https://geminicli.com/docs/cli/gemini-md/"],
  related: [
    { href: "/check/gemini-md/vs-agents-md", label: "GEMINI.md vs AGENTS.md" },
    { href: guidePath("one-file-for-all-agents"), label: "One file for every agent" },
    { href: guidePath("agents-md-monorepo"), label: "AGENTS.md in a monorepo" },
    { href: guidePath("opencode-agents-md"), label: "AGENTS.md in OpenCode" },
    { href: "/agents", label: "What each agent reads" },
    { href: GUIDE_PATH, label: "All guides" },
  ],
};
