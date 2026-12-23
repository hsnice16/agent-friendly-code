import type { SignalResult } from "@/lib/scoring/signals";

/** One agent file found in the repo. `path` is what to link; `note` comes from the check's own detail. */
export type AgentFile = { name: string; path: string; directory: boolean; note: string | null };

export type AgentFileShare = {
  has: number;
  total: number;
  language: { label: string; has: number; total: number } | null;
};

/** `none`: it finds no instructions. `little`: it does, but a stub, like a CLAUDE.md that only links to AGENTS.md. */
export type MissedAgents = { none: string[]; little: string[] };

export type AgentInstructionsData = {
  main: (AgentFile & { state: "ok" | "thin" | "empty" }) | null;
  /** Main-file names known to be absent. Never a guess: the check passes over an empty file for one with content, so only an empty match proves the names before it absent. */
  absentMain: string[];
  others: AgentFile[];
  absentOthers: string[];
  /** Ids of agents the main file does not serve as well as it serves the rest. */
  missed: MissedAgents;
  share: AgentFileShare;
};

// The agent-file checks give an empty file 0.2. Counting that as having one
// would credit a repo with instructions it doesn't have.
export const HAS_FILE_PASS = 0.5;

/** Whether an agent-file check found the file with content in it. */
export function hasAgentFile(s: { pass: number; matchedPath?: string | null }): boolean {
  return s.pass >= HAS_FILE_PASS && !!s.matchedPath;
}

/**
 * The name a matched path counts under wherever repos with AGENTS.md or CLAUDE.md
 * are counted: the root file only, in any case, as the adoption series counts.
 */
export function rootInstructionFile(matchedPath: string): "AGENTS.md" | "CLAUDE.md" | null {
  const p = matchedPath.toLowerCase();
  return p === "agents.md" ? "AGENTS.md" : p === "claude.md" ? "CLAUDE.md" : null;
}

// The agents_md check's candidates, in its lookup order.
const MAIN_FILES = ["AGENTS.md", "CLAUDE.md", "AGENT.md", ".claude/CLAUDE.md", ".claude/AGENTS.md"];

/** The other agent-file checks. `name` is what a repo page lists as absent, `label` every form the check accepts, `key` the adoption series' field. */
export const OTHER_FILES = [
  { signalId: "gemini_md", key: "geminiMd", name: "GEMINI.md", label: "GEMINI.md" },
  { signalId: "cursor_rules", key: "cursorRules", name: ".cursor/rules", label: ".cursor/rules or .cursorrules" },
  { signalId: "openhands_setup", key: "openhandsSetup", name: ".openhands/setup.sh", label: ".openhands/setup.sh" },
  { signalId: "aider_conf", key: "aiderConf", name: ".aider.conf.yml", label: ".aider.conf.yml" },
  { signalId: "agent_skills", key: "agentSkills", name: ".agents/skills", label: ".agents/skills" },
] as const;

export const AGENT_FILE_SIGNAL_IDS: string[] = ["agents_md", ...OTHER_FILES.map((f) => f.signalId)];

const NUMBER = new Intl.NumberFormat("en-US");

/** Characters after trimming, as the check measured them; null when its detail has no count. */
export function fileLength(detail: string | null): number | null {
  // "(14688 chars)" is the older form, still in the rank.db snapshots the adoption series reads.
  const m = detail?.match(/\(([\d,]+) (?:characters|chars)\)/);
  return m ? Number(m[1].replaceAll(",", "")) : null;
}

function chars(detail: string): string | null {
  const n = fileLength(detail);
  return n == null ? null : `${NUMBER.format(n)} characters`;
}

function other(s: SignalResult): AgentFile | null {
  if (s.pass === 0 || !s.matchedPath) return null;
  if (s.id === "cursor_rules") {
    const mdc = /^(\d+) \.mdc files? in/.exec(s.detail);
    // The matched file can sit in a subfolder or in a subdirectory's own rules folder.
    const at = s.matchedPath.toLowerCase().indexOf(".cursor/rules");
    const path = at >= 0 ? s.matchedPath.slice(0, at + ".cursor/rules".length) : ".cursor/rules";
    return mdc
      ? { name: path, path, directory: true, note: `${mdc[1]} .mdc file${mdc[1] === "1" ? "" : "s"}` }
      : { name: s.matchedPath, path: s.matchedPath, directory: false, note: "the older form" };
  }
  if (s.id === "agent_skills") {
    const n = /^(\d+) skills?/.exec(s.detail)?.[1] ?? null;
    const path = s.matchedPath.split("/").slice(0, 2).join("/");
    return { name: path, path, directory: true, note: n && `${n} skill${n === "1" ? "" : "s"}` };
  }
  if (s.id === "aider_conf" && s.pass === 0.5) {
    return { name: s.matchedPath, path: s.matchedPath, directory: false, note: "sets no test or lint command" };
  }
  const note = s.pass < HAS_FILE_PASS ? "empty" : chars(s.detail);
  return { name: s.matchedPath, path: s.matchedPath, directory: false, note };
}

function missedAgents(byId: Map<string, SignalResult>): MissedAgents {
  const missed: MissedAgents = { none: [], little: [] };
  const main = byId.get("agents_md");
  if (!main || main.pass < HAS_FILE_PASS) return missed;

  for (const [id, pass] of Object.entries(main.byModel ?? {})) {
    if (pass >= main.pass) continue;
    if (id === "gemini-cli" && (byId.get("gemini_md")?.pass ?? 0) >= HAS_FILE_PASS) continue;
    if (pass < HAS_FILE_PASS) missed.none.push(id);
    else if (pass === HAS_FILE_PASS) missed.little.push(id);
  }
  return missed;
}

export function agentInstructions(signals: SignalResult[], share: AgentFileShare): AgentInstructionsData | null {
  const byId = new Map(signals.map((s) => [s.id, s]));
  const agentsMd = byId.get("agents_md");
  if (!agentsMd) return null;

  const matched = agentsMd.pass > 0 ? agentsMd.matchedPath : undefined;
  const at = matched ? MAIN_FILES.findIndex((f) => f.toLowerCase() === matched.toLowerCase()) : -1;

  const others: AgentFile[] = [];
  const absentOthers: string[] = [];
  for (const o of OTHER_FILES) {
    const s = byId.get(o.signalId);
    if (!s) continue;
    const found = other(s);
    if (found) others.push(found);
    else absentOthers.push(o.name);
  }

  return {
    main: matched
      ? {
          name: matched,
          path: matched,
          directory: false,
          note: chars(agentsMd.detail),
          state: agentsMd.pass < HAS_FILE_PASS ? "empty" : agentsMd.pass < 0.8 ? "thin" : "ok",
        }
      : null,
    absentMain: !matched ? MAIN_FILES : agentsMd.pass < HAS_FILE_PASS ? MAIN_FILES.slice(0, Math.max(at, 0)) : [],
    others,
    absentOthers,
    missed: missedAgents(byId),
    share,
  };
}
