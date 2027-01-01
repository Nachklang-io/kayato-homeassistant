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
  design: 'M12 3a9 9 0 0 0 0 18c1.4 0 2.2-.9 2.2-2 0-.6-.2-1-.6-1.500-.3-.4-.5-.8-.5-1.200 0-1 .8-1.700 1.800-1.700H17a4 4 0 0 0 4-4C21 6.200 17 3 12 3zM6.800 12.500a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zM9.800 8.300a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zM14.500 8.300a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zM17.500 12a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3z',
  again: 'M12 5a7 7 0 0 1 5.600 2.800V5h2v6.500h-6.500v-2h3.200A5 5 0 1 0 16.900 13h2.100A7 7 0 1 1 12 5z',
  v_stand: 'M6 4h12v1.600H6zM5 7h14v1.600H5zM4 10h16v10H4zM6 12v6h12v-6z', v_carousel: 'M8.500 5h7v13h-7zM2.500 7.500L7 6.500v10.500l-4.500-1zM21.500 7.500L17 6.500v10.500l4.500-1z', v_flow: 'M8 5h8v13H8zM5.200 6.500h1.600v10.500H5.200zM2.600 7.500h1.500v8.500H2.600zM17.200 6.500h1.600v10.500h-1.600zM19.900 7.500h1.500v8.500h-1.500z',
  tone: 'M5 4h2v4.5H5zM5 13.5h2V20H5zM3.5 9.5h5v3h-5zM11 4h2v9.5h-2zM11 18.5h2V20h-2zM9.5 14.5h5v3h-5zM17 4h2v2.5h-2zM17 11.5h2V20h-2zM15.5 7.5h5v3h-5z',
  play: 'M7 4.5v15l12-7.5z', stop: 'M6 6h12v12H6z', next: 'M5 5v14l10-7zM16.5 5h2.5v14h-2.5z', back: 'M19 5v14L9 12zM5 5h2.5v14H5z',
  lift: 'M12 4l6 7h-4v5h-4v-5H6zM5 18h14v2H5z', turn: 'M12 5a7 7 0 0 1 6.7 5H21l-3.6 4.4L13.8 10h2.7A5 5 0 0 0 8 8.9L6.6 7.4A7 7 0 0 1 12 5zM6.6 9.6L10.2 14H7.5a5 5 0 0 0 8.5 1.1l1.4 1.5A7 7 0 0 1 5.3 14H3z',
  lid: 'M4 17h16v2.5H4zM5 14.5L17.6 4.6l1.3 1.6-10.5 8.3z', off: 'M12 4l5.5 7H6.5zM5 13.5h14V16H5zM5 18h14v2H5z', gear: 'M10.4 3h3.2l.5 2.4 1.7.7 2-1.3 2.3 2.3-1.3 2 .7 1.7 2.4.5v3.2l-2.4.5-.7 1.7 1.3 2-2.3 2.3-2-1.3-1.7.7-.5 2.4h-3.2l-.5-2.4-1.7-.7-2 1.3-2.3-2.3 1.3-2-.7-1.7L2.1 14.5v-3.2l2.4-.5.7-1.7-1.3-2 2.3-2.3 2 1.3 1.7-.7zM12 9.3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  up: 'M4.5 15.500L6 17l6-6 6 6 1.5-1.5L12 8z', down: 'M4.500 8.500L6 7l6 6 6-6 1.500 1.500L12 16z', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM11 7.500h2v2h-2zM11 11h2v6h-2z',
  spin_hand: 'M12 2l3.500 4H13v5h5V8.500L22 12l-4 3.500V13h-5v5h2.500L12 22l-3.500-4H11v-5H6v2.500L2 12l4-3.500V11h5V6H8.500z',
  spin_left: 'M12 5c5.500 0 10 2.200 10 5.500 0 2.400-2.500 4.400-6 5.200v-2.100c2.400-.7 4-1.900 4-3.100C20 8.700 16.500 7 12 7s-8 1.700-8 3.500c0 1.500 2.500 2.900 6 3.300V11l5 4-5 4.500v-3.700C5.500 15.300 2 13.200 2 10.500 2 7.200 6.500 5 12 5z',
  spin_right: 'M12 5C6.500 5 2 7.200 2 10.500c0 2.400 2.500 4.400 6 5.200v-2.100c-2.400-.7-4-1.900-4-3.100C4 8.700 7.500 7 12 7s8 1.700 8 3.500c0 1.500-2.500 2.900-6 3.300V11l-5 4 5 4.500v-3.700c4.500-.5 8-2.600 8-5.300C22 7.200 17.500 5 12 5z',
  spin_chance: 'M4 4h16v16H4zM6 6v12h12V6zM8 8h2.500v2.500H8zM13.500 8H16v2.500h-2.500zM10.750 10.750h2.500v2.500h-2.500zM8 13.500h2.500V16H8zM13.500 13.500H16V16h-2.500z',
  picture: 'M3.500 5h17v14h-17zM5.500 7v8.200l4-4.200 4.500 4.800 2.500-2.300 2 1.700V7zM15.500 8.500a1.600 1.600 0 1 1 0 3.200 1.600 1.600 0 0 1 0-3.200z',
  left: 'M15.5 4.5L17 6l-6 6 6 6-1.5 1.5L8 12z', right: 'M8.5 4.5L7 6l6 6-6 6 1.5 1.5L16 12z',
  wide: 'M4 4h6.5v2.2H6.2v4.3H4zM20 20h-6.5v-2.2h4.3v-4.3H20zM13.5 4H20v6.5h-2.2V6.2h-4.3zM10.5 20H4v-6.5h2.2v4.3h4.3z', close: 'M5.6 4.2L12 10.6l6.4-6.4 1.4 1.4L13.4 12l6.4 6.4-1.4 1.4L12 13.4l-6.4 6.4-1.4-1.4L10.6 12 4.2 5.6z',
  heart: 'M12 20.6l-1.4-1.3C5.4 14.6 2.5 11.9 2.5 8.5A5 5 0 0 1 7.5 3.5c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1a5 5 0 0 1 5 5c0 3.4-2.9 6.1-8.1 10.8z',
  hollow: 'M12 20.6l-1.4-1.3C5.4 14.6 2.5 11.9 2.5 8.5A5 5 0 0 1 7.5 3.5c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1a5 5 0 0 1 5 5c0 3.4-2.9 6.1-8.1 10.8zM12 17.9c4.7-4.3 7.5-6.8 7.5-9.4a3 3 0 0 0-3-3c-1.5 0-3 1-3.5 2.4h-2C10.5 6.5 9 5.5 7.5 5.5a3 3 0 0 0-3 3c0 2.6 2.8 5.1 7.5 9.4z',
  speaker: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM14.5 8.5a5 5 0 0 1 0 7l-1-1a3.5 3.5 0 0 0 0-5zM17 6a8.5 8.5 0 0 1 0 12l-1-1a7 7 0 0 0 0-10z', search: 'M10.5 4a6.5 6.5 0 0 1 5.2 10.4l4.3 4.3-1.3 1.3-4.3-4.3A6.5 6.5 0 1 1 10.5 4zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z',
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
/// A heart that is full when `on`; it can be told anew what it is.
export function heart(names: [string, string], does: (on: boolean) => void): { root: HTMLButtonElement; set(on: boolean): void } {
  const root = el('button', { class: 'heart' });
  let is = false;
  const set = (on: boolean): void => {
    if (root.firstChild && on === is) return;
    is = on;
    root.replaceChildren(icon(on ? 'heart' : 'hollow'));
    root.setAttribute('aria-pressed', String(on));
    root.setAttribute('aria-label', names[on ? 1 : 0]);
    root.title = names[on ? 1 : 0];
  };
  root.addEventListener('click', (e) => { e.stopPropagation(); set(!is); does(is); });
  set(false);
  return { root, set };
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
/// A slider with its name and its figure. One that has a middle is filled from there. Only when it is let go something is `done`.
export function dial(name: string, min: number, max: number, step: number, say: (v: number) => string, done: (v: number) => void): { root: HTMLElement; follow(v: number, now?: boolean): void } {
  const input = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), 'aria-label': name }), figure = el('output', {});
  let held = 0;
  const paint = (): void => {
    const v = Number(input.value), at = (x: number): number => (100 * (x - min)) / (max - min), text = say(v);
    input.style.setProperty('--from', `${Math.min(at(v), at(0))}%`);
    input.style.setProperty('--at', `${Math.max(at(v), at(0))}%`);
    input.setAttribute('aria-valuetext', text);
    figure.textContent = text;
  };
  input.addEventListener('input', () => { held = Date.now(); paint(); });
  input.addEventListener('change', () => { held = Date.now(); done(Number(input.value)); });
  return { root: el('label', { class: 'dial' }, el('span', {}, name), input, figure), follow(v, now) { if (!now && Date.now() - held < 1200) return; held = 0; input.value = String(v); paint(); } };
}
/// Sends the newest value only, and not more often than `ms`.
export function calm<T>(ms: number, send: (v: T) => void): (v: T) => void {
  let wait = 0, next: { v: T } | null = null;
  const go = (): void => { wait = 0; if (next) { const { v } = next; next = null; send(v); wait = window.setTimeout(go, ms); } };
  return (v) => { next = { v }; if (!wait) go(); };
}
