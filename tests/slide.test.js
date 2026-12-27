// The long cloth slide: whatever moment and place you start from, the rings may bump you but never fling or break you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSim, Bots } from './helpers.js';
import { CAB } from '../src/levels/house/dining.js';
test('bumping into the rings on the slide never flings or breaks a shaker', async () => {
  const sim = await makeSim({ room: 'dining' }), b = new Bots(sim), S = sim.S; Object.assign(S, { chair: 1, ramp: 1, rampK: 1, fence: 1, fenceK: 1, draw: 1, drawK: 1, gs: 2, dock: 1, lift: .72, run: 1, runK: 1 }); b.tick(30); const bad = []; let slow = 0, bumps = 0;
  for (let n = 0; n < 60; n++) {
    const x = 22.6 + (n * .37 % 2.8), aim = 22.4 + (n * .61 % 3.2), from = b.events.length; b.stop(0); b.stop(1); for (const k of [0, 1]) { b.p(k).checkpoint = 5; b.p(k).teleport([k ? 48 - x : x, CAB + .55, -15 - k * .8]); } b.tick(10 + n * 7 % 50);
    const t0 = sim.time, home = [0, 0], high = [0, 0], left = [0, 0]; b.tick(1);
    while (sim.time - t0 < 14 && !(home[0] && home[1])) { for (const k of [0, 1]) { const p = b.p(k), f = p.feet; b.steer(k, k ? 48 - aim : aim, 12); if (f[2] > -13.5 && f[2] < 8) high[k] = Math.max(high[k], f[1] - CAB * (1 - (f[2] + 14) / 22)); if (f[2] > 9 && f[1] < .5) home[k] ||= sim.time - t0; if (f[1] < .5 && f[2] < 6) left[k] = 1; } b.tick(1); }
    const died = b.events.slice(from).filter((e) => e[1] === 'die'); bumps += b.events.slice(from).filter((e) => e[1] === 'hurt').length; slow = Math.max(slow, ...home); if (died.length || Math.max(...high) > 3.4 /* higher above the cloth than an ordinary jump from it */ || !home[0] || !home[1] || left[0] || left[1]) bad.push([n, home.map((v) => +v.toFixed(1)), high.map((v) => +v.toFixed(1)), left, died.length]);
  }
  console.log(`120 slides, ${bumps} bumps, slowest ${slow.toFixed(1)} s`); assert.equal(bad.length, 0, `${bad.length} of 60: ` + JSON.stringify(bad.slice(0, 6)));
});
