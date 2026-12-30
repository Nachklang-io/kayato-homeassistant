/// Everything of the turntable that moves; a port of src/tt/motion.blood of KAYATO. The integration in Home Assistant
/// knows where the needle is; this only makes the parts move there as on the real unit.
import { Place, type V3 } from './mesh';
import * as pl from './pl333';

/// Resting angle of the arm, and how far it tips when it is up.
export const REST = 90;
export const TIP = 3;
/// The arm goes no nearer to the spindle by hand than this, in millimetres.
const INMOST = 52;
/// The seconds that the hand needs to put a record on, turn it over or take it off.
export type Act = 'none' | 'put' | 'turn' | 'off';
export const ACT_SECS: Record<Act, number> = { none: 0, put: 2.4, turn: 1.7, off: 1.8 };

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
export const ease = (x: number): number => x * x * (3 - 2 * x);
const out = (x: number): number => { const y = 1 - clamp(x, 0, 1); return 1 - y * y * y; };
const glide = (from: number, to: number, most: number): number => from + clamp(to - from, -most, most);

export class Motion {
  /// The cover is open, or on its way there.
  open = false;
  lid = 0;
  motor = false;
  fast = false;
  cue_up = false;
  /// Size of the record: 30, 17, or 0 for none; the length of its side in seconds and where its titles begin.
  record = 0;
  cut_for = 33.333;
  long = 1200;
  back = false;
  starts: number[] = [];
  /// Place of the needle in the side, in seconds.
  at = 0;
  rpm = 0;
  spin = 0;
  yaw = REST;
  lift = 0;
  lift_to = 0;
  way: 'none' | 'lead' | 'home' = 'none';
  way_to = REST;
  /// The needle is in the groove.
  down = false;
  hand = false;
  hand_to = REST;
  /// The start of a title that the arm caught at; below 0 none.
  caught = -1;
  act: Act = 'none';
  act_at = 0;
  start_down = 0;
  keys = [0, 0, 0, 0];
  finger = [false, false, false, false];
  knobs: pl.Knobs = { speed: 0, cue: 0, size: 1, noise: 0.5, start: 0, lyrics: 0, search: 0, title: 0, covers: 0 };

  /// First and last radius of the grooves in millimetres.
  grooves(): [number, number] { return this.record === 17 ? [84, 47] : [pl.LP_R - 4, 57]; }
  radius_at(sec: number): number {
    const [outer, inner] = this.grooves();
    return outer - (outer - inner) * clamp(sec / Math.max(this.long, 1), 0, 1.03);
  }
  /// The place in the side, in seconds, that lies under the needle at `yaw`.
  sec_at(yaw: number): number {
    const [outer, inner] = this.grooves();
    return clamp((outer - pl.needle_radius(yaw)) / (outer - inner), 0, 1) * this.long;
  }
  target(): number { return !this.motor ? 0 : this.fast ? 45 : 33.333; }
  at_rest(): boolean { return !this.motor && !this.hand && this.act === 'none' && this.yaw < REST + 1 && this.lift < 0.01; }
  /// Nothing moves: platter, arm, cover and keys are where they stay.
  still(): boolean {
    return this.at_rest() && this.way === 'none' && this.lift_to === 0 && this.rpm < 0.01 && this.lid === (this.open ? 1 : 0) && this.start_down === 0
      && this.keys.every((k, i) => k === (this.finger[i] ? 1 : 0)) && this.knobs.speed === (this.fast ? 1 : 0) && this.knobs.cue === (this.cue_up ? 1 : 0) && this.knobs.size === (this.record === 17 ? 0 : 1);
  }

  raise(): void { this.lift_to = 1; this.down = false; }
  go_home(): void {
    this.motor = false;
    this.caught = -1;
    if (this.yaw > REST + 0.4) { this.way = 'home'; this.raise(); this.way_to = REST; } else { this.way = 'none'; this.lift_to = 0; }
  }
  /// Leads the arm over the record's edge, or over `sec` seconds of its side.
  lead(sec: number): void {
    this.motor = true;
    this.way = 'lead';
    this.raise();
    this.caught = sec > 0 ? sec : -1;
    this.way_to = pl.yaw_for(sec > 0 ? this.radius_at(sec) : this.record === 17 ? 85.6 : pl.LP_R - 1.6);
  }
  /// A hand takes the arm: it rises, and nothing automatic goes on.
  take(): void { this.hand = true; this.way = 'none'; this.raise(); this.hand_to = this.yaw; this.caught = -1; }
  /// The hand wants the arm at `yaw`. Near the start of a title it catches there.
  pull(yaw: number): void {
    if (!this.hand) return;
    this.hand_to = clamp(yaw, REST, pl.yaw_for(INMOST));
    this.caught = -1;
    if (!this.record) return;
    const r = pl.needle_radius(this.hand_to);
    this.starts.forEach((s, i) => {
      const q = this.radius_at(s), next = this.starts[i + 1] ?? this.long;
      if (Math.abs(q - r) < Math.min(1.6, (q - this.radius_at(next)) / 6)) { this.caught = s; this.hand_to = pl.yaw_for(q); }
    });
  }
  /// The hand lets go. Gives the second of the side where the needle comes down, or null when the arm goes to its rest.
  let_go(): number | null {
    this.hand = false;
    const r = pl.needle_radius(this.hand_to), [outer] = this.grooves();
    if (!this.record || this.hand_to < REST + 4 || r > outer + 6) { this.way = 'home'; this.way_to = REST; return null; }
    this.way = 'lead';
    this.way_to = this.hand_to;
    return this.caught >= 0 ? this.caught : this.sec_at(this.hand_to);
  }

