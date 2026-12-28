// Living room at sunset. 1 unit = 10 cm. Geometry and colliders come from tools/living.py; this file holds the rules.
// Route: footstool > sofa > trolley > mirrors > record player > bookshelf > mobile > mantelpiece > slide > vacuum > exit.
import { clamp, approach, smooth, lerp, add, qaxis, qmul, wrap } from '../../sim/vec.js';
import { Grid } from '../../sim/grid.js';

export const SEAT = 5.6, BEN = 6.2, DECK = 6.9, TOP = 13.7, MAN = 13.5;
export const BUTTONS = {
  drop: { pos: [-12, SEAT, 7.6], r: .75, cp: 1 },
  call: { pos: [-19.6, BEN, -15.3], r: .75, cp: 2 },
};
export const CUSH = [[-15.05, 1.6, 6.4], [-15.05, 1.6, 9.6]], PADC = [-8.2, SEAT + .3, 7.3], HOME = [2, 3.6], BAY = [-17, -12.1], TRY = 5.5;
export const MIR = [[-21, BEN + 1.25, -17.5], [-11, BEN + 1.25, -14.9]], SENSE = [-7.1, BEN + 1.15, -18.8], AIM = [Math.atan2(10, 2.6), Math.atan2(3.9, -3.9)], REST = [.35, -.9];
export const DISC = [-1.4, -16.6], ARM = [2.3, -18.9], RISE = DECK + .19, SLIDER = [-5.2, DECK + .4, -14.18], GREEN = [.4, .8], SPIN = 2.2;
export const LX = 14, RX = 15.9, STEPS = [[7.7, -14.4], [9.2, -16.6], [10.7, -14.4], [12.2, -16.6]], HANDS = [[BEN, -19], ...STEPS.slice(0, 3)];
export const PIVOT = [15.54, -5.39], REACH = 6.47, LEVEL = TOP - .1, FROM = 1.6234, TO = 3.019;
export const DOCK = [19, 17.6], VR = 1.68, DOOR = [16.9, 21.1], NAP = [24, 8.5];
const HX = 1.5, HZ = 1.2, SHELL = [-26.4, 6, -12.1, 3.6];

export const onCush = (f, i, h = 1) => Math.hypot(f[0] - CUSH[i][0], f[2] - CUSH[i][2]) < 1.5 && f[1] > .9 && f[1] < 1.6 + h;
export const onTrolley = (s, f) => Math.abs(f[0] - s.tx) < HX + .3 && Math.abs(f[2] - s.tz) < HZ + .3 && f[1] > TRY - .4 && f[1] < TRY + 2.2;
/** Which arrow of the remote is this shaker standing on? */
export function arrow(f) { const x = f[0] - PADC[0], z = f[2] - PADC[2], r = Math.hypot(x, z); if (r > 1.75 || r < .3 || Math.abs(f[1] - PADC[1]) > .7) return null; return Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z)]; }
export const inShag = (z) => z > -9.4 && z < 1.4;
export const onDisc = (f, h = 3) => Math.hypot(f[0] - DISC[0], f[2] - DISC[1]) < 2.85 && f[1] > DECK - .1 && f[1] < DECK + h;
const armAng = Math.atan2(ARM[1] - DISC[1], ARM[0] - DISC[0]);
/** How far round the record past the needle arm: small and negative is just before it. */
export const pastArm = (f) => wrap(Math.atan2(f[2] - DISC[1], f[0] - DISC[0]) - armAng);
export const stepAt = (i) => { const [y, z] = STEPS[i >> 1]; return [i % 2 ? LX - .72 : RX + .72, y, z]; };
export const bookAt = (i) => { const [y, z] = HANDS[i >> 1]; return [i % 2 ? RX + .3 : LX - .3, y + .8, z]; };
export const onStep = (f, i) => { const s = stepAt(i); return Math.abs(f[0] - s[0]) < .95 && Math.abs(f[2] - s[2]) < 1 && Math.abs(f[1] - s[1]) < .35; };
/** Position on the mobile: [along the leaf (+: the end that starts at the shelf), across it, height above it]. */
export function onLeaf(s, f) { const x = f[0] - PIVOT[0], z = f[2] - PIVOT[1], c = Math.cos(s.ma), n = Math.sin(s.ma), l = [x * c - z * n, x * n + z * c]; return [...l, f[1] - LEVEL - l[0] * Math.sin(s.mt)]; }
export const aboard = (s, f, h = 1.9) => { const l = onLeaf(s, f); return Math.abs(l[0]) < REACH + 1.45 && Math.abs(l[1]) < 1.45 && l[2] > -.5 && l[2] < h ? l : null; };
export const leafEnd = (s, k, d = REACH) => [PIVOT[0] + Math.cos(s.ma) * d * k, LEVEL + Math.sin(s.mt) * d * k, PIVOT[1] - Math.sin(s.ma) * d * k];
/** Which way to spray from end k (+1 or -1) so that the mobile turns towards the mantelpiece. */
export const puffDir = (s, k) => [Math.sin(s.ma) * k, 0, Math.cos(s.ma) * k];
export const eyeAt = (s) => [s.vx + Math.sin(s.vy) * 1.7, .6, s.vz + Math.cos(s.vy) * 1.7];
export const onBench = (f) => f[2] < -13.1 && f[1] > BEN - .35;
export const onMantel = (f) => f[0] > 23 && f[1] > MAN - .4 && f[2] < 3.3 && f[2] > -7.4;
const SOFA = (f) => f[0] > -13.4 && f[0] < 8.4 && f[2] > 4.6 && f[2] < 13.6;

