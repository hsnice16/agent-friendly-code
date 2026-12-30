import { randomUUID } from "node:crypto";
import { latestLiveScore } from "@/lib/live-score/cached";
import { parseRepoUrl } from "@/lib/repo-url";
import { PROMOTE_PATH, URL_MAX } from "@/lib/sponsors/config";
import { createCheckout, dodoConfig, signBooking } from "@/lib/sponsors/dodo";
import { promoteTarget } from "@/lib/sponsors/promote-target";
import { savePending } from "@/lib/sponsors/promoted";
import { noStoreJson, parseForm, readBody, sameOrigin, siteKey, visitorKey } from "@/lib/sponsors/request";
import { checkoutAllowed } from "@/lib/sponsors/slots";

export const dynamic = "force-dynamic";
// A repo off the board is scored first, which can take most of a minute.
export const maxDuration = 60;

const reply = (status: number, body: { error?: string; checkoutUrl?: string }) => noStoreJson(status, body);

export async function POST(req: Request) {
  const cfg = dodoConfig();
  if (!cfg?.promoteProductId) return reply(503, { error: "Promotions aren't open yet." });
  if (!sameOrigin(req)) return reply(403, { error: "Start checkout from the promote page." });

  const body = await readBody(req, 10_000).catch(() => undefined);
  if (body === undefined) return reply(400, { error: "Couldn't read the form." });
  if (!body) return reply(413, { error: "Paste a GitHub, GitLab or Bitbucket repo link." });

  let form: FormData;
  try {
    form = await parseForm(req, body);
  } catch {
    return reply(400, { error: "Couldn't read the form." });
  }
  const url = String(form.get("repo") ?? "").trim();
  if (!url || url.length > URL_MAX) return reply(400, { error: "Paste a GitHub, GitLab or Bitbucket repo link." });

  if (!parseRepoUrl(url)) return reply(400, { error: "Paste a GitHub, GitLab or Bitbucket repo link." });

  const visitor = visitorKey(req.headers, cfg.webhookSecret);
  // After the cheap link check, so a typo doesn't spend one; before scoring, which spends GitHub API quota.
  // The store being down is a 503 the form can show, not a bare 500.
  const allowed = visitor
    ? await checkoutAllowed(visitor, siteKey(req.headers, cfg.webhookSecret)).catch(() => null)
    : true;
  if (allowed === null) return reply(503, { error: "Checkout is unavailable right now. Try again in a minute." });
  if (!allowed) return reply(429, { error: "Too many checkouts from here. Try again later." });

  let target: Awaited<ReturnType<typeof promoteTarget>>;
  try {
    target = await promoteTarget(url, latestLiveScore);
  } catch (err) {
    console.error("promote scoring failed", err);
    return reply(502, { error: "Couldn't score that repo just now. Try again in a minute." });
  }
  if ("error" in target) return reply(400, { error: target.error });

  const id = randomUUID();
  const origin = new URL(req.url).origin;
  const back = `${origin}${PROMOTE_PATH}`;
  try {
    await savePending({ id, ...target });
    const checkoutUrl = await createCheckout(cfg, {
      productId: cfg.promoteProductId,
      metadata: { promo_id: id, booking_sig: signBooking(cfg.webhookSecret, id) },
      // With the repo, so a declined buyer needn't paste it again.
      returnUrl: `${back}?promote=done&repo=${encodeURIComponent(target.url)}`,
      cancelUrl: `${back}?promote=cancelled&repo=${encodeURIComponent(target.url)}`,
    });
    return reply(200, { checkoutUrl });
  } catch (err) {
    console.error("promote checkout failed", err);
    return reply(502, { error: "Checkout couldn't start. Try again in a minute." });
  }
}
