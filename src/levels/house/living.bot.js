// What the computer partner knows about the living room. It reads the room fresh every step and does whichever job the human
// is not doing, so either of you can take either half of every puzzle, as Salt or as Pepper.
import { SEAT, BEN, DECK, TOP, MAN, CUSH, PADC, HOME, BAY, TRY, MIR, AIM, DISC, GREEN, RISE, LX, RX, FROM, VR, PIVOT, LEVEL, DOOR, onCush, onTrolley, arrow, inShag, onDisc, pastArm, stepAt, bookAt, onLeaf, aboard, leafEnd, puffDir, eyeAt, onBench, onMantel } from './living.js';
import { flat } from '../../sim/bot.js';
import { clamp } from '../../sim/vec.js';

const down = (s) => s.blanketK >= 1 && !s.gone, lid = (s) => s.lidK > .9, song = (s) => s.trk >= 2, open = (s) => s.grillK > .95, wake = (s) => s.gone, step = (i) => (s) => s.lk > i || s.lk === i && s.ext > .95;
const nodes = {
  fl: [-22, 0, 15], fa: [-22, 0, 8], g0: [-18.05, 0, 6.4], g1: [-18.05, 0, 9.6], c0: [-15.05, 1.55, 6.4], c1: [-15.05, 1.55, 9.6], fb: [-19.4, 0, 2.6], fc: [-19.4, .1, -5.6], b0: [-12, .1, -5.2], b1: [-12, 1.8, -.9], b2: [-12, 4, 2.6], b3: [-12, SEAT, 6],
  fd: [-7.8, .1, -7], fe: [5.4, .1, -7], ff: [6.4, 0, 2.8], fg: [-9, .1, 1], fh: [11.6, 0, 2], fi: [11.6, 0, 9], fj: [11.6, 0, 16.2], fk: [-4, 0, 16.4], fm: [-17.5, 0, 16.4], fn: [20, 0, 2], fo: [20, 0, 12], fp: [18, 0, -9], fq: [-20, 0, -11.6], fr: [15.5, 0, -11.8], a0: [12.4, 4.42, -5.3], a1: [14.4, 4.42, -5.3], af: [18.2, 0, -4.6],
  s0: [-12, SEAT, 7.6], s1: [-10.6, SEAT, 6.2], rm: [-8.2, SEAT + .3, 7.3], s2: [-5.6, SEAT, 6.4], s3: [-1, SEAT, 7.4], s4: [2.4, SEAT, 8.2], su: [2.4, SEAT, 9.8], se: [2, SEAT, 5.7], s5: [5.2, SEAT, 7.2], ut: [2.4, 9.7, 12.1], ua: [-5, 9.7, 12.1], ub: [-11, 9.7, 12.1], uc: [6, 9.7, 12.1], ar: [7.2, 7.4, 8],
  n0: [-17, BEN, -14.6], n1: [-19.6, BEN, -15.3], n2: [-22.4, BEN, -15.2], n3: [-23.5, BEN, -15.6], n8: [-23.5, BEN, -17.6], nt: [-25, BEN + 3.6, -14.8], m0: [-21.2, BEN, -16.2], n4: [-15, BEN, -15.8], m1: [-12.3, BEN, -14.9], n5: [-12.4, BEN, -16.6], n6: [-9.4, BEN, -16.4], n7: [-7.5, BEN, -16.6], n9: [-8.2, BEN, -14.6],
  d0: [-5.2, DECK, -17.3], d1: [-5.35, DECK, -15.1], d2: [-1.4, RISE, -14.6], d3: [2.7, DECK, -14.6], d4: [2.9, DECK, -16.4], h0: [4, BEN, -16.6], h1: [6.3, BEN, -16.6], h2: [9.4, BEN, -16.4], h3: [12.4, BEN, -16.8], h4: [17.5, BEN, -16.8], h5: [10.2, BEN, -14.6], h6: [20, BEN, -15.4],
  l0: [13.2, BEN, -19], r0: [16.7, BEN, -19], l1: [12.4, BEN, -16.2], r1: [17.5, BEN, -16.2], t0: [14.95, TOP, -16.4], t1: [14.95, TOP, -14.1], ...Object.fromEntries([...Array(8)].map((_, i) => ['p' + i, stepAt(i)])),
  k0: [24.4, MAN, -4.6], k1: [25.2, MAN, -2.6], k2: [25.4, MAN, -4.7], k3: [26.4, MAN, .2], k4: [24.3, MAN, 1], kt: [26.9, MAN + 3.7, -4.7],
};
const links = [
  ['fl', 'fa', 'walk'], ['fa', 'g1', 'walk'], ['fa', 'g0', 'walk'], ['g0', 'g1', 'walk'], ['g0', 'c0', 'jump'], ['g1', 'c1', 'jump'], ['c0', 'g0', 'drop'], ['c1', 'g1', 'drop'], ['g0', 'fb', 'walk'], ['fa', 'fb', 'walk'], ['fb', 'fc', 'walk'], ['fc', 'b0', 'walk'], ['b0', 'b1', 'walk', down], ['b1', 'b2', 'walk', down], ['b2', 'b3', 'walk', down],
  ['fl', 'fm', 'walk'], ['fm', 'fk', 'walk'], ['fk', 'fj', 'walk'], ['fj', 'fi', 'walk'], ['fi', 'fh', 'walk'], ['fh', 'ff', 'walk'], ['fh', 'fn', 'walk', (s) => !(s.runK > 0)], ['fn', 'fo', 'walk'], ['fo', 'fj', 'walk'], ['fn', 'fp', 'walk'], ['ff', 'fe', 'walk'], ['fe', 'fd', 'walk'], ['fd', 'b0', 'walk'], ['fd', 'fg', 'walk'], ['fc', 'fq', 'walk'], ['fp', 'fr', 'walk'], ['a0', 'a1', 'walk'], ['a1', 'af', 'drop'], ['af', 'fp', 'walk'], ['af', 'fn', 'walk'],
  ['b3', 's0', 'walk'], ['b3', 's1', 'walk'], ['s0', 's1', 'walk'], ['s1', 'rm', 'walk'], ['rm', 's2', 'walk'], ['s2', 's3', 'walk'], ['s3', 's4', 'walk'], ['s4', 'su', 'walk'], ['s3', 'se', 'walk'], ['s4', 'se', 'walk'], ['s4', 's5', 'walk'], ['se', 's5', 'walk'], ['ut', 'su', 'drop'], ['ua', 'ut', 'walk'], ['ub', 'ua', 'walk'], ['uc', 'ut', 'walk'], ['ar', 's5', 'drop'],
  ['n0', 'n1', 'walk'], ['n1', 'n2', 'walk'], ['n2', 'n3', 'walk'], ['n3', 'n8', 'walk'], ['nt', 'n2', 'drop'], ['n1', 'm0', 'walk'], ['n2', 'm0', 'walk'], ['n0', 'n4', 'walk'], ['n4', 'm1', 'walk'], ['n4', 'n5', 'walk'], ['m1', 'n5', 'walk'], ['n5', 'n6', 'walk'], ['n6', 'n7', 'walk'], ['n6', 'n9', 'walk'], ['n9', 'n7', 'walk'],
  ['n7', 'd0', 'jump', lid], ['d0', 'n7', 'drop'], ['d1', 'n9', 'drop'], ['n9', 'd1', 'jump', lid], ['d0', 'd1', 'walk'], ['d1', 'd2', 'walk', song], ['d2', 'd3', 'walk', song], ['d3', 'd4', 'walk', song], ['d4', 'h0', 'drop', song], ['h0', 'd4', 'jump'], ['h0', 'h1', 'walk', open], ['h1', 'h2', 'walk', open], ['h2', 'h3', 'walk'], ['h2', 'h5', 'walk'], ['h5', 'l1', 'walk'], ['h3', 'l1', 'walk'], ['h3', 'l0', 'walk'], ['h3', 'h4', 'walk'], ['h4', 'r0', 'walk'], ['h4', 'r1', 'walk'], ['h4', 'h6', 'walk'], ['h6', 'r1', 'walk'],
  ['r1', 'p0', 'jump', step(0)], ['l1', 'p1', 'jump', step(1)], ...[0, 1, 2, 3, 4, 5].map((i) => ['p' + i, 'p' + (i + 2), 'jump', step(i + 2)]), ['p6', 't0', 'jump'], ['p7', 't0', 'jump'], ['p0', 'r1', 'drop'], ['p1', 'l1', 'drop'], ...[2, 3, 4, 5, 6, 7].map((i) => ['p' + i, 'p' + (i - 2), 'drop']), ['t0', 't1', 'walk'],
  ['k0', 'k1', 'walk'], ['k0', 'k2', 'walk'], ['k1', 'k2', 'walk'], ['k1', 'k3', 'walk'], ['k1', 'k4', 'walk'], ['k3', 'k4', 'walk'], ['kt', 'k2', 'drop'],
];

