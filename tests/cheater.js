// A pretend cheater. It tries hard to get past each puzzle without solving it, alone or lifted by a partner.
import { makeSim, Bots } from './helpers.js';
import { rng } from './follower.js';
const A = { bread: 1, breadDoor: 1 }, B = { ...A, board: 1, boardOut: 1 }, D = { ...B, iceGone: 1, ice: 0 }, E = { ...D, hobOff: 1 }, G = { ...E, onShelf: 1, both_up: 1 }, H = { ...G, hood: 1, hoodDone: 1 };
const W = (f) => f[2] < -12.9; // on the worktop side
/** state, checkpoint, where to start, where to run to, and what counts as having skipped it */
export const GATES = {
  bin: { set: {}, cp: 1, from: [-11.6, 9, -16], to: [-4.8, 9, -16.5], past: (f, S) => W(f) && f[0] > -6 && f[1] > 8.5 && !S.bread },
  sink: { set: A, cp: 2, from: [-5.2, 9, -16.5], to: [5, 9, -16], past: (f, S) => W(f) && f[0] > 3.7 && f[1] > 8.5 && !S.boardOut },
  sinkSoap: { set: A, cp: 2, from: [-.5, 13.2, -19.2], to: [5, 9, -18.5], past: (f, S) => W(f) && f[0] > 3.7 && f[1] > 8.5 && !S.boardOut },
  ice: { set: B, cp: 3, from: [5.2, 9, -15.5], to: [10.2, 9, -15.5], past: (f, S) => W(f) && f[0] > 9.7 && f[1] > 8.5 && f[1] < 13 && !S.iceGone },
  hob: { set: D, cp: 4, from: [10.2, 9, -16.5], to: [21.3, 9, -16.5], past: (f, S) => W(f) && f[0] > 20.1 && f[1] > 8.5 && !S.hobOff },
  sockets: { set: E, cp: 5, from: [21.4, 9, -15.4], to: [23.5, 14.7, -18.6], past: (f) => W(f) && f[0] > 20 && f[1] > 14.6 },
  hood: { set: G, cp: 6, from: [18.4, 17, -16], to: [4, 9.2, 1], past: (f, S) => f[2] > -3 && f[1] > 8.8 && !S.hoodDone },
  floor: { set: B, cp: 3, from: [5, 9, -15], to: [0, 0, 12], past: (f, S) => f[1] < 1 && !S.open },
  floorIsland: { set: H, cp: 7, from: [2, 9.2, 4.5], to: [0, 0, 12], past: (f, S) => f[1] < 1 && !S.open },
};
/** One attempt with random but purposeful moves. @returns how long it stood past the puzzle, and what it did */
export async function attempt(name, seed) {
  const g = GATES[name], r = rng(seed * 7919 + 13), sim = await makeSim(), b = new Bots(sim), me = seed % 2, o = 1 - me, front = r() < .55, how = [];
  Object.assign(sim.S, g.set); b.tick(20); sim.players.forEach((p) => { p.checkpoint = g.cp; }); const lifted = r() < .45, y0 = g.from[1];
  sim.players[me].teleport([g.from[0], y0 + .56, g.from[2]]); sim.players[o].teleport([g.from[0] - 1.2, (name === 'sinkSoap' ? 9 : y0) + .56, name === 'sinkSoap' ? -17.5 : g.from[2]]); b.tick(20);
  // Edge along the front, hug the back wall, or go straight; jump, dash and spray downwards at odd moments
  const lane = front ? -13.62 + r() * .75 : g.to[2] + (r() - .5) * 5, wide = front && r() < .5 ? r() * 2.2 : 0, jumpy = r(), dashy = r(), sprayDown = r() < .3, c = b.cmd[me], h = b.cmd[o], side = Math.sign(g.to[0] - g.from[0]); let past = 0, best = 0, jt = 0, dt = 0, on = false; const died = [];
  const land = name === 'hood' || name.startsWith('floor');
  for (let t = 0; t < 14 * 60; t++) {
    const p = sim.players[me], f = p.feet, near = Math.abs(f[0] - g.from[0]); let tx = g.to[0], tz = land || near > 4 && f[1] < y0 + 1 && !front ? g.to[2] : lane; if (front && Math.abs(f[2] - lane) > .3 && p.grounded && near < .8) tx = f[0] + side * .3; if (wide && !p.grounded) tz = lane + wide; if (front && Math.abs(f[0] - g.to[0]) < 1.6) tz = g.to[2];
    const dx = tx - f[0], dz = tz - f[2], l = Math.hypot(dx, dz) || 1; c.mx = dx / l; c.mz = dz / l;
    if (p.grounded && jt <= 0 && r() < jumpy * .06) { jt = 30; how[0] = 'jump'; } c.jump = jt-- > 0; if (!p.grounded && dt <= 0 && r() < dashy * .12) { dt = 40; c.dash = true; how[1] = 'dash'; } else c.dash = false; dt--; c.spray = sprayDown && !p.grounded; c.aim = [side * -.3, -1, 0]; if (sprayDown) how[2] = 'spray down';
    if (lifted) { h.spray = t % 200 > 20; b.face(o, p.pos); const q = sim.players[o].feet, d = f[0] - q[0]; h.mx = Math.abs(d) > 1.3 && Math.abs(d) < 5 ? Math.sign(d) * .7 : 0; how[3] = 'lifted'; if (p.boosted > 0 && f[1] < q[1] + 4) c.mx = c.mz = 0; }
    b.tick(); const e = b.events.at(-1); if (e && e[1] === 'die') { died.push(e[3]); b.events.length = 0; }
    if (p.alive && g.past(f, sim.S) && p.grounded) { past++; best = Math.max(best, past); if (best > 60) break; } else if (p.grounded || !p.alive) past = 0;
  }
  const at = sim.players[me].feet.map((x) => x.toFixed(1)).join(','); sim.free(); return { past: best / 60, how: [front ? `front edge${wide ? ', swinging wide' : ''}` : 'straight', ...how.filter(Boolean)].join(' + '), at, died };
}
