import type { DodoEvent } from "./dodo";
import { activate, end, isActivated, wasRefunded } from "./slots";

/** What the route must still do with Dodo after the store is updated. */
export type FollowUp = "none" | "refund";

/**
 * Safe to run twice for one event: Dodo retries. `refund` means the buyer paid
 * but no slot could be shown, so the payment must go back.
 */
export async function handlePaymentEvent(event: DodoEvent): Promise<FollowUp> {
  const paymentId = event.data?.payment_id;
  if (!paymentId) return "none";

  switch (event.type) {
    case "payment.succeeded": {
      // A refunded payment stays refunded, even if a slot has opened since.
      if ((await isActivated(paymentId)) || (await wasRefunded(paymentId))) return "none";
      const pendingId = event.data?.metadata?.sponsor_id;
      // Not a sponsor checkout: another product on the same Dodo account.
      if (typeof pendingId !== "string") return "none";
      const result = await activate(pendingId, { paymentId, email: event.data?.customer?.email ?? null });
      return result === "live" ? "none" : "refund";
    }
    // Refunding a payment in the Dodo dashboard is how a rule-breaking slot is removed.
    case "refund.succeeded":
    case "dispute.opened":
      await end(paymentId);
      return "none";
    default:
      return "none";
  }
}
