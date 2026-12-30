/// Paints the front of the A-676 into one picture when the card is built; a port of src/front/paint.blood of KAYATO.
/// Run by build.mjs in a browser, because the lettering needs its fonts.
import front from '../src/a676.json';

type C = [number, number, number];
const grey = (v: number): C => [v, v, v];
const by = (c: C, k: number): C => [c[0] * k, c[1] * k, c[2] * k];
const to = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const plus = (c: C, q: number): C => [Math.max(0, c[0] + q), Math.max(0, c[1] + q), Math.max(0, c[2] + q)];
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
const soft = (lo: number, hi: number, x: number): number => { const t = clamp((x - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t); };
const bump = (x: number, at: number, wide: number): number => { const t = (x - at) / wide; return Math.exp(-t * t); };
/// A number from 0 to 1 that always belongs to the same place.
const speck = (n: number): number => {
  let x = Math.imul((Math.trunc(n) + 77) >>> 0, 2654435761) >>> 0;
  x = Math.imul((x ^ (x >>> 15)) >>> 0, 2246822519) >>> 0;
  return ((x ^ (x >>> 13)) & 65535) / 65535;
};
const inside = (x: number, y: number, w: number, h: number, r: number): number => {
  const qx = Math.abs(x - w / 2) - w / 2 + r, qy = Math.abs(y - h / 2) - h / 2 + r;
  return r - Math.min(Math.max(qx, qy), 0) - Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
};
const UP: C = [38, 38, 41], LOW: C = [19, 19, 21], KEY_UP: C = [56, 56, 59], KEY_LOW: C = [25, 25, 27], CAP: C = [33, 33, 36], SEAM = grey(3);
type Ink = (u: number, v: number, d: number) => [C, number];

class Easel {
  px: Float32Array;
  constructor(readonly w: number, readonly h: number, readonly k: number) { this.px = new Float32Array(w * h * 4); }
  private lay(i: number, c: C, a: number): void {
    const p = this.px, whole = a + p[i + 3] * (1 - a);
    if (a <= 0 || whole <= 0) return;
    const t = a / whole;
    for (let j = 0; j < 3; j++) p[i + j] += (c[j] - p[i + j]) * t;
    p[i + 3] = whole;
  }
  over(x: number, y: number, w: number, h: number, r: number, more: number, ink: Ink): void {
    const k = this.k, x0 = Math.trunc(Math.max(0, (x - more) * k)), y0 = Math.trunc(Math.max(0, (y - more) * k));
    const x1 = Math.min(this.w, Math.trunc(Math.max(0, (x + w + more) * k + 1))), y1 = Math.min(this.h, Math.trunc(Math.max(0, (y + h + more) * k + 1)));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const u = (i + 0.5) / k - x, v = (j + 0.5) / k - y, d = inside(u, v, w, h, r);
      if (d < -more - 1) continue;
      const [c, a] = ink(u, v, d);
      this.lay((j * this.w + i) * 4, c, a);
    }
  }
  fill(x: number, y: number, w: number, h: number, r: number, ink: Ink): void {
    this.over(x, y, w, h, r, 1 / this.k, (u, v, d) => { const [c, a] = ink(u, v, d); return [c, a * clamp(d * this.k + 0.5, 0, 1)]; });
  }
  shadow(x: number, y: number, w: number, h: number, r: number, blur: number, strong: number): void {
    this.over(x, y, w, h, r, blur, (_u, _v, d) => [grey(0), strong * soft(-blur, blur, d)]);
  }
  /// The brushed sheet. The lines run across, so the lamp and the window draw out into upright bands of light.
  sheet(w: number, h: number, seed: number): void {
    const k = this.k;
    this.fill(0, 0, w, h, 4, (u, v, d) => {
      const row = Math.trunc((v + 40) * k), at = u / 150 + speck(row * 7 + seed), i = Math.trunc(at), f = at - i, s = f * f * (3 - 2 * f);
      const run = (speck(row * 64 + i + seed) * (1 - s) + speck(row * 64 + i + 1 + seed) * s - 0.5) * 0.9 + (speck(row + seed * 3) - 0.5) * 0.9;
      const t = u / w, glare = bump(t, 0.2, 0.13) + 0.55 * bump(t, 0.47, 0.05) + 0.85 * bump(t, 0.8, 0.16);
      const light = 13 * glare * (1 - (0.45 * v) / h) * (1 + run * 0.5), n = run * 6.5 + (speck(row * 4099 + Math.trunc(u * k)) - 0.5) * 1.6;
      const edge = 1 - soft(0.6, 1.8, d), bevel = v < 2 ? 62 * (0.55 + 0.45 * glare) : v > h - 2.4 ? -16 : u < 3 ? 22 : -4;
      return [plus(to(UP, LOW, v / h), light + n + edge * bevel), 1];
    });
  }
  key(x: number, y: number, w: number, h: number, power: boolean): void {
    const r = h < 13 ? 1.4 : 2, k = this.k;
    this.fill(x - 1.4, y - 1.2, w + 2.8, h + 3, r + 1.2, (_u, v) => [to(SEAM, grey(58), soft(h + 1.2, h + 3, v) * 0.8), 0.95]);
    this.shadow(x + 1, y + 2, w, h, r, 2.6, 0.55);
    this.fill(x, y, w, h, r, (u, v, d) => {
      const t = v / h, a = 1 - t, base = by(to(KEY_LOW, KEY_UP, clamp(0.42 * a + 0.58 * a * a, -0.3, 1)), power ? 0.72 : 1);
      const n = (speck(Math.trunc(v * k) * 13 + Math.trunc(x * 3)) - 0.5) * 4, rim = 1 - soft(0.4, 1.7, d);
      const up = v < u && v < w - u && v < h / 2 ? 38 : v > h - 2 ? -12 : u < 2 ? 9 : -8;
      return [plus(base, 5 * bump(u / w, 0.3, 0.34) * (1 - t) + n + rim * up), 1];
    });
    if (power) this.fill(x + w * 0.22, y + h * 0.46, w * 0.56, 2, 1, () => [grey(187), 0.78]);
  }
  /// A turned knob with a smooth skirt, a polished chamfer and a spun face.
  knob(x: number, y: number, d: number): void {
    const r = d / 2, k = this.k, high = Math.min(16, 4 + r * 0.16);
    this.shadow(x + high * 0.25, y + high * 0.95, d, d, r, high * 1.1, 0.75);
    this.shadow(x - 1, y + 1, d + 2, d + 2, r + 1, 3.5, 0.6);
    this.fill(x - 2.6, y - 2.6, d + 5.2, d + 5.2, r + 2.6, (_u, v, g) => [to(SEAM, grey(66), (1 - soft(0, 1.3, g)) * soft(0.5, 1, v / d)), 1]);
    const deep = r > 36 ? 0.91 : 0.82, mouth = 1.5 / (r * k);
    this.fill(x, y, d, d, r, (u, v) => {
      const dx = (u - r) / r, dy = (v - r) / r, q = Math.hypot(dx, dy), nx = dx / Math.max(q, 0.001), ny = dy / Math.max(q, 0.001);
      const face = nx * -0.45 + ny * -0.893, l = Math.max(0, face);
      const skirt = (0.24 + 0.55 * l * l) * (0.5 + 0.5 * soft(1, 0.93, q)), ring = 0.62 + 1.9 * l * l * l + 0.35 * bump(face, -0.95, 0.14);
      const a = Math.abs(nx * 0.62 + ny * -0.785), b = Math.abs(nx * 0.97 + ny * 0.24), line = speck(Math.trunc(q * r * k) * 31 + Math.trunc(r * 7)) - 0.5;
      const fan = 0.92 + (0.24 * a ** 10 + 0.12 * b ** 16) * soft(0.02, 0.35, q) * (1 + line * 0.5) + line * 0.06 - 0.16 * dy;
      const s = soft(deep - mouth, deep + mouth, q), edge = soft(deep - 0.045 - mouth, deep - 0.045 + mouth, q);
      return [by(CAP, (fan * (1 - edge) + ring * edge) * (1 - s) + skirt * s).map((c) => Math.min(255, c)) as C, 1];
    });
  }
  jack(x: number, y: number, d: number): void {
    const r = d / 2 - 1;
    this.shadow(x + 1, y + 2.6, r * 2, r * 2, r, 3, 0.7);
    this.fill(x + 1, y + 1, r * 2, r * 2, r, (u, v) => {
      const dx = (u - r) / r, dy = (v - r) / r, q = Math.hypot(dx, dy), hole = (d / 2 - 7) / r;
      if (q < hole) { const deep = soft(hole / 2, hole, q); return [to(grey(3), [70, 54, 26], deep * deep * Math.max(0, dy) * 0.9), 1]; }
      const s = ((q - hole) / (1 - hole)) * 2 - 1, l = Math.max(0, (dx / q) * s * -0.4 + (dy / q) * s * -0.7 + Math.sqrt(Math.max(0, 1 - s * s)) * 0.6);
      return [to(by([205, 164, 86], 0.42 + 0.78 * l), [255, 244, 208], Math.min(1, l ** 12 * 0.9)), 1];
    });
  }
  line(x0: number, y0: number, x1: number, y1: number, wide: number, c: C, a: number): void {
    const k = this.k, half = Math.max(wide / 2, 0.55 / k), dx = x1 - x0, dy = y1 - y0, long = Math.max(0.001, dx * dx + dy * dy), x = Math.min(x0, x1), y = Math.min(y0, y1);
    this.over(x, y, Math.abs(dx), Math.abs(dy), 0, half + 1, (u, v) => {
      const px = u + x - x0, py = v + y - y0, s = clamp((px * dx + py * dy) / long, 0, 1);
      return [c, a * clamp((half - Math.hypot(px - dx * s, py - dy * s)) * k + 0.5, 0, 1)];
    });
  }
}

