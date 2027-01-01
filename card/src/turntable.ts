/// The turntable on the card: follows the state in Home Assistant, draws while something moves, and takes hands.
import * as pl from './pl333';
import { ACT_SECS, Motion, REST } from './motion';
import { ACROSS, MOST, beside, eye_up, frame, ground, spot } from './view';
import { Stage, type Space } from './stage';
import { Spin } from './spin';
import { plate } from './under';
import type { Link, State } from './link';
import { bitmap, label, type Bitmap } from './label';
import { on_badge, on_strip } from './logo';

export type Quality = 'auto' | 'high' | 'low';
export interface Figures { fps: number; ms: number; w: number; h: number }
type Key = 'speed' | 'cue' | 'size' | 'start' | 'favorites';
/// The keys on the front strip in points, and the one beside the arm in millimetres.
const STRIP: [Key, number, number, number, number][] = [['speed', 132, 14, 94, 17], ['cue', 601, 14, 126, 17], ['size', 826, 14, 95, 17], ['start', 958, 13, 144, 19]];
const FAVORITES = [385, 128, 28, 10];

export class Turntable {
  readonly root = document.createElement('div');
  readonly m = new Motion();
  readonly spin = new Spin();
  /// The fingers on the turned model.
  private readonly fingers = new Map<number, [number, number]>();
  private moved_at = 0;
  /// On the whole screen: where the usual picture has its place, and how much of its height the keys leave clear.
  room = { x: 0, y: 0, w: 1, h: 1, clear: 1 };
  figures: Figures = { fps: 0, ms: 0, w: 0, h: 0 };
  private canvas: HTMLCanvasElement | null = null;
  private stage: Stage | null = null;
  private seen = false;
  private wide = 0;
  private frame = 0;
  private last = 0;
  private first = true;
  private was: State | null = null;
  private act_seen = 0;
  private scale = 1;
  private coarse = false;
  private times: number[] = [];
  private broken = false;
  private mine = false;
  private lean = 0;
  private reach: { x: number; y: number; far: boolean; key: Key | null } | null = null;
  private labels = '';
  private backdrop: HTMLCanvasElement | null = null;
  private dyed = '';
  private logo: string | null | undefined;
  private readonly size = new ResizeObserver(() => this.fit());
  private readonly view = new IntersectionObserver((e) => { this.seen = e[e.length - 1].isIntersecting; if (this.seen) this.wake(); });
  private readonly shown = (): void => { this.last = 0; this.wake(); };

  constructor(private readonly link: Link, private readonly file: (name: string) => string, private readonly quality: Quality, private readonly tell: { menu(): void; favorites(): void; no_webgl(why: string): void; back(): void; /** A tap beside it; true when something came of that. */ free(): boolean }) {
    this.root.className = 'deck';
    this.coarse = quality === 'low';
    this.size.observe(this.root);
    this.view.observe(this.root);
    document.addEventListener('visibilitychange', this.shown);
    this.root.addEventListener('pointerdown', (e) => this.down(e));
    this.root.addEventListener('pointermove', (e) => this.move(e));
    this.root.addEventListener('pointerup', (e) => this.up(e));
    this.root.addEventListener('pointercancel', (e) => { this.lift(e); this.cancel(); });
    // a touch is done with when the finger lifts: the click that browsers send after it would hit the dialog it has just opened
    this.root.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    // the page scrolls over the turntable, but not while a finger holds the arm
    this.root.addEventListener('touchstart', (e) => { if (this.spin.active() || (e.touches.length === 1 && this.near(...this.point(e.touches[0])))) e.preventDefault(); }, { passive: false });
  }
  close(): void {
    cancelAnimationFrame(this.frame);
    this.size.disconnect();
    this.view.disconnect();
    document.removeEventListener('visibilitychange', this.shown);
    this.stage?.close();
    this.stage = null;
  }

  // -- the state ----------------------------------------------------------------------------------------------------

