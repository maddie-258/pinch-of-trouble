// A pretend cheater. It tries hard to get past each puzzle without solving it, alone or lifted by a partner.
import { makeSim, Bots } from './helpers.js';
import { rng } from './follower.js';
import { STATES } from './living.steps.js';
import { STATES as WASH } from './laundry.steps.js';
import { onBoard, onLedge, onDryer, onWasher, inDrum } from '../src/levels/house/laundry.js';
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
const T = 7.2, tb = (f) => f[1] > T - .3 && Math.abs(f[2]) < 5.2, K = { chair: 1 }, L = { ...K, ramp: 1, rampK: 1 }, M = { ...L, fence: 1, fenceK: 1 }, N = { ...M, draw: 1, drawK: 1 }, O = { ...N, gs: 2 };
/** The dining room. lane: [lowest z, highest z] to try, y0 of the helper if it stands lower. */
export const DINING = {
  chair: { set: {}, cp: 0, from: [18.2, 2.4, 3.3], to: [12.5, T, 1], lane: [-3, 3.6], past: (f, S) => tb(f) && Math.abs(f[0]) < 14.3 && S.chair < .97 },
  chairFloor: { set: {}, cp: 0, from: [16.2, 0, 3.4], to: [12, T, 3], lane: [-6, 6], past: (f, S) => tb(f) && Math.abs(f[0]) < 14.3 && S.chair < .97 },
  stand: { set: L, cp: 1, from: [12.4, T + 2.15, .1], to: [7.4, T + 5, -2.1], lane: [-4, 1], helperY: T, past: (f, S) => f[1] > T + 4.6 && !S.fence },
  card: { set: L, cp: 1, from: [6.2, T, .9], to: [3.2, T, 0], lane: [-4.7, 4.7], past: (f, S) => tb(f) && f[0] < 3.9 && !S.fence },
  door: { set: M, cp: 1, from: [5.4, T, 0], to: [-5.4, T, 0], lane: [-4.8, 4.8], past: (f) => tb(f) && f[0] < -3.8 },
  lamp: { set: M, cp: 2, from: [-13, T, 0], to: [-25, 9.35, 0], lane: [-3, 3], past: (f, S) => f[0] < -22.8 && f[1] > 8.95 && !S.draw },
  glide: { set: N, cp: 3, from: [-23.8, 9.35, -3.6], to: [-6, 6.5, -18], lane: [-19, -10], past: (f, S) => f[2] < -15.8 && f[1] > 6 && S.gs !== 2 },
  lantern: { set: O, cp: 4, from: [14.8, 6.5, -17], to: [22, 15.5, -16.5], lane: [-19.6, -15.8], past: (f, S) => f[0] > 19.9 && f[1] > 10 && !S.dock },
  floor: { set: O, cp: 4, from: [10, 6.5, -16.6], to: [24, 0, 19], lane: [-12, 19], past: (f, S) => f[1] < 1 && !S.dock },
};
const V = STATES, up = (f, y) => f[1] > y;
/** The living room. */
export const LIVING = {
  sofa: { set: {}, cp: 0, from: [-15, 1.6, 8], to: [-10, 5.6, 8], lane: [4.8, 11], past: (f, S) => f[0] > -12.9 && f[0] < 7.8 && f[2] > 5 && f[2] < 13 && up(f, 5.3) },
  sofaFloor: { set: {}, cp: 0, from: [2, 0, 2.6], to: [2, 5.6, 8], lane: [4, 9], past: (f, S) => f[0] > -12.9 && f[0] < 7.8 && f[2] > 5 && f[2] < 13 && up(f, 5.3) },
  table: { set: {}, cp: 0, from: [0, 2.8, .2], to: [2, 5.6, 8], lane: [4, 9], past: (f, S) => f[0] > -12.9 && f[0] < 7.8 && f[2] > 5 && f[2] < 13 && up(f, 5.3) },
  bench: { set: V[1], cp: 1, from: [-10, 5.6, 5.4], to: [-10, 6.2, -16], lane: [-17, -14], past: (f) => f[2] < -13.2 && up(f, 5.9) },
  benchFloor: { set: V[1], cp: 1, from: [-12, 1.9, -11.6], to: [-14, 6.2, -16], lane: [-17, -14], past: (f) => f[2] < -13.2 && up(f, 5.9) },
  armchair: { set: V[1], cp: 1, from: [9, 8.1, -5], to: [6, 6.2, -16], lane: [-17, -14], past: (f) => f[2] < -13.2 && up(f, 5.9) },
  lid: { set: V[2], cp: 2, from: [-8, 6.2, -16], to: [6, 6.2, -16.5], lane: [-19.7, -13.5], past: (f, S) => f[2] < -13.2 && up(f, 5.9) && f[0] > -5.9 && !S.lid },
  speaker: { set: V[3], cp: 3, from: [2.8, 6.9, -14.4], to: [10, 6.2, -16], lane: [-19.7, -13.5], past: (f, S) => f[2] < -13.2 && up(f, 5.9) && f[0] > 4.7 && S.trk < 2 },
  shelf: { set: V[4], cp: 4, from: [12.6, 6.2, -15], to: [14.95, 13.7, -15], lane: [-19.6, -13.4], past: (f, S) => f[0] > 13.8 && f[0] < 16.1 && f[2] < -13.2 && up(f, 13.3) && S.lk < 8 },
  shelfHalf: { set: { ...V[4], lk: 5 }, cp: 4, from: [16.7, 10.7, -14.4], to: [14.95, 13.7, -15], lane: [-18, -13.4], past: (f, S) => f[0] > 13.8 && f[0] < 16.1 && f[2] < -13.2 && up(f, 13.3) && S.lk < 8 },
  mantel: { set: V[5], cp: 5, from: [15.2, 13.7, -13.6], to: [25, 13.5, -3], lane: [-7, 3], past: (f, S) => f[0] > 23.4 && up(f, 13.2) && f[2] > -7.2 },
  floor: { set: V[4], cp: 4, from: [10, 6.2, -14], to: [18, 0, 18], lane: [-12, 18], past: (f, S) => f[1] < 1 && !S.run },
};
const Y = WASH, climbed = (f, S) => { if (onBoard(f) && [0, 1, 2, 3, 4, 5, 6].some((i) => S['g' + i] > .3)) S.legit = 1; return !S.legit; }, blown = (S) => { if (S.a0 > .5 || S.a1 > .5 || S.a2 > .5) S.legit = 1; return S.legit; };
/** The bathroom and laundry. */
export const LAUNDRY = {
  board: { set: Y[0], cp: 0, from: [-30, 0, 9], to: [-30, 6, -7], lane: [-8, -5], past: (f, S) => climbed(f, S) && up(f, 5.7) && f[0] < -25 && f[2] < -5.3 }, boardLeft: { set: Y[0], cp: 0, from: [-34, 0, -2], to: [-31, 6, -7], lane: [-8, 2], past: (f, S) => climbed(f, S) && up(f, 5.7) && f[0] < -25 && f[2] < -5.3 }, boardRight: { set: Y[0], cp: 0, from: [-26, 0, -3], to: [-29, 6, -7], lane: [-8, 2], past: (f, S) => climbed(f, S) && up(f, 5.7) && f[0] < -25 && f[2] < -5.3 },
  bath: { set: Y[1], cp: 1, from: [-26.4, 6, -6.8], to: [-14.6, 6, -12], lane: [-15, -6.5], past: (f, S) => f[0] > -16.1 && up(f, 5.7) && !S.know }, niche: { set: Y[1], cp: 1, from: [-35, 9.1, -7.5], to: [-14.6, 6, -12], lane: [-16, -6], past: (f, S) => f[0] > -16.1 && up(f, 5.7) && !S.know }, bathFloor: { set: Y[0], cp: 0, from: [-18, 0, -5], to: [-13, 7.2, -13], lane: [-14, -8], past: (f, S) => f[0] > -16.1 && up(f, 5.7) }, hamper: { set: Y[0], cp: 0, from: [-7.5, 4.6, 7], to: [-4, 7.2, 1], lane: [-3, 6], past: (f, S) => f[0] > -16.1 && up(f, 6.8) }, stool: { set: Y[0], cp: 0, from: [-21, 4.9, 6.5], to: [-4, 7.2, 1], lane: [-7, 6], past: (f, S) => f[0] > -16.1 && up(f, 6.8) },
  ledge: { set: Y[2], cp: 2, from: [-4, 7.2, -1], to: [-3, 10.5, 6.5], lane: [3.5, 8], past: (f) => onLedge(f) }, ledgeBrush: { set: Y[3], cp: 3, from: [-2, 7.2, .6], to: [-1.5, 10.5, 6.5], lane: [3.5, 8], past: (f) => onLedge(f) }, hatch: { set: Y[4], cp: 4, from: [-3, 10.5, 6.5], to: [7, 8, 6.5], lane: [4, 9], past: (f, S) => f[0] > .8 && !S.flap },
  lines: { set: Y[5], cp: 5, from: [8.6, 8, 5], to: [33, 8.8, 9], lane: [2, 14], past: (f) => f[0] > 31 && up(f, 8.5) }, linesDuct: { set: Y[5], cp: 5, from: [8.6, 8, 4], to: [33, 5, -2], lane: [-6, 4], past: (f) => f[0] > 31 && up(f, 4.7) }, washer: { set: Y[5], cp: 5, from: [7, 8, 2.2], to: [14, 12.2, -13], lane: [-14, -9], past: (f) => onWasher(f) || onDryer(f) || inDrum(f) },
  vents: { set: Y[6], cp: 6, from: [34, 8.8, 7], to: [30, 12.2, -12], lane: [-14, -6], past: (f, S) => !blown(S) && (onDryer(f) || onWasher(f)) }, radio: { set: Y[6], cp: 6, from: [35, 8.8, 7], to: [34.9, 17.3, -2], lane: [-3, 0], past: (f, S) => !blown(S) && up(f, 13) },
  lid: { set: Y[7], cp: 7, from: [23, 12.2, -11], to: [14.2, 1, -13.3], lane: [-15, -11], past: (f, S) => inDrum(f) && !S.lid && !S.dr }, floor: { set: Y[7], cp: 7, from: [23, 12.2, -10], to: [16, 0, 17], lane: [-8, 17], past: (f, S) => f[0] > .6 && f[1] < 1 && !S.out }, floorTable: { set: Y[5], cp: 5, from: [8.6, 8, 8], to: [16, 0, 17], lane: [4, 17], past: (f, S) => f[1] < 1 && !S.out },
};
export const ROOMS = { kitchen: GATES, dining: DINING, living: LIVING, laundry: LAUNDRY };
/** One attempt with random but purposeful moves. @returns how long it stood past the puzzle, and what it did */
export async function attempt(name, seed) {
  const room = process.env.ROOM || 'kitchen', g = ROOMS[room][name], r = rng(seed * 7919 + 13), sim = await makeSim({ room }), b = new Bots(sim), me = seed % 2, o = 1 - me, front = r() < .55, how = [];
  Object.assign(sim.S, g.set); sim.level.fresh?.(sim); b.tick(20); sim.players.forEach((p) => { p.checkpoint = g.cp; }); const lifted = r() < .45, y0 = g.from[1];
  sim.players[me].teleport([g.from[0], y0 + .56, g.from[2]]); sim.players[o].teleport([g.from[0] - 1.2, (name === 'sinkSoap' ? 9 : g.helperY ?? y0) + .56, name === 'sinkSoap' ? -17.5 : g.helperY ? 1.7 : g.from[2]]); b.tick(20);
  // Edge along the front, hug the back wall, or go straight; jump, dash and spray downwards at odd moments
  const lane = g.lane ? g.lane[0] + r() * (g.lane[1] - g.lane[0]) : front ? -13.62 + r() * .75 : g.to[2] + (r() - .5) * 5, wide = front && r() < .5 ? r() * 2.2 : 0, jumpy = r(), dashy = r(), sprayDown = r() < .3, c = b.cmd[me], h = b.cmd[o], side = Math.sign(g.to[0] - g.from[0]); let past = 0, best = 0, jt = 0, dt = 0, on = false; const died = [];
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
