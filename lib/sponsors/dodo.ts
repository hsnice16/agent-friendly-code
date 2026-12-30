import { createHmac, timingSafeEqual } from "node:crypto";
import { DAY_SECONDS } from "./records";

// Plain fetch over the SDK: a few calls don't justify a dependency in every server bundle.

const TOLERANCE_SECONDS = 5 * 60;

export type DodoConfig = {
  apiKey: string;
  productId: string;
  /** Null until set: promotions stay closed while slots sell. */
  promoteProductId: string | null;
  webhookSecret: string;
  base: string;
};

/** Null until all three are set, so the page can say checkout is closed instead of failing at pay time. */
export function dodoConfig(): DodoConfig | null {
  const apiKey = process.env.DODO_PAYMENTS_API_KEY;
  const productId = process.env.DODO_SPONSOR_PRODUCT_ID;
  const webhookSecret = process.env.DODO_WEBHOOK_SECRET;
  if (!apiKey || !productId || !webhookSecret) return null;
  // A short or empty key would let anyone sign a webhook.
  if (webhookKey(webhookSecret).length < 24) return null;
  // A key works only against its own mode's host.
  const live = apiKey.startsWith("dodo_live_");
  // In production, a test card would book a real slot for free.
  if (!live && process.env.VERCEL_ENV === "production") return null;
  const base = live ? "https://live.dodopayments.com" : "https://test.dodopayments.com";
  return { apiKey, productId, promoteProductId: process.env.DODO_PROMOTE_PRODUCT_ID || null, webhookSecret, base };
}

async function call<T>(cfg: DodoConfig, method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${cfg.base}${path}`, {
    method,
    headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Dodo ${method} ${path}: ${res.status}`);
  return (await res.json()) as T;
}

export async function createCheckout(
  cfg: DodoConfig,
  opts: {
    productId: string;
    metadata: Record<string, string | number>;
    returnUrl: string;
    cancelUrl: string;
    /** Dodo allows 15 to 1440, and defaults to a day. */
    expiresInMinutes?: number;
  },
): Promise<string> {
  const session = await call<{ checkout_url: string | null }>(cfg, "POST", "/checkouts", {
    product_cart: [{ product_id: opts.productId, quantity: 1 }],
    return_url: opts.returnUrl,
    cancel_url: opts.cancelUrl,
    metadata: opts.metadata,
    session_expires_in_minutes: opts.expiresInMinutes,
    // The page states the price in US dollars, and the webhook refunds any other currency.
    billing_currency: "USD",
    feature_flags: { allow_discount_code: false, allow_currency_selection: false },
  });
  if (!session.checkout_url) throw new Error("Dodo returned no checkout_url");
  return session.checkout_url;
}

type Payment = {
  refund_status?: "partial" | "full" | null;
  product_cart?: { product_id: string }[] | null;
  total_amount?: number;
  currency?: string;
  created_at?: string;
};

const getPayment = (cfg: DodoConfig, paymentId: string) =>
  call<Payment>(cfg, "GET", `/payments/${encodeURIComponent(paymentId)}`);

/**
 * Whether a payment bought this product at its full US-dollar price, asked of Dodo
 * itself: the webhook body names neither, and a product's public payment link
 * skips our checkout's no-discount and no-currency-switch flags.
 */
export async function paymentBought(
  cfg: DodoConfig,
  paymentId: string,
  productId: string,
  usd: number,
): Promise<boolean> {
  const p = await getPayment(cfg, paymentId);
  return (
    (p.product_cart ?? []).some((item) => item.product_id === productId) &&
    p.currency === "USD" &&
    (p.total_amount ?? 0) >= usd * 100
  );
}

/** Dodo calls a refund of what an earlier one left "partial" too, so the event alone can't say. */
export async function fullyRefunded(cfg: DodoConfig, paymentId: string): Promise<boolean> {
  return (await getPayment(cfg, paymentId)).refund_status === "full";
}

// Longer than Dodo keeps retrying a webhook.
const AUTO_REFUND_DAYS = 3;

/**
 * Whether a payment nothing can be shown for is new enough to refund unasked. An old one
 * is a replay from the dashboard: its slot may have run in full and its record expired.
 */
export async function autoRefundable(cfg: DodoConfig, paymentId: string, now = Date.now()): Promise<boolean> {
  const created = Date.parse((await getPayment(cfg, paymentId)).created_at ?? "");
  // An unreadable date refunds: the buyer paid and got nothing.
  return !(now - created >= AUTO_REFUND_DAYS * DAY_SECONDS * 1000);
}

/** A full refund, for a payment that couldn't be shown. */
export async function refundPayment(cfg: DodoConfig, paymentId: string, reason: string): Promise<void> {
  const refund = await call<{ status?: string }>(cfg, "POST", "/refunds", { payment_id: paymentId, reason });
  // A 200 can still carry a refusal; counted as done, the buyer would never get the money back.
  if (refund.status === "failed") throw new Error(`Dodo refused the refund of ${paymentId}`);
}

const webhookKey = (secret: string) => Buffer.from(secret.replace(/^whsec_/, ""), "base64");

/**
 * Proves a booking id came from our checkout. A product's public payment link accepts any
 * metadata, and Dodo keeps its fees on a refund, so made-up ids must not be refunded unasked.
 */
export function signBooking(secret: string, bookingId: string): string {
  return createHmac("sha256", webhookKey(secret)).update(`booking:${bookingId}`).digest("hex");
}

/** Standard Webhooks: HMAC-SHA256 over `{id}.{timestamp}.{body}`, keyed by the base64 secret. */
export function verifyWebhook(secret: string, headers: Headers, body: string, now = Date.now()): boolean {
  const id = headers.get("webhook-id");
  const ts = headers.get("webhook-timestamp");
  const sigs = headers.get("webhook-signature");
  if (!id || !ts || !sigs) return false;
  // Rejecting old timestamps stops a captured request from being replayed later.
  if (!/^\d+$/.test(ts) || Math.abs(now / 1000 - Number(ts)) > TOLERANCE_SECONDS) return false;

  const expected = createHmac("sha256", webhookKey(secret)).update(`${id}.${ts}.${body}`).digest();
  // Several entries during a secret rotation; any one matching is enough.
  return sigs.split(" ").some((entry) => {
    const [version, sig] = entry.split(",");
    if (version !== "v1" || !sig) return false;
    const given = Buffer.from(sig, "base64");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

/** The fields read from payment, refund and dispute events; each carries the payment's id. */
export type DodoEvent = {
  type: string;
  data?: {
    payment_id?: string;
    metadata?: Record<string, string | number | boolean>;
    /** Refund events only. */
    is_partial?: boolean;
  };
};
