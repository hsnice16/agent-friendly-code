import type { DirectoryRow } from "./footer-directory";

// footerDirectoryRows() written out: passed as a prop it shipped in every page's RSC payload,
// and building it in the browser would ship the signal registry. tests/footer-rows.test.ts
// keeps it equal; on a failure, copy the expected rows here.
export const FOOTER_ROWS: DirectoryRow[] = [
  {
    label: "Agents",
    items: [
      {
        label: "Claude Code",
        href: "/model/claude-code",
      },
      {
        label: "Grok Build",
        href: "/model/cursor",
      },
      {
        label: "Devin",
        href: "/model/devin",
      },
      {
        label: "Codex",
        href: "/model/gpt-5-codex",
      },
      {
        label: "Kimi Code CLI",
        href: "/model/kimi-cli",
      },
      {
        label: "Gemini CLI",
        href: "/model/gemini-cli",
      },
      {
        label: "Aider",
        href: "/model/aider",
      },
      {
        label: "OpenHands",
        href: "/model/openhands",
      },
      {
        label: "Pi",
        href: "/model/pi",
      },
    ],
    phone: "/model/claude-code",
    all: {
      label: "Files each reads →",
      href: "/agents",
    },
  },
  {
    label: "Languages",
    items: [
      {
        label: "TypeScript",
        href: "/language/typescript",
      },
    ],
    phone: "/language/typescript",
    all: {
      label: "All languages →",
      href: "/language",
    },
  },
  {
    label: "Checks",
    items: [
      {
        label: "AGENTS.md / CLAUDE.md",
        href: "/check/agents-md",
      },
      {
        label: "Cursor rules (.cursor/rules)",
        href: "/check/cursor-rules",
      },
      {
        label: "GEMINI.md",
        href: "/check/gemini-md",
      },
      {
        label: ".openhands/setup.sh",
        href: "/check/openhands-setup",
      },
      {
        label: ".aider.conf.yml",
        href: "/check/aider-conf",
      },
      {
        label: "Skills (.agents/skills)",
        href: "/check/agent-skills",
      },
      {
        label: "README",
        href: "/check/readme",
      },
      {
        label: "Test suite",
        href: "/check/tests",
      },
      {
        label: "CI configuration",
        href: "/check/ci",
      },
      {
        label: "Linter / formatter config",
        href: "/check/linter",
      },
      {
        label: "Dependency manifest",
        href: "/check/deps-manifest",
      },
      {
        label: "Reproducible dev env",
        href: "/check/dev-env",
      },
      {
        label: "Type configuration",
        href: "/check/type-config",
      },
      {
        label: "License file",
        href: "/check/license",
      },
      {
        label: "CONTRIBUTING guide",
        href: "/check/contributing",
      },
      {
        label: "Pre-commit / git hooks",
        href: "/check/pre-commit",
      },
      {
        label: "Manageable size",
        href: "/check/size",
      },
    ],
    phone: "/check/readme",
    all: {
      label: "Agent-ready checklist →",
      href: "/check",
    },
  },
  {
    label: "Guides",
    items: [
      {
        label: "AGENTS.md examples",
        href: "/check/agents-md/examples",
      },
      {
        label: "AGENTS.md vs CLAUDE.md",
        href: "/check/agents-md/vs-claude-md",
      },
      {
        label: "CLAUDE.md",
        href: "/guide/claude-md",
      },
      {
        label: "copilot-instructions.md",
        href: "/guide/copilot-instructions",
      },
      {
        label: "AGENTS.md vs skills",
        href: "/guide/agents-md-vs-skills",
      },
      {
        label: "AGENTS.md in a monorepo",
        href: "/guide/agents-md-monorepo",
      },
      {
        label: "AGENTS.md generator",
        href: "/agents-md-generator",
      },
      {
        label: "Projects to contribute to",
        href: "/contribute",
      },
      {
        label: "State of AGENTS.md adoption",
        href: "/report/agents-md",
      },
      {
        label: "AGENTS.md sizes",
        href: "/report/agents-md-size",
      },
      {
        label: "What's in an AGENTS.md",
        href: "/report/agents-md-contents",
      },
      {
        label: "Agent skills in repos",
        href: "/report/agent-skills",
      },
      {
        label: "AI contribution policies",
        href: "/report/ai-contribution-policy",
      },
    ],
    phone: "/guide/claude-md",
    all: {
      label: "All guides →",
      href: "/guide",
    },
  },
  {
    label: "Topics",
    items: [
      {
        label: "AI agents",
        href: "/topic/ai-agents",
      },
    ],
    phone: "/topic/ai-agents",
    all: {
      label: "All topics →",
      href: "/topics",
    },
  },
];
