/// <kayato-control-card>: everything that a hand can do at the turntable, as large keys for a dashboard.
import { Card, file } from './base';
import { LETTERS, calm, click, clock, el, heart, icon, slider } from './dom';
import { sample } from './ink';
import type { Link, State } from './link';
import type { Windows } from './windows';
import type { Word } from './words';

interface Config { type: string; logo?: boolean; volume?: boolean; keys?: boolean }

export class Controls extends Card<Config> {
  private parts: Record<string, HTMLElement> = {};
  private level = slider('', () => undefined, () => undefined);
  private tick = 0;
  private mark!: ReturnType<typeof heart>;
  /// Second of the side that a finger holds on the groove.
  private held: number | null = null;

  static getStubConfig(): object { return {}; }
  static getConfigForm(): object { return { schema: ['logo', 'keys', 'volume'].map((name) => ({ name, default: true, selector: { boolean: {} } })) }; }
  getCardSize(): number { return 5; }
  override getGridOptions(): object { return { columns: 12, min_columns: 6 }; }

  protected open(link: Link, windows: Windows): HTMLElement {
    const p = this.parts = {} as Record<string, HTMLElement>, c = this.config;
    const key = (id: string, sign: Parameters<typeof icon>[0] | null, name: Word, does: () => void, lamp = false): HTMLElement => p[id] = click(el('button', { class: `key ${id}`, 'aria-label': this.t(name), title: this.t(name) }, lamp && el('i', { class: 'lamp' }), sign && icon(sign), el('span', {}, this.t(name))), does);
    const s = (): State | null => link.state;
    this.mark = windows.heart((on) => { const r = s()?.record; if (r) link.favor(r.uri, on); });
    const send = calm<number>(150, (v) => link.do('volume', v / 100));
    this.level = slider(this.t('volume'), send, send);
    p.logo = el('img', { class: 'logo', alt: 'KAYATO' });
    p.disc = click(el('button', { class: 'disc', 'aria-label': this.t('menu'), title: this.t('menu') }, el('div', { class: 'vinyl' }, el('img', { alt: '' }))), () => windows.menu());
    p.title = el('b', {});
    p.who = el('span', {});
    p.side = el('span', { class: 'print' });
    p.where = click(el('button', { class: 'where', title: this.t('player') }, icon('speaker'), el('span', {})), () => void windows.speakers());
    p.groove = this.groove(link);
    p.now = el('span', {});
    p.end = el('span', {});
    this.tick = window.setInterval(() => this.needle(), 500);
    return el('div', { class: 'panel' },
      c.logo !== false && el('div', { class: 'head' }, p.logo, el('span', { class: 'print' }, 'PL-333'), click(el('button', { class: 'gear', 'aria-label': this.t('settings'), title: this.t('settings') }, icon('gear')), () => windows.settings())),
      el('div', { class: 'now' }, p.disc, click(el('button', { class: 'words' }, p.title, p.who, p.side), () => windows.menu()), this.mark.root, key('choose', 'search', 'choose_short', () => windows.choose(false))),
      el('div', { class: 'track' }, p.now, p.groove, p.end),
      el('div', { class: 'keys first' }, key('back', 'back', 'previous', () => link.do('step', -1)), key('start', 'play', 'start', () => link.do('start'), true), key('next', 'next', 'next', () => link.do('step', 1)), key('cue', 'lift', 'lift', () => link.do('cue', !s()?.cue_up), true)),
      c.keys !== false && el('div', { class: 'keys' }, key('slow', null, 'speed_33', () => link.do('fast', false), true), key('fast', null, 'speed_45', () => link.do('fast', true), true), key('turn', 'turn', 'turn', () => link.do('turn')), key('lid', 'lid', 'lid', () => link.do('lid', !s()?.lid), true), key('off', 'off', 'off', () => link.do('off')), key('favorites', 'heart', 'favorites', () => windows.choose(true)), key('tone', 'tone', 'tone', () => windows.tone(), true)),
      c.volume !== false && el('div', { class: 'out' }, p.where, el('label', { class: 'level' }, this.level.root), p.level = el('output', { class: 'print' })));
  }
  protected override shut(): void { clearInterval(this.tick); this.held = null; }

