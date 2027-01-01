/// Solid shapes out of triangles, as src/scene/mesh.blood of KAYATO makes them.
/// Lengths are millimetres; x runs right, y up, z towards the listener.

export type V3 = [number, number, number];
export const v3 = (x: number, y: number, z: number): V3 => [x, y, z];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = dot(a, a); return l < 1e-12 ? a : mul(a, 1 / Math.sqrt(l)); };
const DEG = Math.PI / 180;

/// What a surface is made of; the numbers are the ones the shader knows.
export enum Skin { Plinth, Black, Satin, Gloss, Alu, Brushed, Chrome, Mat, Vinyl, Label, Sticker, Cream, Rubber, Strip, Gun, Gold, Bronze, White, Red, Green, Blue, VinylUnder, LabelUnder, Gap }

/// Where a shape stands: a place and its own three axes.
export class Place {
  constructor(public at: V3, public ex: V3, public ey: V3, public ez: V3) {}
  static flat(at: V3): Place { return new Place(at, [1, 0, 0], [0, 1, 0], [0, 0, 1]); }
  /// Own x axis at `yaw` degrees in the ground plane (0 right, 90 towards the listener), raised by `pitch` degrees.
  static turned(at: V3, yaw: number, pitch: number): Place {
    const s = Math.sin(yaw * DEG), c = Math.cos(yaw * DEG), sp = Math.sin(pitch * DEG), cp = Math.cos(pitch * DEG);
    return new Place(at, [c * cp, sp, s * cp], [-c * sp, cp, -s * sp], [-s, 0, c]);
  }
  spin(d: V3): V3 { return add(add(mul(this.ex, d[0]), mul(this.ey, d[1])), mul(this.ez, d[2])); }
  put(d: V3): V3 { return add(this.at, this.spin(d)); }
  /// A place inside this one.
  inner(at: V3, yaw: number): Place {
    const q = Place.turned(at, yaw, 0);
    return new Place(this.put(at), this.spin(q.ex), this.spin(q.ey), this.spin(q.ez));
  }
}

type P2 = [number, number];
const norm2 = (x: number, y: number): P2 => { const l = Math.hypot(x, y); return l < 0.00001 ? [0, 0] : [x / l, y / l]; };

/// Eight numbers a corner, as the graphics card takes them: place, surface, direction and a spare one.
export class Mesh {
  out: number[] = [];
  private tri(a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3, k: Skin): void {
    this.out.push(a[0], a[1], a[2], k, na[0], na[1], na[2], 0, b[0], b[1], b[2], k, nb[0], nb[1], nb[2], 0, c[0], c[1], c[2], k, nc[0], nc[1], nc[2], 0);
  }
  packed(): Float32Array { return new Float32Array(this.out); }

  /// A flat four-cornered face; corners in order round it, `n` pointing outwards.
  quad(p: Place, a: V3, b: V3, c: V3, d: V3, n: V3, skin: Skin): void {
    const w = p.spin(n), pa = p.put(a), pb = p.put(b), pc = p.put(c), pd = p.put(d);
    this.tri(pa, pb, pc, w, w, w, skin);
    this.tri(pa, pc, pd, w, w, w, skin);
  }

  /// Turns an outline round an axis: a row of (distance along the axis, radius); a point given twice makes a hard edge.
  /// `up` true stands on y, false lies along x.
  lathe(p: Place, line: P2[], up: boolean, round: number, skin: Skin): void {
    const on = (h: number, r: number, c: number, s: number): V3 => (up ? [r * c, h, r * s] : [h, r * c, r * s]);
    for (let i = 1; i < line.length; i++) {
      const [h0, r0] = line[i - 1], [h1, r1] = line[i];
      const dh = h1 - h0, dr = r1 - r0, len = Math.hypot(dh, dr);
      if (len < 0.0001) continue;
      const nr = dh / len, nh = -dr / len;
      for (let k = 0; k < round; k++) {
        const t0 = (k * 2 * Math.PI) / round, t1 = ((k + 1) * 2 * Math.PI) / round;
        const s0 = Math.sin(t0), c0 = Math.cos(t0), s1 = Math.sin(t1), c1 = Math.cos(t1);
        const a = p.put(on(h0, r0, c0, s0)), b = p.put(on(h1, r1, c0, s0)), c = p.put(on(h1, r1, c1, s1)), d = p.put(on(h0, r0, c1, s1));
        const n0 = p.spin(on(nh, nr, c0, s0)), n1 = p.spin(on(nh, nr, c1, s1));
        this.tri(a, b, c, n0, n0, n1, skin);
        this.tri(a, c, d, n0, n1, n1, skin);
      }
    }
  }

