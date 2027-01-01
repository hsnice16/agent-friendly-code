import { HOLD_SECONDS, type LogoType, SLOT_DAYS, SPONSOR_SLOTS } from "./config";
import { sponsorKv, sponsorStoreReady } from "./kv";
import { CLAIM_SECONDS, DAY_SECONDS, KEEP_AFTER_END_SECONDS, PENDING_SECONDS, parseRecord } from "./records";

/** What the buyer submitted, kept until Dodo confirms the payment. */
export type PendingSponsor = {
  id: string;
  slot: number;
  name: string;
  tagline: string;
  url: string;
  logoType: LogoType;
};

export type SponsorRecord = PendingSponsor & {
  paymentId: string;
  /** ISO; the slot shows until then. */
  paidThrough: string;
  since: string;
};

export type PublicSlot =
  | { slot: number; open: true }
  | { slot: number; open: false; id: string; name: string; tagline: string; url: string };

const slotKey = (n: number) => `sponsor:slot:${n}`;
const holdKey = (n: number) => `sponsor:hold:${n}`;
const claimKey = (n: number) => `sponsor:claim:${n}`;
const activatingKey = (id: string) => `sponsor:activating:${id}`;
const pendingKey = (id: string) => `sponsor:pending:${id}`;
const paymentKey = (paymentId: string) => `sponsor:payment:${paymentId}`;
const holderKey = (visitor: string) => `sponsor:holder:${visitor}`;
const refundedKey = (paymentId: string) => `sponsor:refunded:${paymentId}`;
// Dodo stops retrying a webhook well within this.
const REFUNDED_SECONDS = 30 * DAY_SECONDS;
const logoKey = (id: string) => `sponsor:logo:${id}`;

const SLOTS = Array.from({ length: SPONSOR_SLOTS }, (_, i) => i + 1);

export function isShowing(record: SponsorRecord, now = Date.now()): boolean {
  return Date.parse(record.paidThrough) > now;
}

/** Writes the record and dates its keys to the slot's end, so a lapsed slot deletes itself. */
async function save(record: SponsorRecord): Promise<void> {
  const kv = sponsorKv();
  const ex = Math.max(60, Math.ceil((Date.parse(record.paidThrough) - Date.now()) / 1000) + KEEP_AFTER_END_SECONDS);
  // The payment index last: until it's written the payment doesn't count as activated,
  // so a retry after a failure part-way redoes the whole save.
  await kv.expire(logoKey(record.id), ex);
  await kv.set(slotKey(record.slot), JSON.stringify(record), { ex });
  await kv.set(paymentKey(record.paymentId), String(record.slot), { ex });
}

async function liveSlots(): Promise<(SponsorRecord | null)[]> {
  const raws = await sponsorKv().mget(SLOTS.map(slotKey));
  return raws.map((r) => {
    const record = parseRecord<SponsorRecord>(r);
    return record && isShowing(record) ? record : null;
  });
}

export async function publicSlots(): Promise<PublicSlot[]> {
  // Before the store exists every page view would otherwise log a 503.
  if (!sponsorStoreReady()) return SLOTS.map((slot) => ({ slot, open: true }));
  const records = await liveSlots();
  return SLOTS.map((slot, i) => {
    const r = records[i];
    return r ? { slot, open: false, id: r.id, name: r.name, tagline: r.tagline, url: r.url } : { slot, open: true };
  });
}

/**
 * Frees the hold of a checkout the buyer backed out of. The booking stays: that checkout
 * may still be open and get paid, and `activate` then finds it a free slot.
 */
export async function releaseOwnHold(pendingId: string): Promise<void> {
  const kv = sponsorKv();
  const earlier = parseRecord<PendingSponsor>(await kv.get(pendingKey(pendingId)));
  if (earlier && (await kv.get(holdKey(earlier.slot))) === pendingId) await kv.del(holdKey(earlier.slot));
}

/**
 * Holds an open slot while its buyer is at checkout, so two people can't pay
 * for the same one. False when it's taken or someone else holds it.
 */
export async function holdSlot(
  pending: PendingSponsor,
  logo: Uint8Array,
  visitor: string | null = null,
): Promise<boolean> {
  const kv = sponsorKv();
  if ((await liveSlots())[pending.slot - 1]) return false;
  if (!(await kv.set(holdKey(pending.slot), pending.id, { nx: true, ex: HOLD_SECONDS }))) return false;
  await kv.set(pendingKey(pending.id), JSON.stringify(pending), { ex: PENDING_SECONDS });
  await kv.set(logoKey(pending.id), Buffer.from(logo).toString("base64"), { ex: PENDING_SECONDS });
  if (visitor) await kv.set(holderKey(visitor), pending.id, { ex: HOLD_SECONDS });
  return true;
}