  follow(s: State): void {
    const m = this.m, was = this.was, now = this.link.now(), size = s.record?.size ?? 0;
    this.was = s;
    m.open = s.lid;
    m.fast = s.fast;
    m.motor = s.motor;
    m.long = s.groove?.secs ?? 1200;
    m.starts = s.groove?.cuts.map((c) => c.at) ?? [];
    const back = s.side % 2 === 1, late = now - s.act_at;
    if (s.act !== 'none' && s.act_at !== this.act_seen && late < ACT_SECS[s.act]) {
      m.act = s.act;
      m.act_at = this.first ? late : 0;
      if (s.act !== 'off') m.record = size;
      m.back = s.act === 'turn' ? !back : back;
    } else if (m.act === 'none') { m.record = size; m.back = back; }
    this.act_seen = s.act_at;
    if (m.cue_up !== s.cue_up) {
      m.cue_up = s.cue_up;
      if (m.way === 'none' && !m.hand && !this.first && m.yaw > REST + 1) { if (s.cue_up) m.raise(); else m.lift_to = 0; }
    }
    m.at = this.link.place();
    if (!m.hand) this.arm(s, was);
    if (this.first) {
      m.lid = s.lid ? 1 : 0;
      m.rpm = m.target();
      this.first = false;
      this.fit();
    }
    void this.paint(s);
    void this.sign(s.logo);
    this.wake();
  }
  /// Brings the arm to where the state has it: on its own way when that has just begun, at once on a card that is new.
  private arm(s: State, was: State | null): void {
    const m = this.m, now = this.link.now(), over = pl.yaw_for(m.radius_at(m.at));
    if (s.phase === 'lead') {
      if (was?.phase !== 'lead' || was.touch !== s.touch) m.lead(s.at);
    } else if (s.phase === 'play') {
      if (was && !this.first) {
        if (m.way !== 'lead' && Math.abs(m.yaw - over) > 1.5) { m.way = 'lead'; m.raise(); m.way_to = over; }
      } else {
        m.yaw = over;
        m.lift = m.lift_to = s.cue_up || now < s.touch ? 1 : 0;
        if (!s.cue_up) m.lift_to = 0;
      }
    } else if (s.phase === 'hand') {
      if (was?.phase !== 'hand') { m.way = 'none'; m.raise(); }
    } else if (m.yaw > REST + 0.4) { if (m.way !== 'home') m.go_home(); } else if (m.way !== 'none') { m.way = 'none'; m.lift_to = 0; }
    m.motor = s.motor;
  }
  /// The record's labels, and its vinyl.
  private async paint(s: State): Promise<void> {
    const stage = this.stage, r = s.record;
    if (!r || !stage) return;
    const real = r.labels.filter(Boolean).length > 0, key = JSON.stringify([r.uri, real ? r.labels : (r.pages[0] ?? r.image), s.side >> 1, s.print]), dyed = JSON.stringify([r.ink, r.size]);
    if (dyed !== this.dyed) {
      this.dyed = dyed;
      const faces = r.ink?.look === 'picture' ? await Promise.all((r.ink.faces ?? []).map((f) => (f ? bitmap(f).catch(() => null) : null))) : [];
      if (this.dyed !== dyed || this.stage !== stage) return;
      if (faces.length && !faces[0]) stage.dye(null, 0); // no picture came
      else {
        if (faces[0]) { stage.picture('ink', faces[0]); stage.picture('ink_under', faces[1] ?? faces[0]); }
        stage.dye(r.ink, r.size === 17 ? 87.2 : pl.LP_R);
      }
      this.wake();
    }
    if (key === this.labels) return;
    this.labels = key;
    const own = await Promise.all([0, 1].map((i) => (r.labels[i] ? bitmap(r.labels[i]!).catch(() => null) : null)));
    const from = r.pages[0] ?? r.image, cover = own[0] && own[1] ? null : from ? await bitmap(from).catch(() => (r.image && r.image !== from ? bitmap(r.image).catch(() => null) : null)) : null;
    if (this.labels !== key || this.stage !== stage) return;
    const first = s.side & ~1, sides = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (const i of [0, 1]) stage.picture(i ? 'under' : 'label', own[i] ?? label(cover, sides[(first + i) % 26], r.rpm, r.name, r.artist, s.print || !cover));
    this.wake();
  }
  /// What is mirrored in the cover and in metal.
  mirror(of: HTMLCanvasElement | null): void { this.backdrop = of; this.stage?.backdrop(of); this.wake(); }
  /// The logo on the cover and on the strip.
  private async sign(logo: string | null): Promise<void> {
    if (!this.stage || logo === this.logo) return;
    this.logo = logo;
    const [strip, badge] = await Promise.all([bitmap(this.file('strip.png')), bitmap(logo ?? this.file('badge.png'))].map((x) => x.catch(() => null)));
    if (this.logo !== logo || !this.stage) return;
    if (strip) this.stage.picture('strip', logo && badge ? on_strip(strip, badge) : strip);
    if (badge) this.stage.picture('badge', logo ? on_badge(badge) : badge);
    this.stage.picture('plate', plate(logo ? '' : 'KAYATO'));
    this.wake();
  }

