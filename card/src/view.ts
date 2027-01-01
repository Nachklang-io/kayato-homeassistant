/// Looking at the model: the eye, the picture's frame and the panes of the dust cover; from src/scene/view.blood and
/// src/tt/motion.blood of KAYATO.
import { add, cross, dot, mul, sub, unit, type V3 } from './mesh';
import { DEEP, FOOT_IN, GROUND, LID, LID_FRONT, LID_IN, LID_LEAN, LID_OPEN, PT, STRIP, WIDE } from './pl333';
import { ease } from './motion';

/// How far the eye stands from the front edge, in millimetres.
export const FAR = 1500;
/// Width of the picture in points: the cover swings towards the eye and then stands out on both sides.
export const ACROSS = 1300;
/// A picture's size in points, where the front edge lies in it, and its pixels per point.
export interface Frame { w: number; h: number; edge: number; res: number }
export interface Lens { eye: V3; right: V3; up: V3; ahead: V3; cx: number; cy: number; k: number }

export function lens(up: number, f: Frame): Lens {
  const s = Math.sin((up * Math.PI) / 180), c = Math.cos((up * Math.PI) / 180), ahead: V3 = [0, -s, -c];
  return { eye: sub([WIDE / 2, 0, DEEP], mul(ahead, FAR)), right: [1, 0, 0], up: [0, c, -s], ahead, cx: (f.w / 2) * f.res, cy: f.edge * f.res, k: PT * f.res };
}
/// Where a point of the model lies in the picture, in points.
export function spot(up: number, f: Frame, at: V3): [number, number] {
  const l = lens(up, f), r = sub(at, l.eye), q = (FAR / dot(r, l.ahead)) * l.k;
  return [(l.cx + dot(r, l.right) * q) / f.res, (l.cy - dot(r, l.up) * q) / f.res];
}
/// Where a place in the picture lies on the level plane `high`; for a hand that points at the platter.
export function ground(up: number, f: Frame, x: number, y: number, high: number): V3 {
  const l = lens(up, f);
  const d = add(add(mul(l.ahead, FAR), mul(l.right, (x * f.res - l.cx) / l.k)), mul(l.up, (l.cy - y * f.res) / l.k));
  return add(l.eye, mul(d, (high - l.eye[1]) / d[1]));
}

/// One pane of the dust cover: a corner, two sides, and which way it faces. Its ends draw in by `first` and `last` for
/// every millimetre along `w`, since the walls lean in towards the top.
export interface Pane { at: V3; u: V3; w: V3; long: number; wide: number; n: V3; first: number; last: number }
/// A wall of the cover that faces `out` and leans the other way by `lean`. Its two ends draw in by `first` and `last`.
function wall(at: V3, u: V3, long: number, out: V3, up: V3, lean: number, first: number, last: number): Pane {
  const wide = Math.hypot(LID, lean), c = LID / wide, s = lean / wide;
  return { at, u, w: sub(mul(up, c), mul(out, s)), long, wide, n: add(mul(out, c), mul(up, s)), first: first / wide, last: last / wide };
}
export function panes(lid: number): Pane[] {
  const s = Math.sin((lid * Math.PI) / 180), c = Math.cos((lid * Math.PI) / 180);
  const ex: V3 = [1, 0, 0], run: V3 = [0, s, c], up: V3 = [0, c, -s], o: V3 = [LID_IN, 0.3, 0.6], long = WIDE - 2 * LID_IN, deep = DEEP - STRIP - 1.6;
  return [
    { at: add(add(o, mul(up, LID)), mul(add(ex, run), LID_LEAN)), u: ex, w: run, long: long - 2 * LID_LEAN, wide: deep - LID_LEAN - LID_FRONT, n: up, first: 0, last: 0 },
    wall(add(o, mul(run, deep)), ex, long, run, up, LID_FRONT, LID_LEAN, LID_LEAN),
    wall(o, ex, long, mul(run, -1), up, LID_LEAN, LID_LEAN, LID_LEAN),
    wall(o, run, deep, mul(ex, -1), up, LID_LEAN, LID_LEAN, LID_FRONT),
    wall(add(o, mul(ex, long)), run, deep, ex, up, LID_LEAN, LID_LEAN, LID_FRONT),
  ];
}
/// How far the cover reaches above the plinth's front edge in a picture, in points.
function cover_top(up: number, lid: number): number {
  const f: Frame = { w: ACROSS, h: 0, edge: 0, res: 1 };
  let top = 0;
  for (const p of panes(lid)) {
    const u = mul(p.u, p.long), w = mul(p.w, p.wide);
    for (const q of [p.at, add(p.at, u), add(p.at, w), add(add(p.at, u), w)]) top = Math.max(top, -spot(up, f, q)[1]);
  }
  return top;
}
/// Whether a place in the usual picture is beside the turntable: outside of the outline round its body and its cover.
export function beside(lid: number, x: number, y: number): boolean {
  const up = eye_up(lid), f = frame(lid), at: V3[] = [];
  for (const a of [0, WIDE]) for (const b of [0, GROUND]) for (const c of [0, DEEP]) at.push([a, b, c]);
  for (const p of panes(LID_OPEN * ease(lid))) for (const a of [0, p.long]) for (const b of [0, p.wide]) at.push(add(add(p.at, mul(p.u, a)), mul(p.w, b)));
  // it is outside when all corners lie within half a turn round it
  const turns = at.map((p) => { const [px, py] = spot(up, f, p); return Math.atan2(py - y, px - x); }).sort((a, b) => a - b);
  return turns.some((a, i) => (i + 1 < turns.length ? turns[i + 1] : turns[0] + 2 * Math.PI) - a > Math.PI);
}
/// From where the turntable is seen, in degrees above: straight from the front with the cover shut, from above with it open.
export const eye_up = (lid: number): number => 46 * ease(lid);
/// The picture's frame: as high as the unit is just now, down to the ground that its feet stand on.
export function frame(lid: number): Frame {
  const up = eye_up(lid), f: Frame = { w: ACROSS, h: 0, edge: cover_top(up, LID_OPEN * ease(lid)) + 6, res: 1 };
  f.h = Math.floor(spot(up, f, [WIDE / 2, GROUND, DEEP - FOOT_IN])[1] - 0.5);
  return f;
}
/// The most room the picture needs while the cover swings, in points.
export const MOST = Math.max(...Array.from({ length: 21 }, (_, i) => frame(i / 20).h));
/// The same view in a picture that is `high` points high and ends at the same ground.
export function frame_in(lid: number, high: number, res: number): Frame { const f = frame(lid); return { w: f.w, h: high, edge: high - f.h + f.edge, res }; }

/// The main light, high on the left in front, and the axes of its shadow map.
export const SUN = unit([-0.42, 0.82, 0.39]);
export const SIDE = unit(cross([0, 0, 1], SUN));
export const OVER = cross(SUN, SIDE);
