/// Turning the whole turntable in space, on the full screen only: by hand, or by itself. Pure numbers, no browser.
import { add, cross, dot, mul, sub, unit, type V3 } from './mesh';
import { DEEP, LID_OPEN, PT, WIDE } from './pl333';
import { FAR, eye_up, frame, panes, type Lens } from './view';
import { ease } from './motion';

export const MODES = ['hand', 'left', 'right', 'chance'] as const;
export type Mode = (typeof MODES)[number];
/// Turns a minute: the slowest, the fastest, and what it begins with.
export const TEMPO = [1, 20, 5] as const;
/// From where it is seen while it turns, in degrees above.
const ABOVE = 24;
const TAU = 2 * Math.PI;

/// Three axes at right angles: where the model's own x, y and z point to in the room.
export type Turned = [V3, V3, V3];
export const STRAIGHT: Turned = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const about = (v: V3, axis: V3, a: number): V3 => { const c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(cross(axis, v), s)), mul(axis, dot(axis, v) * (1 - c))); };
/// Turns further by `by`: the axis in the room, as long as the angle.
export function turned(t: Turned, by: V3): Turned {
  const a = Math.hypot(...by);
  if (a < 1e-9) return t;
  const axis = mul(by, 1 / a), x = unit(about(t[0], axis, a)), y = about(t[1], axis, a), z = unit(cross(x, y));
  return [x, cross(z, x), z];
}
export const to_room = (t: Turned, v: V3): V3 => add(add(mul(t[0], v[0]), mul(t[1], v[1])), mul(t[2], v[2]));
export const to_model = (t: Turned, v: V3): V3 => [dot(t[0], v), dot(t[1], v), dot(t[2], v)];
/// The shortest way back to straight: axis and angle as one.
function way_back(t: Turned): V3 {
  const c = Math.min(1, Math.max(-1, (t[0][0] + t[1][1] + t[2][2] - 1) / 2)), a = Math.acos(c);
  if (a < 1e-5) return [0, 0, 0];
  // half a turn has no single way: any of the axes that stay will do
  if (a > Math.PI - 1e-3) { const [i] = [0, 1, 2].sort((p, q) => t[q][q] - t[p][p]), e: V3 = [0, 0, 0]; e[i] = 1; return mul(unit(add(t[i], e)), a); }
  return mul(unit([t[2][1] - t[1][2], t[0][2] - t[2][0], t[1][0] - t[0][1]]), a);
}

/// The middle it turns round, and how far it reaches from there, for a cover that is open by `lid`.
function middle(lid: number): { at: V3; reach: number } {
  const at: V3 = [WIDE / 2, -6 + 96 * ease(lid), DEEP / 2 - 22 * ease(lid)];
  let reach = 0;
  for (const p of panes(LID_OPEN * ease(lid))) for (const a of [0, p.long]) for (const b of [0, p.wide]) reach = Math.max(reach, Math.hypot(...sub(add(add(p.at, mul(p.u, a)), mul(p.w, b)), at)));
  for (const x of [0, WIDE]) for (const y of [0, -44]) for (const z of [0, DEEP]) reach = Math.max(reach, Math.hypot(...sub([x, y, z], at)));
  return { at, reach };
}
const REACH = Array.from({ length: 21 }, (_, i) => middle(i / 20).reach);

export class Spin {
  on = false;
  mode: Mode = 'right';
  tempo: number = TEMPO[2];
  /// 0 the usual view, 1 in the middle of the room.
  away = 0;
  turn: Turned = STRAIGHT;
  held = false;
  /// Two fingers make it larger or smaller.
  near = 1;
  /// Radians a second, in the room.
  pace: V3 = [0, 0, 0];
  private goal: V3 = [0, 1, 0];
  private next = 0;
  constructor(private readonly chance: () => number = Math.random) {}

  begin(): void { if (!this.active()) { this.turn = STRAIGHT; this.pace = [0, 0, 0]; this.near = 1; } this.on = true; this.next = 0; }
  end(at_once = false): void { this.on = this.held = false; if (at_once) { this.away = 0; this.turn = STRAIGHT; this.pace = [0, 0, 0]; } }
  /// It is not, or not yet again, the usual view.
  active(): boolean { return this.on || this.away > 0; }
  still(): boolean { return !this.active() || (this.on && this.away === 1 && this.mode === 'hand' && !this.held && Math.hypot(...this.pace) < 0.004); }

