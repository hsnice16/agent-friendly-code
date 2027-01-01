import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { beforeEach, describe, it } from "node:test";

import { dodoConfig, verifyWebhook } from "../lib/sponsors/dodo";
import { resetMemoryKv, sponsorKv } from "../lib/sponsors/kv";
import { sponsorLink } from "../lib/sponsors/link";
import { siteKey, visitorKey } from "../lib/sponsors/request";
import {
  checkoutAllowed,
  holdSlot,
  isShowing,
  logo,
  type PendingSponsor,
  publicSlots,
  slotRecord,
} from "../lib/sponsors/slots";
import {
  logoAnimated,
  logoBytesError,
  logoDimensions,
  sniffLogo,
  sponsorUrl,
  validateFields,
} from "../lib/sponsors/validate";
import { handlePaymentEvent } from "../lib/sponsors/webhook";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const DAY = 24 * 60 * 60 * 1000;

function pending(id: string, slot = 1): PendingSponsor {
  return { id, slot, name: "Acme", tagline: "Builds things", url: "https://acme.dev/", logoType: "image/png" };
}

/** What a lapsed checkout hold looks like. */
function resetHold(slot: number) {
  return sponsorKv().del(`sponsor:hold:${slot}`);
}

const paidForAll = { paidFor: async () => true, fullyRefunded: async () => true, issued: () => true };

function event(type: string, payment: string, data: Record<string, unknown> = {}) {
  return { type, data: { payment_id: payment, ...data } };
}

const paid = (payment: string, sponsorId: string) =>
  handlePaymentEvent(event("payment.succeeded", payment, { metadata: { sponsor_id: sponsorId } }), paidForAll);

describe("sponsor link", () => {
  it("adds ref without re-encoding the sponsor's own query", () => {
    const ref = "ref=agentfriendlycode.com";
    for (const [url, want] of [
      ["https://acme.dev/", `https://acme.dev/?${ref}`],
      ["https://acme.dev/?/docs/a", `https://acme.dev/?/docs/a&${ref}`],
      ["https://acme.dev/?page&q=a%20b#top", `https://acme.dev/?page&q=a%20b&${ref}#top`],
      ["https://acme.dev/?ref=mine", "https://acme.dev/?ref=mine"],
    ]) {
      assert.equal(sponsorLink(url).href, want);
    }
  });
});

