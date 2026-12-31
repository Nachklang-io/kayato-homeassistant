/// <kayato-covers-card>: the sleeves in a record stand, to be flipped through; a double click makes a carousel of them.
import { Card, FILES } from './base';
import { click, el, heart, icon } from './dom';
import { kind_of, type Link, type Sleeve, type State } from './link';
import type { Windows } from './windows';

interface Config { type: string; view?: 'stand' | 'carousel'; library?: boolean; favorites?: boolean }
type Look = 'stand' | 'carousel';
/// How many sleeves can be seen: those already flipped towards the eye, and those behind the front one.
const SEEN: Record<Look, [number, number]> = { stand: [1, 13], carousel: [4, 4] };
const KEY = 'kayato-covers-view', DOUBLE = 300;
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/// Where a sleeve stands that is `d` places behind the front one, in sizes of a sleeve.
export function place(view: Look, d: number): { x: number; z: number; tilt: number; turn: number; light: number; there: number } {
  if (view === 'carousel') { const a = (d * Math.PI) / 6; return { x: 1.95 * Math.sin(a), z: 1.95 * (Math.cos(a) - 1), tilt: 0, turn: (a * 180) / Math.PI, light: clamp(1.1 - Math.abs(d) * 0.25, 0.25, 1), there: 1 }; }
  // the front one leans back a little; pulled forward it falls and is out of the way
  const over = clamp(-d, 0, 1), fall = over * over * (3 - 2 * over);
  return { x: 0, z: d >= 0 ? -d * 0.085 : -d * 0.05, tilt: 9 - fall * 74, turn: 0, light: d > 0 ? clamp(1 - d * 0.045, 0.3, 1) : 1 - fall * 0.35, there: clamp((1 - over) * 4, 0, 1) };
}

export class Stand extends Card<Config> {
  private all: Sleeve[] = [];
  private view: Look = 'stand';
  private at = 0;
  private to = 0;
  private there = new Map<number, HTMLElement>();
  private scene = el('div', { class: 'scene' });
  private words = el('div');
  private root = el('div');
  /// How it fills the screen: by the browser, or, where that is not allowed (iPhone, the app), laid over the page.
  private full: '' | 'screen' | 'page' = '';
  private switches = el('button');
  private readonly left = (): void => { if (this.full === 'screen' && this.shadowRoot!.fullscreenElement !== this.root) this.filled(''); };
  private readonly key = (e: KeyboardEvent): void => { if (e.key === 'Escape' && this.full === 'page' && !this.windows?.dialog.open) this.filled(''); };
  private sizer: ResizeObserver | null = null;
  private frame = 0;
  private last = 0;
  private size = 300;
  private count = '';
  /// Only the favorites stand in it.
  private only = false;
  private mark!: ReturnType<typeof heart>;
  private wait = 0;
  private tap = 0;
  private tapped = 0;
  private grip: { x: number; y: number; at: number; far: boolean; t: number; v: number; on: number } | null = null;
  /// The picture of the front sleeve that is looked at.
  private page = 0;

  static getStubConfig(): object { return {}; }
  static getConfigForm(): object { return { schema: [{ name: 'view', selector: { select: { mode: 'dropdown', options: ['stand', 'carousel'] } } }, { name: 'library', default: true, selector: { boolean: {} } }, { name: 'favorites', selector: { boolean: {} } }] }; }
  override setConfig(c: Config): void {
    if (c.view && !['stand', 'carousel'].includes(c.view)) throw new Error('view: stand, carousel');
    super.setConfig(c);
  }
  getCardSize(): number { return 8; }
  override getGridOptions(): object { return { columns: 12, min_columns: 6 }; }

