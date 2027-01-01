/// The logo on all units: KAYATO's, or one of one's own.
import type { Bitmap } from './label';

/// The size in which a logo is kept, and its places: on the badge of the dust cover, and in the print of the strip.
const KEPT = [1040, 160], BADGE = [432, 66], STRIP = [564, 22, 224, 37];

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  return [c, g];
}
/// A picture file as a PNG in base64, no larger than needed.
export async function prepare(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // a drawing without a size of its own is as large as it is needed
    const w = img.naturalWidth || KEPT[0], h = img.naturalHeight || KEPT[1], k = Math.min(KEPT[0] / w, KEPT[1] / h, file.type.includes('svg') ? Infinity : 1);
    const [c, g] = canvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png').split(',')[1];
  } finally { URL.revokeObjectURL(url); }
}
export function on_badge(logo: Bitmap): HTMLCanvasElement {
  const [c, g] = canvas(BADGE[0], BADGE[1]), k = Math.min(BADGE[0] / logo.width, BADGE[1] / logo.height), w = logo.width * k, h = logo.height * k;
  g.drawImage(logo, (BADGE[0] - w) / 2, (BADGE[1] - h) / 2, w, h);
  return c;
}
/// The strip is printed in one gold, so a logo needs a shape: what of it is printed goes into the last of each pixel's four
/// numbers. On a clear ground that is the logo itself; on a ground or with an outline all round it is what stands out from
/// that, or letters with an outline would run together.
export function printed(d: Uint8ClampedArray, w: number, h: number, again = false): void {
  const clear = (x: number, y: number): boolean => x < 0 || y < 0 || x >= w || y >= h || d[(y * w + x) * 4 + 3] < 128;
  const light = (r: number, g: number, b: number): number => 0.3 * r + 0.59 * g + 0.11 * b;
  let far = (i: number, c: number[]): number => Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2]);
  // the colours that lie at the edge of the logo, in rough steps, and the one seen most
  const edge: number[] = [], tones = new Map<number, number>(), reach = Math.max(2, Math.round(h / 32));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] < 220 || !(clear(x - reach, y) || clear(x + reach, y) || clear(x, y - reach) || clear(x, y + reach))) continue;
    const i = (y * w + x) * 4, tone = ((d[i] >> 5) << 6) | ((d[i + 1] >> 5) << 3) | (d[i + 2] >> 5);
    edge.push(i);
    tones.set(tone, (tones.get(tone) ?? 0) + 1);
  }
  const most = [...tones].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0, first = edge.find((i) => (((d[i] >> 5) << 6) | ((d[i + 1] >> 5) << 3) | (d[i + 2] >> 5)) === most) ?? 0, ground = [d[first], d[first + 1], d[first + 2]];
  let all_round = edge.filter((i) => far(i, ground) < 70).length > edge.length * 0.85;
  if (!all_round && edge.length) { // an outline of many shades is still darker or lighter than what it surrounds
    const shades = edge.map((i) => light(d[i], d[i + 1], d[i + 2])).sort((a, b) => a - b), mid = shades[shades.length >> 1], spread = shades.map((v) => Math.abs(v - mid)).sort((a, b) => a - b)[Math.floor(shades.length * 0.92)];
    ground.fill(mid);
    far = (i, c) => Math.max(0, Math.abs(light(d[i], d[i + 1], d[i + 2]) - c[0]) - spread) * 3;
    all_round = true;
  }
  // what differs from it lies further in, and must be there from one end of the logo to the other, or it is only a detail inside of a letter
  let least = w, last = 0, high = 0;
  const columns = new Set<number>(), skin = new Set(edge);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 220) continue;
    least = Math.min(least, x);
    last = Math.max(last, x);
    const f = far(i, ground);
    if (f > 150 && !skin.has(i)) { columns.add(x); high = Math.max(high, f); }
  }
  let whole = true;
  for (let i = 3; i < d.length && whole; i += 4) whole = d[i] > 250;
  const stands_out = high > 0 && (whole || (all_round && columns.size > (last - least + 1) * 0.55));
  for (let i = 0; i < d.length; i += 4) {
    const there = d[i + 3] / 255, k = stands_out ? (far(i, ground) / high - 0.12) / 0.2 : 1;
    d[i + 3] = 255 * Math.min(1, Math.max(0, (there - 0.3) / 0.6)) * Math.min(1, Math.max(0, k));
  }
  // on a ground there may be letters with an outline
  if (whole && !again) printed(d, w, h, true);
}
export function on_strip(strip: Bitmap, logo: Bitmap): HTMLCanvasElement {
  const [c, g] = canvas(strip.width, strip.height), [x, y, w, h] = STRIP, [shape, s] = canvas(logo.width, logo.height);
  s.drawImage(logo, 0, 0);
  const p = s.getImageData(0, 0, logo.width, logo.height), d = p.data;
  printed(d, logo.width, logo.height);
  s.putImageData(p, 0, 0);
  // only what is printed counts for its size: an outline that has gone leaves no gap
  let [x0, y0, x1, y1] = [logo.width, logo.height, 0, 0];
  for (let i = 3, n = 0; i < d.length; i += 4, n++) if (d[i] > 40) { const px = n % logo.width, py = Math.floor(n / logo.width); x0 = Math.min(x0, px); x1 = Math.max(x1, px + 1); y0 = Math.min(y0, py); y1 = Math.max(y1, py + 1); }
  g.drawImage(strip, 0, 0);
  g.clearRect(x, y, w, h);
  if (x1 <= x0) return c;
  const k = Math.min(w / (x1 - x0), h / (y1 - y0)), lw = (x1 - x0) * k, lh = (y1 - y0) * k;
  g.drawImage(shape, x0, y0, x1 - x0, y1 - y0, x, y + (h - lh) / 2, lw, lh);
  return c;
}
