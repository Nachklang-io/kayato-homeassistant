/// The amplifier's front: a picture, with everything that moves or shines drawn over it, and hands for its controls.
import front from './a676.json';
import type { State } from './link';
import type { Word } from './words';

const NS = 'http://www.w3.org/2000/svg', HIGH = front.h + 6;
interface Dial { a0: number; a1: number; steps: number; sens: number }
const DIALS: Record<string, Dial> = {
  ampRec: { a0: -90, a1: 60, steps: 6, sens: 200 }, ampIn: { a0: -60, a1: 120, steps: 7, sens: 200 }, ampVol: { a0: -150, a1: 150, steps: 0, sens: 260 }, ampSpk: { a0: -40, a1: 80, steps: 4, sens: 160 },
  ampBass: { a0: -135, a1: 135, steps: 0, sens: 180 }, ampTreble: { a0: -135, a1: 135, steps: 0, sens: 180 }, ampBal: { a0: -135, a1: 135, steps: 0, sens: 180 }, ampPhono: { a0: -40, a1: 65, steps: 4, sens: 160 },
};
const NAMES: Record<string, Word> = { ampPower: 'power', ampVol: 'volume', ampIn: 'input', ampSpk: 'speakers' };
const INPUTS = ['DAT/TAPE 1', 'CD', 'PHONO', 'SPOTIFY', 'PRACTICE', 'TUNER', 'AUX'];

const make = (kind: string, of: Record<string, string | number>, ...inside: Element[]): SVGElement => {
  const e = document.createElementNS(NS, kind);
  for (const [k, v] of Object.entries(of)) e.setAttribute(k, String(v));
  e.append(...inside);
  return e;
};

export class Amp {
  readonly root: SVGElement;
  private readonly at: Record<string, number> = { ampRec: 0.4, ampIn: 2 / 6, ampVol: 0, ampSpk: 1 / 3, ampBass: 0.5, ampTreble: 0.5, ampBal: 0.5, ampPhono: 2 / 3 };
  private readonly pointers = new Map<string, SVGElement>();
  private readonly leds = new Map<string, SVGElement>();
  private readonly hits = new Map<string, SVGElement>();
  private limit = 1;
  private busy = '';
  private till = 0;
  private sent = 0;
  private later = 0;
  private blink = 0;

