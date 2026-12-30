/// The dialogs that all cards share: records, titles, speakers, pressings, colours, sleeves and settings.
import { LETTERS, click, clock, el, heart, type Kids } from './dom';
import { COLOURS, LOOKS, SWATCH, sample } from './ink';
import { kind_of, type Album, type Favorites, type Kind, type Link, type Mix, type Sleeve, type State, type Versions } from './link';
import { prepare } from './logo';
import type { Word } from './words';

export class Windows {
  readonly dialog = el('dialog');
  names = new Map<string, string>();
  private asked = 0;
  /// What was looked at last when choosing.
  private hearts = false;
  private kind: Kind = 'album';
  private leave: (() => void) | null = null;
  private again: ((s: State) => void) | null = null;
  private mix: Mix = { look: 'plain', first: 'Red', second: 'White', through: false };

  constructor(private readonly link: Link, private readonly t: (w: Word) => string, private readonly say: (text: string) => void, private readonly known: () => void) {
    this.dialog.addEventListener('close', () => this.end());
    this.dialog.addEventListener('click', (e) => { if (e.target === this.dialog) this.dialog.close(); });
    void this.players();
  }
  close(): void { this.end(); if (this.dialog.open) this.dialog.close(); }
  /// The state has changed: an open dialog that shows it is drawn anew.
  follow(s: State): void { if (this.dialog.open) this.again?.(s); }
  player(s: State): string { return s.player ? this.names.get(s.player) ?? s.player.replace('media_player.', '') : this.t('none'); }

  private end(): void { this.leave?.(); this.leave = this.again = null; this.asked++; }
  private show(title: string, ...kids: Kids): void {
    const shut = click(el('button', { class: 'shut', 'aria-label': this.t('close') }, '✕'), () => this.dialog.close());
    this.dialog.replaceChildren(el('header', {}, el('h2', {}, title), shut), ...kids.filter((k): k is Node | string => !!k));
    if (!this.dialog.open) this.dialog.showModal();
  }
  private async players(): Promise<{ id: string; name: string; there: boolean }[] | null> {
    const all = await this.link.players().catch(() => null);
    if (all) { this.names = new Map(all.map((p) => [p.id, p.name])); this.known(); }
    return all;
  }

