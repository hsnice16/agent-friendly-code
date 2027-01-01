/**
 * Takes a sponsor slot or promotion down without a refund: Dodo refuses one when the
 * balance is short or the payment is over 30 days old.
 *
 *   node --env-file=<production env> --import tsx scripts/takedown.ts pay_...
 */
import { endPromotion } from "../lib/sponsors/promoted";
import { end, markRefunded } from "../lib/sponsors/slots";

const paymentId = process.argv[2] ?? "";

if (!/^pay_[A-Za-z0-9]{1,64}$/.test(paymentId)) {
  console.error("Usage: takedown.ts pay_...");
  process.exit(1);
}
// Without the store's credentials this would "succeed" on an empty in-memory store.
if (
  !(process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL) ||
  !(process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN)
) {
  console.error("Set KV_REST_API_URL and KV_REST_API_TOKEN to the store to change.");
  process.exit(1);
}

const live = process.env.DODO_PAYMENTS_API_KEY?.startsWith("dodo_live_") ?? true;

async function main(): Promise<void> {
  // First: it stops a late payment.succeeded from showing it again.
  await markRefunded(paymentId);
  const ended = (await end(paymentId)) || (await endPromotion(paymentId));
  console.log(`${live ? "live" : "test"} store: ${ended ? "taken down" : "nothing showing for that payment"}`);
  if (!ended) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
