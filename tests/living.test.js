// Two scripted friends play the whole living room with nothing but the keys a person has.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stops } from './living.steps.js';

test('two friends get through the whole room, treasures included', async () => {
  const { sim, b } = await stops('done'); assert.equal(sim.S.done, 1); assert.deepEqual(['ukulele', 'cassette', 'clock'].map((k) => sim.S['art_' + k]), [1, 1, 1]);
  assert.deepEqual(b.events.filter((e) => e[1] === 'die'), [], 'nobody had to start again');
});