describe("sponsor input", () => {
  it("accepts only public https links", () => {
    assert.ok(sponsorUrl("https://acme.dev/pricing"));
    for (const bad of [
      "http://acme.dev",
      "javascript:alert(1)",
      "https://user:pw@acme.dev",
      "https://127.0.0.1",
      "https://localhost",
      "https://acme.dev:8443",
      "https://agentfriendlycode.com/x",
      "https://agentfriendlycode.com./x",
      "https://localhost.",
      "https://a..b",
      "https://router.lan",
      "https://foo.internal",
      "https://foo.home.arpa",
      "https://раураl.com",
    ]) {
      assert.equal(sponsorUrl(bad), null, bad);
    }
  });

  it("says why a link to this site is refused", () => {
    const fields = { slot: 1, name: "Acme", tagline: "Builds things" };
    assert.match(validateFields({ ...fields, url: "https://agentfriendlycode.com" }).url ?? "", /own site/);
    assert.equal(validateFields({ ...fields, url: "http://acme.dev" }).url, "Use a public https:// link.");
  });

  it("reads image sizes from PNG, JPEG and WebP headers", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 0, 48, 0, 64, 3, 0, 0]);
    assert.deepEqual(logoDimensions(jpeg, "image/jpeg"), [64, 48]);
    const vp8x = new Uint8Array(30);
    vp8x.set([0x56, 0x50, 0x38, 0x58], 12);
    vp8x.set([63, 0, 0, 31, 0, 0], 24);
    assert.deepEqual(logoDimensions(vp8x, "image/webp"), [64, 32]);
    assert.equal(logoDimensions(PNG, "image/png"), null, "a header too short to read");
  });

  it("refuses animated PNG and WebP logos", () => {
    const chunk = (type: string, data = 0) => [0, 0, 0, data, ...Buffer.from(type), ...Array(data + 4).fill(0)];
    const png = (...chunks: number[][]) => new Uint8Array([...PNG.slice(0, 8), ...chunks.flat()]);
    assert.ok(logoAnimated(png(chunk("IHDR", 13), chunk("acTL", 8), chunk("IDAT")), "image/png"));
    assert.ok(!logoAnimated(png(chunk("IHDR", 13), chunk("IDAT"), chunk("acTL", 8)), "image/png"));
    const webp = new Uint8Array(30);
    webp.set(Buffer.from("VP8X"), 12);
    assert.ok(!logoAnimated(webp, "image/webp"));
    webp[20] = 2;
    assert.ok(logoAnimated(webp, "image/webp"));
  });

  it("rejects characters that draw nothing, and keeps real names in any script", () => {
    const name = (n: string) => validateFields({ slot: 1, name: n, tagline: "Tools", url: "https://acme.dev" }).name;
    for (const hidden of ["\u2800", "\u034f", "\u17b4", "\u2028", "\u3164"]) assert.ok(name(`a${hidden}b`), hidden);
    for (const real of ["Acme ☁️", "Zoë", "日本", "ខ្មែរ"]) assert.equal(name(real), undefined, real);
  });

  it("rejects a word that mixes Latin with Cyrillic or Greek letters", () => {
    const name = (n: string) => validateFields({ slot: 1, name: n, tagline: "Tools", url: "https://acme.dev" }).name;
    for (const fake of ["P\u0430ypal", "\u0420\u0430\u0443\u0440\u0430l", "Goοgle"]) assert.ok(name(fake), fake);
    for (const real of ["Яндекс Cloud", "λ-tools", "Σ Labs"]) assert.equal(name(real), undefined, real);
  });

  it("refuses logo bytes the page shouldn't show", () => {
    assert.match(logoBytesError(new TextEncoder().encode("not an image")) ?? "", /PNG, JPG or WebP/);
    assert.match(logoBytesError(PNG) ?? "", /1024/, "no readable size");
  });

  it("rejects bidi overrides and over-long text", () => {
    const errors = validateFields({ slot: 9, name: "a‮b", tagline: "x".repeat(41), url: "https://acme.dev" });
    assert.deepEqual(Object.keys(errors).sort(), ["name", "slot", "tagline"]);
  });

  it("trusts the bytes, not the declared type", () => {
    assert.equal(sniffLogo(PNG), "image/png");
    assert.equal(sniffLogo(new TextEncoder().encode("<svg onload=alert(1)>")), null);
  });
});

describe("webhook signature", () => {
  const secret = `whsec_${Buffer.from("test-secret").toString("base64")}`;
  const body = '{"type":"subscription.active"}';
  const now = Date.now();
  const ts = String(Math.floor(now / 1000));
  const sig = createHmac("sha256", Buffer.from("test-secret")).update(`msg_1.${ts}.${body}`).digest("base64");
  const headers = (signature: string, timestamp = ts) =>
    new Headers({ "webhook-id": "msg_1", "webhook-timestamp": timestamp, "webhook-signature": signature });

  it("accepts a valid v1 signature among several", () => {
    assert.ok(verifyWebhook(secret, headers(`v1,AAAA v1,${sig}`), body, now));
  });

  it("rejects a tampered body, a wrong signature and a stale timestamp", () => {
    assert.ok(!verifyWebhook(secret, headers(`v1,${sig}`), `${body} `, now));
    assert.ok(!verifyWebhook(secret, headers("v1,AAAA"), body, now));
    assert.ok(!verifyWebhook(secret, headers(`v1,${sig}`), body, now + 10 * 60 * 1000));
  });
});

