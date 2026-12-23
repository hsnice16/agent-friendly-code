import { GUIDE_PATH, guidePath } from "../utils/guide-path";
import type { Guide } from "./types";

const DOCS = "https://opencode.ai/docs/instructions/";
const CONFIG = "https://opencode.ai/docs/config/";
const MIGRATE = "https://opencode.ai/docs/migrate-v1/";
// The docs give no size limit or empty-file rule, and no way to see what loaded; the source does.
const LOADER = "https://github.com/anomalyco/opencode/blob/dev/packages/core/src/session/instructions.ts";
const TUI = "https://github.com/anomalyco/opencode/blob/dev/packages/tui/src/routes/session/group-view.tsx";
const LABELS = "https://github.com/anomalyco/opencode/blob/dev/packages/core/src/instruction-discovery.ts";
const COMMANDS = "https://github.com/anomalyco/opencode/blob/dev/packages/core/src/plugin/command.ts";

const ORDER = [
  "~/.config/opencode/AGENTS.md       # global, first",
  "my-project/packages/web/AGENTS.md  # where you started",
  "my-project/packages/AGENTS.md",
  "my-project/AGENTS.md               # farthest, last",
].join("\n");

const INSTRUCTIONS = [
  "{",
  '  "$schema": "https://opencode.ai/config.json",',
  '  "instructions": ["CONTRIBUTING.md", "docs/guidelines/*.md"]',
  "}",
].join("\n");

