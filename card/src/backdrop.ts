/// What stands behind the turntable on the whole screen: the rooms of the record stand, the record's cover, or a picture
/// of one's own. The turntable mirrors it.
import { file } from './base';
import { click, el, icon } from './dom';
import { bitmap, type Bitmap } from './label';
import type { Link, State } from './link';
import type { Word } from './words';

export const SCENES = ['plain', 'gold', 'shop', 'walnut', 'acrylic', 'cover', 'own'] as const;
export type Scene = (typeof SCENES)[number];
const NAMES: Record<Scene, Word> = { plain: 'b_plain', gold: 'd_gold', shop: 'd_shop', walnut: 'd_walnut', acrylic: 'd_acrylic', cover: 'b_cover', own: 'b_own' };
/// How light the picture is left, so that the turntable stands out.
const LIGHT: Record<Scene, number> = { plain: 1, gold: 0.95, shop: 0.8, walnut: 0.8, acrylic: 0.84, cover: 0.72, own: 0.85 };
/// Longest side of a picture of one's own.
const MOST = 2048;

export interface Choice { scene: Scene; soft_cover: boolean; soft_own: boolean }
export class Backdrop {
  readonly root = el('div', { class: 'backdrop' });
  /// The key that opens the choice, and the choice.
  readonly key: HTMLButtonElement;
  readonly panel = el('div', { class: 'scenes' });
  private readonly file = el('input', { type: 'file', accept: 'image/*', hidden: '' });
  private on = false;
  private shown = '';
  private drawn = '';
  private state: State | null = null;

  constructor(private readonly link: Link, private readonly t: (w: Word) => string, private choice: Choice, private readonly keep: (c: Choice) => void, private readonly mirror: (of: HTMLCanvasElement | null) => void, private readonly say: (text: string) => void) {
    if (!SCENES.includes(choice.scene)) choice.scene = 'gold';
    this.key = click(el('button', { class: 'gear scene-key', title: t('backdrop'), 'aria-label': t('backdrop'), 'aria-expanded': 'false' }, icon('picture')), () => this.open(this.panel.hidden));
    this.panel.hidden = this.key.hidden = this.root.hidden = true;
    this.file.addEventListener('change', () => { const f = this.file.files?.[0]; this.file.value = ''; if (f) void this.take(f); });
  }
  /// The whole screen has begun or ended.
  show(on: boolean): void { this.on = on; this.key.hidden = this.root.hidden = !on; if (!on) this.open(false); this.paint(); }
  open(on: boolean): void { this.panel.hidden = !on; this.key.setAttribute('aria-expanded', String(on)); this.fill(); }
  follow(s: State): void { this.state = s; this.paint(); this.fill(); }

  private cover(): string { const r = this.state?.record; return r ? (r.pages[0] ?? r.image ?? '') : ''; }
  private src(s: Scene): string { return s === 'plain' ? '' : s === 'cover' ? this.cover() : s === 'own' ? (this.state?.backdrop ?? '') : file(`${s}-stage.webp`); }
  private soft(): boolean { const c = this.choice; return c.scene === 'cover' ? c.soft_cover : c.scene === 'own' && c.soft_own; }
  private pick(more: Partial<Choice>): void { this.choice = { ...this.choice, ...more }; this.keep(this.choice); this.paint(); this.fill(); }

