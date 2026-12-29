import { repoKey } from "../utils/repo-path";
import { PROMOTE_DAYS } from "./config";
import { sponsorKv, sponsorStoreReady } from "./kv";
import { CLAIM_SECONDS, DAY_SECONDS, KEEP_AFTER_END_SECONDS, PENDING_SECONDS, parseRecord } from "./records";

/** Scores at checkout; /api/promoted swaps in the board's while the repo is on it. */
type PromotedScores = { overall: number; models: Record<string, number> };

export type PendingPromotion = {
  id: string;
  host: string;
  owner: string;
  name: string;
  stars: number | null;
  description: string | null;
  /** On its host. */
  url: string;
  /** The repo page when the repo is on the board, else its Live Score page. */
  path: string;
  scores: PromotedScores;
  /** Its place on each board, by "overall" or agent id; none when it's off the board. */
  ranks: Record<string, number>;
  /** Its README shows our badge. */
  badge?: true;
};

type PromotionRecord = PendingPromotion & {
  paymentId: string;
  /** ISO; the promotion shows until then. */
  paidThrough: string;
  since: string;
};

export type PublicPromotion = Omit<PendingPromotion, "id"> & { house?: true };

const INDEX = "promo:index";
const pendingKey = (id: string) => `promo:pending:${id}`;
const liveKey = (id: string) => `promo:live:${id}`;
const paymentKey = (paymentId: string) => `promo:payment:${paymentId}`;
const activatingKey = (id: string) => `promo:activating:${id}`;
const repoLockKey = (repo: string) => `promo:repo-lock:${repo}`;

const showing = (r: PromotionRecord | null, now = Date.now()): r is PromotionRecord =>
  r !== null && Date.parse(r.paidThrough) > now;

export async function savePending(p: PendingPromotion): Promise<void> {
  await sponsorKv().set(pendingKey(p.id), JSON.stringify(p), { ex: PENDING_SECONDS });
}

async function liveRecords(): Promise<PromotionRecord[]> {
  const kv = sponsorKv();
  const ids = await kv.smembers(INDEX);
  if (ids.length === 0) return [];
  const records = (await kv.mget(ids.map(liveKey))).map((r) => parseRecord<PromotionRecord>(r));
  // An ended promotion's key expires on its own; its index entry is dropped here.
  await Promise.all(ids.filter((_, i) => !showing(records[i])).map((id) => kv.srem(INDEX, id)));
  return records.filter((r): r is PromotionRecord => showing(r));
}

/** Every showing promotion, one per repo. */
export async function publicPromotions(): Promise<PublicPromotion[]> {
  if (!sponsorStoreReady()) return [];
  const byRepo = new Map<string, PromotionRecord>();
  for (const r of await liveRecords()) byRepo.set(repoKey(r), r);
  return [...byRepo.values()].map(({ host, owner, name, stars, description, url, path, scores, ranks }) => ({
    host,
    owner,
    name,
    stars,
    description,
    url,
    path,
    scores,
    ranks,
  }));
}

const RUN_MS = PROMOTE_DAYS * DAY_SECONDS * 1000;
const endOf = (r: PromotionRecord) => Date.parse(r.paidThrough);

/** A repo's showing and queued runs, back to back, first to end first. */
async function runsOf(repo: { host: string; owner: string; name: string }): Promise<PromotionRecord[]> {
  const key = repoKey(repo);
  return (await liveRecords()).filter((r) => repoKey(r) === key).sort((a, b) => endOf(a) - endOf(b));
}

async function saveRun(run: Omit<PromotionRecord, "paidThrough">, end: number): Promise<void> {
  const kv = sponsorKv();
  const ex = Math.ceil((end - Date.now()) / 1000) + KEEP_AFTER_END_SECONDS;
  const record: PromotionRecord = { ...run, paidThrough: new Date(end).toISOString() };
  await kv.set(liveKey(run.id), JSON.stringify(record), { ex });
  await kv.sadd(INDEX, run.id);
  // Last: until it's written the payment doesn't count as activated, so a retry redoes the rest.
  await kv.set(paymentKey(run.paymentId), run.id, { ex });
}