const FACE: Record<string, string> = { MICRO: 'Print', SERIF: 'Model', SCRIPT: 'Script', SYM: 'Symbols' };
/// `k` pixels for each point of the front; the unit stands 6 points above the picture's lower edge.
export async function face(k: number): Promise<HTMLCanvasElement> {
  const high = front.h, w = Math.round(1140 * k), h = Math.round((high + 6) * k), e = new Easel(w, h, k);
  e.over(16, high - 2, 1108, 8, 0, 0, (x, y) => [grey(0), 0.86 * soft(0, 26, x) * soft(1108, 1082, x) * (1 - y / 8)]);
  e.sheet(1140, high, 8 * 1009 + 5);
  // the lower part is a sheet of its own, set back a little
  e.over(4, 256, 1132, 144, 2, 0, (_u, y) => [grey(0), 0.07 + 0.35 * (1 - soft(0, 9, y))]);
  e.fill(4, 255, 1132, 1.6, 0, () => [grey(0), 0.95]);
  e.fill(4, 256.8, 1132, 0.9, 0, () => [grey(255), 0.13]);
  for (const q of front.parts) {
    if (q.kind === 'Key') e.key(q.x, q.y, q.w, q.h, q.id.endsWith('Power'));
    if (q.kind === 'Knob') e.knob(q.x, q.y, q.w);
    if (q.kind === 'Jack') e.jack(q.x, q.y, q.w);
  }
  for (const t of front.ticks) e.line(t.x0, t.y0, t.x1, t.y1, 1, [212, 178, 106], 0.82);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!, img = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    for (let j = 0; j < 3; j++) img.data[i * 4 + j] = Math.trunc(clamp(e.px[i * 4 + j] + speck(i), 0, 255));
    img.data[i * 4 + 3] = e.px[i * 4 + 3] * 255;
  }
  g.putImageData(img, 0, 0);
  const badge = new Image();
  badge.src = '/art/badge.png';
  await badge.decode();
  g.imageSmoothingQuality = 'high';
  g.drawImage(badge, 45 * k, 17 * k, 108 * k, 16.6 * k);
  g.textBaseline = 'alphabetic';
  for (const p of front.prints) {
    g.font = `${p.size * k}px ${FACE[p.face]}`;
    await document.fonts.load(g.font, p.text);
    g.fillStyle = p.ink === 'Gold' ? 'rgb(221,184,102)' : 'rgb(212,178,106)';
    // the line of text stands in the middle of its measured box
    const m = g.measureText(p.text), rise = m.fontBoundingBoxAscent, fall = m.fontBoundingBoxDescent;
    g.fillText(p.text, p.x * k, p.y * k + (p.h * k - rise - fall) / 2 + rise);
  }
  return canvas;
}
