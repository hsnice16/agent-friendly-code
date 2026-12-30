import { HOST_DOMAINS, USER_AGENT } from "../constants/hosts";
import { readCapped } from "../live-score/http";
import { type ParsedRepo, parseRepoUrl, type RepoHost } from "../repo-url";
import { obj, str } from "../utils/json";

export type Registry = "npm" | "pypi" | "cargo";
export const REGISTRIES: Registry[] = ["npm", "pypi", "cargo"];

// An unauthenticated GET waits on this call, so it must not hang the request.
const REGISTRY_TIMEOUT_MS = 10_000;

// PyPI's project_urls keys are free text. These name the repo most often;
// any other link that parses as a repo is the fallback.
const PYPI_REPO_KEYS = ["source", "source code", "repository", "code", "github", "homepage"];

export function isRegistry(v: string | undefined): v is Registry {
  return !!v && (REGISTRIES as string[]).includes(v);
}

export function normalizeToRepoUrl(raw: unknown): ParsedRepo | null {
  if (typeof raw !== "string") {
    return null;
  }

  const cleaned = raw
    .trim()
    .replace(/^git\+/, "")
    .replace(/^git:\/\//, "https://");

  return parseRepoUrl(cleaned);
}

// npm serves the `owner/name` shorthand as published; with no host named it means GitHub.
const NPM_SHORTHAND = /^(?:(github|gitlab|bitbucket):)?([\w.-]+\/[\w.-]+)$/;

function npmRepo(raw: unknown): ParsedRepo | null {
  const short = typeof raw === "string" ? NPM_SHORTHAND.exec(raw.trim()) : null;
  if (!short) return normalizeToRepoUrl(raw);
  const host = (short[1] ?? "github") as RepoHost;
  return parseRepoUrl(`https://${HOST_DOMAINS[host]}/${short[2]}`);
}

function pypiRepo(info: Record<string, unknown>): ParsedRepo | null {
  const urls = Object.entries(obj(info.project_urls)).map(([k, v]) => [k.toLowerCase(), v] as const);
  const named = PYPI_REPO_KEYS.flatMap((key) => urls.filter(([k]) => k === key).map(([, v]) => v));
  for (const candidate of [...named, ...urls.map(([, v]) => v), info.home_page]) {
    const parsed = normalizeToRepoUrl(candidate);
    if (parsed) return parsed;
  }
  return null;
}

class PackageMissing extends Error {}

// Package owners write most of the answer; the largest real ones are a few megabytes.
const MAX_REGISTRY_BYTES = 20 * 1024 * 1024;

async function getJson(url: string): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(REGISTRY_TIMEOUT_MS),
  });
  // Only a 404 says the package doesn't exist; a 5xx or rate limit says nothing about it.
  if (res.status === 404) throw new PackageMissing();
  if (!res.ok) throw new Error(`registry answered ${res.status}`);
  const body = await readCapped(res, MAX_REGISTRY_BYTES);
  if (body.length === MAX_REGISTRY_BYTES) throw new Error("registry answer too large");
  return obj(JSON.parse(new TextDecoder().decode(body)));
}

/** `"missing"`: no such package. `"unavailable"`: the registry didn't answer. Null: it lists no repo we can read. */
export async function resolvePackageToRepo(
  registry: Registry,
  name: string,
): Promise<ParsedRepo | "missing" | "unavailable" | null> {
  try {
    const pkg = encodeURIComponent(name);

    if (registry === "npm") {
      // The latest version's manifest: the full document carries every version and can run to megabytes.
      const j = await getJson(`https://registry.npmjs.org/${pkg}/latest`);
      return npmRepo(str(j.repository) ?? obj(j.repository).url);
    }

    if (registry === "pypi") {
      const j = await getJson(`https://pypi.org/pypi/${pkg}/json`);
      return pypiRepo(obj(j.info));
    }

    if (registry === "cargo") {
      const j = await getJson(`https://crates.io/api/v1/crates/${pkg}`);
      return normalizeToRepoUrl(obj(j.crate).repository);
    }
  } catch (e) {
    return e instanceof PackageMissing ? "missing" : "unavailable";
  }

  return null;
}
