import { APP_HOST } from "../version";
import { LOGO_MAX_BYTES, LOGO_TYPES, type LogoType, NAME_MAX, SPONSOR_SLOTS, TAGLINE_MAX, URL_MAX } from "./config";

export type SponsorFields = { slot: number; name: string; tagline: string; url: string };
export type FieldErrors = Partial<Record<keyof SponsorFields | "logo", string>>;

// Control, format (zero-width, bidi, tag) and stacked combining characters let a name
// render as something it isn't, hide text, or spill over its neighbours. The Hangul
// fillers count as letters but draw nothing, as do blank braille and the Khmer inherent vowels.
const UNSAFE_TEXT = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\u2800\u115f\u1160\u3164\uffa0]|\u034f|\u17b4|\u17b5|\p{M}{3}/u;

// Cyrillic or Greek letters inside a Latin word ("Pаypal") pass one brand off as another.
const MIXED_WORD = /(?=\p{L}*\p{Script=Latin})(?=\p{L}*[\p{Script=Cyrillic}\p{Script=Greek}])\p{L}+/u;

// `randomUUID()`, as the checkout route mints booking ids.
export const BOOKING_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function text(value: string, max: number, label: string): string | undefined {
  if (value.length === 0) return `Add a ${label}.`;
  if (value.length > max) return `Keep the ${label} to ${max} characters.`;
  if (UNSAFE_TEXT.test(value) || !/[\p{L}\p{N}]/u.test(value))
    return `The ${label} has characters that can't be shown.`;
  if (MIXED_WORD.test(value)) return `The ${label} mixes alphabets in one word.`;
  return undefined;
}

function isIpLiteral(host: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[");
}

// Names that resolve only on the visitor's own network, or nowhere.
const PRIVATE_NAME =
  /\.(local|localhost|localdomain|internal|intranet|lan|home|corp|home\.arpa|test|invalid|example|onion)$/;

/** The sponsor's link, normalised, or null when it isn't a public https page. */
export function sponsorUrl(raw: string): URL | null {
  if (raw.length > URL_MAX) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const host = hostOf(url);
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  if (
    !host.includes(".") ||
    host.split(".").some((l) => !l) ||
    isIpLiteral(host) ||
    PRIVATE_NAME.test(host) ||
    // Slots go live unreviewed, and a Cyrillic "раураl.com" looks like the real one.
    isInternational(host)
  )
    return null;
  if (isAppHost(host)) return null;
  return url;
}

function hostOf(url: URL): string {
  return url.hostname.toLowerCase().replace(/\.$/, "");
}

function isAppHost(host: string): boolean {
  return host === APP_HOST || host.endsWith(`.${APP_HOST}`);
}

function isInternational(host: string): boolean {
  return host.split(".").some((label) => label.startsWith("xn--"));
}

function linkError(raw: string): string {
  try {
    const host = hostOf(new URL(raw));
    if (isAppHost(host)) return `Link to your own site, not ${APP_HOST}.`;
    if (isInternational(host)) return "Use a domain in plain a–z letters.";
  } catch {
    // Not a URL at all.
  }
  return "Use a public https:// link.";
}

export function validateFields(input: SponsorFields): FieldErrors {
  const errors: FieldErrors = {};
  if (!Number.isInteger(input.slot) || input.slot < 1 || input.slot > SPONSOR_SLOTS) errors.slot = "Pick a slot.";
  const name = text(input.name, NAME_MAX, "name");
  if (name) errors.name = name;
  const tagline = text(input.tagline, TAGLINE_MAX, "tagline");
  if (tagline) errors.tagline = tagline;
  if (!sponsorUrl(input.url)) errors.url = linkError(input.url);
  return errors;
}

/** The type the bytes really are; the browser's declared type is not trusted. */
export function sniffLogo(bytes: Uint8Array): LogoType | null {
  const starts = (sig: number[], at = 0) => sig.every((b, i) => bytes[at + i] === b);
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

// Every visitor's browser decodes the logo; a small file can still declare a huge image.
export const LOGO_MAX_SIDE = 1024;

/** Width and height from the image header, or null when they can't be read. */
export function logoDimensions(bytes: Uint8Array, type: LogoType): [number, number] | null {
  const u16 = (i: number) => (bytes[i] << 8) | bytes[i + 1];
  const u32 = (i: number) => ((bytes[i] << 24) >>> 0) + (bytes[i + 1] << 16) + u16(i + 2);
  const u16le = (i: number) => bytes[i] | (bytes[i + 1] << 8);
  const u24le = (i: number) => bytes[i] | (bytes[i + 1] << 8) | (bytes[i + 2] << 16);
  if (type === "image/png") return bytes.length < 24 ? null : [u32(16), u32(20)];
  if (type === "image/jpeg") {
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) return null;
      const marker = bytes[i + 1];
      // Padding before a marker; read as one, it would jump past the real size to a forged one.
      if (marker === 0xff) {
        i++;
        continue;
      }
      // These carry no length to skip by, and none belongs before the frame size.
      if (marker <= 0x01 || (marker >= 0xd0 && marker <= 0xda)) return null;
      // SOF0–SOF15, less DHT (C4), JPG (C8) and DAC (CC), carry the frame size.
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [u16(i + 7), u16(i + 5)];
      i += 2 + u16(i + 2);
    }
    return null;
  }
  if (bytes.length < 30) return null;
  const chunk = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
  if (chunk === "VP8X") return [u24le(24) + 1, u24le(27) + 1];
  if (chunk === "VP8 ") return [u16le(26) & 0x3fff, u16le(28) & 0x3fff];
  if (chunk === "VP8L") {
    const b = (bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24)) >>> 0;
    return [(b & 0x3fff) + 1, ((b >>> 14) & 0x3fff) + 1];
  }
  return null;
}

export function logoTooLarge(bytes: Uint8Array, type: LogoType): boolean {
  const size = logoDimensions(bytes, type);
  return !size || size[0] > LOGO_MAX_SIDE || size[1] > LOGO_MAX_SIDE;
}

/** A moving logo would play on every page, whatever the visitor's reduced-motion setting. */
export function logoAnimated(bytes: Uint8Array, type: LogoType): boolean {
  if (type === "image/webp") return String.fromCharCode(...bytes.subarray(12, 16)) === "VP8X" && (bytes[20] & 2) !== 0;
  if (type !== "image/png") return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // An animated PNG says so in an acTL chunk ahead of the image data.
  for (let i = 8; i + 8 <= bytes.length; i += 12 + view.getUint32(i)) {
    const chunk = String.fromCharCode(...bytes.subarray(i + 4, i + 8));
    if (chunk === "acTL") return true;
    if (chunk === "IDAT") return false;
  }
  return false;
}

/** What the bytes themselves rule out; the form runs it before the upload, the route after. */
export function logoBytesError(bytes: Uint8Array): string | undefined {
  const type = sniffLogo(bytes);
  if (!type) return "Use a PNG, JPG or WebP logo.";
  if (logoTooLarge(bytes, type)) return `Keep the logo within ${LOGO_MAX_SIDE} × ${LOGO_MAX_SIDE} pixels.`;
  if (logoAnimated(bytes, type)) return "Use a still logo, not an animated one.";
  return undefined;
}

export function logoError(size: number, declared: string): string | undefined {
  if (size === 0) return "Add a logo.";
  if (size > LOGO_MAX_BYTES) return `Keep the logo under ${LOGO_MAX_BYTES / 1024} KB.`;
  if (!(LOGO_TYPES as readonly string[]).includes(declared)) return "Use a PNG, JPG or WebP logo.";
  return undefined;
}