  constructor(picture: string, private readonly name: (w: Word) => string, private readonly act: (what: string, value: unknown) => void, private readonly say: (w: Word) => void) {
    this.root = make('svg', { viewBox: `0 0 1140 ${HIGH}`, class: 'amp', role: 'group', 'aria-label': 'KAYATO A-676' });
    this.root.append(make('image', { href: picture, width: 1140, height: HIGH }));
    const defs = make('defs', {}, make('radialGradient', { id: 'halo' }, make('stop', { offset: 0, 'stop-color': '#ff1e28', 'stop-opacity': 0.5 }), make('stop', { offset: 1, 'stop-color': '#ff1e28', 'stop-opacity': 0 })));
    this.root.append(defs);
    for (const q of front.parts) {
      const x = q.x + q.w / 2, y = q.y + q.h / 2, r = q.w / 2;
      if (q.kind === 'Led') {
        const halo = make('circle', { cx: x, cy: y, r: 9, fill: 'url(#halo)' }), lamp = make('circle', { cx: x, cy: y, r, fill: '#3a0d10' }), g = make('g', {}, halo, lamp);
        this.leds.set(q.id, g);
        this.root.append(g);
      }
      if (q.kind === 'Knob') {
        const dot = q.id === 'ampVol' || q.id === 'ampRec' || q.id === 'ampIn', cap = r * (q.id === 'ampVol' ? 0.91 : 0.82), g = make('g', { 'pointer-events': 'none' });
        if (dot) {
          // the light comes from above, so the dot itself does not turn
          for (const [dx, dy, s, c] of [[0, 1, 4.9, 'rgba(0,0,0,.8)'], [0, 0, 4.5, '#967436'], [-0.3, -0.4, 3.8, '#d0ac62'], [-0.6, -0.9, 2.6, '#ecd294'], [-0.8, -1.2, 1.4, '#fff4cf']] as const) g.append(make('circle', { cx: dx, cy: dy, r: s, fill: c }));
        } else g.append(make('line', { x1: 0, y1: -cap * 0.58 - 1.4, x2: 0, y2: -cap * 0.86 + 1.4, stroke: '#e8e8e6', 'stroke-width': 3, 'stroke-linecap': 'round' }));
        g.dataset.far = String(dot ? cap * 0.84 - 4.5 : 0);
        this.pointers.set(q.id, g);
        this.root.append(g);
        const hit = make('circle', { cx: x, cy: y, r, class: 'hit', tabindex: 0, role: 'slider', 'aria-label': NAMES[q.id] ? this.name(NAMES[q.id]) : q.id.slice(3), 'aria-valuemin': 0, 'aria-valuemax': DIALS[q.id].steps ? DIALS[q.id].steps - 1 : 100 });
        this.hits.set(q.id, hit);
        this.knob(q.id, hit, x);
        this.root.append(hit);
      }
      if (q.kind === 'Key') {
        const hit = make('rect', { x: q.x, y: q.y, width: q.w, height: q.h, rx: 3, class: 'hit key', tabindex: 0, role: 'button', 'aria-label': NAMES[q.id] ? this.name(NAMES[q.id]) : q.id.slice(3) });
        const press = (): void => { if (q.id === 'ampPower') this.act('power', !this.on); else this.say('later'); };
        hit.addEventListener('click', press);
        hit.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } });
        this.hits.set(q.id, hit);
        this.root.append(hit);
      }
    }
    for (const id of this.pointers.keys()) this.turn(id);
  }
  private on = false;

  private turn(id: string): void {
    const d = DIALS[id], q = front.parts.find((p) => p.id === id)!, a = d.a0 + (d.a1 - d.a0) * this.at[id], g = this.pointers.get(id)!, x = q.x + q.w / 2, y = q.y + q.h / 2, far = Number(g.dataset.far);
    g.setAttribute('transform', far ? `translate(${x + Math.sin((a * Math.PI) / 180) * far} ${y - Math.cos((a * Math.PI) / 180) * far})` : `translate(${x} ${y}) rotate(${a})`);
    const h = this.hits.get(id), step = d.steps ? Math.round(this.at[id] * (d.steps - 1)) : Math.round(this.at[id] * 100);
    h?.setAttribute('aria-valuenow', String(step));
    if (id === 'ampIn') h?.setAttribute('aria-valuetext', INPUTS[step]);
  }
  private set(id: string, to: number, last: boolean): void {
    const d = DIALS[id], x = Math.min(1, Math.max(0, to));
    if (id === 'ampVol') {
      this.at[id] = Math.min(this.limit, x);
      this.till = Date.now() + 1200;
      // the player gets at most ten values a second, and the last one for certain
      clearTimeout(this.later);
      const send = (): void => { this.sent = Date.now(); this.act('volume', this.at[id]); };
      if (last || Date.now() - this.sent > 100) send(); else this.later = window.setTimeout(send, 100);
    } else if (id === 'ampIn' || id === 'ampSpk') {
      const step = Math.round(x * (d.steps - 1)), was = Math.round(this.at[id] * (d.steps - 1));
      if (id === 'ampSpk' && step > 1) { if (was !== 1) { this.at[id] = 1 / 3; this.act('speakers', true); } else if (last) this.say('one_pair'); } else if (step !== was) {
        this.at[id] = step / (d.steps - 1);
        this.till = Date.now() + 600;
        this.act(...((id === 'ampIn' ? ['input', step] : ['speakers', step === 1]) as [string, unknown]));
      }
    } else if (last) this.say('later');
    this.turn(id);
  }
  private knob(id: string, hit: SVGElement, middle: number): void {
    let from = { x: 0, y: 0, at: 0, far: 0 };
    const d = DIALS[id], one = d.steps ? 1 / (d.steps - 1) : 0.02;
    hit.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      hit.setPointerCapture(e.pointerId);
      this.busy = id;
      from = { x: e.clientX, y: e.clientY, at: this.at[id], far: 0 };
    });
    hit.addEventListener('pointermove', (e) => {
      if (this.busy !== id) return;
      const k = 1140 / this.root.getBoundingClientRect().width, far = (e.clientX - from.x - (e.clientY - from.y)) * Math.min(k, 2.2);
      from.far = Math.max(from.far, Math.abs(far));
      if (from.far > 3) this.set(id, from.at + far / d.sens, false);
    });
    const end = (e: PointerEvent): void => {
      if (this.busy !== id) return;
      this.busy = '';
      if (e.type === 'pointercancel') return;
      if (from.far > 3) this.set(id, this.at[id], true);
      else if (d.steps) { // a click beside the middle turns a selector by one step
        const r = this.root.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 1140;
        this.set(id, this.at[id] + (x < middle ? -one : one), true);
      } else if (id !== 'ampVol') this.say('later');
    };
    hit.addEventListener('pointerup', end);
    hit.addEventListener('pointercancel', end);
    hit.addEventListener('keydown', (e) => {
      const by = { ArrowUp: one, ArrowRight: one, ArrowDown: -one, ArrowLeft: -one }[e.key];
      if (by) { e.preventDefault(); this.set(id, this.at[id] + by, true); }
    });
  }
  private lamp(id: string, on: boolean): void {
    const g = this.leds.get(id)!;
    (g.firstChild as SVGElement).style.display = on ? '' : 'none';
    (g.lastChild as SVGElement).setAttribute('fill', on ? '#ff2a35' : '#3a0d10');
  }
  /// Shows the state; until the relay is closed the lamp blinks.
  show(s: State, now: number): void {
    this.on = s.power;
    this.limit = s.limit;
    clearTimeout(this.blink);
    const wait = s.power && now < s.ready_at;
    this.lamp('ampPowerLed', s.power && (!wait || (now * 2.5) % 1 < 0.5));
    for (const id of ['ampLoudLed', 'ampAdptLed', 'ampDirectLed']) this.lamp(id, false);
    if (wait) this.blink = window.setTimeout(() => this.show(s, now + 0.1), 100);
    this.hits.get('ampPower')!.setAttribute('aria-pressed', String(s.power));
    if (this.busy || Date.now() < this.till) return;
    this.at.ampVol = s.volume;
    this.at.ampIn = s.input / 6;
    this.at.ampSpk = s.speakers ? 1 / 3 : 0;
    for (const id of ['ampVol', 'ampIn', 'ampSpk']) this.turn(id);
  }
  close(): void { clearTimeout(this.blink); clearTimeout(this.later); }
}
