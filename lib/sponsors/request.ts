import { createHmac } from "node:crypto";
import { APP_URL } from "../version";

const LOOPBACK = new Set(["::1", "127.0.0.1", "::ffff:127.0.0.1"]);

// One IPv6 subscriber is handed a whole /64, so a single address costs nothing to change.
function network(ip: string): string {
  const addr = ip.replace(/^\[|\]$/g, "").replace(/%.*$/, "");
  if (!addr.includes(":")) return addr;
  const mapped = /^(?:0*:)*(?:ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(addr);
  if (mapped) return mapped[1];
  const [head, tail = ""] = addr.split("::");
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const full = addr.includes("::") ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
  return `${full
    .slice(0, 4)
    .map((g) => Number.parseInt(g || "0", 16).toString(16))
    .join(":")}::/64`;
}

/**
 * Who is asking, for the checkout limits: a keyed hash of the client's network, so the
 * store never holds an address. Null on loopback, which only `next dev` sees, where every
 * request shares it and a limit would cap a test session.
 */
export function visitorKey(headers: Headers, secret: string): string | null {
  // Vercel sets x-real-ip itself; a client can't choose it.
  const ip = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (LOOPBACK.has(ip)) return null;
  return createHmac("sha256", secret).update(network(ip)).digest("hex").slice(0, 32);
}

/**
 * Another site's page must not spend its visitors' addresses on holds. Browsers send
 * Origin on every POST; a request without one is a script using its own address.
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  return !origin || origin === new URL(APP_URL).origin || origin === new URL(req.url).origin;
}
