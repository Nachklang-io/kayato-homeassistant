/// What makes paper of a picture: its fine unevenness, and the colour of a sleeve's spine.

let sheet = '';
/// The unevenness of printed cardboard, as a CSS image that repeats.
export function paper(): string {
  if (sheet) return sheet;
  const W = 256, c = document.createElement('canvas');
  c.width = c.height = W;
  const g = c.getContext('2d')!, p = g.createImageData(W, W);
  let s = 5;
  const next = (): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let o = 0; o < p.data.length; o += 4) { const k = next() + next() - 1; p.data[o] = p.data[o + 1] = p.data[o + 2] = k > 0 ? 255 : 0; p.data[o + 3] = Math.abs(k) * (k > 0 ? 5 : 12); }
  g.putImageData(p, 0, 0);
  sheet = `url(${c.toDataURL('image/png')}) 0 0 / 128px`;
  return sheet;
}

const spines = new Map<string, string>();
/// The colour of the spine: what the left edge of the cover has, for the print goes around it.
export function spine(img: HTMLImageElement): string {
  const have = spines.get(img.src);
  if (have) return have;
  let out = '#4a4640';
  try {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 8;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0, img.naturalWidth * 0.12, img.naturalHeight, 0, 0, 8, 8);
    const d = g.getImageData(0, 0, 8, 8).data, sum = [0, 0, 0];
    for (let i = 0; i < d.length; i++) if (i % 4 < 3) sum[i % 4] += d[i];
    out = `rgb(${sum.map((x) => Math.round(x / 64)).join()})`;
  } catch { /* a picture that may not be read has a grey spine */ }
  spines.set(img.src, out);
  if (spines.size > 3000) spines.delete(spines.keys().next().value!);
  return out;
}
