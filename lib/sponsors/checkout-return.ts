export type CheckoutOutcome = "paid" | "pending" | "failed";

/**
 * Reads the `status` Dodo appends to the return URL. Only a stated failure says no charge
 * went through; a missing or unfamiliar value gets the hedged message, not a wrong one.
 */
export function checkoutOutcome(params: URLSearchParams): CheckoutOutcome {
  const status = params.get("status");
  if (status === "succeeded") return "paid";
  return status === "failed" || status === "cancelled" ? "failed" : "pending";
}
