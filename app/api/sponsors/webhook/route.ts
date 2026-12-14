import { type DodoEvent, dodoConfig, refundPayment, verifyWebhook } from "@/lib/sponsors/dodo";
import { markRefunded, unmarkRefunded } from "@/lib/sponsors/slots";
import { handlePaymentEvent } from "@/lib/sponsors/webhook";

export const dynamic = "force-dynamic";

const HANDLED = /^(payment|refund|dispute)\./;

export async function POST(req: Request) {
  const cfg = dodoConfig();
  if (!cfg) return new Response("Not configured", { status: 503 });

  // The signature covers the raw bytes, so parse only after verifying.
  const body = await req.text();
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
    if ((await handlePaymentEvent(event)) === "refund" && paymentId && (await markRefunded(paymentId))) {
      try {
        await refundPayment(cfg, paymentId, "No sponsor slot was free when the payment arrived.");
      } catch (err) {
        await unmarkRefunded(paymentId);
        throw err;
      }
      console.error(`sponsor: no slot free for payment ${paymentId}; refunded`);
    }
  } catch (err) {
    // A 5xx makes Dodo retry, which the handler tolerates.
    console.error("sponsor webhook failed", err);
    return new Response("Retry", { status: 500 });
  }
  return new Response(null, { status: 204 });
}
