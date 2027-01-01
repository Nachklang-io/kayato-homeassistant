/// The dialogs that all cards share: records, titles, speakers, pressings, colours, sleeves and settings.
import { LETTERS, click, clock, dial, el, heart, type Kids } from './dom';
import { COLOURS, LOOKS, SWATCH, sample } from './ink';
import { kind_of, type Album, type Favorites, type Kind, type Link, type Mix, type Sleeve, type State, type Tone, type Prints, type Versions } from './link';
import { prepare } from './logo';
import { Look, type Seen } from './look';
import type { Word } from './words';

export class Windows {
  readonly dialog = el('dialog');
  readonly look: Look;
  names = new Map<string, string>();
  private asked = 0;
  /// When the dialog was opened, and where in it a finger or the mouse was last pressed.
  private opened = 0;
  private pressed: EventTarget | null = null;
  /// What was looked at last when choosing.
  private hearts = false;
  private kind: Kind = 'album';
  private leave: (() => void) | null = null;
  private again: ((s: State) => void) | null = null;
  private mix: Mix = { look: 'plain', first: 'Red', second: 'White', through: false };

  constructor(private readonly link: Link, private readonly t: (w: Word) => string, private readonly say: (text: string) => void, private readonly known: () => void) {
    this.look = new Look(t, link);
    this.dialog.addEventListener('close', () => this.end());
    this.dialog.addEventListener('pointerdown', (e) => { this.pressed = e.target; }, true);
    // a click whose press came before the dialog belongs to what opened it
    this.dialog.addEventListener('click', (e) => { if (e.detail && !this.pressed && performance.now() - this.opened < 700) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    this.dialog.addEventListener('click', (e) => { if (e.target === this.dialog && this.pressed === this.dialog) this.dialog.close(); });
    void this.players();
  }
  close(): void { this.end(); this.look.close(); if (this.dialog.open) this.dialog.close(); }
  /// The state has changed: an open dialog that shows it is drawn anew.
  follow(s: State): void { if (s.record) this.look.renew(s.record); if (this.dialog.open) this.again?.(s); }
  player(s: State): string { return s.player ? this.names.get(s.player) ?? s.player.replace('media_player.', '') : this.t('none'); }

  private end(): void { this.leave?.(); this.leave = this.again = null; this.asked++; }
  private show(title: string, ...kids: Kids): void {
    const shut = click(el('button', { class: 'shut', 'aria-label': this.t('close') }, '✕'), () => this.dialog.close());
    this.dialog.replaceChildren(el('header', {}, el('h2', {}, title), shut), ...kids.filter((k): k is Node | string => !!k));
    if (!this.dialog.open) { this.pressed = null; this.opened = performance.now(); this.dialog.showModal(); }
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
      el('div', { class: 'record' }, cover && click(el('button', { class: 'look', 'aria-label': this.t('look') }, el('img', { src: cover, alt: '' })), () => this.sleeve(r.pages.length ? r : { ...r, pages: [cover] })),
        el('div', {}, el('p', {}, r.artist), el('p', { class: 'dim' }, `${this.t('side')} ${LETTERS[s.side % 26]} · ${r.rpm > 40 ? 45 : '33⅓'} · ${clock(s.groove.secs)}`), r.dye && el('p', { class: 'dim' }, r.dye)), mark.root),
      el('div', { class: 'acts' }, (s.side ^ 1) < r.sides && click(el('button', {}, this.t('turn')), does('turn')), ...others.map((i) => click(el('button', {}, `${this.t('record')} ${i + 1}`), does('side', i * 2))),
        click(el('button', {}, this.t('off')), does('off')), kind_of(r.uri) === 'album' && click(el('button', {}, this.t('pressing')), () => this.versions(r.uri, r.name)), click(el('button', {}, this.t('imprint')), () => this.imprint(r.uri, s.side)), click(el('button', {}, this.t('colour')), () => this.dye()),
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
  /// Which picture is on the label of a side, or on the whole side of a picture disc.
  imprint(uri: string, side: number): void {
    const head = el('p', { class: 'dim', role: 'status' }, this.t('loading')), tabs = el('div', { class: 'acts' }), room = el('div', { class: 'acts' }), grid = el('div', { class: 'grid prints' }), source = el('p', { class: 'dim' });
    let got: Prints | null = null;
    const draw = (): void => {
      if (!got) return;
      const g = got, now = g.sides[side] ?? g.sides[side = 0];
      if (!now) return;
      head.textContent = g.short ? this.t('versions_short') : g.busy ? this.t('imprint_busy') : g.list.some((x) => x.from === 'archive' || x.from === 'discogs') ? '' : this.t('no_imprint');
      tabs.replaceChildren(...g.sides.map((_, i) => click(el('button', { 'aria-pressed': String(i === side) }, `${this.t('side')} ${LETTERS[i % 26]}`), () => { side = i; draw(); })));
      const disc = side >> 1, whole = !!g.whole[disc];
      room.replaceChildren(...([[false, 'in_middle'], [true, 'on_whole']] as const).map(([on, w]) => click(el('button', { 'aria-pressed': String(on === whole) }, this.t(w)), () => { g.whole[disc] = on; this.link.do('spread', { uri, disc, whole: on }); draw(); })));
      const pick = whole && now.pick === 'printed' ? '' : now.pick;
      const tile = (id: string, note: string, image: string | null): HTMLElement => click(el('button', { class: 'album', 'aria-current': String(id === pick) }, el('div', { class: 'pic' }, image ? el('img', { src: image, alt: '', loading: 'lazy' }) : el('div', { class: 'blank' })), el('span', {}, note)),
        () => { now.pick = id; this.link.do('imprint', { uri, side, pick: id }); draw(); });
      grid.replaceChildren(tile('', this.t('auto'), whole ? now.disc : now.auto), ...g.list.filter((x) => !whole || x.from !== 'printed').map((x) => tile(x.id, this.t(`f_${x.from}`), whole ? x.disc : x.image)));
      source.replaceChildren(...(g.list.some((x) => x.from === 'discogs') ? [el('a', { href: 'https://www.discogs.com', target: '_blank', rel: 'noopener' }, 'Data provided by Discogs')] : []));
    };
    this.end();
    const turn = this.asked;
    this.show(this.t('imprint'), head, tabs, room, grid, source);
    const come = (p: Prints): void => {
      if (turn !== this.asked) return;
      // what a hand has chosen meanwhile stays
      const was = got;
      if (was) { p.whole = was.whole; p.sides.forEach((x, i) => { x.pick = was.sides[i]?.pick ?? x.pick; }); }
      got = p;
      draw();
    };
    // what is known already comes at once, the catalogues take their time
    void this.link.prints(uri, true).then((p) => { if (!got) come(p); }, () => undefined);
    this.link.prints(uri).then(come, (e) => { if (turn === this.asked) head.textContent = e?.message ?? this.t('off_line'); });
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
  /// Tone, pitch, and what is heard of the groove itself. The player begins anew for it, so only a slider that is let go counts.
  tone(): void {
    const tongue = document.documentElement.lang || undefined, signed = (unit: string, digits = 0) => (v: number): string => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString(tongue, { maximumFractionDigits: digits })}${unit}`;
    const set = (name: keyof Tone, value: number | boolean): void => this.link.do('tone', { name, value });
    const side = (v: number): string => (v ? `${this.t(v < 0 ? 'left' : 'right')} ${Math.abs(v)}` : this.t('middle'));
    const dials = ([['bass', -10, 10, 1, signed(' dB')], ['treble', -10, 10, 1, signed(' dB')], ['balance', -100, 100, 5, side], ['pitch', -12, 12, 0.5, signed('', 1)], ['noise', 0, 100, 5, (v) => (v ? `${v} %` : this.t('t_off'))]] as [Exclude<keyof Tone, 'needle'>, number, number, number, (v: number) => string][])
      .map(([name, min, max, step, say]) => [name, dial(this.t(`t_${name}`), min, max, step, say, (v) => set(name, v))] as const);
    const needle = el('input', { type: 'checkbox' }), trouble = el('div', { class: 'trouble', role: 'status' }), roots = dials.map(([, d]) => d.root);
    needle.addEventListener('change', () => set('needle', needle.checked));
    let was: string | null = null;
    const draw = (s: State): void => {
      for (const [name, d] of dials) d.follow(s.tone[name]);
      needle.checked = s.tone.needle;
      if (s.trouble === was) return;
      was = s.trouble;
      trouble.hidden = !was;
      trouble.replaceChildren(...(was ? [el('span', {}, this.t(was as Word))] : []), ...(was === 'noise_method' ? [click(el('button', { class: 'main' }, this.t('allow_noise')), () => this.link.do('allow_noise'))] : []));
    };
    this.end();
    const s = this.link.state;
    if (!s) { this.say(this.t('off_line')); return; }
    this.show(this.t('tone'), trouble, ...roots.slice(0, 4), el('p', { class: 'dim' }, this.t('pitch_help')), el('h3', {}, this.t('groove')), roots[4], el('label', { class: 'only' }, needle, this.t('needle')),
      el('p', { class: 'dim' }, this.t('tone_help')), el('div', { class: 'acts' }, click(el('button', {}, this.t('reset')), () => { for (const [name, d] of dials) { d.follow(0, true); set(name, 0); } set('needle', false); })));
    draw(s);
    this.again = draw;
  }
  /// Which album in Music Assistant a record of the collection is. `found`: what a search for it has given, if there was one.
  match(s: Sleeve, found: Album[] | null): void {
    const field = el('input', { type: 'search', autocomplete: 'off', 'aria-label': this.t('find_album'), placeholder: this.t('find_album') }), head = el('p', { class: 'dim', role: 'status' }), grid = el('div', { class: 'grid' }), id = s.id!, both = `${s.artist} ${s.name}`;
    let wait = 0;
    const put = click(el('button', {}, this.t('no_match')), () => { void this.link.matched(id, '').catch(() => undefined); this.dialog.close(); });
    const draw = (list: Album[]): void => {
      head.textContent = list.length ? '' : this.t('nothing');
      grid.replaceChildren(...list.map((a) => click(el('button', { class: 'album', 'aria-current': String(a.uri === s.match) }, a.image ? el('img', { src: a.image, alt: '', loading: 'lazy' }) : el('div', { class: 'blank' }), el('b', {}, a.name), el('span', { class: 'dim' }, [a.artist, a.year].filter(Boolean).join(' · '))), () => {
        this.dialog.close();
        this.link.matched(id, a.uri).then(() => this.link.lay(id)).then(() => this.say(`${this.t('put_on')}: ${s.name}`), (e) => this.say(e?.message ?? this.t('off_line')));
      })));
    };
    const find = async (): Promise<void> => {
      const turn = ++this.asked;
      head.textContent = this.t('loading');
      let got = await this.link.search(field.value.trim(), 'album').catch(() => []);
      // files and the library often know only the title
      if (!got.length && field.value === both) got = await this.link.search(s.name, 'album').catch(() => []);
      if (turn === this.asked) draw(got);
    };
    field.addEventListener('input', () => { clearTimeout(wait); wait = window.setTimeout(() => void find(), 450); });
    field.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { clearTimeout(wait); void find(); } });
    this.end();
    field.value = both;
    const cover = s.small ?? s.pages[0];
    this.show(this.t('which'), el('div', { class: 'record' }, !!cover && el('img', { src: cover, alt: '' }), el('div', {}, el('b', {}, s.name), el('p', {}, s.artist), el('p', { class: 'dim' }, [s.year, s.note].filter(Boolean).join(' · ')))), el('p', { class: 'dim' }, this.t('which_help')), field, head, grid, el('div', { class: 'acts' }, put));
    if (found?.length) draw(found); else void find();
  }
  /// A sleeve on the whole screen: front, back, what else was in it.
  sleeve(s: Seen, at = 0): void { if (this.dialog.open) this.dialog.close(); void this.look.open(s, at); }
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
