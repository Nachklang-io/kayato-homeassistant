/// What all KAYATO cards have in common: the connection, the words, the notes and the dialogs.
import { click, el } from './dom';
import { Link, type Hass, type State } from './link';
import { Windows } from './windows';
import { is_word, word, type Word } from './words';
import STYLE from './card.css';

declare const VERSION: string;
export const RELEASE = VERSION;
const FILES = new URL('.', import.meta.url).pathname.replace(/\/$/, '');
/// A file of the card. Browsers keep these for weeks, so each version asks under an address of its own.
export const file = (name: string): string => `${FILES}/${name}?v=${VERSION}`;
let printed = false;
/// The print of KAYATO's fronts. A font can only be named for the whole page.
function print_font(): void {
  if (printed) return;
  printed = true;
  void new FontFace('KAYATO Print', `url(${file('Michroma.ttf')})`).load().then((f) => document.fonts.add(f), () => undefined);
}

export abstract class Card<C extends object> extends HTMLElement {
  protected config = {} as C;
  protected ha: Hass | null = null;
  protected link: Link | null = null;
  protected windows: Windows | null = null;
  protected readonly note = el('div', { class: 'note', role: 'status' });
  private readonly old = el('div', { class: 'outdated', role: 'status', hidden: '' });
  private said = 0;
  private hush = 0;
  private readonly box = this.attachShadow({ mode: 'open' });

  /// Builds what the card shows.
  protected abstract open(link: Link, windows: Windows): HTMLElement;
  protected abstract show(s: State): void;
  protected shut(): void { /* nothing else to put away */ }

  setConfig(c: C): void {
    const other = JSON.stringify(c) !== JSON.stringify(this.config);
    this.config = c;
    if (other && this.link) { this.stop(); this.start(); }
  }
  getGridOptions(): object { return { columns: 'full', min_columns: 6 }; }
  set hass(h: Hass) {
    const fresh = this.ha?.connection !== h.connection;
    this.ha = h;
    if (this.isConnected && fresh) { this.stop(); this.start(); }
  }
  connectedCallback(): void { if (this.ha && !this.link) this.start(); }
  disconnectedCallback(): void { this.stop(); }
  protected t(w: Word): string { return word(this.ha?.locale?.language ?? this.ha?.language, w); }
  protected get tongue(): string | undefined { return this.ha?.locale?.language; }

  private start(): void {
    if (!this.ha) return;
    print_font();
    const link = this.link = new Link(this.ha, (s) => this.news(s), (why) => this.say(why || this.t('off_line')));
    this.windows = new Windows(link, (w) => this.t(w), (text) => this.say(text), () => { if (this.link?.state) this.show(this.link.state); });
    this.box.replaceChildren(el('style', {}, STYLE), el('ha-card' as 'div', {}, this.old, this.open(link, this.windows), this.note), this.windows.dialog, this.windows.look.root);
  }
  private stop(): void {
    clearTimeout(this.hush);
    this.shut();
    this.windows?.close();
    this.link?.close();
    this.link = this.windows = null;
  }
  private news(s: State): void {
    const old = !!s.version && s.version !== VERSION;
    if (old && this.old.hidden) this.old.replaceChildren(el('span', {}, this.t('outdated')), click(el('button', { class: 'main' }, this.t('reload')), () => location.reload()));
    this.old.hidden = !old;
    this.show(s);
    this.windows?.follow(s);
    if (s.note && s.note_at > this.said) {
      this.said = s.note_at;
      if (this.link!.now() - s.note_at < 8 && is_word(s.note)) this.say(this.t(s.note));
    }
  }
  protected say(text: string): void {
    this.note.textContent = text;
    this.note.classList.add('on');
    clearTimeout(this.hush);
    this.hush = window.setTimeout(() => this.note.classList.remove('on'), 5000);
  }
}
