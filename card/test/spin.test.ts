import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cross, dot, sub, type V3 } from '../src/mesh';
import { Spin, turned, type Turned } from '../src/spin';
import { PT, WIDE, DEEP } from '../src/pl333';
import { ACROSS, beside, eye_up, frame, lens } from '../src/view';

const usual = { x: 100, y: 50, wide: 900 }, free = { x: 600, y: 400, size: 800 };
const run = (s: Spin, secs: number): void => { for (let t = 0; t < secs; t += 1 / 60) s.step(1 / 60); };
const straight = (t: Turned): void => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert.ok(Math.abs(dot(t[i], t[j]) - (i === j ? 1 : 0)) < 1e-6); assert.ok(dot(cross(t[0], t[1]), t[2]) > 0.999); };

test('it begins exactly at the usual view', () => {
  for (const lid of [0, 0.4, 1]) {
    const s = new Spin();
    s.begin();
    const a = s.lens(lid, 2, usual, free), f = frame(lid), b = lens(eye_up(lid), f), k = usual.wide / ACROSS;
    for (const w of ['eye', 'right', 'up', 'ahead'] as const) assert.ok(Math.hypot(...sub(a[w], b[w])) < 1e-6, w);
    assert.ok(Math.abs(a.k - PT * k * 2) < 1e-6 && Math.abs(a.cx - (usual.x + 450) * 2) < 1e-6 && Math.abs(a.cy - (usual.y + f.edge * k) * 2) < 1e-6);
  }
});
test('every corner stays in the picture however it lies', () => {
  const s = new Spin(() => 0.5);
  s.begin();
  run(s, 2);
  for (let n = 0; n < 200; n++) {
    s.turn = turned(s.turn, [Math.sin(n * 7), Math.cos(n * 3), Math.sin(n * 5)]);
    for (const lid of [0, 1]) {
      const l = s.lens(lid, 1, usual, free);
      for (const x of [0, WIDE]) for (const y of [0, -44]) for (const z of [0, DEEP]) {
        const r = sub([x, y, z], l.eye) as V3, q = (1500 / dot(r, l.ahead)) * l.k, px = l.cx + dot(r, l.right) * q, py = l.cy - dot(r, l.up) * q;
        assert.ok(px > 0 && px < 1200 && py > 0 && py < 800, `${px} ${py}`);
      }
    }
  }
  straight(s.turn);
});
test('left and right go round upright, as fast as asked, from any place', () => {
  for (const [mode, way] of [['left', -1], ['right', 1]] as const) {
    const s = new Spin();
    s.begin();
    s.mode = mode;
    s.tempo = 10;
    s.turn = [[1, 0, 0], [0, -1, 0], [0, 0, -1]];
    run(s, 9);
    assert.ok(s.turn[1][1] > 0.999);
    const was = s.turn[2];
    run(s, 1);
    const a = Math.atan2(cross(was, s.turn[2])[1], dot(was, s.turn[2]));
    assert.ok(Math.abs(a - way * (Math.PI / 3)) < 0.03, `${a}`);
    straight(s.turn);
  }
});
test('a stroke swings on and dies away; random never stands still; the end is straight', () => {
  const s = new Spin();
  s.begin();
  s.mode = 'hand';
  run(s, 1.5);
  assert.ok(s.still());
  s.held = true;
  for (let i = 0; i < 10; i++) s.drag(0.05, 0.02, 0, 1 / 60);
  assert.ok(Math.hypot(...s.pace) > 2);
  s.held = false;
  run(s, 1.5);
  assert.ok(Math.hypot(...s.pace) < 0.15);
  s.mode = 'chance';
  run(s, 20);
  straight(s.turn);
  assert.ok(Math.hypot(...s.pace) > 0.05);
  s.end();
  let jump = 0;
  while (s.active()) { const was = s.turn; s.step(1 / 60); jump = Math.max(jump, Math.acos(Math.min(1, (dot(was[0], s.turn[0]) + dot(was[1], s.turn[1]) + dot(was[2], s.turn[2]) - 1) / 2))); }
  assert.ok(jump < 0.3, `${jump}`);
});
test('beside the turntable is free', () => {
  for (const lid of [0, 1]) { const f = frame(lid); assert.ok(!beside(lid, f.w / 2, f.h / 2)); assert.ok(beside(lid, 20, f.h - 10)); }
});