export const OPENCODE_AGENTS_MD: Guide = {
  slug: "opencode-agents-md",
  name: "AGENTS.md in OpenCode",
  title: "AGENTS.md in OpenCode: load order, CLAUDE.md fallback",
  description:
    "OpenCode reads AGENTS.md with no setting, and CLAUDE.md in any folder without one. Load order, the instructions setting, and what changed in OpenCode 2.",
  lead: "OpenCode reads AGENTS.md with no setting: the global `~/.config/opencode/AGENTS.md`, then every AGENTS.md from the folder you start in upward. In a folder with no AGENTS.md it reads CLAUDE.md instead. To load any other file, list it under `instructions` in `opencode.json`.",
  published: "2026-12-23",
  updated: "2026-12-23",
  about: ["OpenCode", "AGENTS.md", "CLAUDE.md", "AI coding agents"],
  sections: [
    {
      id: "files",
      heading: "Which instruction files does OpenCode read?",
      blocks: [
        {
          kind: "table",
          caption: "Instruction files OpenCode reads, and when each loads",
          head: ["File", "When it loads"],
          rows: [
            [
              "`~/.config/opencode/AGENTS.md`",
              `At the start, in every project. If it's missing, \`~/.claude/CLAUDE.md\` ([docs](${DOCS}#claudemd-fallback))`,
            ],
            [
              "AGENTS.md in the folder you start in and those above it",
              `At the start. The search goes up to your home directory, or stops at the project root for a project outside it ([docs](${DOCS}#scope))`,
            ],
            [
              "AGENTS.md in a folder below",
              `When the agent reads a file or lists a directory there ([docs](${DOCS}#discovery))`,
            ],
            ["CLAUDE.md", `Only in a folder that has no AGENTS.md ([docs](${DOCS}#claudemd-fallback))`],
            [
              "Files, globs and URLs under `instructions`",
              `At the start, after the AGENTS.md files ([docs](${DOCS}#configuration))`,
            ],
          ],
        },
        {
          kind: "p",
          text: `\`/init\` drafts an AGENTS.md from the repo, or improves the one you have ([source](${COMMANDS})).`,
        },
      ],
    },
    {
      id: "precedence",
      heading: "Which AGENTS.md wins in OpenCode?",
      blocks: [
        {
          kind: "p",
          text: `None: OpenCode combines them all and "does not resolve conflicts between them" ([docs](${DOCS}#scope)). Started in \`packages/web\`, it joins them in this order:`,
        },
        { kind: "snippet", caption: "Load order", text: ORDER },
        {
          kind: "p",
          text: "So a package file can add to the root file but can't be counted on to override it. If a rule differs by package, leave it out of the root file.",
        },
      ],
    },
    {
      id: "claude-md",
      heading: "Does OpenCode read CLAUDE.md?",
      blocks: [
        {
          kind: "p",
          text: `Yes, one folder at a time: where both files exist, only AGENTS.md loads, so a symlink between them isn't read twice ([docs](${DOCS}#claudemd-fallback)). OpenCode 1 was different: an AGENTS.md anywhere up the tree hid every CLAUDE.md. In OpenCode 2 a package's CLAUDE.md loads even when the root has an AGENTS.md ([docs](${MIGRATE}#instruction-files)).`,
        },
        {
          kind: "list",
          items: [
            "An empty AGENTS.md still counts: the loader takes the first file that exists, so the CLAUDE.md beside it is skipped ([source](" +
              LOADER +
              ")).",
            `To ignore every CLAUDE.md, set \`OPENCODE_DISABLE_CLAUDE_CODE_PROMPT=1\`. \`OPENCODE_DISABLE_CLAUDE_CODE=1\` also skips \`.claude\` skills. The background service reads them only when it starts, so set them with \`opencode service set env\` and restart it ([docs](${DOCS}#claudemd-fallback)).`,
          ],
        },
      ],
    },
    {
      id: "instructions",
      heading: "How do you load other files with opencode.json?",
      tone: "tip",
      blocks: [
        {
          kind: "p",
          text: "Add them to `instructions`, so rules you already keep in a contributing guide or a docs folder don't have to be copied into AGENTS.md:",
        },
        { kind: "snippet", caption: "opencode.json", text: INSTRUCTIONS },
        {
          kind: "p",
          text: `It takes paths, globs and \`https://\` URLs. Files that don't exist are skipped, and entries from your global and project config are combined ([docs](${DOCS}#configuration)). The file goes at the project root or in \`.opencode/\` ([docs](${CONFIG}#locations)).`,
        },
      ],
    },
    {
      id: "check",
      heading: "How do you check what OpenCode loaded?",
      blocks: [
        {
          kind: "p",
          text: `The docs give no command for it. Ask the agent which instruction files it was given: each one reaches it labelled with its path ([source](${LABELS})). When a file in a subfolder loads mid-session, the terminal shows a line such as \`Instructions: 1 file\` ([source](${TUI})).`,
        },
        {
          kind: "list",
          items: [
            `Edits to the global file, or to one in the folder you started in or above it, apply from the next message ([docs](${DOCS}#updates)).`,
            `Edits to a file in a subfolder aren't picked up once it has loaded. Start a new session ([docs](${DOCS}#discovery)).`,
            `If only the global file loads, check that \`OPENCODE_DISABLE_PROJECT_CONFIG\` isn't set: it turns off project AGENTS.md files ([docs](${DOCS}#scope)).`,
          ],
        },
      ],
    },
  ],
  faq: [
    {
      q: "Where is the global AGENTS.md for OpenCode?",
      a: "`~/.config/opencode/AGENTS.md`. It loads in every project, before the project's own files. Without one, OpenCode reads `~/.claude/CLAUDE.md`.",
    },
    {
      q: "Do I need both AGENTS.md and CLAUDE.md for OpenCode?",
      a: "No, AGENTS.md is enough. Keep a CLAUDE.md beside it only for Claude Code, with `@AGENTS.md` as its first line; OpenCode ignores it there.",
    },
    {
      q: "Does OpenCode have an AGENTS.md size limit?",
      a: "The docs give none. In the source, a file over 512 KiB is skipped entirely, far more than an instructions file should ever be.",
    },
    {
      q: "Does OpenCode load AGENTS.md files in a monorepo?",
      a: "Yes. Those above the folder you start in load at once, and one in a package below loads when the agent first reads something there.",
    },
  ],
  sources: [DOCS, CONFIG, MIGRATE, LOADER, LABELS, TUI, COMMANDS],
  related: [
    { href: "/check/agents-md/vs-claude-md", label: "CLAUDE.md vs AGENTS.md" },
    { href: guidePath("one-file-for-all-agents"), label: "One file for every agent" },
    { href: guidePath("agents-md-monorepo"), label: "AGENTS.md in a monorepo" },
    { href: guidePath("antigravity-agents-md"), label: "AGENTS.md in Antigravity" },
    { href: "/agents", label: "What each agent reads" },
    { href: GUIDE_PATH, label: "All guides" },
  ],
};