  async speakers(): Promise<void> {
    const all = await this.players();
    if (!all) { this.say(this.t('off_line')); return; }
    this.end();
    this.show(this.t('none'), el('div', { class: 'list' }, ...all.map((p) => {
      const b = click(el('button', { 'aria-current': String(p.id === this.link.state?.player) }, p.name), () => { this.link.do('player', p.id); this.dialog.close(); });
      b.disabled = !p.there;
      return b;
    })));
  }
  /// What a hand can do with the record: another title, turn it over, take it off, its pressing and its colour.
  menu(): void {
    const s = this.link.state;
    if (!s) { this.say(this.t('off_line')); return; }
    if (!s.record || !s.groove) { this.choose(); return; }
    const r = s.record, does = (what: string, value?: unknown) => (): void => { this.link.do(what, value); this.dialog.close(); }, disc = s.side >> 1;
    const others = r.sides > 2 ? Array.from({ length: Math.ceil(r.sides / 2) }, (_, i) => i).filter((i) => i !== disc) : [], cover = r.pages[0] ?? r.image;
    const mark = this.heart((on) => this.link.favor(r.uri, on));
    mark.set(r.favorite);
    this.end();
    this.show(r.name,
      el('div', { class: 'record' }, cover && click(el('button', { class: 'look', 'aria-label': this.t('look') }, el('img', { src: cover, alt: '' })), () => this.pages(r.name, r.pages, r.discogs)),
        el('div', {}, el('p', {}, r.artist), el('p', { class: 'dim' }, `${this.t('side')} ${LETTERS[s.side % 26]} · ${r.rpm > 40 ? 45 : '33⅓'} · ${clock(s.groove.secs)}`), r.dye && el('p', { class: 'dim' }, r.dye)), mark.root),
      el('div', { class: 'acts' }, (s.side ^ 1) < r.sides && click(el('button', {}, this.t('turn')), does('turn')), ...others.map((i) => click(el('button', {}, `${this.t('record')} ${i + 1}`), does('side', i * 2))),
        click(el('button', {}, this.t('off')), does('off')), kind_of(r.uri) === 'album' && click(el('button', {}, this.t('pressing')), () => this.versions(r.uri, r.name)), click(el('button', {}, this.t('colour')), () => this.dye()),
        click(el('button', { class: 'main' }, this.t('other')), () => this.choose())),
      el('div', { class: 'list' }, ...s.groove.cuts.map((c, i) => {
        const h = this.heart((on) => this.link.favor(c.uri, on));
        h.set(c.favorite);
        return el('div', { class: 'title' }, click(el('button', { 'aria-current': String(s.phase === 'play' && s.cut === i) }, el('span', {}, `${i + 1}  ${c.title}`), el('span', { class: 'dim' }, clock(c.secs))), does('title', i ? c.at : 0)), h.root);
      })));
  }
  /// Records to put on: everything there is, or the favorites. Albums, playlists and songs each by themselves.
  choose(favorites = this.hearts): void {
    const field = el('input', { type: 'search', autocomplete: 'off' }), head = el('p', { class: 'dim' }), grid = el('div', { class: 'grid' }), tabs = el('div', { class: 'acts' }), order = el('div', { class: 'acts' });
    let wait = 0, own: Favorites | null = null, seen = this.link.state?.favorites;
    const key = (on: boolean, text: string, does: () => void): HTMLElement => click(el('button', { 'aria-pressed': String(on) }, text), does);
    const tile = (a: Album, marked: boolean): HTMLElement => {
      const h = this.heart((on) => this.link.favor(a.uri, on));
      h.set(marked);
      const cover = a.image ? el('img', { src: a.image, alt: '', loading: 'lazy' }) : el('div', { class: 'blank' });
      return el('div', { class: 'tile' }, click(el('button', { class: 'album', title: [a.name, a.artist].filter(Boolean).join(' · ') }, cover, el('b', {}, a.name), el('span', { class: 'dim' }, [a.artist, a.year].filter(Boolean).join(' · '))), () => { this.link.do('put', a.uri); this.dialog.close(); }), h.root,
        this.hearts && own?.by === 'hand' && !field.value.trim() && el('div', { class: 'moves' }, ...([['◀', 'forward', -1], ['▶', 'backward', 1]] as const).map(([sign, w, by]) => click(el('button', { 'aria-label': this.t(w), title: this.t(w) }, sign), () => this.link.do('favorite_move', { uri: a.uri, by })))));
    };
    const find = async (): Promise<void> => {
      const words = field.value.trim(), turn = ++this.asked, kind = this.kind;
      if (!grid.firstChild) head.textContent = this.t('loading');
      const hearts = await this.link.favorites().catch(() => null), marked = new Set(hearts?.list.map((x) => x.uri));
      own = hearts;
      let got: Album[] | null;
      if (this.hearts) got = hearts && hearts.list.filter((x) => x.kind === kind && `${x.name} ${x.artist}`.toLowerCase().includes(words.toLowerCase()));
      else got = await this.link.search(words, kind).catch((e) => { if (turn === this.asked) head.textContent = e?.message ?? this.t('off_line'); return null; });
      if (turn !== this.asked) return;
      if (!got) { if (this.hearts) head.textContent = this.t('off_line'); return; }
      head.textContent = got.length ? (words || this.hearts ? '' : this.t('library')) : this.t(this.hearts && !words ? 'no_favorites' : 'nothing');
      order.hidden = !this.hearts || got.length < 2;
      order.replaceChildren(...(['hand', 'up', 'down'] as const).map((by) => key(own?.by === by, this.t(`by_${by}`), () => this.link.do('favorites_by', by))));
      grid.replaceChildren(...got.map((a) => tile(a, marked.has(a.uri))));
    };
    const bar = (): void => {
      const to = (hearts: boolean, kind: Kind) => (): void => { this.hearts = hearts; this.kind = kind; grid.replaceChildren(); order.hidden = true; bar(); void find(); };
      tabs.replaceChildren(key(this.hearts, `♥ ${this.t('favorites')}`, to(!this.hearts, this.kind)), ...(['album', 'playlist', 'track'] as const).map((k) => key(this.kind === k, this.t(`k_${k}`), to(this.hearts, k))));
      const what = this.t(this.hearts ? 'search_favorites' : `find_${this.kind}`);
      field.placeholder = what;
      field.setAttribute('aria-label', what);
    };
    field.addEventListener('input', () => { clearTimeout(wait); wait = window.setTimeout(find, this.hearts ? 120 : 450); });
    field.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { clearTimeout(wait); void find(); } });
    this.end();
    this.hearts = favorites;
    order.hidden = true;
    bar();
    this.show(this.t('choose'), tabs, field, order, head, grid);
    // a hand on a tablet has not asked for the keyboard yet
    if (matchMedia('(hover: hover)').matches) field.focus();
    void find();
    this.again = (s) => { if (this.hearts && s.favorites !== seen) void find(); seen = s.favorites; };
  }
  heart(does: (on: boolean) => void): ReturnType<typeof heart> { return heart([this.t('favor'), this.t('unfavor')], does); }
  /// Which pressing of the album it is: those that the catalogues know, each with what is known of it.
  versions(uri: string, name: string): void {
    const head = el('p', { class: 'dim', role: 'status' }, this.t('versions_busy')), grid = el('div', { class: 'grid versions' });
    const only = el('input', { type: 'checkbox' }), filter = el('label', { class: 'only' }, only, this.t('coloured_only')), source = el('p', { class: 'dim' });
    let last: Versions | null = null;
    filter.hidden = true;
    const draw = (): void => {
      if (!last) return;
      const v = last, coloured = v.list.some((x) => x.dye), list = v.list.filter((x) => !only.checked || x.dye);
      head.textContent = !v.end ? this.t('versions_busy') : v.short ? this.t('versions_short') : v.list.length ? `${v.list.length} ${this.t('versions')}` : this.t('versions_none');
      filter.hidden = !coloured;
      source.replaceChildren(...(v.list.some((x) => /^\d+$/.test(x.id)) ? [el('a', { href: 'https://www.discogs.com', target: '_blank', rel: 'noopener' }, 'Data provided by Discogs')] : []));
      const tile = (id: string, note: string, image: string | null, dye: Versions['list'][0]['dye'] = null): HTMLElement => {
        const spot = dye && el('i', { class: 'spot' });
        if (spot) spot.style.background = sample(dye);
        return click(el('button', { class: 'album', 'aria-current': String(id === v.pick) }, el('div', { class: 'pic' }, image ? el('img', { src: image, alt: '', loading: 'lazy' }) : el('div', { class: 'blank' }), spot), el('span', {}, note)), () => { this.link.do('version', { uri, id }); this.dialog.close(); this.say(this.t(id ? 'pick_comes' : 'pick_auto')); });
      };
      grid.replaceChildren(...(only.checked ? [] : [tile('', this.t('auto'), v.auto ?? v.own), tile('own', this.t('own_cover'), v.own)]), ...list.map((x) => tile(x.id, x.fits ? x.note : `${this.t('front_only')} · ${x.note}`, x.image, x.dye)));
    };
    only.addEventListener('change', draw);
    this.end();
    this.show(`${this.t('pressing')} · ${name}`, head, filter, grid, source);
    this.leave = this.link.versions(uri, (v) => { last = v; draw(); });
  }
  /// The colour of the vinyl: as the pressing has it, black, or put together by hand.
  dye(): void {
    const draw = (s: State): void => {
      const r = s.record;
      if (!r) { this.dialog.close(); return; }
      const m = this.mix, put = (more: Partial<Mix> | null): void => { if (more) this.mix = { ...m, ...more }; this.link.do('dye', { uri: r.uri, mix: more ? this.mix : null }); }, black = r.own_dye && r.dye === 'Black';
      const key = (on: boolean, word: Word, does: () => void): HTMLElement => click(el('button', { 'aria-pressed': String(on) }, this.t(word)), does);
      const row = (which: 'first' | 'second'): HTMLElement => el('div', { class: 'swatches', role: 'group', 'aria-label': this.t(which) }, ...COLOURS.map((c) => {
        const b = click(el('button', { 'aria-pressed': String(r.own_dye && m[which] === c), title: this.t(`c_${c}`), 'aria-label': this.t(`c_${c}`) }), () => put(which === 'second' && m.look === 'plain' ? { second: c, look: 'splatter' } : { [which]: c }));
        b.style.background = SWATCH[c];
        return b;
      }));
      const now = el('i', { class: 'spot now' });
      now.style.background = r.ink ? sample(r.ink) : SWATCH.Black;
      const at = this.dialog.scrollTop;
      this.show(this.t('colour'), el('p', { class: 'row-now' }, now, r.ink ? r.dye : this.t('black_vinyl')),
        el('div', { class: 'acts' }, key(!r.own_dye, 'as_pressing', () => put(null)), key(black, 'black', () => put({ look: 'plain', first: 'Black', through: false })), key(m.through && r.own_dye, 'through', () => put({ through: !m.through }))),
        el('div', { class: 'acts' }, ...LOOKS.map((l) => key(r.own_dye && !black && m.look === l, `l_${l}` as Word, () => put({ look: l, ...(m.first === 'Black' && l === 'plain' ? { first: 'Red' } : {}) })))),
        el('p', { class: 'dim' }, this.t('first')), row('first'), el('p', { class: 'dim' }, this.t('second')), row('second'));
      this.dialog.scrollTop = at;
    };
    this.end();
    if (this.link.state?.record) { draw(this.link.state); this.again = draw; }
  }
  /// The pictures of a sleeve: front, back, what else was in it.
  pages(name: string, pages: string[], discogs = ''): void {
    let at = 0;
    const img = el('img', { alt: name }), n = el('span', { class: 'dim' }), step = (by: number) => (): void => { at = (at + by + pages.length) % pages.length; img.src = pages[at]; n.textContent = `${at + 1} / ${pages.length}`; };
    if (!pages.length) return;
    step(0)();
    this.end();
    this.show(name, click(el('div', { class: 'page' }, img), step(1)),
      pages.length > 1 && el('div', { class: 'acts mid' }, click(el('button', { 'aria-label': this.t('back') }, '◀'), step(-1)), n, click(el('button', { 'aria-label': this.t('next') }, '▶'), step(1))),
      !!discogs && el('p', {}, el('a', { href: `https://www.discogs.com/release/${encodeURIComponent(discogs)}`, target: '_blank', rel: 'noopener' }, 'Data provided by Discogs')));
  }
  sleeve(s: Sleeve): void { this.pages(s.name, s.pages, s.discogs); }
  /// The logo and the name on the label.
  settings(): void {
    const draw = (s: State): void => {
      const file = el('input', { type: 'file', accept: 'image/png,image/webp,image/svg+xml,image/jpeg', hidden: '' }), print = el('input', { type: 'checkbox' });
      print.checked = s.print;
      print.addEventListener('change', () => this.link.do('print', print.checked));
      const send = (png: string | null): void => { this.link.logo(png).catch((e) => this.say(e?.message ?? this.t('off_line'))); };
      file.addEventListener('change', () => { const f = file.files?.[0]; if (f) prepare(f).then(send, () => this.say(this.t('no_picture'))); });
      this.show(this.t('settings'), el('h3', {}, this.t('logo')), el('div', { class: 'logo-now' }, el('img', { src: s.logo ?? `${new URL('.', import.meta.url).pathname}badge.png`, alt: '' })),
        el('div', { class: 'acts' }, click(el('button', { class: 'main' }, this.t('logo_choose')), () => file.click()), !!s.logo && click(el('button', {}, this.t('logo_reset')), () => send(null)), file), el('p', { class: 'dim' }, this.t('logo_help')),
        el('h3', {}, this.t('label')), el('label', { class: 'only' }, print, this.t('print')), el('h3', {}, this.t('pressing')), el('p', { class: 'dim' }, this.t('key_help')));
    };
    this.end();
    if (!this.link.state) { this.say(this.t('off_line')); return; }
    draw(this.link.state);
    this.again = draw;
  }
}
