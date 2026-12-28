// Two slow, dreamy, wandering friends who only follow the guide: they always finish, nobody breaks over and over in the same place, and they are never both told to wait for each other. ROOM=, SEED= first game, N= how many
import test from 'node:test';
import assert from 'node:assert/strict';
import { Follower, rng } from './follower.js';
import { makeSim } from './helpers.js';
const room = process.env.ROOM || 'laundry', from = +process.env.SEED || 0, how = { slow: .4, idle: .02, wander: .04 };
for (let s = from; s < from + (+process.env.N || 3); s++) test(`${room}, game ${s}`, async () => {
  Math.random = rng(s * 31 + 7); const sim = await makeSim({ room }), F = [0, 1].map((i) => new Follower(sim, i, false, how, s + i * 99)), died = [[], []]; let both = 0;
  while (!sim.S.done && sim.time < (room === 'living' ? 1300 : 1000)) { F.forEach((f, i) => { sim.players[i].in = f.think(1 / 60); }); sim.step();
    for (const e of sim.events) if (e.type === 'die') { const d = died[e.p]; d.push([sim.time, ...sim.players[e.p].pos]); const l = d.slice(-7); assert.ok(l.length < 7 || l[6][0] - l[0][0] > 26 || l.some((x) => Math.hypot(x[1] - l[6][1], x[3] - l[6][3]) > 3), `player ${e.p} breaks over and over at ${sim.players[e.p].pos.map((x) => x.toFixed(1))}, ${sim.time.toFixed(0)} s: "${F[e.p].guide.now.tip}" ${F[e.p].guide.now.goal}`); } sim.events.length = 0;
    both = F.every((f, i) => f.guide.now?.wait && f.guide.now.tip && sim.players[i].alive) ? both + 1 / 60 : 0; assert.ok(both < 25, `both are told to wait: "${F[0].guide.now.tip}" and "${F[1].guide.now.tip}"`); }
  assert.ok(sim.S.done, `never finished: "${F[0].guide.now.goal}"`);
});
