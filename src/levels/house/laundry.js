// Bathroom and laundry on a rainy day. 1 unit = 10 cm. Geometry and colliders come from tools/laundry.py; this file holds the rules.
// Route: soapy board > bath boat > foggy mirror > bubble > hatch > washing lines > warm air > dryer > washing machine > exit.
import { clamp, approach, smooth, lerp, add, sub, len, qaxis, qmul, wrap } from '../../sim/vec.js';

export const RIM = 6, WATER = 5, TOP = 7.2, SILL = 10.5, TAB = 8, FAR = 8.8, HIGH = 12.2;
export const BOARD = { x: -30, foot: 7, head: -5.6, n: 7 }, BATH = [-34.3, -16, -16.3, -8.2];
export const HOME = [-30.4, -10.1, 0], DOCKED = [-18.4, -11.6, 0], TOYS = [[-26.4, -10.6], [-23.2, -14.2], [-20.9, -10.4]], LANE = [[-28, -12.4], [-20.5, -12.6]];
export const SOAPS = [-12.0, -9.2, -6.4, -3.6].map((x) => [x, TOP + .31, -12.75]), TAPAT = [-8.7, TOP + 1, -16.9], ROUNDS = [3, 4];
export const RING = [-2.7, TOP, -14.8], PUMP = [-4.6, TOP + 1.2, -16.2], SPIKES = [[-2.75, 12, 17.2, -6.4], [-1.95, 7, 10.8, .5]];
export const LOOPS = [[13, 22, 5, 1, 0], [19, 28, 12, -1, -6]] /* the last number makes their trays run side by side for a while */, STEP = (18 + 4 * Math.PI) / 3, STOPAT = 7.05 /* every STEP a tray is at the table, two are side by side and one is at the far shelf. The lines click to a halt there for whoever needs it */, TRAY = 8.66, CRANKS = [[6.6, TAB + 1.25, 2.7], [34.6, FAR + 1.25, 12.6]];
export const VENTS = [[33.6, 2.4], [33.6, -1.9], [33.6, -6.1]], LIFT = [11.6, 12.4, 15.4], PADS = [[[32.4, FAR, 8.2], [32.4, FAR, 10.2], [32.4, FAR, 12.2]], [[31.4, HIGH, -15.6], [29.0, HIGH, -15.6], [26.6, HIGH, -15.6]]];
export const DRUM = [14.2, 5.9, -13.3], DR = 4.8, KNOBS = [[.5, 1.45], [2.0, -1.4], [3.65, 0], [5.1, 1.4]], STOP = [14.2, 6.1, -13.9], LID = [14.2, HIGH, -13.5], DOOR = [13.6, 18.8];
export const SPEED = [4.2, -4.6, 5.2], EASY = 1.2, LAND = [14.2, 0, -3.4];
export const BUTTONS = { cord: { pos: [-1.8, SILL, 7.4], r: .75 } };
[0, 1].forEach((s) => PADS[s].forEach((pos, i) => { BUTTONS['air' + s + i] = { pos, r: .72 }; }));

