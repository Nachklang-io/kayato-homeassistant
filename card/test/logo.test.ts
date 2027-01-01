import assert from 'node:assert/strict';
import { test } from 'node:test';
import { printed } from '../src/logo';

/// Bars as letters: each with an outline of its own colour when given; `ground` fills the rest.
function bars(fill: number[], outline: number[] | null, ground: number[] | null): Uint8ClampedArray {
  const d = new Uint8ClampedArray(400 * 60 * 4);
  for (let y = 0; y < 60; y++) for (let x = 0; x < 400; x++) {
    const inside = (m: number): boolean => x >= 20 - m && x < 380 + m && x % 20 >= 4 - m && x % 20 < 16 + m && y >= 15 - m && y < 45 + m;
    const c = inside(0) ? fill : outline && inside(4) ? outline : ground;
    if (c) d.set([...c, 255], (y * 400 + x) * 4);
  }
  return d;
}
const at = (d: Uint8ClampedArray, x: number, y: number): number => d[(y * 400 + x) * 4 + 3];
test('a logo keeps its letters on the strip, with an outline or on a ground too', () => {
  for (const [name, d] of [['plain', bars([255, 255, 255], null, null)], ['outline', bars([255, 255, 255], [0, 0, 0], null)], ['light outline', bars([10, 20, 30], [255, 255, 255], null)], ['ground', bars([10, 20, 30], null, [255, 255, 255])]] as const) {
    printed(d, 400, 60);
    assert.ok(at(d, 110, 30) > 240, `${name}: letter`);
    assert.ok(at(d, 100, 30) < 10, `${name}: between two letters`);
  }
});