for (const l of [...links]) { // long walks get places to aim for in between
  const [a, b, kind, open] = l, A = nodes[a], B = nodes[b], n = Math.ceil(Math.hypot(B[0] - A[0], B[2] - A[2]) / 6.5); if (kind !== 'walk' || n < 2) continue; let from = a;
  for (let i = 1; i < n; i++) { const k = `${a}_${b}${i}`; nodes[k] = A.map((v, j) => v + (B[j] - v) * i / n); if (Math.min(A[1], B[1]) < .05 && A[1] < .2 && B[1] < .2) nodes[k][1] = 0; links.push([from, k, kind, open]); from = k; } links.push([from, b, kind, open]); links.splice(links.indexOf(l), 1);
}

export const ORDER = ['start', 'stool', 'sofa', 'trolley', 'bench', 'hall', 'top', 'mobile', 'mantel', 'slide', 'floor'], rank = Object.fromEntries(ORDER.map((n, i) => [n, i]));
/** Which part of the room is this? */
export function zone(sim, f, old) {
  const S = sim.S, [x, y, z] = f; if (S.gone) return 'floor'; if (onTrolley(S, f) && !onBench(f)) return 'trolley'; if (onMantel(f)) return 'mantel'; if (S.runK > 0 && x > 5.4 && x < 23.5 && z > -1 && z < 3 && y > .35) return 'slide';
  if (y > TOP - .4 && x > 13.5 && x < 16.4 && z < -12.9) return 'top'; if (aboard(S, f)) return 'mobile'; if (z < -13 && y > BEN - .5) return x > 4.3 ? 'hall' : 'bench'; if (x > -13.1 && x < 8.1 && z > 4.6 && z < 13.4 && y > SEAT - .5) return 'sofa';
  if (x < -12.9 && x > -17.2 && z > 4.4 && z < 11.6 && y > .9) return 'stool'; if (y < 1.5 || y < TOP - 4 && (old === 'mobile' || old === 'top')) return 'start'; return old || 'start';
}
export const homeNow = (s) => Math.hypot(s.tx - HOME[0], s.tz - HOME[1]) < .5, atBench = (s) => s.tz < -11.7;
/** Which arrow of the remote brings the trolley closer to the bench? */
export const nextPush = (s) => (s.tz > -6.9 && s.tx > -8.5 ? [-1, 0] : s.tx > -15.7 && s.tz > -6.9 ? [0, -1] : s.tx > -15.7 ? [-1, 0] : [0, -1]);
export const arrowAt = (d) => [PADC[0] + d[0] * 1.1, PADC[1], PADC[2] + d[1] * 1.1];
export const mirrorSpot = (i) => nodes['m' + i];
/** Who stands where to get step i out: the puller and the climber each have a side, a place and a height. */
export const puller = (i) => (i % 2 ? 1 : -1), pullAt = (i) => (i < 2 ? (i ? 'r0' : 'l0') : 'p' + (i % 2 ? i - 3 : i - 1)), climbFrom = (i) => (i < 2 ? (i ? 'l1' : 'r1') : 'p' + (i - 2)), sideOf = (f) => (f[0] < 14.95 ? -1 : 1);
/** A spot further along the mobile on the way to distance d from its middle, round the hub. */
export function trail(s, f, d) { const l = onLeaf(s, f), k = Math.sign(d - l[0]) || 1, past = l[0] * k < 1 && d * k > 0, a = Math.abs(d - l[0]) < 1.1 ? d : l[0] + k * 1.1, w = past && Math.abs(l[0]) < 1.6 ? .85 : 0, c = Math.cos(s.ma), n = Math.sin(s.ma); return [PIVOT[0] + a * c + w * n, LEVEL + a * Math.sin(s.mt), PIVOT[1] - a * n + w * c]; }
/** Can the near end of the mobile be stepped or hopped onto? */
export const lowEnough = (s) => s.ma < FROM + .07 && leafEnd(s, 1, 5.6)[1] - TOP < 1.25;
export const discAt = (a, r = 1.9) => { const b = Math.atan2(-18.9 - DISC[1], 2.3 - DISC[0]) + a; return [DISC[0] + Math.cos(b) * r, RISE, DISC[1] + Math.sin(b) * r]; };
/** Which places are dead ends? Block the floor around a place: whatever is then cut off from the big rest is a trap. */
function ends(G) {
  if (G.ends) return G.ends; const E = G.ends = new Map(), dead = new Uint8Array(G.ok.length), seen = new Int32Array(G.ok.length), R = 5; let run = 0; for (let c = 0; c < G.ok.length; c += 7) if (G.ok[c]) E.set(c, 0);
  for (const c of E.keys()) {
    const [x, z] = G.at(c), from = ++run, parts = []; for (let k = 0; k < G.ok.length; k++) if (G.ok[k]) { const q = G.at(k); if (Math.hypot(q[0] - x, q[1] - z) < R) seen[k] = from; }
    for (let k = 0; k < G.ok.length; k++) if (G.ok[k] && seen[k] < from) { const q = [k]; seen[k] = ++run; for (let n = 0; n < q.length; n++) { const i = q[n] % G.w; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = q[n] + a + b * G.w; if (i + a < 0 || i + a >= G.w || !G.ok[m] || seen[m] >= from) continue; seen[m] = run; q.push(m); } } parts.push(q); }
    parts.sort((a, b) => b.length - a.length).slice(1).forEach((q) => q.forEach((k) => { dead[k] = 1; }));
  }
  for (const c of E.keys()) E.set(c, dead[c] ? 4 : 0); return E;
}
/** Somewhere on the floor that you reach well before the vacuum does, with another way out. */
export function flee(sim, f, old) {
  const G = sim.level.floor(sim), S = sim.S, me = G.flow(f[0], f[2]), it = G.flow(S.vx, S.vz); if (!me || !it) return old || [0, 14]; const E = ends(G); let best = -1e9, to = null;
  for (const [c, dead] of E) if (me.d[c] >= 0) {
    const a = me.d[c] * .5, b = it.d[c] * .5; if (a < 3) continue; const q = G.at(c), late = b - a * .85, v = Math.min(late, 11) - Math.abs(a - 10) * .3 - dead * 1.5 + (old && Math.hypot(q[0] - old[0], q[1] - old[1]) < 2 ? 2 : 0) - (late < 1.5 ? 6 : 0); if (v > best) { best = v; to = q; }
  }
  return to || old || [0, 14];
}
/** In front of its eye, a little to one side, so it cannot simply run you over. */
export function facing(sim, f, side) { const S = sim.S, a = Math.sin(S.vy), b = Math.cos(S.vy), G = sim.level.floor(sim), k = side || Math.sign((f[0] - S.vx) * b - (f[2] - S.vz) * a) || 1, t = sim.players[S.vt].feet, turn = ((t[0] - S.vx) * b - (t[2] - S.vz) * a) / (Math.hypot(t[0] - S.vx, t[2] - S.vz) || 1), at = (k2) => { const w = turn * k2 > .2 ? 4.5 : 3.1; return [S.vx + a * 3.9 + b * k2 * w, 0, S.vz + b * 3.9 - a * k2 * w]; }; // wider when it is about to turn this way
  const p = at(k); return G.near(p[0], p[2], 1.6) >= 0 ? p : at(-k); }
