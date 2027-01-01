export const SPONSOR_SLOTS = 4;
export const SPONSOR_PRICE_USD = 20;
/** One payment shows the slot this long; there is no renewal. */
export const SLOT_DAYS = 30;

export const NAME_MAX = 24;
export const TAGLINE_MAX = 40;
export const URL_MAX = 200;
// Stored inline in Redis beside the slot; Upstash caps a request at 1 MB.
export const LOGO_MAX_BYTES = 100 * 1024;
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export type LogoType = (typeof LOGO_TYPES)[number];

// Long enough to finish Dodo checkout; a slot held past it is free again.
export const HOLD_SECONDS = 20 * 60;

export const PROMOTE_PRICE_USD = 10;
export const PROMOTE_DAYS = 30;

export const ADVERTISE_PATH = "/advertise";
export const PROMOTE_PATH = "/promote";
export const REFUNDS_ANCHOR = "refunds";

/** Sponsors and promotions change without a deploy; a few minutes stale is fine. */
export const SPONSORS_CACHE_CONTROL = "public, max-age=60, s-maxage=300, stale-while-revalidate=300";
/** Short, so a logo taken down for abuse stops being served soon after its slot does. */
export const LOGO_CACHE_CONTROL = "public, max-age=3600, s-maxage=3600";