  /// A plate: an outline of (x, z) corners between two heights, with a narrow bevel round the top.
  plate(p: Place, line: P2[], low: number, high: number, bevel: number, skin: Skin): void {
    const n = line.length, mid: P2 = [0, 0];
    let turn = 0;
    for (let i = 0; i < n; i++) {
      mid[0] += line[i][0] / n;
      mid[1] += line[i][1] / n;
      const j = (i + 1) % n;
      turn += line[i][0] * line[j][1] - line[j][0] * line[i][1];
    }
    const way = turn > 0 ? 1 : -1, top: V3 = [0, 1, 0], inner: P2[] = [];
    for (let i = 0; i < n; i++) { // the top outline, drawn in by the bevel
      const a = line[(i + n - 1) % n], b = line[i], c = line[(i + 1) % n];
      const [ux, uz] = norm2(b[0] - a[0], b[1] - a[1]), [wx, wz] = norm2(c[0] - b[0], c[1] - b[1]);
      const [nx, nz] = norm2(-(uz + wz) * way, (ux + wx) * way);
      const k = Math.max(0.3, -(nx * uz - nz * ux) * way);
      inner.push([b[0] + (nx * bevel) / k, b[1] + (nz * bevel) / k]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = line[i], b = line[j], c = inner[i], d = inner[j];
      const [ux, uz] = norm2(b[0] - a[0], b[1] - a[1]), out: V3 = [uz * way, 0, -ux * way];
      this.quad(p, [a[0], low, a[1]], [b[0], low, b[1]], [b[0], high - bevel, b[1]], [a[0], high - bevel, a[1]], out, skin);
      if (bevel > 0) this.quad(p, [a[0], high - bevel, a[1]], [b[0], high - bevel, b[1]], [d[0], high, d[1]], [c[0], high, c[1]], unit(add(out, top)), skin);
      const w = p.spin(top), h = p.spin([0, -1, 0]);
      this.tri(p.put([mid[0], high, mid[1]]), p.put([c[0], high, c[1]]), p.put([d[0], high, d[1]]), w, w, w, skin);
      this.tri(p.put([mid[0], low, mid[1]]), p.put([a[0], low, a[1]]), p.put([b[0], low, b[1]]), h, h, h, skin);
    }
  }

  /// A box between two corners.
  block(p: Place, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, bevel: number, skin: Skin): void {
    this.plate(p, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, bevel, skin);
  }

  /// The ends of the plinth, `wide` apart, lean out towards the bottom by `k` for every millimetre: moves what was built
  /// from the number `first` on.
  flare(first: number, wide: number, k: number): void {
    const o = this.out;
    for (let i = first; i < o.length; i += 8) {
      if (o[i] < 2) o[i] += o[i + 1] * k; else if (o[i] > wide - 2) o[i] -= o[i + 1] * k;
      const n = unit([o[i + 4], o[i + 5] + Math.abs(o[i + 4]) * k, o[i + 6]]);
      [o[i + 4], o[i + 5], o[i + 6]] = n;
    }
  }
  /// Four walls round a plinth between two outlines. Each is the distance in from the ends, from front and back, and its height.
  skirt(wide: number, deep: number, top: V3, low: V3, skin: Skin): void {
    const o = Place.flat([0, 0, 0]), corner = (r: V3, i: number): V3 => [i === 0 || i === 3 ? r[0] : wide - r[0], r[2], i < 2 ? deep - r[1] : r[1]];
    for (let i = 0; i < 4; i++) {
      const a = corner(top, i), b = corner(top, (i + 1) % 4), c = corner(low, (i + 1) % 4), d = corner(low, i), n = unit(cross(sub(c, b), sub(b, a)));
      // away from the middle, or down where the wall lies flat
      const out = sub(mul(add(a, b), 0.5), [wide / 2, 0, deep / 2]), way = dot(n, [out[0], -1000, out[2]]);
      this.quad(o, a, b, c, d, way < 0 ? mul(n, -1) : n, skin);
    }
  }

  /// A round rod through a row of points.
  rod(p: Place, path: V3[], r: number, round: number, skin: Skin): void {
    for (let i = 1; i < path.length; i++) {
      const a = p.put(path[i - 1]), b = p.put(path[i]), along = unit(sub(b, a));
      const side = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), over = cross(side, along);
      for (let k = 0; k < round; k++) {
        const t0 = (k * 2 * Math.PI) / round, t1 = ((k + 1) * 2 * Math.PI) / round;
        const n0 = add(mul(side, Math.cos(t0)), mul(over, Math.sin(t0))), n1 = add(mul(side, Math.cos(t1)), mul(over, Math.sin(t1)));
        this.tri(add(a, mul(n0, r)), add(b, mul(n0, r)), add(b, mul(n1, r)), n0, n0, n1, skin);
        this.tri(add(a, mul(n0, r)), add(b, mul(n1, r)), add(a, mul(n1, r)), n0, n1, n1, skin);
      }
    }
  }
}