  /// Moves everything on by `dt` seconds, in small even steps.
  step(dt: number): void {
    for (let left = dt; left > 0; left -= 1 / 120) this.bit(Math.min(left, 1 / 120));
  }
  private bit(dt: number): void {
    this.lid = glide(this.lid, this.open ? 1 : 0, dt / 1.2);
    const target = this.target();
    this.rpm += (target - this.rpm) * Math.min(1, dt * (target > this.rpm ? 1.6 : 1.1));
    if (Math.abs(this.rpm - target) < 0.02) this.rpm = target;
    this.spin = (this.spin + (this.rpm / 60) * 2 * Math.PI * dt) % (2 * Math.PI);
    this.lift = glide(this.lift, this.lift_to, dt * (this.lift_to > this.lift ? 3 : 1.1));
    if (this.hand) {
      if (this.lift > 0.97 || this.yaw > REST + 8) this.yaw += (this.hand_to - this.yaw) * Math.min(1, dt * 22);
    } else if (this.way !== 'none' && this.lift > 0.97) {
      // the drive starts and stops gently
      const far = this.way_to - this.yaw, most = Math.min(22, 2.5 + Math.abs(far) * 6) * dt;
      if (Math.abs(far) <= Math.max(most, 0.01)) {
        this.yaw = this.way_to;
        this.lift_to = this.way === 'lead' && this.cue_up ? 1 : 0;
        this.way = 'none';
      } else this.yaw += Math.sign(far) * most;
    }
    const r = pl.needle_radius(this.yaw), [outer, inner] = this.grooves();
    this.down = this.record !== 0 && this.act === 'none' && this.lift < 0.04 && this.lift_to <= 0 && r < outer + 4 && r > inner - 6;
    // the needle settles into its groove instead of jumping there
    if (this.down && this.rpm > 0.5) this.yaw += (pl.yaw_for(this.radius_at(this.at)) - this.yaw) * Math.min(1, dt * 6);
    if (this.act !== 'none') {
      this.act_at += dt;
      if (this.act_at >= ACT_SECS[this.act]) {
        if (this.act === 'off') { this.record = 0; this.starts = []; this.back = false; }
        if (this.act === 'turn') this.back = !this.back;
        this.act = 'none';
        this.act_at = 0;
      }
    }
    this.start_down = glide(this.start_down, 0, dt * 5);
    for (let i = 0; i < 4; i++) this.keys[i] = glide(this.keys[i], this.finger[i] ? 1 : 0, dt / (this.finger[i] ? 0.04 : 0.11));
    const k = dt / 0.15, n = this.knobs;
    this.knobs = {
      speed: glide(n.speed, this.fast ? 1 : 0, k), cue: glide(n.cue, this.cue_up ? 1 : 0, k), size: glide(n.size, this.record === 17 ? 0 : 1, k), noise: n.noise,
      start: Math.min(1, this.start_down * 1.6), lyrics: this.keys[0], search: this.keys[1], title: this.keys[2], covers: this.keys[3],
    };
  }

  /// Where the record is, and how much of it shows. On its way it stays clear of the open cover: it leaves the spindle
  /// straight up and then comes towards the listener.
  disc(): [Place, number] {
    const p = clamp(this.act_at / Math.max(0.1, ACT_SECS[this.act]), 0, 1), turning = this.act === 'turn';
    let high = 0, turn = 0, shows = 1;
    if (this.act === 'put') { high = 1 - out((p - 0.1) / 0.9); shows = clamp((p - 0.1) * 5, 0, 1); }
    if (this.act === 'off') { high = 1 - out(1 - p); shows = 1 - clamp((p - 0.75) * 4, 0, 1); }
    if (turning) { high = Math.sin(Math.PI * ease(p)); turn = Math.PI * ease(clamp((p - 0.12) / 0.76, 0, 1)); }
    const up = high * (turning ? 172 : 150), ahead = Math.max(0, up - 10) * 0.8, a = this.spin + high * (turning ? 0 : 0.44);
    const s = Math.sin(a), c = Math.cos(a), st = Math.sin(turn), ct = Math.cos(turn), nod = turning ? 0 : high * 0.22, sn = Math.sin(nod), cn = Math.cos(nod);
    const way = (v: V3): V3 => { const x = v[0] * ct - v[1] * st, y = v[0] * st + v[1] * ct; return [x, y * cn - v[2] * sn, y * sn + v[2] * cn]; };
    return [new Place([pl.HUB_X, pl.DISC_Y + up, pl.HUB_Z + ahead], way([c, 0, s]), way([0, 1, 0]), way([-s, 0, c])), shows];
  }
}