/** The board: how far up it (0 foot, 1 head) and its height there. */
export const upBoard = (f) => (BOARD.foot - f[2]) / (BOARD.foot - BOARD.head);
export const onBoard = (f) => Math.abs(f[0] - BOARD.x) < 1.95 && f[2] < BOARD.foot + .1 && f[2] > BOARD.head && Math.abs(f[1] - upBoard(f) * RIM) < .7;
export const strip = (i) => { const u = (i + .5) / BOARD.n; return [BOARD.x, u * RIM + .1, lerp(BOARD.foot, BOARD.head, u)]; };
/** Position in the boat: [along, across, height above the deck]. */
export function inBoat(S, f) { const x = f[0] - S.ox, z = f[2] - S.oz, c = Math.cos(S.oy), s = Math.sin(S.oy); return [x * c - z * s, x * s + z * c, f[1] - WATER - .4]; }
export const aboard = (S, f, h = 1.6) => { const l = inBoat(S, f); return Math.abs(l[0]) < 2.3 && Math.abs(l[1]) < 1.55 && l[2] > -.5 && l[2] < h ? l : null; };
/** Where tray i hangs once the line has moved this far. */
export function tray(i, line) {
  const [a, b, z, g, ph] = LOOPS[i / 3 | 0], L = b - a, C = Math.PI * 2, T = 2 * L + 2 * C; let s = (((line + ph + i % 3 * T / 3) % T) + T) % T;
  if (s < L) return [a + s, TRAY - .06, z + 2 * g]; s -= L; if (s < C) return [b + 2 * Math.sin(s / 2), TRAY - .06, z + 2 * g * Math.cos(s / 2)]; s -= C;
  if (s < L) return [b - s, TRAY - .06, z - 2 * g]; s -= L; return [a - 2 * Math.sin(s / 2), TRAY - .06, z - 2 * g * Math.cos(s / 2)];
}
export const trayUnder = (S, f, h = .6) => { for (let i = 0; i < 6; i++) { const t = tray(i, S.line); if (Math.hypot(f[0] - t[0], f[2] - t[2]) < 1.4 && Math.abs(f[1] - TRAY) < h) return i; } return -1; };
/** A tray of the second line right beside this one? */
export function hopOver(S, t, line = S.line) { const m = tray(t, line); if (Math.abs(m[2] - 7) > .1) return -1; return [3, 4, 5].find((i) => { const q = tray(i, line); return Math.abs(q[2] - 10) < .1 && Math.abs(q[0] - m[0]) < .4; }) ?? -1; }
export const boarding = (S, line = S.line) => [0, 1, 2].map((i) => tray(i, line)).find((m) => Math.hypot(m[0] - 11, m[2] - 5) < .4);
/** Has the line stopped (or would it stop) at a place where this rider can hop on, over or off? land: how long they have stood on their tray. */
export function hopsNow(S, p, land = 1, line = S.line) { const f = p.feet, d = [0, 1, 2, 3, 4, 5].map((i) => { const m = tray(i, S.line); return Math.hypot(f[0] - m[0], f[2] - m[2]) + (Math.abs(f[1] - TRAY) < 1.5 ? 0 : 9); }), n = d.indexOf(Math.min(...d)), t = d[n] < (S.lv > .1 ? 2.4 : 1.4) && !(f[0] < 10 && f[1] < TRAY - .3) ? n : -1; /* over the internet a rider is seen a little behind its tray */ if (!p.alive || f[1] < 7) return false; if (t < 0) return f[0] < 10 ? f[0] > 4 && !!boarding(S, line) : f[0] < 31 && !p.grounded; return land < .45 || (t < 3 ? hopOver(S, t, line) >= 0 : tray(t, line)[0] > 29.3); }
export const inDrum = (f) => Math.hypot(f[0] - DRUM[0], f[1] + .5 - DRUM[1]) < 5.3 && f[1] < 10 && f[2] < -10.2 && f[2] > -16.3;
/** How far up the side of the drum: 0 at the bottom, in radians, positive to the right. */
export const lean = (p) => Math.atan2(p[0] - DRUM[0], DRUM[1] - p[1]);
export const onCounter = (f) => f[1] > TOP - .3 && f[1] < TOP + 1.6 && f[0] < -.4 && (f[0] > -14.1 && f[2] < -11.4 || f[0] > -5.1 && f[2] < 3.1);
export const onLedge = (f) => f[1] > SILL - .35 && f[1] < SILL + 3 && f[0] > -5.2 && f[0] < .6 && f[2] > 4.3 && f[2] < 8.7;
export const onTable = (f) => f[1] > TAB - .3 && f[1] < TAB + 2.6 && f[0] > .5 && f[0] < 9.6 && f[2] > 1.4;
export const onFar = (f) => f[1] > FAR - .3 && f[1] < FAR + 2.2 && f[0] > 31.2 && f[2] > 5.8;
export const onDryer = (f) => f[1] > HIGH - .3 && f[0] > 21.8 && f[2] < -8.8, onWasher = (f) => f[1] > HIGH - .4 && f[0] > 8.2 && f[0] < 20.2 && f[2] < -8.8;
const onLanding = (f) => f[1] > RIM - .3 && f[0] < -25.4 && f[2] > -9.7 && f[2] < -5.3, onRim = (f) => f[1] > RIM - .3 && f[0] > -16.1 && f[0] < -13.9 && f[2] < -6.9;

/** Every puzzle has to be solved. Remembers how a shaker got where it is; anyone who slipped past goes back to their checkpoint. */
function fairPlay(sim, p, dt) {
  const S = sim.S, f = p.feet, y = f[1]; if (!p.alive) { p.pass = null; return; } const cp = p.checkpoint, o = sim.players[1 - p.index];
  const m = p.pass ??= { climbed: cp >= 1, sailed: cp >= 2, floated: cp >= 4, lined: cp >= 6, flew: cp >= 7, bad: 0 };
  if (p.grounded) {
    if (y < .6 && f[0] < 0) m.climbed = false; if (onBoard(f) && upBoard(f) > .8 && p.groundTag === 'ramp') m.climbed = true; if (aboard(S, f) && (S.know || S.moor || S.both)) m.sailed = true;
    if (p.groundBody?.handle === sim.movers.towel.body.handle) m.floated = true; if (trayUnder(S, f) >= 3 && Math.abs(S.lv) > .5 && o.using?.startsWith('crank')) m.lined = true;
  }
  if (p.bubbled) m.floated = true; if (p.chute && f[2] < -3.5) m.flew = true;
  let why = null;
  if (S.out) { if (p.grounded && y > 6) why = 'high'; }
  else if (inDrum(f)) { if (!S.dr && !S.lid) why = 1; }
  else if (onDryer(f) || onWasher(f)) { if (!m.flew) why = 1; }
  else if (onFar(f)) { if (!m.lined) why = 1; }
  else if (onTable(f) || f[0] > .6 && trayUnder(S, f) >= 0) { if (!S.flap) why = 1; }
  else if (onLedge(f)) { if (!m.floated) why = 1; }
  else if (onCounter(f) || onRim(f)) { if (!m.sailed) why = 1; }
  else if (onLanding(f)) { if (!m.climbed) why = 1; }
  else if (f[0] < 0) { if (p.grounded && y < 3 && cp >= 1) why = 'floor'; }
  else if (f[0] > 31.4 && f[2] < 5.6 && y > 4.6) { if (!m.lined) why = 1; } // on the air duct
  else if (p.grounded && y < 7.7) why = 'floor'; else if (p.grounded && p.groundTag !== 'slip') why = 1;
  m.bad = why ? m.bad + dt : p.grounded ? 0 : m.bad; if (m.bad > .3) { p.invuln = 0; p.die(why === 'floor' || why === 'high' ? why : 'shortcut'); }
}

