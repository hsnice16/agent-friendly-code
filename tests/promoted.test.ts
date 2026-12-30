import "./_next-cache";

import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, it } from "node:test";
import { POST as checkout } from "../app/api/promoted/checkout/route";
import { GET as cachedList } from "../app/api/promoted/route";
import { POST as webhook } from "../app/api/sponsors/webhook/route";
import { signBooking } from "../lib/sponsors/dodo";
import { resetMemoryKv, sponsorKv } from "../lib/sponsors/kv";
import { promoteTarget } from "../lib/sponsors/promote-target";
import { activatePromotion, type PublicPromotion, publicPromotions, savePending } from "../lib/sponsors/promoted";
import { REPO_URL } from "../lib/version";
import { cacheStore } from "./_next-cache";

// Through the real route handlers against the bundled board; only Dodo's API is stubbed.

// Each read here follows a store change the 60-second cache would hide.
const list = () => {
  cacheStore.clear();
  return cachedList();
};

const SECRET_RAW = "promote-test-secret-of-32-bytes!";
const DAY = 24 * 60 * 60 * 1000;
const realFetch = globalThis.fetch;
let visitor = 0;
let paidCurrency = "USD";
let paidCents = 1000;
let paidProduct = "pdt_promote";
let dodoCalls: { url: string; body: { metadata?: Record<string, string>; product_cart?: { product_id: string }[] } }[] =
  [];

beforeEach(() => {
  resetMemoryKv();
  paidProduct = "pdt_promote";
  paidCurrency = "USD";
  paidCents = 1000;
  process.env.DODO_PAYMENTS_API_KEY = "dodo_test_x";
  process.env.DODO_SPONSOR_PRODUCT_ID = "pdt_slot";
  process.env.DODO_PROMOTE_PRODUCT_ID = "pdt_promote";
  process.env.DODO_WEBHOOK_SECRET = `whsec_${Buffer.from(SECRET_RAW).toString("base64")}`;
  dodoCalls = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    dodoCalls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : {} });
    if (url.endsWith("/checkouts"))
      return Response.json({ checkout_url: "https://test.checkout.dodopayments.com/s/1" });
    if (url.includes("/payments/"))
      return Response.json({
        product_cart: [{ product_id: paidProduct, quantity: 1 }],
        currency: paidCurrency,
        total_amount: paidCents,
      });
    return Response.json({});
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

function form(repo: string) {
  const fd = new FormData();
  fd.set("repo", repo);
  return new Request("https://agentfriendlycode.com/api/promoted/checkout", {
    method: "POST",
    body: fd,
    headers: { "x-real-ip": `10.1.0.${++visitor}` },
  });
}

function signed(event: unknown) {
  const body = JSON.stringify(event);
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = createHmac("sha256", Buffer.from(SECRET_RAW)).update(`msg_${ts}.${ts}.${body}`).digest("base64");
  return new Request("https://agentfriendlycode.com/api/sponsors/webhook", {
    method: "POST",
    headers: { "webhook-id": `msg_${ts}`, "webhook-timestamp": ts, "webhook-signature": `v1,${sig}` },
    body,
  });
}

const paid = (payment: string, promoId: string) =>
  webhook(
    signed({
      type: "payment.succeeded",
      data: {
        payment_id: payment,
        metadata: { promo_id: promoId, booking_sig: signBooking(process.env.DODO_WEBHOOK_SECRET as string, promoId) },
      },
    }),
  );

async function shown(): Promise<PublicPromotion[]> {
  return (await list()).json();
}

/** Opens a checkout for this site's own repo, which is on the bundled board. */
async function book(repo = REPO_URL): Promise<string> {
  const res = await checkout(form(repo));
  assert.equal(res.status, 200, JSON.stringify(await res.clone().json()));
  const call = dodoCalls.findLast((c) => c.url.endsWith("/checkouts"));
  assert.equal(call?.body.product_cart?.[0]?.product_id, "pdt_promote");
  return call?.body.metadata?.promo_id as string;
}

