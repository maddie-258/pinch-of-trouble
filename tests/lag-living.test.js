// Two computers with a bad connection, each with a player who only follows its own screen, play the living room part by part.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pair, LIVING } from './badnet.js';
import { Follower } from './follower.js';
import { STATES } from './living.steps.js';
const only = process.env.PART?.split(',').map(Number);
for (const [cp, name, time] of [[0, 'footstool', 90], [1, 'trolley', 110], [2, 'mirrors', 60], [3, 'record player', 150], [4, 'bookshelf', 100], [5, 'mobile', 90], [7, 'vacuum', 330]].filter(([c]) => !only || only.includes(c))) test(`living room, bad connection: ${name}`, async () => {
  const w = await pair(LIVING), G = [w.A, w.B], next = cp === 5 ? 7 : cp + 1; for (const g of G) { Object.assign(g.sim.S, STATES[cp]); g.sim.level.fresh(g.sim); g.sim.players.forEach((p, i) => { p.checkpoint = cp; const c = g.sim.level.checkpoints[cp]; if (p.local) p.teleport([c.spawn[0] + (i ? .45 : -.45), c.spawn[1] + .56, c.spawn[2]], c.yaw); }); }
  w.run(1); const f = G.map((g, i) => new Follower(g.sim, i, false, { slow: .25 }, i + 3)), done = () => cp === 7 ? w.A.sim.S.done && w.B.sim.S.done : G.every((g) => g.sim.players[g === w.A ? 0 : 1].checkpoint >= next); let t = 0; const died = {};
  for (; t < time && !done(); t += .5) { w.run(.5, () => { Object.assign(w.inA, f[0].think(1 / 60)); Object.assign(w.inB, f[1].think(1 / 60)); }); for (const g of G) for (const e of g.events.splice(0)) if (e.type === 'die' && e.p === (g === w.A ? 0 : 1)) died[e.why] = (died[e.why] || 0) + 1; }
  const gap = Math.hypot(...w.A.sim.players[1].pos.map((v, i) => v - w.B.sim.players[1].pos[i])), say = `${name}: ${t}s, restarts ${JSON.stringify(died)}, S ${JSON.stringify(Object.fromEntries(['blanket', 'auto', 'lid', 'trk', 'lk', 'over', 'gone', 'hits', 'bn', 'done'].map((k) => [k, w.A.sim.S[k]])))}, tips "${f[0].guide.now?.tip}" / "${f[1].guide.now?.tip}", at ${G.map((g) => g.sim.players.map((p) => p.feet.map((v) => v.toFixed(1)).join()).join(' ')).join(' | ')}`; if (process.env.TRACE) console.log(say, 'gap', gap.toFixed(2)); assert.ok(done(), say);
});