  /// A finger went by `dx` and `dy` and turned by `roll`, all in radians; `dt` is what it took in seconds.
  drag(dx: number, dy: number, roll: number, dt: number): void {
    const { right, up, ahead } = axes(this.up(1)), by = add(add(mul(up, dx), mul(right, dy)), mul(ahead, roll));
    this.turn = turned(this.turn, by);
    const now = mul(by, 1 / Math.max(dt, 0.004)), fast = Math.hypot(...now);
    this.pace = add(mul(this.pace, 0.6), mul(fast > 12 ? mul(now, 12 / fast) : now, 0.4));
  }
  step(dt: number): void {
    for (let left = Math.min(dt, 0.25); left > 0; left -= 1 / 60) this.bit(Math.min(left, 1 / 60));
  }
  private bit(dt: number): void {
    if (!this.active()) return;
    this.away = Math.min(1, Math.max(0, this.away + (this.on ? dt : -dt) / 1.1));
    if (!this.on) { // home: it must be straight when the view has arrived
      this.turn = this.away ? turned(this.turn, mul(way_back(this.turn), Math.min(1, (dt / 1.1 / (this.away + dt / 1.1)) * 2.2))) : STRAIGHT;
      this.pace = [0, 0, 0];
      return;
    }
    if (this.held) return;
    const fast = (this.tempo / 60) * TAU;
    let want: V3 = [0, 0, 0];
    if (this.mode === 'left' || this.mode === 'right') {
      // round its own upright axis, which rises again on the way
      const y = this.turn[1], lean = cross(y, [0, 1, 0]), s = Math.hypot(...lean);
      want = mul(y, this.mode === 'left' ? -fast : fast);
      if (s > 1e-4 || y[1] < 0) want = add(want, mul(s > 1e-3 ? mul(lean, 1 / s) : this.turn[0], Math.min(1.4, 1.6 * Math.acos(Math.min(1, Math.max(-1, y[1]))))));
    } else if (this.mode === 'chance') {
      this.next -= dt;
      if (this.next <= 0) {
        this.next = (2.5 + 3 * this.chance()) * Math.min(3, 5 / this.tempo + 0.5);
        const h = 2 * this.chance() - 1, a = TAU * this.chance(), r = Math.sqrt(1 - h * h);
        this.goal = [r * Math.cos(a), h, r * Math.sin(a)];
      }
      want = mul(this.goal, fast);
    }
    const k = Math.min(1, dt * (this.mode === 'hand' ? 2.4 : 1.8));
    this.pace = add(mul(this.pace, 1 - k), mul(want, k));
    this.turn = turned(this.turn, mul(this.pace, dt));
  }
  private up(away: number, lid = 1): number { return eye_up(lid) * (1 - away) + ABOVE * away; }

  /// The eye as the model sees it, at `res` pixels a point. `usual` is the place and width of the usual
  /// picture, `free` the middle and size of what there is for the turned one: so one view goes over into the other without a jump.
  lens(lid: number, res: number, usual: { x: number; y: number; wide: number }, free: { x: number; y: number; size: number }): Lens {
    const e = ease(this.away), f = frame(lid), k0 = usual.wide / f.w, { at } = middle(lid), { right, up, ahead } = axes(this.up(e, lid));
    const n = Math.max(0, Math.min(1, lid)) * 20, i = Math.min(19, Math.floor(n)), reach = REACH[i] + (REACH[i + 1] - REACH[i]) * (n - i);
    const size = free.size * 0.49 * this.near * (Math.sqrt(FAR * FAR - reach * reach) / reach / FAR);
    const mix = (a: number, b: number): number => a + (b - a) * e;
    // the point that the eye looks at goes from the front edge to the middle
    const aim = add(mul([WIDE / 2, 0, DEEP], 1 - e), mul(at, e)), eye = sub(aim, mul(ahead, FAR)), t = this.turn;
    return {
      eye: add(at, to_model(t, sub(eye, at))), right: to_model(t, right), up: to_model(t, up), ahead: to_model(t, ahead),
      cx: mix(usual.x + usual.wide / 2, free.x) * res, cy: mix(usual.y + f.edge * k0, free.y) * res, k: mix(PT * k0, size) * res,
    };
  }
}
function axes(up: number): { right: V3; up: V3; ahead: V3 } {
  const s = Math.sin((up * Math.PI) / 180), c = Math.cos((up * Math.PI) / 180);
  return { right: [1, 0, 0], up: [0, c, -s], ahead: [0, -s, -c] };
}
