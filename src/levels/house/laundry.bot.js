// What the computer partner knows about the bathroom and laundry. It reads the room fresh every step and does whichever job the
// human is not doing, so either of you can take either half of every puzzle, as Salt or as Pepper.
import { RIM, TOP, SILL, TAB, FAR, HIGH, BOARD, HOME, SOAPS, ROUNDS, RING, TRAY, VENTS, PADS, DRUM, DR, KNOBS, STOP, SPEED, DOOR, upBoard, onBoard, strip, aboard, tray, trayUnder, hopOver, boarding, hopsNow, inDrum, lean, onCounter, onLedge, onTable, onFar, onDryer, onWasher } from './laundry.js';
import { flat } from '../../sim/bot.js';
import { clamp, wrap, sub, len } from '../../sim/vec.js';

const towel = (s) => s.towelK >= 1, flap = (s) => s.flapK > .9, lid = (s) => s.lidK >= 1 && !s.dr, bath = (s) => !s.out;
const nodes = {
  fl: [-30, 0, 14.5], fa: [-30, 0, 9.2], fs: [-27.6, 0, 9.6], fb: [-22, 0, 13.6], fc: [-25.4, 0, 2.6], fd: [-24, 0, -3.4], fe: [-15, 0, -3.4], ff: [-15, 0, 4], fg: [-15.4, 0, 12.4], fh: [-6.6, 0, -3.4], fi: [-11, 0, 4], fj: [-4, 0, 12.5], fk: [-34.3, 0, 8], fm: [-34.3, 0, -3], fn: [-10, 0, -9],
  ra: [-30, RIM, -6.6], rb: [-33, RIM, -6.5], rc: [-28.2, RIM, -6.4], re: [-30.4, RIM, -7.6], rd: [-35.1, 9.1, -7.5], ka: [-15, RIM, -11.8], kc: [-15, RIM, -9],
  s0: [-13, TOP, -14.2], q0: [-11.9, TOP, -14.3], q1: [-9.2, TOP, -14.4], q2: [-6.4, TOP, -14.4], q3: [-3.6, TOP, -14.3], ta: [-8.8, TOP, -15.7], pu: [-4.5, TOP, -15.3], ri: [RING[0], TOP, RING[2]], a0: [-3.9, TOP, -11.2], a1: [-4, TOP, -8], a2: [-4, TOP, -4.8], a3: [-4.2, TOP, -1.6], a4: [-3.9, TOP, -.9],
  l0: [-4, SILL, 5.1], l1: [-3, SILL, 6.6], lc: [-1.8, SILL, 7.4], lh: [-1.4, SILL, 6.3], t0: [7.4, TAB, 6.5], t1: [8.9, TAB, 5], t2: [7.1, TAB, 3.8], t3: [7.8, TAB, 9], t4: [5.7, TAB, 9.6],
  w0: [33.4, FAR, 10.6], w1: [33.5, FAR, 12.4], w2: [34, FAR, 7.1], ...Object.fromEntries(PADS.flatMap((s, k) => s.map((p, i) => ['p' + k + i, p]))),
  d0: [31, HIGH, -11], d1: [27, HIGH, -12], d2: [22.7, HIGH, -10.6], e0: [19.2, HIGH, -10.6], e1: [17.3, HIGH, -11.4], e2: [11, HIGH, -10.2], e3: [17.3, HIGH, -16.6], dr: [14.2, 1.1, -13.3],
  o0: [14.2, 0, -3.4], o1: [16.2, 0, 1], o2: [16.2, 0, 9], o3: [16.2, 0, 15.8], o4: [26, 0, -3], o5: [26, 0, 8], o6: [26, 0, 15.6], o7: [3, 0, -4], o8: [2.4, 0, 11], o9: [10.8, 0, 15], oa: [30, 0, -3],
};
const links = [
  ['fl', 'fa', 'walk'], ['fa', 'fs', 'walk'], ['fl', 'fb', 'walk'], ['fs', 'fb', 'walk'], ['fs', 'fc', 'walk'], ['fc', 'fd', 'walk'], ['fd', 'fe', 'walk'], ['fe', 'ff', 'walk'], ['ff', 'fg', 'walk'], ['fg', 'fb', 'walk'], ['fc', 'ff', 'walk'], ['fe', 'fh', 'walk'], ['fe', 'fi', 'walk'], ['fi', 'ff', 'walk'], ['fh', 'fi', 'walk'], ['fj', 'fg', 'walk'], ['fk', 'fa', 'walk'], ['fk', 'fm', 'walk'], ['fn', 'fe', 'walk'], ['fk', 'fl', 'walk'],
  ['ra', 'rb', 'walk'], ['ra', 'rc', 'walk'], ['ra', 're', 'walk'], ['rb', 're', 'walk'], ['rc', 're', 'walk'], ['rd', 'rb', 'drop'], ['ka', 'kc', 'walk'], ['ka', 's0', 'jump'],
  ['s0', 'q0', 'walk'], ['q0', 'q1', 'walk'], ['q1', 'q2', 'walk'], ['q2', 'q3', 'walk'], ['q1', 'ta', 'walk'], ['ta', 'q2', 'walk'], ['q2', 'pu', 'walk'], ['q3', 'pu', 'walk'], ['q3', 'ri', 'walk'], ['pu', 'ri', 'walk'], ['ri', 'a0', 'walk'], ['a0', 'a1', 'walk'], ['a1', 'a2', 'walk'], ['a2', 'a3', 'walk'], ['a3', 'a4', 'walk'], ['a4', 'l0', 'walk', towel], ['l0', 'l1', 'walk'], ['l1', 'lc', 'walk'], ['l1', 'lh', 'walk'], ['lc', 'lh', 'walk'], ['lh', 't0', 'drop', flap],
  ['t0', 't1', 'walk'], ['t0', 't2', 'walk'], ['t1', 't2', 'walk'], ['t0', 't3', 'walk'], ['t3', 't4', 'walk'], ['t0', 't4', 'walk'], ['w0', 'w1', 'walk'], ['w0', 'w2', 'walk'], ['p00', 'p01', 'walk'], ['p01', 'p02', 'walk'], ['p00', 'w2', 'walk'], ['p01', 'w0', 'walk'], ['p02', 'w1', 'walk'], ['p02', 'w0', 'walk'],
  ['p10', 'p11', 'walk'], ['p11', 'p12', 'walk'], ['p10', 'd0', 'walk'], ['p11', 'd0', 'walk'], ['p11', 'd1', 'walk'], ['p12', 'd1', 'walk'], ['d0', 'd1', 'walk'], ['d1', 'd2', 'walk'], ['d2', 'e0', 'jump'], ['e0', 'd2', 'jump'], ['e0', 'e1', 'walk'], ['e0', 'e2', 'walk'], ['e1', 'e3', 'walk'], ['e1', 'dr', 'drop', lid],
  ['o0', 'o1', 'walk'], ['o1', 'o2', 'walk'], ['o2', 'o3', 'walk'], ['o0', 'o4', 'walk'], ['o4', 'o5', 'walk'], ['o5', 'o6', 'walk'], ['o6', 'o3', 'walk'], ['o2', 'o5', 'walk'], ['o0', 'o7', 'walk'], ['o7', 'o8', 'walk'], ['o9', 'o3', 'walk'], ['o4', 'oa', 'walk'],
];

