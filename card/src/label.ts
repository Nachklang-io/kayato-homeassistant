/// Pictures for the model: the record's label, made from its cover.
export type Bitmap = ImageBitmap;

export async function bitmap(url: string): Promise<Bitmap> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status}`);
  return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

/// A label with the cover on it, the side and the speed. With `print` also the album's name.
export function label(cover: Bitmap | null, side: string, rpm: number, name: string, artist: string, print: boolean): HTMLCanvasElement {
  const n = 768, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  if (cover) {
    const q = Math.min(cover.width, cover.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(cover, (cover.width - q) / 2, (cover.height - q) / 2, q, q, 0, 0, n, n);
  } else {
    let h = 0;
    for (const x of name) h = (h * 31 + x.charCodeAt(0)) % 360;
    g.fillStyle = `hsl(${h} 45% 28%)`;
    g.fillRect(0, 0, n, n);
  }
  const band = (y: number, text: string, size: number): void => {
    // the line has to stay within the round label
    g.font = `600 ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    const room = 2 * Math.sqrt(Math.max(0, (n * 0.47) ** 2 - (Math.abs(y - n / 2) + size) ** 2)) - size * 1.6;
    let t = text;
    while (t.length > 4 && g.measureText(t).width > room) t = `${t.replace(/…$/, '').slice(0, -1)}…`;
    const w = g.measureText(t).width + size * 1.2;
    g.fillStyle = 'rgba(0,0,0,.62)';
    g.beginPath();
    g.roundRect((n - w) / 2, y - size * 0.75, w, size * 1.5, size * 0.3);
    g.fill();
    g.fillStyle = '#f2ead8';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(t, n / 2, y + size * 0.04);
  };
  if (print) { band(n * 0.24, name, 38); band(n * 0.33, artist, 30); }
  band(n * 0.79, `SIDE ${side}  ·  ${rpm > 40 ? '45' : '33⅓'} RPM`, 30);
  return c;
}
