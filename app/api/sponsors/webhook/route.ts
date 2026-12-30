import { PROMOTE_PRICE_USD, SPONSOR_PRICE_USD } from "@/lib/sponsors/config";
import {
  autoRefundable,
  type DodoEvent,
  dodoConfig,
  fullyRefunded,
  paymentBought,
  refundPayment,
  signBooking,
  verifyWebhook,
} from "@/lib/sponsors/dodo";
import { readBody } from "@/lib/sponsors/request";
import { claimRefund, markRefunded } from "@/lib/sponsors/slots";
import { handlePaymentEvent, type PaymentChecks } from "@/lib/sponsors/webhook";

export const dynamic = "force-dynamic";

const HANDLED = /^(payment|refund|dispute)\./;

export async function POST(req: Request) {
  const cfg = dodoConfig();
  if (!cfg) return new Response("Not configured", { status: 503 });

  const raw = await readBody(req, 1_000_000);
  if (!raw) return new Response("Too large", { status: 413 });

  // The signature covers the raw bytes, so parse only after verifying.
  const body = new TextDecoder().decode(raw);
  if (!verifyWebhook(cfg.webhookSecret, req.headers, body)) return new Response("Bad signature", { status: 401 });

  let event: DodoEvent;
  try {
    event = JSON.parse(body);
  } catch {
    // Signed but unreadable: a retry would carry the same bytes.
    return new Response("Bad body", { status: 400 });
  }
  if (!HANDLED.test(event?.type ?? "")) return new Response(null, { status: 204 });

  try {
    const paymentId = event.data?.payment_id;
    const checks: PaymentChecks = {
      paidFor: (id, kind) => {
        const product = kind === "sponsor" ? cfg.productId : cfg.promoteProductId;
        const usd = kind === "sponsor" ? SPONSOR_PRICE_USD : PROMOTE_PRICE_USD;
        return product ? paymentBought(cfg, id, product, usd) : Promise.resolve(false);
      },
      fullyRefunded: (id) => fullyRefunded(cfg, id),
      issued: (bookingId, signature) => signature === signBooking(cfg.webhookSecret, bookingId),
    };
    const next = await handlePaymentEvent(event, checks);
    if (next === "review") {
      console.error(`sponsor: payment ${paymentId} didn't come from our checkout; check it by hand in Dodo`);
    }
    if (next === "refund" && paymentId) {
      if (!(await autoRefundable(cfg, paymentId))) {
        console.error(`sponsor: nothing to show for old payment ${paymentId}; not refunded, check it by hand`);
        return new Response(null, { status: 204 });
      }
      // Another attempt holds the claim and may yet fail; a 204 here would end Dodo's retries.
      if (!(await claimRefund(paymentId))) return new Response("Refund in progress", { status: 500 });
      // Marked refunded only once Dodo has it: a failure leaves just the short claim, so a retry tries again.
      await refundPayment(cfg, paymentId, "Nothing could be shown for this payment.");
      await markRefunded(paymentId);
      console.error(`sponsor: nothing to show for payment ${paymentId}; refund requested`);
    }
  } catch (err) {
    // A 5xx makes Dodo retry, which the handler tolerates.
    console.error(
      `sponsor webhook failed: ${event.type} ${event.data?.payment_id}; the buyer may be owed a refund`,
      err,
    );
    return new Response("Retry", { status: 500 });
  }
  return new Response(null, { status: 204 });
}