  protected open(_: Link, windows: Windows): HTMLElement {
    let kept: string | null = null;
    try { kept = localStorage.getItem(KEY); } catch { /* it is not remembered */ }
    this.view = this.config.view ?? (kept === 'carousel' ? 'carousel' : 'stand');
    this.count = '';
    this.only = this.config.favorites ?? false;
    this.mark = windows.heart((on) => { const s = this.all[Math.round(this.to)]; if (s) { s.favorite = on; this.link?.favor(s.uri, on); } });
    const only = click(el('button', { class: 'gear only-hearts', title: this.t('only_favorites'), 'aria-label': this.t('only_favorites'), 'aria-pressed': String(this.only) }, icon('heart')), () => { this.only = !this.only; only.setAttribute('aria-pressed', String(this.only)); void this.fetch(true); });
    this.there.clear();
    const scene = this.scene = el('div', { class: 'scene', tabindex: '0', role: 'listbox', 'aria-label': this.t('stand') });
    scene.append(el('div', { class: 'wall' }, el('img', { class: 'logo', alt: '' })));
    scene.addEventListener('pointerdown', (e) => this.down(e));
    scene.addEventListener('pointermove', (e) => this.move(e));
    scene.addEventListener('pointerup', (e) => this.up(e));
    scene.addEventListener('pointercancel', () => { this.grip = null; this.go(Math.round(this.at)); });
    scene.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    scene.addEventListener('keydown', (e) => {
      const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (by) this.go(Math.round(this.to) + by); else if (e.key === 'Enter') this.put(); else if (e.key === ' ') this.leaf(); else return;
      e.preventDefault();
    });
    this.sizer = new ResizeObserver(() => this.fit());
    this.sizer.observe(scene);
    this.words = el('div', { class: 'caption' });
    this.full = '';
    this.switches = click(el('button', { class: 'gear fill' }), () => void this.fill());
    this.name_switch();
    document.addEventListener('fullscreenchange', this.left);
    document.addEventListener('keydown', this.key);
    this.root = el('div', { class: 'stand' }, scene, this.switches, this.words, el('div', { class: 'tools' },
      click(el('button', { class: 'gear flip', title: this.t('view'), 'aria-label': this.t('view') }), () => this.other()), el('input', { type: 'range', min: '0', max: '0', step: '1', 'aria-label': this.t('leaf_through') }), only, click(el('button', { class: 'gear', title: this.t('choose'), 'aria-label': this.t('choose') }, icon('search')), () => windows.choose(false))));
    return this.root;
  }
  // -- the whole screen ---------------------------------------------------------------------------------------------

