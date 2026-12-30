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
/// The strip is printed in one gold: only the logo's shape counts. A logo on a ground gives its shape by its colours.
export function on_strip(strip: Bitmap, logo: Bitmap): HTMLCanvasElement {
  const [c, g] = canvas(strip.width, strip.height), [x, y, w, h] = STRIP, k = Math.min(w / logo.width, h / logo.height), lw = Math.max(1, Math.round(logo.width * k)), lh = Math.max(1, Math.round(logo.height * k));
  const [shape, s] = canvas(lw, lh);
  s.drawImage(logo, 0, 0, lw, lh);
  const p = s.getImageData(0, 0, lw, lh), d = p.data, ground = [d[0], d[1], d[2]];
  if (d.every((v, i) => i % 4 !== 3 || v > 250)) for (let i = 0; i < d.length; i += 4) d[i + 3] = Math.min(255, (Math.abs(d[i] - ground[0]) + Math.abs(d[i + 1] - ground[1]) + Math.abs(d[i + 2] - ground[2])) * 1.2);
  s.putImageData(p, 0, 0);
  g.drawImage(strip, 0, 0);
  g.clearRect(x, y, w, h);
  g.drawImage(shape, x, Math.round(y + (h - lh) / 2));
  return c;
}
