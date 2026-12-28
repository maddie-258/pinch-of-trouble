// Put the computer partner somewhere silly (a wrong shelf, the ice machine, the sink) and see whether it still gets back and helps.
import RAPIER from '@dimforge/rapier3d-compat';
import { makeSim } from './helpers.js';
import { Follower } from './follower.js';
import { Bot, flat } from '../src/sim/bot.js';
import { zone, rank } from '../src/levels/house/kitchen.bot.js';
import * as dn from '../src/levels/house/dining.bot.js';
import * as lv from '../src/levels/house/living.bot.js';
import { STATES } from './living.steps.js';
import * as ly from '../src/levels/house/laundry.bot.js';
import { STATES as WASH } from './laundry.steps.js';
import { BRAINS } from './follower.js';
const A = { bread: 1, breadDoor: 1 }, B = { ...A, board: 1, boardOut: 1 }, D = { ...B, iceGone: 1, ice: 0 }, E = { ...D, hobOff: 1 }, G = { ...E, onShelf: 1, both_up: 1 };
const past = (z) => (sim) => sim.players.every((p) => rank[zone(sim, p.feet)] >= rank[z]);
export const STAGES = { // state, where the player is, checkpoint, what "this part is done" means
  bin: [{}, [-10.8, 9, -16.9], 1, past('left')], opened: [A, [-10.8, 9, -16.9], 1, past('left')], sink: [A, [-5.2, 9, -17], 2, (s) => s.S.boardOut >= 1 && past('ice')(s)], ice: [B, [5.4, 9, -15.4], 3, (s) => s.S.iceGone], hob: [D, [10, 9, -16.5], 4, (s) => s.S.hobOff],
  socket: [E, [21.25, 9, -14.6], 5, (s) => s.S.both_up], shelf: [G, [22.6, 14.7, -18.7], 6, (s) => s.S.hood > .2], island: [{ ...G, hood: 1, hoodDone: 1 }, [2, 9.2, 2.2], 7, (s) => s.S.open] };
const K = { chair: 1 }, L = { ...K, ramp: 1, rampK: 1 }, M = { ...L, fence: 1, fenceK: 1 }, N = { ...M, draw: 1, drawK: 1 }, O = { ...N, gs: 2 }, Q = { ...O, dock: 1, lift: .72 };
const got = (z, all = true) => (sim) => sim.players[all ? 'every' : 'some']((p) => dn.rank[dn.zone(sim, p.feet, null, p)] >= dn.rank[z]);
/** The dining room's parts. The last entry is the box to scatter partners over. */
export const DINING = {
  chair: [{}, [17, 0, 9.5], 0, (s) => s.S.chair >= 1, [11, 27, -9, 17, 20]], seat: [K, [18.2, 0, 6.8], 0, (s) => s.S.ramp, [11, 26, -9, 9, 20]], knife: [L, [9, 7.2, .9], 1, (s) => s.S.fence, [4.9, 13.8, -4.2, 4.2, 20]], door: [M, [5.4, 7.2, .9], 1, got('left'), [4.2, 13.8, -4.2, 4.2, 20]],
  lamp: [M, [-9, 7.2, 0], 2, (s) => s.S.draw, [-13.7, -5, -4.2, 4.2, 20]], glide: [N, [-25, 9.35, 0], 3, (s) => s.S.gs === 2, [-27.8, -9, -4.2, 4.2, 20]], lantern: [O, [8, 6.5, -17.4], 4, (s) => s.S.dock, [-7.8, 15.4, -19.8, -16.3, 20]], slide: [Q, [23, 15.5, -17], 5, got('out'), [20.2, 27.8, -19.8, -14.1, 26]] };
/** The living room's parts, the same way. */
const been = (z, all = true) => (sim) => sim.players[all ? 'every' : 'some']((p) => p.grounded && lv.rank[lv.zone(sim, p.feet)] >= lv.rank[z]), V = STATES;
export const LIVING = {
  bounce: [{}, [-20, 0, 9], 0, (s) => s.S.blanket, [-26, 27, -12, 18, 20]], blanket: [V[1], [-18.9, 0, 6.4], 0, been('sofa'), [-26, 27, -12, 18, 20]], trolley: [V[1], [-6, 5.6, 7.4], 1, been('bench', false), [-12.8, 7.8, 5.2, 13, 20]], fetch: [{ ...V[1], tx: -17, tz: -12.1 }, [-19, 6.2, -16], 2, been('bench'), [-12.8, 7.8, 5.2, 13, 20]],
  mirrors: [V[2], [-16.6, 6.2, -16], 2, (s) => s.S.lid, [-27, 3, -19.4, -13.6, 11.4]], record: [V[3], [-9, 6.2, -16], 3, (s) => s.S.trk >= 2, [-27, 3, -19.4, -13.6, 11.4]], speaker: [V[4], [-3, 7.1, -14.6], 3, been('hall'), [-27, 3, -19.4, -13.6, 11.4]], shelf: [V[4], [10, 6.2, -16], 4, (s) => s.S.lk >= 8, [8.4, 21.8, -19.6, -13.6, 20]],
  climb: [V[5], [12.4, 6.2, -16.5], 4, been('top'), [8.4, 21.8, -19.6, -13.6, 20]], mobile: [V[5], [15, 13.7, -15.6], 5, been('mantel'), [14.2, 15.8, -19.6, -13.4, 20]], follow: [V[6], [25.2, 13.5, -2.6], 6, been('mantel'), [14.2, 15.8, -19.6, -13.4, 20]], slide: [{ ...V[6], over: 0 }, [25.2, 13.5, -2.6], 6, (s) => s.S.gone, [23.6, 27.8, -6.8, 2.8, 20]], vacuum: [{ ...V[7], vs: 1 }, [9.4, 0, 2.6], 7, (s) => s.S.hits >= 3, [-25, 25, -12, 18, 20]], leave: [{ ...V[7], hits: 3, vs: 5 }, [2, 0, 3], 7, (s) => s.S.done, [-25, 25, -12, 18, 20]] };
