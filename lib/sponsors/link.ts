import { APP_HOST } from "../version";

/**
 * Where a sponsor card goes. `noreferrer` hides where a visit came from, so the link says
 * so itself; the host is shown, since a card's name alone can claim to be anyone.
 */
export function sponsorLink(url: string): { href: string; host: string } {
  const u = new URL(url);
  if (!u.searchParams.has("ref")) u.searchParams.set("ref", APP_HOST);
  return { href: u.href, host: u.hostname };
}
