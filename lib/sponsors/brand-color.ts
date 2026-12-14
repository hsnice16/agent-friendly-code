/**
 * The logo's most saturated common colour, as "r g b", or null for a
 * greyscale logo. Read in the browser so sponsors never have to pick one.
 */
export function brandColor(img: HTMLImageElement): string | null {
  const size = 24;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  // Bucket by coarse hue so one stray pixel can't win; weight by saturation.
  const buckets = new Map<number, { r: number; g: number; b: number; w: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 128) continue;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    if (sat < 0.25 || max < 40) continue;
    const key = (r >> 6) * 16 + (g >> 6) * 4 + (b >> 6);
    const bucket = buckets.get(key) ?? { r: 0, g: 0, b: 0, w: 0 };
    bucket.r += r * sat;
    bucket.g += g * sat;
    bucket.b += b * sat;
    bucket.w += sat;
    buckets.set(key, bucket);
  }
  let best: { r: number; g: number; b: number; w: number } | null = null;
  for (const bucket of buckets.values()) if (!best || bucket.w > best.w) best = bucket;
  if (!best || best.w < 2) return null;
  return `${Math.round(best.r / best.w)} ${Math.round(best.g / best.w)} ${Math.round(best.b / best.w)}`;
}
