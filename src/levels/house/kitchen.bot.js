// What the computer partner knows about the kitchen. It reads the room fresh every step and does whichever job the human
// is not doing, so either of you can take either half of every puzzle, in any order, as Salt or as Pepper.
import { BUTTONS, HOOD_PADS, hoodPose, C, SHELF, ISLAND, TARGET } from './kitchen.js';
import { flat } from '../../sim/bot.js';

const X = 1, off = (s) => s.hood < .02 && !s.hoodDone, bridge = (s) => s.boardOut > .98, bin = (s) => s.breadDoor > .95, stairs = (s) => s.drawers >= 1;
const nodes = {
  a0: [-15, C, -16.6], a1: [-13.6, C, -16.7], b0: [-11.2, C, -16.7], b1: [-10.8, C, -16.9], bt: [-8.1, 12.6, -16.9], el: [-9.2, 14.1, -18.7],
  c0: [-5.4, C, -16.9], c1: [-5.1, C, -19.25], tap: [-3.3, C, -19.25], c2: [-5.2, C, -15.9], sf: [-2.5, 6.4, -14.6], cad: [-3.93, 7.7, -14.45], c3: [-5.1, C, -14.6], soap: [-.6, 13.2, -19.25], rl: [2, C, -19.3], rl2: [4.2, C, -19.2],
  d0: [5, C, -18.2], d2: [5, C, -15.9], d3: [5.4, C, -15.4], nose: [4.6, C, -18.4], e0: [9.95, C, -16.2], ha: [10.35, C, -15.2], ej: [10.75, C, -16.8],
  hb: [15.5, C + .22, -16.75], hj: [15.85, C + .22, -16.4], f0: [21.1, C, -16.4], hc: [21, C, -14.8], tp: [21.3, C, -18.6], tpo: [22.55, C, -18.4], t0w: [21.25, C, -14.45], bk0: [21.6, C, -15], bke: [23.4, C, -16.9], bk: [21.5, C + .06, -16.5],
  bkT: [21.5, SHELF - .1, -16.5], s0: [22.6, SHELF, -18.7], s1: [24.9, SHELF, -18.7], sw: [23.4, SHELF, -18.7], go: [24.6, 18.4, -18.9], can: [21, 15.7, -18.7], hd: [18.4, 17, -17.6], hm: [15.5, 17, -15], hw: [12.4, 17, -15.1], hn: [12.4, 17, -19.1],
  hi: [6, 12.1, 1.8], i0: [4, ISLAND, 1.5], i1: [.2, ISLAND, 2.4], i2: [-.6, ISLAND, 5.2], i3: [-8.1, ISLAND, 5.2], q0: [-8.1, 7.2, 7.6], q1: [-5.5, 5.2, 7.6], q2: [-2.9, 3.2, 7.6], q3: [-.3, 1.5, 7.6], fl: [.5, 0, 11], dl: [-.9, 0, 18.5], dr: [.9, 0, 18.5],
};
const links = [
  ['a0', 'a1', 'walk'], ['a1', 'b0', 'jump'], ['b0', 'a1', 'jump'], ['b0', 'b1', 'walk'], ['b1', 'c0', 'walk', bin], ['bt', 'c0', 'drop'], ['bt', 'b0', 'drop'], ['el', 'bt', 'drop'],
  ['c0', 'c1', 'walk'], ['c1', 'tap', 'walk'], ['c0', 'c2', 'walk'], ['soap', 'tap', 'drop'], ['soap', 'rl', 'drop', null, { cost: 4 }], ['rl', 'rl2', 'walk'], ['rl2', 'd0', 'walk'], ['c2', 'd2', 'walk', bridge], ['c2', 'c3', 'walk'], ['sf', 'cad', 'jump'], ['cad', 'c3', 'jump'],
  ['d2', 'd0', 'walk'], ['d2', 'd3', 'walk'], ['d0', 'nose', 'walk'], ['d2', 'nose', 'walk'], ['d2', 'e0', 'walk', (s) => s.iceGone], ['e0', 'ha', 'walk'], ['e0', 'ej', 'walk'], ['ha', 'ej', 'walk'],
  ['e0', 'hb', 'walk', (s) => s.heatL < .3], ['ha', 'hb', 'walk', (s) => s.heatL < .3], ['ej', 'hb', 'jump', null, { dash: 3, cost: 9 }], ['hb', 'hj', 'walk'], ['hj', 'f0', 'jump', null, { dash: 3, cost: 9 }],
  ['hb', 'f0', 'walk', (s) => s.heatR < .3], ['hb', 'hc', 'walk', (s) => s.heatR < .3], ['f0', 'hc', 'walk'], ['f0', 'tpo', 'walk'], ['tpo', 'tp', 'walk'], ['f0', 't0w', 'walk'], ['hc', 't0w', 'walk'], ['tpo', 'bke', 'walk'], ['bke', 'bk0', 'walk'], ['f0', 'bk0', 'walk'], ['hc', 'bk0', 'walk'],
  ['bk0', 'bk', 'walk', (s) => s.basket < .05], ['bkT', 's0', 'walk', (s) => s.basket > .97], ['s0', 'sw', 'walk'], ['sw', 's1', 'walk'], ['go', 's0', 'drop'], ['s0', 'can', 'jump'], ['can', 's0', 'drop'], ['can', 'hd', 'jump', off], ['hd', 'can', 'drop', off], ['hd', 'hm', 'walk', off], ['hm', 'hw', 'walk', off], ['hw', 'hn', 'walk', off],
  ['hi', 'i0', 'drop', (s) => s.hoodDone], ['i0', 'i1', 'walk'], ['i0', 'i2', 'walk'], ['i1', 'i2', 'walk'], ['i2', 'i3', 'walk'], ['i3', 'q0', 'drop', stairs], ['q0', 'q1', 'drop', stairs], ['q1', 'q2', 'drop', stairs], ['q2', 'q3', 'drop', stairs], ['q3', 'fl', 'drop'], ['fl', 'dl', 'walk'], ['fl', 'dr', 'walk'], ['dl', 'dr', 'walk'],
];

