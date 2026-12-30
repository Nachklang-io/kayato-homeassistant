/// Small helps for making elements.
export type Kids = (Node | string | null | false | undefined)[];
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, of: Partial<Record<string, string | undefined>> = {}, ...kids: Kids): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(of)) if (v !== undefined) e.setAttribute(k, v);
  e.append(...kids.filter((k): k is Node | string => !!k));
  return e;
}
export const click = <T extends HTMLElement>(e: T, does: () => void): T => { e.addEventListener('click', does); return e; };
export const clock = (secs: number): string => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`;
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const PATHS = {
  play: 'M7 4.5v15l12-7.5z', stop: 'M6 6h12v12H6z', next: 'M5 5v14l10-7zM16.5 5h2.5v14h-2.5z', back: 'M19 5v14L9 12zM5 5h2.5v14H5z',
  lift: 'M12 4l6 7h-4v5h-4v-5H6zM5 18h14v2H5z', turn: 'M12 5a7 7 0 0 1 6.7 5H21l-3.6 4.4L13.8 10h2.7A5 5 0 0 0 8 8.9L6.6 7.4A7 7 0 0 1 12 5zM6.6 9.6L10.2 14H7.5a5 5 0 0 0 8.5 1.1l1.4 1.5A7 7 0 0 1 5.3 14H3z',
  lid: 'M4 17h16v2.5H4zM5 14.5L17.6 4.6l1.3 1.6-10.5 8.3z', off: 'M12 4l5.5 7H6.500zM5 13.500h14V16H5zM5 18h14v2H5z', gear: 'M10.4 3h3.2l.5 2.4 1.7.7 2-1.3 2.3 2.3-1.3 2 .7 1.7 2.4.5v3.200l-2.4.5-.7 1.7 1.3 2-2.3 2.3-2-1.3-1.7.7-.5 2.400h-3.200l-.5-2.4-1.7-.7-2 1.3-2.3-2.3 1.3-2-.7-1.700L2.1 14.500v-3.200l2.4-.5.7-1.7-1.3-2 2.3-2.3 2 1.3 1.7-.7zM12 9.300a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  speaker: 'M4 9.500h3.500L12 5.500v13l-4.5-4H4zM14.5 8.500a5 5 0 0 1 0 7l-1-1a3.5 3.5 0 0 0 0-5zM17 6a8.5 8.5 0 0 1 0 12l-1-1a7 7 0 0 0 0-10z', search: 'M10.5 4a6.5 6.5 0 0 1 5.2 10.400l4.3 4.3-1.3 1.3-4.3-4.300A6.5 6.5 0 1 1 10.5 4zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z',
};
export function icon(name: keyof typeof PATHS): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', PATHS[name]);
  p.setAttribute('fill-rule', 'evenodd');
  s.append(p);
  return s;
}
/// A slider that Home Assistant's state follows without fighting with the finger. `done` when it is let go.
export function slider(name: string, moved: (v: number) => void, done: (v: number) => void): { root: HTMLInputElement; follow(v: number, max: number): void } {
  const root = el('input', { type: 'range', min: '0', max: '100', step: '1', 'aria-label': name });
  let held = 0;
  const paint = (): void => root.style.setProperty('--at', `${(100 * Number(root.value)) / Number(root.max || 100)}%`);
  root.addEventListener('input', () => { held = Date.now(); paint(); moved(Number(root.value)); });
  root.addEventListener('change', () => { held = Date.now(); done(Number(root.value)); });
  return { root, follow(v, max) { if (Date.now() - held < 1200) return; root.max = String(max); root.value = String(v); paint(); } };
}
/// Sends the newest value only, and not more often than `ms`.
export function calm<T>(ms: number, send: (v: T) => void): (v: T) => void {
  let wait = 0, next: { v: T } | null = null;
  const go = (): void => { wait = 0; if (next) { const { v } = next; next = null; send(v); wait = window.setTimeout(go, ms); } };
  return (v) => { next = { v }; if (!wait) go(); };
}
