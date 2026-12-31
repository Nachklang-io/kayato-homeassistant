/// Materials that are painted here: wood and brushed metal, each made once; and the colour of a sleeve's spine.
import type { Look } from './scene';

const rgb = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const W = 512, H = 512, made = new Map<string, string>();

/// Soft noise that repeats after `w` and `h` cells.
function noise(w: number, h: number, seed: number): (x: number, y: number) => number {
  let s = seed;
  const at = Float32Array.from({ length: w * h }, () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }), ease = (t: number): number => t * t * (3 - 2 * t);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j), a = i % w, b = (i + 1) % w, c = (j % h) * w, d = ((j + 1) % h) * w;
    return (at[a + c] * (1 - u) + at[b + c] * u) * (1 - v) + (at[a + d] * (1 - u) + at[b + d] * u) * v;
  };
}
/// The picture of a material as a CSS image; the grain runs from left to right.
export function stuff(look: Look): string {
  if (look.stuff === 'acrylic') return 'none';
  const key = look.stuff + look.grain.join(), have = made.get(key);
  if (have) return have;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!, p = g.createImageData(W, H), d = p.data, [ground, dark, bright] = look.grain.map(rgb), wood = look.stuff === 'wood';
  const slow = noise(4, 8, 7), rings = noise(3, 5, 21), fine = noise(16, 256, 3), dust = noise(64, 512, 11);
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
    const u = x / W, v = y / H, f = fine(u * 16, v * 256), s = dust(u * 64, v * 512);
    let k: number;
    if (wood) {
      const bend = rings(u * 3, v * 5) * 5 + slow(u * 4, v * 8) * 1.5, ring = 0.5 + 0.5 * Math.sin((v * 9 + bend) * Math.PI * 2);
      k = (ring ** 3 - 0.35) * 0.75 + (f - 0.5) * 0.9 + (s - 0.5) * 0.35;
    } else k = (f - 0.5) * 1.1 + (s - 0.5) * 0.9;
    const to = k < 0 ? bright : dark, m = Math.min(1, Math.abs(k));
    for (let i = 0; i < 3; i++) d[o + i] = ground[i] + (to[i] - ground[i]) * m;
    d[o + 3] = 255;
  }
  g.putImageData(p, 0, 0);
  const url = `url(${c.toDataURL('image/jpeg', 0.86)})`;
  made.set(key, url);
  return url;
}

const spines = new Map<string, string>();
/// The colour of the spine: what the left edge of the cover has, for the print goes around it.
export function spine(img: HTMLImageElement): string {
  const have = spines.get(img.src);
  if (have) return have;
  let out = '#4a4640';
  try {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 8;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0, img.naturalWidth * 0.12, img.naturalHeight, 0, 0, 8, 8);
    const d = g.getImageData(0, 0, 8, 8).data, sum = [0, 0, 0];
    for (let i = 0; i < d.length; i++) if (i % 4 < 3) sum[i % 4] += d[i];
    out = `rgb(${sum.map((x) => Math.round(x / 64)).join()})`;
  } catch { /* a picture that may not be read has a grey spine */ }
  spines.set(img.src, out);
  if (spines.size > 3000) spines.delete(spines.keys().next().value!);
  return out;
}