for (const l of [...links]) { // long walks get places to aim for in between
  const [a, b, kind, open] = l, A = nodes[a], B = nodes[b], n = Math.ceil(Math.hypot(B[0] - A[0], B[2] - A[2]) / 6.5); if (kind !== 'walk' || n < 2) continue; let from = a;
  for (let i = 1; i < n; i++) { const k = `${a}_${b}${i}`; nodes[k] = A.map((v, j) => v + (B[j] - v) * i / n); links.push([from, k, kind, open]); from = k; } links.push([from, b, kind, open]); links.splice(links.indexOf(l), 1);
}

export const ORDER = ['start', 'rim', 'boat', 'shelf', 'bubble', 'ledge', 'table', 'line', 'far', 'air', 'dryer', 'drum', 'out'], rank = Object.fromEntries(ORDER.map((n, i) => [n, i]));
/** Which part of the room is this? */
export function zone(sim, f, old) {
  const S = sim.S, [x, y, z] = f; if (S.out) return 'out'; if (S.bub === 2 && Math.hypot(x - S.bx, y + .6 - S.by, z - S.bz) < 1.3) return 'bubble'; if (S.dr && inDrum(f) || inDrum(f) && y < 9) return 'drum'; if (onWasher(f) || onDryer(f)) return 'dryer'; if (x > 31 && z < 5.8 && y > 4.6) return 'air'; if (onFar(f)) return 'far';
  if (x > 9.5 && trayUnder(S, f, 3) >= 0 || x > 9.6 && (old === 'line' || old === 'table')) return 'line'; if (x > .6) return x < 9.7 && y > 3 ? 'table' : old || 'table'; if (onLedge(f)) return 'ledge'; if (onCounter(f) || y > TOP && x > -5.4 && z > 0 && z < 4.6) return 'shelf';
  if (aboard(S, f, 3)) return 'boat'; if (y > RIM - .3 && x > -16.1 && z < -6.9) return 'shelf'; if (y > RIM - .35 && x < -25.4 && z < -5.2) return 'rim'; if (y < 5.6) return old === 'rim' && y > 5 ? 'rim' : 'start'; return old || 'start';
}