/**
 * One hold per visitor: a new checkout gives up the visitor's earlier one, so a script
 * can't hold every slot inside the hourly limit.
 */
export async function releaseVisitorHold(visitor: string): Promise<void> {
  const id = await sponsorKv().get(holderKey(visitor));
  if (id) await releaseOwnHold(id);
}

const visitorLockKey = (visitor: string) => `sponsor:holding:${visitor}`;

/** False while another checkout from this visitor is taking its hold: run together, each would keep one. */
export async function lockVisitor(visitor: string): Promise<boolean> {
  return sponsorKv().set(visitorLockKey(visitor), "1", { nx: true, ex: CLAIM_SECONDS });
}

export async function unlockVisitor(visitor: string): Promise<void> {
  await sponsorKv().del(visitorLockKey(visitor));
}

// Holds are free and a promotion checkout can start a Live Score, so a script could block buyers or drain the GitHub quota.
const CHECKOUTS_PER_HOUR = 3;
// The hourly limit alone lets one address keep a slot held around the clock.
const CHECKOUTS_PER_DAY = 8;
// Loose: a mobile carrier can put many people behind one /48.
const CHECKOUTS_PER_SITE_DAY = 24;

const hourKey = (visitor: string) => `sponsor:rate:${visitor}`;

// Counting costs store commands, so a refused visitor's next tries are answered from memory.
const REFUSED_MS = 60_000;
const refusedUntil = new Map<string, number>();

/** False once this visitor, or the /48 around them (`siteKey`), has opened too many checkouts. */
export async function checkoutAllowed(visitor: string, site: string | null = null): Promise<boolean> {
  const now = Date.now();
  if ([visitor, site].some((k) => k && (refusedUntil.get(k) ?? 0) > now)) return false;
  const kv = sponsorKv();
  const [hour, day] = await Promise.all([
    kv.incr(hourKey(visitor), 60 * 60),
    kv.incr(`sponsor:rate-day:${visitor}`, DAY_SECONDS),
  ]);
  let refused = hour <= CHECKOUTS_PER_HOUR && day <= CHECKOUTS_PER_DAY ? null : visitor;
  // Counted only for a visitor within their own limit, so one person's retries can't use up their neighbours'.
  if (!refused && site && (await kv.incr(`sponsor:rate-site:${site}`, DAY_SECONDS)) > CHECKOUTS_PER_SITE_DAY) {
    refused = site;
  }
  if (refused) {
    if (refusedUntil.size >= 10_000) refusedUntil.clear();
    refusedUntil.set(refused, now + REFUSED_MS);
  }
  return !refused;
}

/**
 * Gives back the hourly attempt a buyer lost to someone else's hold, which the page can't
 * show them. The daily count stands, so retrying a held slot still runs out.
 */
export async function refundAttempt(visitor: string): Promise<void> {
  const kv = sponsorKv();
  await kv.decr(hourKey(visitor));
  // DECR recreates a key that expired meanwhile, with no expiry.
  await kv.expire(hourKey(visitor), 60 * 60);
}

/** Frees a hold whose checkout never opened. */
export async function releaseHold(pending: PendingSponsor): Promise<void> {
  const kv = sponsorKv();
  if ((await kv.get(holdKey(pending.slot))) === pending.id) await kv.del(holdKey(pending.slot));
  await kv.del(pendingKey(pending.id), logoKey(pending.id));
}

export type Activation = { paymentId: string };

/**
 * "taken": no slot is free for this booking, or it already went live on another
 * payment (paid twice), so this payment needs a refund; so does "unknown", a
 * booking already expired. Throws while another
 * delivery for the booking is mid-activation; the 5xx makes Dodo retry.
 */
export async function activate(pendingId: string, a: Activation): Promise<"live" | "taken" | "unknown"> {
  const kv = sponsorKv();
  if (!(await kv.set(activatingKey(pendingId), a.paymentId, { nx: true, ex: CLAIM_SECONDS }))) {
    throw new Error(`sponsor booking ${pendingId} is already activating`);
  }
  try {
    return await activateLocked(pendingId, a);
  } finally {
    // Only our own claim: past its expiry another delivery may hold it.
    if ((await kv.get(activatingKey(pendingId))) === a.paymentId) await kv.del(activatingKey(pendingId));
  }
}

