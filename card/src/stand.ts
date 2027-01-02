/// <kayato-covers-card>: the sleeves of a list, in a crate to be flipped through, on a ring, or as a flow. A double tap goes on to
/// the next view, a key to the next design. Where everything stands and what it is made of says scene.ts.
import { Card, file } from './base';
import { click, el, heart, icon } from './dom';
import { kind_of, type Link, type List, type Sleeve, type State } from './link';
import { CARD, CRATE, DESIGNS, EYES, LOOKS, THICK, VIEWS, WALL, clamp, divider, follow, luck, place, setting, type Design, type Eye, type Setting, type Spot, type View, ROOMS, room } from './scene';
import { paper, spine } from './stuff';
import type { Windows } from './windows';
import type { Word } from './words';

interface Config { type: string; view?: View; design?: Design; list?: List; library?: boolean; favorites?: boolean }
type Order = 'given' | 'artist' | 'name' | 'year';
interface Body { e: HTMLElement; card: HTMLElement; json: string; luck: number; fine: boolean }
const LISTS: readonly List[] = ['played', 'favorites', 'collection', 'library', 'files'], ORDERS: readonly Order[] = ['given', 'artist', 'name', 'year'];
const DOUBLE = 300, KEPT = 'kayato-covers', ABC = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/// From so many sleeves on it is worth while to search and to sort.
const MANY = 8;
const calmly = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
const plain = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/// As a record shop files it: without the article.
const filed = (s: string): string => plain(s).replace(/^the\s+/, '');
const letter = (s: string): string => { const c = filed(s).charAt(0).toUpperCase(); return c >= 'A' && c <= 'Z' ? c : '#'; };

/// What the browser remembers of the choices made here.
function kept(): { view?: View; design?: Design; list?: List; order?: Order } {
  try { return JSON.parse(localStorage.getItem(KEPT) ?? '{}') ?? {}; } catch { return {}; }
}
function keep(more: object): void { try { localStorage.setItem(KEPT, JSON.stringify({ ...kept(), ...more })); } catch { /* it is not remembered */ } }
const one = <T extends string>(all: readonly T[], ...from: (T | undefined)[]): T => from.find((x) => x && all.includes(x)) ?? all[0];

export class Stand extends Card<Config> {
  /// Everything in the list, and what of it is shown in which order.
  private all: Sleeve[] = [];
  private row: Sleeve[] = [];
  private view: View = 'stand';
  private design: Design = 'gold';
  private list: List = 'played';
  private order: Order = 'given';
  private at = 0;
  private to = 0;
  private speed = 0;
  /// The front sleeve is drawn out when its record is put on.
  /// The records whose pictures were asked for, by their number at Discogs.
  private known = new Map<string, Promise<void>>();
  private lift = 0;
  private lift_to = 0;
  private there = new Map<string, Body>();
  private cards = new Map<number, HTMLElement>();
  private scene = el('div');
  private plates: HTMLElement[] = [];
  /// Pictures of rooms that are there: they need not fade in again.
  private readonly loaded = new Set<string>();
  private words = el('div');
  private root = el('div');
  private wide = el('button');
  private tabs = el('div');
  private finder = el('div');
  private field = el('input');
  private sorter = el('select');
  private abc: HTMLElement = el('div');
  private source = el('div');
  private look_key = el('button');
  private sizer: ResizeObserver | null = null;
  private frame = 0;
  private last = 0;
  private size = 300;
  private eye = '';
  private count = '';
  private asked = 0;
  private ready = false;
  private mark!: ReturnType<typeof heart>;
  private wait = 0;
  private tap = 0;
  private tapped = 0;
  /// The sleeve under the last tap, -1 beside them.
  private tapped_on = -1;
  private rest = 0;
  private grip: { x: number; y: number; at: number; far: boolean; t: number; v: number; on: number } | null = null;
  /// The picture of the front sleeve that is looked at; -1 is the list of titles on its back.
  private page = 0;

  static getStubConfig(): object { return {}; }
  static getConfigForm(): object {
    const of = (name: string, options: readonly string[]): object => ({ name, selector: { select: { mode: 'dropdown', options } } });
    return { schema: [of('view', VIEWS), of('design', DESIGNS), of('list', LISTS), { name: 'library', default: true, selector: { boolean: {} } }] };
  }
  override setConfig(c: Config): void {
    for (const [name, all] of [['view', VIEWS], ['design', DESIGNS], ['list', LISTS]] as const) if (c[name] && !(all as readonly string[]).includes(c[name]!)) throw new Error(`${name}: ${all.join(', ')}`);
    super.setConfig(c);
  }
  getCardSize(): number { return 9; }
  override getGridOptions(): object { return { columns: 12, min_columns: 6 }; }