/** The laundry's parts. */
const wash = (z, all = true) => (sim) => sim.players[all ? 'every' : 'some']((p) => p.grounded && ly.rank[ly.zone(sim, p.feet)] >= ly.rank[z]), Y = WASH, BATHR = [-35, -1.5, -5, 17, 9], RIMR = [-34, -26, -9.4, -5.8, 12], SH = [-13.6, -.8, -17.6, 2.6, 14], TB = [5.4, 9, 2, 12.8, 12], FR = [31.6, 35.6, 6.4, 14, 12], DY = [22.4, 35.6, -17.6, -9.4, 16];
export const LAUNDRY = {
  board: [Y[0], [-30, 0, 13], 0, wash('rim'), BATHR], spray: [Y[0], [-29, 6, -6.5], 1, wash('rim'), BATHR], boat: [Y[1], [-29.5, 6, -6.8], 1, wash('shelf'), RIMR], boatback: [Y[2], [-12, 7.2, -14.3], 2, wash('shelf'), RIMR], mirror: [Y[2], [-7.8, 7.2, -14.4], 2, (s) => s.S.fr >= 2, SH], bubble: [Y[3], [-6, 7.2, -14.4], 3, wash('ledge'), SH],
  hatch: [Y[4], [-3, 10.5, 6.6], 4, wash('table'), SH], lines: [Y[5], [7.4, 8, 6], 5, wash('far', false), TB], linesback: [Y[6], [33.5, 8.8, 10.5], 6, wash('far'), TB], air: [Y[6], [33.6, 8.8, 10.5], 6, wash('dryer', false), FR], airback: [Y[7], [30, 12.2, -12.6], 7, wash('dryer'), FR], lid: [Y[7], [28, 12.2, -12], 7, (s) => s.S.dr > 0, DY], drum: [{ ...Y[8] }, [14.2, 1.1, -13.3], 8, (s) => s.S.hits >= 3, DY], exit: [Y[9], [14, 0, -3], 9, (s) => s.S.done, [2, 34, -8, 17, 8]] };
const part = (name) => (LAUNDRY[name] ? ['laundry', LAUNDRY[name]] : LIVING[name] ? ['living', LIVING[name]] : DINING[name] ? ['dining', DINING[name]] : ['kitchen', STAGES[name]]);
const F = RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC;
export async function places(name) {
  const [room, row] = part(name), dine = room !== 'kitchen' && row, sim = await makeSim({ room }), isl = name === 'island', out = []; Object.assign(sim.S, row[0]); const [X0, X1, Z0, Z1, Y] = dine ? dine[4] : isl ? [-9, 13, -1.2, 5.2, 21] : [-16.4, 25.5, -19.4, -13.7, 21], big = dine && (X1 - X0) * (Z1 - Z0) > 200 ? 1.6 : 1; for (let i = 0; i < 90; i++) sim.step(); sim.players.forEach((p, i) => p.teleport([20, 25, 10 + i * 3])); sim.world.step();
  for (let x = X0; x <= X1; x += 1.3 * big) for (let z = Z0; z <= Z1; z += 1.1 * big) { let y = Y; for (let n = 0; n < 8 && y > .05; n++) { const h = sim.world.castRay(new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 25, false, F); if (!h) break; if (h.timeOfImpact < .02) { y -= .25; continue; } const f = y - h.timeOfImpact; if (f > (dine && dine[2] === 0 ? -.5 : 1) && !out.some((q) => q[0] === x && q[2] === z && Math.abs(q[1] - f) < .4) && !sim.world.intersectionWithShape({ x, y: f + .6, z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(.34), F)) out.push([x, f, z]); y = f - .05; } }
  sim.free(); return out;
}
/** @param spot where the partner is stranded @param how pretend player's manner, or null for one who just stands there @returns seconds until this part is done, or null */
export async function strand(name, spot, me = 0, how = {}, limit = name === 'vacuum' ? 200 : name === 'drum' ? 160 : name === 'lines' ? 100 : 75, each) {
  const [room, [set, hu, cp, done]] = part(name), sim = await makeSim({ room }), brain = BRAINS[room]; Object.assign(sim.S, set); sim.level.fresh?.(sim); for (let i = 0; i < 30; i++) sim.step();
  const a = new Follower(sim, me, true, how || {}, 3), b = new Bot(sim, 1 - me, brain); b.guide = a.guide; sim.players.forEach((p) => { p.checkpoint = cp; }); sim.players[me].teleport([hu[0], hu[1] + .55, hu[2]], 1.57); if (spot) sim.players[1 - me].teleport([spot[0], spot[1] + .57, spot[2]]);
  let r = null; for (let t = 0; t < limit * 60; t++) { const i = a.think(1 / 60); if (how) sim.players[me].in = i; else sim.players[me].in = { ...i, mx: 0, mz: 0, jump: false, dash: false, spray: false, grab: false, look: undefined }; each?.(sim, b, t / 60); sim.players[1 - me].in = b.think(1 / 60); sim.step(); sim.events.length = 0; if (done(sim)) { r = t / 60; break; } }
  const note = `partner ${b.me.feet.map((x) => x.toFixed(1))} says "${b.text}", player ${b.human.feet.map((x) => x.toFixed(1))} told "${a.guide.now.tip}"`; sim.free(); return { r, note, b, a };
}
export { flat };