/** The next few steps across the floor. */
export function floorway(sim, f, to) { const G = sim.level.floor(sim); if (Math.hypot(to[0] - f[0], to[1] - f[2]) < 1.3) return [to[0], 0, to[1]]; const n = G.next(G.flow(...to), f[0], f[2], 4) || to; return [n[0], 0, n[1]]; }

const LEDGES = [
  { from: [.4, SEAT - .5, 7.4, 4.6, 10.6, 13.2], to: [2.4, 9.7, 12.1], when: (s) => !s.art_ukulele }, { from: [-26.2, BEN - .5, -17, -21.8, BEN + 5.4, -13.2], to: [-25, BEN + 3.6, -14.8], when: (s) => !s.art_cassette }, { from: [23.4, MAN - .5, -6.6, 28, MAN + 5.4, -2.6], to: [27, MAN + 3.7, -4.7], when: (s) => !s.art_clock },
];
/** Within reach of a treasure that needs a lift. */
export const lure = (s, f) => !s.art_ukulele && Math.abs(f[1] - SEAT) < .5 && flat(f, nodes.su) < 1 ? 'ukulele' : !s.art_cassette && Math.abs(f[1] - BEN) < .5 && (flat(f, nodes.n3) < .9 || flat(f, nodes.nt) < 1.7) ? 'cassette' : !s.art_clock && Math.abs(f[1] - MAN) < .5 && flat(f, nodes.k2) < .9 ? 'clock' : null;
export const TREAT = { ukulele: nodes.ut, cassette: nodes.nt, clock: nodes.kt };

