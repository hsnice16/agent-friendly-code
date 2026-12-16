import { HOLD_SECONDS, type LogoType, SLOT_DAYS, SPONSOR_SLOTS } from "./config";
import { sponsorKv, sponsorStoreReady } from "./kv";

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
  email: string | null;
  since: string;
};

export type PublicSlot =
  | { slot: number; open: true }
  | { slot: number; open: false; id: string; name: string; tagline: string; url: string };

const DAY_SECONDS = 24 * 60 * 60;

// Two days covers a checkout left open overnight; an unpaid one then cleans itself up.
const PENDING_SECONDS = 2 * DAY_SECONDS;

const slotKey = (n: number) => `sponsor:slot:${n}`;
const holdKey = (n: number) => `sponsor:hold:${n}`;
const claimKey = (n: number) => `sponsor:claim:${n}`;
const CLAIM_SECONDS = 30;
const activatingKey = (id: string) => `sponsor:activating:${id}`;
const pendingKey = (id: string) => `sponsor:pending:${id}`;
const paymentKey = (paymentId: string) => `sponsor:payment:${paymentId}`;
const holderKey = (visitor: string) => `sponsor:holder:${visitor}`;
const refundedKey = (paymentId: string) => `sponsor:refunded:${paymentId}`;
// Dodo stops retrying a webhook well within this.
const REFUNDED_SECONDS = 30 * DAY_SECONDS;
const logoKey = (id: string) => `sponsor:logo:${id}`;

const SLOTS = Array.from({ length: SPONSOR_SLOTS }, (_, i) => i + 1);

function parse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function isShowing(record: SponsorRecord, now = Date.now()): boolean {
  return Date.parse(record.paidThrough) > now;
}

// Privacy policy: slot details are gone within a day of the slot ending.
const KEEP_AFTER_END_SECONDS = DAY_SECONDS;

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
    const record = parse<SponsorRecord>(r);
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

/** Frees the buyer's own earlier hold, from a checkout they backed out of, whichever slot it was. */
export async function releaseOwnHold(pendingId: string): Promise<void> {
  const kv = sponsorKv();
  const earlier = parse<PendingSponsor>(await kv.get(pendingKey(pendingId)));
  if (!earlier || (await kv.get(holdKey(earlier.slot))) !== pendingId) return;
  await kv.del(holdKey(earlier.slot), pendingKey(pendingId), logoKey(pendingId));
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
  const earlier = await sponsorKv().get(holderKey(visitor));
  if (earlier) await releaseOwnHold(earlier);
}

// Holds are free to take, so a script could keep every slot held and block real buyers.
const CHECKOUTS_PER_HOUR = 3;

/** False once this visitor has opened too many checkouts this hour. */
export async function checkoutAllowed(visitor: string): Promise<boolean> {
  return (await sponsorKv().incr(`sponsor:rate:${visitor}`, 60 * 60)) <= CHECKOUTS_PER_HOUR;
}

/** Frees a hold whose checkout never opened. */
export async function releaseHold(pending: PendingSponsor): Promise<void> {
  const kv = sponsorKv();
  if ((await kv.get(holdKey(pending.slot))) === pending.id) await kv.del(holdKey(pending.slot));
  await kv.del(pendingKey(pending.id), logoKey(pending.id));
}

export type Activation = { paymentId: string; email: string | null };

/**
 * "taken": no slot is free for this booking, or it already went live on another
 * payment (paid twice), so this payment needs a refund; so does "unknown", a
 * booking already expired or released by its buyer. Throws while another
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
    await kv.del(activatingKey(pendingId));
  }
}

async function activateLocked(pendingId: string, a: Activation): Promise<"live" | "taken" | "unknown"> {
  const kv = sponsorKv();
  const pending = parse<PendingSponsor>(await kv.get(pendingKey(pendingId)));
  if (!pending) return "unknown";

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

/** Records an automatic refund; false if one was already sent for this payment. */
export async function markRefunded(paymentId: string): Promise<boolean> {
  return sponsorKv().set(refundedKey(paymentId), "1", { nx: true, ex: REFUNDED_SECONDS });
}

/** Undoes `markRefunded` when the refund call failed, so Dodo's retry tries again. */
export async function unmarkRefunded(paymentId: string): Promise<void> {
  await sponsorKv().del(refundedKey(paymentId));
}

export async function wasRefunded(paymentId: string): Promise<boolean> {
  return (await sponsorKv().get(refundedKey(paymentId))) !== null;
}

async function byPayment(paymentId: string): Promise<SponsorRecord | null> {
  const kv = sponsorKv();
  const slot = Number(await kv.get(paymentKey(paymentId)));
  if (!slot) return null;
  const record = parse<SponsorRecord>(await kv.get(slotKey(slot)));
  return record?.paymentId === paymentId ? record : null;
}

/** True once this payment's slot is saved, so a redelivered event does nothing. */
export async function isActivated(paymentId: string): Promise<boolean> {
  return (await byPayment(paymentId)) !== null;
}

export async function slotRecord(slot: number): Promise<SponsorRecord | null> {
  return parse<SponsorRecord>(await sponsorKv().get(slotKey(slot)));
}

/** Takes the slot down now: its payment was refunded or disputed. */
export async function end(paymentId: string): Promise<boolean> {
  const record = await byPayment(paymentId);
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