  // -- drawing ------------------------------------------------------------------------------------------------------

  /// Builds the stage when it is first seen, and again after the graphics card has lost it.
  private build(): boolean {
    if (this.stage || this.broken) return !!this.stage;
    this.canvas?.remove();
    const canvas = this.canvas = document.createElement('canvas');
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.canvas === canvas) { this.stage = null; this.labels = this.dyed = ''; setTimeout(() => this.wake(), 1000); } });
    this.root.append(canvas);
    try {
      this.stage = new Stage(canvas, this.coarse ? { samples: 2, map: 1024 } : { samples: 4, map: 2048 });
    } catch (e) {
      this.broken = true;
      canvas.remove();
      this.tell.no_webgl(e instanceof Error ? e.message : String(e));
      return false;
    }
    void bitmap(this.file('sticker.png')).then((b) => { this.stage?.picture('sticker', b); this.wake(); }, () => undefined);
    this.stage.backdrop(this.backdrop);
    this.logo = undefined;
    void this.sign(this.was?.logo ?? null);
    this.fit();
    if (this.was) void this.paint(this.was);
    return true;
  }
  /// Begins to turn it in space, or brings it back.
  turn(on: boolean, at_once = false): void {
    if (on) { this.cancel(); this.spin.begin(); } else this.spin.end(at_once);
    this.fingers.clear();
    this.root.style.cursor = '';
    this.fit();
  }
  /// Where the usual picture lies in a room of `w` by `h` points.
  static usual(w: number, h: number): { wide: number; high: number } { const wide = Math.floor(Math.min(w, Math.max(160, (h * ACROSS) / MOST))); return { wide, high: (MOST * wide) / ACROSS }; }
  private space(): Space {
    const w = this.root.clientWidth, h = this.root.clientHeight, m = this.m, r = this.room, u = Turntable.usual(r.w, r.h), high = (frame(m.lid).h * u.wide) / ACROSS;
    // the whole screen has many points: no more of them than the usual picture needs, or a tablet could not keep up
    let res = Math.min(window.devicePixelRatio || 1, this.coarse ? 1.5 : 2, Math.sqrt((this.coarse ? 1.3e6 : 3.2e6) / (w * h)));
    if (!this.spin.still() || !m.still()) res *= this.scale;
    return { w, h, res, turn: this.spin.turn, lens: this.spin.lens(m.lid, res, { x: r.x + (r.w - u.wide) / 2, y: r.y + (r.h - high) / 2, wide: u.wide }, { x: r.x + r.w / 2, y: r.y + r.clear / 2, size: Math.min(r.w, r.clear) }) };
  }
  private fit(): void {
    this.wide = this.root.clientWidth;
    if (!this.wide) return;
    if (this.spin.active()) {
      this.root.style.height = '';
      if (this.canvas) this.canvas.style.width = this.canvas.style.height = '100%';
      this.wake();
      return;
    }
    const k = this.wide / ACROSS;
    this.root.style.height = `${frame(this.m.lid).h * k}px`;
    if (this.canvas) { this.canvas.style.width = `${this.wide}px`; this.canvas.style.height = `${MOST * k}px`; }
    this.wake();
  }
  wake(): void { if (!this.frame && this.seen && !this.first && document.visibilityState !== 'hidden') this.frame = requestAnimationFrame((t) => this.draw(t)); }
  private draw(t: number): void {
    this.frame = 0;
    if (!this.seen || !this.wide || !this.build() || !this.stage) return;
    const gap = this.last ? t - this.last : 16;
    if (this.quality === 'low' && this.last && gap < 28) { this.wake(); return; }
    this.last = t;
    const m = this.m, lid = m.lid;
    m.at = this.link.place();
    m.step(Math.min(gap / 1000, 1));
    const spins = this.spin.active();
    this.spin.step(gap / 1000);
    if (spins && !this.spin.active()) { this.tell.back(); this.fit(); }
    const space = this.spin.active();
    if (m.lid !== lid && !space) this.root.style.height = `${(frame(m.lid).h * this.wide) / ACROSS}px`;
    const res = (this.wide / ACROSS) * Math.min(window.devicePixelRatio || 1, this.coarse ? 1.5 : 2) , before = performance.now(), still = m.still() && this.spin.still();
    // what stands still can be as fine as the screen
    if (space) this.stage.draw(m, 0, 0, this.space()); else this.stage.draw(m, MOST, still ? res : res * this.scale);
    this.pace(gap, performance.now() - before);
    if (still) { this.last = 0; this.times = []; } else this.wake();
  }
  /// Counts the pictures. A machine that is too slow for them gets coarser ones.
  private pace(gap: number, ms: number): void {
    if (gap > 1000 || !this.canvas) return;
    this.times.push(gap);
    const mean = this.times.reduce((a, b) => a + b, 0) / this.times.length;
    this.figures = { fps: 1000 / mean, ms: this.figures.ms * 0.9 + ms * 0.1, w: this.canvas.width, h: this.canvas.height };
    if (this.times.length < 45 && (this.times.length < 5 || mean * this.times.length < 1500)) return;
    this.times = this.times.slice(-20);
    if (this.quality !== 'auto' || mean < 24) return;
    this.times = [];
    if (this.scale > 0.62) this.scale = Math.max(0.6, this.scale * (mean > 60 ? 0.6 : 0.84));
    else if (!this.coarse) { this.coarse = true; this.scale = 0.8; this.stage?.close(); this.stage = null; this.labels = this.dyed = ''; }
  }

  // -- hands --------------------------------------------------------------------------------------------------------

  private point(e: { clientX: number; clientY: number }): [number, number] {
    const r = this.root.getBoundingClientRect(), k = r.width / ACROSS;
    return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
  }
  private angle(x: number, y: number): number {
    const p = ground(eye_up(this.m.lid), frame(this.m.lid), x, y, pl.ARM_Y);
    return (Math.atan2(p[2] - pl.ARM_Z, p[0] - pl.ARM_X) * 180) / Math.PI;
  }
  /// The hand is near the arm: from a third of it on, to a little beyond the head.
  private near(x: number, y: number): boolean {
    const m = this.m;
    if (m.lid < 1 || !m.open || m.act !== 'none') return false;
    const e = eye_up(1), f = frame(1), [px, py] = spot(e, f, [pl.ARM_X, pl.ARM_Y, pl.ARM_Z]), q = pl.needle(m.yaw), [nx, ny] = spot(e, f, [q[0], q[1] + pl.ARM_Y - pl.REC_Y, q[2]]);
    const dx = nx - px, dy = ny - py, t = Math.min(1.12, Math.max(0.3, ((x - px) * dx + (y - py) * dy) / Math.max(1, dx * dx + dy * dy)));
    // a finger needs more room on a small card
    return Math.hypot(x - px - dx * t, y - py - dy * t) < Math.max(t > 0.85 ? 34 : 20, (14 * ACROSS) / Math.max(1, this.wide));
  }
  private key(x: number, y: number): Key | null {
    if (this.m.lid < 1) return null;
    const e = eye_up(1), f = frame(1), more = Math.max(3, (8 * ACROSS) / Math.max(1, this.wide));
    const inside = (a: [number, number], b: [number, number]): boolean => x > Math.min(a[0], b[0]) - more && x < Math.max(a[0], b[0]) + more && y > Math.min(a[1], b[1]) - more && y < Math.max(a[1], b[1]) + more;
    for (const [id, kx, ky, w, h] of STRIP) if (inside(spot(e, f, pl.on_strip(kx, ky)), spot(e, f, pl.on_strip(kx + w, ky + h)))) return id;
    const [kx, kz, w, d] = FAVORITES;
    return inside(spot(e, f, [kx, 0.4, kz]), spot(e, f, [kx + w, 0.4, kz + d])) ? 'favorites' : null;
  }
  /// Fingers on the turned model: one turns it, two turn it round the line of sight and make it larger.
  private drag(e: PointerEvent): void {
    const was = this.fingers.get(e.pointerId), s = this.spin;
    if (!was) return;
    const now: [number, number] = [e.clientX, e.clientY], other = [...this.fingers].find(([id]) => id !== e.pointerId)?.[1], t = e.timeStamp;
    const k = Math.PI / (Math.max(200, Math.min(this.root.clientWidth, this.root.clientHeight)) / 2) / (other ? 2 : 1);
    if (this.reach && Math.hypot(now[0] - this.reach.x, now[1] - this.reach.y) > 6) this.reach.far = true;
    let roll = 0;
    if (other) {
      const a = [was[0] - other[0], was[1] - other[1]], b = [now[0] - other[0], now[1] - other[1]];
      roll = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);
      s.near = Math.min(2.5, Math.max(0.6, (s.near * Math.max(20, Math.hypot(...b))) / Math.max(20, Math.hypot(...a))));
    }
    s.drag((now[0] - was[0]) * k, (now[1] - was[1]) * k, roll, (t - this.moved_at) / 1000);
    this.moved_at = t;
    this.fingers.set(e.pointerId, now);
    this.wake();
  }
  private lift(e: PointerEvent): void {
    if (!this.fingers.delete(e.pointerId)) return;
    // a finger that rested before it let go gives no swing
    if (e.timeStamp - this.moved_at > 80) this.spin.pace = [0, 0, 0];
    this.spin.held = this.fingers.size > 0;
    this.root.style.cursor = this.spin.held ? 'grabbing' : 'grab';
    this.wake();
  }
  private down(e: PointerEvent): void {
    if (e.button || !this.was) return;
    if (this.spin.active()) {
      if (!this.spin.on || this.fingers.size > 1) return;
      this.root.setPointerCapture(e.pointerId);
      this.fingers.set(e.pointerId, [e.clientX, e.clientY]);
      this.reach = this.fingers.size > 1 ? null : { x: e.clientX, y: e.clientY, far: false, key: null };
      this.spin.held = true;
      this.spin.pace = [0, 0, 0];
      this.moved_at = e.timeStamp;
      this.root.style.cursor = 'grabbing';
      this.wake();
      return;
    }
    const [x, y] = this.point(e);
    this.root.setPointerCapture(e.pointerId);
    this.reach = { x, y, far: false, key: this.key(x, y) };
    if (this.reach.key) {
      this.m.finger = this.reach.key === 'favorites';
    } else if (this.near(x, y)) {
      this.m.take();
      this.mine = true;
      this.lean = this.angle(x, y) - this.m.yaw;
      this.link.do('take');
    }
    this.wake();
  }
  private move(e: PointerEvent): void {
    if (this.spin.active()) { this.drag(e); return; }
    const [x, y] = this.point(e);
    if (!this.reach) {
      if (e.pointerType === 'mouse') this.root.style.cursor = this.near(x, y) ? 'grab' : 'pointer';
      return;
    }
    if (Math.abs(x - this.reach.x) + Math.abs(y - this.reach.y) > 6) this.reach.far = true;
    if (this.mine) { this.root.style.cursor = 'grabbing'; this.m.pull(this.angle(x, y) - this.lean); this.wake(); }
  }
  private up(e: PointerEvent): void {
    if (this.spin.active()) { const tap = this.reach && !this.reach.far; this.reach = null; this.lift(e); if (tap) this.tell.free(); return; }
    const reach = this.reach, m = this.m, s = this.was;
    this.reach = null;
    m.finger = false;
    this.wake();
    if (!reach || !s) return;
    if (this.mine) {
      this.mine = false;
      const sec = m.let_go();
      this.link.do('drop', sec);
      return;
    }
    if (reach.far) return;
    const [x, y] = this.point(e);
    if (beside(m.lid, x, y) && this.tell.free()) return;
    if (m.lid < 1 || !m.open) { this.link.do('lid', !m.open); return; }
    if (reach.key) { this.press(reach.key, s); return; }
    const p = ground(eye_up(1), frame(1), x, y, pl.REC_Y);
    if (Math.hypot(p[0] - pl.HUB_X, p[2] - pl.HUB_Z) < pl.LP_R) this.tell.menu(); else this.link.do('lid', false);
  }
  private cancel(): void {
    this.reach = null;
    this.m.finger = false;
    if (this.mine) { this.mine = false; this.m.hand = false; this.m.go_home(); this.link.do('drop', null); }
    this.wake();
  }
  private press(k: Key, s: State): void {
    if (k === 'start') { this.m.start_down = 1; this.link.do('start'); }
    if (k === 'cue') this.link.do('cue', !s.cue_up);
    if (k === 'speed') this.link.do('fast', !s.fast);
    if (k === 'favorites') this.tell.favorites();
  }
}