  /// The choice, drawn anew only when something in it has changed.
  private fill(): void {
    if (this.panel.hidden) return;
    const c = this.choice, soft = c.scene === 'cover' ? 'soft_cover' : 'soft_own', own = this.src('own'), key = JSON.stringify([c, own, this.cover()]);
    if (key === this.drawn) return;
    this.drawn = key;
    const tile = (s: Scene): HTMLElement => {
      const src = this.src(s);
      return click(el('button', { 'aria-pressed': String(s === c.scene) }, el('i', { style: src ? `background-image:url("${src}")` : undefined }, s === 'own' && !src && icon('picture')), el('span', {}, this.t(NAMES[s]))), () => { if (s === 'own' && !src) this.file.click(); else this.pick({ scene: s }); });
    };
    const box = el('input', { type: 'checkbox' });
    box.checked = c[soft];
    box.addEventListener('change', () => this.pick({ [soft]: box.checked }));
    this.panel.replaceChildren(el('div', {}, el('div', { class: 'tiles' }, ...SCENES.map(tile)),
      (c.scene === 'cover' || c.scene === 'own') && el('label', { class: 'only' }, box, this.t('b_soft')),
      c.scene === 'cover' && !this.cover() && el('p', {}, this.t('b_no_record')),
      el('div', { class: 'acts' }, click(el('button', {}, this.t(own ? 'b_other' : 'b_choose')), () => this.file.click()), !!own && click(el('button', {}, this.t('b_remove')), () => { void this.link.backdrop(null).catch((e) => this.say(e?.message ?? this.t('off_line'))); if (c.scene === 'own') this.pick({ scene: 'gold' }); })), this.file));
  }
  private async paint(): Promise<void> {
    const scene = this.choice.scene, src = this.on ? this.src(scene) : '', soft = this.soft(), key = src && JSON.stringify([src, soft, scene]);
    if (key === this.shown) return;
    this.shown = key;
    const from = src ? await bitmap(src).catch(() => null) : null;
    if (this.shown !== key) return;
    if (!from) { this.root.replaceChildren(); this.mirror(null); return; }
    const k = Math.min(1, MOST / Math.max(from.width, from.height)), c = soft ? blurred(from) : drawn(from, Math.round(from.width * k), Math.round(from.height * k));
    c.style.filter = `brightness(${LIGHT[scene]})`;
    this.root.replaceChildren(c);
    // it lies in the room as it fills the screen
    const w = this.root.clientWidth || 1, h = this.root.clientHeight || 1, m = drawn(c, 1024, 512, w / h);
    this.mirror(m);
  }
  private async take(f: File): Promise<void> {
    try {
      const url = URL.createObjectURL(f), img = new Image();
      let jpg = '';
      try {
        img.src = url;
        await img.decode();
        const k = Math.min(1, MOST / Math.max(img.naturalWidth, img.naturalHeight)), c = drawn(img, Math.max(1, Math.round(img.naturalWidth * k)), Math.max(1, Math.round(img.naturalHeight * k)));
        for (let q = 0.88; q > 0.3 && (!jpg || jpg.length > 2_400_000); q -= 0.14) jpg = c.toDataURL('image/jpeg', q).split(',')[1];
      } finally { URL.revokeObjectURL(url); }
      await this.link.backdrop(jpg);
      this.pick({ scene: 'own' });
    } catch (e) { this.say((e as { message?: string; code?: string })?.code ? (e as Error).message : this.t('no_picture')); }
  }
}
type Source = Bitmap | HTMLImageElement | HTMLCanvasElement;
/// Draws a picture `w` by `h`; cut to the middle part of the shape `ratio` when given.
function drawn(from: Source, w: number, h: number, ratio = 0): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, fw = from.width, fh = from.height, cw = ratio ? Math.min(fw, fh * ratio) : fw, ch = ratio ? Math.min(fh, fw / ratio) : fh;
  c.width = w;
  c.height = h;
  g.imageSmoothingQuality = 'high';
  g.fillStyle = '#111';
  g.fillRect(0, 0, w, h);
  g.drawImage(from, (fw - cw) / 2, (fh - ch) / 2, cw, ch, 0, 0, w, h);
  return c;
}
/// A soft picture without the browser's own filter, which Safari lacks here and which costs time in every picture:
/// halved down to a few points, each time meant with its neighbours, and up again.
function blurred(from: Source): HTMLCanvasElement {
  const ratio = from.width / from.height, size = (n: number): [number, number] => (ratio > 1 ? [n, Math.max(1, Math.round(n / ratio))] : [Math.max(1, Math.round(n * ratio)), n]);
  let c = drawn(from, ...size(512));
  for (const n of [256, 128, 64, 32]) c = drawn(c, ...size(n));
  for (const n of [64, 128, 256, 512]) {
    c = drawn(c, ...size(n));
    const soft = drawn(c, c.width, c.height), g = soft.getContext('2d')!, r = 2;
    let i = 1;
    for (const [x, y] of [[-r, 0], [r, 0], [0, -r], [0, r], [-r, -r], [r, r], [-r, r], [r, -r]]) { g.globalAlpha = 1 / ++i; g.drawImage(c, x, y); }
    c = soft;
  }
  return c;
}
