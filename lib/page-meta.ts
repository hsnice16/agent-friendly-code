import type { Metadata } from "next";

import { SIGNALS } from "./scoring/signals";
import { MODELS } from "./scoring/weights";
import { PROMOTE_DAYS, PROMOTE_PRICE_USD, SLOT_DAYS, SPONSOR_PRICE_USD } from "./sponsors/config";
import { UNKNOWN_LANGUAGE } from "./utils/language";
import { fitDescription, pageTitle } from "./utils/page-title";
import { REPORT_PATH, REPORT_TITLE } from "./utils/report-path";
import { APP_NAME, DEFAULT_OG_IMAGE, OG_DEFAULTS, TWITTER_DEFAULTS } from "./version";

type Copy = { title: string; description: string; type: "website" | "article" };

// One table so tests/page-meta.test.ts can hold every static page to the
// search-result limits and to unique titles. Pages with data in their title
// (boards, hubs, checks, examples) build theirs where the data is.
export const PAGE_COPY = {
  "/about": {
    title: "About",
    description: `Who built ${APP_NAME}, why, how it is made and how repos are chosen. Independent, MIT-licensed, tied to no AI agent company.`,
    type: "article",
  },
  "/methodology": {
    title: "Scoring methodology",
    description:
      "How repos are scored: the checks, how much each AI agent weighs each one, the formula, and what we don't measure yet.",
    type: "article",
  },
  "/agents": {
    title: "Does Claude Code read AGENTS.md? Files each AI agent reads",
    description:
      "Claude Code reads AGENTS.md only without a CLAUDE.md. What Codex, Grok Build (formerly Cursor), Copilot, Gemini CLI and other agents read, per their docs.",
    type: "article",
  },
  "/guide": {
    title: "Agent-friendly codebase best practices: make a repo AI-ready",
    description:
      "Best practices for an AI-ready, agent-friendly codebase that Claude Code, Codex and Grok Build work well in: AGENTS.md, tests, CI, setup, with pass rates.",
    type: "article",
  },
  "/check": {
    title: `Agent-ready codebase checklist: ${SIGNALS.length} checks, pass rates`,
    description: fitDescription(
      `What makes a codebase ready for AI coding agents: the ${SIGNALS.length} checks behind every score, from AGENTS.md to tests, CI and dev setup.`,
      "How many popular repos pass each.",
    ),
    type: "website",
  },
  "/score": {
    title: "Is your repo ready for AI coding agents? Free check",
    description:
      "Is your repo ready for AI coding agents? Paste a GitHub link for a score per agent, the agent it suits best and what to fix first. Free, no signup.",
    type: "website",
  },
  "/agents-md-generator": {
    title: "AGENTS.md generator: free, from your GitHub repo",
    description:
      "Free AGENTS.md generator: paste a public GitHub repo URL for a starter AGENTS.md from its files, plus a CLAUDE.md import and Gemini CLI setting. No signup.",
    type: "website",
  },
  "/language": {
    title: "Agent-friendly repos by language",
    description:
      "The leaderboard by programming language: TypeScript, Python, Rust, Go, Java and more, each ranked for AI coding agents like Claude Code and Grok Build.",
    type: "website",
  },
  "/topics": {
    title: "Agent-friendly repos by topic",
    description:
      "The leaderboard by topic: AI, CLI tools, databases, React and more, each ranked for AI coding agents like Claude Code and Grok Build.",
    type: "website",
  },
  "/changelog": {
    title: "Changelog",
    description: `What each release of ${APP_NAME} shipped: user-facing changes, newest first, since the first public release.`,
    type: "article",
  },
  "/roadmap": {
    title: "Roadmap",
    description:
      "What's next for Agent Friendly Code: maintainers claiming or opting out their repo, packages at scale, many more GitHub repos, and weights from real tests.",
    type: "article",
  },
  "/privacy": {
    title: "Privacy policy",
    description: `How ${APP_NAME} handles visitor data: what we collect and don't, the third-party services we embed, and how to contact us about your data.`,
    type: "article",
  },
  "/advertise": {
    title: `Advertise: sponsor slots, $${SPONSOR_PRICE_USD} for ${SLOT_DAYS} days`,
    description: `Your logo and link on every page of ${APP_NAME}: $${SPONSOR_PRICE_USD} for ${SLOT_DAYS} days, live in minutes. Sponsorship never affects scores.`,
    type: "website",
  },
  "/promote": {
    title: `Promote your repo: top of the leaderboards, $${PROMOTE_PRICE_USD} for ${PROMOTE_DAYS} days`,
    description: `Pin a public repo to the top of the ${APP_NAME} leaderboards for ${PROMOTE_DAYS} days, tagged Promoted, with its real rank and score. $${PROMOTE_PRICE_USD}, once.`,
    type: "website",
  },
  "/terms": {
    title: "Terms of use",
    description: `Terms of use for ${APP_NAME}: what the Service is, how you may use it, the limits of its scoring data, and the operator's disclaimers.`,
    type: "article",
  },
  "/package": {
    title: "npm, PyPI and Cargo package checker",
    description: "Look up an npm, PyPI or Cargo package to see how ready its source repo is for AI coding agents.",
    type: "website",
  },
  "/skill": {
    title: "Agent Skill: score the repo you're in",
    description: `An agent skill that scores the repo you're in for ${MODELS.length} coding agents, names the one it is best set up for, and suggests a model class. Runs locally.`,
    type: "article",
  },
  "/action": {
    title: "GitHub Action: AI agent readiness check on every PR",
    description:
      "A GitHub Action that checks AI agent readiness on every pull request and comments how it moves each coding agent's score. Runs only in your CI.",
    type: "article",
  },
  [REPORT_PATH]: {
    title: `${REPORT_TITLE} in open source`,
    description:
      "How many popular open source repos have an AGENTS.md or CLAUDE.md, from snapshots on most days since April 2026: the trend, by language, and a CSV to cite.",
    type: "article",
  },
} as const satisfies Record<string, Copy>;

type StaticPath = keyof typeof PAGE_COPY;

type Image = { url: string; width: number; height: number; alt: string };

export function staticPageMetadata(path: StaticPath, image: Image = DEFAULT_OG_IMAGE): Metadata {
  const { title, description, type } = PAGE_COPY[path];
  return {
    title: pageTitle(title),
    description,
    alternates: { canonical: path },
    twitter: { ...TWITTER_DEFAULTS, images: [image], title, description },
    openGraph: { ...OG_DEFAULTS, images: [image], title, description, url: path, type },
  };
}

// Not in PAGE_COPY: the page sits under the dynamic /check/[slug] segment.
export const AGENTS_VS_CLAUDE_MD = {
  title: "AGENTS.md vs CLAUDE.md: which one should you use?",
  description:
    "Use AGENTS.md, plus a CLAUDE.md that imports it for Claude Code. Which agents read each file, symlink vs @AGENTS.md import, and what popular repos do.",
} as const;

export const OTHER_LANGUAGES_TITLE = "Agent-friendly repos in other languages";

/** Names the largest of the small languages, so the snippet says what the page holds. */
export function otherLanguagesDescription(groups: { slug: string; label: string; rows: unknown[] }[]): string {
  const repos = groups.reduce((n, g) => n + g.rows.length, 0);
  const named = groups.filter((g) => g.slug !== UNKNOWN_LANGUAGE.slug).map((g) => g.label);
  return fitDescription(
    `${repos} repos in languages too small for their own hub, or with no detected language, ranked for AI coding agents.`,
    ...(named.length > 0 ? [`Includes ${named.slice(0, 3).join(", ")} and more.`] : []),
  );
}