  /// The side as a groove: the needle on it can be led to another place.
  private groove(link: Link): HTMLElement {
    const g = el('div', { class: 'groove', role: 'slider', tabindex: '0', 'aria-label': this.t('tonearm'), 'aria-valuemin': '0' }, el('div', { class: 'line' }), el('i', { class: 'needle' }), el('span', { class: 'hint' }));
    const at = (e: PointerEvent): number => { const r = g.getBoundingClientRect(), long = link.state?.groove?.secs ?? 0; return Math.min(1, Math.max(0, (e.clientX - r.left - 10) / Math.max(1, r.width - 20))) * long; };
    // near the start of a title the arm catches there
    const caught = (sec: number): number => { const side = link.state?.groove; return side?.cuts.find((c, i) => i > 0 && Math.abs(c.at - sec) < side.secs * 0.015)?.at ?? sec; };
    g.addEventListener('pointerdown', (e) => { if (!link.state?.groove || e.button) return; g.setPointerCapture(e.pointerId); this.held = caught(at(e)); this.needle(); });
    g.addEventListener('pointermove', (e) => { if (this.held !== null) { this.held = caught(at(e)); this.needle(); } });
    g.addEventListener('pointerup', () => { if (this.held !== null) link.do('title', this.held < 2 ? 0 : this.held); this.held = null; });
    g.addEventListener('pointercancel', () => { this.held = null; this.needle(); });
    g.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); link.do('step', e.key === 'ArrowRight' ? 1 : -1); } });
    return g;
  }
  private needle(): void {
    const s = this.link?.state, g = this.parts.groove;
    if (!g || !s) return;
    const side = s.groove, off = !side || (s.phase !== 'play' && s.phase !== 'lead' && s.phase !== 'hand' && this.held === null), at = this.held ?? (off ? 0 : this.link!.place());
    g.classList.toggle('off', off);
    g.classList.toggle('held', this.held !== null);
    g.style.setProperty('--at', String(side ? Math.min(1, at / side.secs) : 0));
    this.parts.now.textContent = side ? clock(at) : '–:––';
    this.parts.end.textContent = side ? clock(side.secs) : '–:––';
    g.setAttribute('aria-valuemax', String(Math.round(side?.secs ?? 0)));
    g.setAttribute('aria-valuenow', String(Math.round(at)));
    if (this.held !== null && side) { const i = side.cuts.reduce((n, c, k) => (c.at <= this.held! + 0.01 ? k : n), 0); g.querySelector('.hint')!.textContent = `${i + 1}  ${side.cuts[i].title}`; }
  }
  protected show(s: State): void {
    const p = this.parts, r = s.record, cut = s.phase === 'play' || s.phase === 'lead' ? s.groove?.cuts[s.cut] : null, on = (id: string, x: boolean): void => { p[id]?.classList.toggle('on', x); if (id !== 'back') p[id]?.setAttribute('aria-pressed', String(x)); };
    const started = s.phase === 'lead' || s.phase === 'play' || s.phase === 'hand' || (s.motor && s.phase === 'rest'), src = s.logo ?? file('badge.png');
    if (p.logo.getAttribute('src') !== src) p.logo.setAttribute('src', src);
    p.title.textContent = cut?.title ?? r?.name ?? this.t('no_record');
    p.who.textContent = r ? (cut ? `${r.artist} · ${r.name}` : r.artist) : this.t('choose');
    p.side.textContent = r ? `${this.t('side')} ${LETTERS[s.side % 26]} · ${r.rpm > 40 ? '45' : '33⅓'}` : '';
    this.mark.root.hidden = !r;
    this.mark.set(!!r?.favorite);
    // the small record has its label and its colour
    const img = p.disc.querySelector('img')!, vinyl = p.disc.querySelector<HTMLElement>('.vinyl')!, face = r?.ink?.look === 'picture' ? r.ink.faces?.[s.side % 2] : null, label = face ?? r?.labels[s.side % 2] ?? r?.pages[0] ?? r?.image ?? '';
    p.disc.classList.toggle('empty', !r);
    vinyl.classList.toggle('picture', !!face);
    vinyl.classList.toggle('single', r?.size === 17);
    vinyl.classList.toggle('turns', s.motor);
    vinyl.style.animationDuration = s.fast ? '1.333s' : '1.8s';
    vinyl.style.setProperty('--ink', r?.ink && !face ? sample(r.ink) : '#0c0c0d');
    if (img.getAttribute('src') !== label) { if (label) img.setAttribute('src', label); else img.removeAttribute('src'); }
    // where the titles begin
    const line = p.groove.querySelector('.line')!, marks = JSON.stringify(s.groove?.cuts.map((c) => c.at));
    if ((line as HTMLElement).dataset.marks !== marks) { (line as HTMLElement).dataset.marks = marks ?? ''; line.replaceChildren(...(s.groove?.cuts.slice(1).map((c) => { const i = el('i'); i.style.left = `${(100 * c.at) / s.groove!.secs}%`; return i; }) ?? [])); }
    on('start', started);
    p.start.querySelector('svg')!.replaceWith(icon(started ? 'stop' : 'play'));
    p.start.querySelector('span')!.textContent = this.t(started ? 'stop' : 'start');
    on('cue', s.cue_up);
    on('slow', !s.fast);
    on('fast', s.fast);
    on('lid', s.lid);
    on('tone', Object.values(s.tone).some(Boolean));
    for (const id of ['back', 'next', 'turn', 'off', 'start']) if (p[id]) (p[id] as HTMLButtonElement).disabled = !r && !(id === 'start' && started);
    if (r && p.turn) (p.turn as HTMLButtonElement).disabled = (s.side ^ 1) >= r.sides;
    p.where.querySelector('span')!.textContent = this.windows!.player(s);
    this.level.follow(Math.round(s.volume * 100), Math.round(s.limit * 100));
    if (p.level) p.level.textContent = String(Math.round(s.volume * 100));
    this.needle();
  }
}
