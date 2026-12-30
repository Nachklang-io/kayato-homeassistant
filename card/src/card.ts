/// The cards of KAYATO: the turntable, its controls, and the record stand.
import { FILES, Card, RELEASE } from './base';
import { Controls } from './controls';
import { calm, click, el, icon, slider } from './dom';
import type { Link, State } from './link';
import { Stand } from './stand';
import { Turntable, type Quality } from './turntable';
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
    this.deck = new Turntable(link, FILES, this.config.quality ?? 'auto', {
      menu: () => windows.menu(),
      choose: () => windows.choose(),
      look: (what) => this.look(what),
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
    return el('div', { class: 'stack' }, this.deck.root, this.bar, this.figures);
  }
  protected override shut(): void { clearInterval(this.tick); this.deck?.close(); this.deck = null; }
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
    if (!this.bar.firstChild) {
      this.bar.append(click(el('button', { class: 'what' }), () => w.menu()), click(el('button', { class: 'where' }), () => void w.speakers()), el('label', { class: 'level' }, icon('speaker'), this.level.root),
        click(el('button', { class: 'dim' }, this.t('figures')), () => { this.figures.hidden = !this.figures.hidden; this.numbers(); }), click(el('button', { class: 'gear', 'aria-label': this.t('settings'), title: this.t('settings') }, icon('gear')), () => w.settings()));
    }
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
  private look(what: 'lyrics' | 'search'): void {
    const s = this.link?.state;
    if (!s?.record) { this.say(this.t('no_record')); return; }
    const words = `${s.record.artist} ${s.phase === 'play' ? s.groove?.cuts[s.cut]?.title ?? '' : s.record.name}`;
    window.open(what === 'lyrics' ? `https://www.google.com/search?q=${encodeURIComponent(`${words} lyrics`)}` : `https://www.youtube.com/results?search_query=${encodeURIComponent(words)}`, '_blank', 'noopener');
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
