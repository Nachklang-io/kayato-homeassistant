/// <kayato-card>: turntable PL-333 and amplifier A-676 on a dashboard.
import { Amp } from './amp';
import { Turntable, type Quality } from './turntable';
import { Link, type Album, type Hass, type State } from './link';
import { is_word, word, type Word } from './words';
import STYLE from './card.css';

declare const VERSION: string;
const FILES = new URL('.', import.meta.url).pathname.replace(/\/$/, '');
interface Config { type: string; quality?: Quality; figures?: boolean }
type Kids = (Node | string | null | false | undefined)[];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, of: Partial<Record<string, string>> = {}, ...kids: Kids): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(of)) if (v !== undefined) e.setAttribute(k, v);
  e.append(...kids.filter((k): k is Node | string => !!k));
  return e;
}
const click = <T extends HTMLElement>(e: T, does: () => void): T => { e.addEventListener('click', does); return e; };
const clock = (secs: number): string => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`;

class KayatoCard extends HTMLElement {
  private config: Config = { type: 'custom:kayato-card' };
  private ha: Hass | null = null;
  private link: Link | null = null;
  private deck: Turntable | null = null;
  private amp: Amp | null = null;
  private readonly bar = el('div', { class: 'bar' });
  private readonly note = el('div', { class: 'note', role: 'status' });
  private readonly dialog = el('dialog');
  private readonly figures = el('div', { class: 'figures' });
  private said = 0;
  private hush = 0;
  private tick = 0;
  private asked = 0;
  private names = new Map<string, string>();
  private readonly box = this.attachShadow({ mode: 'open' });

  static getStubConfig(): object { return {}; }
  static getConfigForm(): object {
    return { schema: [{ name: 'quality', selector: { select: { mode: 'dropdown', options: ['auto', 'high', 'low'] } } }, { name: 'figures', selector: { boolean: {} } }] };
  }
  setConfig(c: Config): void {
    if (c.quality && !['auto', 'high', 'low'].includes(c.quality)) throw new Error('quality: auto, high, low');
    const other = c.quality !== this.config.quality;
    this.config = c;
    if (other && this.link) { this.stop(); this.start(); }
    this.figures.hidden = !c.figures;
  }
  getCardSize(): number { return 14; }
  getGridOptions(): object { return { columns: 'full', min_columns: 6 }; }
  set hass(h: Hass) {
    const fresh = this.ha?.connection !== h.connection;
    this.ha = h;
    if (this.isConnected && fresh) { this.stop(); this.start(); }
  }
  connectedCallback(): void { if (this.ha && !this.link) this.start(); }
  disconnectedCallback(): void { this.stop(); }

  private t(w: Word): string { return word(this.ha?.locale?.language ?? this.ha?.language, w); }

  private start(): void {
    if (!this.ha) return;
    const link = this.link = new Link(this.ha, (s) => this.show(s), (why) => this.say(why || this.t('off_line')));
    this.deck = new Turntable(link, FILES, this.config.quality ?? 'auto', {
      menu: () => this.menu(),
      look: (what) => this.look(what),
      no_webgl: (why) => { this.deck!.root.replaceChildren(el('p', { class: 'sorry' }, `${this.t('no_webgl')} (${why})`)); },
    });
    this.deck.root.setAttribute('aria-label', 'KAYATO PL-333');
    this.amp = new Amp(`${FILES}/a676.webp?v=${VERSION}`, (w) => this.t(w), (what, value) => link.do(what, value), (w) => this.say(this.t(w)));
    this.figures.hidden = !this.config.figures;
    this.box.replaceChildren(el('style', {}, STYLE), el('ha-card' as 'div', {}, el('div', { class: 'stack' }, this.deck.root, this.amp.root, this.bar, this.figures, this.note)), this.dialog);
    void link.players().then((all) => { this.names = new Map(all.map((p) => [p.id, p.name])); if (link.state) this.line(link.state); }, () => undefined);
    this.tick = window.setInterval(() => this.numbers(), 500);
  }
  private stop(): void {
    clearInterval(this.tick);
    clearTimeout(this.hush);
    this.link?.close();
    this.deck?.close();
    this.amp?.close();
    if (this.dialog.open) this.dialog.close();
    this.link = this.deck = this.amp = null;
  }

  private show(s: State): void {
    this.deck?.follow(s);
    this.amp?.show(s, this.link!.now());
    this.line(s);
    this.numbers();
    if (s.note && s.note_at > this.said) {
      this.said = s.note_at;
      if (this.link!.now() - s.note_at < 8 && is_word(s.note)) this.say(this.t(s.note));
    }
  }
  private say(text: string): void {
    this.note.textContent = text;
    this.note.classList.add('on');
    clearTimeout(this.hush);
    this.hush = window.setTimeout(() => this.note.classList.remove('on'), 5000);
  }
  /// The line below the amplifier: what plays, and where.
  private line(s: State): void {
    const cut = s.groove?.cuts[s.cut], playing = s.phase === 'play' && cut;
    const what = s.record ? (playing ? `${cut.title} · ${s.record.artist}` : `${s.record.name} · ${s.record.artist}`) : this.t('choose');
    const why = s.phase === 'play' && !s.cue_up ? (!s.player ? 'no_player' : !s.power ? 'power_first' : s.input !== 2 ? 'other_input' : null) : null;
    this.bar.replaceChildren(
      click(el('button', { class: 'what', title: this.t('choose') }, why ? this.t(why) : what), () => this.menu()),
      click(el('button', { class: 'where', title: this.t('player') }, el('span', { class: 'dim' }, `${this.t('player')} `), s.player ? this.names.get(s.player) ?? s.player.replace('media_player.', '') : this.t('none')), () => void this.speakers()),
      click(el('button', { class: 'dim', 'aria-expanded': String(!this.figures.hidden) }, this.t('figures')), () => { this.figures.hidden = !this.figures.hidden; this.line(s); this.numbers(); }),
    );
  }
  private numbers(): void {
    const s = this.link?.state, d = this.deck;
    if (this.figures.hidden || !s || !d) return;
    const f = d.figures, sec = (x: number | null): string => (x === null ? '–' : `${x.toLocaleString(this.ha?.locale?.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`);
    const row = (w: Word, v: string, help?: Word): HTMLElement => el('div', { class: 'row', title: help ? this.t(help) : undefined }, el('span', { class: 'dim' }, this.t(w)), el('b', {}, v));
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

  // -- windows ------------------------------------------------------------------------------------------------------

  private window(title: string, ...kids: Kids): void {
    const shut = click(el('button', { class: 'shut', 'aria-label': this.t('close') }, '✕'), () => this.dialog.close());
    this.dialog.replaceChildren(el('header', {}, el('h2', {}, title), shut), ...kids.filter((k): k is Node | string => !!k));
    this.dialog.onclick = (e) => { if (e.target === this.dialog) this.dialog.close(); };
    if (!this.dialog.open) this.dialog.showModal();
  }
  private async speakers(): Promise<void> {
    const all = await this.link?.players().catch(() => null);
    if (!all || !this.link) { this.say(this.t('off_line')); return; }
    this.names = new Map(all.map((p) => [p.id, p.name]));
    this.window(this.t('none'), el('div', { class: 'list' }, ...all.map((p) => {
      const b = click(el('button', { 'aria-current': String(p.id === this.link!.state?.player) }, p.name), () => { this.link?.do('player', p.id); this.dialog.close(); });
      b.disabled = !p.there;
      return b;
    })));
  }
  /// What a hand can do with the record: another title, turn it over, take it off, or choose another one.
  private menu(): void {
    const s = this.link?.state;
    if (!s) { this.say(this.t('off_line')); return; }
    if (!s.record || !s.groove) { this.choose(); return; }
    const r = s.record, does = (what: string, value?: unknown) => (): void => { this.link?.do(what, value); this.dialog.close(); }, disc = s.side >> 1;
    const others = r.sides > 2 ? Array.from({ length: Math.ceil(r.sides / 2) }, (_, i) => i).filter((i) => i !== disc) : [];
    this.window(r.name,
      el('div', { class: 'record' }, r.image && el('img', { src: r.image, alt: '' }), el('div', {}, el('p', {}, r.artist), el('p', { class: 'dim' }, `${this.t('side')} ${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[s.side % 26]} · ${r.rpm > 40 ? 45 : '33⅓'} · ${clock(s.groove.secs)}`))),
      el('div', { class: 'acts' }, (s.side ^ 1) < r.sides && click(el('button', {}, this.t('turn')), does('turn')), ...others.map((i) => click(el('button', {}, `${this.t('record')} ${i + 1}`), does('side', i * 2))),
        click(el('button', {}, this.t('off')), does('off')), click(el('button', { class: 'main' }, this.t('other')), () => this.choose())),
      el('div', { class: 'list' }, ...s.groove.cuts.map((c, i) => click(el('button', { 'aria-current': String(s.phase === 'play' && s.cut === i) }, el('span', {}, `${i + 1}  ${c.title}`), el('span', { class: 'dim' }, clock(c.secs))), does('title', i ? c.at : 0)))));
  }
  private choose(): void {
    const field = el('input', { type: 'search', placeholder: this.t('search'), 'aria-label': this.t('search'), autocomplete: 'off' }), head = el('p', { class: 'dim' }), grid = el('div', { class: 'grid' });
    let wait = 0;
    const find = async (): Promise<void> => {
      const words = field.value.trim(), turn = ++this.asked;
      head.textContent = this.t('loading');
      const got: Album[] | null = await this.link!.search(words).catch((e) => { if (turn === this.asked) head.textContent = e?.message ?? this.t('off_line'); return null; });
      if (turn !== this.asked || !got) return;
      head.textContent = got.length ? (words ? '' : this.t('library')) : this.t('nothing');
      grid.replaceChildren(...got.map((a) => click(el('button', { class: 'album', title: `${a.name} · ${a.artist}` }, a.image ? el('img', { src: a.image, alt: '', loading: 'lazy' }) : el('div', { class: 'blank' }), el('b', {}, a.name), el('span', { class: 'dim' }, [a.artist, a.year].filter(Boolean).join(' · '))), () => { this.link?.do('put', a.uri); this.dialog.close(); })));
    };
    field.addEventListener('input', () => { clearTimeout(wait); wait = window.setTimeout(find, 450); });
    field.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { clearTimeout(wait); void find(); } });
    this.window(this.t('choose'), field, head, grid);
    field.focus();
    void find();
  }
}

if (!customElements.get('kayato-card')) {
  customElements.define('kayato-card', KayatoCard);
  const w = window as unknown as { customCards?: object[] };
  (w.customCards ??= []).push({ type: 'kayato-card', name: 'KAYATO', description: 'PL-333 · A-676', documentationURL: 'https://github.com/Nachklang-io/kayato-homeassistant' });
  console.info(`KAYATO ${VERSION}`);
}
