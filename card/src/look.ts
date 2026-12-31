/// One sleeve on the whole screen: a stroke to the side brings its next picture, two fingers or a double tap bring it nearer.
import { click, el, icon } from './dom';
import { Full } from './full';
import type { Word } from './words';

export interface Seen { uri: string; name: string; artist: string; pages: string[]; discogs?: string }

/// The room around a whole picture, and how much larger it can be made at least.
const EDGE = 8, MOST = 5;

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
  /// How much larger than the whole picture it is shown.
  private times = 1;
  private tapped = -1e9;
  private wait = 0;

  constructor(private readonly t: (w: Word) => string) {
    this.full = new Full(this.root, t, (on) => { if (!on) { this.seen = null; clearTimeout(this.wait); this.strip.replaceChildren(); } }, undefined, true);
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
    this.fingers();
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
    const now = s.pages.indexOf(page);
    this.at = now < 0 ? Math.min(this.at, s.pages.length - 1) : now;
    this.stay();
    this.tell();
  }

  private fill(s: Seen): void {
    // a copy: the list puts new pictures into the same sleeve
    this.seen = { ...s, pages: [...s.pages] };
    this.name.textContent = s.name;
    this.who.textContent = s.artist;
    this.from.hidden = !s.discogs;
    if (s.discogs) this.from.href = `https://www.discogs.com/release/${encodeURIComponent(s.discogs)}`;
    this.root.setAttribute('aria-label', s.name);
    this.strip.replaceChildren(...s.pages.map((src, i) => {
      const img = el('img', { src, alt: `${s.name}, ${this.t('picture')} ${i + 1}`, draggable: 'false' }), page = el('div', { class: 'page' }, img);
      img.addEventListener('error', () => img.replaceWith(el('p', { class: 'dim' }, this.t('no_picture'))), { once: true });
      return page;
    }));
  }
  /// The picture in sight, and how wide it is when all of it is seen.
  private sight(): { page: HTMLElement; img: HTMLImageElement; whole: number } | null {
    const page = this.strip.children[this.at] as HTMLElement | undefined, img = page?.querySelector('img');
    if (!page || !img?.naturalWidth) return null;
    return { page, img, whole: Math.min((page.clientWidth - 2 * EDGE) / img.naturalWidth, (page.clientHeight - 2 * EDGE) / img.naturalHeight) * img.naturalWidth };
  }
  /// Which place of the picture lies at (x, y) on the screen: 0 to 1.
  private spot(x: number, y: number): [number, number] {
    const g = this.sight()!, r = g.img.getBoundingClientRect(), k = Math.min(r.width / g.img.naturalWidth, r.height / g.img.naturalHeight);
    const part = (at: number, from: number, box: number, long: number): number => Math.min(1, Math.max(0, (at - from - box / 2) / (long * k) + 0.5));
    return [part(x, r.left, r.width, g.img.naturalWidth), part(y, r.top, r.height, g.img.naturalHeight)];
  }
  /// Makes the picture `times` as large as the whole one, and brings its place `on` to (x, y) on the screen.
  private zoom(times: number, on: [number, number], x: number, y: number): void {
    const g = this.sight();
    if (!g) return;
    this.times = Math.min(Math.max(MOST, (2 * g.img.naturalWidth) / g.whole), Math.max(1, times));
    g.page.classList.add('near');
    g.img.style.width = `${g.whole * this.times}px`;
    const r = g.img.getBoundingClientRect();
    g.page.scrollLeft += r.left + on[0] * r.width - x;
    g.page.scrollTop += r.top + on[1] * r.height - y;
  }
  private far(): void { this.times = 1; for (const p of this.strip.querySelectorAll('.near')) { p.classList.remove('near'); p.querySelector('img')?.style.removeProperty('width'); } }
  private twice(x: number, y: number): void { if (this.times > 1) this.far(); else if (this.sight()) this.zoom(2.5, this.spot(x, y), x, y); }
  /// Two fingers make the picture larger and smaller, two quick taps do it at once.
  private fingers(): void {
    const s = this.strip, mid = (e: TouchEvent): [number, number, number] => { const [a, b] = [e.touches[0], e.touches[1]]; return [(a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)]; };
    let grip: { on: [number, number]; long: number; times: number } | null = null, down: { x: number; y: number; t: number } | null = null, tap = { x: 0, y: 0, t: -1e9 };
    s.addEventListener('touchstart', (e) => {
      down = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp } : null;
      if (e.touches.length !== 2 || !this.sight()) { grip = null; return; }
      e.preventDefault();
      const [x, y, long] = mid(e);
      grip = { on: this.spot(x, y), long: Math.max(1, long), times: this.times };
      s.classList.add('held');
    }, { passive: false });
    s.addEventListener('touchmove', (e) => {
      if (down && Math.hypot(e.touches[0].clientX - down.x, e.touches[0].clientY - down.y) > 10) down = null;
      if (!grip || e.touches.length !== 2) return;
      if (e.cancelable) e.preventDefault();
      const [x, y, long] = mid(e);
      this.zoom((grip.times * long) / grip.long, grip.on, x, y);
    }, { passive: false });
    const up = (e: TouchEvent): void => {
      if (grip && e.touches.length < 2) { grip = null; s.classList.remove('held'); if (this.times < 1.06) this.far(); }
      if (!down || e.type === 'touchcancel' || e.touches.length) return;
      const { x, y, t } = down;
      down = null;
      if (e.timeStamp - t > 300) return;
      if (e.timeStamp - tap.t < 350 && Math.hypot(x - tap.x, y - tap.y) < 40) { tap.t = -1e9; this.tapped = e.timeStamp; this.twice(x, y); } else tap = { x, y, t: e.timeStamp };
    };
    s.addEventListener('touchend', up);
    s.addEventListener('touchcancel', up);
    // a mouse does it by two clicks, a touchpad by two fingers as well
    s.addEventListener('dblclick', (e) => { if (e.timeStamp - this.tapped > 700) this.twice(e.clientX, e.clientY); });
    s.addEventListener('wheel', (e) => {
      if (!e.ctrlKey || !this.sight()) return;
      e.preventDefault();
      this.zoom(this.times * Math.exp(-e.deltaY * 0.01), this.spot(e.clientX, e.clientY), e.clientX, e.clientY);
      if (this.times < 1.01) this.far();
    }, { passive: false });
    s.addEventListener('gesturestart', (e) => e.preventDefault());
  }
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
  /// The picture in sight comes as it was scanned, once it is looked at; the others need not be held that large.
  private sharpen(): void {
    clearTimeout(this.wait);
    const seen = this.seen, at = this.at;
    this.strip.querySelectorAll('img').forEach((img, i) => { const src = seen?.pages[i]; if (src && Math.abs(i - at) > 1 && img.dataset.full) { delete img.dataset.full; img.src = src; } });
    const img = this.strip.children[at]?.querySelector('img'), src = seen?.pages[at];
    if (!img || !src?.endsWith('#full') || img.dataset.full) return;
    this.wait = window.setTimeout(() => {
      const large = new Image();
      large.src = src.replace('#full', '?full');
      large.decode().then(() => { if (this.seen === seen && this.at === at && img.isConnected) { img.dataset.full = '1'; img.src = large.src; } }, () => undefined);
    }, 300);
  }
  private tell(): void {
    this.sharpen();
    const n = this.strip.children.length;
    this.count.textContent = `${this.at + 1} / ${n}`;
    this.before.disabled = !this.at;
    this.after.disabled = this.at >= n - 1;
    this.before.parentElement!.hidden = n < 2;
  }
}
