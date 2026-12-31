/// The cards of KAYATO: the turntable, its controls, and the record stand.
import { file, Card, RELEASE } from './base';
import { Controls } from './controls';
import { calm, click, el, heart, icon, slider } from './dom';
import type { Link, State } from './link';
import { Full } from './full';
import { Stand } from './stand';
import { Turntable, type Quality } from './turntable';
import { ACROSS, MOST } from './view';
import type { Windows } from './windows';
import type { Word } from './words';

interface Config { type: string; quality?: Quality; figures?: boolean; bar?: boolean }

/// <kayato-card>: the turntable PL-333.
class Deck extends Card<Config> {
  private deck: Turntable | null = null;
  private bar = el('div', { class: 'bar' });
  private figures = el('div', { class: 'figures' });
  private level = slider('', () => undefined, () => undefined);
  private tick = 0;
  private full: Full | null = null;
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
    });
    this.deck.root.setAttribute('aria-label', 'KAYATO PL-333');
    const send = calm<number>(150, (v) => link.do('volume', v / 100));
    this.level = slider(this.t('volume'), send, send);
    this.bar = el('div', { class: 'bar' });
    this.bar.hidden = this.config.bar === false;
    this.figures = el('div', { class: 'figures' });
    this.figures.hidden = !this.config.figures;
    this.tick = window.setInterval(() => this.numbers(), 500);
    const stack = el('div', { class: 'stack' }, this.deck.root, this.bar, this.figures);
    this.full = new Full(stack, (w) => this.t(w), (on) => {
      // what it says must be seen above it
      (on ? stack : stack.parentElement!).append(this.note);
      this.place_key();
      this.fit();
    }, () => stack.parentElement);
    this.place_key();
    for (const e of [stack, this.bar, this.figures]) this.sizer.observe(e);
    return stack;
  }
  /// The key stands beside the others; over the turntable only where there is no bar, and on the whole screen.
  private place_key(): void { const f = this.full!; (f.on || this.bar.hidden ? f.root : this.bar).append(f.key); }
  /// On the whole screen the turntable is as large as its height and what stands below it allow.
  private fit(): void {
    const deck = this.deck?.root, full = this.full;
    if (!deck || !full) return;
    if (!full.on) { deck.style.width = ''; return; }
    const css = getComputedStyle(full.root), inside = (a: string, b: string): number => parseFloat(css.getPropertyValue(a)) + parseFloat(css.getPropertyValue(b));
    const below = [this.bar, this.figures].reduce((h, e) => h + (e.hidden ? 0 : e.offsetHeight + parseFloat(getComputedStyle(e).marginTop)), 0);
    const w = full.root.clientWidth - inside('padding-left', 'padding-right'), h = full.root.clientHeight - inside('padding-top', 'padding-bottom') - below;
    deck.style.width = `${Math.floor(Math.min(w, Math.max(160, (h * ACROSS) / MOST)))}px`;
  }
  protected override shut(): void { this.sizer.disconnect(); this.full?.close(); this.full = null; clearInterval(this.tick); this.deck?.close(); this.deck = null; }
  protected show(s: State): void {
    this.deck?.follow(s);
    this.line(s);
    this.numbers();
  }
  /// The line below the turntable: what plays, and where.
  private line(s: State): void {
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
