/// One sleeve on the whole screen: a stroke to the side brings its next picture, a double tap brings it nearer.
import { click, el, icon } from './dom';
import { Full } from './full';
import type { Word } from './words';

export interface Seen { uri: string; name: string; artist: string; pages: string[]; discogs?: string }

export class Look {
  readonly root = el('div', { class: 'look-at', role: 'dialog', 'aria-modal': 'true' });
  private readonly full: Full;
  private readonly strip = el('div', { class: 'strip', tabindex: '0' });
  private readonly count = el('span', { class: 'count', 'aria-live': 'polite' });
  private readonly name = el('b');
  private readonly who = el('span', { class: 'dim' });
  private readonly from = el('a', { target: '_blank', rel: 'noopener' }, 'Data provided by Discogs');
  private readonly before: HTMLButtonElement;
  private readonly after: HTMLButtonElement;
  private readonly wide = new ResizeObserver(() => this.stay());
  private seen: Seen | null = null;
  private at = 0;
  /// Where the strip was sent; until it is there, what passes by does not count.
  private to = -1;

  constructor(private readonly t: (w: Word) => string) {
    this.full = new Full(this.root, t, (on) => { if (!on) { this.seen = null; this.strip.replaceChildren(); } });
    this.before = click(el('button', { class: 'gear step', 'aria-label': t('back'), title: t('back') }, icon('left')), () => this.go(this.at - 1));
    this.after = click(el('button', { class: 'gear step', 'aria-label': t('next'), title: t('next') }, icon('right')), () => this.go(this.at + 1));
    this.root.append(this.strip, this.full.key, el('div', { class: 'below' }, el('div', { class: 'who' }, this.name, this.who, this.from), el('div', { class: 'steps' }, this.before, this.count, this.after)));
    this.strip.addEventListener('scroll', () => this.passed(), { passive: true });
    this.root.addEventListener('keydown', (e) => {
      const to = { ArrowRight: this.at + 1, ArrowLeft: this.at - 1, Home: 0, End: this.strip.children.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      this.go(to);
    });
    // a stroke here is not meant for the dashboard behind
    for (const kind of ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'wheel']) this.root.addEventListener(kind, (e) => e.stopPropagation(), { passive: true });
    this.wide.observe(this.strip);
  }
  close(): void { this.wide.disconnect(); this.full.close(); }

  async open(s: Seen, at = 0): Promise<void> {
    if (!s.pages.length) return;
    this.fill(s);
    this.at = Math.min(at, s.pages.length - 1);
    await this.full.enter();
    this.stay();
    this.tell();
    this.strip.focus({ preventScroll: true });
  }
  /// More pictures of the same record have come.
  renew(s: Seen): void {
    if (!this.seen || this.seen.uri !== s.uri || !s.pages.length || JSON.stringify(this.seen.pages) === JSON.stringify(s.pages)) return;
    const page = this.seen.pages[this.at];
    this.fill(s);
    this.at = Math.max(0, s.pages.indexOf(page));
    this.stay();
    this.tell();
  }

  private fill(s: Seen): void {
    this.seen = s;
    this.name.textContent = s.name;
    this.who.textContent = s.artist;
    this.from.hidden = !s.discogs;
    if (s.discogs) this.from.href = `https://www.discogs.com/release/${encodeURIComponent(s.discogs)}`;
    this.root.setAttribute('aria-label', s.name);
    this.strip.replaceChildren(...s.pages.map((src, i) => {
      const img = el('img', { src, alt: `${s.name}, ${this.t('picture')} ${i + 1}`, draggable: 'false' }), page = el('div', { class: 'page' }, img);
      img.addEventListener('error', () => img.replaceWith(el('p', { class: 'dim' }, this.t('no_picture'))), { once: true });
      page.addEventListener('dblclick', (e) => this.near(page, img, e));
      return page;
    }));
  }
  /// Brings a picture near, at the place that was tapped, and back.
  private near(page: HTMLElement, img: HTMLImageElement, e: MouseEvent): void {
    if (page.classList.contains('near')) { this.far(); return; }
    if (!img.naturalWidth) return;
    const r = img.getBoundingClientRect(), k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k, w2 = Math.max(w * 2.5, r.width);
    const part = (at: number, mid: number, long: number): number => Math.min(1, Math.max(0, (at - mid) / long + 0.5)), x = part(e.clientX, r.left + r.width / 2, w), y = part(e.clientY, r.top + r.height / 2, h);
    page.classList.add('near');
    img.style.width = `${w2}px`;
    const p = page.getBoundingClientRect();
    page.scrollTo(x * w2 - (e.clientX - p.left), (y * w2 * h) / w - (e.clientY - p.top));
  }
  private far(): void { for (const p of this.strip.querySelectorAll('.near')) { p.classList.remove('near'); p.querySelector('img')?.style.removeProperty('width'); } }
  private go(i: number): void {
    if (i < 0 || i >= this.strip.children.length || i === this.at) return;
    this.far();
    this.at = this.to = i;
    this.tell();
    this.strip.scrollTo({ left: i * this.strip.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  /// The screen was turned or has another picture: the same one stays in sight.
  private stay(): void { this.far(); this.strip.scrollTo({ left: this.at * this.strip.clientWidth, behavior: 'instant' }); }
  private passed(): void {
    const w = this.strip.clientWidth, x = this.strip.scrollLeft / Math.max(1, w), i = Math.round(x);
    if (this.to >= 0) { if (Math.abs(x - this.to) < 0.02) this.to = -1; return; }
    if (i === this.at || !this.strip.children[i]) return;
    this.far();
    this.at = i;
    this.tell();
  }
  private tell(): void {
    const n = this.strip.children.length;
    this.count.textContent = `${this.at + 1} / ${n}`;
    this.before.disabled = !this.at;
    this.after.disabled = this.at >= n - 1;
    this.before.parentElement!.hidden = n < 2;
  }
}