  private async fill(): Promise<void> {
    if (this.full === 'screen') { await document.exitFullscreen().catch(() => undefined); this.filled(''); return; }
    if (this.full) { this.filled(''); return; }
    // the page behind must not jump while the stand is away
    const card = this.root.parentElement!;
    card.style.minHeight = `${card.offsetHeight}px`;
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      try { await this.root.requestFullscreen({ navigationUI: 'hide' }); this.filled('screen'); return; } catch { /* then over the page */ }
    }
    this.filled('page');
  }
  private filled(how: '' | 'screen' | 'page'): void {
    if (how === this.full) return;
    const card = this.root.parentElement!, was = this.full;
    this.full = how;
    if (how === 'page') { this.root.setAttribute('popover', 'manual'); this.root.showPopover(); } else if (was === 'page') { this.root.hidePopover(); this.root.removeAttribute('popover'); }
    this.root.classList.toggle('full', !!how);
    // what it says must be seen above it
    (how ? this.root : card).append(this.note);
    this.name_switch();
    this.fit();
    if (!how) card.style.minHeight = '';
    this.scene.focus({ preventScroll: true });
  }
  private name_switch(): void {
    const name = this.t(this.full ? 'small' : 'full');
    this.switches.replaceChildren(icon(this.full ? 'close' : 'wide'));
    this.switches.title = name;
    this.switches.setAttribute('aria-label', name);
  }
  protected override shut(): void {
    document.removeEventListener('fullscreenchange', this.left);
    document.removeEventListener('keydown', this.key);
    if (this.full === 'screen') void document.exitFullscreen().catch(() => undefined);
    this.full = '';
    this.sizer?.disconnect();
    cancelAnimationFrame(this.frame);
    clearTimeout(this.wait);
    clearTimeout(this.tap);
    this.frame = 0;
  }
  protected show(s: State): void {
    const logo = this.scene.querySelector('.logo')!, src = s.logo ?? `${FILES}/badge.png`;
    if (logo.getAttribute('src') !== src) logo.setAttribute('src', src);
    const count = `${s.shelf} ${s.favorites}`, first = !this.count;
    if (count === this.count) return;
    this.count = count;
    clearTimeout(this.wait);
    this.wait = window.setTimeout(() => void this.fetch(), first ? 0 : 250);
  }
  private async fetch(anew = false): Promise<void> {
    const only = this.only, got = await this.link?.stand(this.config.library !== false, only).catch(() => null);
    if (only !== this.only) return;
    if (!got || !this.link) { clearTimeout(this.wait); this.wait = window.setTimeout(() => void this.fetch(), 5000); return; }
    const front = this.all[Math.round(this.to)], newest = this.all[0]?.uri, was = JSON.stringify(front);
    this.all = got;
    // a record that was just put on stands in front; otherwise the same sleeve stays in sight
    let i = !anew && !only && got[0]?.uri !== newest && newest ? 0 : got.findIndex((x) => x.uri === front?.uri);
    i = Math.max(0, i);
    if (JSON.stringify(got[i]) !== was) this.page = 0;
    for (const e of this.there.values()) e.remove();
    this.there.clear();
    if (got[i]?.uri === front?.uri) this.at = this.to = i;
    this.scene.classList.toggle('empty', !got.length);
    const range = this.range();
    range.max = String(Math.max(0, got.length - 1));
    range.oninput = () => this.go(Number(range.value));
    this.go(i);
    this.tell();
  }
  private range(): HTMLInputElement { return this.words.parentElement!.querySelector('input[type=range]')!; }
  private fit(): void {
    const w = this.scene.clientWidth;
    if (!w) return;
    // on the whole screen the height counts as well, and there is room for larger ones
    this.scene.style.height = this.full ? '' : `${Math.min(w * 0.66, 420) * 1.5}px`;
    this.size = (this.full ? Math.min(w * 0.66, this.scene.clientHeight / 1.5) : Math.min(w * 0.66, 420)) * (this.view === 'stand' ? 1 : 0.86);
    this.scene.style.setProperty('--s', `${this.size}px`);
    this.scene.classList.toggle('carousel', this.view === 'carousel');
    this.wake();
  }
  private other(): void {
    this.view = this.view === 'stand' ? 'carousel' : 'stand';
    try { localStorage.setItem(KEY, this.view); } catch { /* it is not remembered */ }
    this.scene.classList.add('changes');
    window.setTimeout(() => this.scene.classList.remove('changes'), 500);
    this.fit();
  }

  // -- moving -------------------------------------------------------------------------------------------------------

  private go(i: number): void {
    const to = clamp(i, 0, Math.max(0, this.all.length - 1));
    if (Math.round(to) !== Math.round(this.to)) { if (this.page) this.dress(Math.round(this.to), 0); this.page = 0; }
    // a long way is not run past every sleeve
    if (Math.abs(to - this.at) > 14) this.at = to - Math.sign(to - this.at) * 14;
    this.to = to;
    this.tell();
    this.wake();
  }
  private wake(): void { if (!this.frame) { this.last = 0; this.frame = requestAnimationFrame((t) => this.draw(t)); } }
  private draw(t: number): void {
    this.frame = 0;
    const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 0.016;
    this.last = t;
    if (!this.grip?.far) this.at += (this.to - this.at) * (1 - Math.exp(-dt * 11));
    if (Math.abs(this.to - this.at) < 0.002) this.at = this.to;
    const [before, behind] = SEEN[this.view], n = this.all.length, from = Math.max(0, Math.floor(this.at) - before), until = Math.min(n - 1, Math.ceil(this.at) + behind);
    for (const [i, e] of this.there) if (i < from || i > until) { e.remove(); this.there.delete(i); }
    for (let i = from; i <= until; i++) {
      const e = this.there.get(i) ?? this.make(i), p = place(this.view, i - this.at), k = this.all[i].size === 17 && this.view === 'stand' ? 0.571 : 1;
      e.style.transform = `translate3d(${p.x * this.size}px, 0, ${p.z * this.size}px) rotateY(${p.turn}deg) rotateX(${p.tilt}deg) scale(${k})`;
      e.style.opacity = String(p.there);
      e.style.setProperty('--dark', String(1 - p.light));
      e.style.zIndex = String(this.view === 'stand' ? 500 - i : 500 - Math.round(Math.abs(i - this.at) * 10));
      e.setAttribute('aria-selected', String(i === Math.round(this.to)));
    }
    if (this.at !== this.to || this.grip?.far) this.frame = requestAnimationFrame((x) => this.draw(x));
  }
  private make(i: number): HTMLElement {
    const s = this.all[i], e = el('div', { class: 'sleeve', role: 'option', 'aria-label': `${s.name}, ${s.artist}` }, el('div', { class: 'card' }, el('div', { class: 'face' }), el('div', { class: 'rear' })));
    e.dataset.i = String(i);
    this.there.set(i, e);
    this.dress(i, i === Math.round(this.to) ? this.page : 0);
    this.scene.append(e);
    return e;
  }
  /// Shows a picture of a sleeve; without one its name stands on it.
  private dress(i: number, page: number): void {
    const s = this.all[i], face = this.there.get(i)?.querySelector('.face');
    if (!s || !face) return;
    const name = el('div', { class: 'named' }, el('b', {}, s.name), el('span', {}, s.artist)), src = s.pages[page];
    if (!src) { face.replaceChildren(name); return; }
    const img = el('img', { src, alt: '', draggable: 'false', class: page ? 'whole' : '' });
    img.addEventListener('error', () => img.replaceWith(name), { once: true });
    face.replaceChildren(img);
  }
  /// Turns the front sleeve over to its next picture.
  private leaf(): void {
    const i = Math.round(this.to), s = this.all[i], card = this.there.get(i)?.querySelector('.card');
    if (!s || !card || s.pages.length < 2) return;
    this.page = (this.page + 1) % s.pages.length;
    const page = this.page, calmly = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calmly) { this.dress(i, page); this.tell(); return; }
    card.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(90deg)' }], { duration: 170, easing: 'ease-in' }).finished.then(() => {
      this.dress(i, page);
      card.animate([{ transform: 'rotateY(-90deg)' }, { transform: 'rotateY(0deg)' }], { duration: 190, easing: 'ease-out' });
    }, () => undefined);
    this.tell();
  }
  private put(): void { const s = this.all[Math.round(this.to)]; if (s) { this.link?.do('put', s.uri); this.say(`${this.t('put_on')}: ${s.name}`); } }
  private tell(): void {
    const s = this.all[Math.round(this.to)], range = this.range();
    range.value = String(Math.round(this.to));
    range.style.setProperty('--at', `${(100 * Math.round(this.to)) / Math.max(1, this.all.length - 1)}%`);
    if (!s) { this.words.replaceChildren(el('div', {}, el('b', {}, this.t(!this.count ? 'loading' : this.only ? 'no_favorites' : 'stand_empty')))); return; }
    this.mark.set(s.favorite);
    this.words.replaceChildren(
      el('div', {}, el('b', {}, s.name), el('span', { class: 'dim' }, [s.artist, s.year, s.pages.length > 1 && `${this.t('picture')} ${this.page + 1}/${s.pages.length}`, s.busy && this.t('versions_busy')].filter(Boolean).join(' · '))),
      this.mark.root, ...(kind_of(s.uri) === 'album' ? [click(el('button', {}, this.t('pressing')), () => this.windows?.versions(s.uri, s.name))] : []), click(el('button', { class: 'main' }, this.t('put_on')), () => this.put()));
  }

  // -- hands --------------------------------------------------------------------------------------------------------

  private under(e: PointerEvent): number {
    const hit = this.shadowRoot!.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest<HTMLElement>('.sleeve')).find(Boolean);
    return hit ? Number(hit.dataset.i) : -1;
  }
  private down(e: PointerEvent): void {
    if (e.button || !this.all.length) return;
    this.grip = { x: e.clientX, y: e.clientY, at: this.at, far: false, t: e.timeStamp, v: 0, on: this.under(e) };
  }
  private move(e: PointerEvent): void {
    const g = this.grip;
    if (!g) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.far) {
      if (Math.hypot(dx, dy) < 8) return;
      g.far = true;
      this.scene.setPointerCapture(e.pointerId);
      this.wake();
    }
    // pulling a sleeve towards oneself brings the next one, and so does a stroke to the left
    const way = (e.pointerType === 'mouse' && this.view === 'stand' && Math.abs(dy) > Math.abs(dx) ? dy : -dx) / (this.size * (this.view === 'stand' ? 0.28 : 0.55)), was = this.at;
    this.at = clamp(g.at + way, -0.3, this.all.length - 0.7);
    const dt = Math.max(1, e.timeStamp - g.t);
    g.v = g.v * 0.6 + ((this.at - was) / dt) * 400;
    g.t = e.timeStamp;
    if (Math.round(this.at) !== Math.round(this.to)) { const to = clamp(Math.round(this.at), 0, this.all.length - 1); if (this.page) { this.dress(Math.round(this.to), 0); this.page = 0; } this.to = to; this.tell(); }
  }
  private up(e: PointerEvent): void {
    const g = this.grip;
    this.grip = null;
    if (!g) return;
    if (g.far) { const flick = e.timeStamp - g.t < 80 ? g.v * 0.5 : 0; this.go(Math.round(this.at + clamp(flick, -8, 8))); return; }
    // the first click waits whether a second one comes
    if (e.timeStamp - this.tapped < DOUBLE) { clearTimeout(this.tap); this.tapped = 0; this.other(); return; }
    this.tapped = e.timeStamp;
    this.tap = window.setTimeout(() => { if (g.on === Math.round(this.to)) this.leaf(); else if (g.on >= 0) this.go(g.on); }, DOUBLE);
  }
  private wheel(e: WheelEvent): void {
    const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, next = this.to + clamp(by / 100, -1, 1), n = this.all.length - 1;
    // at the ends the page scrolls on
    if (!by || (next < 0 && this.to <= 0) || (next > n && this.to >= n)) return;
    e.preventDefault();
    if (e.timeStamp - this.rolled < 70) return;
    this.rolled = e.timeStamp;
    this.go(Math.round(this.to) + Math.sign(by));
  }
  private rolled = 0;
}
