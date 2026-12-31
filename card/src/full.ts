/// Fills the whole screen with one element: by the browser, or, where that is not allowed (iPhone, the app) or something
/// already does so, laid over the page.
import { click, el, icon } from './dom';
import type { Word } from './words';

/// iPad and iPhone lay a key of their own over what fills the screen, and take strokes and pinches there for themselves.
const APPLE = navigator.maxTouchPoints > 1 && /apple/i.test(navigator.vendor);

export class Full {
  private static readonly open: Full[] = [];
  /// The key that begins and ends it.
  readonly key = click(el('button', { class: 'gear fill' }), () => void this.turn());
  private how: '' | 'screen' | 'page' = '';
  private held: HTMLElement | null = null;
  private home: Node | null = null;
  private readonly left = (): void => { if (this.how === 'screen' && (this.root.getRootNode() as ShadowRoot).fullscreenElement !== this.root) this.set(''); };
  private readonly typed = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || this.how !== 'page' || Full.open[Full.open.length - 1] !== this || (this.root.getRootNode() as ShadowRoot).querySelector('dialog[open]')) return;
    // one that lies below stays
    e.stopImmediatePropagation();
    this.set('');
  };

  /// `changed` is told when it begins and ends; `room` is what keeps its place in the page; `touched`: it needs all
  /// strokes for itself.
  constructor(readonly root: HTMLElement, private readonly t: (w: Word) => string, private readonly changed: (on: boolean) => void, private readonly room: () => HTMLElement | null = () => null, private readonly touched = false) {
    this.name();
    document.addEventListener('fullscreenchange', this.left);
    document.addEventListener('keydown', this.typed);
  }
  get on(): boolean { return !!this.how; }
  close(): void {
    document.removeEventListener('fullscreenchange', this.left);
    document.removeEventListener('keydown', this.typed);
    this.leave();
  }
  turn(): Promise<void> { if (this.how) { this.leave(); return Promise.resolve(); } return this.enter(); }
  async enter(): Promise<void> {
    if (this.how) return;
    // the page behind must not jump while the element is away
    this.held = this.room();
    if (this.held) this.held.style.minHeight = `${this.held.offsetHeight}px`;
    if (!(APPLE && this.touched) && document.fullscreenEnabled && !document.fullscreenElement) {
      try { await this.root.requestFullscreen({ navigationUI: 'hide' }); this.set('screen'); return; } catch { /* then over the page */ }
    }
    if (this.root.isConnected) this.set('page');
  }
  leave(): void {
    if (this.how === 'screen') void document.exitFullscreen().catch(() => undefined);
    this.set('');
  }
  private set(how: '' | 'screen' | 'page'): void {
    if (how === this.how) return;
    const was = this.how, r = this.root;
    this.how = how;
    if (how) Full.open.push(this); else Full.open.splice(Full.open.indexOf(this), 1);
    if (how === 'page') {
      // only what lies within the element that fills the screen can be touched
      const over = (r.getRootNode() as ShadowRoot).fullscreenElement;
      if (over && !over.contains(r)) { this.home = r.parentNode; over.append(r); }
      r.setAttribute('popover', 'manual');
      r.showPopover();
    } else if (was === 'page') {
      if (r.isConnected) r.hidePopover();
      r.removeAttribute('popover');
      if (r.isConnected) this.home?.appendChild(r);
      this.home = null;
    }
    r.classList.toggle('full', !!how);
    this.name();
    this.changed(!!how);
    if (!how && this.held) { this.held.style.minHeight = ''; this.held = null; }
  }
  private name(): void {
    const name = this.t(this.how ? 'small' : 'full');
    this.key.replaceChildren(icon(this.how ? 'close' : 'wide'));
    this.key.hidden = APPLE && this.how === 'screen';
    this.key.title = name;
    this.key.setAttribute('aria-label', name);
  }
}