  protected open(_: Link, windows: Windows): HTMLElement {
    const was = kept(), c = this.config, front = (): Sleeve | undefined => this.row[Math.round(this.to)];
    this.view = one(VIEWS, c.view, was.view);
    this.design = one(DESIGNS, c.design, was.design);
    this.list = one(LISTS, c.list, c.favorites ? 'favorites' : undefined, was.list);
    this.order = one(ORDERS, was.order);
    this.count = '';
    this.ready = false;
    this.all = this.row = [];
    this.at = this.to = this.speed = this.lift = this.lift_to = this.page = 0;
    this.there.clear();
    this.cards.clear();
    this.mark = windows.heart((on) => { const s = front(), uri = s && (s.match || s.uri); if (s && uri) { s.favorite = on; this.link?.favor(uri, on); } });
    const scene = this.scene = el('div', { class: 'scene', tabindex: '0', role: 'listbox', 'aria-label': this.t('stand') });
    this.plates = [];
    scene.addEventListener('pointerdown', (e) => this.down(e));
    scene.addEventListener('pointermove', (e) => this.move(e));
    scene.addEventListener('pointerup', (e) => this.up(e));
    scene.addEventListener('pointercancel', () => { this.grip = null; this.go(Math.round(this.at)); });
    scene.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    scene.addEventListener('keydown', (e) => {
      const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -1e6, End: 1e6 }[e.key];
      if (by) this.go(Math.round(this.to) + by); else if (e.key === 'Enter') this.put(); else if (e.key === ' ') this.leaf(); else return;
      e.preventDefault();
    });
    this.sizer = new ResizeObserver(() => this.fit());
    this.sizer.observe(scene);
    this.words = el('div', { class: 'caption' });
    this.wide = click(el('button', { class: 'gear fill', title: this.t('look'), 'aria-label': this.t('look') }, icon('wide')), () => { const s = front(); if (s) { windows.sleeve(s, Math.max(0, this.page)); void this.whole(s).then(() => this.whole(s, true)); } });
    this.wide.hidden = true;
    this.tabs = el('div', { class: 'tabs', role: 'tablist' });
    this.field = el('input', { type: 'search', autocomplete: 'off', placeholder: this.t('find_here'), 'aria-label': this.t('find_here') });
    this.field.addEventListener('input', () => this.arrange());
    this.field.addEventListener('keydown', (e) => e.stopPropagation());
    this.sorter = el('select', { 'aria-label': this.t('sort') });
    this.sorter.addEventListener('change', () => { this.order = one(ORDERS, this.sorter.value as Order); keep({ order: this.order }); this.arrange(); });
    this.finder = el('div', { class: 'finder' }, this.field, this.sorter);
    this.finder.hidden = true;
    this.abc = this.letters();
    this.source = el('div', { class: 'source' });
    this.look_key = click(el('button', { class: 'gear' }, icon('design')), () => this.redesign());
    this.root = el('div', { class: 'stand' }, this.tabs, scene, this.wide, this.words, this.finder, this.abc, el('div', { class: 'tools' },
      click(el('button', { class: 'gear flip' }), () => this.other()), this.look_key, el('input', { type: 'range', min: '0', max: '0', step: '1', 'aria-label': this.t('leaf_through') }), click(el('button', { class: 'gear', title: this.t('choose'), 'aria-label': this.t('choose') }, icon('search')), () => windows.choose(false))), this.source);
    this.paint();
    return this.root;
  }
  protected override shut(): void {
    this.sizer?.disconnect();
    cancelAnimationFrame(this.frame);
    for (const t of [this.wait, this.tap, this.rest]) clearTimeout(t);
    this.asked++;
    this.frame = 0;
  }

  // -- the list -----------------------------------------------------------------------------------------------------

  protected show(s: State): void {
    const logo = this.scene.querySelector('.plate .logo'), src = s.logo ?? file('badge.png');
    if (logo && logo.getAttribute('src') !== src) logo.setAttribute('src', src);
    if ((this.list === 'collection' && !s.collection.on) || (this.list === 'files' && !this.filed_here(s))) this.list = 'played';
    this.choices(s);
    this.credit(s);
    const count = this.list === 'collection' ? `c${s.collection.rev}` : `${this.list} ${s.shelf} ${s.favorites}${this.list === 'library' || this.list === 'files' ? ` ${s.albums} ${s.files}` : ''}`, first = !this.count;
    if (count === this.count) return;
    this.count = count;
    clearTimeout(this.wait);
    this.wait = window.setTimeout(() => void this.fetch(), first ? 0 : 250);
  }
  /// The list of one's own files is there with a source for them, and where the card's settings ask for it: then it says what is missing.
  private filed_here(s: State): boolean { return s.files || this.config.list === 'files'; }
  /// The keys for the lists.
  private choices(s: State): void {
    const lists = LISTS.filter((l) => (l !== 'collection' || s.collection.on) && (l !== 'files' || this.filed_here(s)) && (l !== 'library' || this.config.library !== false)), key = `${lists.join()} ${this.list}`;
    if (this.tabs.dataset.key === key) return;
    this.tabs.dataset.key = key;
    this.tabs.replaceChildren(...lists.map((l) => click(el('button', { role: 'tab', 'aria-selected': String(l === this.list) }, this.t(`list_${l}`)), () => this.pick(l))));
    // the chosen key can lie beyond the edge of a narrow card
    requestAnimationFrame(() => { const on = this.tabs.querySelector<HTMLElement>('[aria-selected=true]'); if (on) this.tabs.scrollLeft = on.offsetLeft - this.tabs.offsetLeft - (this.tabs.clientWidth - on.offsetWidth) / 2; });
  }
  private pick(l: List, by_hand = true): void {
    if (l === this.list && by_hand) return;
    this.list = l;
    if (by_hand) keep({ list: l });
    this.field.value = '';
    this.count = '';
    this.ready = false;
    this.all = this.row = [];
    this.clear();
    this.at = this.to = this.speed = this.page = 0;
    this.tell();
    if (this.link?.state) this.show(this.link.state);
  }
  /// Where the collection comes from: its terms ask for this line beside it.
  private credit(s: State): void {
    const c = s.collection, key = this.list === 'collection' ? JSON.stringify([c.at, c.busy, c.trouble]) : '';
    if (this.source.dataset.key === key) return;
    this.source.dataset.key = key;
    this.source.hidden = !key;
    if (!this.row.length) this.tell();
    if (!key) { this.source.replaceChildren(); return; }
    const when = c.at ? new Date(c.at * 1000).toLocaleTimeString(this.tongue, { hour: '2-digit', minute: '2-digit' }) : '';
    const again = click(el('button', { title: this.t('read_again'), 'aria-label': this.t('read_again') }, icon('again')), () => this.link?.do('collection'));
    again.disabled = c.busy;
    this.source.replaceChildren(el('a', { href: 'https://www.discogs.com', target: '_blank', rel: 'noopener' }, 'Data provided by Discogs'), el('span', {}, c.busy ? this.t('reading') : c.trouble ? this.t(c.trouble as Word) : when && `${this.t('as_of')} ${when}`), again);
  }
  private async fetch(): Promise<void> {
    const list = this.list, turn = ++this.asked, got = await this.link?.stand(list).catch(() => null);
    if (turn !== this.asked || !this.link) return;
    if (!got) { clearTimeout(this.wait); this.wait = window.setTimeout(() => void this.fetch(), 5000); return; }
    // who has never played anything yet sees the library
    if (!got.length && list === 'played' && !kept().list && !this.config.list && this.config.library !== false && !this.ready) { this.ready = true; this.pick('library', false); return; }
    const newest = this.all[0]?.uri, fresh = list === 'played' && this.ready && !!newest && got[0]?.uri !== newest;
    this.all = got;
    // a list that was read anew knows only the fronts again
    for (const s of got) if (s.id && s.pages.length < 2) { this.known.delete(s.id); this.known.delete(`${s.id} scans`); }
    this.ready = true;
    this.arrange(fresh ? got[0].uri : undefined);
  }
  /// Searches, sorts, and lays the row out anew. The same sleeve stays in sight, or the one that is named.
  private arrange(front = this.row[Math.round(this.to)]?.uri): void {
    const words = plain(this.field.value.trim()).split(/\s+/).filter(Boolean), by = this.order, was = this.row[Math.round(this.to)], json = JSON.stringify(was);
    let row = words.length ? this.all.filter((s) => { const x = plain(`${s.name} ${s.artist} ${s.year ?? ''}`); return words.every((w) => x.includes(w)); }) : [...this.all];
    if (by !== 'given') {
      const key = new Map(row.map((s) => [s, by === 'year' ? String(s.year ?? 9999) : `${letter(s[by]) === '#' ? ' ' : ''}${filed(s[by])}`]));
      row = row.sort((a, b) => key.get(a)!.localeCompare(key.get(b)!) || (a.year ?? 9999) - (b.year ?? 9999) || a.name.localeCompare(b.name));
    }
    this.row = row;
    const i = Math.max(0, row.findIndex((x) => x.uri === front)), same = row[i]?.uri === was?.uri;
    if (!same || JSON.stringify(row[i]) !== json) { if (this.page && was) this.dress(was, 0); this.page = 0; }
    // sleeves that are no longer what they were are made anew
    const now = new Map(row.map((s) => [s.uri, s]));
    for (const [uri, b] of this.there) if (JSON.stringify(now.get(uri)) !== b.json) { b.e.remove(); this.there.delete(uri); }
    for (const e of this.cards.values()) e.remove();
    this.cards.clear();
    if (same) { this.at = i + clamp(this.at - this.to, -1, 1); this.to = i; } else { this.at = this.to = i; this.speed = 0; }
    this.finder.hidden = this.all.length < MANY;
    const orders = ORDERS.map((o) => el('option', { value: o }, this.t(o === 'given' ? `given_${this.list}` : `by_${o}`)));
    this.sorter.replaceChildren(...orders);
    this.sorter.value = by;
    this.abc.hidden = this.all.length < MANY || by === 'given' || by === 'year';
    if (!this.abc.hidden) { const has = new Set(row.map((s) => letter(s[by as 'artist' | 'name']))); for (const b of this.abc.children) b.classList.toggle('none', !has.has(b.textContent!)); }
    this.range().max = String(Math.max(0, row.length - 1));
    this.range().oninput = () => this.go(Number(this.range().value));
    this.scene.classList.toggle('empty', !row.length);
    this.tell();
    this.wake();
    if (row[i] && same) this.windows?.look.renew(row[i]);
  }
  /// The letters as a strip on which a finger can run.
  private letters(): HTMLElement {
    const strip = el('div', { class: 'abc', role: 'group', 'aria-label': this.t('jump') }, ...[...ABC].map((c) => el('span', {}, c)));
    strip.hidden = true;
    const to = (e: PointerEvent): void => {
      const r = strip.getBoundingClientRect(), c = clamp(Math.floor(((e.clientX - r.left) / r.width) * ABC.length), 0, ABC.length - 1), by = this.order as 'artist' | 'name';
      // the letter itself, or the next one that there is
      const i = this.row.findIndex((s) => ABC.indexOf(letter(s[by])) >= c);
      for (const [k, b] of [...strip.children].entries()) b.classList.toggle('on', k === c);
      this.go(i < 0 ? this.row.length - 1 : i);
    };
    strip.addEventListener('pointerdown', (e) => { strip.setPointerCapture(e.pointerId); to(e); });
    strip.addEventListener('pointermove', (e) => { if (e.buttons) to(e); });
    return strip;
  }
  private range(): HTMLInputElement { return this.root.querySelector<HTMLInputElement>('.tools input')!; }
  private clear(): void { for (const b of this.there.values()) b.e.remove(); for (const e of this.cards.values()) e.remove(); this.there.clear(); this.cards.clear(); }

  // -- view and design ----------------------------------------------------------------------------------------------

  private get way(): Setting { return setting(this.view, this.design); }
  private other(): void {
    this.view = VIEWS[(VIEWS.indexOf(this.view) + 1) % VIEWS.length];
    keep({ view: this.view });
    if (this.page) { const s = this.row[Math.round(this.to)]; if (s) this.dress(s, 0); this.page = 0; this.tell(); }
    this.say(this.t(`v_${this.view}`));
    this.moved();
  }
  private redesign(): void {
    const was = this.way;
    this.design = DESIGNS[(DESIGNS.indexOf(this.design) + 1) % DESIGNS.length];
    keep({ design: this.design });
    this.say(this.t(`d_${this.design}`));
    this.paint();
    if (this.way !== was) this.moved(); else this.fit();
  }
  /// The sleeves glide to their new places.
  private moved(): void {
    this.scene.classList.add('changes');
    window.setTimeout(() => this.scene.classList.remove('changes'), 520);
    this.paint();
    this.fit();
  }
  /// Gives the card the colours of its design.
  private paint(): void {
    const l = LOOKS[this.design], css = this.root.style, set = (v: Record<string, string>): void => { for (const [k, x] of Object.entries(v)) css.setProperty(k, x); };
    set({
      '--wall-in': l.wall[0], '--wall-out': l.wall[1], '--lit': `${l.lit * 100}%`, '--floor-far': l.floor[0], '--floor-near': l.floor[1], '--mark': l.mark, '--tint': l.tint, '--paper': paper(), '--gold': l.gold, '--mirror': String(l.mirror), '--shade': String(l.shade),
      '--ink': l.ink, '--dim': l.dim, '--key': l.key, '--main-in': l.main[0], '--main-out': l.main[1], '--on-main': l.on_main, '--primary-text-color': l.ink, '--secondary-text-color': l.dim, '--divider-color': `color-mix(in srgb, ${l.dim} 45%, transparent)`, '--secondary-background-color': l.key,
    });
    this.root.dataset.design = this.design;
    const flip = this.root.querySelector('.flip')!, say = (e: Element, text: string): void => { e.setAttribute('title', text); e.setAttribute('aria-label', text); };
    say(flip, `${this.t('view')}: ${this.t(`v_${this.view}`)}`);
    say(this.look_key, `${this.t('design')}: ${this.t(`d_${this.design}`)}`);
    flip.replaceChildren(icon(`v_${this.view}`));
  }
  private fit(): void {
    const w = this.scene.clientWidth;
    if (!w) return;
    const at = this.way, eye: Eye = EYES[at], h = Math.min(w * 0.99, 630), s = this.size = Math.min(h * eye.size, w * eye.wide);
    this.scene.style.height = `${h}px`;
    this.scene.style.setProperty('--s', `${s}px`);
    this.scene.style.perspective = `${eye.far * s}px`;
    this.scene.dataset.at = at;
    this.eye = `rotateX(${-eye.down}deg) translate3d(${-eye.to[0] * s}px, ${eye.to[1] * s}px, ${-eye.to[2] * s}px)`;
    this.build(at);
    this.wake();
  }
  /// The room is a picture; before the sleeves stand the front board, which is a picture too, and what is written on it.
  private build(at: Setting): void {
    const l = LOOKS[this.design], plates: HTMLElement[] = [], s = this.size, kind = room(at), { tall, ratio } = ROOMS[kind], w = tall * ratio * s;
    const picture = (part: string, over: number): void => {
      const src = file(`${this.design}-${part}.webp`), e = el('img', { class: `room ${part}`, alt: '', draggable: 'false', src });
      e.style.cssText = `width:${w}px;height:${tall * s}px;margin:${(-tall * s) / 2}px 0 0 ${-w / 2}px;z-index:${over}`;
      if (!this.loaded.has(src)) { e.classList.add('late'); e.decode().then(() => { this.loaded.add(src); e.classList.remove('late'); }, () => undefined); }
      plates.push(e);
    };
    const plate = (name: string, wide: number, high: number, x: number, y: number, z: number, turn: string, over: number, ...kids: Node[]): void => {
      const e = el('div', { class: `plate ${name}` }, ...kids);
      e.style.cssText = `width:${wide * s}px;height:${high * s}px;margin:${-high * s}px 0 0 ${(-wide * s) / 2}px;z-index:${over};transform:${this.eye} translate3d(${x * s}px,${-y * s}px,${z * s}px) ${turn}`;
      plates.push(e);
    };
    picture(kind, 1);
    this.scene.classList.toggle('wider', this.scene.clientWidth > w);
    if (at === 'crate') {
      const { half: a, front: f, back: b, low, high } = CRATE, deep = f - b;
      // where sleeves stand no light comes in
      plate('dark deep', 2 * a, deep, 0, 0.012, f - WALL, 'rotateX(90deg)', 2);
      for (const side of [-1, 1]) plate('dark', deep, high, side * (a - 0.002), 0, (f + b) / 2 - WALL, `rotateY(${-side * 90}deg)`, 3);
      picture('front', 899);
      plate('sign', 2 * a, low, 0, 0, f + 0.003, '', 900, l.sign === 'name' ? el('span', { class: 'name' }, this.t(`list_${this.list}`)) : el('img', { class: 'logo', alt: '', src: this.link?.state?.logo ?? file('badge.png') }));
    }
    // each is a child of the scene itself: only there it has the same eye as the sleeves
    for (const e of this.plates) e.remove();
    this.plates = plates;
    this.scene.prepend(...plates);
  }

  // -- moving -------------------------------------------------------------------------------------------------------

  private go(i: number): void {
    const to = clamp(i, 0, Math.max(0, this.row.length - 1)), seen = EYES[this.way].seen[1];
    if (Math.round(to) !== Math.round(this.to)) this.turn_back();
    // a long way is not run past every sleeve
    if (Math.abs(to - this.at) > seen + 1) this.at = to - Math.sign(to - this.at) * (seen + 1);
    if (calmly()) { this.at = to; this.speed = 0; }
    this.to = to;
    this.tell();
    this.wake();
  }
  /// The front sleeve goes back into the row as it was.
  private turn_back(): void { const s = this.row[Math.round(this.to)]; if (this.page && s) this.dress(s, 0); this.page = 0; }
  private wake(): void { if (!this.frame) { this.last = 0; this.frame = requestAnimationFrame((t) => this.draw(t)); } }
  private draw(t: number): void {
    this.frame = 0;
    const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 0.016;
    this.last = t;
    if (!this.grip?.far) [this.at, this.speed] = follow(this.at, this.to, this.speed, dt);
    if (Math.abs(this.to - this.at) < 0.002 && Math.abs(this.speed) < 0.02 && !this.grip?.far) { this.at = this.to; this.speed = 0; }
    const way = this.lift_to - this.lift;
    this.lift = Math.abs(way) < 0.01 ? this.lift_to : this.lift + way * (1 - Math.exp(-dt * 9));
    const at = this.way, [before, behind] = EYES[at].seen, n = this.row.length, from = Math.max(0, Math.ceil(this.at) - before), until = Math.min(n - 1, Math.floor(this.at) + behind), here = new Set<string>(), front = Math.round(this.to);
    for (let i = from; i <= until; i++) {
      const s = this.row[i], b = this.there.get(s.uri) ?? this.make(s), p = place(at, i - this.at, b.luck, this.speed);
      here.add(s.uri);
      b.e.dataset.i = String(i);
      if (i === front && this.lift) {
        const k = this.lift;
        p.y += k * (at === 'crate' ? 0.95 : 0.2);
        p.z += k * (at === 'crate' ? 0.05 : 0.3);
        p.tilt *= 1 - k;
        p.there *= clamp((1 - k) * 4, 0, 1);
      }
      this.set(b.e, p, at === 'crate' ? 700 - Math.round((i - this.at) * 20) : 450 - Math.round(Math.abs(i - this.at) * 10) + (Math.abs(i - this.at) < 0.5 ? 40 : 0), s.size === 17 && (at === 'crate' || at === 'shelf') ? 0.571 : 1);
      b.e.setAttribute('aria-selected', String(i === front));
      this.sharp(b, s, Math.abs(i - this.at) < 0.02);
    }
    for (const [uri, b] of this.there) if (!here.has(uri)) { b.e.remove(); this.there.delete(uri); }
    this.divide(at, from, until);
    this.scene.style.setProperty('--full', at === 'crate' ? clamp((n - this.at) / 9, 0, 1).toFixed(2) : '0');
    if (this.at !== this.to || this.speed || this.lift !== this.lift_to || this.grip?.far) this.frame = requestAnimationFrame((x) => this.draw(x));
  }
  private set(e: HTMLElement, p: Spot, over: number, k: number): void {
    const s = this.size;
    e.style.transform = `${this.eye} translate3d(${(p.x * s).toFixed(2)}px, ${(-p.y * s).toFixed(2)}px, ${(p.z * s).toFixed(2)}px) rotateY(${p.turn.toFixed(3)}deg) rotateX(${p.tilt.toFixed(3)}deg) scale(${k})`;
    e.style.opacity = p.there < 1 ? p.there.toFixed(3) : '';
    e.style.setProperty('--dark', (1 - p.light).toFixed(3));
    e.style.zIndex = String(over);
  }
  /// The dividers of the record shop, wherever another letter begins.
  private divide(at: Setting, from: number, until: number): void {
    const by = this.order, on = at === 'crate' && this.design === 'shop' && (by === 'artist' || by === 'name') && !this.abc.hidden;
    for (const [i, e] of this.cards) if (!on || i < from || i > until) { e.remove(); this.cards.delete(i); }
    if (!on) return;
    for (let i = from; i <= until; i++) {
      const c = letter(this.row[i][by]);
      if (i && letter(this.row[i - 1][by]) === c) continue;
      let e = this.cards.get(i);
      if (!e) {
        e = el('div', { class: 'divide' }, el('b', {}, c));
        e.style.cssText = `background:${CARD.paper};color:${CARD.letter};height:calc(var(--s) * ${CARD.high});margin-top:calc(var(--s) * ${-CARD.high})`;
        this.cards.set(i, e);
        this.scene.append(e);
      }
      this.set(e, divider(i - this.at), 700 - Math.round((i - 0.5 - this.at) * 20), 1);
    }
  }
  /// A sleeve is a flat box: front, back, the upper edge, the spine on the left, and the open side.
  private make(s: Sleeve): Body {
    const card = el('div', { class: 'card' }, el('div', { class: 'face' }), el('div', { class: 'rear' }), el('i', { class: 'top' }), el('i', { class: 'spine' }), el('i', { class: 'gap' })), e = el('div', { class: 'sleeve', role: 'option', 'aria-label': `${s.name}, ${s.artist}` }, card, el('div', { class: 'mirror' }));
    e.style.setProperty('--thick', `calc(var(--s) * ${THICK})`);
    const body: Body = { e, card, json: JSON.stringify(s), luck: luck(s.uri), fine: false };
    this.there.set(s.uri, body);
    this.dress(s, s === this.row[Math.round(this.to)] ? this.page : 0);
    this.scene.append(e);
    return body;
  }
  private named(s: Sleeve): HTMLElement { return el('div', { class: 'named' }, el('b', {}, s.name), el('span', {}, s.artist)); }
  /// Shows a picture of a sleeve; without one its name stands on it. In the row small pictures do.
  private dress(s: Sleeve, page: number): void {
    const b = this.there.get(s.uri), face = b?.card.querySelector('.face');
    if (!b || !face) return;
    const src = page > 0 ? s.pages[page] : s.small ?? s.pages[0], mirror = b.e.querySelector('.mirror')!;
    b.fine = page > 0;
    if (!src) { face.replaceChildren(this.named(s)); mirror.replaceChildren(this.named(s)); return; }
    const img = el('img', { src, alt: '', draggable: 'false', class: page > 0 ? 'whole' : '' });
    img.addEventListener('error', () => { img.replaceWith(this.named(s)); }, { once: true });
    if (page <= 0) img.addEventListener('load', () => b.e.style.setProperty('--spine', spine(img)), { once: true });
    face.replaceChildren(img);
    if (page <= 0) mirror.replaceChildren(el('img', { src, alt: '' }));
  }
  /// The front sleeve gets its large picture as soon as that has come.
  private sharp(b: Body, s: Sleeve, still: boolean): void {
    if (!still || b.fine || !s.pages[0]) return;
    b.fine = true;
    const img = new Image();
    img.src = s.pages[0];
    img.decode().then(() => { const now = b.card.querySelector<HTMLImageElement>('.face img:not(.whole)'); if (now) now.src = img.src; }, () => undefined);
  }
  /// Turns the front sleeve over: to its next picture, and in the flow to the list of its titles.
  private async leaf(): Promise<void> {
    const f = this.row[Math.round(this.to)];
    if (f && this.view !== 'flow' && f.pages.length < 2) { await this.whole(f); if (this.row[Math.round(this.to)]?.uri !== f.uri) return; }
    const s = this.row[Math.round(this.to)], b = s && this.there.get(s.uri);
    if (!b) return;
    if (this.view !== 'flow' && s.pages.length < 2) return;
    const page = this.page = this.view === 'flow' ? (this.page ? 0 : -1) : (this.page + 1) % s.pages.length;
    const change = (): void => { if (page < 0) void this.titles(s, b); else this.dress(s, page); };
    this.tell();
    if (calmly()) { change(); return; }
    b.card.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(90deg)' }], { duration: 190, easing: 'ease-in' }).finished.then(() => {
      change();
      b.card.animate([{ transform: 'rotateY(-90deg)' }, { transform: 'rotateY(0deg)' }], { duration: 230, easing: 'ease-out' });
    }, () => undefined);
  }
  /// The list of the collection knows only the fronts: the other pictures of a record come when it is looked at, the large
  /// scans when it fills the screen.
  private whole(s: Sleeve, scans = false): Promise<void> {
    if (!s.id || !this.link) return Promise.resolve();
    const id = s.id, key = scans ? `${id} scans` : id, have = this.known.get(key);
    if (have) return have;
    const job = this.link.pages(id, scans).then((pages) => {
      // the list may have come anew meanwhile
      const now = this.all.find((x) => x.id === id), b = now && this.there.get(now.uri);
      if (!now || !pages.length || pages.join() === now.pages.join()) return;
      now.pages = pages;
      if (b) b.json = JSON.stringify(now);
      if (this.row[Math.round(this.to)] === now) this.tell();
      this.windows?.look.renew(now);
    }, () => { this.known.delete(key); });
    this.known.set(key, job);
    return job;
  }
  private async titles(s: Sleeve, b: Body): Promise<void> {
    const face = b.card.querySelector('.face')!, list = el('ol', {}), note = el('p', {}, this.t('loading'));
    face.replaceChildren(el('div', { class: 'back' }, el('b', {}, s.name), el('span', {}, s.artist), note, list));
    const got = await this.link?.titles(s.uri).catch(() => null);
    note.textContent = got?.length ? '' : this.t('no_titles');
    list.replaceChildren(...(got ?? []).map((x) => el('li', {}, el('span', {}, x.side && el('i', {}, x.side), x.title), x.secs > 0 && el('span', {}, `${Math.floor(x.secs / 60)}:${String(Math.round(x.secs % 60) % 60).padStart(2, '0')}`))));
  }
  /// Puts a sleeve on that may not be in front yet: then it comes there first.
  private fetch_and_put(i: number): void {
    const s = this.row[i];
    if (!s) return;
    if (i === Math.round(this.to)) { this.put(); return; }
    this.go(i);
    window.setTimeout(() => { if (this.isConnected && this.row[Math.round(this.to)]?.uri === s.uri) this.put(); }, calmly() ? 0 : 450);
  }
  /// The front sleeve is drawn out, then its record comes onto the platter.
  private put(): void {
    const s = this.row[Math.round(this.to)];
    if (!s || this.lift_to) return;
    if (s.missing) { this.windows?.match(s, null); return; }
    const done = (): void => { this.lift_to = 0; this.wake(); };
    this.lift_to = 1;
    this.wake();
    window.setTimeout(() => {
      if (!s.id) { this.link?.do('put', s.uri); this.say(`${this.t('put_on')}: ${s.name}`); done(); return; }
      this.say(this.t('looking'));
      this.link?.lay(s.id).then((r) => { if (r.ask) this.windows?.match(s, r.ask); else this.say(`${this.t('put_on')}: ${s.name}`); }, (e) => this.say(e?.message ?? this.t('off_line'))).finally(done);
    }, calmly() ? 0 : 420);
  }
  private tell(): void {
    const s = this.row[Math.round(this.to)], range = this.range();
    range.value = String(Math.round(this.to));
    range.style.setProperty('--at', `${(100 * Math.round(this.to)) / Math.max(1, this.row.length - 1)}%`);
    this.wide.hidden = !s?.pages.length;
    clearTimeout(this.rest);
    if (!s) { this.words.replaceChildren(el('div', {}, el('b', {}, this.t(!this.ready ? 'loading' : this.list === 'collection' && this.link?.state?.collection.busy && !this.all.length ? 'reading' : this.list === 'collection' && this.link?.state?.collection.trouble && !this.all.length ? this.link.state.collection.trouble as Word : this.all.length ? 'nothing' : this.list === 'favorites' ? 'no_favorites' : this.list === 'collection' ? 'no_collection' : this.list === 'files' ? (this.link?.state?.files ? 'no_files' : 'no_source') : this.list === 'library' ? 'no_library' : 'stand_empty')))); return; }
    this.mark.set(s.favorite);
    this.mark.root.hidden = !!s.id && !s.match;
    // whether there is music for it is asked only for what is looked at
    if (s.id) this.rest = window.setTimeout(() => { void this.whole(s); if (!s.match && !s.missing && !s.unsure) void this.link?.look_for(s.id!).catch(() => undefined); }, 1500);
    const version = kind_of(s.uri) === 'album' && !s.id && click(el('button', {}, this.t('pressing')), () => this.windows?.versions(s.uri, s.name)), match = !!s.id && (s.match || s.missing || s.unsure) && click(el('button', {}, this.t('match')), () => this.windows?.match(s, null));
    this.words.replaceChildren(
      el('div', {}, el('b', {}, s.name), el('span', { class: 'dim' }, [s.artist, s.year, s.note, s.pages.length > 1 && this.page > 0 && `${this.t('picture')} ${this.page + 1}/${s.pages.length}`, s.busy && this.t('versions_busy')].filter(Boolean).join(' · ')), !!s.missing && el('span', { class: 'missing' }, this.t('missing'))),
      this.mark.root, ...[version, match].filter((x): x is HTMLButtonElement => !!x), click(el('button', { class: 'main', ...(s.missing ? { disabled: '' } : {}) }, this.t('put_on')), () => this.put()));
  }

  // -- hands --------------------------------------------------------------------------------------------------------

  private under(e: PointerEvent): number {
    const hit = this.shadowRoot!.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest<HTMLElement>('.sleeve')).find(Boolean);
    return hit ? Number(hit.dataset.i) : -1;
  }
  private down(e: PointerEvent): void {
    if (e.button || !this.row.length) return;
    this.grip = { x: e.clientX, y: e.clientY, at: this.at, far: false, t: e.timeStamp, v: 0, on: this.under(e) };
  }
  private move(e: PointerEvent): void {
    const g = this.grip;
    if (!g) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y, crate = this.way === 'crate';
    if (!g.far) {
      if (Math.hypot(dx, dy) < 8) return;
      g.far = true;
      this.scene.setPointerCapture(e.pointerId);
      this.wake();
    }
    // pulling a sleeve towards oneself brings the next one, and so does a stroke to the left
    const way = (e.pointerType === 'mouse' && crate && Math.abs(dy) > Math.abs(dx) ? dy : -dx) / (this.size * { crate: 0.28, shelf: 0.4, carousel: 0.62, flow: 0.36 }[this.way]), was = this.at;
    this.at = clamp(g.at + way, -0.3, this.row.length - 0.7);
    const dt = Math.max(1, e.timeStamp - g.t);
    g.v = g.v * 0.6 + ((this.at - was) / dt) * 400;
    g.t = e.timeStamp;
    this.speed = g.v;
    if (Math.round(this.at) !== Math.round(this.to)) { this.turn_back(); this.to = clamp(Math.round(this.at), 0, this.row.length - 1); this.tell(); }
  }
  private up(e: PointerEvent): void {
    const g = this.grip;
    this.grip = null;
    if (!g) return;
    if (g.far) { const flick = e.timeStamp - g.t < 80 ? g.v * 0.5 : 0; this.speed = clamp(this.speed, -20, 20); this.go(Math.round(this.at + clamp(flick, -8, 8))); return; }
    // the first click waits whether a second one comes: on a sleeve it puts the record on, beside them it changes the view
    if (e.timeStamp - this.tapped < DOUBLE) {
      clearTimeout(this.tap);
      if (g.on === this.tapped_on) { this.tapped = 0; if (g.on >= 0) this.fetch_and_put(g.on); else this.other(); return; }
    }
    this.tapped = e.timeStamp;
    this.tapped_on = g.on;
    this.tap = window.setTimeout(() => { if (g.on === Math.round(this.to)) this.leaf(); else if (g.on >= 0) this.go(g.on); }, DOUBLE);
  }
  private wheel(e: WheelEvent): void {
    const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, next = this.to + clamp(by / 100, -1, 1), n = this.row.length - 1;
    // at the ends the page scrolls on
    if (!by || (next < 0 && this.to <= 0) || (next > n && this.to >= n)) return;
    e.preventDefault();
    if (e.timeStamp - this.rolled < 70) return;
    this.rolled = e.timeStamp;
    this.go(Math.round(this.to) + Math.sign(by));
  }
  private rolled = 0;
}
