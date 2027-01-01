/// The turntable's back and underside, which only the turned model shows. Socket and type plate follow a photo of the
/// back; the underside is not measured: a plain board with screws and slots for air, as such units have.
import { Mesh, Place, Skin, v3 } from './mesh';
import { BASE, BASE_LOW, DEEP, WIDE } from './pl333';

/// How far the board lies inside the edge of the base, and how deep.
const IN = 5, SUNK = 1.5;

export function underside(m: Mesh): void {
  const o = Place.flat([0, 0, 0]), x0 = BASE_LOW[0], x1 = WIDE - x0, z0 = BASE_LOW[1], z1 = DEEP - z0, y = -BASE, up = y + SUNK;
  const down = (a: number, b: number, c: number, d: number, high: number, skin: Skin): void => m.quad(o, v3(a, high, b), v3(c, high, b), v3(c, high, d), v3(a, high, d), v3(0, -1, 0), skin);
  // the rim of the base, its step, and the board
  down(x0, z0, x1, z0 + IN, y, Skin.Black);
  down(x0, z1 - IN, x1, z1, y, Skin.Black);
  down(x0, z0 + IN, x0 + IN, z1 - IN, y, Skin.Black);
  down(x1 - IN, z0 + IN, x1, z1 - IN, y, Skin.Black);
  const [a, b, c, d] = [x0 + IN, z0 + IN, x1 - IN, z1 - IN];
  m.quad(o, v3(a, y, b), v3(c, y, b), v3(c, up, b), v3(a, up, b), v3(0, 0, 1), Skin.Satin);
  m.quad(o, v3(a, y, d), v3(c, y, d), v3(c, up, d), v3(a, up, d), v3(0, 0, -1), Skin.Satin);
  m.quad(o, v3(a, y, b), v3(a, y, d), v3(a, up, d), v3(a, up, b), v3(1, 0, 0), Skin.Satin);
  m.quad(o, v3(c, y, b), v3(c, y, d), v3(c, up, d), v3(c, up, b), v3(-1, 0, 0), Skin.Satin);
  down(a, b, c, d, up, Skin.Satin);
  for (const x of [a + 9, WIDE / 2, c - 9]) for (const z of [b + 9, d - 9]) {
    const s = Place.flat([x, up, z]);
    m.lathe(s, [[0, 4.2], [-0.9, 3.7], [-1.2, 2.6], [-1.2, 1.1], [-0.5, 0.9], [-0.5, 0]], true, 24, Skin.Gun);
  }
  for (const left of [96, 268]) for (let i = 0; i < 9; i++) down(left + i * 7, 196, left + i * 7 + 2.6, 236, up - 0.1, Skin.Gap);
}
/// The round silver socket and the type plate on the back wall.
export function back(m: Mesh): void {
  const o = Place.flat([0, 0, 0]), s = new Place([357, -14, 0], [0, 0, -1], [0, 1, 0], [1, 0, 0]);
  m.lathe(s, [[0, 5.3], [1, 5.3], [1.4, 4.9], [1.4, 4.9], [1.4, 3.4], [1.4, 3.4], [-0.1, 3.3]], false, 32, Skin.Alu);
  m.lathe(s, [[0.1, 3.3], [0.1, 0]], false, 32, Skin.Black);
  m.lathe(s, [[0.1, 0.9], [1.1, 0.8], [1.1, 0]], false, 16, Skin.Chrome);
  const [a, b, c, d, z] = [PLATE.x0, PLATE.y0, PLATE.x1, PLATE.y1, -0.35];
  m.quad(o, v3(a, b, z), v3(c, b, z), v3(c, d, z), v3(a, d, z), v3(0, 0, -1), 24 as Skin);
  for (const [p, q, n] of [[v3(a, b, 0), v3(c, b, 0), v3(0, -1, 0)], [v3(a, d, 0), v3(c, d, 0), v3(0, 1, 0)], [v3(a, b, 0), v3(a, d, 0), v3(-1, 0, 0)], [v3(c, b, 0), v3(c, d, 0), v3(1, 0, 0)]] as const) m.quad(o, p, q, v3(q[0], q[1], z), v3(p[0], p[1], z), n, Skin.Alu);
}
const PLATE = { x0: 266, x1: 336, y0: -24, y1: -3 };
/// What is printed on the type plate.
export function plate(name: string): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = 1120; c.height = 336;
  g.fillStyle = '#c9cacb'; g.fillRect(0, 0, 1120, 336);
  g.strokeStyle = g.fillStyle = '#17171a'; g.lineWidth = 5; g.strokeRect(16, 16, 1088, 304);
  g.textBaseline = 'middle';
  const text = (t: string, x: number, y: number, px: number, wide: number): void => { g.font = `600 ${px}px "Helvetica Neue", Arial, sans-serif`; g.fillText(t, x, y, wide); };
  if (name) text(name, 56, 96, 92, 620);
  text('STEREO TURNTABLE', 56, name ? 186 : 120, 50, 620);
  text('PL-333', 56, 262, 74, 500);
  return c;
}
/// What was built without the dark of the gap below it, which would hide the underside.
export function without_gap(packed: Float32Array): Float32Array {
  const out: number[] = [];
  for (let i = 0; i < packed.length; i += 24) if (packed[i + 3] !== Skin.Gap) out.push(...packed.subarray(i, i + 24));
  return new Float32Array(out);
}