/** Every puzzle has to be solved. Remembers how a shaker got where it is; anyone who slipped past goes back to their checkpoint. */
function fairPlay(sim, p, dt) {
  const S = sim.S, f = p.feet, [x, y, z] = f; if (!p.alive) { p.pass = null; return; } const cp = p.checkpoint;
  const m = p.pass ??= { sprung: cp >= 1, rode: cp >= 2, flew: cp >= 6, bad: 0 };
  if (p.grounded && y < 1.2) { m.sprung = m.rode = m.flew = false; } if (p.grounded && onTrolley(S, f) && S.tz < -8) m.rode = true; { const l = aboard(S, f); if (l && S.ma > TO - .25) m.flew = true; }
  let why = null;
  if (S.gone) { if (y > 4.6 && p.grounded) why = 'high'; }
  else if (onMantel(f)) { if (!m.flew) why = 1; }
  else if (y > TOP - .4 && x > LX - .4 && x < RX + .4 && z < -13) { if (S.lk < 8) why = 1; }
  else if (onBench(f)) { if (!m.rode && cp < 2) why = 1; else if (x > -6.1 && !S.lid) why = 1; else if (x > 4.4 && S.trk < 2) why = 1; }
  else if (SOFA(f) && y > SEAT - .3) { if (!m.sprung && !S.blanket) why = 1; }
  else if (y < 3 && p.grounded && cp >= 2 && !S.run) why = 'floor';
  m.bad = why ? m.bad + dt : p.grounded ? 0 : m.bad; if (m.bad > .3) { p.invuln = 0; p.die(why === 'floor' ? 'floor' : why === 'high' ? 'high' : 'shortcut'); }
}

