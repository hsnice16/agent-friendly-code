import "./load-env";

import { existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { detectBadgeEmbed } from "../lib/badge-adoption";
import { shallowClone } from "../lib/clients/git";
import { fetchRepoMetaOrPrivate, parseRepoUrl } from "../lib/clients/github";
import { saveScoredRepo } from "../lib/db";
import { findLeaks } from "../lib/db-leaks";
import { scoreRepo } from "../lib/scoring/scorer";
import { PRIVATE_EXIT_CODE } from "../lib/seeds";

// Outside the project on purpose. A clone inside it is part of the Next.js
// module graph: one repo with a symlink loop (stripe/ai has one) fails
// `next build` with a Turbopack panic that names none of this.
const CLONE_ROOT = join(tmpdir(), "afc-clones");

async function scoreCommand(target: string): Promise<void> {
  const startedAt = Date.now();

  // Set only for a clone we made. A local-path target is the caller's own
  // directory and must never be swept.
  let cloned: string | null = null;

  let url = "";
  let name = "";
  let owner = "";
  let host = "local";
  let repoPath: string;
  let stars: number | undefined;
  let defaultBranch: string | undefined;
  let language: string | null | undefined;
  let about: { description: string | null; topics: string[] } | undefined;

  if (existsSync(target) && statSync(target).isDirectory()) {
    repoPath = target;

    const parts = target.split("/").filter(Boolean);
    name = parts[parts.length - 1] || "local";

    owner = "local";
    url = `local:${target}`;
  } else {
    const parsed = parseRepoUrl(target);

    if (!parsed) {
      throw new Error(`Could not parse repo URL: ${target}`);
    }

    host = parsed.host;
    name = parsed.name;
    owner = parsed.owner;
    url = parsed.canonicalUrl;

    // A token that can read private repos would otherwise score and publish them.
    const meta = await fetchRepoMetaOrPrivate(parsed);
    if (meta === "private") {
      console.log(`[skip] ${url} is private — not scored or saved`);
      process.exitCode = PRIVATE_EXIT_CODE;
      return;
    }
    // 404 is also how GitHub answers for a private repo the token can't see.
    if (!meta) throw new Error(`Could not confirm ${url} is public`);

    mkdirSync(CLONE_ROOT, { recursive: true });

    repoPath = join(CLONE_ROOT, `${parsed.host}__${parsed.owner.replace(/\//g, "_")}__${parsed.name}`);

    console.log(`[clone] ${parsed.cloneUrl} → ${repoPath}`);
    cloned = repoPath;
    try {
      await shallowClone(parsed.cloneUrl, repoPath);
    } catch (err) {
      rmSync(repoPath, { recursive: true, force: true });
      throw err;
    }

    defaultBranch = meta.defaultBranch;
    stars = meta.stars;
    language = meta.language;
    about = { description: meta.description, topics: meta.topics };
  }

  console.log(`[score] scanning ${repoPath}`);

  let result: ReturnType<typeof scoreRepo>;
  let badgeEmbedded: boolean;

  try {
    result = scoreRepo(repoPath);
    badgeEmbedded = detectBadgeEmbed(repoPath, `${host}/${owner}/${name}`);
  } finally {
    // `bun run seed` scores hundreds of repos in one pass; keeping every tree would
    // put tens of gigabytes under CLONE_ROOT and eventually fill the disk.
    if (cloned) rmSync(cloned, { recursive: true, force: true });
  }

  // A local path is not a public repo: its row would list on the board and
  // write the caller's absolute path into the committed database.
  if (host !== "local") {
    // Checked per repo: a folder called `Users` would otherwise fail the whole file's
    // check, and no repo's new score would be published.
    const stored = [
      about?.description,
      ...(about?.topics ?? []),
      ...result.signals.flatMap((s) => [s.detail, s.matchedPath]),
    ];
    const leak = findLeaks(Buffer.from(stored.filter(Boolean).join("\n")))[0];
    if (leak) throw new Error(`${url} not saved: its data reads as a ${leak.label} (${leak.match})`);

    saveScoredRepo({
      url,
      host,
      name,
      owner,
      badgeEmbedded,
      stars: stars ?? null,
      overall: result.overall,
      signals: result.signals,
      language: language ?? null,
      modelScores: result.modelScores,
      defaultBranch: defaultBranch ?? null,
      about,
    });
  }

  console.log(`\n═══ ${owner}/${name} ═══`);
  console.log(`Overall: ${result.overall.toFixed(1)} / 100`);
  console.log("Per-agent:");

  for (const m of result.modelScores) {
    console.log(`  ${m.modelLabel.padEnd(14)}  ${m.score.toFixed(1)}`);
  }

  console.log("\nSignals:");
  for (const s of result.signals) {
    const mark = s.pass >= 1 ? "✔" : s.pass > 0 ? "~" : "✗";
    // A file name can hold a newline, and CI reads a line starting "::" as a command.
    console.log(`  ${mark} ${s.label.padEnd(28)} ${s.detail.replace(/\p{Cc}/gu, "?")}`);
  }

  console.log(
    `\n(scored in ${((Date.now() - startedAt) / 1000).toFixed(1)}s${host === "local" ? "; local path, not saved" : ""})`,
  );
}

const [, , cmd, arg] = process.argv;

if (cmd === "score" && arg) {
  scoreCommand(arg).catch((err) => {
    console.error(err);
    process.exit(1);
  });
} else {
  console.error("Usage: bun run score <github|gitlab|bitbucket url|local-path>");

  process.exit(1);
}
