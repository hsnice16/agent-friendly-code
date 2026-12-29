// Seeds rot silently: repos get archived, renamed, turned into forks, or replaced
// by a mirror. None of that errors during scoring; the score just describes the
// wrong thing.

import "./load-env";

import { writeFileSync } from "node:fs";

import { type ParsedRepo, parseRepoUrl } from "../lib/clients/github";
import { USER_AGENT } from "../lib/constants/hosts";
import { listScoreTimes } from "../lib/db";
import {
  bitbucketFlags,
  type Finding,
  type Flag,
  formatFinding,
  freshnessFindings,
  githubFlags,
  gitlabFlags,
  localFindings,
  partitionAccepted,
} from "../lib/seeds";
import { isRateLimited } from "./github-rate-limit";
import { SEEDS } from "./seed-list";

const UA = { "User-Agent": USER_AGENT };
const FETCH_TIMEOUT_MS = 15_000;

// A rejected token would otherwise be reported once per repo. Drop it on the
// first 401 and keep going unauthenticated — slower, but it still answers.
let githubToken = process.env.GITHUB_TOKEN;

// One blip would otherwise open an issue naming a healthy repo.
async function get(url: string, headers: Record<string, string>): Promise<Response | null> {
  for (const wait of [2_000, 0]) {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) }).catch(() => null);
    if (res && res.status !== 429 && res.status < 500) return res;
    // GitHub's 429 ends its checks; a retry would only spend more quota.
    if (res?.status === 429 && url.startsWith("https://api.github.com/")) return res;
    if (wait) await new Promise((r) => setTimeout(r, wait));
  }
  return null;
}

type Checked = Flag[] | "rate-limited" | "unreachable";

async function body(res: Response): Promise<unknown> {
  return res.ok ? res.json() : null;
}

async function checkGithub(p: ParsedRepo): Promise<Checked> {
  const headers: Record<string, string> = { ...UA, Accept: "application/vnd.github+json" };
  if (githubToken) headers.Authorization = `Bearer ${githubToken}`;

  const res = await get(`https://api.github.com/repos/${p.owner}/${p.name}`, headers);
  if (!res) return "unreachable";
  if (res.status === 401 && githubToken) {
    console.warn("  ! GITHUB_TOKEN rejected (401) — continuing unauthenticated at 60 req/hr.");
    githubToken = undefined;
    return checkGithub(p);
  }
  // GitHub says "slow down" with either; a 403 can also be one blocked repo, and that must not stop the run.
  if (res.status === 429 || (res.status === 403 && (await isRateLimited(res)))) return "rate-limited";

  return githubFlags(p, res.status, await body(res));
}

async function checkGitlab(p: ParsedRepo): Promise<Checked> {
  const headers: Record<string, string> = { ...UA };
  if (process.env.GITLAB_TOKEN) headers.Authorization = `Bearer ${process.env.GITLAB_TOKEN}`;

  const slug = encodeURIComponent(`${p.owner}/${p.name}`);
  const res = await get(`https://gitlab.com/api/v4/projects/${slug}`, headers);
  if (!res) return "unreachable";
  return gitlabFlags(p, res.status, await body(res));
}

async function checkBitbucket(p: ParsedRepo): Promise<Checked> {
  const res = await get(`https://api.bitbucket.org/2.0/repositories/${p.owner}/${p.name}`, UA);
  if (!res) return "unreachable";
  return bitbucketFlags(p, res.status, await body(res));
}

async function remoteFindings(): Promise<{ findings: Finding[]; checked: number; skipped: number }> {
  const findings: Finding[] = [];
  let checked = 0;
  let skipped = 0;
  let githubExhausted = false;

  for (const s of SEEDS) {
    const p = parseRepoUrl(s.url);
    if (!p) continue;

    // Once the budget is gone every further call is a guaranteed miss; stop
    // spending them so the run still finishes and reports what it did cover.
    if (p.host === "github" && githubExhausted) {
      skipped++;
      continue;
    }

    let flags: Checked = [];
    if (p.host === "github") flags = await checkGithub(p);
    else if (p.host === "gitlab") flags = await checkGitlab(p);
    else if (p.host === "bitbucket") flags = await checkBitbucket(p);

    if (flags === "rate-limited" || flags === "unreachable") {
      if (flags === "rate-limited") githubExhausted = true;
      skipped++;
      continue;
    }

    checked++;
    findings.push(...flags.map((f) => ({ url: s.url, ...f })));
  }

  return { findings, checked, skipped };
}

function report(open: Finding[], accepted: Finding[], skipped: number): string {
  const lines = [
    `${open.length} seed finding(s) need a decision. For each: fix the entry in \`scripts/seed-list.ts\` (a rename keeps the old URL in \`was\`), remove the seed, or add the finding's kind to the seed's \`accept\`. CONTRIBUTING.md has the steps.`,
    "",
    ...open.map((f) => `- [ ] ${formatFinding(f)}`),
  ];

  if (accepted.length > 0)
    lines.push("", "Accepted in the seed list:", "", ...accepted.map((f) => `- ${formatFinding(f)}`));
  if (skipped > 0) lines.push("", `${skipped} repo(s) were not checked — the host API was down or out of quota.`);

  return `${lines.join("\n")}\n`;
}

async function main(): Promise<void> {
  const reportAt = process.argv.indexOf("--report");
  const reportPath = reportAt > -1 ? process.argv[reportAt + 1] : undefined;

  const local = [...localFindings(SEEDS), ...freshnessFindings(SEEDS, listScoreTimes(), Math.floor(Date.now() / 1000))];
  const remote = await remoteFindings();
  const { open, accepted } = partitionAccepted(SEEDS, [...local, ...remote.findings]);

  console.log(`${SEEDS.length} seeds — ${remote.checked} checked remotely, ${remote.skipped} skipped.`);
  console.log(`\n${open.length} finding(s):`);
  for (const f of open) console.log(`  ✗ ${formatFinding(f)}`);

  if (accepted.length > 0) {
    console.log(`\n${accepted.length} accepted:`);
    for (const f of accepted) console.log(`  · ${formatFinding(f)}`);
  }

  if (remote.skipped > 0) {
    console.log(
      `\n${remote.skipped} repo(s) unchecked — the host was down, or GITHUB_TOKEN in .env is missing or spent. Re-run.`,
    );
  }

  if (reportPath) writeFileSync(reportPath, report(open, accepted, remote.skipped));

  // A partial run proves nothing: exiting 0 would close the issue as clean, and
  // exiting 1 would overwrite it with a shorter list.
  if (remote.skipped > 0) process.exit(2);

  process.exit(open.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  // Distinct from "findings": the workflow must not file an issue for a crash.
  process.exit(2);
});
