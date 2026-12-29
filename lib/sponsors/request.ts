import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { APP_URL } from "../version";

const LOOPBACK = new Set(["::1", "127.0.0.1", "::ffff:127.0.0.1"]);

// One IPv6 subscriber is handed a whole /64, so a single address costs nothing to change.
function network(ip: string, groups: number): string {
  const addr = ip.replace(/^\[|\]$/g, "").replace(/%.*$/, "");
  if (!addr.includes(":")) return addr;
  const mapped = /^(?:0*:)*(?:ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(addr);
  if (mapped) return mapped[1];
  const [head, tail = ""] = addr.split("::");
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const full = addr.includes("::") ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
  return `${full
    .slice(0, groups)
    .map((g) => Number.parseInt(g || "0", 16).toString(16))
    .join(":")}::/${groups * 16}`;
}

/**
 * Who is asking, for the checkout limits: a keyed hash of the client's network, so the
 * store never holds an address. Null on loopback outside production: there every request
 * shares it and a limit would cap a test session, and a production proxy never sends it.
 */
export function visitorKey(headers: Headers, secret: string): string | null {
  const ip = clientIp(headers);
  if (LOOPBACK.has(ip) && process.env.NODE_ENV !== "production") return null;
  return keyed(network(ip, 4), secret);
}

/** The /48 around an IPv6 visitor, null on IPv4: one hosting customer can hold 65,536 /64s, each a new visitor. */
export function siteKey(headers: Headers, secret: string): string | null {
  const net = network(clientIp(headers), 3);
  return net.endsWith("/48") ? keyed(net, secret) : null;
}

function clientIp(headers: Headers): string {
  // Vercel sets x-real-ip itself; a client can't choose it.
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

const keyed = (net: string, secret: string) => createHmac("sha256", secret).update(net).digest("hex").slice(0, 32);

/**
 * Another site's page must not spend its visitors' addresses on holds. Browsers send
 * Origin on every POST; a request without one is a script using its own address.
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  return !origin || origin === new URL(APP_URL).origin || origin === new URL(req.url).origin;
}

/** The body, or null past `max` bytes. Counted as it arrives: a chunked request declares no length. */
export async function readBody(req: Request, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(req.headers.get("content-length") ?? 0) > max) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    body.set(c, at);
    at += c.byteLength;
  }
  return body;
}

/** The form in a body `readBody` returned. Throws when it isn't one. */
export function parseForm(req: Request, body: Uint8Array<ArrayBuffer>): Promise<FormData> {
  return new Response(body, { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData();
}

/** Checkout replies carry a visitor's own result; no cache may keep one. */
export function noStoreJson(status: number, body: object): NextResponse {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