describe("slot lifecycle", () => {
  beforeEach(() => {
    resetMemoryKv();
  });

  it("goes live on payment, for 30 days, and only then serves the logo", async () => {
    assert.ok(await holdSlot(pending("aaaaaaaa"), PNG));
    assert.equal(await logo("aaaaaaaa"), null);

    assert.equal(await paid("pay_1", "aaaaaaaa"), "none");
    assert.equal((await publicSlots())[0]?.open, false);
    assert.ok(await logo("aaaaaaaa"));
    const record = await slotRecord(1);
    assert.ok(record && isShowing(record, Date.now() + 29 * DAY), "shows through day 29");
    assert.ok(record && !isShowing(record, Date.now() + 31 * DAY), "gone after day 30");
    assert.ok(record && !("email" in record), "no buyer email is kept");
  });

  it("holds a slot against a second buyer", async () => {
    assert.ok(await holdSlot(pending("aaaaaaaa"), PNG));
    assert.ok(!(await holdSlot(pending("bbbbbbbb"), PNG)));
  });

  it("moves a late payer to another open slot, and refunds when none is left", async () => {
    // Both hold slot 2 at different times: the first buyer's hold lapsed at checkout.
    const buy = async (id: string, slot: number, payment: string) => {
      await holdSlot(pending(id, slot), PNG);
      return paid(payment, id);
    };
    await holdSlot(pending("late-one", 2), PNG);
    await resetHold(2);
    await buy("on-time2", 2, "pay_2");
    assert.equal(await paid("pay_l1", "late-one"), "none");
    assert.equal((await publicSlots())[0]?.open, false, "moved to slot 1");

    await buy("on-time3", 3, "pay_3");
    await holdSlot(pending("late-two", 4), PNG);
    await resetHold(4);
    await buy("on-time4", 4, "pay_4");
    assert.equal(await paid("pay_l2", "late-two"), "refund");
  });

  it("does nothing for a redelivered payment", async () => {
    await holdSlot(pending("aaaaaaaa"), PNG);
    await paid("pay_1", "aaaaaaaa");
    assert.equal(await paid("pay_1", "aaaaaaaa"), "none");
    assert.equal((await publicSlots()).filter((s) => !s.open).length, 1);
  });

  it("treats a retried activation as done, never as a second slot or a refund", async () => {
    await holdSlot(pending("aaaaaaaa"), PNG);
    await paid("pay_1", "aaaaaaaa");
    // As if the index write, the save's last step, failed and Dodo retries.
    await sponsorKv().del("sponsor:payment:pay_1");
    await sponsorKv().set("sponsor:pending:aaaaaaaa", JSON.stringify(pending("aaaaaaaa")));
    assert.equal(await paid("pay_1", "aaaaaaaa"), "none");
    assert.equal((await publicSlots()).filter((s) => !s.open).length, 1);
  });

  it("goes live on the retry after a save failed part-way, even with its claim still set", async () => {
    for (const n of [2, 3, 4]) {
      await holdSlot(pending(`other-${n}`, n), PNG);
      await paid(`pay_${n}`, `other-${n}`);
    }
    await holdSlot(pending("aaaaaaaa"), PNG);
    const kv = sponsorKv();
    const set = kv.set.bind(kv);
    kv.set = async (key, value, opts) => {
      if (key === "sponsor:slot:1") throw new Error("store down");
      return set(key, value, opts);
    };
    await assert.rejects(paid("pay_1", "aaaaaaaa"));
    kv.set = set;
    assert.equal(await paid("pay_1", "aaaaaaaa"), "none", "not refunded: slot 1 was free all along");
    assert.equal((await publicSlots())[0]?.open, false);
  });

  it("activates a payment delivered twice at once only once", async () => {
    await holdSlot(pending("aaaaaaaa"), PNG);
    const results = await Promise.allSettled([paid("pay_1", "aaaaaaaa"), paid("pay_1", "aaaaaaaa")]);
    assert.deepEqual(results.map((r) => r.status).sort(), ["fulfilled", "rejected"], "the second retries later");
    assert.equal(await paid("pay_1", "aaaaaaaa"), "none");
    assert.equal((await publicSlots()).filter((s) => !s.open).length, 1);
  });

  it("refunds a second payment for a booking that already went live", async () => {
    await holdSlot(pending("aaaaaaaa"), PNG);
    await paid("pay_1", "aaaaaaaa");
    assert.equal(await paid("pay_2", "aaaaaaaa"), "refund");
    // Also when deleting the booking failed after it went live.
    await sponsorKv().set("sponsor:pending:aaaaaaaa", JSON.stringify(pending("aaaaaaaa")));
    assert.equal(await paid("pay_3", "aaaaaaaa"), "refund");
  });

  it("doesn't give a late payer a slot someone else is holding", async () => {
    await holdSlot(pending("late-one", 1), PNG);
    await resetHold(1);
    for (const n of [1, 2, 3]) {
      await holdSlot(pending(`other-${n}`, n), PNG);
      await paid(`pay_${n}`, `other-${n}`);
    }
    await holdSlot(pending("paying-4", 4), PNG);
    assert.equal(await paid("pay_late", "late-one"), "refund");
    assert.equal(await paid("pay_4", "paying-4"), "none", "slot 4 stays for its holder");
  });

  it("refunds a sponsor payment with no booking behind it", async () => {
    assert.equal(await paid("pay_x", "never-booked"), "refund");
  });

  it("ignores payments for other products", async () => {
    const other = { ...paidForAll, paidFor: async () => false };
    assert.equal(await handlePaymentEvent(event("payment.succeeded", "pay_other"), other), "none");
  });

  for (const type of ["refund.succeeded", "dispute.opened", "dispute.accepted", "dispute.lost"]) {
    it(`takes the slot down at once on ${type}`, async () => {
      await holdSlot(pending("aaaaaaaa"), PNG);
      await paid("pay_1", "aaaaaaaa");
      await handlePaymentEvent(event(type, "pay_1"), paidForAll);
      assert.equal((await publicSlots())[0]?.open, true);
      assert.equal(await logo("aaaaaaaa"), null);
    });

    it(`keeps the slot open when ${type} arrives before the payment`, async () => {
      await holdSlot(pending("aaaaaaaa"), PNG);
      await handlePaymentEvent(event(type, "pay_1"), paidForAll);
      assert.equal(await paid("pay_1", "aaaaaaaa"), "none");
      assert.equal((await publicSlots())[0]?.open, true);
    });
  }
});