// ---- things the guide and the robot both need to know --------------------------------------------------------------------------
/** The strip of the board that somebody at f needs next. */
export const needs = (f) => clamp(Math.floor(clamp(upBoard(f), 0, 1) * BOARD.n + .6), 0, BOARD.n - 1);
export const grippy = (S, f) => S['g' + needs(f)] > .45 && S['g' + clamp(needs(f) - 1, 0, 6)] > .3;
/** The boat: the next place to steer for, and how far off it points. */
const PATH = [[-28.4, -12.6], [-24.4, -11.4], [-21.4, -13.3], [-17.6, -12.4]];
export const mark = (S) => PATH.find((q) => S.ox < q[0] - 1) || PATH[3], off = (S) => { const t = mark(S); return wrap(Math.atan2(-(t[1] - S.oz), t[0] - S.ox) - S.oy); };
export const deck = (S, l, s) => [S.ox + Math.cos(S.oy) * l + Math.sin(S.oy) * s, 5.4, S.oz - Math.sin(S.oy) * l + Math.cos(S.oy) * s], astern = (S) => [-Math.cos(S.oy), -.1, Math.sin(S.oy)], atHome = (S) => Math.hypot(S.ox - HOME[0], S.oz - HOME[1]) < .6;
/** The shape that comes next. */
export const wanted = (S) => S['k' + (S.fr * ROUNDS[0] + S.fs)];
/** Where to stand to step on soap w without touching another one: along the back, then forward. */
export function toSoap(f, w) { const s = SOAPS[w], lane = nodes['q' + w][2]; return Math.abs(f[0] - s[0]) < .7 ? [s[0], s[1], s[2]] : f[2] > lane + .25 && Math.abs(f[0] - s[0]) > .7 ? [f[0], TOP, lane - .05] : [s[0], TOP, lane]; }
/** Moving the bubble: where to stand, and whether to spray now. want: the height it should have. */
export function nudge(S, ship = false) {
  const z = S.bz, first = z < -4.2, up = ship && z < -8.6, y = up ? 15.6 : first ? 9.4 : 12.4, along = up ? z < -9.6 : first || S.by > 11.7, at = [up && !along ? -3.9 : -4.2, TOP, clamp(along ? z - (first && !up ? 3.2 : 2) : z - .5, -16.7, 2.4)];
  return { at, along, y, spray: (n) => { const d = sub([S.bx, S.by, S.bz], n); return len(d) < 5.8 && (along && !(up && S.by < y - .4) ? d[2] > .9 && S.by < y + .6 : S.by < y); } };
}
/** Which vent should blow for somebody floating at f? */
export const ventFor = (f) => (f[2] > 1.05 ? 0 : f[2] > -3.25 ? 1 : 2);
/** The drum: which way to run, and is there a button to hop over? */
export function pace(S, p, soon = 1.7) {
  const q = p.pos, a = lean(q), g = Math.sign(S.dw || SPEED[Math.min(2, S.hits)]); let hop = false; if (Math.abs(S.dw) > .4) for (const [k, z] of KNOBS) { const t = wrap(k + S.da - a) * DR * -g; if (t > .3 && t < soon && Math.abs(q[2] - DRUM[2] - z) < 1.35) hop = true; }
  return { g, a, hop, run: Math.abs(S.dw) > .3 ? (-.12 - a * g < .08 ? -g : g * -.2) : clamp((-.12 * g - a) * 4, -1, 1) };
}
export const lure = (s, f) => !s.art_duck && f[1] > RIM - .3 && f[1] < RIM + 1 && Math.hypot(f[0] + 33.5, f[2] + 6.6) < 1.25;
const DUCK = [-35.1, 9.1, -7.5];