export default {
  id: 'laundry', name: 'The bathroom and laundry', geo: 'laundry',
  smooth: ['g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'ox', 'oz', 'oy', 'or', 't0x', 't0z', 't1x', 't1z', 't2x', 't2z', 'steam', 'bk', 'bx', 'by', 'bz', 'towelK', 'flapK', 'line', 'a0', 'a1', 'a2', 'lidK', 'da', 'portK', 'foam', 'exit'],
  checkpoints: [
    { spawn: [-30, 0, 14.5], yaw: Math.PI },
    { spawn: [-29.4, RIM, -6.6], yaw: Math.PI, box: [-34.4, RIM - .2, -8.3, -25.5, RIM + .5, -5.4], when: (S, p) => p.pass?.climbed },
    { spawn: [-12.6, TOP, -14.6], yaw: Math.PI / 2, box: [-14, TOP - .2, -18, -.4, TOP + .5, -11.4], when: (S, p) => p.pass?.sailed },
    { spawn: [-7.6, TOP, -14.8], yaw: Math.PI / 2, box: [-14, TOP - .2, -18, -.4, TOP + .5, -11.4], when: (S) => S.fr >= 2 },
    { spawn: [-3, SILL, 6.6], yaw: Math.PI / 2, box: [-5.1, SILL - .2, 4.4, -.5, SILL + .5, 8.6], when: (S, p) => p.pass?.floated },
    { spawn: [7.2, TAB, 6.4], yaw: Math.PI / 2, box: [4.9, TAB - .2, 1.5, 9.5, TAB + .5, 13.3], when: (S) => S.flap },
    { spawn: [33.9, FAR, 10.2], yaw: Math.PI, box: [31.3, FAR - .2, 5.9, 36, FAR + .5, 14.5], when: (S, p) => p.pass?.lined },
    { spawn: [29.6, HIGH, -12.4], yaw: -Math.PI / 2, box: [21.9, HIGH - .2, -18, 36, HIGH + .5, -8.9], when: (S, p) => p.pass?.flew },
    { spawn: [DRUM[0], DRUM[1] - DR, DRUM[2]], yaw: Math.PI / 2, box: [9, .6, -16.3, 19.4, 4.5, -10.2], when: (S) => S.lid || S.dr },
    { spawn: LAND, yaw: .3, box: [.5, -.2, -9, 36, .6, 18], when: (S) => S.out },
  ],
  artifacts: [
    { id: 'duck', name: 'Rubber duck', note: 'Has never once been late for a bath.', pos: [-35.1, 9.85, -7.5] },
    { id: 'ship', name: 'Toy sailing boat', note: 'It has crossed the whole bath, twice.', pos: [-1.75, 15.5, -9.8] },
    { id: 'radio', name: 'Little old radio', note: 'It only gets one station, and that one is all rain.', pos: [34.75, 18.0, -1.9] },
  ],
  props: {},
  seeThrough: ['drum', 'tray0', 'tray1', 'tray2', 'tray3', 'tray4', 'tray5'], // its wall is drawn from the inside only

  setup(sim) {
    Object.assign(sim.S, { ox: HOME[0], oz: HOME[1], oy: 0, or: 0, moor: 0, know: 0, both: 0, steam: 0, fr: 0, fs: 0, pd: 0, bub: 0, bk: 0, bw: 0, bx: 0, by: 0, bz: 0, pop: 0, towel: 0, towelK: 0, flap: 0, flapK: 0, line: 4, lv: 0,
      a0: 0, a1: 0, a2: 0, lid: 0, lidK: 0, dr: 0, da: 0, dw: 0, hits: 0, slips: 0, port: 0, portK: 0, foam: 0, out: 0, exit: 0, done: 0, ...Object.fromEntries(Object.keys(BUTTONS).map((k) => ['b_' + k, 0])) });
    for (let i = 0; i < BOARD.n; i++) sim.S['g' + i] = 0; TOYS.forEach((t, i) => { sim.S[`t${i}x`] = t[0]; sim.S[`t${i}z`] = t[1]; });
    let last = -1; for (let i = 0; i < 7; i++) { let k; do k = Math.floor(Math.random() * 4); while (k === last); sim.S['k' + i] = last = k; }
    const free = (s, p, id) => !s.players.some((o) => o !== p && o.alive && o.using === id), one = (id, r, on, at) => ({ id, r, enabled: (s, p) => on(s.S, p) && free(s, p, id), at: () => at });
    sim.handles = [one('hot', 1.5, (S) => S.fr < 2, TAPAT), one('pump', 1.6, (S) => S.fr >= 2 && S.bub < 2 && !S.towel, PUMP), one('crank0', 1.9, (S) => S.flap && !S.out, CRANKS[0]), one('crank1', 1.9, (S) => S.flap && !S.out, CRANKS[1])];
    sim.waters = [{ box: [BATH[0], 1.4, BATH[2], BATH[1], WATER + .9, BATH[3]], level: () => WATER }]; this.fresh(sim);
  },
  fresh(sim) { sim.h = { v: [0, 0], w: 0, empty: 0, alone: 0, still: 0, tv: [[0, 0], [0, 0], [0, 0]], on: [-1, -1], b: [0, 0, 0], t: 0, hold: 0, both: 0, tilt: [0, 0] }; sim.popSeen = sim.S.pop; sim.bubLast = null; },
  onRestore(sim) {
    const S = sim.S; for (let i = 0; i < BOARD.n; i++) S['g' + i] = 0; [S.ox, S.oz, S.oy] = S.know ? DOCKED : HOME; S.moor = S.know; Object.assign(S, { or: 0, both: 0, steam: 0, fs: 0, pd: 0, bub: 0, bk: 0, lv: 0, a0: 0, a1: 0, a2: 0, dw: 0 });
    if (S.out) { S.dr = 4; S.port = 1; S.foam = 1; } else if (S.dr) { S.dr = 1; S.port = 0; S.portK = 0; S.foam = 0; S.lid = 1; S.hits = Math.min(S.hits, 2); } this.fresh(sim);
  },
  /** Lifting a friend only helps where it is meant to: at the duck's corner, and inside the drum. */
  still(sim, p) { const f = p.feet; return !(inDrum(f) || f[0] < -31.4 && f[2] < -5.3 && f[2] > -9.7 && f[1] > RIM - .3) || !!aboard(sim.S, f, 3); },
  /** The camera comes closer inside the drum. */
  closer(p) { return inDrum(p.feet) ? 4 : 5.3; },
  /** Wet washing makes a soft landing. */
  padded(p) { return inDrum(p.feet); },
  /** Inside the turning drum, a jump goes along with it. */
  frame(sim, p) { return sim.S.dr && p.boosted <= 0 && inDrum(p.feet) ? [sim.S.dw * DR * .85, 0, 0] : null; },

  /** Rules. Only the host runs this; the results travel in sim.S. */
  host(sim, dt) {
    const S = sim.S, P = sim.players, h = sim.h, Q = P.map((p) => p.feet), up = (i) => P[i].alive, stands = (i) => up(i) && P[i].grounded;
    for (const k in BUTTONS) { const b = BUTTONS[k], on = P.some((p) => sim.onSpot(p, b.pos, b.r)) ? 1 : 0; if (on !== S['b_' + k]) { S['b_' + k] = on; sim.emit('button', { on, pos: b.pos, id: k }); } }
    // 1. Soapy board: grains from somebody on firm ground make the strips they point at grippy for a moment
    for (let i = 0; i < BOARD.n; i++) {
      const at = strip(i), on = P.some((p, j) => { if (!p.spraying || !up(j) || onBoard(Q[j]) || !p.grounded) return false; const d = sub(at, p.nozzle), l = len(d); return l < 15.5 && (d[0] * p.aim[0] + d[1] * p.aim[1] + d[2] * p.aim[2]) / l > Math.cos(.1 + 1.5 / Math.max(3, l)); });
      S['g' + i] = approach(S['g' + i], on ? 1 : 0, dt * (on ? 5 : .75));
    }
    this.sail(sim, dt, Q);
    // 3. Foggy mirror: hold the hot tap and the steam shows which soaps to step on
    if (S.fr < 2) {
      const tap = P.findIndex((p) => p.alive && p.using === 'hot'); S.steam = approach(S.steam, tap >= 0 ? 1 : 0, dt / (tap >= 0 ? 1.1 : .8)); let pd = 0;
      P.forEach((p, i) => { const k = up(i) ? SOAPS.findIndex((s) => sim.onSpot(p, s, .95, .5) && p.grounded) : -1; if (k >= 0) pd = k + 1; if (k !== h.on[i]) { h.on[i] = k; if (k >= 0 && S.steam > .45 && i !== tap) { const want = S['k' + (S.fr * ROUNDS[0] + S.fs)]; if (k === want) { S.fs++; sim.emit('lap', { n: S.fs, pos: SOAPS[k] }); } else { if (S.fs) S.fs--; /* one step back, not all the way */ sim.emit('skip', { pos: SOAPS[k] }); } } } });
      S.pd = pd; if (S.fs >= ROUNDS[S.fr]) { S.fs = 0; S.fr++; sim.emit('win', { pos: [-7, 12, -17] }); }
    } else { S.steam = approach(S.steam, 0, dt / 3); S.pd = 0; }
    this.bubble(sim, dt, Q, up);
    if (S.b_cord && !S.towel) { S.towel = 1; sim.emit('win', { pos: BUTTONS.cord.pos }); } S.towelK = approach(S.towelK, S.towel, dt / 1.3);
    if (!S.flap && Q.every((f, i) => stands(i) && onLedge(f))) { S.flap = 1; sim.emit('win', { pos: [-.5, SILL + 1, 6.5] }); } S.flapK = approach(S.flapK, S.flap, dt / 1.2);
    // 5. Washing lines: they only move while somebody turns a handle
    const ci = P.findIndex((p) => p.alive && (p.using === 'crank0' || p.using === 'crank1')), cr = ci >= 0, rider = P[1 - Math.max(0, ci)]; h.land = trayUnder(S, rider.feet, .4) >= 0 ? (h.land || 0) + dt : 0; if (h.latch && !hopsNow(S, rider, h.land)) h.latch = false; const go = cr && !h.latch, was = S.line; S.lv = approach(S.lv, go ? 2.4 : 0, dt * (go ? 3 : 6));
    const stop = Math.ceil((was - STOPAT) / STEP + 1e-6) * STEP + STOPAT, halt = hopsNow(S, rider, 1, stop); if (halt) S.lv = Math.min(S.lv, Math.max(.12, Math.sqrt(9 * Math.max(0, stop - was)))); /* it eases into its place */ S.line += S.lv * dt;
    if (S.line >= stop && halt) { S.line = stop; S.lv = 0; h.latch = true; sim.emit('click', { pos: [20, TRAY, 8] }); }
    // 6. Warm air: each pad blows one vent. Keep the middle one going and it gets stronger and stronger
    for (let i = 0; i < 3; i++) { const on = S['b_air0' + i] || S['b_air1' + i]; S['a' + i] = approach(S['a' + i], on ? (i === 1 ? 2 : 1) : 0, dt * (!on ? 2.2 : S['a' + i] < 1 ? 1.8 : .3)); }
    if (!S.lid && Q.every((f, i) => up(i) && onWasher(f))) { S.lid = 1; sim.emit('win', { pos: LID }); }
    this.wash(sim, dt, Q);
    S.exit = approach(S.exit, S.out ? 1 : 0, dt / 1.8);
    if (!S.done && S.exit >= 1 && Q.every((f, i) => up(i) && f[0] > DOOR[0] - .2 && f[0] < DOOR[1] + .2 && f[2] > 16.6 && f[1] < 1.5)) { S.done = 1; sim.emit('levelDone', {}); }
  },

  // 2. The boat: every spray pushes it the other way, at the place where the sprayer stands. It only casts off with both of you
  sail(sim, dt, Q) {
    const S = sim.S, P = sim.players, h = sim.h, on = [0, 1].filter((i) => P[i].alive && aboard(S, Q[i])), both = on.length === 2; h.empty = on.length ? 0 : h.empty + dt; h.alone = both ? 0 : h.alone + dt; if (both && !S.both) h.b = 0; S.both = both ? 1 : 0;
    const still = on.length && on.every((i) => (P[i].grounded || Math.hypot(...P[i].vel) < .3 /* wedged at its side */) && Math.hypot(P[i].in.mx, P[i].in.mz) < .2); h.still = still ? h.still + dt : 0;
    let goal = null; const waits = Q.some((f, i) => P[i].alive && onLanding(f)), at = (g) => Math.hypot(S.ox - g[0], S.oz - g[1]) < .12 && Math.abs(wrap(S.oy - g[2])) < .05;
    if (S.know) { if (!on.length && waits && h.empty > .7) goal = HOME; else if (h.goal === DOCKED && !at(DOCKED) || on.length && !at(DOCKED) && h.still > .6 && !(waits && h.still < 3)) goal = DOCKED; else if (h.goal === HOME && !at(HOME) && !on.length) goal = HOME; }
    else if (!both && h.alone > (on.length ? 2.5 : 1.2) && !at(HOME)) goal = HOME;
    if (goal !== h.goal) { h.goal = goal; h.leg = 0; }
    let ax = 0, az = 0, aw = 0;
    if (goal) { // it finds its own way
      const pts = goal === HOME ? [LANE[1], LANE[0], HOME] : [LANE[0], LANE[1], DOCKED]; let k = h.leg; while (k < 2 && (goal === HOME ? S.ox < pts[k][0] + .6 : S.ox > pts[k][0] - .6)) k++; h.leg = k; const t = pts[k], d = [t[0] - S.ox, t[1] - S.oz], l = Math.hypot(...d) || 1, sp = Math.min(3.2, k < 2 ? 3.2 : l * 2);
      ax = (d[0] / l * sp - h.v[0]) * 4; az = (d[1] / l * sp - h.v[1]) * 4; aw = (clamp(wrap(-S.oy) * 2, -1, 1) - h.w) * 4; if (k === 2 && l < .1) { S.ox = goal[0]; S.oz = goal[1]; S.oy = 0; h.v = [0, 0]; h.w = 0; ax = az = aw = 0; }
    } else if (both && !S.know) for (const i of on) if (P[i].spraying) { const u = P[i].aim, g = Math.hypot(u[0], u[2]) || 1, fx = -u[0] / g * 2.5, fz = -u[2] / g * 2.5, rx = Q[i][0] - S.ox, rz = Q[i][2] - S.oz; ax += fx; az += fz; aw += (rz * fx - rx * fz) * .3; }
    h.v[0] += (ax - h.v[0] * (goal ? 0 : .75)) * dt; h.v[1] += (az - h.v[1] * (goal ? 0 : .75)) * dt; h.w += (aw - h.w * (goal ? 0 : 1.5)) * dt; h.w = clamp(h.w, -1.1, 1.1);
    S.ox += h.v[0] * dt; S.oz += h.v[1] * dt; S.oy = wrap(S.oy + h.w * dt);
    // Bumps: the ends of the boat against the bath and the toys. Toys are pushed aside and float back
    const ends = [-1, 1].map((e) => [Math.cos(S.oy) * .85 * e, -Math.sin(S.oy) * .85 * e]), hit = (e, nx, nz, d, k = 1) => { S.ox += nx * d; S.oz += nz * d; const vx = h.v[0] + h.w * e[1], vz = h.v[1] - h.w * e[0], vn = vx * nx + vz * nz; if (vn < 0) { const j = -vn * 1.35 * k; h.v[0] += nx * j * .7; h.v[1] += nz * j * .7; h.w += (e[1] * nx - e[0] * nz) * j * .35; if (vn < -1) sim.emit('bump', { pos: [S.ox, WATER, S.oz], v: -vn }); } };
    for (const e of ends) {
      const x = S.ox + e[0], z = S.oz + e[1], r = 1.42; if (x < BATH[0] + r) hit(e, 1, 0, BATH[0] + r - x); if (x > BATH[1] - r) hit(e, -1, 0, x - BATH[1] + r); if (z < BATH[2] + r) hit(e, 0, 1, BATH[2] + r - z); if (z > BATH[3] - r) hit(e, 0, -1, z - BATH[3] + r);
      TOYS.forEach((_, i) => { const dx = S.ox + e[0] - S[`t${i}x`], dz = S.oz + e[1] - S[`t${i}z`], l = Math.hypot(dx, dz) || 1, o = r + 1 - l; if (o > 0) { h.tv[i][0] -= dx / l * (1.2 + o * 6) * dt * 12; h.tv[i][1] -= dz / l * (1.2 + o * 6) * dt * 12; if (!goal) hit(e, dx / l, dz / l, o * .5, .6); } });
    }
    TOYS.forEach((t, i) => { const v = h.tv[i], X = `t${i}x`, Z = `t${i}z`; v[0] += ((t[0] - S[X]) * .9 - v[0] * 1.5) * dt; v[1] += ((t[1] - S[Z]) * .9 - v[1] * 1.5) * dt; S[X] = clamp(S[X] + v[0] * dt, BATH[0] + 1.05, BATH[1] - 1.05); S[Z] = clamp(S[Z] + v[1] * dt, BATH[2] + 1.05, BATH[3] - 1.05); });
    S.or = approach(S.or, clamp(on.reduce((a, i) => a + (inBoat(S, Q[i])[1]) * .05, 0), -.09, .09), dt * .25);
    if (!S.know && both && S.ox > DOCKED[0] - 1.1) { S.know = 1; h.goal = DOCKED; h.leg = 2; sim.emit('win', { pos: [S.ox, WATER + 1, S.oz] }); } S.moor = S.know && at(DOCKED) ? 1 : 0;
  },

  // 4. The bubble: grows round whoever stands in the ring while the other works the pump, then drifts wherever it is sprayed
  bubble(sim, dt, Q, up) {
    const S = sim.S, P = sim.players, h = sim.h; if (S.fr < 2) return;
    if (S.bub < 2) {
      const pump = P.findIndex((p) => p.alive && p.using === 'pump'), w = 1 - pump, ok = pump >= 0 && up(w) && Math.hypot(Q[w][0] - RING[0], Q[w][2] - RING[2]) < 1.05 && Math.abs(Q[w][1] - TOP) < .5 && P[w].grounded;
      S.bk = approach(S.bk, ok ? 1 : 0, dt / (ok ? 1.7 : .5)); S.bub = S.bk > 0 ? 1 : 0; if (ok) { S.bw = w; S.bx = Q[w][0]; S.bz = Q[w][2]; S.by = TOP + .75; } if (S.bk >= 1) { S.bub = 2; h.b = [0, 1.6, 0]; sim.emit('bubble', { pos: [S.bx, S.by, S.bz] }); } return;
    }
    const b = Array.isArray(h.b) ? h.b : (h.b = [0, 0, 0]), at = [S.bx, S.by, S.bz], burst = () => { S.bub = 0; S.bk = 0; S.pop = (S.pop + 1) % 1000; sim.emit('pop', { pos: at }); }; if (!up(S.bw)) return burst();
    P.forEach((p, i) => { if (i !== S.bw && sim.sprayedAt(p, at, 1.5)) { const d = sub(at, p.nozzle), l = len(d) || 1; for (const k of [0, 1, 2]) b[k] += (p.aim[k] * .7 + d[k] / l * .3) * (k === 1 ? 5.2 : 9) * dt; } });
    const low = S.bz > 3.2 ? 9.6 : 8.75; b[1] += (S.by > low ? -.95 : (low - S.by) * 6) * dt; b[0] += (clamp(-3 - S.bx, -1, 1)) * 1.6 * dt; if (S.bz > -2.7 && S.bz < -.6 && S.by < 11.6) b[2] -= (S.bz + 2.7) * 9 * dt + Math.max(0, b[2]) * 2.2 * dt; /* it bobs in front of the standing brush until it is high enough */ if (S.bz > .2 && S.by > 10.8) b[2] += 1.5 * dt; /* a draught towards the hatch */ for (const k of [0, 1, 2]) b[k] -= b[k] * 1.35 * dt;
    S.bx = clamp(S.bx + b[0] * dt, -4.5, -2.55); S.by = Math.min(S.by + b[1] * dt, 15.9); let z = S.bz + b[2] * dt; if (z > 3.5 && S.by < SILL + .8 || z < -15.6) { z = Math.min(Math.max(z, -15.6), Math.max(3.5, S.bz)); if (S.bz > 3.5) b[1] += 4 * dt; b[2] = 0; } S.bz = Math.min(z, 7.4);
    for (const [x, y0, y1, bz] of SPIKES) if (Math.hypot(S.bx - x, S.bz - bz) < 1.5 && S.by > y0 - .7 && S.by < y1 + .7) return burst();
    if (S.bz > 5 && S.by < SILL + 3.4 || S.bz > 5.6) burst(); // over the ledge: down you go
  },

  // 7. Washing machine. 0 not yet, 1 about to turn, 2 turning, 3 slow: the button can be reached, 4 beaten
  wash(sim, dt, Q) {
    const S = sim.S, P = sim.players, h = sim.h, n = Math.min(S.hits, 2), go = (s) => { S.dr = s; h.t = 0; sim.emit('drum', { s, n: S.hits }); }; h.t += dt; S.lidK = approach(S.lidK, S.lid && !S.dr ? 1 : 0, dt / .9);
    let want = 0; const dir = Math.sign(SPEED[n]);
    if (!S.dr) { if (S.lid && Q.every((f, i) => P[i].alive && inDrum(f) && f[1] < 5)) { h.both += dt; if (h.both > .4) go(1); } else h.both = 0; }
    else if (S.dr === 1) { if (h.t > 2.8 && Q.every((f, i) => inDrum(f))) go(2); }
    else if (S.dr === 2) { want = SPEED[n]; if (h.t > (h.again ? 6 : Math.max(4, 9 - 1.2 * (h.falls || 0)))) { /* every time you both fall, the next try is a little shorter */ h.again = false; go(3); } }
    else if (S.dr === 3) { want = EASY * dir; if (P.some((p, i) => p.alive && len(sub(p.pos, STOP)) < 1.5)) { S.hits++; h.falls = 0; sim.emit('win', { pos: STOP }); if (S.hits >= 3) { go(4); } else go(1); } else if (h.t > 10) { h.again = true; go(2); } }
    else { if (h.t > 1.4) S.port = 1; S.portK = approach(S.portK, S.port, dt / 1.1); if (S.portK >= 1 && !S.out) { S.foam = approach(S.foam, 1, dt / 3.4); if (S.foam >= 1) { S.out = 1; } } }
    if (S.dr === 2) { const both = P.every((p) => p.alive && p.tumble > 0); if (both && !h.fell) { S.slips = (S.slips + 1) % 1000; h.falls = (h.falls || 0) + 1; h.again = false; go(1); sim.emit('skip', { pos: DRUM }); } h.fell = both; }
    const w = want / DR; S.dw = approach(S.dw, w, dt * (want ? .55 : .9)); S.da += S.dw * dt;
  },

  /** Turns the shared state into moving geometry. Runs on both machines. */
  apply(sim, dt) {
    const S = sim.S, M = sim.movers, y1 = [0, 1, 0], z1 = [0, 0, 1], x1 = [1, 0, 0], T = sim.time, clear = (b) => sim.players.every((p) => !p.alive || !sim.inBox(p.feet, b));
    M.board.cols.forEach((c, i) => sim.tags.set(c.handle, S['g' + i] > .3 ? 'ramp' : 'soap'));
    M.boat.set([S.ox, WATER + .1 + Math.sin(T * 1.3) * .035, S.oz], qmul(qaxis(y1, S.oy), qmul(qaxis(x1, S.or), qaxis(z1, Math.sin(T * .9) * .012))));
    TOYS.forEach((_, i) => M['toy' + i].set([S[`t${i}x`], WATER + Math.sin(T * 1.5 + i * 2) * .06, S[`t${i}z`]], qmul(qaxis(y1, i + T * .1), qaxis(x1, Math.sin(T * 1.2 + i) * .05))));
    M.hot.set(M.hot.home, qaxis(y1, -smooth(S.steam) * 1.5)); SOAPS.forEach((_, i) => M['soap' + i].set(add(M['soap' + i].home, [0, S.pd === i + 1 ? -.1 : 0, 0])));
    M.pump.set(add(M.pump.home, [0, S.bub === 1 ? -.35 - .2 * Math.sin(T * 9) : 0, 0]));
    if (S.towelK >= 1 && !sim.towelOn && clear([-5.2, TOP - .3, -1, -2.8, SILL + .4, 4.3])) sim.towelOn = true; M.towel.enable(!!sim.towelOn); M.towel.set(M.towel.home, M.towel.homeQ);
    M.flap.set(M.flap.home, qaxis(z1, smooth(S.flapK) * 1.75)); M.flap.enable(S.flapK < .3);
    for (let i = 0; i < 6; i++) M['tray' + i].set(tray(i, S.line)); [1, 1, -1, -1].forEach((k, i) => M['wheel' + i].set(M['wheel' + i].home, qaxis(y1, S.line * k / 2)));
    for (const i of [0, 1]) M['crank' + i].set(M['crank' + i].home, qaxis(y1, -S.line * 1.3));
    M.lid.set(add(M.lid.home, [-smooth((S.lidK - .15) / .85) * 4.1, -Math.min(1, S.lidK * 6) * .32, 0]));
    M.drum.set(DRUM, qaxis(z1, S.da)); const open = !S.dr; if (sim.drumOpen !== open) { sim.drumOpen = open; for (let i = 17; i <= 23; i++) M.drum.cols[i].setEnabled(!open); }
    M.port.set(M.port.home, qaxis(y1, -smooth(S.portK) * 2.1)); M.port.enable(S.portK < .02);
    M.exit_door.set(add(M.exit_door.home, [smooth(S.exit) * 5.3, 0, .5 * Math.min(1, S.exit * 6)]));
    const now = [S.bx, S.by, S.bz], bv = sim.bubLast && S.bub === 2 ? sub(now, sim.bubLast).map((x) => clamp(x / dt, -6, 6)) : [0, 0, 0]; sim.bubLast = S.bub === 2 ? now : null;
    for (const p of sim.players) {
      if (!p.local) continue; const i = p.index, f = p.feet, inside = S.bub === 2 && S.bw === i && p.alive;
      if (inside) { p.carry = { to: [S.bx, S.by - .1, S.bz], v: bv }; p.bubbled = true; } else if (p.bubbled) { p.carry = null; p.bubbled = false; }
      if (S.dr === 4 && !S.out && S.portK >= 1 && p.alive) { // out on a wave of foam
        p.from ??= p.pos; const k = S.foam, a = smooth(k / .45), b = smooth((k - .4) / .6), side = i ? .8 : -.8, mid = [DRUM[0] + side, 4.6, -11], end = [LAND[0] + side, .62, LAND[2]], to = k < .45 ? p.from.map((x, j) => lerp(x, mid[j], a)) : [lerp(mid[0], end[0], b), lerp(mid[1], end[1], b * b), lerp(mid[2], end[2], b)];
        p.carry = { to, v: p.lastTo ? sub(to, p.lastTo).map((x) => clamp(x / dt, -9, 9)) : [0, 0, 0] }; p.lastTo = to;
      } else if (p.from) { p.from = p.lastTo = null; p.carry = null; }
      if (p.alive) { this.air(sim, p, dt); if (S.dr && S.dr < 4) this.tumbled(sim, p, dt); } if (S.out) p.checkpoint = Math.max(p.checkpoint, 9); fairPlay(sim, p, dt);
    }
  },
  /** Warm air under the sock: it lifts you in a column that is blowing, and lets you down gently anywhere else. */
  air(sim, p, dt) {
    const S = sim.S, f = p.feet, v = p.vel; if (p.grounded || p.carry) p.chute = false; if (f[0] < 31 || f[2] > 5.5 || f[2] < -9.5) { if (f[2] > 5.5 || f[0] < 31) p.chute = false; if (!p.chute) return; }
    const i = VENTS.findIndex((q) => Math.abs(f[0] - q[0]) < 1.75 && Math.abs(f[2] - q[1]) < 1.6), a = i >= 0 ? S['a' + i] : 0;
    if (a > .5 && f[1] > 4.8) { if (!p.chute) { p.chute = true; sim.emit('chute', { p: p.index, pos: p.pos }); } const top = LIFT[i] + Math.max(0, a - 1.25) * 7.4 + Math.sin(sim.time * 2.4) * .12, want = clamp((top - f[1]) * 2.4, -2.5, 5.4), k = p.grounded ? 1 : 1 - Math.exp(-dt * 6.5), lift = p.grounded; p.body.setLinvel({ x: v[0] * (1 - dt * .8), y: v[1] + (want - v[1]) * k + 28 * dt * (1 - k * .5), z: v[2] * (1 - dt * .8) }, true); p.rising = lift || v[1] > .5; p.grounded = false; p.air = 1; }
    else if (p.chute && v[1] < -1.8) p.body.setLinvel({ x: v[0] * (1 - dt * 1.2), y: -1.8 + (v[1] + 1.8) * Math.exp(-dt * 8), z: v[2] * (1 - dt * 1.2) }, true);
  },
  /** What the turning drum does to a shaker, judged where you see it: on your own screen. */
  tumbled(sim, p, dt) {
    const S = sim.S, q = p.pos, h = sim.h; if (!inDrum(p.feet) || Math.abs(S.dw) < .4) { h.tilt[p.index] = 0; return; } const a = lean(q), r = Math.hypot(q[0] - DRUM[0], q[1] - DRUM[1]), g = Math.sign(S.dw), high = DR - r - .55; // how far the feet are off the wall
    for (const [k, z] of KNOBS) { const t = wrap(a - k - S.da) * DR; if (Math.abs(t) < .55 && Math.abs(q[2] - DRUM[2] - z) < 1.05 && high < .62 && p.invuln <= 0) { p.hurt([g * Math.cos(a) * .55, .85, 0], 7.5); return; } }
    // carried too far up the side: over you go
    h.tilt[p.index] = a * g > .98 && r > DR - 1.3 && p.boosted <= 0 ? h.tilt[p.index] + dt : 0; if (h.tilt[p.index] > .1 && p.invuln <= 0) { h.tilt[p.index] = 0; p.hurt([-Math.sin(a) * .5, .15, 0], 6); }
  },
};