describe("sponsor guards", () => {
  beforeEach(() => resetMemoryKv());

  it("stays closed with a webhook secret too short to sign anything", () => {
    const env = { ...process.env };
    try {
      process.env.DODO_PAYMENTS_API_KEY = "dodo_test_x";
      process.env.DODO_SPONSOR_PRODUCT_ID = "pdt_x";
      for (const secret of ["whsec_", "whsec_c2hvcnQ=", "short"]) {
        process.env.DODO_WEBHOOK_SECRET = secret;
        assert.equal(dodoConfig(), null, secret);
      }
      process.env.DODO_WEBHOOK_SECRET = `whsec_${Buffer.alloc(32, 1).toString("base64")}`;
      assert.ok(dodoConfig());
    } finally {
      process.env = env;
    }
  });

  it("stays closed in production on a test key, which would sell real slots for test cards", () => {
    const env = { ...process.env };
    try {
      process.env.DODO_SPONSOR_PRODUCT_ID = "pdt_x";
      process.env.DODO_WEBHOOK_SECRET = `whsec_${Buffer.alloc(32, 1).toString("base64")}`;
      process.env.VERCEL_ENV = "production";
      process.env.DODO_PAYMENTS_API_KEY = "dodo_test_x";
      assert.equal(dodoConfig(), null);
      process.env.DODO_PAYMENTS_API_KEY = "dodo_live_x";
      assert.equal(dodoConfig()?.base, "https://live.dodopayments.com");
    } finally {
      process.env = env;
    }
  });

  it("caps checkouts per day, not only per hour", async () => {
    const kv = sponsorKv();
    let allowed = 0;
    for (let i = 0; i < 12; i++) {
      await kv.del("sponsor:rate:v");
      if (await checkoutAllowed("v")) allowed++;
    }
    assert.equal(allowed, 8);
  });

  it("counts a whole IPv6 /48 together, so its 65,536 /64s aren't each a new visitor", async () => {
    let allowed = 0;
    for (let i = 0; i < 40; i++) {
      const h = new Headers({ "x-real-ip": `2001:db8:1:${i.toString(16)}::1` });
      if (await checkoutAllowed(visitorKey(h, "s") as string, siteKey(h, "s"))) allowed++;
    }
    assert.equal(allowed, 24);
    assert.equal(siteKey(new Headers({ "x-real-ip": "203.0.113.7" }), "s"), null);

    // Refused from memory: a fresh visitor there costs the store nothing.
    const h = new Headers({ "x-real-ip": "2001:db8:1:ffff::1" });
    const visitor = visitorKey(h, "s") as string;
    assert.equal(await checkoutAllowed(visitor, siteKey(h, "s")), false);
    assert.equal(await sponsorKv().get(`sponsor:rate:${visitor}`), null);
  });
});
