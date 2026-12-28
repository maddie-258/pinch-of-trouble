// Two scripted friends play the whole bathroom and laundry with nothing but the keys a person has; then alone, leading and helping. N=0..4 plays only that one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stops, at } from './laundry.steps.js';
import { play } from './laundry.solo.js';
import { DRUM, DR, inDrum } from '../src/levels/house/laundry.js';
const only = (n) => process.env.N === undefined || +process.env.N === n;
if (only(0)) test('two friends get through the whole room, treasures included', async () => {
  const { sim, b } = await stops('done'); assert.equal(sim.S.done, 1); assert.deepEqual(['duck', 'radio'].map((k) => sim.S['art_' + k]), [1, 1]); assert.deepEqual(b.events.filter((e) => e[1] === 'die'), [], 'nobody had to start again');
});
[[0, 'lead'], [1, 'help'], [0, 'help'], [1, 'lead']].forEach(([me, role], i) => only(i + 1) && test(`alone as ${me ? 'Pepper' : 'Salt'}, ${role}ing: the computer partner does its half`, async () => {
  const { b, S } = await play(me, role); assert.equal(S.done, 1); assert.equal(b.ai.lostCount || 0, 0, 'it should not need rescuing'); assert.deepEqual(b.events.filter((e) => e[1] === 'die'), []);
}));
if (only(0)) test('nowhere in the turning drum can you simply stand still', async () => {
  for (const hits of [0, 1, 2]) for (let k = 0; k < 12; k++) { const { sim, b, S } = await at(8); Object.assign(S, { dr: 2, hits }); sim.h.t = 0; const a = k / 12 * 6.283; b.tick(100); const p = b.p(0); p.teleport([DRUM[0] + Math.sin(a) * (DR - .7), DRUM[1] - Math.cos(a) * (DR - .7), DRUM[2] + (k % 3 - 1) * 1.6]); let still = 0, worst = 0; for (let t = 0; t < 420; t++) { sim.h.t = 2; S.dr = 2; b.tick(); still = p.tumble > 0 ? 0 : still + 1; worst = Math.max(worst, still); assert.ok(inDrum(p.feet), 'left the drum at ' + p.pos); } assert.ok(worst < 300, `hits ${hits} from ${k}: stood for ${(worst / 60).toFixed(1)}s at ${p.pos}`); sim.free(); }
});
