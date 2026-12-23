import { unstable_cache } from "next/cache";
import { logo, publicSlots } from "./slots";

// A query string misses the CDN; this keeps such requests off the store's quota.
// Keyed by the minute: past `revalidate` alone, the first reader after a quiet spell is
// served the old value, which could bring back an ended or refunded placement.
const slotsAt = unstable_cache((_minute: number) => publicSlots(), ["sponsors:public"], { revalidate: 60 });

export const cachedSlots = () => slotsAt(Math.floor(Date.now() / 60_000));

const logoBytes = unstable_cache(
  async (id: string) => {
    const found = await logo(id);
    // Thrown, not returned: a miss must not be cached.
    if (!found) throw new Error(`no logo for ${id}`);
    return { type: found.type, base64: found.bytes.toString("base64") };
  },
  ["sponsors:logo"],
  { revalidate: 3600 },
);

/** The slot list decides, so a guessed id costs no store call and a removed sponsor's logo goes with its slot. */
export async function cachedLogo(id: string) {
  const showing = (await cachedSlots()).some((s) => !s.open && s.id === id);
  return showing ? logoBytes(id) : null;
}
