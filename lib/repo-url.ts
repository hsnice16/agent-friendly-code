import type { Host } from "./constants/hosts";

export type RepoHost = Host;

export type ParsedRepo = {
  name: string;
  owner: string;
  host: RepoHost;
  cloneUrl: string;
  canonicalUrl: string;
};

// Every host limits a path segment to [\w.-]. Anything else, or a "." / ".."
// segment, would change the API and raw-file paths built from the parts.
const PATTERNS: Array<{ host: RepoHost; re: RegExp; base: string }> = [
  {
    host: "github",
    base: "https://github.com",
    re: /^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)(?:[/?#].*)?$/i,
  },
  {
    // Only "/-/" ends a GitLab project path: /a/b/c is project c in group a/b.
    host: "gitlab",
    base: "https://gitlab.com",
    re: /^(?:https?:\/\/)?(?:www\.)?gitlab\.com\/([\w.-]+(?:\/[\w.-]+)*?)\/([\w.-]+)(?:\/-\/.*|\/)?(?:[?#].*)?$/i,
  },
  {
    host: "bitbucket",
    base: "https://bitbucket.org",
    re: /^(?:https?:\/\/)?(?:www\.)?bitbucket\.org\/([\w.-]+)\/([\w.-]+)(?:[/?#].*)?$/i,
  },
];

// Package registries pass whatever a publisher wrote: past this, or across a line
// break, the GitLab pattern backtracks for seconds.
const MAX_URL_LENGTH = 500;

// github.com/sponsors/x and /orgs/x are GitHub's own pages, and packages list the first as a funding link.
const GITHUB_PAGES = /^(sponsors|orgs)$/i;

// The address "Copy SSH" gives: `git@github.com:owner/name.git`.
const SSH_RE = /^(?:ssh:\/\/)?git@([a-z.]+)[:/]/i;

const isDots = (segment: string) => /^\.+$/.test(segment);

export function parseRepoUrl(input: string): ParsedRepo | null {
  const trimmed = input.trim();
  if (trimmed.length > MAX_URL_LENGTH || /\s/.test(trimmed)) return null;

  const url = trimmed.replace(SSH_RE, "$1/");
  for (const p of PATTERNS) {
    const m = url.match(p.re);
    if (!m) continue;

    const owner = m[1];
    const name = m[2].replace(/\.git$/i, "");
    if (!name || isDots(name) || owner.split("/").some(isDots)) return null;
    if (p.host === "github" && GITHUB_PAGES.test(owner)) return null;

    return {
      name,
      owner,
      host: p.host,
      cloneUrl: `${p.base}/${owner}/${name}.git`,
      canonicalUrl: `${p.base}/${owner}/${name}`,
    };
  }
  return null;
}
