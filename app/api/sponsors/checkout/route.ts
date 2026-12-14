import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ADVERTISE_PATH } from "@/lib/sponsors/config";
import { createCheckout, dodoConfig } from "@/lib/sponsors/dodo";
import { sameOrigin, visitorKey } from "@/lib/sponsors/request";
import {
  checkoutAllowed,
  holdSlot,
  type PendingSponsor,
  releaseHold,
  releaseOwnHold,
  releaseVisitorHold,
} from "@/lib/sponsors/slots";
import {
  BOOKING_ID,
  type FieldErrors,
  LOGO_MAX_SIDE,
  logoError,
  logoTooLarge,
  sniffLogo,
  sponsorUrl,
  validateFields,
} from "@/lib/sponsors/validate";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function reply(status: number, body: { errors?: FieldErrors; error?: string; checkoutUrl?: string }) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function POST(req: Request) {
  const cfg = dodoConfig();
  if (!cfg) return reply(503, { error: "Sponsorships aren't open yet." });
  if (!sameOrigin(req)) return reply(403, { error: "Start checkout from the advertise page." });

  let form: FormData;
  try {
    form = await req.formData();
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
  if (sizeError) errors.logo = sizeError;
  else if (!logoType) errors.logo = "Use a PNG, JPG or WebP logo.";
  else if (bytes && logoTooLarge(bytes, logoType)) {
    errors.logo = `Keep the logo within ${LOGO_MAX_SIDE} × ${LOGO_MAX_SIDE} pixels.`;
  }
  if (Object.keys(errors).length > 0 || !bytes || !logoType) return reply(400, { errors });

  const visitor = visitorKey(req.headers, cfg.webhookSecret);
  if (visitor && !(await checkoutAllowed(visitor))) {
    return reply(429, { error: "Too many checkouts from here. Try again in an hour." });
  }

  const pending: PendingSponsor = {
    id: randomUUID(),
    slot: fields.slot,
    name: fields.name,
    tagline: fields.tagline,
    url: (sponsorUrl(fields.url) as URL).href,
    logoType,
  };
  // Back from Dodo without paying: the buyer's own hold mustn't lock them out of their slot.
  const previous = str("hold");
  if (BOOKING_ID.test(previous)) await releaseOwnHold(previous).catch(() => undefined);
  if (visitor) await releaseVisitorHold(visitor).catch(() => undefined);

  let held: boolean;
  try {
    held = await holdSlot(pending, bytes, visitor);
  } catch (err) {
    console.error("sponsor hold failed", err);
    await releaseHold(pending).catch(() => undefined);
    return reply(503, { error: "Checkout couldn't start. Try again in a minute." });
  }
  if (!held) {
    return reply(409, { errors: { slot: "That slot was just taken. Pick another." } });
  }

  const origin = new URL(req.url).origin;
  try {
    const checkoutUrl = await createCheckout(cfg, {
      pendingId: pending.id,
      slot: pending.slot,
      // Both carry the booking, so a buyer back from a declined card or a back-out can retry their slot at once.
      returnUrl: `${origin}${ADVERTISE_PATH}?checkout=done&slot=${pending.slot}&hold=${pending.id}`,
      cancelUrl: `${origin}${ADVERTISE_PATH}?slot=${pending.slot}&hold=${pending.id}`,
    });
    return reply(200, { checkoutUrl });
  } catch (err) {
    console.error("sponsor checkout failed", err);
    await releaseHold(pending);
    return reply(502, { error: "Checkout couldn't start. Try again in a minute." });
  }
}
