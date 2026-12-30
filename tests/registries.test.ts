import { strict as assert } from "node:assert";
import { afterEach, describe, test } from "node:test";

import { normalizeToRepoUrl, resolvePackageToRepo } from "../lib/clients/registries";

const realFetch = globalThis.fetch;

function serve(body: unknown): void {
  globalThis.fetch = (async () => Response.json(body)) as unknown as typeof fetch;
}

const slug = (p: { host: string; owner: string; name: string } | "missing" | "unavailable" | null) =>
  p && typeof p !== "string" ? `${p.host}/${p.owner}/${p.name}` : p;

describe("normalizeToRepoUrl", () => {
  test("reads the URL forms package manifests use", () => {
    for (const raw of [
      "git+https://github.com/expressjs/express.git",
      "git://github.com/expressjs/express.git",
      "ssh://git@github.com/expressjs/express.git",
      "git@github.com:expressjs/express.git",
      "https://github.com/expressjs/express",
    ]) {
      assert.equal(slug(normalizeToRepoUrl(raw)), "github/expressjs/express", raw);
    }
  });

  test("anything but a string is no repo", () => {
    assert.equal(normalizeToRepoUrl({ url: "https://github.com/a/b" }), null);
    assert.equal(normalizeToRepoUrl(undefined), null);
  });
});

describe("resolvePackageToRepo", () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  test("npm: repository as a string or an object", async () => {
    serve({ repository: "git+https://github.com/a/b.git" });
    assert.equal(slug(await resolvePackageToRepo("npm", "b")), "github/a/b");
    serve({ repository: { type: "git", url: "git+https://github.com/a/c.git" } });
    assert.equal(slug(await resolvePackageToRepo("npm", "c")), "github/a/c");
  });

  test("a runaway answer is unavailable, not read whole", async () => {
    let sent = 0;
    const chunk = new Uint8Array(1024 * 1024).fill(32);
    const body = new ReadableStream({
      pull(c) {
        c.enqueue(chunk);
        if (++sent > 100) c.close();
      },
    });
    globalThis.fetch = (async () => new Response(body)) as unknown as typeof fetch;
    assert.equal(await resolvePackageToRepo("npm", "huge"), "unavailable");
    assert.ok(sent < 30, `read ${sent} MB`);
  });

  test("npm: the owner/name shorthand, with or without a host", async () => {
    for (const [url, want] of [
      ["vercel/next.js", "github/vercel/next.js"],
      ["github:a/b", "github/a/b"],
      ["gitlab:a/b", "gitlab/a/b"],
      ["bitbucket:a/b", "bitbucket/a/b"],
      ["gist:11081aaa281", null],
      ["../b", null],
    ] as const) {
      serve({ repository: { type: "git", url } });
      assert.equal(slug(await resolvePackageToRepo("npm", "x")), want, url);
    }
  });

  test("PyPI: the source link wins over a docs homepage, whatever its key's casing", async () => {
    serve({
      info: {
        home_page: "https://docs.example.com",
        project_urls: { Homepage: "https://example.com", "Source Code": "https://github.com/a/b" },
      },
    });
    assert.equal(slug(await resolvePackageToRepo("pypi", "b")), "github/a/b");
  });

  test("PyPI: falls back to any link that is a repo", async () => {
    serve({ info: { project_urls: { Tracker: "https://gitlab.com/g/sub/p/-/issues" } } });
    assert.equal(slug(await resolvePackageToRepo("pypi", "p")), "gitlab/g/sub/p");
  });

  test("PyPI: a sponsors link is not the repo", async () => {
    const Funding = "https://github.com/sponsors/a";
    serve({ info: { project_urls: { Funding, Repo: "https://github.com/a/b" } } });
    assert.equal(slug(await resolvePackageToRepo("pypi", "b")), "github/a/b");
    serve({ info: { project_urls: { Funding } } });
    assert.equal(await resolvePackageToRepo("pypi", "b"), null);
  });

  test("only a 404 says the package doesn't exist", async () => {
    globalThis.fetch = (async () => new Response("Not Found", { status: 404 })) as unknown as typeof fetch;
    for (const registry of ["npm", "pypi", "cargo"] as const) {
      assert.equal(await resolvePackageToRepo(registry, "no-such-pkg"), "missing", registry);
    }
    globalThis.fetch = (async () => new Response("", { status: 503 })) as unknown as typeof fetch;
    assert.equal(await resolvePackageToRepo("npm", "x"), "unavailable");
  });

  test("a malformed body resolves to nothing instead of throwing", async () => {
    serve({ crate: { repository: 42 } });
    assert.equal(await resolvePackageToRepo("cargo", "x"), null);
    serve([1, 2]);
    assert.equal(await resolvePackageToRepo("npm", "x"), null);
  });
});
