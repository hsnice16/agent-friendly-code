import type { DodoEvent } from "./dodo";
import { activatePromotion, endPromotion, isPromotionActivated } from "./promoted";
import { activate, end, isActivated, markRefunded, wasRefunded } from "./slots";

/**
 * What the route must still do. `review`: money came in that our checkout didn't start, so a person decides.
 */
export type FollowUp = "none" | "refund" | "review";

/**
 * Did this payment buy the product its booking is for? Metadata alone can't say:
 * a static payment link for a cheaper product can carry any booking's id.
 */
type PaidFor = (paymentId: string, kind: "sponsor" | "promote") => Promise<boolean>;

export type PaymentChecks = {
  paidFor: PaidFor;
  fullyRefunded: (paymentId: string) => Promise<boolean>;
  /** Did our checkout issue this booking id? */
  issued: (bookingId: string, signature: unknown) => boolean;
};

/**
 * Safe to run twice for one event: Dodo retries. `refund` means the buyer paid
 * but nothing could be shown, so the payment must go back.
 */
export async function handlePaymentEvent(event: DodoEvent, checks: PaymentChecks): Promise<FollowUp> {
  const paymentId = event.data?.payment_id;
  // Signed, but it still ends up in store keys and a Dodo URL path.
  if (!paymentId || !/^pay_[A-Za-z0-9]{1,64}$/.test(paymentId)) return "none";

  const meta = event.data?.metadata;
  const sponsorId = typeof meta?.sponsor_id === "string" ? meta.sponsor_id : undefined;
  const promoId = typeof meta?.promo_id === "string" ? meta.promo_id : undefined;
  const bookingId = promoId ?? sponsorId;
  const giveBack = (): FollowUp => (bookingId && checks.issued(bookingId, meta?.booking_sig) ? "refund" : "review");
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
        if (!(await checks.paidFor(paymentId, "promote"))) return giveBack();
        if ((await activatePromotion(promoId, paymentId)) !== "live") return giveBack();
        // A refund that landed mid-activation found nothing to end.
        if (await wasRefunded(paymentId)) await takeDown();
        return "none";
      }
      if (await isActivated(paymentId)) return "none";
      if (!sponsorId) {
        // Our product through its bare payment link, or another product on the same Dodo account.
        const ours = (await checks.paidFor(paymentId, "sponsor")) || (await checks.paidFor(paymentId, "promote"));
        return ours ? "review" : "none";
      }
      if (!(await checks.paidFor(paymentId, "sponsor"))) return giveBack();
      if ((await activate(sponsorId, { paymentId })) !== "live") return giveBack();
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
      if (event.type === "refund.succeeded" && event.data?.is_partial && !(await checks.fullyRefunded(paymentId))) {
        return "none";
      }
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