/** One change to a repo's runs at a time: two payments at once would both start after the same run. */
async function withRepoLock(repo: string, paymentId: string, change: () => Promise<void>): Promise<void> {
  const kv = sponsorKv();
  if (!(await kv.set(repoLockKey(repo), paymentId, { nx: true, ex: CLAIM_SECONDS }))) {
    throw new Error(`promotion for ${repo} is already changing`);
  }
  try {
    await change();
  } finally {
    if ((await kv.get(repoLockKey(repo))) === paymentId) await kv.del(repoLockKey(repo));
  }
}

/**
 * "unknown": the checkout expired before payment arrived, so the payment needs a
 * refund. Throws while another delivery for the same checkout is mid-activation;
 * the 5xx makes Dodo retry.
 */
export async function activatePromotion(pendingId: string, paymentId: string): Promise<"live" | "unknown"> {
  const kv = sponsorKv();
  if (!(await kv.set(activatingKey(pendingId), paymentId, { nx: true, ex: CLAIM_SECONDS }))) {
    throw new Error(`promotion ${pendingId} is already activating`);
  }
  try {
    if (await kv.get(paymentKey(paymentId))) return "live";
    const pending = parseRecord<PendingPromotion>(await kv.get(pendingKey(pendingId)));
    if (!pending) return "unknown";
    // Paid twice, with the booking left behind by a failed cleanup: saving would overwrite the first buyer's run.
    const earlier = parseRecord<PromotionRecord>(await kv.get(liveKey(pendingId)));
    if (earlier && earlier.paymentId !== paymentId) return "unknown";
    await withRepoLock(repoKey(pending), paymentId, async () => {
      const now = Date.now();
      const runs = await runsOf(pending);
      // Left by a save that failed part-way. It keeps its dates: a run bought since is queued behind them.
      const own = runs.find((r) => r.id === pending.id);
      // A repo already showing gets its days after the current run, not alongside it.
      const end = own ? endOf(own) : Math.max(now, ...runs.map(endOf)) + RUN_MS;
      await saveRun({ ...pending, paymentId, since: new Date(now).toISOString() }, end);
    });
    await kv.del(pendingKey(pending.id));
    return "live";
  } finally {
    // Only our own claim: past its expiry another delivery may hold it.
    if ((await kv.get(activatingKey(pendingId))) === paymentId) await kv.del(activatingKey(pendingId));
  }
}

export async function isPromotionActivated(paymentId: string): Promise<boolean> {
  return (await sponsorKv().get(paymentKey(paymentId))) !== null;
}

/**
 * Takes the promotion down now: its payment was refunded or disputed. `bookingId` finds
 * one whose activation failed before the payment index was written.
 */
export async function endPromotion(paymentId: string, bookingId?: string): Promise<boolean> {
  const kv = sponsorKv();
  const id = (await kv.get(paymentKey(paymentId))) ?? bookingId;
  const ended = id ? parseRecord<PromotionRecord>(await kv.get(liveKey(id))) : null;
  if (ended?.paymentId !== paymentId) return false;
  await withRepoLock(repoKey(ended), paymentId, async () => {
    const now = Date.now();
    if (endOf(ended) > now) {
      // Later runs move up: left in place, they would still cover the refunded days.
      // The ended run goes last, so a retry after a failure part-way lands on the same dates.
      let start = Math.max(now, endOf(ended) - RUN_MS);
      for (const run of await runsOf(ended)) {
        if (run.id === ended.id || endOf(run) < endOf(ended)) continue;
        start += RUN_MS;
        await saveRun(run, start);
      }
    }
    await kv.srem(INDEX, ended.id);
    await kv.del(liveKey(ended.id), paymentKey(paymentId));
  });
  return true;
}
