import { readdirSync, realpathSync } from "node:fs";
import { join } from "node:path";

import { createResolver, entryKind, isFileEntry, walkFind } from "./helpers";
import { foldersNamed } from "./nearby";
import type { Signal } from "./types";

const LABEL = "Skills (.agents/skills)";

// A skills folder holds `<name>/SKILL.md`; a `flat` one also takes a bare `<name>.md`,
// a `deep` one also groups skills in subfolders (`<team>/<name>/SKILL.md`).
type SkillDir = { dir: string; flat?: boolean; deep?: boolean };

const AGENTS: SkillDir = { dir: ".agents/skills" };

// Per agent, the project folders its docs say it loads skills from. An agent not
// listed loads none, and its weight for this check is 0.
export const SKILL_DIRS: Record<string, SkillDir[]> = {
  "claude-code": [{ dir: ".claude/skills" }],
  cursor: [".agents", ".cursor", ".claude", ".codex"].map((d) => ({ dir: `${d}/skills`, deep: true })),
  devin: [
    AGENTS,
    ...[".devin", ".github", ".claude", ".cognition", ".windsurf", ".cursor", ".codex", ".codeium", ".kiro"].map(
      (d) => ({ dir: `${d}/skills` }),
    ),
  ],
  "gpt-5-codex": [AGENTS],
  "kimi-cli": [
    { ...AGENTS, flat: true },
    { dir: ".kimi-code/skills", flat: true },
  ],
  "gemini-cli": [AGENTS, { dir: ".gemini/skills" }],
  openhands: [{ ...AGENTS, flat: true }, { dir: ".openhands/skills" }, { dir: ".openhands/microagents", flat: true }],
  pi: [
    { ...AGENTS, deep: true },
    { dir: ".pi/skills", deep: true },
  ],
};

const DEEP = 3;
const isSkillFile = (p: string) => /(^|\/)skill\.md$/i.test(p);

// Presence only: the live-score path materializes the tree without skill
// contents, so judging a SKILL.md by what it says would score a clone differently.
function countSkills(
  repo: string,
  { dir, flat, deep }: SkillDir,
  resolve: (rel: string) => string | null,
): { rel: string; first: string; n: number } | null {
  const rel = resolve(dir);
  if (!rel || entryKind(repo, join(repo, rel)) !== "dir") return null;

  let names: string[] = [];
  try {
    names = readdirSync(join(repo, rel)).sort();
  } catch {}

  const skills = names.flatMap((n) => {
    const nested = resolve(`${rel}/${n}/SKILL.md`);
    if (nested && isFileEntry(repo, join(repo, nested))) return [nested];
    const own = `${rel}/${n}`;
    return flat && /(?<!^readme)\.md$/i.test(n) && isFileEntry(repo, join(repo, own)) ? [own] : [];
  });

  if (deep && skills.length === 0)
    skills.push(...walkFind(join(repo, rel), isSkillFile, DEEP).map((s) => `${rel}/${s}`));

  return skills.length > 0 ? { rel, first: skills[0], n: skills.length } : null;
}

// Grok Build also loads the two folders its docs name from any subdirectory.
function inSubproject(repo: string, resolve: (rel: string) => string | null): boolean {
  return foldersNamed(repo, [".agents/skills", ".cursor/skills"]).some((dir) =>
    countSkills(repo, { dir, deep: true }, resolve),
  );
}

export const agentSkills: Signal = {
  label: LABEL,
  id: "agent_skills",
  description: "Task-specific instructions in `.agents/skills/<name>/SKILL.md`, which agents load when a task matches.",
  improveSuggestion:
    "Add `.agents/skills/<name>/SKILL.md` for the workflows an agent repeats here (running one test, cutting a release, adding a migration), each with a `name` and `description` in its frontmatter.",
  modelSuggestion: {
    "claude-code":
      "Add `.claude/skills/<name>/SKILL.md` for the workflows an agent repeats here (running one test, cutting a release, adding a migration): Claude Code doesn't read `.agents/skills/`.",
  },
  // The shared result is `.agents/skills`, the folder most agents read; each agent
  // is scored on the folders its own docs name.
  check: (repo) => {
    const resolve = createResolver(repo);
    const found = new Map<string, boolean>();
    const has = (d: SkillDir) => {
      const rel = resolve(d.dir);
      if (!rel || entryKind(repo, join(repo, rel)) !== "dir") return false;
      // By real path: repos link one agent's skills folder to another's.
      const key = `${realpathSync.native(join(repo, rel))}${d.flat ? " flat" : ""}${d.deep ? " deep" : ""}`;
      if (!found.has(key)) found.set(key, countSkills(repo, d, resolve) !== null);
      return found.get(key) === true;
    };

    const shared = countSkills(repo, AGENTS, resolve);
    const pass = shared ? 1 : 0;
    const byModel: Record<string, number> = {};
    for (const [id, dirs] of Object.entries(SKILL_DIRS)) {
      const own = dirs.some(has) || (id === "cursor" && inSubproject(repo, resolve)) ? 1 : 0;
      if (own !== pass) byModel[id] = own;
    }
    const extra = Object.keys(byModel).length > 0 ? { byModel } : {};

    if (!shared) {
      return { pass: 0, label: LABEL, id: "agent_skills", detail: "No .agents/skills/<name>/SKILL.md", ...extra };
    }
    return {
      pass: 1,
      label: LABEL,
      id: "agent_skills",
      matchedPath: shared.first,
      detail: `${shared.n} skill${shared.n === 1 ? "" : "s"} in ${shared.rel}/`,
      ...extra,
    };
  },
};
