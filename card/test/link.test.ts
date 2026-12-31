import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Link, type Hass, type State } from '../src/link';

test('news that comes after a card was put away is dropped', () => {
  let send: (s: State) => void = () => undefined, got = 0;
  const connection = { subscribeMessage: (f: (s: State) => void) => { send = f; return Promise.resolve(() => Promise.resolve()); }, sendMessagePromise: () => Promise.resolve() };
  const link = new Link({ connection } as unknown as Hass, () => { got++; }, () => undefined);
  send({ now: 1 } as State);
  link.close();
  send({ now: 2 } as State);
  assert.equal(got, 1);
});
