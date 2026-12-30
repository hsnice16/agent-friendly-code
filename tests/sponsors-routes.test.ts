import "./_next-cache";

import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, it } from "node:test";
import { POST as checkout } from "../app/api/sponsors/checkout/route";
import { GET as logoRoute } from "../app/api/sponsors/logo/[id]/route";
import { GET as cachedList } from "../app/api/sponsors/route";
import { POST as webhook } from "../app/api/sponsors/webhook/route";
import { signBooking } from "../lib/sponsors/dodo";
import { resetMemoryKv, sponsorKv } from "../lib/sponsors/kv";
import type { PublicSlot } from "../lib/sponsors/slots";
import { cacheStore } from "./_next-cache";

// The whole flow through the real route handlers; only Dodo's API is stubbed.

// Each read here follows a store change the 60-second cache would hide.
const list = () => {
  cacheStore.clear();
  return cachedList();
};

const SECRET_RAW = "route-test-secret-of-32-bytes!!!";
// A PNG signature and IHDR chunk, 64 × 64: the route reads the size from the header.
const png = (side: number) =>
  new Uint8Array([
    ...[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    ...[0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52],
    ...[side >>> 24, (side >>> 16) & 255, (side >>> 8) & 255, side & 255],
    ...[side >>> 24, (side >>> 16) & 255, (side >>> 8) & 255, side & 255],
    ...[8, 6, 0, 0, 0],
  ]);
const PNG = png(64);

const realFetch = globalThis.fetch;
let visitor = 0;
let refundsFail = false;
let paidCurrency = "USD";
let paidCents = 2000;
let paidProduct = "pdt_test";
let paidAt = "";
let refundStatus: string | null = null;
/** Per payment lookup, in order: how long Dodo takes to answer. */
let lookupDelays: number[] = [];
let dodoCalls: { method: string; url: string; body: unknown }[] = [];
const bodyOf = <T>(call: { body: unknown } | undefined) => call?.body as T;
const lastBody = <T>() => bodyOf<T>(dodoCalls.at(-1));

beforeEach(() => {
  resetMemoryKv();
  paidProduct = "pdt_test";
  paidCurrency = "USD";
  paidCents = 2000;
  paidAt = new Date().toISOString();
  refundsFail = false;
  refundStatus = null;
  lookupDelays = [];
  process.env.DODO_PAYMENTS_API_KEY = "dodo_test_x";
  process.env.DODO_SPONSOR_PRODUCT_ID = "pdt_test";
  process.env.DODO_WEBHOOK_SECRET = `whsec_${Buffer.from(SECRET_RAW).toString("base64")}`;
  dodoCalls = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    dodoCalls.push({ method: init?.method ?? "GET", url, body });
    if (url.endsWith("/refunds") && refundsFail) return new Response("down", { status: 500 });
    if (url.endsWith("/checkouts")) {
      return Response.json({
        session_id: "cks_1",
        checkout_url: "https://test.checkout.dodopayments.com/session/cks_1",
      });
    }
    if (url.includes("/payments/")) {
      const wait = lookupDelays.shift();
      if (wait) await new Promise((r) => setTimeout(r, wait));
      return Response.json({
        product_cart: [{ product_id: paidProduct, quantity: 1 }],
        currency: paidCurrency,
        total_amount: paidCents,
        created_at: paidAt,
        refund_status: refundStatus,
      });
    }
    return Response.json({});
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

function form(
  fields: Partial<Record<"slot" | "name" | "tagline" | "url", string>>,
  logo: Uint8Array | null = PNG,
  ip = `10.0.0.${++visitor}`,
) {
  const fd = new FormData();
  const all = { slot: "1", name: "Acme", tagline: "Builds things", url: "https://acme.dev", ...fields };
  for (const [k, v] of Object.entries(all)) fd.set(k, v);
  if (logo) fd.set("logo", new File([new Uint8Array(logo)], "logo.png", { type: "image/png" }));
  return new Request("https://agentfriendlycode.com/api/sponsors/checkout", {
    method: "POST",
    body: fd,
    headers: { "x-real-ip": ip },
  });
}

function signed(event: unknown, at = Date.now()) {
  const body = JSON.stringify(event);
  const ts = String(Math.floor(at / 1000));
  const sig = createHmac("sha256", Buffer.from(SECRET_RAW)).update(`msg_${ts}.${ts}.${body}`).digest("base64");
  return new Request("https://agentfriendlycode.com/api/sponsors/webhook", {
    method: "POST",
    headers: { "webhook-id": `msg_${ts}`, "webhook-timestamp": ts, "webhook-signature": `v1,${sig}` },
    body,
  });
}

function dodoEvent(type: string, data: Record<string, unknown> & { metadata?: Record<string, unknown> }) {
  const id = data.metadata?.sponsor_id;
  // As our checkout sends it, unless the test forges one.
  const signature = id ? { booking_sig: signBooking(process.env.DODO_WEBHOOK_SECRET as string, String(id)) } : {};
  const metadata = data.metadata ? { metadata: { ...signature, ...data.metadata } } : {};
  return {
    business_id: "bus_1",
    type,
    timestamp: new Date().toISOString(),
    data: { payload_type: "Payment", payment_id: "pay_1", status: "succeeded", ...data, ...metadata },
  };
}

async function slots(): Promise<PublicSlot[]> {
  return (await list()).json();
}

/** Books slot 1 and returns the pending id Dodo would echo back in metadata. */
async function book(): Promise<string> {
  const res = await checkout(form({}));
  assert.equal(res.status, 200);
  const call = dodoCalls.find((c) => c.url.endsWith("/checkouts"));
  return bodyOf<{ metadata: { sponsor_id: string } }>(call).metadata.sponsor_id;
}

describe("sponsor flow, end to end", () => {
  it("keeps the slot when a second delivery finishes checking after the first went live", async () => {
    const id = await book();
    lookupDelays = [1, 40];
    const paid = dodoEvent("payment.succeeded", { metadata: { sponsor_id: id } });
    const replies = await Promise.all([webhook(signed(paid)), webhook(signed(paid))]);
    assert.deepEqual(
      replies.map((r) => r.status),
      [204, 204],
    );
    assert.equal(dodoCalls.filter((c) => c.url.endsWith("/refunds")).length, 0);
    assert.equal((await slots())[0]?.open, false);
  });

  it("lets the buyer retry at once after the store fails while taking a hold", async (t) => {
    t.mock.method(console, "error", () => undefined);
    const kv = sponsorKv();
    const set = kv.set.bind(kv);
    const broken = t.mock.method(kv, "set", async (...args: Parameters<typeof set>) => {
      if (args[0].startsWith("sponsor:pending:")) throw new Error("store down");
      return set(...args);
    });
    assert.equal((await checkout(form({}, PNG, "10.9.9.9"))).status, 503);
    broken.mock.restore();
    assert.equal((await checkout(form({}, PNG, "10.9.9.9"))).status, 200);
  });

  it("logs a refund Dodo accepted and then failed, and leaves the slot down", async (t) => {
    const log = t.mock.method(console, "error", () => undefined);
    const res = await webhook(signed(dodoEvent("refund.failed", {})));
    assert.equal(res.status, 204);
    assert.match(String(log.mock.calls[0]?.arguments[0]), /pay_1.*by hand/);
    assert.equal((await slots())[0]?.open, true);
  });

  it("books, goes live on a signed webhook, and serves the slot and logo", async () => {
    const res = await checkout(form({}));
    const out = (await res.json()) as { checkoutUrl: string };
    assert.match(out.checkoutUrl, /^https:\/\/test\.checkout\.dodopayments\.com\//);
    assert.equal(res.headers.get("cache-control"), "no-store");

    const call = dodoCalls[0];
    assert.equal(call?.url, "https://test.dodopayments.com/checkouts", "a test key talks to test mode");
    const body = call?.body as Record<string, unknown> & { metadata: { sponsor_id: string } };
    assert.deepEqual(body.product_cart, [{ product_id: "pdt_test", quantity: 1 }]);
    assert.match(String(body.return_url), /\/advertise\?checkout=done&slot=1$/);
    assert.equal(body.session_expires_in_minutes, 20, "the checkout closes with the hold");

    const id = body.metadata.sponsor_id;
    assert.equal(
      (await logoRoute(new Request("http://x"), { params: Promise.resolve({ id }) })).status,
      404,
      "unpaid logo stays private",
    );
    assert.equal((await slots())[0]?.open, true, "a hold isn't a sale");

    const hook = await webhook(signed(dodoEvent("payment.succeeded", { metadata: { sponsor_id: id } })));
    assert.equal(hook.status, 204);

    const live = (await slots())[0];
    assert.deepEqual(live, {
      slot: 1,
      open: false,
      id,
      name: "Acme",
      tagline: "Builds things",
      url: "https://acme.dev/",
    });
    assert.ok(!JSON.stringify(await slots()).includes("@"), "the public list carries no buyer email");

    const logo = await logoRoute(new Request("http://x"), { params: Promise.resolve({ id }) });
    assert.equal(logo.status, 200);
    assert.equal(logo.headers.get("content-type"), "image/png");
    assert.equal(logo.headers.get("x-content-type-options"), "nosniff");
    assert.deepEqual(new Uint8Array(await logo.arrayBuffer()), PNG);
  });

  it("lets a buyer who backed out of checkout book their slot again", async () => {
    const first = await book();
    const back = form({});
    const fd = await back.formData();
    fd.set("hold", first);
    const retry = new Request(back.url, { method: "POST", body: fd, headers: { "x-real-ip": "10.9.9.9" } });
    assert.equal((await checkout(retry)).status, 200);
  });

  it("frees the earlier hold when a buyer comes back and picks another slot", async () => {
    const first = await book();
    const back = form({ slot: "2" });
    const fd = await back.formData();
    fd.set("hold", first);
    await checkout(new Request(back.url, { method: "POST", body: fd, headers: { "x-real-ip": "10.9.9.8" } }));
    assert.equal((await checkout(form({ slot: "1" }))).status, 200, "slot 1 is free again");
  });

  it("refuses a second buyer for a held slot", async () => {
    await book();
    const res = await checkout(form({}));
    assert.equal(res.status, 409);
  });

  it("rejects bad input before holding anything or calling Dodo", async () => {
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>");
    for (const [req, field] of [
      [form({ url: "javascript:alert(1)" }), "url"],
      [form({ url: "http://acme.dev" }), "url"],
      [form({ name: "" }), "name"],
      [form({ slot: "7" }), "slot"],
      [form({}, null), "logo"],
      [form({}, svg), "logo"],
      [form({}, png(30000)), "logo"],
      [form({ name: "\u200b\u200b" }), "name"],
      [form({ url: "https://agentfriendlycode.com./" }), "url"],
      [form({}, new Uint8Array(150 * 1024).fill(0x89)), "logo"],
    ] as const) {
      const res = await checkout(req);
      assert.equal(res.status, 400, field);
      const out = (await res.json()) as { errors: Record<string, string> };
      assert.ok(out.errors[field], field);
    }
    assert.equal(dodoCalls.length, 0);
    assert.equal((await checkout(form({}))).status, 200, "nothing was held by the rejected attempts");
  });

  it("stops reading a body past the cap, declared or not", async () => {
    let sent = 0;
    const stream = () =>
      new ReadableStream<Uint8Array>({
        pull(c) {
          sent += 64 * 1024;
          c.enqueue(new Uint8Array(64 * 1024));
        },
      });
    const chunked = (path: string) =>
      new Request(`https://agentfriendlycode.com${path}`, {
        method: "POST",
        body: stream(),
        duplex: "half",
        headers: { "Content-Type": "multipart/form-data; boundary=x" },
      } as RequestInit);
    assert.equal((await checkout(chunked("/api/sponsors/checkout"))).status, 413);
    assert.ok(sent < 1_000_000, `${sent} bytes read`);
    sent = 0;
    assert.equal((await webhook(chunked("/api/sponsors/webhook"))).status, 413);
    assert.ok(sent < 2_000_000, `${sent} bytes read`);
    assert.equal(dodoCalls.length, 0);
  });

  it("frees the hold when Dodo fails, so the slot can be bought again", async () => {
    globalThis.fetch = (async () => new Response("down", { status: 500 })) as typeof fetch;
    assert.equal((await checkout(form({}))).status, 502);
    globalThis.fetch = realFetch;
    globalThis.fetch = (async () =>
      Response.json({ checkout_url: "https://test.checkout.dodopayments.com/session/2" })) as typeof fetch;
    assert.equal((await checkout(form({}))).status, 200);
  });

  it("rejects unsigned, tampered and replayed webhooks", async () => {
    const id = await book();
    const event = dodoEvent("payment.succeeded", { metadata: { sponsor_id: id } });

    const unsigned = new Request("https://x/api/sponsors/webhook", { method: "POST", body: JSON.stringify(event) });
    assert.equal((await webhook(unsigned)).status, 401);

    const good = signed(event);
    const tampered = new Request(good.url, {
      method: "POST",
      headers: good.headers,
      body: JSON.stringify({ ...event, data: { ...event.data, metadata: { sponsor_id: "someone-else" } } }),
    });
    assert.equal((await webhook(tampered)).status, 401);

    assert.equal((await webhook(signed(event, Date.now() - 10 * 60 * 1000))).status, 401, "stale timestamp");
    assert.equal((await slots())[0]?.open, true);
  });

  it("takes a slot down at once when its payment is refunded", async () => {
    const id = await book();
    await webhook(signed(dodoEvent("payment.succeeded", { metadata: { sponsor_id: id } })));
    assert.equal((await slots())[0]?.open, false);

    await webhook(signed(dodoEvent("refund.succeeded", { payload_type: "Refund", refund_id: "ref_1" })));
    assert.equal((await slots())[0]?.open, true);
    assert.equal((await logoRoute(new Request("http://x"), { params: Promise.resolve({ id }) })).status, 404);
  });

  it("refunds a slot paid below its price or in another currency", async () => {
    for (const [cents, currency, payment] of [
      [1999, "USD", "pay_under"],
      [2000, "INR", "pay_inr"],
    ] as const) {
      const id = await book();
      paidCents = cents;
      paidCurrency = currency;
      const ev = dodoEvent("payment.succeeded", { payment_id: payment, metadata: { sponsor_id: id } });
      assert.equal((await webhook(signed(ev))).status, 204);
      assert.ok(
        (await slots()).every((s) => s.open),
        payment,
      );
      assert.ok(
        dodoCalls.some((c) => c.url.endsWith("/refunds") && (c.body as { payment_id: string }).payment_id === payment),
      );
      await sponsorKv().del("sponsor:hold:1");
    }
  });

  it("ignores a payment id that isn't Dodo's shape, before any store or Dodo call", async () => {
    const id = await book();
    const calls = dodoCalls.length;
    const ev = dodoEvent("payment.succeeded", { payment_id: "../refunds", metadata: { sponsor_id: id } });
    assert.equal((await webhook(signed(ev))).status, 204);
    assert.equal(dodoCalls.length, calls);
  });

  it("retries a refund whose call failed, even with the store unchanged", async () => {
    const late = await book();
    await sponsorKv().del("sponsor:hold:1");
    for (const n of [1, 2, 3, 4]) {
      await checkout(form({ slot: String(n) }));
      const id = lastBody<{ metadata: { sponsor_id: string } }>().metadata.sponsor_id;
      await webhook(signed(dodoEvent("payment.succeeded", { payment_id: `pay_${n}`, metadata: { sponsor_id: id } })));
    }
    const lateEvent = dodoEvent("payment.succeeded", { payment_id: "pay_late", metadata: { sponsor_id: late } });
    refundsFail = true;
    assert.equal((await webhook(signed(lateEvent))).status, 500);
    refundsFail = false;
    // Dodo's second attempt comes in seconds, inside the claim; a 204 would end its retries.
    assert.equal((await webhook(signed(lateEvent))).status, 500);
    // Its third comes after the claim has lapsed.
    await sponsorKv().del("sponsor:refunding:pay_late");
    assert.equal((await webhook(signed(lateEvent))).status, 204);
    const refunds = dodoCalls.filter((c) => c.url.endsWith("/refunds"));
    assert.equal(refunds.length, 2);
    assert.equal((await webhook(signed(lateEvent))).status, 204);
    assert.equal(dodoCalls.filter((c) => c.url.endsWith("/refunds")).length, 2);
  });

  it("never refunds an old payment by itself: a replay after the slot ran in full finds no record", async () => {
    paidAt = new Date(Date.now() - 32 * 86_400_000).toISOString();
    const ev = dodoEvent("payment.succeeded", { payment_id: "pay_old", metadata: { sponsor_id: randomUUID() } });
    assert.equal((await webhook(signed(ev))).status, 204);
    assert.ok(!dodoCalls.some((c) => c.url.endsWith("/refunds")));
  });

  it("never refunds unasked a booking id our checkout didn't issue", async (t) => {
    const log = t.mock.method(console, "error", () => undefined);
    for (const metadata of [{ sponsor_id: randomUUID(), booking_sig: "forged" }, {}]) {
      const ev = dodoEvent("payment.succeeded", { payment_id: "pay_link", metadata });
      assert.equal((await webhook(signed(ev))).status, 204);
    }
    assert.ok(!dodoCalls.some((c) => c.url.endsWith("/refunds")));
    assert.equal(log.mock.calls.filter((c) => /pay_link.*by hand/.test(String(c.arguments[0]))).length, 2);
  });

  it("takes the slot down once partial refunds add up to the whole payment", async () => {
    const id = await book();
    await webhook(signed(dodoEvent("payment.succeeded", { metadata: { sponsor_id: id } })));
    refundStatus = "full";
    await webhook(signed(dodoEvent("refund.succeeded", { is_partial: true })));
    assert.equal((await slots())[0]?.open, true);
  });

  it("asks Dodo to charge in US dollars, whatever the buyer's country", async () => {
    await book();
    assert.equal(lastBody<{ billing_currency: string }>().billing_currency, "USD");
  });

  it("keeps a slot up through a partial refund", async () => {
    const id = await book();
    await webhook(signed(dodoEvent("payment.succeeded", { metadata: { sponsor_id: id } })));
    await webhook(signed(dodoEvent("refund.succeeded", { is_partial: true })));
    assert.equal((await slots())[0]?.open, false);
  });

  it("refunds a cheaper product paid with a slot's booking id, and never shows it", async () => {
    const id = await book();
    paidProduct = "pdt_cheaper";
    const ev = dodoEvent("payment.succeeded", { payment_id: "pay_cheap", metadata: { sponsor_id: id } });
    assert.equal((await webhook(signed(ev))).status, 204);
    assert.equal((await slots())[0]?.open, true);
    assert.equal(
      bodyOf<{ payment_id: string }>(dodoCalls.find((c) => c.url.endsWith("/refunds"))).payment_id,
      "pay_cheap",
    );
  });

  it("refunds automatically when every slot filled while the buyer was still paying", async () => {
    const pay = (payment: string, id: string) =>
      webhook(signed(dodoEvent("payment.succeeded", { payment_id: payment, metadata: { sponsor_id: id } })));
    const late = await book();
    // The late buyer's 20-minute hold lapses at checkout, and four others buy every slot.
    await sponsorKv().del("sponsor:hold:1");
    for (const n of [1, 2, 3, 4]) {
      await checkout(form({ slot: String(n) }));
      const id = lastBody<{ metadata: { sponsor_id: string } }>().metadata.sponsor_id;
      await pay(`pay_${n}`, id);
    }
    assert.equal((await pay("pay_late", late)).status, 204);
    const refund = dodoCalls.find((c) => c.url.endsWith("/refunds"));
    assert.equal(refund?.url, "https://test.dodopayments.com/refunds");
    assert.equal(bodyOf<{ payment_id: string }>(refund).payment_id, "pay_late");
  });

  it("refunds once, and never lets a refunded payment go live on a redelivery", async () => {
    const late = await book();
    await sponsorKv().del("sponsor:hold:1");
    for (const n of [1, 2, 3, 4]) {
      await checkout(form({ slot: String(n) }));
      const id = lastBody<{ metadata: { sponsor_id: string } }>().metadata.sponsor_id;
      await webhook(signed(dodoEvent("payment.succeeded", { payment_id: `pay_${n}`, metadata: { sponsor_id: id } })));
    }
    const lateEvent = dodoEvent("payment.succeeded", { payment_id: "pay_late", metadata: { sponsor_id: late } });
    assert.equal((await webhook(signed(lateEvent))).status, 204);
    // A slot opens, then Dodo redelivers the refunded payment.
    await webhook(signed(dodoEvent("refund.succeeded", { payment_id: "pay_1" })));
    assert.equal((await webhook(signed(lateEvent))).status, 204);
    assert.equal(dodoCalls.filter((c) => c.url.endsWith("/refunds")).length, 1);
    assert.equal((await slots())[0]?.open, true, "the refunded payer didn't take the freed slot");
  });

  it("answers a signed but malformed body without asking Dodo to retry", async () => {
    const at = Math.floor(Date.now() / 1000);
    const garbled = signed({}).headers;
    const body = "{not json";
    const sig = createHmac("sha256", Buffer.from(SECRET_RAW)).update(`msg_${at}.${at}.${body}`).digest("base64");
    garbled.set("webhook-id", `msg_${at}`);
    garbled.set("webhook-timestamp", String(at));
    garbled.set("webhook-signature", `v1,${sig}`);
    assert.equal(
      (await webhook(new Request("https://x/api/sponsors/webhook", { method: "POST", headers: garbled, body }))).status,
      400,
    );
    assert.equal((await webhook(signed({ type: "payment.succeeded" }))).status, 204, "no data");
  });

  it("limits how many checkouts one visitor can open, so nobody can hold every slot", async () => {
    // Its own address: a refusal is remembered in the module, which resetMemoryKv doesn't clear.
    for (const n of [1, 2, 3]) assert.equal((await checkout(form({ slot: String(n) }, PNG, "9.9.9.8"))).status, 200);
    assert.equal((await checkout(form({ slot: "4" }, PNG, "9.9.9.8"))).status, 429);
    assert.equal((await checkout(form({ slot: "4" }))).status, 200, "other visitors are unaffected");
  });

  it("doesn't spend a buyer's hourly attempts on slots someone else holds", async () => {
    assert.equal((await checkout(form({ slot: "1" }))).status, 200);
    for (const _ of [1, 2, 3]) assert.equal((await checkout(form({ slot: "1" }, PNG, "9.9.9.7"))).status, 409);
    assert.equal((await checkout(form({ slot: "2" }, PNG, "9.9.9.7"))).status, 200);
    for (const _ of [5, 6, 7, 8]) await checkout(form({ slot: "1" }, PNG, "9.9.9.7"));
    assert.equal(
      (await checkout(form({ slot: "3" }, PNG, "9.9.9.7"))).status,
      429,
      "the daily limit still counts them",
    );
  });

  it("keeps one hold per visitor: a new checkout gives up the visitor's earlier slot", async () => {
    assert.equal((await checkout(form({ slot: "1" }, PNG, "9.9.9.9"))).status, 200);
    assert.equal((await checkout(form({ slot: "2" }, PNG, "9.9.9.9"))).status, 200);
    assert.equal((await checkout(form({ slot: "1" }))).status, 200, "slot 1 was released");
    assert.equal((await checkout(form({ slot: "2" }))).status, 409, "slot 2 is still held");
  });

  it("still shows a buyer whose hold another checkout on their network gave up", async () => {
    assert.equal((await checkout(form({ slot: "1" }, PNG, "9.9.9.9"))).status, 200);
    const id = lastBody<{ metadata: { sponsor_id: string } }>().metadata.sponsor_id;
    assert.equal((await checkout(form({ slot: "2" }, PNG, "9.9.9.9"))).status, 200);
    await webhook(signed(dodoEvent("payment.succeeded", { metadata: { sponsor_id: id } })));
    assert.equal((await slots())[0]?.open, false);
    assert.ok(!dodoCalls.some((c) => c.url.endsWith("/refunds")));
  });

  it("gives parallel checkouts from one visitor one hold between them", async () => {
    await Promise.all(["1", "2", "3"].map((slot) => checkout(form({ slot }, PNG, "9.9.9.9"))));
    const holds = await sponsorKv().mget([1, 2, 3, 4].map((n) => `sponsor:hold:${n}`));
    assert.equal(holds.filter(Boolean).length, 1);
  });

  it("counts an IPv6 /64 as one visitor", async () => {
    for (const ip of ["2001:db8:1:2::1", "2001:db8:1:2::2", "[2001:0db8:0001:0002:aaaa::3]"]) {
      assert.equal((await checkout(form({}, PNG, ip))).status, 200, ip);
    }
    assert.equal((await checkout(form({}, PNG, "2001:db8:1:2:ffff:ffff:ffff:ffff"))).status, 429);
    assert.equal((await checkout(form({ slot: "2" }, PNG, "2001:db8:1:3::1"))).status, 200, "another /64");
  });

  it("stores no visitor address", async () => {
    await checkout(form({}, PNG, "9.9.9.9"));
    await checkout(form({}, PNG, "2001:db8:1:2::1"));
    const store = (globalThis as { __sponsorKv?: Map<string, { value: string }> }).__sponsorKv;
    const dump = JSON.stringify([...(store ?? new Map()).entries()]);
    assert.ok(!dump.includes("9.9.9.9") && !dump.includes("2001:db8"), dump);
  });

  it("refuses a checkout posted from another site", async () => {
    const req = (origin: string) => {
      const base = form({});
      const headers = new Headers(base.headers);
      headers.set("origin", origin);
      return new Request(base.url, { method: "POST", body: base.body, headers, duplex: "half" } as RequestInit);
    };
    assert.equal((await checkout(req("https://evil.example"))).status, 403);
    assert.equal(dodoCalls.length, 0);
    assert.equal((await checkout(req("https://agentfriendlycode.com"))).status, 200);
  });

  it("ignores a hold that isn't a booking id", async () => {
    const back = form({});
    const fd = await back.formData();
    fd.set("hold", "x".repeat(5000));
    const res = await checkout(
      new Request(back.url, { method: "POST", body: fd, headers: { "x-real-ip": "10.8.8.8" } }),
    );
    assert.equal(res.status, 200);
  });

  it("doesn't limit loopback, which only `next dev` sees", async () => {
    for (const n of [1, 2, 3, 4]) assert.equal((await checkout(form({ slot: String(n) }, PNG, "::1"))).status, 200);
  });

  it("ignores event families it doesn't handle", async () => {
    const res = await webhook(signed(dodoEvent("subscription.active", { metadata: { sponsor_id: "x" } })));
    assert.equal(res.status, 204);
    assert.equal(dodoCalls.length, 0);
  });

  it("answers 503 for checkout and webhook until Dodo is configured", async () => {
    delete process.env.DODO_PAYMENTS_API_KEY;
    assert.equal((await checkout(form({}))).status, 503);
    assert.equal((await webhook(signed({}))).status, 503);
  });
});