export const ORDER = ['start', 'bin', 'top', 'tunnel', 'left', 'soap', 'sink', 'ice', 'gap', 'hobE', 'hobL', 'hobM', 'hobR', 'tower', 'shelf', 'hood', 'island', 'stairs', 'floor'], rank = Object.fromEntries(ORDER.map((n, i) => [n, i]));
/** Which part of the room is this? */
export function zone(sim, f, old) {
  const [x, y, z] = f, h = hoodPose(sim.S.hood);
  if (Math.abs(x - h[0]) < 4.3 && Math.abs(z - h[2]) < 3.3 && y > h[1] - .4 && y < h[1] + 4) return 'hood';
  if (z < -12.5) {
    if (x > 20 && y > 13.9) return 'shelf'; if (y < 5) return old || 'floor'; if (x < -12.4) return 'start'; if (x < -10.15) return y > 12.4 ? 'top' : 'bin'; if (x < -6.1) return y > 12.2 ? 'top' : 'tunnel';
    if (x < -4.45) return 'left'; if (x < 3.6) return y > 12.7 ? 'soap' : x < -1.7 && z < -18.5 ? 'left' : 'sink'; if (x < 7) return 'ice'; if (x < 9.1) return 'gap'; if (x < 11) return 'hobE'; if (x < 14.95) return 'hobL'; if (x < 16.05) return 'hobM'; if (x < 20.1) return 'hobR'; return 'tower';
  }
  if (z > -3 && y > 8.9) return 'island'; if (y > .6 && z > 5.6 && z < 9.6 && x < 1.2) return 'stairs'; if (y < 3 && z > 3) return 'floor'; return old || 'floor';
}
export const TOWERS = [[22.5, -14.45], [24.5, -14.45], [24.5, -16.4]], top = (sim, i) => sim.movers['tower' + i].pos[1] + .06, towerTop = top;
export const onTower = (sim, p) => p.grounded ? TOWERS.findIndex(([x, z], i) => Math.abs(p.feet[0] - x) < 1 && Math.abs(p.feet[2] - z) < 1 && Math.abs(p.feet[1] - top(sim, i)) < .45) : -1;
const LEDGES = [
  { from: [-12, 8.5, -20, -6.2, 15, -13], to: [-8.4, 12.6, -17], when: (s) => !s.bread }, { from: [-4.6, 8.5, -20, .2, 15.5, -18.2], to: [-.9, 13.2, -19.25], when: (s) => !s.art_watch }, { from: [21.6, 14, -20.2, 25, 20.5, -17], to: [24.6, 18.4, -18.9], when: (s) => !s.art_goblet },
];
/** A place to wait that is not in the human's line of fire to the scale (a spray locks onto a partner who stands in it). */
function aside(b) {
  const h = b.human.feet, m = b.mem, p = Math.atan2(-4 - h[0], 2 - h[2]), bad = (id) => { const n = nodes[id], d = flat(n, h); return d < 1.3 || d < 3.2 && Math.cos(Math.atan2(n[0] - h[0], n[2] - h[2]) - p) > .3; };
  if (!m.aside || bad(m.aside)) m.aside = ['i0', 'i2', 'i1', 'i3'].find((id) => !bad(id)) || 'i0'; return m.aside;
}
/** The fewest moves that bring the plate within reach of a sprinkle of salt. Fruit the other player carries counts as on its way. */
export function scaleMoves(sim, me, hu, bad = () => false) {
  const f = me.feet, all = FRUIT.map((n) => sim.prop(n)), on = (p) => Math.abs(p[0] + 4) < 2.05 && Math.abs(p[2] - 2) < 2.05 && p[1] > 9.3 && p[1] < 12.6, has = all.map((p) => on(p.pos) && hu.held !== p.name && me.held !== p.name);
  let best = 99, keep = 0; for (let k = 0; k < 1 << all.length; k++) {
    let g = 0, n = 0, ok = true; all.forEach((p, i) => { const want = k >> i & 1; if (want) { g += p.mass * 100; if (!has[i] && hu.held !== p.name && me.held !== p.name) { n++; if (bad(p.name) || p.pos[1] < 9.1) ok = false; } } else if (has[i]) n += 1.2; else if (hu.held === p.name || me.held === p.name) n += .5; });
    if (ok && g > TARGET - 88 && g < TARGET + 5 && n < best) { best = n; keep = k; }
  }
  const moves = [], want = new Set(); all.forEach((p, i) => { const w = keep >> i & 1; if (w) want.add(p.name); if (has[i] && !w) moves.push({ n: p.name, add: false, d: -1 }); if (w && !has[i] && hu.held !== p.name && me.held !== p.name) moves.push({ n: p.name, add: true, d: flat(p.pos, f) }); }); moves.sort((a, b) => a.d - b.d);
  const taken = all.filter((p, i) => has[i]).map((p) => p.pos), free = [[-4.6, 2], [-4.4, 3.1], [-4.4, .9], [-3.4, 2.6], [-3.4, 1.4]].map((l) => [l, Math.min(9, ...taken.map((q) => Math.hypot(q[0] - l[0], q[2] - l[1])))]).sort((a, c) => c[1] - a[1])[0][0];
  const grams = all.reduce((n, p, i) => n + (has[i] ? p.mass * 100 : 0), 0); return { moves, want, free, need: Math.round(TARGET - grams - sim.S.salt) };
}
const FRUIT = ['apple1', 'apple2', 'apple3', 'lemon1', 'lemon2', 'onion', 'lime'];

