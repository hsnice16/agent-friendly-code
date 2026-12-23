import assert from "node:assert/strict";
import { describe, it } from "node:test";

import config from "../next.config";

async function sitewideHeaders(): Promise<Map<string, string>> {
  const env = process.env as Record<string, string | undefined>;
  const before = env.NODE_ENV;
  env.NODE_ENV = "production";
  try {
    const rules = (await config.headers?.()) ?? [];
    const rule = rules.find((r) => r.source === "/:path*" && !r.has);
    return new Map((rule?.headers ?? []).map((h) => [h.key, h.value]));
  } finally {
    env.NODE_ENV = before;
  }
}

describe("security headers", () => {
  it("sends a CSP without eval, framing or plugins in production", async () => {
    const csp = (await sitewideHeaders()).get("Content-Security-Policy") ?? "";
    assert.doesNotMatch(csp, /unsafe-eval/);
    for (const d of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]) {
      assert.ok(csp.includes(d), d);
    }
  });

  // A script host missing here fails only in production, silently: the tag never loads.
  it("lets the analytics tags load", async () => {
    const scriptSrc = (await sitewideHeaders()).get("Content-Security-Policy")?.match(/script-src ([^;]+)/)?.[1] ?? "";
    for (const host of ["https://*.googletagmanager.com", "https://www.clarity.ms", "https://scripts.clarity.ms"]) {
      assert.ok(scriptSrc.split(" ").includes(host), host);
    }
  });

  // Next applies every matching rule in order, the last value winning, over what the route set.
  it("sandboxes uploaded logos after the site-wide policy", async () => {
    const rules = (await config.headers?.()) ?? [];
    const logo = rules.findIndex((r) => r.source === "/api/sponsors/logo/:id");
    assert.ok(logo > rules.findIndex((r) => r.source === "/:path*" && !r.has));
    assert.deepEqual(rules[logo].headers, [{ key: "Content-Security-Policy", value: "default-src 'none'; sandbox" }]);
  });

  it("refuses framing and MIME sniffing everywhere", async () => {
    const h = await sitewideHeaders();
    assert.equal(h.get("X-Frame-Options"), "DENY");
    assert.equal(h.get("X-Content-Type-Options"), "nosniff");
    assert.match(h.get("Strict-Transport-Security") ?? "", /max-age=\d{8,}/);
  });
});