async function activateLocked(pendingId: string, a: Activation): Promise<"live" | "taken" | "unknown"> {
  const kv = sponsorKv();
  const pending = parseRecord<PendingSponsor>(await kv.get(pendingKey(pendingId)));
  // Another delivery of this payment may have gone live since the caller looked; a refund would take it down.
  if (!pending) return (await isActivated(a.paymentId)) ? "live" : "unknown";

  const live = await liveSlots();
  // A retry after a save that failed part-way: the slot is already this buyer's.
  const mine = live.find((r) => r?.id === pending.id);
  if (mine) {
    if (mine.paymentId !== a.paymentId) return "taken";
    await save(mine);
    await kv.del(pendingKey(pending.id));
    return "live";
  }
  // A checkout left open past its hold can lose its slot; another free one will do,
  // but not one someone else is holding while they pay.
  const holds = await kv.mget(SLOTS.map(holdKey));
  const free = (n: number) => !live[n - 1] && [null, pending.id].includes(holds[n - 1] ?? null);
  for (const slot of [pending.slot, ...SLOTS.filter((n) => n !== pending.slot)].filter(free)) {
    // Two bookings paid together must not both write one slot. A claim of our own is
    // left from an earlier attempt that failed.
    const claimed =
      (await kv.set(claimKey(slot), pending.id, { nx: true, ex: CLAIM_SECONDS })) ||
      (await kv.get(claimKey(slot))) === pending.id;
    if (!claimed || (await liveSlots())[slot - 1]) continue;
    const now = Date.now();
    const paidThrough = new Date(now + SLOT_DAYS * DAY_SECONDS * 1000).toISOString();
    await save({ ...pending, ...a, slot, paidThrough, since: new Date(now).toISOString() });
    await kv.del(pendingKey(pending.id), claimKey(slot));
    if ((await kv.get(holdKey(pending.slot))) === pending.id) await kv.del(holdKey(pending.slot));
    return "live";
  }
  return "taken";
}

/** Marks a payment refunded; false if it already was. */
export async function markRefunded(paymentId: string): Promise<boolean> {
  return sponsorKv().set(refundedKey(paymentId), "1", { nx: true, ex: REFUNDED_SECONDS });
}

/** One refund call per payment at a time; it lapses, so a failed call is retried. */
export async function claimRefund(paymentId: string): Promise<boolean> {
  return sponsorKv().set(`sponsor:refunding:${paymentId}`, "1", { nx: true, ex: CLAIM_SECONDS * 4 });
}

export async function wasRefunded(paymentId: string): Promise<boolean> {
  return (await sponsorKv().get(refundedKey(paymentId))) !== null;
}

async function byPayment(paymentId: string): Promise<SponsorRecord | null> {
  const kv = sponsorKv();
  const slot = Number(await kv.get(paymentKey(paymentId)));
  if (!slot) return null;
  const record = parseRecord<SponsorRecord>(await kv.get(slotKey(slot)));
  return record?.paymentId === paymentId ? record : null;
}

/** True once this payment's slot is saved, so a redelivered event does nothing. */
export async function isActivated(paymentId: string): Promise<boolean> {
  return (await byPayment(paymentId)) !== null;
}

export async function slotRecord(slot: number): Promise<SponsorRecord | null> {
  return parseRecord<SponsorRecord>(await sponsorKv().get(slotKey(slot)));
}

/**
 * Takes the slot down now: its payment was refunded or disputed. `bookingId` finds
 * one whose activation failed before the payment index was written.
 */
export async function end(paymentId: string, bookingId?: string): Promise<boolean> {
  const record =
    (await byPayment(paymentId)) ??
    (bookingId ? (await liveSlots()).find((r) => r?.id === bookingId && r.paymentId === paymentId) : null);
  if (!record) return false;
  await sponsorKv().del(slotKey(record.slot), paymentKey(paymentId), logoKey(record.id));
  return true;
}

/** Only a showing sponsor's logo is served; an unpaid checkout's stays private. */
export async function logo(id: string): Promise<{ type: LogoType; bytes: Buffer } | null> {
  const owner = (await liveSlots()).find((r) => r?.id === id);
  if (!owner) return null;
  const b64 = await sponsorKv().get(logoKey(id));
  return b64 ? { type: owner.logoType, bytes: Buffer.from(b64, "base64") } : null;
}