export default {
  nodes, links,
  busy(b) { const f = b.me.feet, z = zone(b.sim, f, b.mem.z); return ['boat', 'bubble', 'line', 'air', 'drum'].includes(z) || onBoard(f) || b.me.boosted > 0 || !!b.mem.fly || !!b.me.using || !b.me.grounded || z === 'shelf' && f[1] > TOP + .1 && f[2] > 0; },
  safe(sim, p) { const f = p.feet, z = zone(sim, f); return ['start', 'rim', 'shelf', 'ledge', 'table', 'far', 'dryer', 'out'].includes(z) && !(['start', 'out'].includes(z) && f[1] > .4) && !(z === 'rim' && f[1] > RIM + .6) && !onBoard(f) && !(z === 'shelf' && (f[1] > TOP + .4 || f[1] < TOP - .3)); },

  think(b) {
    const sim = b.sim, S = sim.S, me = b.me, hu = b.human, m = b.mem, f = me.feet, hf = hu.feet;
    if (me.grounded || !m.z || S.out || me.bubbled || me.chute || S.dr) m.z = zone(sim, f, m.z); if (hu.grounded || !m.hz || S.out || hu.bubbled || hu.chute || S.dr) m.hz = zone(sim, hf, m.hz); const z = m.z, h = m.hz, zr = rank[z], hr = rank[h];
    if (z === 'out') return this.leave(b); if (z === 'drum') return this.drum(b, h);
    if (me.boosted > 0 && !m.fly && z === 'rim' && !S.art_duck && f[0] < -31) m.fly = DUCK; if (m.fly) { if (f[1] > m.fly[1] + .15) b.steer(m.fly[0], m.fly[2], { bold: true, hop: false }); if (me.grounded && b.held('landed', true) > .15) { m.fly = null; b.held('landed', false); } if (!me.grounded) b.held('landed', false); return; }
    if (m.boost?.t > 0) { b.say('Up you go!'); return void b.boost(m.dir); }
    if (z === 'bubble') return this.float(b); if (z === 'air') return this.air(b, h, hr); if (z === 'line') return this.line(b, h, hr); if (!me.grounded) return;
    if (b.call > 0 && z === h && ['rim', 'shelf', 'ledge', 'table', 'far', 'dryer'].includes(z) && !hu.using) {
      if (flat(hf, f) > 1.9 || Math.abs(hf[1] - f[1]) > .8) { b.say('Coming!'); b.call = Math.max(b.call, 5); if (b.held('fetch', true) > 3.5 && hu.grounded) return void b.rejoin(); return void b.near(1.1); } b.held('fetch', false); if (z !== 'rim' && b.explain()) return;
    } else b.held('fetch', false);
    // Someone got ahead and there is no way to follow, or somebody has to start again further back: catch up
    if (b.held('behind', zr < rank.shelf && hr >= rank.shelf && !S.know || zr <= rank.start && hr > rank.boat || zr < rank.shelf && hr >= rank.table || zr <= rank.table && hr >= rank.air || zr < rank.dryer && hr >= rank.drum || zr >= rank.air && hr <= rank.table || zr >= rank.shelf && hr <= rank.start || zr >= rank.table && hr <= rank.shelf && !S.towel) > 3) return void b.rejoin();
    if (z === 'rim' && h === 'rim' && lure(S, hf) && b.held('lure', Math.hypot(hu.vel[0], hu.vel[2]) < 1.5) > .7) { b.say('Something yellow up there. Hold still!'); const d = flat(DUCK, hf) || 1; m.dir = [(DUCK[0] - hf[0]) / d, 0, (DUCK[2] - hf[2]) / d]; return void b.boost(m.dir); }
    switch (z) {
      case 'start': return this.board(b, h, hr); case 'rim': return this.rim(b, h, hr); case 'boat': return this.boat(b, h, hr); case 'shelf': return S.fr < 2 || f[0] < -14 ? this.fog(b, h, hr) : this.soap(b, h, hr);
      case 'ledge': return this.ledge(b, h, hr); case 'table': return this.table(b, h, hr); case 'far': return this.far(b, h, hr); default: return this.dryer(b, h, hr);
    }
  },
  /** Grains on the strips just ahead of somebody. */
  salt(b, q) { const t = strip(needs(q)); b.out.aim = sub(t, b.me.nozzle); b.out.spray = true; },

  board(b, h, hr) {
    const S = b.sim.S, f = b.me.feet, hf = b.human.feet, m = b.mem, hu = b.human, mine = hr >= rank.rim; const gift = hu.spraying && !onBoard(hf) && [1, 3, 5].some((i) => { const d = sub(strip(i), hu.nozzle); return (d[0] * hu.aim[0] + d[2] * hu.aim[2]) / Math.hypot(d[0], d[2]) > .9; }); if (gift) m.climb = b.time + 1.5;
    if (mine || m.climb > b.time) {
      if (onBoard(f)) { b.say(grippy(S, f) ? 'It holds! Keep going' : 'Slippery! Spray the board in front of me'); return void b.steer(BOARD.x, -7, { bold: true, hop: false }); }
      b.say('Spray the board and I\'ll run up'); if (f[2] < 7.3) return void b.goto('fa'); if (Math.abs(f[0] + 30) > .5 || f[2] > 8.6) { b.goto('fa', .4); if (flat(f, nodes.fa) > 1) return; } if (S.g0 > .3) b.steer(BOARD.x, 2, { bold: true, hop: false }); return;
    }
    if (onBoard(f)) return void b.steer(BOARD.x, 9, { bold: true, hop: false }); b.goto('fs', .4); const near = Math.abs(hf[0] - BOARD.x) < 1.7 && hf[2] < 11.5; if (flat(f, nodes.fs) > 1) return void b.say('I\'ll spray the soapy board, so you can run up');
    if (near || b.patience > 9) { b.say(onBoard(hf) ? 'Go, go! I\'ll keep it grippy' : 'Run up the board while I spray!'); if (Math.floor(b.time / 1.4) % 5 < (near ? 5 : 2)) this.salt(b, near ? hf : nodes.fa); } else b.say('See that board? Stand in front of it and I\'ll make it grippy');
  },
  rim(b, h, hr) {
    const S = b.sim.S, f = b.me.feet, hf = b.human.feet, o = b.out; if (f[1] > RIM + 1.5) { b.say('Coming down'); return void (b.held('admire', true) > .5 && b.goto('rb')); } b.held('admire', false);
    if (hr < rank.rim) { b.say(onBoard(hf) ? 'Keep running! I\'ll spray in front of you' : 'Stand at the bottom of the board. I\'ll spray it for you'); if (!b.goto('rc', .35) && flat(f, nodes.rc) > .8) return; if (Math.abs(hf[0] - BOARD.x) < 3 && hf[2] < 11) this.salt(b, hf); else b.point(nodes.fa); return; }
    if (S.know && hr > rank.boat) { b.say(atHome(S) ? 'All aboard!' : 'The boat is coming back for me'); if (b.goto('re', .4) && atHome(S)) b.hopTo([S.ox, 5.4, S.oz]); return; }
    if (h === 'rim' && b.patience < 7 && flat(hf, nodes.re) > 1.6) { b.say('A boat! We both have to jump in'); return void (flat(f, nodes.rc) > 1 && b.goto('ra', .5)); } if (!atHome(S)) { b.say('The boat is floating back'); return void b.goto('re'); }
    b.say(h === 'boat' ? 'Coming aboard!' : 'Jump into the boat with me'); const s = h === 'boat' ? (this.side(S, hf) > 0 ? -1 : 1) : 1; if (b.goto('re', .4)) { const t = deck(S, -.6, .7 * s); b.hopTo(t); }
  },
  side(S, f) { return aboard(S, f, 4)?.[1] ?? 0; },
  boat(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem, o = b.out; if (!me.grounded) return; b.want = false;
    if (S.moor) { b.say(hr >= rank.shelf ? '' : 'We\'re there! Hop out'); if (b.held('dock', true) < .5) return; const s = this.side(S, f) < 0 ? -1 : 1, l = aboard(S, f, 4)?.[0] ?? 2, t = l < .2 ? deck(S, .4, .95 * s) : deck(S, 1.6, .95 * s); return void (l < 1.3 ? b.steer(t[0], t[2], { bold: true, hop: false }) : b.hopTo([-15, RIM, f[2]])); } b.held('dock', false); if (S.know) { b.say(''); return void b.steer(S.ox, S.oz, { bold: true, hop: false, stop: .3 }); }
    if (h === 'rim' && b.held('back', lure(S, hf) && !me.spraying) > .8) return void b.hopTo(nodes.ra); if (h !== 'boat') { b.say('Jump in! It only sails with both of us'); const t = deck(S, -.8, .75); return void b.steer(t[0], t[2], { bold: true, hop: false, stop: .15 }); }
    const hs = this.side(S, hf); if (Math.abs(hs) > .35) m.side = -Math.sign(hs); m.side ??= 1; const at = deck(S, -1.2, .8 * m.side); b.steer(at[0], at[2], { bold: true, hop: false, stop: .15 });
    if (hu.spraying) m.row = b.time + 3; b.say(hu.spraying ? 'It\'s working! I\'ll steer round the toys' : 'Spray backwards! That pushes the boat'); const w = off(S); o.aim = astern(S); o.look = Math.atan2(o.aim[0], o.aim[2]); if (!(m.row > b.time) && b.held('askew', Math.abs(w) > .2 ) < 1.2) return;
    // push so that both of us together go the right way
    const t = mark(S), d = [t[0] - S.ox, t[1] - S.oz], l = Math.hypot(...d) || 1, v = b.sim.h.v, ax = d[0] / l * 2.2 - v[0], az = d[1] / l * 2.2 - v[1], push = (p, u) => { const g = Math.hypot(u[0], u[2]) || 1, x = -u[0] / g * 2.5, y = -u[2] / g * 2.5, q = p.feet; return [x, y, ((q[2] - S.oz) * x - (q[0] - S.ox) * y) * .3]; }, H = hu.spraying ? push(hu, hu.aim) : [0, 0, 0], turn = clamp(w * 1.2, -.8, .8) - b.sim.h.w; let best = -Math.abs(H[2] - turn) * 1.2 + H[0] * ax + H[1] * az, aim = null;
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, u = [Math.sin(a), 0, Math.cos(a)], R = push(me, u), s = (H[0] + R[0]) * ax + (H[1] + R[1]) * az - Math.abs(H[2] + R[2] - turn) * 1.2; if (s > best) { best = s; aim = u; } } if (aim) { o.aim = [aim[0], -.1, aim[2]]; o.look = Math.atan2(aim[0], aim[2]); o.spray = true; }
  },

  fog(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem; if (f[0] < -13.9 && f[1] < TOP - .4) return void b.goto('s0');
    if (hr < rank.shelf) { b.say(S.moor || S.know ? 'The boat goes back for you. Hop in and stand still' : ''); return void b.goto('s0'); }
    if (hu.using === 'hot' || flat(hf, nodes.ta) < .9) m.job = 'step'; else if (!m.job || hf[2] > -13.7 || b.patience > 8) m.job = 'tap';
    if (m.job === 'tap') { b.say(S.steam > .6 ? 'Look, shapes! Step on the soaps in that order' : 'I\'ll run the hot water. Watch the mirror!'); if (b.goto('ta', .35) || me.using) { b.steer(nodes.ta[0], nodes.ta[2], { hop: false, stop: .15 }); b.out.grab = true; b.out.look = Math.PI; } return; }
    b.say(S.steam > .6 ? 'I can see them! I\'ll step on the soaps' : 'Hold the hot tap. I\'ll step on the soaps'); const w = wanted(S), k = SOAPS.findIndex((s) => flat(s, f) < 1), t = toSoap(f, w); b.want = false; if (S.steam < .6 || k === w && m.on === w && S.pd === w + 1) return void b.steer(f[0], nodes['q' + Math.max(0, k)][2] - .05, { bold: true, hop: false }); if (k >= 0) m.on = k; else if (Math.abs(f[2] - t[2]) < .2) m.on = -1; b.steer(t[0], t[2], { bold: true });
  },
  soap(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem, o = b.out;
    if (S.towel) { b.say(hr >= rank.ledge ? 'Coming up the towel!' : 'The towel is down. Up we go!'); return void (S.towelK >= 1 ? hr < rank.ledge && b.patience < 6 && flat(hf, f) > 6 ? b.near(3) : b.goto('l1') : b.goto('a3')); }
    if (hr === rank.ledge) { b.say('Stand on the pad by the cord. That rolls the towel down'); return void b.goto('a3'); } if (hr < rank.shelf) { b.say('The boat goes back for you. Hop in and stand still'); return void b.goto('s0'); }
    if (h === 'bubble') { // we steer it
      const ship = !S.art_ship && (b.call > 0 || m.ship) && S.bz < -8.4; m.ship = ship; const n = nudge(S, ship); b.say(ship ? 'I see it! Up to the little boat' : S.bz < -7.5 ? 'Low under the first brush' : S.bz < 0 ? 'Now high over the next one!' : 'Nearly there!'); const c = me.feet[0] < -4.7 && n.at[2] > -13 ? [-3.8, 0, -14.6] : n.at; /* round the corner of the shelf */ b.steer(c[0], c[2], { hop: false, stop: .15 }); b.want = false; o.aim = sub([ship && S.by > 15 ? S.bx - .6 : S.bx, S.by, S.bz], me.nozzle); o.look = Math.atan2(o.aim[0], o.aim[2]); o.spray = n.spray(me.nozzle); return;
    }
    if (hu.using === 'pump' || flat(hf, nodes.pu) < .8 && flat(hf, RING) > 1.4 && b.held('atPump', true) > .8 || b.patience > 14) m.job = 'ride'; else if (flat(hf, RING) < 1.1 || !m.job || m.job !== 'pump' && m.job !== 'ride') m.job = 'pump'; if (flat(hf, nodes.pu) > .9) b.held('atPump', false);
    if (m.job === 'ride') { b.say(S.bub ? 'It\'s growing!' : 'I\'ll stand in the ring. You hold E at the pump'); if (b.goto('ri', .25)) b.steer(RING[0], RING[2], { hop: false }); return; }
    b.say(S.bub ? 'Here comes the bubble!' : 'Stand in the brass ring. I\'ll blow a bubble round you'); if (b.goto('pu', .35) || me.using) { b.steer(nodes.pu[0], nodes.pu[2], { hop: false, stop: .15 }); o.grab = flat(hf, RING) < 1.05; o.look = Math.PI; }
  },
  float(b) { const S = b.sim.S; b.want = false; b.say(S.bz < -7.5 ? 'Wheee! Spray me along, low under the first brush' : S.bz < 0 ? 'Now higher! Over the prickly brush' : 'To the ledge!'); },
  ledge(b, h, hr) {
    const S = b.sim.S, f = b.me.feet; if (!S.towel) { b.say('I\'ll roll the towel down for you'); return void b.goto('lc'); } if (hr < rank.ledge) { b.say('Walk up the towel!'); return void b.goto('l1'); }
    if (S.flapK < .95) { b.say('The hatch is opening!'); return void b.goto('l1'); } if (h === 'ledge' && b.patience < 6) { b.say('Slide in! After you'); return void b.goto('l1'); } b.say('Wheee!'); if (b.goto('lh', .4)) b.hopTo(nodes.t0, { jump: false, drop: true });
  },

  table(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem, o = b.out; if (hr < rank.table) { b.say('Slide through the hatch!'); return void b.goto('t3'); }
    if (h === 'far' || h === 'air') m.job = 'ride'; else if (h === 'line') m.job = 'turn'; else if (hu.using === 'crank0' || flat(hf, nodes.t2) < .9 && b.held('atC', true) > .7) m.job = 'ride'; else if (flat(hf, nodes.t1) < .9 || !['ride', 'turn'].includes(m.job)) m.job = 'turn'; if (b.patience > 16 && h === 'table' && !hu.using) m.job = 'turn'; if (flat(hf, nodes.t2) > 1) b.held('atC', false);
    if (m.job === 'ride') { const n = boarding(S); b.say(n && S.lv < .1 ? 'My turn. Hop!' : 'Turn the handle, and stop when a tray is next to me'); if (b.goto('t1', .3) && n && S.lv < .1) b.hopTo(n); return; }
    b.say(h === 'line' ? (!hopsNow(S, hu) || S.lv > .1 ? 'I\'ll keep it moving' : hf[0] > 27 ? 'Jump to the shelf!' : 'Hop onto the other line!') : boarding(S) ? 'Hop onto the tray!' : 'I\'ll turn the handle. You ride on the trays'); if (b.goto('t2', .35) || me.using) { b.steer(nodes.t2[0], nodes.t2[2], { hop: false, stop: .15 }); o.look = Math.PI; o.grab = true; }
  },
  line(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, t = trayUnder(S, f, 3); if (!me.grounded || t < 0) return; const m = tray(t, S.line), q = t < 3 ? hopOver(S, t) : -1; b.want = false; b.steer(m[0], m[2], { bold: true, hop: false, stop: .15 });
    if (q >= 0 && S.lv < .1) { b.say('Hop!'); return void b.hopTo(tray(q, S.line)); } if (t > 2 && m[0] > 29.3 && S.lv < .1) { b.say('Made it!'); return void b.hopTo([33, FAR, clamp(m[2], 8, 12)]); } b.say(q >= 0 ? 'Stop turning! I\'ll hop across' : t > 2 && m[0] > 29.3 ? 'Stop! I can jump from here' : 'Keep turning the handle!');
  },

  far(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem, o = b.out;
    if (hr <= rank.line) { b.say(h === 'line' ? (!hopsNow(S, hu) || S.lv > .1 ? 'I\'ll keep it moving' : hf[0] > 27 ? 'Jump over here!' : 'Hop onto the other line!') : 'I\'ll turn it for you. Hop onto a tray'); if (b.goto('w1', .35) || me.using) { b.steer(nodes.w1[0], nodes.w1[2], { hop: false, stop: .15 }); o.look = 1.5; o.grab = true; } return; }
    if (hr >= rank.dryer) m.job = 'fly'; else if (h === 'air') m.job = 'blow'; else if (PADS[0].some((p) => flat(p, hf) < .8) && b.held('atP', true) > 1) m.job = 'fly'; else if (hf[2] < 7.6 && hf[0] > 33 || !['fly', 'blow'].includes(m.job)) m.job = 'blow'; if (!PADS[0].some((p) => flat(p, hf) < .9)) b.held('atP', false);
    if (m.job === 'fly') { b.say(S.a0 > .5 ? 'Here I go!' : 'Stand on the pad. I\'ll jump into the warm air'); if (b.goto('w2', .4) && S.a0 > .5) b.hopTo([VENTS[0][0], 5.2, VENTS[0][1]]); return; }
    this.blow(b, 0, h === 'air' ? ventFor(hf) : 0); b.say(h === 'air' ? ['Up you go! Float on to the next vent', !S.art_radio ? 'Stay there and you go right up. Then on to the last one' : 'On to the last vent!', 'Higher! Now onto the dryer'][ventFor(hf)] : 'I\'ll blow warm air. Jump off the edge into it!');
  },
  blow(b, s, i) { const p = PADS[s][i]; if (s === 0 ? onFar(b.me.feet) : true) b.steer(p[0], p[2], { hop: false, stop: .2 }); if (flat(p, b.me.feet) < .6) b.want = false; },
  air(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, m = b.mem, i = ventFor(f), v = VENTS[i]; b.want = false; const top = [10.9, 11.7, 14.3][i], high = f[1] > top, n = i < 2 ? VENTS[i + 1] : [33, -12]; b.say(me.grounded ? ['Stand on the first pad for me', 'Stand on the middle pad for me', 'Stand on the last pad for me'][i] : high ? 'Next one!' : ['Warm air! Up I go', 'Now the middle pad', 'Now the last pad'][i]);
    if (me.grounded) return void b.steer(v[0], v[1], { bold: true, hop: false }); if (high) m.on = i; else if (i === 2 && f[1] < 12.7 && f[2] > -8.4) m.on = 1; b.steer(...(m.on === i ? n : v), { bold: true, hop: false });
  },
  dryer(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet; if (hr < rank.dryer) { this.blow(b, 1, h === 'air' ? ventFor(hf) : 0); if (!PADS[1].some((p) => flat(p, f) < 1.8)) b.goto('p10', .4); return void b.say(h === 'air' ? 'Up you go! Float on to the next vent' : 'Your turn! I\'ll blow the warm air for you'); }
    if (S.lidK >= 1) { if (h !== 'drum' && b.patience < 5) { b.say('In we go! After you'); return void b.goto('e1'); } b.say('Geronimo!'); if (b.goto('e1', .4)) b.hopTo([14.2, 1.2, -13.3], { jump: false, drop: true }); return; }
    if (onWasher(hf) || b.patience > 5) { b.say(onWasher(f) ? onWasher(hf) ? 'The lid is opening' : 'Jump over here, onto the washing machine' : 'Coming!'); return void b.goto(onWasher(f) ? 'e1' : 'e0'); } b.say('Onto the washing machine, together'); b.near(3);
  },

  // Inside the drum: run against it, hop the buttons, and when it slows down lift the player to the stop button
  drum(b, h) {
    const S = b.sim.S, me = b.me, f = me.feet, q = me.pos, hu = b.human, hp = hu.pos, o = b.out, m = b.mem, n = Math.min(2, S.hits); b.stuck = 0; b.want = false; const lane = DRUM[2] + (hp[2] > DRUM[2] ? -.95 : .95), go = (x, z) => { const l = Math.hypot(x, z); o.mx = l > 1 ? x / l : x; o.mz = l > 1 ? z / l : z; };
    if (S.dr === 4) return void b.say(S.port ? 'Foam! Here we go!' : 'We did it! It\'s opening'); if (h !== 'drum') { b.say(S.lid ? 'Jump in! It\'s soft' : ''); return void go(DRUM[0] - q[0], DRUM[2] + 1 - q[2]); }
    if (S.dr === 3) {
      if (hu.spraying && me.boosted > 0) m.lifted = b.time + 1; if (m.lifted > b.time) { b.say('Thanks! I\'ll get it'); return void (f[1] > 3 ? go((STOP[0] - q[0]) * 2, (STOP[2] - q[2]) * 2) : go((hp[0] - q[0]) * 2, (hp[2] - q[2]) * 2)); }
      b.say('Now! I\'ll lift you to the red button'); const d = sub(hp, q), l = Math.hypot(d[0], d[2]) || 1, grounded = hu.grounded; const tx = grounded ? hp[0] - d[0] / l * .95 : STOP[0] - .6, tz = grounded ? hp[2] - d[2] / l * .95 : STOP[2] + .5; go((tx - q[0]) * 2.5, (tz - q[2]) * 2.5); if (Math.hypot(d[0], d[2]) < 1.9 && Math.abs(hp[0] - STOP[0]) < 1.7) { o.aim = sub(hp, me.nozzle); o.spray = true; } return;
    }
    const p = pace(S, me); go(p.run, clamp((lane - q[2]) * 2, -1, 1)); o.jump = p.hop; b.say(S.dr === 1 ? (S.hits ? n === 1 ? 'Now it turns the other way!' : 'Last one, and it\'s a fast one!' : 'It\'s going to spin. Get ready to run!') : 'Keep running! Jump over the buttons');
  },
  leave(b) {
    const S = b.sim.S, me = b.me, f = me.feet, hf = b.human.feet; if (!me.grounded) return; b.say('We did it! Out through the open door'); if (f[2] > 15 && Math.abs(f[0] - 16.2) < 2.6) { if (S.exit < 1 || hf[2] < 10 && b.patience < 6) return; return void b.steer(hf[0] > 16.2 && hf[2] > 15.5 ? 15 : 17.4, 18.2, { bold: true }); } b.goto('o3', .5);
  },
};
