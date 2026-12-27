import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './solo.js';

test('playing alone as Pepper, holding pads and boosting: the computer partner does its half of the whole kitchen', async () => {
  const { b, S } = await play(1, 'help'); assert.equal(S.done, 1); assert.equal(b.ai.lostCount || 0, 0, 'it should not need rescuing');
  assert.equal(b.events.filter((e) => e[1] === 'die').length, 0, 'nobody should break: ' + JSON.stringify(b.events.filter((e) => e[1] === 'die')));
});