describe("repo promotions", () => {
  it("shows this site's own repo, marked as ours, while none is sold", async () => {
    const rows = await shown();
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.house, true);
    assert.match(rows[0]?.path ?? "", /^\/repo\/github\/hsnice16\/agent-friendly-code$/);
  });

  it("brings the repo back from checkout, so a declined buyer needn't paste it again", async () => {
    await book();
    const body = dodoCalls.findLast((c) => c.url.endsWith("/checkouts"))?.body as { return_url?: string };
    const back = new URL(String(body.return_url));
    assert.equal(back.pathname, "/promote");
    assert.equal(back.searchParams.get("promote"), "done");
    assert.equal(back.searchParams.get("repo"), REPO_URL);
  });

  it("goes live on a signed payment with the board's scores, and replaces the house row", async () => {
    const id = await book();
    assert.equal((await shown())[0]?.house, true, "nothing shows before payment");
    assert.equal((await paid("pay_1", id)).status, 204);
    const rows = await shown();
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.house, undefined);
    assert.ok(rows[0]?.scores.overall > 0);
    assert.ok(Object.keys(rows[0]?.scores.models ?? {}).length > 1, "per-agent scores for agent boards");
  });

  it("is safe to deliver twice and stores no buyer details", async () => {
    const id = await book();
    await paid("pay_1", id);
    await paid("pay_1", id);
    assert.equal((await publicPromotions()).length, 1);
    const raw = JSON.stringify(await sponsorKv().get(`promo:live:${id}`));
    assert.ok(!raw.includes("@"), "no email");
  });

  it("takes a promotion down when its payment is refunded, even if the refund arrives first", async () => {
    const id = await book();
    await paid("pay_1", id);
    await webhook(signed({ type: "refund.succeeded", data: { payment_id: "pay_1" } }));
    assert.equal((await shown())[0]?.house, true);

    const early = await book();
    await webhook(signed({ type: "refund.succeeded", data: { payment_id: "pay_2" } }));
    await paid("pay_2", early);
    assert.equal((await shown())[0]?.house, true);
  });

  it("refunds a different product paid with a promotion's id, and never shows it", async () => {
    const id = await book();
    paidProduct = "pdt_other";
    assert.equal((await paid("pay_wrong", id)).status, 204);
    assert.ok((await shown())[0]?.house, "still only the house row");
    assert.ok(dodoCalls.some((c) => c.url.endsWith("/refunds")));
  });

  it("refunds a payment whose checkout expired before it arrived", async () => {
    assert.equal((await paid("pay_9", "00000000-0000-4000-8000-000000000000")).status, 204);
    assert.ok(dodoCalls.some((c) => c.url.endsWith("/refunds")));
  });

  it("sells any number, shows each repo once, and drops ended ones", async () => {
    const target = {
      host: "github",
      owner: "a",
      name: "b",
      stars: 1,
      description: "What it does",
      url: "https://github.com/a/b",
      path: "/score/github/a/b",
      ranks: {},
    };
    const scores = { overall: 50, models: {} };
    await savePending({ id: "p1", ...target, scores });
    await savePending({ id: "p2", ...target, owner: "A", scores });
    await savePending({ id: "p3", ...target, name: "c", scores });
    await activatePromotion("p1", "x1");
    await activatePromotion("p2", "x2");
    await activatePromotion("p3", "x3");
    assert.equal((await publicPromotions()).length, 2, "a/b and A/b are one repo");

    const ended = {
      ...JSON.parse((await sponsorKv().get("promo:live:p3")) as string),
      paidThrough: new Date(Date.now() - DAY).toISOString(),
    };
    await sponsorKv().set("promo:live:p3", JSON.stringify(ended));
    assert.equal((await publicPromotions()).length, 1);
    assert.ok(!(await sponsorKv().smembers("promo:index")).includes("p3"));
  });

  it("starts a repeat purchase for a showing repo when the current run ends", async () => {
    const target = {
      host: "github",
      owner: "a",
      name: "b",
      stars: 1,
      description: "What it does",
      url: "https://github.com/a/b",
      path: "/score/github/a/b",
      ranks: {},
      scores: { overall: 50, models: {} },
    };
    await savePending({ id: "p1", ...target });
    await savePending({ id: "p2", ...target });
    await activatePromotion("p1", "x1");
    await activatePromotion("p2", "x2");
    const end = async (id: string) =>
      Date.parse(JSON.parse((await sponsorKv().get(`promo:live:${id}`)) as string).paidThrough);
    assert.ok(Math.abs((await end("p2")) - (await end("p1")) - 30 * DAY) < 60_000);
    assert.equal((await publicPromotions()).length, 1);
  });

  it("gives the days once when a retry follows a save that failed part-way", async (t) => {
    const id = await book();
    const kv = sponsorKv();
    const set = kv.set.bind(kv);
    const failing = t.mock.method(kv, "set", async (...args: Parameters<typeof set>) => {
      if (args[0] === "promo:payment:pay_1") throw new Error("store down");
      return set(...args);
    });
    assert.equal((await paid("pay_1", id)).status, 500);
    failing.mock.restore();
    assert.equal((await paid("pay_1", id)).status, 204);
    const record = JSON.parse((await kv.get(`promo:live:${id}`)) ?? "{}") as { paidThrough: string };
    assert.ok(Date.parse(record.paidThrough) - Date.now() <= 30 * DAY);
  });

  it("keeps a half-saved run's dates when another is bought before its retry", async (t) => {
    const [a, b] = [await book(), await book()];
    const kv = sponsorKv();
    const set = kv.set.bind(kv);
    const failing = t.mock.method(kv, "set", async (...args: Parameters<typeof set>) => {
      if (args[0] === "promo:payment:pay_a") throw new Error("store down");
      return set(...args);
    });
    assert.equal((await paid("pay_a", a)).status, 500);
    failing.mock.restore();
    assert.equal((await paid("pay_b", b)).status, 204);
    assert.equal((await paid("pay_a", a)).status, 204);
    const days = async (id: string) =>
      Math.round((Date.parse(JSON.parse((await kv.get(`promo:live:${id}`)) ?? "{}").paidThrough) - Date.now()) / DAY);
    assert.deepEqual([await days(a), await days(b)], [30, 60]);
  });

  it("activates a payment delivered twice at once only once", async () => {
    const id = await book();
    const [a, b] = await Promise.all([paid("pay_dup", id), paid("pay_dup", id)]);
    assert.ok([a.status, b.status].includes(204));
    assert.equal((await sponsorKv().smembers("promo:index")).length, 1);
  });

  it("refunding one run of an extended repo ends only that run", async () => {
    const target = {
      host: "github",
      owner: "a",
      name: "b",
      stars: 1,
      description: "What it does",
      url: "https://github.com/a/b",
      path: "/score/github/a/b",
      ranks: {},
      scores: { overall: 50, models: {} },
    };
    await savePending({ id: "r1", ...target });
    await savePending({ id: "r2", ...target });
    await activatePromotion("r1", "pay_y1");
    await activatePromotion("r2", "pay_y2");
    await webhook(signed({ type: "refund.succeeded", data: { payment_id: "pay_y1" } }));
    assert.equal(await sponsorKv().get("promo:live:r1"), null);
    assert.ok(await sponsorKv().get("promo:live:r2"));
    assert.equal((await publicPromotions()).length, 1);
  });

  it("refunds a second payment on a booking whose cleanup failed, and keeps the first run", async () => {
    const booking = {
      id: "z1",
      host: "github",
      owner: "a",
      name: "z",
      stars: null,
      description: null,
      url: "https://github.com/a/z",
      path: "/score/github/a/z",
      ranks: {},
      scores: { overall: 50, models: {} },
    };
    await savePending(booking);
    assert.equal(await activatePromotion("z1", "pay_z1"), "live");
    await savePending(booking);
    assert.equal(await activatePromotion("z1", "pay_z2"), "unknown");
    assert.match((await sponsorKv().get("promo:live:z1")) ?? "", /pay_z1/);
  });

  it("gives two payments for one repo activating at once back-to-back runs, never the same one", async () => {
    const target = {
      host: "github",
      owner: "c",
      name: "d",
      stars: 1,
      description: "What it does",
      url: "https://github.com/c/d",
      path: "/score/github/c/d",
      ranks: {},
      scores: { overall: 50, models: {} },
    };
    await savePending({ id: "q1", ...target });
    await savePending({ id: "q2", ...target });
    const results = await Promise.allSettled([activatePromotion("q1", "pay_q1"), activatePromotion("q2", "pay_q2")]);
    // One waits for the other (Dodo retries the 5xx), then starts after it.
    for (const id of ["q1", "q2"]) {
      if ((await sponsorKv().get(`promo:live:${id}`)) === null) await activatePromotion(id, `pay_${id}`);
    }
    assert.ok(results.some((r) => r.status === "fulfilled"));
    const ends = await Promise.all(
      ["q1", "q2"].map(async (id) => JSON.parse(String(await sponsorKv().get(`promo:live:${id}`))).paidThrough),
    );
    assert.notEqual(ends[0], ends[1]);
  });

  it("answers a store outage at checkout with a 503 the form can show", async () => {
    const kv = sponsorKv();
    const incr = kv.incr;
    kv.incr = async () => {
      throw new Error("store down");
    };
    try {
      const res = await checkout(form(REPO_URL));
      assert.equal(res.status, 503);
      assert.match((await res.json()).error, /unavailable/);
    } finally {
      kv.incr = incr;
    }
  });

  it("sells a renamed repo under its current name, with its board row", async () => {
    const own = new URL(REPO_URL).pathname.slice(1);
    const score = { overall: 42, stars: 3, description: null, modelScores: [] };
    const onBoard = await promoteTarget("https://github.com/someone/old-name-xyz", async () => ({
      ...score,
      fullName: own,
    }));
    assert.ok(!("error" in onBoard));
    assert.equal(onBoard.path, `/repo/github/${own}`);
    const off = await promoteTarget("https://github.com/someone/old-name-xyz", async () => ({
      ...score,
      fullName: "someone/new-name-xyz",
    }));
    assert.ok(!("error" in off));
    assert.deepEqual([off.name, off.url], ["new-name-xyz", "https://github.com/someone/new-name-xyz"]);
  });

  it("scores a repo off the board with Live Score, and links its Live Score page", async () => {
    const t = await promoteTarget("https://github.com/someone/not-on-the-board-xyz", async () => ({
      overall: 42,
      stars: 3,
      description: "What it does",
      modelScores: [{ modelId: "claude-code", score: 40 }],
    }));
    assert.ok(!("error" in t));
    assert.equal(t.path, "/score/github/someone/not-on-the-board-xyz");
    assert.equal(t.scores.models["claude-code"], 40);
    await savePending({ id: "described", ...t });
    await activatePromotion("described", "pay_described");
    assert.equal((await shown())[0]?.description, "What it does");
  });

  it("refuses a private or missing repo, and junk input", async () => {
    assert.ok("error" in (await promoteTarget("https://github.com/someone/private-xyz", async () => null)));
    const fixed = form("not a repo");
    // Past the hourly limit of 3: a typo must not count toward it.
    for (let i = 0; i < 5; i++) assert.equal((await checkout(fixed.clone())).status, 400);
    assert.equal(dodoCalls.length, 0);
  });

  it("stays closed until the promotion product is set", async () => {
    delete process.env.DODO_PROMOTE_PRODUCT_ID;
    assert.equal((await checkout(form(REPO_URL))).status, 503);
  });
});
