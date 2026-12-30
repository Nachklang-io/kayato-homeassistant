/// Builds the card into custom_components/kayato/frontend: one script and its pictures.
///   node build.mjs            everything
///   node build.mjs --script   the script only
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const here = import.meta.dirname, to = join(here, '../custom_components/kayato/frontend');
await mkdir(to, { recursive: true });
const { version } = JSON.parse(await readFile(join(here, '../custom_components/kayato/manifest.json'), 'utf8'));
await build({
  entryPoints: [join(here, 'src/card.ts')], outfile: join(to, 'kayato-card.js'), bundle: true, format: 'esm', target: 'es2021', minify: true, loader: { '.css': 'text' }, legalComments: 'none',
  define: { VERSION: JSON.stringify(version) }, banner: { js: '/* KAYATO card, MIT License. Source: card/src */' },
});

if (!process.argv.includes('--script')) {
  const { chromium } = await import('playwright');
  const script = await build({ entryPoints: [join(here, 'face/paint.ts')], bundle: true, format: 'esm', write: false });
  const fonts = [['Print', 'Michroma'], ['Model', 'Marcellus'], ['Script', 'PinyonScript'], ['Symbols', 'KayatoSymbols']].map(([n, f]) => `@font-face{font-family:${n};src:url(/art/${f}.ttf)}`).join('');
  const types = { '.png': 'image/png', '.ttf': 'font/ttf' };
  const server = createServer(async (q, r) => {
    if (q.url === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end(`<!doctype html><style>${fonts}</style>`);
    if (q.url === '/paint.js') return r.writeHead(200, { 'content-type': 'text/javascript' }).end(script.outputFiles[0].text);
    try { r.writeHead(200, { 'content-type': types[extname(q.url)] }).end(await readFile(join(here, 'art', q.url.replace('/art/', '')))); } catch { r.writeHead(404).end(); }
  }).listen(0, '127.0.0.1');
  await new Promise((done) => server.once('listening', done));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const webp = await page.evaluate(async () => {
    const { face } = await import('/paint.js');
    return (await face(2)).toDataURL('image/webp', 0.92).split(',')[1];
  });
  await writeFile(join(to, 'a676.webp'), Buffer.from(webp, 'base64'));
  // the small pictures on the turntable, as they are
  for (const [from, name] of [['badge-gold.png', 'badge.png'], ['sticker.png', 'sticker.png'], ['strip.png', 'strip.png']]) await copyFile(join(here, 'art', from), join(to, name));
  await browser.close();
  server.close();
}
