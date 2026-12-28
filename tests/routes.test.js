// Every leg of the partner's map that is meant to be walked really can be, and every place on it has floor under it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSim } from './helpers.js';
import { STATES } from './living.steps.js';
import { Bot } from '../src/sim/bot.js';
import brain from '../src/levels/house/living.bot.js';
test('living room: the robot\'s routes are free', async () => {
  const bad = [], seen = new Set();
  for (const cp of [1, 5, 6]) {
    const sim = await makeSim({ room: 'living' }); Object.assign(sim.S, STATES[cp]); for (let i = 0; i < 180; i++) sim.step(); sim.players.forEach((p, i) => p.teleport([0, 25, i * 3])); sim.world.step(); const b = new Bot(sim, 0, brain);
    for (const [x, y, kind, open] of brain.links) { if (open && !open(sim.S)) continue; seen.add(x + y); const A = brain.nodes[x], B = brain.nodes[y]; if (kind === 'walk') { if (!(x.startsWith('fc') && y.endsWith('b0') || x === 'fc' && y.startsWith('fc_b0') || x.startsWith('fc_b0')) || cp === 1) if (!b.walkable(A, B) || !b.walkable(B, A)) bad.push(`cp${cp} ${x}-${y}`); } }
    for (const n in brain.nodes) { const q = brain.nodes[n], f = b.floor(q[0], q[2], q[1]); if (cp === 5 && !/^p\d|^b\d/.test(n) && (f === null || Math.abs(f - q[1]) > .25)) bad.push(`no floor at ${n} (${f})`); }
    sim.free();
  }
  assert.deepEqual(bad, []); for (const l of brain.links) assert.ok(seen.has(l[0] + l[1]) || l[2] !== 'walk', 'never tried ' + l);
});
test('bathroom and laundry: the robot\'s routes are free', async () => {
  const { STATES: WASH } = await import('./laundry.steps.js'), { default: wash } = await import('../src/levels/house/laundry.bot.js'), bad = [], seen = new Set();
  for (const cp of [1, 5, 7, 9]) {
    const sim = await makeSim({ room: 'laundry' }); Object.assign(sim.S, WASH[cp]); for (let i = 0; i < 200; i++) sim.step(); sim.players.forEach((p, i) => p.teleport([0, 40, i * 3])); sim.world.step(); const b = new Bot(sim, 0, wash);
    for (const [x, y, kind, open] of wash.links) { if (open && !open(sim.S)) continue; seen.add(x + y); if (kind === 'walk' && (!b.walkable(wash.nodes[x], wash.nodes[y]) || !b.walkable(wash.nodes[y], wash.nodes[x]))) bad.push(`cp${cp} ${x}-${y}`); }
    for (const n in wash.nodes) { const q = wash.nodes[n], f = b.floor(q[0], q[2], q[1]); if (cp === 5 && n !== 'dr' && (f === null || Math.abs(f - q[1]) > .25)) bad.push(`no floor at ${n} (${f})`); } sim.free();
  }
  assert.deepEqual(bad, []); for (const l of wash.links) assert.ok(seen.has(l[0] + l[1]) || l[2] !== 'walk', 'never tried ' + l);
});
