import { AGENTS_MD_IGNORED } from "./agents-md-ignored";
import { AGENTS_MD_MONOREPO } from "./agents-md-monorepo";
import { AGENTS_MD_VS_SKILLS } from "./agents-md-vs-skills";
import { ANTIGRAVITY_AGENTS_MD } from "./antigravity-agents-md";
import { CLAUDE_CODE_RULES_VS_SKILLS } from "./claude-code-rules-vs-skills";
import { CLAUDE_MD } from "./claude-md";
import { CODING_AGENT_BENCHMARKS } from "./coding-agent-benchmarks";
import { COPILOT_INSTRUCTIONS } from "./copilot-instructions";
import { DEVIN_DESKTOP_RULES } from "./devin-desktop-rules";
import { LLMS_TXT_VS_AGENTS_MD } from "./llms-txt-vs-agents-md";
import { ONE_FILE_FOR_ALL_AGENTS } from "./one-file-for-all-agents";
import { OPENCODE_AGENTS_MD } from "./opencode-agents-md";
import type { Guide } from "./types";

export const GUIDES: Guide[] = [
  CLAUDE_MD,
  COPILOT_INSTRUCTIONS,
  ONE_FILE_FOR_ALL_AGENTS,
  AGENTS_MD_VS_SKILLS,
  CLAUDE_CODE_RULES_VS_SKILLS,
  AGENTS_MD_MONOREPO,
  AGENTS_MD_IGNORED,
  ANTIGRAVITY_AGENTS_MD,
  OPENCODE_AGENTS_MD,
  DEVIN_DESKTOP_RULES,
  LLMS_TXT_VS_AGENTS_MD,
  CODING_AGENT_BENCHMARKS,
];

/** The /guide hub's one-line note per guide; tests/guides.test.ts keeps it in step with GUIDES. */
export const GUIDE_NOTES: Record<string, string> = {
  "claude-md": "Claude Code's file, with examples",
  "copilot-instructions": "for GitHub Copilot",
  "one-file-for-all-agents": "symlink or import",
  "agents-md-vs-skills": "what goes where",
  "claude-code-rules-vs-skills": "and CLAUDE.md, hooks, settings",
  "agents-md-monorepo": "nested files, per agent",
  "agents-md-ignored": "why an agent skips it",
  "antigravity-agents-md": "with GEMINI.md and rules",
  "opencode-agents-md": "and its CLAUDE.md fallback",
  "devin-desktop-rules": "formerly Windsurf",
  "llms-txt-vs-agents-md": "website file vs repo file",
  "coding-agent-benchmarks": "what SWE-bench and others measure",
};

export function guideBySlug(slug: string): Guide | null {
  return GUIDES.find((g) => g.slug === slug) ?? null;
}
