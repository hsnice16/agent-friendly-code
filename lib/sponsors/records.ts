export const DAY_SECONDS = 24 * 60 * 60;

// Two days covers a checkout left open overnight; an unpaid one then cleans itself up.
export const PENDING_SECONDS = 2 * DAY_SECONDS;

// Privacy policy: a slot's or promotion's details are gone within a day of it ending.
export const KEEP_AFTER_END_SECONDS = DAY_SECONDS;

/** How long one webhook delivery may hold an activation before another can take over. */
export const CLAIM_SECONDS = 30;

/** A stored record, or null when it's missing or unreadable. */
export function parseRecord<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
