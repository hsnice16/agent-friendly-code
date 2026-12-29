import assert from "node:assert/strict";
import { after, describe, it } from "node:test";

import { SPONSOR_SLOTS } from "../lib/sponsors/config";
import { sponsorKv } from "../lib/sponsors/kv";
import { publicSlots } from "../lib/sponsors/slots";

// The production store, against a stubbed Upstash REST endpoint. Its own file:
// sponsorKv() caches the first store it builds for the life of the process.

const realFetch = globalThis.fetch;
after(() => {
  globalThis.fetch = realFetch;
});

let sent: { url: string; auth: string | null; command: unknown }[] = [];

function upstash(reply: (command: (string | number)[]) => unknown, status = 200) {
  sent = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const command = JSON.parse(String(init?.body));
    sent.push({ url: String(input), auth: new Headers(init?.headers).get("authorization"), command });
    return Response.json(reply(command), { status });
  }) as typeof fetch;
}

describe("sponsor store over Upstash REST", () => {
  it("refuses to fall back to memory on Vercel, where it would sell a slot and lose it", async () => {
    process.env.VERCEL = "1";
    try {
      assert.throws(() => sponsorKv(), /not configured/);
      // The public list still answers: with no store, nothing has been sold.
      assert.deepEqual(
        (await publicSlots()).map((s) => s.open),
        Array(SPONSOR_SLOTS).fill(true),
      );
    } finally {
      delete process.env.VERCEL;
    }
  });

  it("sends Redis commands with the token, and reads SET NX's null as taken", async () => {
    process.env.KV_REST_API_URL = "https://kv.example";
    process.env.KV_REST_API_TOKEN = "tok";
    const kv = sponsorKv();

    upstash(() => ({ result: "OK" }));
    assert.equal(await kv.set("k", "v", { nx: true, ex: 60 }), true);
    assert.deepEqual(sent, [
      { url: "https://kv.example", auth: "Bearer tok", command: ["SET", "k", "v", "NX", "EX", 60] },
    ]);

    upstash(() => ({ result: null }));
    assert.equal(await kv.set("k", "v", { nx: true }), false);

    upstash(() => ({ result: ["a", null] }));
    assert.deepEqual(await kv.mget(["x", "y"]), ["a", null]);
    assert.deepEqual(sent[0]?.command, ["MGET", "x", "y"]);
  });

  it("creates a counter with its expiry before counting", async () => {
    upstash((c) => ({ result: c[0] === "INCR" ? 2 : null }));
    assert.equal(await sponsorKv().incr("rate", 3600), 2);
    assert.deepEqual(
      sent.map((s) => s.command),
      [
        ["SET", "rate", "0", "EX", 3600, "NX"],
        ["INCR", "rate"],
      ],
    );
  });

  it("dates a counter that expired between the two calls", async () => {
    upstash(() => ({ result: 1 }));
    await sponsorKv().incr("rate", 3600);
    assert.deepEqual(sent.at(-1)?.command, ["EXPIRE", "rate", 3600]);
  });

  it("skips DEL with no keys, which Redis rejects", async () => {
    upstash(() => ({ result: 0 }));
    await sponsorKv().del();
    assert.equal(sent.length, 0);
  });

  it("treats any key that isn't live as test mode, as checkout does", async () => {
    process.env.DODO_PAYMENTS_API_KEY = "unprefixed";
    try {
      upstash(() => ({ result: null }));
      await sponsorKv().get("k");
      process.env.DODO_PAYMENTS_API_KEY = "dodo_live_x";
      await sponsorKv().get("k");
      assert.deepEqual(
        sent.map((s) => s.command),
        [
          ["GET", "test:k"],
          ["GET", "k"],
        ],
      );
    } finally {
      delete process.env.DODO_PAYMENTS_API_KEY;
    }
  });

  it("throws on an error reply or a failed request, so a webhook gets a 5xx and is retried", async () => {
    upstash(() => ({ error: "WRONGTYPE" }));
    await assert.rejects(sponsorKv().get("k"), /WRONGTYPE/);
    upstash(() => ({}), 500);
    await assert.rejects(sponsorKv().get("k"), /500/);
  });

  it("keeps test-mode records apart, so a preview sharing the store can't book a real slot", async () => {
    process.env.DODO_PAYMENTS_API_KEY = "dodo_test_x";
    try {
      upstash(() => ({ result: null }));
      const kv = sponsorKv();
      await kv.get("k");
      await kv.mget(["x", "y"]);
      await kv.del("x", "y");
      await kv.set("k", "v");
      await kv.incr("rate", 60);
      assert.deepEqual(
        sent.map((s) => s.command),
        [
          ["GET", "test:k"],
          ["MGET", "test:x", "test:y"],
          ["DEL", "test:x", "test:y"],
          ["SET", "test:k", "v"],
          ["SET", "test:rate", "0", "EX", 60, "NX"],
          ["INCR", "test:rate"],
        ],
      );
    } finally {
      delete process.env.DODO_PAYMENTS_API_KEY;
    }
  });
});
