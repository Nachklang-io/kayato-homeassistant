/// Builds the cards into custom_components/kayato/frontend: one script, its pictures and the print's font.
import { build } from 'esbuild';
import { copyFile, mkdir, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const here = import.meta.dirname, to = join(here, '../custom_components/kayato/frontend');
await mkdir(to, { recursive: true });
const { version } = JSON.parse(await readFile(join(here, '../custom_components/kayato/manifest.json'), 'utf8'));
await build({
  entryPoints: [join(here, 'src/card.ts')], outfile: join(to, 'kayato-card.js'), bundle: true, format: 'esm', target: 'es2021', minify: true, loader: { '.css': 'text' }, legalComments: 'none',
  define: { VERSION: JSON.stringify(version) }, banner: { js: '/* KAYATO cards, MIT License. Source: card/src */' },
});
for (const [from, name] of [['badge-gold.png', 'badge.png'], ['sticker.png', 'sticker.png'], ['strip.png', 'strip.png'], ['Michroma.ttf', 'Michroma.ttf'], ['OFL.txt', 'OFL.txt']]) await copyFile(join(here, 'art', from), join(to, name));
for (const name of await readdir(join(here, 'art/rooms'))) await copyFile(join(here, 'art/rooms', name), join(to, name));
