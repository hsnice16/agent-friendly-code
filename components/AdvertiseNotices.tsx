import Link from "next/link";

import { track } from "@/lib/analytics-events";
import {
  ADVERTISE_PATH,
  HOLD_SECONDS,
  REFUNDS_ANCHOR,
  SLOT_DAYS,
  SPONSOR_PRICE_USD,
  SPONSOR_SLOTS,
} from "@/lib/sponsors/config";
import { CONTACT_EMAIL } from "@/lib/version";
import { ReturnNotice } from "./ReturnNotice";

/** `paid` only when Dodo's return URL said the charge succeeded. */
export function CheckoutReturn({ paid }: { paid: boolean }) {
  return (
    <ReturnNotice role="status">
      <p className="m-0 text-[15px] font-semibold text-ink">
        {paid ? "Payment received. Thank you!" : "Back from checkout."}
      </p>
      <p className="m-0 mt-1.5 text-[14px] text-ink-dim">
        {paid ? (
          <>
            Your slot goes live within a few minutes, once Dodo Payments confirms the payment, and stays up for{" "}
            {SLOT_DAYS} days. Dodo Payments emails your receipt.
          </>
        ) : (
          <>
            If you completed the payment, your slot goes live within a few minutes and Dodo Payments emails your
            receipt. If it doesn&apos;t appear, email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="prose-link">
              {CONTACT_EMAIL}
            </a>
            .
          </>
        )}
      </p>
    </ReturnNotice>
  );
}

/** Back without paying. `full`: every slot has sold since, so there is no form to return to. */
export function CheckoutNotice({
  outcome,
  full,
  restored,
}: {
  outcome: "failed" | "cancelled";
  full: boolean;
  restored: boolean;
}) {
  return outcome === "failed" ? (
    <ReturnNotice role="alert">
      The payment didn&apos;t go through, so nothing was charged.{!full && " Check the form and try again."}
    </ReturnNotice>
  ) : (
    <ReturnNotice role="status">
      You left checkout, so nothing was charged.
      {restored && !full && " Your text is still here; choose the logo again."}
    </ReturnNotice>
  );
}

export function PaymentTerms() {
  return (
    <p className="m-0 mt-1.5 text-[12.5px] text-muted">
      Payments are handled by Dodo Payments, our merchant of record. By paying you agree to the{" "}
      <Link href="/terms" prefetch={false} className="prose-link">
        Terms
      </Link>{" "}
      and the{" "}
      <Link href={`${ADVERTISE_PATH}#${REFUNDS_ANCHOR}`} prefetch={false} className="prose-link">
        Refund policy
      </Link>
      .
    </p>
  );
}

export function SlotsUnavailable({ onRetry }: { onRetry: () => void }) {
  return (
    <p role="alert" className="m-0 text-[13px] text-bad">
      Couldn&apos;t load the slots.{" "}
      <button type="button" className="tap-target cursor-pointer prose-link" onClick={onRetry}>
        Try again
      </button>
    </p>
  );
}

export function SlotsFull() {
  return (
    <p className="m-0 text-[14.5px] text-ink-dim">
      All {SPONSOR_SLOTS} slots are taken. Each runs for {SLOT_DAYS} days, so one opens soon; check back.
    </p>
  );
}

/** In place of the hold note while checkout is switched off. */
function BookingSoon() {
  return (
    <p className="m-0 mt-2 text-[12.5px] text-muted">
      To hear when it opens, email{" "}
      <a
        href={`mailto:${CONTACT_EMAIL}?subject=Sponsor%20slot`}
        className="prose-link"
        onClick={() => track({ name: "advertise_interest" })}
      >
        {CONTACT_EMAIL}
      </a>
      . Meanwhile, the preview shows how your slot will look.
    </p>
  );
}

// Not `disabled` while sending: that would drop keyboard focus to the page.
export function PayButton({
  open,
  ready,
  sending,
  slotOnly,
}: {
  open: boolean;
  ready: boolean;
  sending: boolean;
  /** Every field is filled and only a slot is missing: the one picked was taken. */
  slotOnly: boolean;
}) {
  return (
    <div>
      <button type="submit" className="btn-primary text-balance" disabled={!ready && !sending} aria-disabled={sending}>
        {!open ? (
          "Booking opens soon"
        ) : sending ? (
          "Opening checkout…"
        ) : (
          <>
            Continue to payment<span className="max-sm:hidden"> ·</span> ${SPONSOR_PRICE_USD} for {SLOT_DAYS} days
          </>
        )}
      </button>
      {open ? (
        <p className="m-0 mt-2 text-[12.5px] text-muted">
          {ready || sending
            ? `Your slot is held for ${HOLD_SECONDS / 60} minutes while you check out.`
            : slotOnly
              ? "Pick another slot to continue."
              : "Fill in every field to continue."}
        </p>
      ) : (
        <BookingSoon />
      )}
      <PaymentTerms />
    </div>
  );
}
