import type { DodoEvent } from "./dodo";
import { activatePromotion, endPromotion, isPromotionActivated } from "./promoted";
import { activate, end, isActivated, markRefunded, wasRefunded } from "./slots";

/** What the route must still do with Dodo after the store is updated. */
export type FollowUp = "none" | "refund";

/**
 * Did this payment buy the product its booking is for? Metadata alone can't say:
 * a static payment link for a cheaper product can carry any booking's id.
 */
export type PaidFor = (paymentId: string, kind: "sponsor" | "promote") => Promise<boolean>;

/**
 * Safe to run twice for one event: Dodo retries. `refund` means the buyer paid
 * but nothing could be shown, so the payment must go back.
 */
export async function handlePaymentEvent(event: DodoEvent, paidFor: PaidFor): Promise<FollowUp> {
  const paymentId = event.data?.payment_id;
  // Signed, but it still ends up in store keys and a Dodo URL path.
  if (!paymentId || !/^pay_[A-Za-z0-9]{1,64}$/.test(paymentId)) return "none";

  const meta = event.data?.metadata;
  const sponsorId = typeof meta?.sponsor_id === "string" ? meta.sponsor_id : undefined;
  const promoId = typeof meta?.promo_id === "string" ? meta.promo_id : undefined;
  const takeDown = async () => {
    await end(paymentId, sponsorId);
    await endPromotion(paymentId, promoId);
  };

  switch (event.type) {
    case "payment.succeeded": {
      // A refunded payment stays refunded, even if a slot has opened since. An earlier
      // attempt may have shown it and then failed, before the refund could find it.
      if (await wasRefunded(paymentId)) {
        await takeDown();
        return "none";
      }
      if (promoId) {
        if (await isPromotionActivated(paymentId)) return "none";
        if (!(await paidFor(paymentId, "promote"))) return "refund";
        if ((await activatePromotion(promoId, paymentId)) !== "live") return "refund";
        // A refund that landed mid-activation found nothing to end.
        if (await wasRefunded(paymentId)) await takeDown();
        return "none";
      }
      if (await isActivated(paymentId)) return "none";
      // Not one of ours: another product on the same Dodo account.
      if (!sponsorId) return "none";
      if (!(await paidFor(paymentId, "sponsor"))) return "refund";
      if ((await activate(sponsorId, { paymentId })) !== "live") return "refund";
      if (await wasRefunded(paymentId)) await takeDown();
      return "none";
    }
    // Refunding a payment in the Dodo dashboard is how a rule-breaking slot or promotion is removed.
    case "refund.succeeded":
    case "dispute.opened":
    // Visa's automatic resolutions arrive as `lost`, and may skip `opened`.
    case "dispute.accepted":
    case "dispute.lost":
      // Part of the price back is goodwill; the buyer still paid for the slot.
      if (event.type === "refund.succeeded" && event.data?.is_partial) return "none";
      // Webhooks arrive in any order: the mark stops a later payment.succeeded from showing it.
      await markRefunded(paymentId);
      await takeDown();
      return "none";
    // The mark stays: cleared, a redelivery could bring back a slot taken down by hand.
    case "refund.failed":
      console.error(`sponsor: refund of ${paymentId} failed; refund it by hand in Dodo`);
      return "none";
    default:
      return "none";
  }
}
