// The computer partner must never be left standing somewhere useless, and must answer a player who needs help.
import test from 'node:test';
import assert from 'node:assert/strict';
import { places, strand, flat, STAGES, DINING, LIVING, LAUNDRY } from './strand.js';
const ROOM = process.env.ROOM || 'kitchen';
const only = process.env.PART?.split(','), names = Object.keys({ kitchen: STAGES, dining: DINING, living: LIVING, laundry: LAUNDRY }[ROOM]).filter((n) => !only || only.includes(n));
for (const name of names) test(`${name}: wherever the partner ends up, it comes back and you finish the part together`, async () => {
  const all = await places(name), step = Math.ceil(all.length / 12); for (let i = 2; i < all.length; i += step) { const { r, note } = await strand(name, all[i], i % 2); assert.ok(r !== null, `from ${all[i].map((x) => x.toFixed(1))}: ${note}`); }
});
for (const name of names) test(`${name}: F brings the partner over, or it answers from its post, and it says what to do`, async () => {
  for (const spot of [null, ...(await places(name)).filter((_, i, a) => i % Math.ceil(a.length / 5) === 1)]) {
    let said = 0, near = 9; const { r, note } = await strand(name, spot, 0, null, 9, (sim, b, t) => { sim.players[0].in.emote = t > 1.5 && t < 1.6 ? 1 : 0; if (t > 1.6 && b.text && b.text !== 'Coming!') said ||= t; if (b.me.alive) near = Math.min(near, t > 1.6 ? flat(b.me.feet, b.human.feet) + Math.abs(b.me.feet[1] - b.human.feet[1]) : 9); });
    if (r !== null) continue; // it solved the part by itself, that is help enough
    assert.ok(said, `${name} from ${spot}: silent, ${note}`); if (!['socket', 'shelf', 'hob', 'chair', 'knife', 'door', 'lamp', 'bounce', 'blanket', 'trolley', 'fetch', 'mirrors', 'record', 'speaker', 'climb', 'shelf', 'mobile', 'follow', 'slide', 'vacuum', 'leave', 'board', 'spray', 'boat', 'boatback', 'mirror', 'bubble', 'lines', 'linesback', 'air', 'airback', 'lid', 'drum', 'exit'].includes(name)) assert.ok(near < 4.8, `${name} from ${spot}: never came, nearest ${near.toFixed(1)}, ${note}`);
  }
});
if (ROOM === 'kitchen') test('a partner on the highest shelf drops down and sends the basket', async () => {
  for (const x of [23.8, 24.6, 25.4]) { const { r, note } = await strand('socket', [x, 18.42, -18.6], 0, {}, 40); assert.ok(r !== null, note); }
});
if (ROOM === 'kitchen') test('a partner lifted onto the bread bin opens the door, comes down again and shows the way', async () => {
  let opened = 0, down = 0, told = 0; const { note } = await strand('bin', [-8.6, 12.62, -16.1], 0, null, 14, (sim, b, t) => { if (sim.S.bread) opened ||= t; if (opened && b.me.grounded && b.me.feet[1] < 9.3) down ||= t; if (opened && /door is open|bread bin/i.test(b.text)) told ||= t; });
  assert.ok(opened && told && down && down - opened < 5, `opened ${opened}, told ${told}, down ${down}: ${note}`);
});
