import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Motion, REST } from '../src/motion';
import * as pl from '../src/pl333';
import { eye_up, frame, ground, spot } from '../src/view';

const until = (m: Motion, done: () => boolean, most = 30): number => { let t = 0; while (!done() && t < most) { m.step(1 / 60); t += 1 / 60; } return t; };

test('the arm needs as long as arm.py of the integration says', () => {
  const m = new Motion();
  m.record = 30;
  m.lead(0);
  assert.ok(Math.abs(until(m, () => m.down) - 2.6) < 0.06);
});
test('the arm reaches the last groove and goes home', () => {
  const m = new Motion();
  m.record = 30;
  assert.ok(Math.abs(pl.needle_radius(pl.yaw_for(57)) - 57) < 0.01);
  m.at = m.long - 1;
  m.lead(m.at);
  until(m, () => m.down);
  assert.ok(m.sec_at(m.yaw) > m.long - 10);
  m.go_home();
  until(m, () => m.still());
  assert.equal(m.yaw, REST);
});
test('a hand lets the needle down where it lets go, and catches the start of a title', () => {
  const m = new Motion();
  m.record = 30;
  m.starts = [2, 300, 700];
  m.take();
  m.pull(pl.yaw_for(m.radius_at(500)));
  until(m, () => false, 1);
  assert.ok(Math.abs(m.let_go()! - 500) < 1);
  m.take();
  m.pull(pl.yaw_for(m.radius_at(305)));
  assert.equal(m.let_go(), 300);
  m.take();
  m.pull(REST + 2);
  assert.equal(m.let_go(), null);
});
test('a place in the picture is found again on the model', () => {
  const f = frame(1), e = eye_up(1), [x, y] = spot(e, f, [200, pl.REC_Y, 100]), p = ground(e, f, x, y, pl.REC_Y);
  assert.ok(Math.hypot(p[0] - 200, p[2] - 100) < 0.01);
});
