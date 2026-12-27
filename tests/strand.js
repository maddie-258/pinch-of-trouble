// Put the computer partner somewhere silly (a wrong shelf, the ice machine, the sink) and see whether it still gets back and helps.
import RAPIER from '@dimforge/rapier3d-compat';
import { makeSim } from './helpers.js';
import { Follower } from './follower.js';
import { Bot, flat } from '../src/sim/bot.js';
import brain, { zone, rank } from '../src/levels/house/kitchen.bot.js';
const A = { bread: 1, breadDoor: 1 }, B = { ...A, board: 1, boardOut: 1 }, D = { ...B, iceGone: 1, ice: 0 }, E = { ...D, hobOff: 1 }, G = { ...E, onShelf: 1, both_up: 1 };
const past = (z) => (sim) => sim.players.every((p) => rank[zone(sim, p.feet)] >= rank[z]);
export const STAGES = { // state, where the player is, checkpoint, what "this part is done" means
  bin: [{}, [-10.8, 9, -16.9], 1, past('left')], opened: [A, [-10.8, 9, -16.9], 1, past('left')], sink: [A, [-5.2, 9, -17], 2, (s) => s.S.boardOut >= 1 && past('ice')(s)], ice: [B, [5.4, 9, -15.4], 3, (s) => s.S.iceGone], hob: [D, [10, 9, -16.5], 4, (s) => s.S.hobOff],
  socket: [E, [21.25, 9, -14.6], 5, (s) => s.S.both_up], shelf: [G, [22.6, 14.7, -18.7], 6, (s) => s.S.hood > .2], island: [{ ...G, hood: 1, hoodDone: 1 }, [2, 9.2, 2.2], 7, (s) => s.S.open] };
const F = RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC;
export async function places(name) {
  const sim = await makeSim(), isl = name === 'island', out = []; Object.assign(sim.S, STAGES[name][0]); for (let i = 0; i < 90; i++) sim.step(); sim.players.forEach((p, i) => p.teleport([20, 25, 10 + i * 3])); sim.world.step();
  for (let x = isl ? -9 : -16.4; x <= (isl ? 13 : 25.5); x += 1.3) for (let z = isl ? -1.2 : -19.4; z <= (isl ? 5.2 : -13.7); z += 1.1) { let y = 21; for (let n = 0; n < 8 && y > 1; n++) { const h = sim.world.castRay(new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 25, false, F); if (!h) break; if (h.timeOfImpact < .02) { y -= .25; continue; } const f = y - h.timeOfImpact; if (f > 1 && !out.some((q) => q[0] === x && q[2] === z && Math.abs(q[1] - f) < .4) && !sim.world.intersectionWithShape({ x, y: f + .6, z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(.34), F)) out.push([x, f, z]); y = f - .05; } }
  sim.free(); return out;
}
/** @param spot where the partner is stranded @param how pretend player's manner, or null for one who just stands there @returns seconds until this part is done, or null */
export async function strand(name, spot, me = 0, how = {}, limit = 75, each) {
  const [set, hu, cp, done] = STAGES[name], sim = await makeSim(); Object.assign(sim.S, set); for (let i = 0; i < 30; i++) sim.step();
  const a = new Follower(sim, me, true, how || {}, 3), b = new Bot(sim, 1 - me, brain); b.guide = a.guide; sim.players.forEach((p) => { p.checkpoint = cp; }); sim.players[me].teleport([hu[0], hu[1] + .55, hu[2]], 1.57); if (spot) sim.players[1 - me].teleport([spot[0], spot[1] + .57, spot[2]]);
  let r = null; for (let t = 0; t < limit * 60; t++) { const i = a.think(1 / 60); if (how) sim.players[me].in = i; else sim.players[me].in = { ...i, mx: 0, mz: 0, jump: false, dash: false, spray: false, grab: false, look: undefined }; each?.(sim, b, t / 60); sim.players[1 - me].in = b.think(1 / 60); sim.step(); sim.events.length = 0; if (done(sim)) { r = t / 60; break; } }
  const note = `partner ${b.me.feet.map((x) => x.toFixed(1))} says "${b.text}", player ${b.human.feet.map((x) => x.toFixed(1))} told "${a.guide.now.tip}"`; sim.free(); return { r, note, b, a };
}
export { flat };