export default {
  nodes, links,
  busy(b) { const f = b.me.feet, S = b.sim.S, z = zone(b.sim, f, b.mem.z); return ['stool', 'trolley', 'mobile', 'slide', 'floor'].includes(z) || onDisc(f) || b.me.boosted > 0 || !!b.mem.fly || !!b.me.using || !b.me.grounded; },
  safe(sim, p) { const f = p.feet, z = zone(sim, f); return ['start', 'sofa', 'bench', 'hall', 'top', 'mantel'].includes(z) && !(z === 'start' && f[1] > .4) && !(z === 'sofa' && f[1] > SEAT + .7) && !(z === 'bench' && (f[1] > DECK + .05 || onDisc(f))) && !(z === 'hall' && f[1] > BEN + .6) && !(z === 'mantel' && f[1] > MAN + 1); },

  think(b) {
    const sim = b.sim, S = sim.S, me = b.me, hu = b.human, m = b.mem, f = me.feet, hf = hu.feet;
    if (me.grounded || !m.z || S.gone) m.z = zone(sim, f, m.z); if (hu.grounded || !m.hz || S.gone) m.hz = zone(sim, hf, m.hz); const z = m.z, h = m.hz, zr = rank[z], hr = rank[h];
    if (z === 'floor') return this.chase(b);
    if (z === 'stool' && !S.blanket) return this.bounce(b, h, hr);
    if (me.boosted > 0 && !m.fly) m.fly = LEDGES.find((l) => l.when(S) && sim.inBox(f, l.from));
    if (m.fly) { if (f[1] > m.fly.to[1] + .12) b.steer(m.fly.to[0], m.fly.to[2], { bold: true }); if (me.grounded && b.held('landed', true) > .15) { m.fly = null; b.held('landed', false); } if (!me.grounded) b.held('landed', false); return; }
    if (m.boost?.t > 0) { b.say('Up you go!'); return void b.boost(m.dir); }
    if (!me.grounded) { if (z === 'slide' || S.runK >= 1 && f[0] < 23.6 && f[0] > 5 && f[2] > -1 && f[2] < 3) b.steer(f[0] - 5, 1, { bold: true, hop: false }); return; }
    // F calls us over for a lift
    if (b.call > 0 && z === h && ['sofa', 'bench', 'hall', 'mantel', 'top'].includes(z) && !hu.using && !onDisc(hf)) {
      if (flat(hf, f) > 1.9 || Math.abs(hf[1] - f[1]) > .8) { b.say('Coming!'); b.call = Math.max(b.call, 5); if (b.held('fetch', true) > 3.5 && hu.grounded) return void b.rejoin(); return void b.near(1.1); }
      b.held('fetch', false); if (b.lift || LEDGES.some((l) => l.when(S) && sim.inBox(hf, l.from))) { b.say('Up you go!'); m.dir = null; return void b.boost(); } if (b.explain()) return;
    } else b.held('fetch', false);
    // Someone got ahead and there is no way to follow: catch up
    if (b.held('behind', hr >= rank.bench && zr < rank.sofa || hr >= rank.hall && zr < rank.bench || hr >= rank.top && h !== 'mobile' && zr < rank.hall || hr >= rank.slide && zr < rank.top || zr >= rank.top && hr <= rank.bench && S.lk < 8) > 3) return void b.lost();
    const l = z === h && lure(S, hf); if (l && b.held('lure', Math.hypot(hu.vel[0], hu.vel[2]) < 1.5) > .7) { b.say('Something shiny up there. Hold still!'); const t = TREAT[l], d = flat(t, hf) || 1; m.dir = [(t[0] - hf[0]) / d, 0, (t[2] - hf[2]) / d]; return void b.boost(m.dir); } if (!l) b.held('lure', false);
    switch (z) {
      case 'start': case 'stool': return this.start(b, h, hr);
      case 'sofa': return this.sofa(b, h, hr);
      case 'trolley': return this.ride(b, h, hr);
      case 'bench': return S.lid ? this.record(b, h, hr) : this.mirrors(b, h, hr);
      case 'hall': return this.shelf(b, h, hr);
      case 'top': case 'mobile': return this.mobile(b, z, h, hr);
      case 'slide': return void b.steer(f[0] - 5, 1, { bold: true, hop: false });
      default: return this.mantel(b, h, hr);
    }
  },

  start(b, h, hr) {
    const S = b.sim.S, hf = b.human.feet, m = b.mem, f = b.me.feet; if (S.run) { b.say('Down here! Watch out for that vacuum'); return void (f[0] > 4.6 && f[2] > -1.4 && f[2] < 3.4 ? b.steer(2, 1.6, { bold: true }) : 0); } if (S.blanket) { if (hr >= rank.sofa) b.say(''); else b.say('Walk up the blanket!'); return void (S.blanketK >= 1 ? hr < rank.sofa && b.patience < 6 && flat(hf, b.me.feet) > 5 && b.me.feet[1] < 1 ? b.near(3) : b.goto('b3') : b.goto('g0')); }
    if (hr >= rank.sofa) { b.say('Stand on the pad up there to drop the blanket!'); return void b.goto('g0'); }
    m.cu = onCush(hf, 0) ? 1 : onCush(hf, 1) ? 0 : m.cu ?? 1; if (h !== 'stool' && hf[2] > 12 && b.patience < 3) { b.say('See that footstool? Follow me!'); return void b.near(); }
    b.say(h === 'stool' ? 'Coming!' : 'Jump onto the other cushion!'); b.goto('c' + m.cu);
  },
  bounce(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, v = me.vel, hu = b.human, hf = hu.feet, m = b.mem, c = [0, 1].reduce((a, k) => (Math.abs(f[2] - CUSH[k][2]) < Math.abs(f[2] - CUSH[a][2]) ? k : a), 0), k = m.cu = me.grounded && onCush(f, c) && !(onCush(hf, c, 9) && hu.grounded) ? c : m.cu ?? c, at = CUSH[k], o = b.out;
    if (!me.grounded) {
      const top = f[1] + Math.max(0, v[1]) ** 2 / 56; if (top > 6.25 && (S.fp > 16.4 || hr >= rank.sofa || f[1] > 6 && m.leap)) m.leap = true; if (m.leap && v[1] < 0 && f[1] < 5.2) m.leap = false;
      if (m.leap) { b.say('Wheee! I\'m going for the sofa!'); if (f[1] > 3.5) b.steer(-11.2, 7.8, { bold: true, hop: false }); return; }
      b.steer(at[0], at[2], { bold: true, hop: false }); b.say('Press Space just as you land!'); o.jump = v[1] < -3 && f[1] < 1.5 - v[1] * .16; return;
    }
    m.leap = false; b.steer(at[0], at[2], { bold: true, hop: false, stop: .15 }); b.want = false; if (hr >= rank.sofa) return b.say('Stand on the pad up there to drop the blanket!'); if (h !== 'stool') return b.say('Jump onto the other cushion!');
    if (Math.abs(f[2] - at[2]) > .8) return; b.say(S.fp > 13 ? 'Higher! Steer for the sofa when you fly over it' : 'Jump, and press Space again just as you land. We throw each other higher'); if (hu.grounded && b.held('calm', true) > (m.go || 1.4)) { o.jump = true; if (b.held('calm', true) > (m.go || 1.4) + .4) b.held('calm', false); } if (!hu.grounded) b.held('calm', false);
  },

  sofa(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem; if (f[1] > SEAT + 1.5) { b.say('Coming down'); return void (b.held('admire', true) > .5 && b.goto('s4')); } b.held('admire', false);
    if (!S.blanket) { b.say('I\'ll drop the blanket for you'); return void b.goto('s0'); } if (hr < rank.sofa) { b.say('Walk up the blanket!'); return void b.goto('s1'); }
    if (hr >= rank.bench) { // our turn to be fetched
      if (!S.auto) { b.say('Stand on the pad over there to send the trolley back for me'); return void b.goto('se'); } b.say('Here comes the trolley'); if (!homeNow(S)) return void b.goto('se'); if (b.goto('se')) b.hopTo([S.tx, TRY, S.tz]); return;
    }
    if (h === 'trolley') m.job = 'drive'; else if (hu.grounded && arrow(hf)) m.job = b.held('takes', true) > .6 ? 'ride' : m.job; else { b.held('takes', false); m.job ??= 'drive'; } if (b.patience > 14 && h === 'sofa' && !arrow(hf)) m.job = 'drive';
    if (m.job === 'ride') { b.say(homeNow(S) ? 'You steer. I\'ll ride!' : 'Bring the trolley back for me'); if (b.goto('se') && homeNow(S)) b.hopTo([S.tx, TRY, S.tz]); return; }
    if (h === 'trolley' && !atBench(S)) { const d = nextPush(S), a = arrowAt(d); b.say(S.stuck ? 'Stuck in the rug! Turn round, face away and hold Shift' : 'Hold on tight!'); if (flat(f, nodes.rm) > 2.4) return void b.goto('rm'); return void b.steer(a[0], a[2], { bold: true, hop: false }); }
    b.say(h === 'trolley' ? 'Jump onto the bench!' : 'I\'ll steer with the remote. You ride on the trolley'); if (flat(f, nodes.rm) > .4) b.goto('rm'); 
  },
  ride(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, o = b.out, m = b.mem; if (h === 'trolley' && !S.auto) { b.say('One of us has to steer! I\'ll go'); if (homeNow(S)) return void b.hopTo(nodes.se); }
    if (atBench(S) && (!S.auto || Math.hypot(S.tx - BAY[0], S.tz - BAY[1]) < .3)) return void b.hopTo([S.tx, BEN, -14.7]); if (flat(f, [S.tx, 0, S.tz]) > .35) b.steer(S.tx, S.tz, { bold: true, hop: false }); b.want = false;
    if (S.auto) { b.say('Here I come!'); return; } const d = arrow(b.human.feet); if (!d) { b.say('Stand on the arrows of the remote to steer me'); return; } b.say(inShag(S.tz) ? 'I\'ll blow us through the rug!' : 'Round the table, then to the TV bench!');
    if (inShag(S.tz)) { o.aim = [-d[0], 0, -d[1]]; o.look = Math.atan2(-d[0], -d[1]); o.spray = true; }
  },

  mirrors(b, h, hr) {
    const S = b.sim.S, f = b.me.feet, hu = b.human, hf = hu.feet, m = b.mem; if (f[1] > BEN + 1.5) { b.say('Coming down'); return void (b.held('admire', true) > .5 && b.goto('n2')); } b.held('admire', false);
    if (hr < rank.bench) { b.say(S.auto ? 'Jump onto the trolley and stand still. It drives by itself' : 'I\'ll send the trolley back for you'); return void b.goto(S.auto ? 'n1' : 'n1'); }
    if (hu.using?.startsWith('mir')) m.mi = 1 - +hu.using.slice(-1); else { const d = [0, 1].map((i) => flat(MIR[i], hf)); if (Math.min(...d) < 1.7) m.mi = d[0] < d[1] ? 1 : 0; } m.mi ??= 1; const i = m.mi, at = mirrorSpot(i);
    b.say(b.me.using ? (S.lit ? 'I\'ve got it! Turn yours to the black sensor' : i ? 'Shine the light at my mirror!' : 'I\'m sending the light to your mirror') : 'You take one mirror, I\'ll take the other'); if (b.goto('m' + i, .3) || b.me.using) { b.steer(at[0], at[2], { hop: false, stop: .15 }); b.out.grab = true; const a = AIM[i]; b.out.aim = [Math.sin(a), 0, Math.cos(a)]; b.out.look = a; }
  },
  record(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem, o = b.out, i = b.index; if (f[1] > BEN + 1.5 && f[0] < -20) return void b.goto('n2');
    if (hr < rank.bench) { b.say('Jump onto the trolley and stand still. It drives by itself'); return void b.goto('n4'); }
    if (song(S)) { if (onDisc(f)) { b.say('What a tune! Through the speaker'); return void (S.sp < .1 ? b.goto('d3') : 0); } b.say(hr >= rank.hall ? '' : 'The speaker is open. This way!'); return void (S.grillK > .95 ? b.goto('h2') : b.goto('d3')); }
    if (S.lidK < .9) { b.say('The lid is opening!'); return void b.goto('n6'); }
    m.rider = S.trk === 1 ? S.r1 !== i : onDisc(hf) ? false : hu.using === 'slider' || flat(hf, nodes.d1) < 1 && b.held('sl', true) > .8 ? true : m.rider ?? false; if (flat(hf, nodes.d1) > 1.3) b.held('sl', false);
    if (m.rider) {
      if (!onDisc(f)) { b.say('I\'ll ride. You hold E at the slider'); if (onDisc(hf)) b.say('Step off! My turn to ride'); if (b.goto('d0') && !onDisc(hf) && S.sp < .3) b.steer(-3.2, -16.9, { bold: true, hop: false }); if (flat(f, nodes.d0) < 1.4 && f[0] > -4.9 && !onDisc(hf)) b.steer(-3.2, -16.9, { bold: true, hop: false }); return; }
      return this.spin(b);
    }
    if (onDisc(f)) { b.say(S.trk === 1 ? 'Your turn on the record!' : 'You ride, I\'ll step off'); const q = nodes.d0; return void (S.sp < .22 || pastArm(f) > .4 || pastArm(f) < -2 ? b.steer(q[0], q[2], { bold: true, hop: false }) : this.spin(b)); }
    b.goto('d1', .3); if (!onDisc(hf)) { b.say(S.trk === 1 ? 'Your turn! Step onto the record' : 'Step onto the record. I\'ll work the slider'); return; }
    b.say(S.laps ? `${S.laps} of 3! Jump over the arm again` : 'Here it goes! Jump over the needle arm'); if (flat(f, nodes.d1) < .8 && b.held('ready', true) > .8) { o.grab = m.fast = S.sp < (m.fast ? .62 : .52); } if (!onDisc(hf)) b.held('ready', false);
  },
  /** Riding the record: stay on the grooves and hop the arm. */
  spin(b) {
    const S = b.sim.S, f = b.me.feet, a = pastArm(f), r = Math.hypot(f[0] - DISC[0], f[2] - DISC[1]) || 1; b.say(S.sp < GREEN[0] ? 'Faster! Hold E on the slider' : S.sp > GREEN[1] ? 'Too fast! Let go!' : 'Just right! Keep it in the green'); b.want = false;
    if (S.sp > .15 && a < 0 && a * r > -1.05 - S.sp * .4) return void b.hopTo(discAt(1.0)); const u = [(f[0] - DISC[0]) / r, (f[2] - DISC[1]) / r]; if (Math.abs(r - 1.9) > .15) { b.out.mx = u[0] * (1.9 - r) * 1.6; b.out.mz = u[1] * (1.9 - r) * 1.6; }
  },

  shelf(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem, i = S.lk; if (S.lk >= 8) { b.say(hr >= rank.top ? '' : 'All the steps are out. Up we go!'); return void b.goto('t0'); }
    if (hr < rank.hall) { b.say('Come through the speaker!'); return void b.goto('h2'); } if (f[0] < 10.8) return void b.goto('h3');
    if (hf[0] < 11.5 && b.patience < 4 && !m.sd) { b.say('A bookshelf! One of us climbs on each side'); return void b.goto('h3'); }
    const hs = sideOf(hf); if (Math.abs(hf[0] - 14.95) > .8 && b.held('hs' + hs, true) > .5) m.sd = -hs; b.held('hs' + -hs, false); m.sd ??= 1; const mine = m.sd;
    if (puller(i) === mine) { const n = pullAt(i), at = nodes[n]; b.say(S.ext > .95 ? 'Your step is out. Jump!' : i ? 'I\'ll pull the next book for you' : 'I\'ll pull the red book. A step comes out on your side'); if (b.goto(n, .3) || me.using) { b.steer(at[0], at[2], { hop: false, stop: .15 }); b.out.grab = true; b.out.look = Math.atan2(-mine, 0); } return; }
    b.say(hu.using ? '' : 'Pull the red book on your side. Hold E!'); if (step(i)(S)) return void b.goto('p' + i); b.goto(climbFrom(i));
  },

  mobile(b, z, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem, o = b.out, L = aboard(S, f), H = aboard(S, hf), on = z === 'mobile' && !!L, go = (d) => { const p = trail(S, f, d); b.steer(p[0], p[2], { bold: true, hop: false, stop: .05 }); };
    if (hr < rank.top) { b.say(S.lk < 8 ? 'I\'ll wait up here' : 'Climb the steps!'); if (on) return void go(8); return void b.goto('t1'); }
    if (S.mob && on) { b.say(h === 'mobile' ? 'We\'re there! Step across' : ''); if (L[0] < -5.9) return void b.steer(nodes.k0[0], nodes.k0[2], { bold: true, hop: false }); return void go(-6.6); }
    if (S.over) { // the other one is across: it swings back by itself for whoever is left
      if (on) { b.say('Here I come!'); b.want = false; return void go(-6); } b.say(''); b.goto('t1'); if (S.ma < FROM + .05 && Math.abs(S.mt) < .08 && flat(f, nodes.t1) < .5) { const p = leafEnd(S, 1, 5.4); b.hopTo([p[0], p[1], p[2]]); } return;
    }
    if (H && !on) m.far = false; else if (H && on) m.far = L[0] < H[0]; else if (!on) m.far = b.patience > 6 || hr < rank.top ? true : m.far ?? false; b.want = false;
    if (on) {
      if (m.far) { if (!H) { b.say('Hop on! I\'ll keep it level'); return void go(-3.6); } } else if (!H) { b.say('You go first, past the middle'); return void b.steer(nodes.t1[0], nodes.t1[2], { bold: true }); }
      go(m.far ? -6.1 : 6.1); const e = Math.sign(L[0]), ends = Math.abs(L[0]) > 4 && Math.abs(H[0]) > 3.4; if (!ends || Math.abs(S.mt) > .13) { b.say('Stand on the round end, so it stays level'); return; }
      b.say('Now blow sideways! Face the way I face and hold Shift'); const d = puffDir(S, e); o.aim = d; o.look = Math.atan2(d[0], d[2]); o.spray = true; return;
    }
    if (m.far) { b.say('I\'ll walk past the middle. Then you hop on'); if (b.goto('t1', .5) && S.ma < FROM + .07) { const p = leafEnd(S, 1, 5.6); b.hopTo(p); } return; }
    if (H && H[0] < -2.4 && lowEnough(S)) { b.say('Coming aboard!'); if (b.goto('t1', .5)) b.hopTo(leafEnd(S, 1, 5.4)); return; } b.say(H ? 'Go on, just past the middle' : 'Walk along the wooden leaf, past the middle. I\'ll hop on after you'); b.goto('t0');
  },
  mantel(b, h, hr) {
    const S = b.sim.S, f = b.me.feet, m = b.mem; if (f[1] > MAN + 1.5) { b.say('Coming down'); return void (b.held('admire', true) > .5 && b.goto('k2')); } b.held('admire', false);
    if (hr < rank.mantel && !S.run) { b.say(S.ma > FROM + .1 ? 'The mobile is swinging back for you' : 'Step onto the leaf. It brings you over'); return void b.goto('k1'); } if (S.runK < 1) return void b.goto('k1');
    if (hr >= rank.slide || hr < rank.top || b.patience > 8) { if (f[0] < 24.9 && Math.abs(f[2] - 1) < .9) b.steer(20, 1, { bold: true, hop: false }); else b.goto('k4', .4); return; } b.say('A slide! After you'); b.goto('k1');
  },

  // The robot vacuum: run when it wants us, spray its eye when it wants them, jump on the button when it is dizzy
  chase(b) {
    const sim = b.sim, S = sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem, o = b.out, d = Math.hypot(f[0] - S.vx, f[2] - S.vz), mine = S.vt === b.index; b.stuck = 0; if (!me.grounded && !(S.vs === 4)) return;
    const walk = (to) => { if (!(m.wt > b.time) || !m.wp) { m.wt = b.time + .15; m.wp = floorway(sim, f, to); } b.steer(m.wp[0], m.wp[2], { bold: true, hop: false, stop: .2 }); };
    const run = () => { if (!(m.ft > b.time)) { m.ft = b.time + .45; m.fp = flee(sim, f, m.fp); m.wp = null; } walk(m.fp); };
    if (S.vs >= 5) { b.say(S.exit >= 1 ? 'We did it! Out through the door' : 'It\'s going home. We did it!'); if (S.exit < 1) return void (d < 4 ? run() : 0); if (Math.hypot(hf[0] - 19, hf[2] - 20) > 9 && b.patience < 6 && f[2] > 15) return; return void (f[2] > 17 && Math.abs(f[0] - 19) < 2.4 ? b.steer(hf[0] > 19 && hf[2] > 18 ? 18.1 : 19.9, 20.6, { bold: true }) : walk([19, 17.6])); }
    if (S.vs === 1) { b.say(mine ? 'It wants me next! Get ready to spray its eye' : S.hits ? 'It wants you next. Run!' : 'It\'s waking up! When it chases one of us, the other sprays its eye'); return void (d < 9 ? run() : 0); }
    if (S.vs === 3) { b.say('It can\'t see! Keep away'); return void (d < 5 ? run() : 0); }
    if (S.vs === 4) {
      const hd = Math.hypot(hf[0] - S.vx, hf[2] - S.vz); b.say('Now! Jump on the red button!'); m.dizzy = b.held('dizzy', true); if (hd < d + 1.5 && hd < 6 && m.dizzy < 3.2 && b.patience < 1.5) return; if (d > 2.7) return void walk([S.vx + (f[0] - S.vx) / d * 2.3, S.vz + (f[2] - S.vz) / d * 2.3]); if (me.grounded) b.hopTo([S.vx, .9, S.vz]); return;
    }
    b.held('dizzy', false); if (mine) { b.say('It\'s after me! Spray its eye!'); run(); if (d < 2.9 && me.grounded) o.dash = b.time % .5 < .2; return; }
    b.say('Keep running! I\'ll spray its eye'); const p = facing(sim, f), e = eyeAt(S); walk([p[0], p[2]]); const t = Math.hypot(e[0] - f[0], e[2] - f[2]) < 5.6 ? e : d < 5.4 ? [S.vx, .6, S.vz] : null; if (t) { o.aim = t.map((v, i) => v - me.nozzle[i]); o.spray = true; }
  },
};
