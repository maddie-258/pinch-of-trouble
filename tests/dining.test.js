// The whole dining room, played by two scripted shakers with ordinary inputs, artifacts included.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSim, Bots } from './helpers.js';
import { T, BAR, SIDE, CAB, lampPos, handleAt, corner, liftY, LANTERN, ringPos, onLamp } from '../src/levels/house/dining.js';
test('two shakers can finish the whole dining room with ordinary inputs and collect every artifact', async () => {
  const sim = await makeSim({ room: 'dining' }), b = new Bots(sim), S = sim.S, c = b.cmd, log = (x) => process.env.TRACE && console.log(sim.time.toFixed(1), x, b.p(0).feet.map((v) => v.toFixed(1)).join(), b.p(1).feet.map((v) => v.toFixed(1)).join()); b.tick(30);
  // 1. chair, boost, ramp
  b.go(0, 16.8, -1.6); b.go(1, 16.8, 1.6); b.until(() => { for (const k of [0, 1]) { c[k].grab = true; const h = handleAt(S, k); b.steer(k, h[0] + .65, h[2]); } return S.chair >= 1; }, 9, 'chair'); b.stop(0); b.stop(1); log('chair out');
  for (const k of [0, 1]) { b.go(k, 18.2, 7); b.jumpTo(k, 18.2, 4.9); b.jumpTo(k, 18.2, 3.3); b.jumpTo(k, 18, 1.2 - k * .2); b.go(k, 16.6 + k * 1.2, .6); } log('on the seat');
  b.boost(0, 1, 13.2, T, .6); log('up'); b.go(1, 11.4, -2.9); b.until(() => S.rampK >= 1, 4, 'ramp'); b.go(0, 18.8, -1.4); b.go(0, 13, -1.4); log('ramp');
  // 2. seesaw
  b.go(0, 7, .9); b.go(0, 7, 2.6); b.go(1, 10.2, 1.7); b.jumpTo(1, 10.2, .2); b.jumpTo(1, 12.4, .1); log('plates'); b.jumpTo(1, 12.3, 2.6); b.until(() => b.p(0).grounded && S.fence, 4, 'fling'); log('stand'); b.until(() => S.fenceK >= 1, 4, 'card'); b.go(0, 5, -1); log('down');
  // 3. flower door, one after the other
  const ride = (r, s, x) => { b.go(r, x * 5, 0); b.go(s, x * 5.2, 1.6); b.go(r, x * 1.7, 0); b.until(() => { b.face(s, [0, T + 1.1, 0]); c[s].spray = true; const f = b.p(r).feet; return Math.sign(f[0]) !== x && Math.abs(f[2]) < .25; }, 12, 'tray'); b.stop(s); b.tick(40); b.go(r, -x * 5.2, 0); log('across ' + r); };
  ride(0, 1, 1); b.go(1, 5.2, 0); b.go(1, 1.7, 0); b.go(0, -5.2, 1.6); b.until(() => { b.face(0, [0, T + 1.1, 0]); c[0].spray = true; const f = b.p(1).feet; return f[0] < 0 && Math.abs(f[2]) < .25; }, 12, 'tray 2'); b.stop(0); b.tick(40); b.go(1, -5.2, 0); log('both left');
  b.go(0, -9.4, 1.8); b.go(1, -9.8, 2.6); b.boost(0, 1, -10.6, T + 3.45, 3.3); assert.ok(S.art_compass); b.go(1, -9, 1); log('compass');
  // 4. lamp
  b.go(0, -13.2, 1.6); b.go(1, -13.3, 0); b.jumpTo(1, ...((l) => [l[0], l[2]])(lampPos(S.lx))); assert.ok(onLamp(S, b.p(1).feet), 'on the lamp');
  b.until(() => { b.face(0, lampPos(S.lx)); c[0].spray = true; const l = lampPos(S.lx); b.steer(1, l[0] - .7, 0); return S.lx < -3; }, 25, 'swing'); b.stop(0); b.jumpTo(1, -25, 0); log('bar'); b.go(1, -26.1, 1.1); b.until(() => S.drawK >= 1, 5, 'bridge'); b.go(0, -13, 3); b.go(0, -25, 3, { hop: false }); log('both at the bar');
  // 5. glide
  for (const k of [0, 1]) { const q = corner(S, k); b.go(k, q[0], q[2]); } let n = 0;
  b.until(() => { n++; for (const k of [0, 1]) { c[k].grab = true; const f = b.p(k).pos, d = [1 - f[0], -18 - f[2]], l = Math.hypot(...d); if (S.gs === 1) { c[k].mx = d[0] / l; c[k].mz = d[1] / l; } } return S.gs === 2; }, 15, 'glide'); b.stop(0); b.stop(1); b.tick(60); log('sideboard');
  b.go(0, 8, -17.2); b.go(1, 9.2, -17.1); b.boost(0, 1, 10.4, SIDE + 3.55, -18.6); assert.ok(S.art_shell); b.go(1, 10.4, -17); log('shell');
  // 6. lantern
  b.go(1, 15, -17.6); b.go(1, 16.8, -17.6); b.go(0, 15, -17); b.go(0, 17.9, -16.4); b.go(0, 19, -17.4); log('aboard');
  b.until(() => { const y = liftY(S), fl = [LANTERN[0], y + 1.1, LANTERN[1]]; b.face(0, fl); b.face(1, fl); const left = CAB - y, want = Math.max(-1, Math.min(.8, left * .35)); c[1].spray = S.heat < want - .08; c[0].spray = S.heat > want + .08; return S.dock; }, 30, 'lantern'); b.stop(0); b.stop(1); log('docked');
  b.go(0, 21.5, -17); b.go(1, 17.9, -16.4); b.go(1, 21.5, -16); b.go(0, 24.2, -17.4); b.go(1, 25.3, -18); b.boost(0, 1, 26.8, CAB + 3.5, -18.8); assert.ok(S.art_camera); b.go(1, 25, -16); log('camera');
  // 7. slide and out
  b.until(() => S.runK >= 1, 5, 'runner'); for (const k of [0, 1]) { b.go(k, 24, -14.8); let top = 0; const t0 = sim.time; b.until(() => { const f = b.p(k).feet; top = Math.max(top, b.p(k).vel[2]); b.steer(k, 24, 12); return f[2] > 10 && f[1] < .3; }, 12, 'slide'); b.stop(k); log(`slid in ${(sim.time - t0).toFixed(1)} s, top speed ${top.toFixed(1)}`); }
  b.go(0, 23.6, 18.9); b.go(1, 25, 18.9); b.until(() => S.done, 3, 'out'); assert.ok(!b.events.some((e) => e[1] === 'die'), JSON.stringify(b.events.filter((e) => e[1] === 'die')));
});
