// Two copies of the game joined by a deliberately bad connection: 90 to 150 ms late, 10% of updates lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { readFileSync } from 'node:fs';
import { Game } from '../src/game.js';
import kitchen from '../src/levels/house/kitchen.js';
import { emptyInput } from '../src/sim/player.js';
const geo = JSON.parse(readFileSync(new URL('../src/levels/house/kitchen.geo.json', import.meta.url)));
let clock = 1000; Object.defineProperty(globalThis, 'performance', { value: { now: () => clock }, configurable: true });
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

class BadNet {
  constructor(isHost) { this.isHost = isHost; this.up = true; this.h = { msg: [], fast: [] }; this.q = []; this.n = 0; this.seen = 0; }
  on(t, f) { this.h[t]?.push(f); return this; }
  send(m) { const o = this.other, at = Math.max((o.lastR || 0), clock + 90 + rnd() * 60); o.lastR = at; o.q.push({ at, t: 'msg', m: JSON.stringify(m) }); }
  sendFast(m) { m.n = ++this.n; if (rnd() < .1) return; this.other.q.push({ at: clock + 90 + rnd() * 60, t: 'fast', m: JSON.stringify(m) }); }
  pump() { const due = this.q.filter((x) => x.at <= clock).sort((a, b) => a.at - b.at); this.q = this.q.filter((x) => x.at > clock); for (const x of due) { const m = JSON.parse(x.m); if (x.t === 'fast') { if (m.n <= this.seen) continue; this.seen = m.n; } this.h[x.t].forEach((f) => f(m)); } }
}
async function pair() {
  await RAPIER.init(); const a = new BadNet(true), b = new BadNet(false); a.other = b; b.other = a;
  const A = new Game({ R: RAPIER, room: { id: "kitchen", level: kitchen, geo }, quiet: true, net: a, me: 0 }), B = new Game({ R: RAPIER, room: { id: "kitchen", level: kitchen, geo }, quiet: true, net: b, me: 1 }); A.running = B.running = true;
  const inA = emptyInput(), inB = emptyInput();
  return { A, B, inA, inB, run(s, fn) { for (let i = 0; i < s * 60; i++) { clock += 1000 / 60; a.pump(); b.pump(); fn?.(i / 60); A.update(1 / 60, inA); B.update(1 / 60, inB); } } };
}
const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));

test('on a bad connection the friend moves smoothly and both sides agree', async () => {
  const w = await pair(); w.run(1); let worst = 0, last = null;
  w.run(2.8, (t) => { w.inB.mz = Math.floor(t / .35) % 2 ? -.8 : .8; const p = w.A.sim.players[1].pos; if (last && t > .3) worst = Math.max(worst, dist(p, last)); last = p; });
  w.inB.mz = 0; w.run(1); assert.ok(worst < .3, 'largest single-frame jump ' + worst); assert.ok(dist(w.A.sim.players[1].pos, w.B.sim.players[1].pos) < .06, 'rest positions match');
});
test('a boost across a bad connection still lifts the friend onto the bread bin', async () => {
  const w = await pair(); w.A.sim.players[0].teleport([-11.4, 9.6, -16.6]); w.B.sim.players[1].teleport([-10.7, 9.6, -16.9]); w.run(1);
  const p = w.B.sim.players[1]; let up = false;
  w.run(5, () => { w.inA.spray = !p.grounded || !up; w.inA.aim = [1, .2, 0]; if (p.feet[1] > 12.9) up = true; w.inB.mx = up && p.feet[0] < -8.5 ? 1 : 0; if (up && p.feet[0] > -9.4) w.inA.spray = false; });
  assert.ok(p.feet[1] > 12.3, 'stands on top, y ' + p.feet[1].toFixed(2));
});
test('the friend can carry fruit even though the host owns the physics', async () => {
  const w = await pair(); for (const g of [w.A, w.B]) Object.assign(g.sim.S, { hood: 1, hoodDone: 1 }); w.A.sim.players[0].teleport([-8, 9.8, 5]); w.B.sim.players[1].teleport([6.4, 9.8, 1.5]); w.run(1);
  const p = w.B.sim.players[1], hostApple = w.A.sim.prop('apple1'), mine = w.B.sim.prop('apple1'); let gap = 0;
  w.inB.grab = true; w.run(1, () => { w.inB.mx = -.5; }); assert.equal(p.held, 'apple1');
  w.run(4, () => { w.inB.mx = p.pos[0] > -2 ? -.8 : 0; w.inB.jump = p.pos[0] < 1.4 && p.pos[0] > -1.2; gap = Math.max(gap, dist(p.pos, mine.pos)); }); w.inB.grab = false; w.inB.mx = 0; w.run(2);
  assert.ok(gap < 2.6, 'apple stays in reach, ' + gap.toFixed(2)); assert.ok(dist(hostApple.pos, mine.pos) < .25, 'both see the apple in one place'); assert.ok(hostApple.pos[0] < 1.5, 'it was carried, x ' + hostApple.pos[0].toFixed(2));
});
