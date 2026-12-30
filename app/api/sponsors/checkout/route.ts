import { randomUUID } from "node:crypto";
import { ADVERTISE_PATH, HOLD_SECONDS, LOGO_MAX_BYTES } from "@/lib/sponsors/config";
import { createCheckout, dodoConfig, signBooking } from "@/lib/sponsors/dodo";
import { noStoreJson, parseForm, readBody, sameOrigin, siteKey, visitorKey } from "@/lib/sponsors/request";
import {
  checkoutAllowed,
  holdSlot,
  lockVisitor,
  type PendingSponsor,
  refundAttempt,
  releaseHold,
  releaseOwnHold,
  releaseVisitorHold,
  unlockVisitor,
} from "@/lib/sponsors/slots";
import {
  BOOKING_ID,
  type FieldErrors,
  logoBytesError,
  logoError,
  sniffLogo,
  sponsorUrl,
  validateFields,
} from "@/lib/sponsors/validate";

export const dynamic = "force-dynamic";

const reply = (status: number, body: { errors?: FieldErrors; error?: string; checkoutUrl?: string }) =>
  noStoreJson(status, body);

export async function POST(req: Request) {
  const cfg = dodoConfig();
  if (!cfg) return reply(503, { error: "Sponsorships aren't open yet." });
  if (!sameOrigin(req)) return reply(403, { error: "Start checkout from the advertise page." });

  // Twice the logo leaves room for the text fields and the multipart framing.
  const body = await readBody(req, 2 * LOGO_MAX_BYTES).catch(() => undefined);
  if (body === undefined) return reply(400, { error: "Couldn't read the form." });
  if (!body) {
    return reply(413, { errors: { logo: `Keep the logo under ${LOGO_MAX_BYTES / 1024} KB.` } });
  }

  let form: FormData;
  try {
    form = await parseForm(req, body);
  } catch {
    return reply(400, { error: "Couldn't read the form." });
  }
  const str = (k: string) => String(form.get(k) ?? "").trim();
  const fields = { slot: Number(str("slot")), name: str("name"), tagline: str("tagline"), url: str("url") };
  const errors = validateFields(fields);

  const file = form.get("logo");
  const logoFile = file instanceof File ? file : null;
  const sizeError = logoError(logoFile?.size ?? 0, logoFile?.type ?? "");
  const bytes = logoFile && !sizeError ? new Uint8Array(await logoFile.arrayBuffer()) : null;
  const logoType = bytes ? sniffLogo(bytes) : null;
  const logoProblem = sizeError ?? (bytes ? logoBytesError(bytes) : undefined);
  if (logoProblem) errors.logo = logoProblem;
  if (Object.keys(errors).length > 0 || !bytes || !logoType) return reply(400, { errors });

  const visitor = visitorKey(req.headers, cfg.webhookSecret);
  // The store being down is a 503 the form can show, not a bare 500.
  const allowed = visitor
    ? await checkoutAllowed(visitor, siteKey(req.headers, cfg.webhookSecret)).catch(() => null)
    : true;
  if (allowed === null) return reply(503, { error: "Checkout is unavailable right now. Try again in a minute." });
  if (!allowed) return reply(429, { error: "Too many checkouts from here. Try again later." });

  const pending: PendingSponsor = {
    id: randomUUID(),
    slot: fields.slot,
    name: fields.name,
    tagline: fields.tagline,
    url: (sponsorUrl(fields.url) as URL).href,
    logoType,
  };
  const previous = str("hold");
  let held: boolean;
  let locked = false;
  try {
    if (visitor) locked = await lockVisitor(visitor);
    if (visitor && !locked) {
      return reply(429, { error: "Another checkout from here is starting. Try again in a minute." });
    }
    // Back from Dodo without paying: the buyer's own hold mustn't lock them out of their slot.
    if (BOOKING_ID.test(previous)) await releaseOwnHold(previous).catch(() => undefined);
    if (visitor) await releaseVisitorHold(visitor).catch(() => undefined);
    held = await holdSlot(pending, bytes, visitor);
  } catch (err) {
    console.error("sponsor hold failed", err);
    await releaseHold(pending).catch(() => undefined);
    return reply(503, { error: "Checkout couldn't start. Try again in a minute." });
  } finally {
    if (visitor && locked) await unlockVisitor(visitor).catch(() => undefined);
  }
  if (!held) {
    if (visitor) await refundAttempt(visitor).catch(() => undefined);
    return reply(409, { errors: { slot: "That slot was just taken. Pick another." } });
  }

  const origin = new URL(req.url).origin;
  try {
    const checkoutUrl = await createCheckout(cfg, {
      productId: cfg.productId,
      metadata: {
        sponsor_id: pending.id,
        slot: pending.slot,
        booking_sig: signBooking(cfg.webhookSecret, pending.id),
      },
      returnUrl: `${origin}${ADVERTISE_PATH}?checkout=done&slot=${pending.slot}`,
      // Carries the booking, so a buyer who backs out can retry their slot at once.
      cancelUrl: `${origin}${ADVERTISE_PATH}?slot=${pending.slot}&hold=${pending.id}`,
      // With the hold: paid later, the slot may be gone and the buyer charged only to be refunded.
      expiresInMinutes: HOLD_SECONDS / 60,
    });
    return reply(200, { checkoutUrl });
  } catch (err) {
    console.error("sponsor checkout failed", err);
    await releaseHold(pending).catch(() => undefined);
    return reply(502, { error: "Checkout couldn't start. Try again in a minute." });
  }
}
