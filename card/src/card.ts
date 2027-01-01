/// The cards of KAYATO: the turntable, its controls, and the record stand.
import { file, Card, RELEASE } from './base';
import { Controls } from './controls';
import { calm, click, el, heart, icon, slider } from './dom';
import type { Link, State } from './link';
import { Full } from './full';
import { Stand } from './stand';
import { Turntable, type Quality } from './turntable';
import type { Windows } from './windows';
import type { Word } from './words';
import { Backdrop, type Choice } from './backdrop';
import { MODES, TEMPO, type Mode } from './spin';

/// What the whole screen of the turntable was last like in this browser.
const KEPT = 'kayato-space';
/// How long the keys stay on the whole screen after the last touch, in milliseconds.
const KEYS_STAY = 5000, KEYS_STAY_CHOOSING = 12000;
interface Kept { mode?: Mode; tempo?: number; back?: Partial<Choice> }
function kept(): Kept { try { return JSON.parse(localStorage.getItem(KEPT) ?? '{}') ?? {}; } catch { return {}; } }
function keep(more: Kept): void { try { localStorage.setItem(KEPT, JSON.stringify({ ...kept(), ...more })); } catch { /* it is not remembered */ } }

interface Config { type: string; quality?: Quality; figures?: boolean; bar?: boolean }

/// <kayato-card>: the turntable PL-333.
class Deck extends Card<Config> {
  private deck: Turntable | null = null;
  private bar = el('div', { class: 'bar' });
  private figures = el('div', { class: 'figures' });
  private level = slider('', () => undefined, () => undefined);
  private tick = 0;
  private full: Full | null = null;
  /// The keys of the model that turns in space, and the one that begins and ends it.
  private space = el('div', { class: 'space' });
  private cube = el('button', {});
  private modes: HTMLButtonElement[] = [];
  private cover = el('button', {});
  private backdrop: Backdrop | null = null;
  private rest = 0;
  private readonly sizer = new ResizeObserver(() => this.fit());
  private mark: ReturnType<typeof heart> | null = null;

  static getStubConfig(): object { return {}; }
  static getConfigForm(): object {
    return { schema: [{ name: 'quality', selector: { select: { mode: 'dropdown', options: ['auto', 'high', 'low'] } } }, { name: 'bar', selector: { boolean: {} }, default: true }, { name: 'figures', selector: { boolean: {} } }] };
  }
  override setConfig(c: Config): void {
    if (c.quality && !['auto', 'high', 'low'].includes(c.quality)) throw new Error('quality: auto, high, low');
    super.setConfig(c);
  }
  getCardSize(): number { return 11; }

