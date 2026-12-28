// Two computers with a bad connection, each with a player who only follows its own screen, play the bathroom and laundry part by part.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pair, LAUNDRY } from './badnet.js';
import { Follower } from './follower.js';
import { STATES } from './laundry.steps.js';
const only = process.env.PART?.split(',').map(Number);
for (const [cp, name, time] of [[0, 'soapy board', 60], [1, 'boat', 100], [2, 'mirror', 90], [3, 'bubble', 110], [5, 'washing lines', 130], [6, 'warm air', 100], [8, 'washing machine', 300]].filter(([c]) => !only || only.includes(c))) test(`laundry, bad connection: ${name}`, async () => {
  const w = await pair(LAUNDRY), G = [w.A, w.B], next = { 6: 7, 3: 4 }[cp] ?? cp + 1; for (const g of G) { Object.assign(g.sim.S, STATES[cp]); g.sim.level.fresh(g.sim); g.sim.players.forEach((p, i) => { p.checkpoint = cp; const c = g.sim.level.checkpoints[cp]; if (p.local) p.teleport([c.spawn[0] + (i ? .45 : -.45), c.spawn[1] + .56, c.spawn[2]], c.yaw); }); }
  w.run(1); const f = G.map((g, i) => new Follower(g.sim, i, false, { slow: .25 }, i + 3)), done = () => cp === 8 ? w.A.sim.S.done && w.B.sim.S.done : G.every((g) => g.sim.players[g === w.A ? 0 : 1].checkpoint >= next); let t = 0, turn = 0; const died = {};
  for (; t < time && !done(); t += .5) { w.run(.5, () => { Object.assign(w.inA, f[0].think(1 / 60)); Object.assign(w.inB, f[1].think(1 / 60)); }); if (w.A.sim.S.dr === 2) turn = Math.max(turn, Math.abs(w.A.sim.S.da - w.B.sim.S.da)); for (const g of G) for (const e of g.events.splice(0)) if (e.type === 'die' && e.p === (g === w.A ? 0 : 1)) died[e.why] = (died[e.why] || 0) + 1; if (process.env.TRACE === '2' && Math.floor(t) % 2 === 0) console.log('.', t, ['bub', 'bx', 'by', 'bz', 'pop', 'line', 'lv', 'dr', 'hits', 'slips'].map((k) => k + ' ' + (+w.A.sim.S[k]).toFixed(1)).join(' '), f[1].guide.now?.keys, G.map((g) => g.sim.players.map((p) => p.feet.map((v) => v.toFixed(1)).join()).join(' ')).join(' | ')); }
  const say = `${name}: ${t}s, restarts ${JSON.stringify(died)}, drum apart by ${turn.toFixed(2)}, S ${JSON.stringify(Object.fromEntries(['know', 'fr', 'bub', 'towel', 'flap', 'line', 'dr', 'hits', 'slips', 'out', 'done'].map((k) => [k, w.A.sim.S[k]])))}, tips "${f[0].guide.now?.tip}" / "${f[1].guide.now?.tip}", at ${G.map((g) => g.sim.players.map((p) => p.feet.map((v) => v.toFixed(1)).join()).join(' ')).join(' | ')}`; if (process.env.TRACE) console.log(say); assert.ok(done(), say);
});