export default {
  id: 'living', name: 'The living room', geo: 'living',
  smooth: ['q0', 'q1', 'blanketK', 'tx', 'tz', 'm0', 'm1', 'lidK', 'rec', 'sp', 'grillK', 'ext', 'ma', 'mt', 'runK', 'vx', 'vz', 'vy', 'eye', 'btn', 'exit'],
  checkpoints: [
    { spawn: [-22, 0, 15], yaw: 2.6 },
    { spawn: [-11.6, SEAT, 9.4], yaw: Math.PI / 2, box: [-13, SEAT - .2, 5, 6.4, SEAT + .6, 11], when: (S, p) => S.blanket || p.pass?.sprung },
    { spawn: [-17.4, BEN, -15.8], yaw: Math.PI / 2, box: [-28, BEN - .2, -20, -6.2, BEN + .5, -13.4], when: (S, p) => p.pass?.rode },
    { spawn: [-8, BEN, -15.6], yaw: Math.PI / 2, box: [-9.5, BEN - .2, -20, 4.4, BEN + 1.2, -13.4], when: (S) => S.lid },
    { spawn: [9.6, BEN, -16.4], yaw: Math.PI / 2, box: [8.1, BEN - .2, -20, 22, BEN + .5, -13.4], when: (S) => S.trk >= 2 },
    { spawn: [14.95, TOP, -15.2], yaw: 0, box: [14, TOP - .2, -20, 15.9, TOP + .5, -13.3], when: (S) => S.lk >= 8 },
    { spawn: [25.4, MAN, -3.4], yaw: 0, box: [23.4, MAN - .2, -7, 28, MAN + .5, 3], when: (S, p) => p.pass?.flew },
    { spawn: [8.4, 0, 2.2], yaw: .9, box: [-28, -.2, -13, 28, .6, 20], when: (S) => S.run },
  ],
  artifacts: [
    { id: 'ukulele', name: 'Sunset ukulele', note: 'Four strings, one song. Everybody in the house knows it by now.', pos: [2.4, 10.75, 12.1] },
    { id: 'cassette', name: 'Cassette player', note: 'Side A is rain on a window. Side B is more rain.', pos: [-25, BEN + 4.4, -14.8] },
    { id: 'clock', name: 'Mantel clock', note: 'It is always ten past teatime.', pos: [26.9, MAN + 4.35, -4.7] },
  ],
  props: {},

  setup(sim) {
    Object.assign(sim.S, { q0: 0, q1: 0, fling: 0, fw: 0, fp: 0, blanket: 0, blanketK: 0, tx: HOME[0], tz: HOME[1], auto: 0, m0: REST[0], m1: REST[1], lit: 0, lid: 0, lidK: 0, rec: 0, sp: 0, trk: 0, laps: 0, r1: -1, grillK: 0,
      lk: 0, ext: 0, ma: FROM, mt: 0, mob: 0, over: 0, run: 0, runK: 0, gone: 0, vs: 0, vx: DOCK[0], vz: DOCK[1], vy: Math.PI, vt: 0, hits: 0, eye: 0, btn: 0, bn: 0, ram: 0, suck: 0, hop: 0, exit: 0, done: 0, ...Object.fromEntries(Object.keys(BUTTONS).map((k) => ['b_' + k, 0])) });
    const free = (s, p, id) => !s.players.some((o) => o !== p && o.alive && o.using === id), one = (id, r, on, at) => ({ id, r, enabled: (s, p) => on(s.S, p) && free(s, p, id), at: (s) => at(s.S) }); // one shaker to a handle
    sim.handles = [0, 1].map((i) => one('mir' + i, 1.9, (S) => !S.lid, () => [MIR[i][0], BEN + .8, MIR[i][2]])).concat([one('slider', 1.5, (S) => S.lidK > .5 && S.trk < 2, () => SLIDER)], [...Array(8)].map((_, i) => one('book' + i, 1.45, (S) => S.lk === i, () => bookAt(i))));
    this.fresh(sim);
  },
  fresh(sim) { sim.grid = null; sim.h = { nap: null, told: sim.players.map((p) => p.tell?.[0] ?? 0), push: [null, null], wound: 8, cv: [0, 0], still: 0, empty: 0, tv: [0, 0], idle: [9, 9], sun: 0, phi: null, lapT: 0, mv: 0, mw: 0, bt: 0, turnT: 0, high: 0, hide: 0, sees: 0, v: 0 }; sim.flingSeen = sim.S.fling; sim.bnSeen = sim.S.bn; sim.ramSeen = sim.S.ram; sim.hopSeen = sim.S.hop; sim.fall = [0, 0]; sim.landT = [0, 0]; },
  onRestore(sim) {
    const S = sim.S; Object.assign(S, { q0: 0, q1: 0, m0: REST[0], m1: REST[1], lit: 0, sp: 0, laps: 0, ext: 0, ma: FROM, mt: 0, mob: 0, eye: 0, btn: 0, suck: 0 }); if (!S.auto || !S.lid) [S.tx, S.tz] = HOME; else [S.tx, S.tz] = BAY;
    if (S.gone) { S.vx = DOCK[0]; S.vz = DOCK[1]; S.vy = Math.PI; if (S.hits < 3) { S.hits = 0; S.vs = 1; } else S.vs = 5; } this.fresh(sim);
  },
  /** Nobody can lift a shaker past something that has to be worked out first, or off something that needs a steady rider. */
  still(sim, p) {
    const f = p.feet, S = sim.S, [x, y, z] = f, bench = z < -13 && y > BEN - 1; if (S.gone || y < SEAT - .2 && !S.blanket) return true;
    return bench && (!S.lid && x > -9.6 || S.trk < 2 && x > -6.2 && x < 5 || S.lk < 8 && x > 11.4) || !S.gone && (onTrolley(S, f) || Math.hypot(x - PADC[0], z - PADC[2]) < 2 && Math.abs(y - PADC[1]) < 1.6) || !!aboard(S, f, 3) || S.runK > 0 && z > -1 && z < 3 && x > 5.5 && x < 23.3 && y > .4;
  },

  // ---- things on wheels ------------------------------------------------------------
  /** Is there room for the trolley here? */
  room(sim, x, z) { if (x < SHELL[0] || x > SHELL[1] || z < SHELL[2] || z > SHELL[3]) return false; const R = sim.R, own = new Set([...sim.players.map((p) => p.collider.handle), ...sim.movers.trolley.cols.map((c) => c.handle)]); sim.boxy ??= new R.Cuboid(HX, 2.2, HZ); return !sim.world.intersectionWithShape({ x, y: 2.6, z }, { x: 0, y: 0, z: 0, w: 1 }, sim.boxy, R.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, undefined, undefined, (c) => !own.has(c.handle)); },
  /** ...and for the vacuum? */
  clearing(sim, x, z, more = 0) { const R = sim.R, own = new Set([...sim.players.map((p) => p.collider.handle), ...['vacuum', 'offbtn', 'slide'].flatMap((n) => sim.movers[n].cols.map((c) => c.handle))]); const ball = (sim.rounds ??= {})[more] ??= new R.Cylinder(.7, VR + .06 + more); /* as tall as a shaker, so it only goes where you can go too */ return !sim.world.intersectionWithShape({ x, y: .95, z }, { x: 0, y: 0, z: 0, w: 1 }, ball, R.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, undefined, undefined, (c) => !own.has(c.handle)); },

  /** A map of the free floor, made when it is first needed. In the very first moment of a game the shapes are not there yet: then even the sofa looks free, and the map is not kept. */
  floor(sim) { if (sim.grid) return sim.grid; const G = new Grid([-26, 26, -18, 18], .5, (x, z) => this.clearing(sim, x, z, .22)), f = G.flow(...DOCK); for (let c = 0; c < G.ok.length; c++) if (f.d[c] < 0) G.ok[c] = 0; if (!G.free(0, 9)) sim.grid = G; return G; }, // a little wider than it is, so it never scrapes along corners

  /** Rules. Only the host runs this; the results travel in sim.S. */
  host(sim, dt) {
    const S = sim.S, P = sim.players, h = sim.h, Q = P.map((p) => p.feet), up = (i) => P[i].alive, stands = (i) => up(i) && P[i].grounded;
    for (const k in BUTTONS) {
      const b = BUTTONS[k], on = P.some((p) => sim.onSpot(p, b.pos, b.r) && p.checkpoint >= b.cp) ? 1 : 0; // only for somebody who got here properly
      if (on !== S['b_' + k]) { S['b_' + k] = on; sim.emit('button', { on, pos: b.pos, id: k }); if (on && !S[{ drop: 'blanket', call: 'auto' }[k]]) sim.emit('win', { pos: b.pos }); }
    }
    // 1. Springy footstool: whoever lands on one cushion throws the one on the other, higher every time you press jump as you land
    h.wound = Math.max(8, h.wound - dt * .5); // the springs stay wound for a while, so one bad landing does not cost all the height
    P.forEach((p, i) => {
      const t = p.tell; if (t && t[0] !== h.told[i]) { h.told[i] = t[0]; const v = t[3] ? Math.min(17.2, Math.max(t[1] + 1.9, h.wound + .7)) : t[1] * .93; if (t[3]) h.wound = Math.max(h.wound, v); if (!h.push[i] || v >= h.push[i].v) h.push[i] = { v, k: 1 - t[2], t: .45 }; }
      const q = h.push[i], o = 1 - i; if (!q || S.gone) return; if ((q.t -= dt) < 0 || q.v < 5) { h.push[i] = null; return; }
      if (!up(o) || !onCush(Q[o], q.k, .8) || P[o].vel[1] > 5) return; h.push[i] = null; S.fw = o; S.fp = q.v; S.fling = (S.fling + 1) % 1000; // a friend who is hopping about is thrown as soon as they are low enough
    });
    for (const i of [0, 1]) { const on = P.some((p, j) => stands(j) && onCush(Q[j], i)) ? .42 : 0, k = 'q' + i; h.cv[i] += ((on - S[k]) * 260 - h.cv[i] * 13) * dt; S[k] = clamp(S[k] + h.cv[i] * dt, -.35, 1); }
    if (S.b_drop) S.blanket = 1; S.blanketK = approach(S.blanketK, S.blanket && !S.gone ? 1 : 0, dt / 1.3);
    // 2. Trolley: the arrows steer it. The shaggy rug holds it fast unless the rider blows backwards
    if (!S.gone) this.drive(sim, dt, Q, up);
    // 3. Two mirrors: each points where its holder looks, and creeps back when nobody holds it
    if (!S.lid) {
      for (const i of [0, 1]) {
        const p = P.find((q) => q.alive && q.using === 'mir' + i), k = 'm' + i; h.idle[i] = p ? 0 : h.idle[i] + dt; let to = REST[i], v = .25;
        if (p) { to = Math.atan2(p.aim[0], p.aim[2]); v = 1.5; if (Math.abs(wrap(to - AIM[i])) < .2) to = AIM[i]; } if (p || h.idle[i] > .8) S[k] += clamp(wrap(to - S[k]), -v * dt, v * dt);
      }
      const a = Math.abs(wrap(S.m0 - AIM[0])) < .05, b = a && Math.abs(wrap(S.m1 - AIM[1])) < .05; S.lit = b ? 2 : a ? 1 : 0; h.sun = b ? h.sun + dt : 0; if (h.sun > 1) { S.lid = 1; sim.emit('win', { pos: SENSE }); }
    } else { S.m0 = AIM[0]; S.m1 = AIM[1]; S.lit = 2; } // it stays put once it works
    S.lidK = approach(S.lidK, S.lid, dt / 2.2);
    // 4. Record: the slider sets the speed, the rider hops the needle arm. Only in the green, and each of you once
    {
      const op = P.some((p) => p.alive && p.using === 'slider'), on = [0, 1].filter((i) => up(i) && onDisc(Q[i])), r = on.length === 1 ? on[0] : -1; S.sp = clamp(S.sp + (op && S.trk < 2 ? .4 : S.trk >= 2 ? -.6 : -.2) * dt); S.rec += S.sp * SPIN * dt; h.lapT -= dt;
      if (r < 0 || P[r].tumble > 0 || S.trk < 2 && S.trk === 1 && r === S.r1) { if (h.on) { h.on = false; if (S.trk < 2) sim.emit('skip', { pos: [DISC[0], RISE, DISC[1]] }); } h.phi = null; } // a stumble costs time enough: finished rounds count
      else if (S.trk < 2) { if (h.who !== r) { h.who = r; S.laps = 0; } h.on = true; const a = pastArm(Q[r]); if (h.phi !== null && Math.abs(a - h.phi) < 1 && Math.sign(a) !== Math.sign(h.phi)) { if (a >= 0 && h.phi < 0) { if (S.sp > GREEN[0] - .05 && h.lapT <= 0) { S.laps++; h.lapT = 1.2; sim.emit('lap', { n: S.laps, pos: Q[r] }); } } else S.laps = Math.max(0, S.laps - 1); } h.phi = a || 1e-6; if (S.laps >= 3) { if (S.trk === 0) S.r1 = r; S.trk++; S.laps = 0; h.phi = null; sim.emit('win', { pos: [SLIDER[0], DECK, SLIDER[2]] }); } }
    }
    S.grillK = approach(S.grillK, S.trk / 2, dt / 1.6);
    // 5. Bookshelf: a pulled book pushes out a step on the other side. It stays out once somebody stands on it
    if (S.lk < 8) { const i = S.lk, pull = P.some((p) => p.alive && p.using === 'book' + i); S.ext = approach(S.ext, pull ? 1 : 0, dt / (pull ? .5 : 1)); if (S.ext > .85 && P.some((p, j) => stands(j) && onStep(Q[j], i))) { S.lk++; S.ext = 0; sim.emit('win', { pos: stepAt(i) }); } }
    this.balance(sim, dt, Q, up);
    // 7. Down the slide, and the chase
    if (!S.run && Q.every((f, i) => stands(i) && onMantel(f))) { S.run = 1; sim.emit('win', { pos: [23.4, MAN, 1] }); }
    if (S.run && !S.gone && Q.every((f, i) => stands(i) && f[1] < .5 && f[0] < 22 && !(f[0] > 5.5 && f[2] > -1.2 && f[2] < 3.2))) { h.down = (h.down || 0) + dt; if (h.down > .4) { S.gone = 1; S.vs = 1; h.bt = 0; sim.grid = null; } } else h.down = 0;
    S.runK = approach(S.runK, S.run && !S.gone ? 1 : 0, dt / 1.8);
    if (S.gone) this.vacuum(sim, dt, Q);
    S.exit = approach(S.exit, S.hits >= 3 && S.vs === 6 ? 1 : 0, dt / 1.8);
    if (!S.done && S.exit >= 1 && Q.every((f, i) => up(i) && f[0] > DOOR[0] - .2 && f[0] < DOOR[1] + .2 && f[2] > 18.5 && f[1] < 1.5)) { S.done = 1; sim.emit('levelDone', {}); }
  },

  drive(sim, dt, Q, up) {
    const S = sim.S, P = sim.players, h = sim.h, on = [0, 1].filter((i) => up(i) && onTrolley(S, Q[i])), rider = on[0] ?? -1, k = [0, 1].map((i) => up(i) && P[i].grounded ? arrow(Q[i]) : null).find(Boolean), home = Math.hypot(S.tx - HOME[0], S.tz - HOME[1]) < .15, bay = Math.hypot(S.tx - BAY[0], S.tz - BAY[1]) < .15;
    if (S.b_call) S.auto = 1; h.empty = on.length ? 0 : h.empty + dt; h.still = on.length && on.every((i) => P[i].grounded && Math.hypot(P[i].in.mx, P[i].in.mz) < .2) ? h.still + dt : 0;
    let want = [0, 0], goal = null;
    if (on.length < 2) h.two = 0;
    if (S.auto) { if (on.length) { if (h.still > .5 || h.go) goal = BAY; h.go = goal && !bay; } else { h.go = false; if (!S.run && Q.some((f, i) => up(i) && f[2] > -13 && f[1] < 10) && h.empty > .6) goal = HOME; } }
    else if ((!on.length && h.empty > 5 || on.length > 1 && (h.two = (h.two || 0) + dt) > 1.5 && S.tz > -11.7) && !home && !k) goal = HOME; /* also with both aboard: then nobody can steer */ else if (k) want = [k[0] * 3.3, k[1] * 3.3];
    if (goal) {
      if (h.goal !== goal || !h.map) { h.map ??= new Grid([SHELL[0], SHELL[1], SHELL[2], SHELL[3]], .4, (x, z) => this.room(sim, x, z)); h.goal = goal; h.flow = h.map.flow(...goal); }
      const n = Math.hypot(S.tx - goal[0], S.tz - goal[1]) < .9 ? goal : h.map.next(h.flow, S.tx, S.tz, 3); if (n) { const d = [n[0] - S.tx, n[1] - S.tz], l = Math.hypot(...d); if (l > .02) want = d.map((v) => v / l * Math.min(3.3, l * 6)); }
    } else if (k && inShag(S.tz)) { const blown = rider >= 0 && P[rider].spraying && -(P[rider].aim[0] * k[0] + P[rider].aim[2] * k[1]) > .45; S.stuck = blown ? 0 : 1; if (!blown) want = want.map((v) => v * .16); } else S.stuck = 0;
    if (!k || goal) S.stuck = 0;
    const hop = on.some((i) => !P[i].grounded); if (hop) want = [0, 0]; // it never drives out from under someone in the air
    const slow = (hop ? 14 : 5) * dt; h.tv = h.tv.map((v, i) => approach(v, want[i], slow));
    // never roll over somebody who is in the way
    const way = Q.some((f, i) => up(i) && f[1] < TRY - .7 && Math.abs(f[0] - S.tx - h.tv[0] * .2) < HX + .5 && Math.abs(f[2] - S.tz - h.tv[1] * .2) < HZ + .5 && (f[0] - S.tx) * h.tv[0] + (f[2] - S.tz) * h.tv[1] > 0); if (way) h.tv = [0, 0];
    for (const i of [0, 1]) { const d = h.tv[i] * dt; if (!d) continue; const x = S.tx + (i ? 0 : d), z = S.tz + (i ? d : 0); if (this.room(sim, clamp(x, SHELL[0], SHELL[1]), clamp(z, SHELL[2], SHELL[3]))) { S.tx = clamp(x, SHELL[0], SHELL[1]); S.tz = clamp(z, SHELL[2], SHELL[3]); } else { if (Math.abs(h.tv[i]) > 1.4) sim.emit('clonk', { pos: [S.tx, 2, S.tz] }); h.tv[i] = 0; } }
  },

  // 6. The mobile: it tips towards the heavier side. Level, with one of you at each end, spraying sideways turns it
  balance(sim, dt, Q, up) {
    const S = sim.S, P = sim.players, h = sim.h, L = Q.map((f, i) => up(i) ? aboard(S, f) : null), on = L.filter(Boolean), ends = on.length === 2 && L[0][0] * L[1][0] < 0 && L.every((l) => Math.abs(l[0]) > 3.6);
    if (Q.some((f, i) => up(i) && P[i].grounded && onMantel(f) && P[i].pass?.flew !== false)) S.over = 1;
    const waits = Q.some((f, i) => up(i) && f[1] > TOP - .5 && f[0] < 16.4 && f[2] < -12.9 && f[0] > 13.5);
    if (S.mob && !on.length && waits) S.mob = 0; const auto = S.over && on.length > 0 && on.every((l) => l[2] < .3), level = S.mob || auto;
    const want = level ? 0 : clamp(-.26 * on.reduce((a, l) => a + l[0] / REACH, 0), -.27, .27); h.mv += ((want - S.mt) * 9 - h.mv * 3.4) * dt; S.mt += h.mv * dt;
    if (S.mob) { S.ma = approach(S.ma, TO, dt * .3); h.mw = 0; return; }
    if (auto) h.mw = approach(h.mw, S.ma < TO - .3 ? .55 : .2, dt * .6); else if (!on.length) h.mw = approach(h.mw, S.ma > FROM + .01 ? -Math.min(.6, (S.ma - FROM) * 2) : 0, dt);
    else {
      let push = 0; if (on.length < 2) h.mw = approach(h.mw, S.ma > FROM + .01 ? -Math.min(.35, (S.ma - FROM) * 2) : 0, dt * .6); // somebody fell off: back it swings, so they can get on again
      if (ends && Math.abs(S.mt) < .11) P.forEach((p, i) => { if (p.spraying) { const d = puffDir(S, Math.sign(L[i][0])); push += clamp((p.aim[0] * d[0] + p.aim[2] * d[2]) * 1.35, -1, 1); } }); h.mw += (push * .3 - h.mw * .55) * dt;
    }
    S.ma += h.mw * dt; if (S.ma < FROM) { S.ma = FROM; h.mw = Math.max(0, h.mw); } if (S.ma > TO - .03) { S.mob = 1; sim.emit('win', { pos: leafEnd(S, -1) }); }
  },

  /** The free place furthest from both shakers, without driving past the one it wants. */
  away(G, S, Q) { const t = Q[S.vt]; let best = -99, to = DOCK; for (let c = 0; c < G.ok.length; c += 3) if (G.ok[c]) { const q = G.at(c), a = Math.min(...Q.map((f) => Math.hypot(q[0] - f[0], q[1] - f[2]))), l = Math.hypot(q[0] - S.vx, q[1] - S.vz) || 1, d = Math.hypot(t[0] - S.vx, t[2] - S.vz) || 1, v = Math.min(a, 13) - l * .25 - ((q[0] - S.vx) * (t[0] - S.vx) + (q[1] - S.vz) * (t[2] - S.vz)) / (l * d) * 4; if (v > best) { best = v; to = q; } } return to; },

  // 7. Robot vacuum. 1 waking, 2 hunting, 3 blinded, 4 dizzy with its button up, 5 driving home beaten, 6 home
  vacuum(sim, dt, Q) {
    const S = sim.S, P = sim.players, h = sim.h, up = (i) => P[i].alive; h.bt += dt; const G = this.floor(sim), was = S.vs, go = (s) => { S.vs = s; h.bt = 0; };
    if (S.vs >= 1 && S.vs <= 4 && P.some((p, i) => !up(i)) && h.bt > (S.vs === 1 ? 1.4 : 0)) { S.bn = (S.bn + 1) % 1000; Object.assign(S, { hits: 0, eye: 0, btn: 0, suck: 0, vx: DOCK[0], vz: DOCK[1], vy: Math.PI, vt: 1 - S.vt }); h.v = h.high = h.hide = 0; h.back = false; go(1); return; }
    const move = (vx, vz) => { let hit = false; for (const [dx, dz] of [[vx * dt, 0], [0, vz * dt]]) { if (!dx && !dz) continue; const x = clamp(S.vx + dx, -26, 26), z = clamp(S.vz + dz, -18, 18); if (this.clearing(sim, x, z) || !this.clearing(sim, S.vx, S.vz)) { S.vx = x; S.vz = z; } else hit = true; } return hit; };
    const steer = (x, z, speed, turn) => { const w = wrap(Math.atan2(x - S.vx, z - S.vz) - S.vy); S.vy += clamp(w, -turn * dt, turn * dt); h.v = approach(h.v, speed * Math.max(.12, Math.cos(Math.min(1.5, Math.abs(w)))), dt * 7); const x0 = S.vx, z0 = S.vz, hit = move(Math.sin(S.vy) * h.v, Math.cos(S.vy) * h.v);
      h.jam = hit && Math.hypot(S.vx - x0, S.vz - z0) < .4 * dt ? (h.jam || 0) + dt : 0; if (h.jam > .2) { const q = G.at(G.near(S.vx, S.vz)), l = Math.hypot(q[0] - S.vx, q[1] - S.vz) || 1, m = Math.min(l, 3 * dt); S.vx += (q[0] - S.vx) / l * m; S.vz += (q[1] - S.vz) / l * m; h.jam = l < .1 ? 0 : .3; } // caught on a corner: it wriggles free
      return hit; };
    S.btn = approach(S.btn, S.vs === 4 ? 1 : 0, dt * 3); if (S.vs !== 2) S.suck = 0;
    if (S.vs === 1) { // waking up; or after a knock it reels away from you both, turns to glare at the one it wants next, and only then comes
      S.eye = 0; const t = Q[S.vt]; if (!h.back) { h.v = 0; if (h.bt > 3.6) { h.turnT = 0; go(2); } }
      else { h.off ??= G.flow(...this.away(G, S, Q)); const n = h.bt < 2.3 && G.next(h.off, S.vx, S.vz, 5); if (n && Math.hypot(n[0] - S.vx, n[1] - S.vz) > .4) steer(n[0], n[1], 6.4, 4.5); else { h.v = 0; S.vy += clamp(wrap(Math.atan2(t[0] - S.vx, t[2] - S.vz) - S.vy), -3.5 * dt, 3.5 * dt); } if (h.bt > 3.3) { h.turnT = 0; h.back = false; go(2); } }
    }
    else if (S.vs === 2) {
      const n = S.hits, t = Q[S.vt], o = 1 - S.vt; h.turnT += dt; if (h.turnT > 15) { S.vt = o; h.back = true; h.off = null; go(1); return sim.emit('vac', { s: 1, pos: [S.vx, .6, S.vz] }); }
      if ((h.think = (h.think || 0) - dt) <= 0) { h.think = .2; h.path = G.flow(t[0], t[2]); } const e = h.path?.end, far = e ? Math.hypot(e[0] - t[0], e[1] - t[2]) : 9, d = Math.hypot(t[0] - S.vx, t[2] - S.vz), near = e && Math.hypot(e[0] - S.vx, e[1] - S.vz) < 1.6;
      const q = near && t[1] < 1 && far < 1.4 ? [t[0], t[2]] : near ? [t[0], t[2]] : G.next(h.path, S.vx, S.vz, 5) || [t[0], t[2]]; const salted = P.some((p, i) => i !== S.vt && up(i) && sim.sprayedAt(p, [S.vx, .6, S.vz], 1.9)); // sneezing slows it down, so whoever sprays can get back in front
      steer(q[0], q[1], [4.3, 4.8, 5.1][n] * (salted ? .6 : 1) * (1 - .055 * Math.min(6, S.bn)) /* a little slower after every catch */, [1.8, 2, 2.2][n]);
      // Up on the furniture or squeezed into a corner is no hiding place: it rams the furniture, or sucks you out
      h.high = t[1] > .95 && P[S.vt].grounded && d < 6.5 ? h.high + dt : Math.max(0, h.high - dt); if (h.high > 2.2) { h.high = 0; S.ram = (S.ram + 1) % 1000; sim.emit('clonk', { pos: [S.vx, .5, S.vz] }); }
      h.hide = near && t[1] < .95 && d < 7 && d > VR + .45 && h.v < 1.2 ? h.hide + dt : Math.max(0, h.hide - dt * 2); S.suck = h.hide > 1.6 ? 1 : 0;
      const eye = eyeAt(S), spray = P.some((p, i) => i !== S.vt && up(i) && sim.sprayedAt(p, eye, 1.4) && (Q[i][0] - S.vx) * Math.sin(S.vy) + (Q[i][2] - S.vz) * Math.cos(S.vy) > -.3); S.eye = clamp(S.eye + (spray ? dt / [2, 2.7, 3.4][n] * (1 + .12 * Math.min(6, S.bn)) : -dt / 12)); if (S.eye >= 1) { h.wob = 0; go(3); sim.emit('blind', { pos: eye }); }
    } else if (S.vs === 3) { h.wob += dt; S.vy += Math.sin(h.wob * 7) * 1.1 * dt; h.v = approach(h.v, 7.2, dt * 9); if (move(Math.sin(S.vy) * h.v, Math.cos(S.vy) * h.v) || h.bt > 2.6) { go(4); h.v = 0; sim.emit('crash', { pos: [S.vx, .5, S.vz] }); } }
    else if (S.vs === 4) {
      S.vy += Math.max(0, 1.2 - h.bt) * 5 * dt; S.eye = Math.max(0, 1 - h.bt / 6.5); const j = P.findIndex((p, i) => up(i) && p.grounded && Q[i][1] > .8 && Math.hypot(Q[i][0] - S.vx, Q[i][2] - S.vz) < .8 && h.bt > .35);
      if (j >= 0) { S.hits++; S.fw = j; S.hop = (S.hop + 1) % 1000; S.vt = 1 - S.vt; sim.emit('win', { pos: [S.vx, 1, S.vz] }); h.back = true; h.off = null; go(S.hits >= 3 ? 5 : 1); if (S.hits >= 3) h.path = null; } else if (h.bt > 6.5) { S.eye = 0; h.turnT = 0; go(2); }
    } else if (S.vs === 5) { S.eye = 0; if ((h.think = (h.think || 0) - dt) <= 0) { h.think = 1; h.path = G.flow(...DOCK); } const n = G.next(h.path, S.vx, S.vz, 5) || DOCK, d = Math.hypot(S.vx - DOCK[0], S.vz - DOCK[1]); if (h.bt > .8) steer(n[0], n[1], 4.4, 2.4); if (d < 1.3 || h.bt > 16) go(6); }
    if (S.vs === 6 && h.bt < 12) { h.nap ??= G.flow(...NAP); const n = G.next(h.nap, S.vx, S.vz, 4); if (n && Math.hypot(S.vx - NAP[0], S.vz - NAP[1]) > .4) steer(n[0], n[1], 3, 3); } // off to a corner, out of everybody's way
    if (was !== S.vs) sim.emit('vac', { s: S.vs, pos: [S.vx, .6, S.vz] });
  },

  /** Turns the shared state into moving geometry. Runs on both machines. */
  apply(sim, dt) {
    const S = sim.S, M = sim.movers, y1 = [0, 1, 0], z1 = [0, 0, 1], clear = (b) => sim.players.every((p) => !p.alive || !sim.inBox(p.feet, b));
    for (const i of [0, 1]) M['cush' + i].set(add(M['cush' + i].home, [0, -S['q' + i] * .42, 0]));
    if (S.blanketK >= 1 && !sim.blanketOn && clear([-13.2, -.2, -4, -10.8, 4.8, 5])) sim.blanketOn = true; if (S.gone) sim.blanketOn = false; M.blanket.enable(!!sim.blanketOn); M.blanket.set(M.blanket.home, M.blanket.homeQ);
    M.trolley.set([S.tx, 0, S.tz]);
    for (const i of [0, 1]) { const a = i ? AIM[0] + Math.PI : -Math.PI / 2, b = S['m' + i], x = Math.sin(a) + Math.sin(b), z = Math.cos(a) + Math.cos(b); M['mir' + i].set(M['mir' + i].home, qaxis(y1, Math.hypot(x, z) < .05 ? b + Math.PI / 2 : Math.atan2(x, z))); }
    M.lid.set(add(M.lid.home, [0, smooth(S.lidK) * 5.2, 0])); M.platter.set(M.platter.home, qaxis(y1, -S.rec)); const off = S.trk >= 2 ? 1 : 0; sim.armK = approach(sim.armK ?? off, off, dt); M.arm.set(M.arm.home, qaxis(y1, sim.armK * .95)); M.arm.enable(!off); M.slider.set(add(M.slider.home, [lerp(-.3, .4, S.sp), 0, 0]));
    M.grill.set(add(M.grill.home, [0, smooth(S.grillK) * 2.62, 0]));
    for (let i = 0; i < 8; i++) { const e = i < S.lk ? 1 : i === S.lk ? smooth(S.ext) : 0, s = i % 2 ? -1 : 1; M['step' + i].set(add(M['step' + i].home, [s * 1.5 * e, 0, 0])); M['book' + i].set(add(M['book' + i].home, [-s * .45 * (i === S.lk ? e : 0), 0, 0])); }
    M.mobile.set([PIVOT[0], LEVEL, PIVOT[1]], qmul(qaxis(y1, S.ma), qaxis(z1, S.mt)));
    M.slide.enable(S.runK >= 1); M.slide.set(M.slide.home, M.slide.homeQ);
    const wob = S.vs === 4 ? Math.sin(sim.time * 22) * .02 : 0; M.vacuum.set([S.vx, 0, S.vz], qmul(qaxis(y1, S.vy), qaxis(z1, wob))); M.offbtn.set([S.vx, .57 + smooth(S.btn) * .32, S.vz], qaxis(y1, S.vy)); M.offbtn.enable(S.btn > .5);
    M.exit_door.set(add(M.exit_door.home, [smooth(S.exit) * 5.0, 0, .5 * Math.min(1, S.exit * 6)]));
    const mine = (i) => sim.players[i].local && sim.players[i].alive ? sim.players[i] : null;
    if (S.fling !== sim.flingSeen) { sim.flingSeen = S.fling; const p = mine(S.fw); if (p && [0, 1].some((k) => onCush(p.feet, k))) { p.launch([0, S.fp, 0], 0); if (S.fp > 13.5) (p.pass ??= {}).sprung = true; sim.emit('boost', { p: p.index, pos: p.pos }); } }
    if (S.hop !== sim.hopSeen) { sim.hopSeen = S.hop; const p = mine(S.fw); if (p) { p.invuln = 1.2; p.launch([-Math.sin(S.vy) * 6, 9.5, -Math.cos(S.vy) * 6], .4); } }
    if (S.bn !== sim.bnSeen) { sim.bnSeen = S.bn; for (const p of sim.players) if (p.local && p.alive) { p.checkpoint = 7; p.invuln = 0; p.die('together'); } }
    const rammed = S.ram !== sim.ramSeen; sim.ramSeen = S.ram;
    for (const p of sim.players) {
      if (!p.local) continue; const i = p.index, f = p.feet, v = p.vel;
      // A landing on a cushion is felt on your own computer, and told to the host a moment later so a slightly late press still counts
      if (p.alive && !S.gone) { const k = [0, 1].findIndex((c) => onCush(f, c)); if (sim.landT[i] > 0 && (sim.landT[i] -= dt) <= 0) p.tell = [((p.tell?.[0] || 0) + 1) % 1000, sim.landV[i], sim.landK[i], p.eager > 0 ? 1 : 0]; if (!p.grounded && v[1] < 0) sim.fall[i] = Math.min(sim.fall[i], v[1]); else { if (sim.fall[i] < -4 && k >= 0) { (sim.landV ??= [])[i] = -sim.fall[i]; (sim.landK ??= [])[i] = k; sim.landT[i] = .12; } sim.fall[i] = 0; } }
      if (S.gone) p.checkpoint = Math.max(p.checkpoint, 7); // no way back from here, so nobody is sent back
      if (S.trk < 2 && p.alive && p.invuln <= 0 && onDisc(f)) { // the needle arm, or far too much speed
        const a = pastArm(f), r = Math.hypot(f[0] - DISC[0], f[2] - DISC[1]), out = [(f[0] - DISC[0]) / r, (f[2] - DISC[1]) / r]; if (S.sp > .22 && f[1] < RISE + .2 && Math.sin(a) * r > -.44 && Math.sin(a) * r < .05 /* once you are over it, its back does nothing */ && Math.cos(a) > 0 && r > .8 || S.sp > .95 && r > .75) p.hurt([out[0] * .5 || .3, .5, out[1] * .5], 6);
      }
      if (S.gone && p.alive) this.chased(sim, p, dt, rammed); fairPlay(sim, p, dt);
    }
  },
  /** What the vacuum does to a shaker, judged where you see it: on your own screen. */
  chased(sim, p, dt, rammed) {
    const S = sim.S, f = p.feet, d = [f[0] - S.vx, f[2] - S.vz], l = Math.hypot(...d) || 1, u = [d[0] / l, d[1] / l], b = p.body, v = p.vel;
    if (S.vs === 2 && l < VR + .42 && f[1] < .7 && p.invuln <= 0) { if (p.index === S.vt) return p.die('vacuum'); p.hurt([u[0] * .7, .45, u[1] * .7], 8); } // it only catches the one it wants; the other is knocked aside if (S.vs === 2 && l < VR + .2 && f[1] >= .7 && p.grounded && f[1] < 1.4) p.launch([u[0] * 6, 7, u[1] * 6], .3);
    if ((S.vs === 3 || S.vs === 5) && l < VR + .42 && f[1] < .7) p.hurt([u[0] * .6, .45, u[1] * .6], 7); if (p.checkpoint < 7) return;
    if (rammed && p.grounded && f[1] > .9 && f[1] < 5) { let to = null, bd = 9; for (let k = 0; k < 16; k++) for (const r of [2, 3.2, 4.4]) { const a = k * .3927, x = f[0] + Math.sin(a) * r, z = f[2] + Math.cos(a) * r, h = sim.world.castRay(new sim.R.Ray({ x, y: f[1] + .6, z }, { x: 0, y: -1, z: 0 }), 9, true, sim.R.QueryFilterFlags.EXCLUDE_DYNAMIC); if (Math.abs(x) > 27 || z < -13 || z > 19 || !h || f[1] + .6 - h.timeOfImpact > .3) continue; const w = r - Math.hypot(x - S.vx, z - S.vz) * .35; if (w < bd) { bd = w; to = [x - f[0], z - f[2]]; } } const t = .62; p.launch(to ? [to[0] / t, 7, to[1] / t] : [u[0] * 6, 7, u[1] * 6], .5); sim.emit('hurt', { p: p.index, pos: p.pos }); }
    if (S.suck && l < 8 && f[1] < 3 && p.index === S.vt) { const k = Math.min(1, dt * 9); b.setLinvel({ x: v[0] + (-u[0] * 7.5 - v[0]) * k, y: v[1], z: v[2] + (-u[1] * 7.5 - v[2]) * k }, true); }
  },
};