  protected open(link: Link, windows: Windows): HTMLElement {
    this.deck = new Turntable(link, file, this.config.quality ?? 'auto', {
      menu: () => windows.menu(),
      favorites: () => windows.choose(true),
      no_webgl: (why) => { this.deck!.root.replaceChildren(el('p', { class: 'sorry' }, `${this.t('no_webgl')} (${why})`)); },
      back: () => this.fit(),
      free: () => { if (!this.full?.on) return false; this.keys(this.full.root.classList.contains('bare')); return true; },
    });
    this.deck.root.setAttribute('aria-label', 'KAYATO PL-333');
    const send = calm<number>(150, (v) => link.do('volume', v / 100));
    this.level = slider(this.t('volume'), send, send);
    this.bar = el('div', { class: 'bar' });
    this.bar.hidden = this.config.bar === false;
    this.figures = el('div', { class: 'figures' });
    this.figures.hidden = !this.config.figures;
    this.tick = window.setInterval(() => this.numbers(), 500);
    this.room();
    const back = this.backdrop = new Backdrop(link, (w) => this.t(w), { scene: 'gold', soft_cover: true, soft_own: false, ...kept().back }, (c) => keep({ back: c }), (of) => this.deck?.mirror(of), (text) => windows.say(text));
    const stack = el('div', { class: 'stack' }, back.root, this.deck.root, this.space, this.bar, this.figures, this.cube, back.key, back.panel);
    this.full = new Full(stack, (w) => this.t(w), (on) => {
      // what it says must be seen above it
      (on ? stack : stack.parentElement!).append(this.note);
      if (!on) this.turn(false, true);
      this.cube.hidden = !on;
      back.show(on);
      this.keys(true);
      this.place_key();
      this.fit();
      // strokes and pinches are the turntable's own: iPad and iPhone would close their own full screen at a stroke down
    }, () => stack.parentElement, true);
    // on the whole screen only the turntable stays: the keys come at a tap beside it
    stack.addEventListener('click', (e) => { if (e.target === stack || back.root.contains(e.target as Node)) { if (this.full?.on) this.keys(stack.classList.contains('bare')); } });
    for (const what of ['pointerdown', 'pointermove', 'input', 'focusin']) stack.addEventListener(what, (e) => { if (e.target !== stack && !back.root.contains(e.target as Node) && !this.deck?.root.contains(e.target as Node) && !stack.classList.contains('bare')) this.keys(true); });
    stack.addEventListener('keydown', () => this.keys(true));
    this.place_key();
    for (const e of [stack, this.bar, this.figures, this.space]) this.sizer.observe(e);
    return stack;
  }
  /// The keys for turning in space: how, how fast, and the cover.
  private room(): void {
    const d = this.deck!, was = kept();
    if (was.mode && MODES.includes(was.mode)) d.spin.mode = was.mode;
    else if (matchMedia('(prefers-reduced-motion: reduce)').matches) d.spin.mode = 'hand';
    if (was.tempo) d.spin.tempo = Math.min(TEMPO[1], Math.max(TEMPO[0], was.tempo));
    const mark = (): void => this.modes.forEach((b, i) => b.setAttribute('aria-pressed', String(MODES[i] === d.spin.mode)));
    this.modes = MODES.map((m) => click(el('button', { title: this.t(`spin_${m}`) }, icon(`spin_${m}`), el('span', {}, this.t(`spin_${m}`))), () => { d.spin.mode = m; keep({ mode: m }); mark(); d.wake(); }));
    mark();
    const tempo = el('input', { type: 'range', min: String(TEMPO[0]), max: String(TEMPO[1]), step: '0.5', 'aria-label': this.t('tempo') }), say = el('output', {});
    const paint = (): void => {
      tempo.style.setProperty('--at', `${(100 * (Number(tempo.value) - TEMPO[0])) / (TEMPO[1] - TEMPO[0])}%`);
      say.textContent = `${Number(tempo.value).toLocaleString(this.tongue)}/min`;
    };
    tempo.value = String(d.spin.tempo);
    paint();
    tempo.addEventListener('input', () => { d.spin.tempo = Number(tempo.value); paint(); });
    tempo.addEventListener('change', () => keep({ tempo: d.spin.tempo }));
    this.cover = click(el('button', { class: 'cover' }), () => { const s = this.link?.state; if (s) this.link!.do('lid', !s.lid); });
    this.space = el('div', { class: 'space', role: 'toolbar', 'aria-label': this.t('space') }, el('div', { class: 'modes' }, ...this.modes), el('label', { class: 'tempo' }, el('span', {}, this.t('tempo')), tempo, say), this.cover);
    this.space.hidden = true;
    this.cube = click(el('button', { class: 'gear cube', title: this.t('space'), 'aria-label': this.t('space'), 'aria-pressed': 'false' }, '3D'), () => this.turn(!d.spin.on));
    this.cube.hidden = true;
  }
  /// Shows or hides all keys of the whole screen. Shown ones go by themselves when nothing is touched for a while.
  private keys(on: boolean): void {
    const stack = this.full?.root;
    clearTimeout(this.rest);
    if (!stack) return;
    if (!on) this.backdrop?.open(false);
    stack.classList.toggle('bare', !on && this.full!.on);
    if (on && this.full!.on) this.rest = window.setTimeout(() => {
      // somebody reads the figures, or has a dialog open
      const busy = !this.figures.hidden || (stack.getRootNode() as ShadowRoot).querySelector('dialog[open]');
      this.keys(!!busy);
    }, this.backdrop?.panel.hidden === false ? KEYS_STAY_CHOOSING : KEYS_STAY);
  }
  private turn(on: boolean, at_once = false): void {
    this.space.hidden = !on;
    this.cube.setAttribute('aria-pressed', String(on));
    this.deck?.root.classList.toggle('free', on || (!at_once && !!this.deck.spin.active()));
    this.deck?.turn(on, at_once);
    this.fit();
  }
  /// The key stands beside the others; over the turntable only where there is no bar, and on the whole screen.
  private place_key(): void { const f = this.full!; (f.on || this.bar.hidden ? f.root : this.bar).append(f.key); }
  /// On the whole screen the turntable is as large as its height and what stands below it allow.
  private fit(): void {
    const deck = this.deck?.root, full = this.full;
    if (!deck || !full) return;
    if (!full.on) { deck.style.width = ''; return; }
    const css = getComputedStyle(full.root), inside = (a: string, b: string): number => parseFloat(css.getPropertyValue(a)) + parseFloat(css.getPropertyValue(b));
    const below = [this.bar, this.figures].reduce((h, e) => h + (e.hidden ? 0 : e.offsetHeight + Math.min(6, parseFloat(getComputedStyle(e).marginTop))), 0);
    const w = full.root.clientWidth - inside('padding-left', 'padding-right'), h = full.root.clientHeight - inside('padding-top', 'padding-bottom') - below, free = this.deck!.spin.active();
    deck.classList.toggle('free', free);
    // the turned model may reach over everything; this is where the usual picture lies, and how high it is above the keys
    this.deck!.room = { x: parseFloat(css.paddingLeft), y: parseFloat(css.paddingTop), w, h, clear: h - (this.space.hidden ? 0 : this.space.offsetHeight + 8) };
    deck.style.width = free ? '' : `${Turntable.usual(w, h).wide}px`;
    this.deck!.wake();
  }
  protected override shut(): void { this.sizer.disconnect(); this.full?.close(); this.full = null; this.backdrop = null; clearInterval(this.tick); clearTimeout(this.rest); this.deck?.close(); this.deck = null; }
  protected show(s: State): void {
    this.deck?.follow(s);
    this.backdrop?.follow(s);
    this.line(s);
    this.numbers();
  }
  /// The line below the turntable: what plays, and where.
  private line(s: State): void {
    const lid = this.t(s.lid ? 'lid_shut' : 'lid_open');
    if (this.cover.title !== lid) { this.cover.title = lid; this.cover.replaceChildren(icon('lid'), el('span', {}, lid)); }
    const cut = s.groove?.cuts[s.cut], playing = s.phase === 'play' && cut;
    const what = s.record ? (playing ? `${cut.title} · ${s.record.artist}` : `${s.record.name} · ${s.record.artist}`) : this.t('choose'), why = s.phase === 'play' && !s.cue_up && !s.player ? this.t('no_player') : what;
    this.level.follow(Math.round(s.volume * 100), Math.round(s.limit * 100));
    const w = this.windows!;
    // the slider stays the same element, or a finger would lose it
    if (!this.bar.querySelector('.what')) {
      this.mark = w.heart((on) => { const r = this.link?.state?.record; if (r) this.link!.favor(r.uri, on); });
      this.bar.append(click(el('button', { class: 'what' }), () => w.menu()), this.mark.root, click(el('button', { class: 'where' }), () => void w.speakers()), el('label', { class: 'level' }, icon('speaker'), this.level.root),
        click(el('button', { class: 'gear', 'aria-label': this.t('tone'), title: this.t('tone') }, icon('tone')), () => w.tone()), click(el('button', { class: 'dim' }, this.t('figures')), () => { this.figures.hidden = !this.figures.hidden; this.numbers(); }), click(el('button', { class: 'gear', 'aria-label': this.t('settings'), title: this.t('settings') }, icon('gear')), () => w.settings()));
      this.place_key();
    }
    this.mark!.root.hidden = !s.record;
    this.mark!.set(!!s.record?.favorite);
    this.bar.querySelector('.what')!.textContent = why;
    this.bar.querySelector('.where')!.textContent = w.player(s);
  }
  private numbers(): void {
    const s = this.link?.state, d = this.deck;
    if (this.figures.hidden || !s || !d) return;
    const f = d.figures, sec = (x: number | null): string => (x === null ? '–' : `${x.toLocaleString(this.tongue, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`);
    const row = (w: Word, v: string, help?: Word): HTMLElement => el('div', { class: 'row', title: help && this.t(help) }, el('span', { class: 'dim' }, this.t(w)), el('b', {}, v));
    const rows = el('div', { class: 'rows' }, row('delay', sec(s.delay), 'delay_help'), row('lead', sec(s.lead)), row('sound', this.t(`s_${s.sound}`)), row('pictures', f.fps ? `${Math.round(f.fps)}/s` : '–'), row('size', f.w ? `${f.w} × ${f.h}` : '–'));
    // the button stays the same element: a click must not lose it
    if (!this.figures.firstChild) {
      this.figures.append(el('div'), el('div', { class: 'ear' }, click(el('button', { class: 'main' }, this.t('heard')), () => this.link?.do('heard')), el('span', { class: 'dim' }, this.t('heard_help')), click(el('button', { class: 'dim' }, this.t('reset')), () => this.link?.do('ear', 0))));
    }
    this.figures.firstChild!.replaceWith(rows);
    (this.figures.querySelector('.main') as HTMLButtonElement).disabled = s.sound !== 'on' && s.sound !== 'asked';
  }
}

const w = window as unknown as { customCards?: object[] };
for (const [type, what, name, description] of [
  ['kayato-card', Deck, 'KAYATO', 'PL-333'],
  ['kayato-control-card', Controls, 'KAYATO Control', 'Controls of the turntable · Bedienung des Plattenspielers'],
  ['kayato-covers-card', Stand, 'KAYATO Covers', 'Record stand to flip through · Plattenständer zum Durchblättern'],
] as const) {
  if (customElements.get(type)) continue;
  customElements.define(type, what);
  (w.customCards ??= []).push({ type, name, description, documentationURL: 'https://github.com/Nachklang-io/kayato-homeassistant' });
}
console.info(`KAYATO ${RELEASE}`);
