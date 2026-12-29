import { GUIDE_PATH, guidePath } from "../utils/guide-path";
import { modelPath } from "../utils/leaderboard-href";
import type { Guide } from "./types";

const MEMORY = "https://code.claude.com/docs/en/memory";
const SKILLS = "https://code.claude.com/docs/en/skills";
const OVERVIEW = "https://code.claude.com/docs/en/features-overview";
const PRACTICES = "https://code.claude.com/docs/en/best-practices";
const COMPACTION = "https://code.claude.com/docs/en/context-window#what-survives-compaction";
const HOOKS = "https://code.claude.com/docs/en/hooks-guide";
const PERMISSIONS = "https://code.claude.com/docs/en/permissions";

const TREE = [
  "CLAUDE.md                   # every session",
  ".claude/",
  "  rules/",
  "    api.md                  # paths: src/api/**, loads with those files",
  "  skills/",
  "    release/SKILL.md        # loads when a task needs it",
  "  settings.json             # hooks and permissions, enforced",
].join("\n");

const SETTINGS = [
  "{",
  '  "permissions": {',
  '    "deny": ["Read(./.env)"]',
  "  },",
  '  "hooks": {',
  '    "PostToolUse": [',
  "      {",
  '        "matcher": "Edit|Write",',
  '        "hooks": [',
  "          {",
  '            "type": "command",',
  `            "command": "f=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown \\"$f\\""`,
  "          }",
  "        ]",
  "      }",
  "    ]",
  "  }",
  "}",
].join("\n");

