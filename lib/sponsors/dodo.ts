import { createHmac, timingSafeEqual } from "node:crypto";

// Plain fetch over the SDK: two calls don't justify a dependency in every server bundle.

const TOLERANCE_SECONDS = 5 * 60;

export type DodoConfig = { apiKey: string; productId: string; webhookSecret: string; base: string };

/** Null until all three are set, so the page can say checkout is closed instead of failing at pay time. */
export function dodoConfig(): DodoConfig | null {
  const apiKey = process.env.DODO_PAYMENTS_API_KEY;
  const productId = process.env.DODO_SPONSOR_PRODUCT_ID;
  const webhookSecret = process.env.DODO_WEBHOOK_SECRET;
  if (!apiKey || !productId || !webhookSecret) return null;
  // A key works only against its own mode's host.
  const base = apiKey.startsWith("dodo_live_") ? "https://live.dodopayments.com" : "https://test.dodopayments.com";
  return { apiKey, productId, webhookSecret, base };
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
  opts: { pendingId: string; slot: number; returnUrl: string; cancelUrl: string },
): Promise<string> {
  const session = await call<{ checkout_url: string | null }>(cfg, "POST", "/checkouts", {
    product_cart: [{ product_id: cfg.productId, quantity: 1 }],
    return_url: opts.returnUrl,
    cancel_url: opts.cancelUrl,
    metadata: { sponsor_id: opts.pendingId, slot: opts.slot },
    // The page states the price in US dollars; letting the buyer switch currency would contradict it.
    feature_flags: { allow_discount_code: false, allow_currency_selection: false },
  });
  if (!session.checkout_url) throw new Error("Dodo returned no checkout_url");
  return session.checkout_url;
}

/** A full refund, for a payment whose slot was lost to a race. */
export async function refundPayment(cfg: DodoConfig, paymentId: string, reason: string): Promise<void> {
  await call(cfg, "POST", "/refunds", { payment_id: paymentId, reason });
}

/** Standard Webhooks: HMAC-SHA256 over `{id}.{timestamp}.{body}`, keyed by the base64 secret. */
export function verifyWebhook(secret: string, headers: Headers, body: string, now = Date.now()): boolean {
  const id = headers.get("webhook-id");
  const ts = headers.get("webhook-timestamp");
  const sigs = headers.get("webhook-signature");
  if (!id || !ts || !sigs) return false;
  // Rejecting old timestamps stops a captured request from being replayed later.
  if (!/^\d+$/.test(ts) || Math.abs(now / 1000 - Number(ts)) > TOLERANCE_SECONDS) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${ts}.${body}`).digest();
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
    customer?: { email?: string };
  };
};
