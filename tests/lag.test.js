// The game over a bad connection. See badnet.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pair, dist, DINE } from './badnet.js';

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

const both = (w, S, a, b) => { for (const g of [w.A, w.B]) { Object.assign(g.sim.S, S); g.sim.players.forEach((p, i) => { p.checkpoint = 0; if (p.local) p.teleport(i ? b : a); p.pass = { left: true, flung: false, turn: 9, tray: g.sim.S.tray, bad: 0, swung: true, flew: true }; }); } };
test('dining room, bad connection: the knife throws the friend onto the cake stand', async () => {
  const w = await pair(DINE); both(w, { chair: 1, ramp: 1, rampK: 1 }, [12.4, 9.9, .1], [7, 8.2, 2.6]); w.run(1.2); const p = w.B.sim.players[1]; let top = 0;
  w.run(4, (t) => { if (process.env.TRACE && Math.round(t * 60) % 10 === 0) console.log(t.toFixed(2), w.A.sim.players.map((q) => q.feet.map((x) => x.toFixed(1)).join() + q.alive).join(' | '), w.B.sim.players[1].feet.map((x) => x.toFixed(1)).join(), w.A.sim.S.fling, w.B.sim.S.fling); const a = w.A.sim.players[0]; w.inA.mz = Math.max(-1, Math.min(1, (2.5 - a.feet[2]) * 1.1)); w.inA.jump = t < .4; if (p.grounded) top = Math.max(top, p.feet[1]); }); assert.ok(top > 12, 'landed on the stand, y ' + top.toFixed(2));
});
test('dining room, bad connection: both hang on to the napkin all the way across', async () => {
  const w = await pair(DINE); both(w, { chair: 1, ramp: 1, rampK: 1, fence: 1, fenceK: 1, draw: 1, drawK: 1 }, [-26.03, 9.95, -3.27], [-25.17, 9.95, -1.13]); w.run(1); w.inA.grab = w.inB.grab = true; let gap = 0, jump = 0, last = null;
  w.run(16, () => { const S = w.A.sim.S; for (const [i, g, inp] of [[0, w.A, w.inA], [1, w.B, w.inB]]) { const p = g.sim.players[i].pos, d = [2 - p[0], -18.2 - p[2]], l = Math.hypot(...d) || 1, on = g.sim.S.gs === 1; inp.mx = on ? d[0] / l : 0; inp.mz = on ? d[1] / l : 0; } if (S.gs === 1) { gap = Math.max(gap, dist(w.B.sim.players[0].pos, w.B.sim.players[1].pos)); const q = w.B.sim.players[1].pos; if (process.env.TRACE && last && dist(q, last) > .15) console.log('jerk', q.map((x) => x.toFixed(2)).join(), last.map((x) => x.toFixed(2)).join(), S.gx.toFixed(2), S.gy.toFixed(2), S.gz.toFixed(2), w.B.sim.S.gs); if (last && S.gy < 9.6 && S.gx > -24) jump = Math.max(jump, dist(q, last)); last = q; } });
  assert.equal(w.A.sim.S.gs, 2, 'they landed on the sideboard'); assert.ok(gap < 3.6, 'they stay together, ' + gap.toFixed(2)); assert.ok(jump < .3, 'no jerks, ' + jump.toFixed(2)); for (const g of [w.A, w.B]) for (const p of g.sim.players) assert.ok(p.feet[1] > 5.5, 'nobody fell off, y ' + p.feet[1].toFixed(1));
});
test('dining room, bad connection: riding the lantern together', async () => {
  const w = await pair(DINE); both(w, { chair: 1, ramp: 1, rampK: 1, fence: 1, fenceK: 1, draw: 1, drawK: 1, gs: 2 }, [16.7, 7.1, -17.6], [19.1, 7.1, -17.6]); w.run(1); const y = () => w.A.sim.movers.lantern.pos[1];
  w.run(14, () => { const S = w.A.sim.S, d = 15.5 - y(); w.inB.aim = [-1, .3, 0]; w.inA.aim = [1, .3, 0]; const want = Math.max(-.6, Math.min(.8, d * .3)); w.inB.spray = !S.dock && w.B.sim.S.heat < want - .12; w.inA.spray = !S.dock && S.heat > want + .12; });
  assert.ok(w.A.sim.S.dock, 'it docked at the cabinet, y ' + y().toFixed(2)); for (const g of [w.A, w.B]) for (const p of g.sim.players) assert.ok(p.feet[1] > 14, 'still aboard, y ' + p.feet[1].toFixed(1));
});