export const CLAUDE_CODE_RULES_VS_SKILLS: Guide = {
  slug: "claude-code-rules-vs-skills",
  name: "Claude Code rules vs skills",
  title: "Claude Code: rules vs CLAUDE.md vs skills vs hooks",
  description:
    "Where each Claude Code instruction belongs: CLAUDE.md, .claude/rules, a skill, a hook or a permission rule. When each loads, and which are enforced.",
  lead: "Put what every session needs in CLAUDE.md, what matters only for some files in `.claude/rules/` with a `paths:` list, and step-by-step procedures in a skill. Claude reads all three as guidance it can miss. What must happen every time belongs in a hook, and what must never happen in a `permissions.deny` rule.",
  published: "2026-12-23",
  updated: "2026-12-23",
  about: ["Claude Code", "CLAUDE.md", "Agent Skills", "Claude Code hooks"],
  sections: [
    {
      id: "compare",
      heading: "What is the difference between CLAUDE.md, rules, skills and hooks?",
      blocks: [
        {
          kind: "table",
          caption: "When each kind of Claude Code instruction loads, and what it is for",
          head: ["Where", "When it loads", "Use it for", "Enforced?"],
          rows: [
            ["`CLAUDE.md`", "Every session", "Build and test commands, conventions for the whole repo", "No"],
            ["`.claude/rules/*.md` without `paths:`", "Every session", "The same, split into one file per topic", "No"],
            [
              "`.claude/rules/*.md` with `paths:`",
              "When Claude reads or edits a matching file",
              "Conventions for one language or folder",
              "No",
            ],
            [
              "`.claude/skills/<name>/SKILL.md`",
              "Its description every session; the rest when a task needs it or you type `/<name>`",
              "Procedures and reference material",
              "No",
            ],
            [
              "A hook in `.claude/settings.json`",
              "Runs on its event, such as after each edit; costs no context unless it returns output",
              "Formatting, checks, blocking an edit",
              "Yes",
            ],
            [
              "`permissions.deny` in `.claude/settings.json`",
              "Checked on every tool call",
              "Files and commands Claude must not touch",
              "Yes",
            ],
          ],
        },
        {
          kind: "p",
          text: `From Anthropic's [feature comparison](${OVERVIEW}#compare-similar-features) and [permissions docs](${PERMISSIONS}#manage-permissions).`,
        },
        { kind: "snippet", caption: "One repo using all of them", text: TREE },
      ],
    },
    {
      id: "choose",
      heading: "Where should an instruction go?",
      tone: "tip",
      blocks: [
        {
          kind: "p",
          text: "Take the first line that fits:",
        },
        {
          kind: "list",
          ordered: true,
          items: [
            "It must never happen, like reading `.env`: a `permissions.deny` rule.",
            "It must happen every time, like formatting after an edit: a hook.",
            "It's a procedure with steps, like cutting a release: a skill.",
            "It matters only for some files, like API error shapes: a rule with `paths:`.",
            "Every session needs it, like the test command: CLAUDE.md.",
            "Claude can work it out from the code: nowhere.",
          ],
        },
      ],
    },
    {
      id: "rule-or-skill",
      heading: "Should it be a rule or a skill?",
      blocks: [
        {
          kind: "p",
          text: "Ask what should bring it in. A rule is tied to files: it loads whenever Claude opens one that matches, whatever the task. A skill is tied to a task: Claude picks it by its description, so a vague description means it's missed. “Handlers return `ApiError`” is a rule. “How we add an endpoint” is a skill.",
        },
        {
          kind: "p",
          text: `For a skill with side effects, such as a deploy, add \`disable-model-invocation: true\`. Claude can't start it on its own, and its description stops taking up context ([docs](${SKILLS}#control-who-invokes-a-skill)).`,
        },
      ],
    },
    {
      id: "enforce",
      heading: "When do you need a hook or a permission rule?",
      blocks: [
        {
          kind: "p",
          text: `When “almost every time” isn't enough. Claude decides whether to follow CLAUDE.md, rules and skills; Claude Code itself runs hooks and applies permissions ([docs](${PRACTICES}#enforce-the-rules-that-cant-have-exceptions)). This blocks Claude from reading \`.env\` and formats each file it edits:`,
        },
        { kind: "snippet", caption: ".claude/settings.json", text: SETTINGS },
        {
          kind: "p",
          text: `The hook needs \`jq\` and Prettier. To block edits instead, use a \`PreToolUse\` hook that exits with code 2 ([docs](${HOOKS}#block-edits-to-protected-files)). A deny rule doesn't stop a script that opens the file itself; for that, turn on the sandbox ([docs](${PRACTICES}#limit-access-with-permission-rules-and-the-sandbox)).`,
        },
      ],
    },
    {
      id: "traps",
      heading: "Why isn't my rule or skill being followed?",
      tone: "warn",
      blocks: [
        {
          kind: "list",
          items: [
            `The rule uses another tool's frontmatter. \`paths\` is the only field Claude Code reads in a rule; \`globs\` or \`alwaysApply\` is ignored with no error, so the rule loads in every session ([docs](${MEMORY}#path-specific-rules)).`,
            `Claude changed the file with a shell command. A rule with \`paths:\` loads when Claude reads or edits a matching file, not when it runs something like \`sed -i\` ([docs](${MEMORY}#path-specific-rules)).`,
            `The session was compacted. The root CLAUDE.md and rules without \`paths:\` are reloaded; a rule with \`paths:\` waits for the next matching file, and a long skill keeps only its start ([docs](${COMPACTION})).`,
            `Two files disagree. A rule doesn't outrank CLAUDE.md, and Claude may follow either ([docs](${MEMORY}#write-effective-instructions)). \`/doctor prompt-audit\` looks for conflicts ([docs](${MEMORY}#audit-your-instruction-files)).`,
          ],
        },
        {
          kind: "p",
          text: "To see what loaded, run `/context all` for files read at launch and `/hooks` for hooks. The `InstructionsLoaded` hook logs each CLAUDE.md and rule as it loads, and why.",
        },
      ],
    },
    {
      id: "other-agents",
      heading: "Do other coding agents read .claude/rules and skills?",
      blocks: [
        {
          kind: "p",
          text: `Mostly not the rules; several do read \`.claude/skills/\`. If the repo is shared with people on other agents, keep the common instructions in AGENTS.md. [AGENTS.md vs skills](${guidePath("agents-md-vs-skills")}) lists the skill folders each agent reads.`,
        },
      ],
    },
  ],
  faq: [
    {
      q: "Do .claude/rules files save context?",
      a: "Only with a `paths:` list. A rule without one loads in every session, just like CLAUDE.md, so splitting a long CLAUDE.md into such rules tidies it but costs the same.",
    },
    {
      q: "Do rules override CLAUDE.md?",
      a: "No. A rule without `paths:` has the same priority as `.claude/CLAUDE.md`. If the two conflict, Claude may follow either one.",
    },
    {
      q: "Do rules still load if the repo uses AGENTS.md?",
      a: "Yes. `.claude/rules/` files load alongside AGENTS.md, and having them doesn't stop Claude Code reading it. A CLAUDE.md does.",
    },
    {
      q: "Can a skill replace a hook?",
      a: "No. Claude decides how to follow a skill, so the result can vary. A hook runs on its event whatever Claude decides.",
    },
  ],
  sources: [MEMORY, SKILLS, OVERVIEW, PRACTICES, COMPACTION, HOOKS, PERMISSIONS],
  related: [
    { href: modelPath("claude-code"), label: "Best repos for Claude Code" },
    { href: guidePath("claude-md"), label: "CLAUDE.md guide" },
    { href: guidePath("agents-md-vs-skills"), label: "AGENTS.md vs skills" },
    { href: "/check/agent-skills", label: "Check your agent skills" },
    { href: "/check/agents-md/vs-claude-md", label: "CLAUDE.md vs AGENTS.md" },
    { href: guidePath("agents-md-ignored"), label: "AGENTS.md not loading" },
    { href: GUIDE_PATH, label: "All guides" },
  ],
};
