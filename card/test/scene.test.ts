import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CRATE, EYES, GAP, LOOKS, SHELF, ROOMS, follow, luck, place, type Setting } from '../src/scene';

const ALL = Object.keys(EYES) as Setting[];

test('nothing jumps while leafing', () => {
  for (const at of ALL) for (let d = -4; d < 4; d += 0.01) {
    const a = place(at, d), b = place(at, d + 0.01);
    if (a.there + b.there === 0) continue;
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.05, `${at} ${d}`);
    assert.ok(Math.abs(a.turn - b.turn) < 3 && Math.abs(a.tilt - b.tilt) < 3, `${at} ${d}`);
  }
});
test('the front sleeve faces the eye', () => {
  for (const at of ALL) { const p = place(at, 0); assert.ok(Math.abs(p.x) < 0.01 && Math.abs(p.turn) < 1 && p.there === 1 && p.light >= 0.99, at); }
});
test('the crate holds all sleeves that are seen', () => {
  const last = place('crate', EYES.crate.seen[1]);
  assert.ok(-last.z < -CRATE.back && last.z === -EYES.crate.seen[1] * GAP.crate);
  // one that has fallen is gone before it would lie flat
  assert.equal(place('crate', -1).there, 0);
  assert.ok(place('crate', -1).tilt > -66);
});
test('on the shelf a sleeve passes above the ledge', () => {
  for (let d = 0; d < 1; d += 0.02) { const p = place('shelf', d); if (p.x - 0.5 * Math.cos((p.turn * Math.PI) / 180) < SHELF.ledge.half) assert.ok(p.y >= SHELF.ledge.high * 0.9, String(d)); }
});
test('it comes to rest where it is wanted, also with late pictures', () => {
  for (const dt of [1 / 120, 1 / 20, 0.1]) {
    let at = 0, v = 0, most = 0;
    for (let t = 0; t < 2; t += dt) { [at, v] = follow(at, 1, v, dt); most = Math.max(most, at); }
    assert.ok(Math.abs(at - 1) < 1e-3 && most > 1 && most < 1.1);
  }
});
test('luck is even and keeps', () => {
  const n = Array.from({ length: 500 }, (_, i) => luck(`discogs://release/${i}`));
  assert.ok(n.every((x) => x >= 0 && x < 1) && Math.abs(n.reduce((a, b) => a + b) / 500 - 0.5) < 0.06);
  assert.equal(luck('a'), luck('a'));
});
/// Contrast of two colours as the accessibility guidelines count it.
const contrast = (a: string, b: string): number => {
  const l = (h: string): number => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const [x, y] = [l(a), l(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
test('the text of every design can be read', () => {
  for (const [name, k] of Object.entries(LOOKS)) {
    assert.ok(contrast(k.ink, k.floor[1]) >= 7 && contrast(k.dim, k.floor[1]) >= 4.5 && contrast(k.ink, k.key) >= 4.5, `${name} ${contrast(k.ink, k.floor[1])} ${contrast(k.dim, k.floor[1])}`);
    for (const m of k.main) assert.ok(contrast(k.on_main, m) >= 4.5, `${name} ${m} ${contrast(k.on_main, m)}`);
  }
});
test('the pictures of the rooms were made for these eyes', () => {
  const made = JSON.parse(readFileSync(new URL('../../tools/stage/eyes.json', import.meta.url), 'utf8'));
  for (const at of ALL) {
    const { tall, ratio, ...eye } = made[at === 'crate' || at === 'shelf' ? at : 'stage'], { far, down, to, size, wide } = EYES[at];
    assert.deepEqual({ far, down, to }, eye, at);
    assert.deepEqual({ tall, ratio }, ROOMS[at === 'crate' || at === 'shelf' ? at : 'stage']);
    // the card is as high as wide at most, and the room reaches from its top to its bottom
    assert.ok(Math.max(1 / size, 0.99 / wide) <= tall, at);
  }
});