export default {
  nodes, links,
  danger: (sim, x, z, y) => z < -13.4 && z > -20 && Math.abs(y - C) < .1 && (x > 10.95 && x < 15 && sim.S.heatL > .3 || x > 16 && x < 20.05 && sim.S.heatR > .3),

  /** Places that belong to a job although no path leads there. */
  busy(b) { const S = b.sim.S, f = b.me.feet, z = zone(b.sim, f, b.mem.z), sp = b.sim.prop('sponge').pos; return z === 'hood' && (S.hood > 0 || S.hoodDone) || z === 'stairs' || b.me.boosted > 0 || !!b.mem.fly || onTower(b.sim, b.me) >= 0 || Math.abs(f[0] - 21.5) < 1 && Math.abs(f[2] + 16.5) < .85 && f[1] < 15.2 || z === 'sink' && !S.board && Math.abs(f[0] - sp[0]) < 1.6 && Math.abs(f[2] - sp[2]) < 1.2 || z === 'island' && !S.open && f[0] < -1.5 && f[1] < 10.4 || z === 'floor' && S.hoodDone; },
  /** Is the player somewhere a partner can pop up beside them? */
  safe(sim, p) { return !['sink', 'soap', 'top', 'hobL', 'hobM', 'hobR', 'hood', 'stairs'].includes(zone(sim, p.feet)) && onTower(sim, p) < 0 && p.feet[1] < 15; },

  think(b) {
    const sim = b.sim, S = sim.S, me = b.me, hu = b.human, m = b.mem, salt = b.index === 0;
    if (me.grounded || !m.z) m.z = zone(sim, me.feet, m.z); if (hu.grounded || !m.hz) m.hz = zone(sim, hu.feet, m.hz);
    const z = m.z, h = m.hz, zr = rank[z], hr = rank[h], on = (p, k) => sim.onSpot(p, BUTTONS[k].pos, BUTTONS[k].r), hf = hu.feet;

    // The human is spraying us up: ride it onto the ledge
    if (me.boosted > 0 && !m.fly) m.fly = LEDGES.find((l) => l.when(S) && sim.inBox(me.feet, l.from));
    if (m.fly) { if (me.feet[1] > m.fly.to[1] + .12) b.steer(m.fly.to[0], m.fly.to[2], { bold: true }); if (me.grounded && b.held('landed', true) > .15) { m.fly = null; b.held('landed', false); } if (!me.grounded) b.held('landed', false); return; }
    if (m.boost?.t > 0) { b.say('Up you go!'); return void b.boost(); } // finish what we started
    // F calls us over for a lift, anywhere
    if (b.call > 0 && !(S.hood > 0 && !S.hoodDone) && !this.apart(S, z, h)) {
      if (flat(hf, me.feet) > 1.9 || Math.abs(hf[1] - me.feet[1]) > .8) { b.say('Coming!'); b.call = Math.max(b.call, 5); if (b.held('fetch', true) > 3.5 && hu.grounded) return void b.rejoin(); return void b.near(1.1); }
      b.held('fetch', false); if (b.lift || LEDGES.some((l) => l.when(S) && sim.inBox(hf, l.from))) { b.say('Up you go!'); return void b.boost(); } if (b.explain()) return;
    } else b.held('fetch', false);
    // Up where we cannot help? Back to the player
    if (b.held('astray', !S.hoodDone && ((z === 'shelf' || z === 'hood') && !S.hobOff || !S.iceGone && zr > rank.gap && z !== 'shelf' && z !== 'hood' || !S.bread && zr > rank.top && hr <= rank.top)) > 1) { b.say('Wrong shelf! Coming back to you'); if (b.held('astray', true) > 2.2) b.rejoin(); return; }
    if (z !== 'floor' && z !== 'stairs' && me.grounded && me.feet[1] < 5.5 && !S.hoodDone) return void b.lost(); // fell off the counter
    // Someone got far ahead and there is no way to follow: catch up
    if (b.held('behind', hr >= rank.island && zr < rank.hood || hr >= rank.ice && zr < rank.left || hr > rank.gap && zr < rank.gap && !S.iceGone) > 3) return void b.lost();

    const go = (n) => b.goto(n), follow = () => b.near();
    switch (z) {
      case 'start': if (hr > zr || hf[0] > -13 || b.patience > 4 || S.bread) return void go('b0'); return void follow();
      case 'bin':
        if (S.bread) { if (hr < rank.tunnel) b.say('The door is open! Walk through the bread bin'); return void (S.breadDoor > .95 && (hr >= rank.tunnel || h === 'top' || b.patience > 2.5 || m.lead) ? (m.lead = true, go('c0')) : follow()); }
        if (h === 'top') { b.say(S.bread ? '' : 'Walk onto the glowing pad!'); return void go('b1'); }
        if (h !== 'bin') { if (go('b0')) b.point(nodes.a1); return void b.say('Over here! Walk with W, and press Space to jump over the rolling pin'); }
        if (S.bread) return;
        b.say(hf[0] > -11.3 ? 'Hold still, I\'ll spray you up!' : 'Stand on the mark by the bread bin and I\'ll spray you up'); return void (hf[0] > -11.6 ? b.boost([X, 0, 0]) : follow());
      case 'top': if (!S.bread) { b.say('I\'ll get the pad'); return void go('bt'); } if (hr < rank.top) { b.say('The door is open! Walk through the bread bin'); return void (S.breadDoor > .5 && go('b0')); } if (S.breadDoor > .9) go(hr >= rank.tunnel ? 'c0' : 'b0'); return;
      case 'tunnel': return void go(hr >= rank.tunnel || m.lead ? 'c0' : 'b1');
      case 'left': case 'soap': case 'sink': return this.sink(b, z, h, hr, on);
      case 'ice':
        if (!S.board) { b.say('Got the pad!'); return void go('d0'); }
        if (S.iceGone) return void (hr > zr ? go('e0') : follow());
        if (hr < rank.ice) return void (b.goto('d3') || 0);
        b.say(salt ? 'I\'ll melt the ice. Go to the vents and hold Shift!' : 'I\'ll make it sneeze. Face the ice and hold Shift!');
        if (go(salt ? 'd3' : 'nose') && Math.abs(hu.pos[0] - me.pos[0]) + Math.abs(hu.pos[2] - me.pos[2]) > .5) { const t = salt ? [7.6, 10.6, -15.3] : [6.4, 11.4, -18.4]; b.out.aim = t.map((v, i) => v - me.nozzle[i]); b.out.spray = true; } return;
      case 'gap': return void go(hr >= rank.gap ? 'e0' : 'd2');
      case 'hobE': case 'hobL': case 'hobM': case 'hobR': return this.hob(b, z, h, hr, on);
      case 'tower': return hr < rank.tower ? void (S.hobOff ? go('f0') : (b.say('I\'ve got this side. Come across!'), go('hc'))) : hr > rank.tower ? this.basketUp(b) : this.towers(b, on);
      case 'shelf': return this.shelf(b, h, hr);
      case 'hood': return this.hood(b, h, hr);
      case 'island': if (!S.open) return this.scale(b, salt, h); m.job = null; if (hr > rank.island) return void go('q0'); if (S.drawers >= 1) b.say('The drawers make stairs. Follow the glow!'); return void (b.sim.inBox(me.feet, [-6.3, 9, -.3, -1.7, 12, 4.7]) ? b.steer(0, 2.4, { bold: true }) : follow());
      case 'stairs': return void (b.nearest(me.feet) ? go('fl') : b.steer(me.feet[0], 7.6));
      default: return this.doors(b, h, hr);
    }
  },

  /** Two halves of one job in different places: stay at our end and just talk. */
  apart: (S, z, h) => !S.board && [z, h].every((k) => ['left', 'sink', 'soap', 'ice'].includes(k)) && z !== h || !S.hobOff && [z, h].every((k) => /^hob|tower/.test(k)) && z !== h || S.hobOff && !S.hoodDone && (z === 'shelf' || z === 'hood') && h === 'tower' || h === 'shelf' && z === 'tower' || z === 'tower' && h === 'tower' && !S.both_up,

  // One holds the tap, the other rides the sponge
  sink(b, z, h, hr, on) {
    const S = b.sim.S, me = b.me, hu = b.human, hf = hu.feet, sp = b.sim.prop('sponge').pos, raft = Math.abs(me.feet[0] - sp[0]) < 1.5 && Math.abs(me.feet[2] - sp[2]) < 1.1 && Math.abs(me.feet[1] - sp[1] - .3) < .5;
    if (z === 'soap') return void b.goto(hr > rank.sink ? 'rl' : 'tap'); // the artifact is ours by now
    if (z === 'sink') {
      if (!S.board && h === 'sink' && me.feet[1] < 8.6 && S.water < .5 && b.held('bothDown', hf[1] < 8.6) > 1.5) { b.say('I\'ll climb out and fill the sink'); return void b.goto('c3'); } // someone has to work the tap
      if (!S.board && h === 'left' && !on(hu, 'tap') && b.held('noTap', true) > (!S.art_watch && hf[0] > -2.9 && hf[2] < -18.5 ? .5 : 5) && S.water < .05) { b.say('I\'ll climb out and work the tap. You ride the sponge'); return void (raft && me.grounded ? b.hopTo(nodes.cad) : b.nearest(me.feet) ? b.goto('c3') : b.comeDown()); } if (on(hu, 'tap') || h !== 'left') b.held('noTap', false);
      if (raft && !S.board) {
        if (S.water < .95) { b.say(on(hu, 'tap') ? 'Keep holding it!' : 'Hold the tap pad to float me up'); return void b.steer(sp[0] + .1, sp[2], { bold: true, hop: false }); }
        b.say('Row, row, row!'); b.out.aim = [-1, 0, 0]; b.out.spray = true; b.steer(sp[0] + .3, sp[2], { bold: true, hop: false }); if (sp[0] > 1.7 && me.grounded) b.hopTo([4.6, C, -16.3], { dash: 8 }); return;
      }
      if (S.board && me.feet[1] < 8.6) { b.held('inSink', true) > 9 ? b.rejoin() : S.water < .05 && (b.nearest(me.feet) ? b.goto('c3') : b.comeDown()); return; } b.held('inSink', false);
      if (me.feet[1] > 8.6) return void b.goto(me.feet[2] < -18.5 ? 'd0' : hr >= rank.ice ? 'd2' : 'c2');
      if (me.grounded && Math.abs(me.feet[0] - sp[0]) < 2 && Math.abs(me.feet[2] - sp[2]) < 1.8) return void b.hopTo([sp[0], sp[1] + .3, sp[2]]); return void b.steer(sp[0], sp[2], { bold: true });
    }
    if (hr < rank.left) { b.say('This way! Walk through the bread bin'); return void b.goto('c0'); }
    if (S.board) return void (S.boardOut > .98 ? (hr > rank.soap ? b.goto('d2') : b.near()) : b.goto('c2'));
    if (h === 'soap') return;
    if (!S.art_watch && hf[0] > -2.75 && hf[0] < -1.7 && hf[2] < -18.5) { b.say('Something shiny up there. Hold still!'); return void b.boost([X, 0, 0]); }
    const holding = on(hu, 'tap'), theirs = holding && b.yields('tap', BUTTONS.tap.pos);
    if (h === 'left' && (holding && b.held('tapHeld', holding) > 1 || theirs || b.mem.ride)) {
      b.mem.ride = b.held('rideOff', !holding && !theirs) < 6; const ready = sp[0] > -3.4 && sp[0] < -1.5, low = S.water < .5;
      b.say(ready ? 'Hold the tap. I\'ll ride the sponge' : 'Step off the tap so the sponge comes back'); if (b.goto('c2', .25) && ready && holding && b.me.grounded) b.hopTo([sp[0], sp[1] + .3, sp[2]], { jump: !low, drop: low }); return;
    }
    const aboard = Math.abs(hf[0] - sp[0]) < 1.8 && Math.abs(hf[2] - sp[2]) < 1.4;
    if (h === 'left' && !aboard) { b.say(S.water > .1 ? 'Letting the water out. Then hop on the sponge' : 'Hop down onto the sponge, then I\'ll fill the sink'); return void (b.held('tapFree', true) < 1.5 ? b.near() : b.goto('c1')); } // filled too early, it floats off without you
    b.say(h === 'ice' ? 'Stand on the pad over there so I can cross!' : S.water > .9 ? 'Face me and hold Shift to row!' : 'Going up!'); b.goto('tap', .25);
  },

  // Held pads cool the glass. The middle one cools both sides
  hob(b, z, h, hr, on) {
    const S = b.sim.S, hu = b.human;
    if (S.hobOff) return void (hr >= rank.tower ? b.goto('f0') : b.near());
    if (z === 'hobL') return void b.goto('hb'); if (z === 'hobR') return void b.goto('hc');
    if (z === 'hobE') {
      if (hr < rank.hobE) return void b.goto('e0');
      if (h === 'hobE') {
        if (on(hu, 'hobA') && b.held('A', true) > .4) { b.say('Keep holding, I\'m crossing'); return void (S.heatL < .3 && b.goto('hb')); } if (!on(hu, 'hobA')) b.held('A', false);
        if (b.yields('hobA', BUTTONS.hobA.pos)) return void b.goto('ej');
        b.say('I\'ll keep this side cool. Run to the middle pad!'); return void b.goto('ha');
      }
      if (h === 'hobM' && on(hu, 'hobB') && S.heatL < .3 && S.heatR < .3) { b.say('Thanks, coming through!'); b.mem.through = true; return void b.goto('hc'); }
      if (h === 'tower') return void (b.held('across', true) > 1 && b.goto('hc'));
      if (h === 'hobM') b.say('Stand on the middle pad and I\'ll cross'); return void b.goto('ha');
    }
    if (h === 'tower') { if (on(hu, 'hobC')) { b.say('Coming!'); return void b.goto('hc'); } b.say('Hold the pad on your side for me'); return void (b.held('alone', true) > 5 ? this.leap(b) : b.goto('hb')); }
    if (b.mem.through && h === 'hobM' && on(hu, 'hobB') && S.heatR < .3) return void b.goto('hc'); b.mem.through = false;
    b.held('alone', false); b.say(h === 'hobM' ? 'Go on, I\'ll hold it' : 'Your turn! Both sides are cool'); b.goto('hb', .2);
  },

  // Nobody is holding the far pad: take a running jump over the hot glass, on whichever side has room to land
  leap(b) { const hf = b.human.feet, zz = hf[0] < 22.4 && Math.abs(hf[2] + 16.4) < 1.2 ? -18.2 : -16.4; if (b.steer(15.85, zz, { stop: .2, hop: false }) && b.me.grounded) b.hopTo([21.1, C, zz], { dash: 3 }); },

  // Whoever is on the pad makes the sockets leapfrog for the other
  towers(b, on) {
    const sim = b.sim, S = sim.S, me = b.me, hu = b.human, mine = onTower(sim, me), i = onTower(sim, hu), m = b.mem, pad = on(hu, 'tower');
    const high = (k) => k >= 0 && top(sim, k) > C + .4, going = mine >= 0 && (high(mine) && !high(i)); // if we are both climbing nobody works the pad, so we give way
    if (mine < 0 && me.feet[1] > C + .6 && me.grounded) return void b.steer(21.2, -15, { bold: true });
    if (pad && i < 0) m.climbT = b.time; const sticky = m.climb && b.time - m.climbT < 25;
    if (m.climb = going || !high(i) && (i < 0 || mine >= 0) && (sticky || pad && b.held('towerPad', true) > .5 || b.yields('tower', BUTTONS.tower.pos))) {
      const y = me.feet[1], next = (k, lo, hi) => { const d = top(sim, k) - y; if (d > lo && d < hi) b.hopTo([TOWERS[k][0], 0, TOWERS[k][1]]); };
      if (mine < 0) { b.say(S.t0 > .1 ? 'Step off the pad so I can hop on' : 'I\'ll climb. You work the pad'); if (b.goto('t0w') && S.t0 < .12) b.hopTo([22.5, C, -14.45]); return; }
      b.steer(TOWERS[mine][0], TOWERS[mine][1], { bold: true, hop: false });
      if (m.on !== mine) { m.on = mine; m.ready = false; } const mineUp = S['t' + mine]; if (mineUp > .9) m.ready = true; else if (mineUp < .04) m.ready = false; // our socket has been up: time for the next one
      if (mine === 0) { b.say(m.ready ? 'Now step off it!' : 'Stand on the pad!'); if (!pad && S.t0 < .97 || S.t1 > .3) next(1, .2, 1.35); }
      if (mine === 1) { b.say(m.ready ? 'Back on the pad!' : 'Stay off it for now'); if (pad) next(2, .1, 1.35); }
      if (mine === 2) { b.say(pad ? 'Keep holding!' : 'Hold the pad!'); if (SHELF - y < 1.45) b.hopTo([24.5, SHELF, -18.5]); }
      return;
    }
    if (!pad) b.held('towerPad', false);
    if (m.tw?.i !== i) { m.tw = { i, on: i === 0 || i === 2, t: 0 }; } const w = m.tw, there = w.on ? S.b_tower && (i ? S.t2 >= 1 : S.t0 >= 1) : S.t1 >= 1; w.t = there ? w.t + b.dt : 0;
    if (i === 0 && w.t > (w.on ? 1 : 1.2) || i === 1 && w.t > (w.on ? 1.2 : 1)) { w.on = !w.on; w.t = 0; }
    b.say(i < 0 ? 'I\'ll work the pad. Press Space to hop on the short socket' : i === 2 ? 'Press Space to jump to the shelf!' : i === 0 ? 'When I step off, hop to the next one' : 'When I step on, hop to the next one'); b.goto(w.on ? 'tp' : 'tpo', w.on ? .25 : .3);
  },
  basketUp(b) {
    const S = b.sim.S, f = b.me.feet, inside = Math.abs(f[0] - 21.5) < .95 && Math.abs(f[2] + 16.5) < .85 && Math.abs(f[1] - b.sim.movers.basket.pos[1] - .1) < .5;
    if (b.held('noLift', !inside && !S.b_lift) > 15) return void b.rejoin(); // they are busy up there: join them
    if (inside) { if (S.basket > .97) return void b.goto('s0'); b.say(S.basket < .1 ? 'I\'m in! Step off the pad' : 'Wheee!'); return void b.steer(21.5, -16.5, { bold: true, hop: false }); }
    if (S.basket < .04) return void b.goto('bk'); b.say('Hold the pad by the wall to send the basket down'); b.goto('bk0');
  },

  shelf(b, h, hr) {
    const S = b.sim.S, hf = b.human.feet;
    if (b.me.feet[1] > 17.5) { b.say('Wrong shelf! Coming down'); return void (b.held('admire', true) > .5 && b.goto('s0')); }
    if (Math.abs(b.me.feet[0] - 21.5) < 1 && b.me.feet[2] > -17.35) return void b.goto('s0');
    if (hr <= rank.tower) {
      const inside = Math.abs(hf[0] - 21.5) < .8 && Math.abs(hf[2] + 16.5) < .7 && Math.abs(hf[1] - b.sim.movers.basket.pos[1] - .1) < .6;
      if (inside && (S.basket < .06 || b.mem.haul)) { b.mem.haul = true; b.say('Going up!'); return void b.goto('sw'); } b.mem.haul = false; b.say('Get in the basket and I\'ll pull you up'); return void b.goto('s1');
    }
    b.mem.haul = false;
    if (h === 'hood') return void b.goto('hd');
    if (!S.art_goblet && hf[1] < 15 && hf[0] > 22.2 && hf[0] < 23.6) { b.say('Something shiny up there. Hold still!'); return void b.boost([.96, 0, -.28]); }
    if (hf[0] < 21.9 && hf[1] > 15.4) return void b.goto('s0');
    if (b.held('dawdle', true) > 5) b.say(S.art_goblet ? 'Jump on the tin, then onto the hood. Press Space!' : 'Look up! Stand under that shelf and I\'ll spray you'); b.near();
  },
  // Both pads, both of us, mind the pans
  hood(b, h, hr) {
    const S = b.sim.S, p = hoodPose(S.hood), hf = b.human.feet, m = b.mem;
    if (S.hoodDone) return void (hr >= rank.hood && b.goto('i0'));
    if (S.hood < .02 && b.held('alone', hr <= rank.tower) > .8) { b.say('Wait there, I\'ll send the basket'); return void b.goto('s1'); } // they fell: go and fetch them
    const d = HOOD_PADS.map((o) => Math.hypot(hf[0] - p[0] - o[0], hf[2] - p[2] - o[2])); if (m.pad === undefined || d[m.pad] < .8 && d[1 - m.pad] > 1.5) m.pad = h === 'hood' ? (d[0] < d[1] ? 1 : 0) : 0;
    b.say(h === 'hood' ? (d[1 - m.pad] < 1 ? 'Hold on, mind the pans!' : 'You take the other glowing pad') : 'Up here! It needs both of us'); const o = HOOD_PADS[m.pad]; b.steer(p[0] + o[0], p[2] + o[2], { bold: true, hop: false });
  },

  // 500 g: work out which fruit would do, fetch what is missing, leave the last bit to salt
  scale(b, salt, h) {
    const sim = b.sim, S = sim.S, me = b.me, hu = b.human, f = me.feet, m = b.mem, onPlate = (p) => Math.abs(p[0] + 4) < 2.05 && Math.abs(p[2] - 2) < 2.05 && p[1] > 9.3 && p[1] < 12.6, standing = f[0] > -6.4 && f[0] < -1.6 && f[2] > -.4 && f[2] < 4.8;
    if (h !== 'island') return void b.goto('i0');
    const all = FRUIT.map((n) => sim.prop(n)), grams = all.reduce((s, p) => s + (onPlate(p.pos) && hu.held !== p.name && me.held !== p.name ? p.mass * 100 : 0), 0);
    if (m.job) {
      const j = m.job, pr = sim.prop(j.n), q = pr.pos; j.t += b.dt; if (j.t > 16 || hu.held === j.n || q[1] < 8.8) { m.job = null; m.rest = .8; if (j.t > 16) (m.bad ??= {})[j.n] = b.time + 20; return; }
      if (me.held !== j.n) {
        if (j.got) { m.job = null; m.rest = .6; return; }
        const side = j.add ? 1 : -1, dx = (f[0] - q[0]) * side, reach = pr.radius + .75; // come round behind it, so it ends up in front of us
        if (dx < .5 && !j.close && !standing) { const zz = q[2] > 2.5 ? q[2] - 1.35 : q[2] + 1.35; if (dx < -.3 && Math.abs(f[2] - q[2]) < 1.1) b.steer(f[0], zz, { hop: false }); else b.steer(q[0] + side * reach, Math.abs(f[2] - q[2]) < 1.1 && dx < .3 ? zz : dx > .2 ? q[2] : zz); if (dx > .2) j.close = true; return; }
        j.close = true; b.steer(q[0], q[2], { stop: .05, bold: standing }); b.out.grab = flat(f, q) < reach + .5; return;
      }
      j.got = true; b.out.grab = true; const to = j.add ? j.to : [.9, 2.2], ahead = j.add ? .95 : 0, there = b.steer(to[0] + ahead, to[1], { stop: .3, bold: true, hop: false }) || j.add && onPlate(q) && q[0] < -3; if (me.grounded && b.speedNow < .6 && !there) b.jumpT = .4;
      if (there) { b.out.grab = false; m.job = null; m.rest = 1.3; } return;
    }
    if (standing) { b.steer(.1, f[2] > 4 ? 5 : 2.4, { bold: true }); return; }
    if (S.feet) b.say('Step off the scale, you\'re not fruit!');
    if (m.rest > 0) { m.rest -= b.dt; return void b.goto('i1'); }
    if (b.time > (m.thinkT || 0)) { m.thinkT = b.time + .6; const mv = scaleMoves(sim, me, hu, (n) => (m.bad?.[n] || 0) > b.time).moves[0]; m.move = mv || null; }
    if (m.move) {
      const free = scaleMoves(sim, me, hu).free;
      b.say(m.move.add ? 'I\'ll fetch some fruit' : 'Too heavy. I\'ll take one off'); m.job = { ...m.move, t: 0, to: free }; m.move = null; m.thinkT = 0; return;
    }
    const total = grams + S.salt, need = Math.round(TARGET - total), settled = grams > TARGET - 90 && grams < TARGET + 5;
    if (!settled) return void b.goto('i1');
    if (need > 3 && !salt || need < -4 && salt) b.goto(aside(b)); else b.goto('i1');
    if (need > 4 && !salt) return void b.say(`Just ${need} g short. Face the plate and hold Shift!`);
    if (need < -6 && salt) return void b.say('Too salty. Face the plate and hold Shift!');
    if ((need > 3 && salt || need < -4 && !salt) && flat(f, nodes.i1) < .5) { b.say(salt ? 'A pinch of salt…' : 'Pffft!'); b.out.aim = [-3.4 - me.nozzle[0], 9.6 - me.nozzle[1], 2 - me.nozzle[2]]; b.out.spray = true; }
  },

  doors(b, h, hr) {
    if (hr < rank.stairs) { b.say('Down here!'); return void b.goto('fl'); }
    const S = b.sim.S, hf = b.human.feet, m = b.mem, e = S.exit * 5; if (hf[2] > 17 || m.side === undefined) { if (!(Math.abs(hf[0]) < .3 && m.side)) m.side = hf[0] < 0 ? 1 : -1; }
    if (hf[2] < 9.5) return void b.goto('fl');
    if (b.me.feet[2] < 17.8) return void b.goto(m.side < 0 ? 'dl' : 'dr');
    b.say(b.human.using ? 'Heave!' : 'Take the other handle and hold E'); b.steer(m.side * (.8 + e), 18.7, { hop: false }); b.out.grab = flat(b.me.feet, [m.side * (.8 + e), 0, 19.4]) < 1.4;
  },
};
