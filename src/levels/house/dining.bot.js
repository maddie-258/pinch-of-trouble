// What the computer partner knows about the dining room. It reads the room fresh every step and does whichever job the human
// is not doing, so either of you can take either half of every puzzle, as Salt or as Pepper.
import { BUTTONS, T, BAR, SIDE, CAB, LAUNCH, HIT, STAND, LANTERN, FLAME, lampPos, handleAt, corner, liftY, ringPos, onKnife, onTray, onLamp, inLantern } from './dining.js';
import { flat } from '../../sim/bot.js';

const out = (s) => s.chair >= 1, ramp = (s) => s.rampK >= 1, fold = (s) => s.fenceK > .97, bridge = (s) => s.drawK >= 1, low = (s) => s.lift < .02 && !s.dock, docked = (s) => s.dock && s.lift > .7;
const nodes = {
  fl: [17, 0, 11], fs: [18.2, 0, 6.6], fw: [22.6, 0, 4], fb: [22.4, 0, 0], h1: [16.7, 0, 1.6], h0: [16.7, 0, -1.6], hx: [16.25, 0, 3.4], hy: [16.25, 0, 6.6], ff: [21.6, 0, 8.5],
  uc: [17.4, 0, 0], ua: [14.4, 0, 0], ud: [14.4, 0, 4.4], uz: [17.4, 0, -4.6], f1: [14.4, 0, 8.9], f2: [0, 0, 8.9], f3: [-17, 0, 8.9], f4: [-17, 0, -8.9], f5: [0, 0, -8.9], f6: [16.5, 0, -8.9], // the floor, in case somebody goes for a walk
  st1: [18.2, 1.2, 4.7], st2: [18.2, 2.35, 3.3], se: [18.1, 3.6, 1.2], sb: [16.7, 3.6, .7], sf: [19, 3.6, -1.4], ra: [17.6, 4.4, -1.4], rb: [16.2, 5.5, -1.4], rc: [14.9, 6.5, -1.4], rt: [13.4, T, -1.4],
  rp: [11.4, T, -2.9], tm: [11.3, T, -1.5], ps: [10.5, T + 1.07, .1], pl: [12.4, T + 2.13, .1], pj: [10.5, T, 1.5], kb: [7, T, .9], ke: [7, T + .25, 2.6], kq: [8.8, T, 1], kn: [8.88, T, -1.3], cs: [7.4, T + 5, -2.1], cx: [5.4, T, .9],
  te: [5.2, T, 0], tf: [5.2, T, 1.6], tw: [-5.2, T, 0], tv: [-5.2, T, 1.6], wa: [-8.8, T, 0], ar: [-9.5, T, 2.2], ap: [-10.6, T + 3.45, 3.3], le: [-13.35, T, 0], ls: [-13.2, T, 1.7], wm: [-11.6, T, 0],
  b0: [-13.1, T, 3], b1: [-15.5, 7.67, 3], b2: [-18.2, 8.26, 3], b3: [-20.9, 8.85, 3], b4: [-24.2, BAR, 3], ba: [-25, BAR, 0], bp: [-26.1, BAR, 1.1], c0: [-26.03, BAR, -3.27], c1: [-25.17, BAR, -1.13],
  sa: [-6, SIDE, -17.4], sm: [1, SIDE, -17.4], sk: [9.1, SIDE, -17.2], sr: [14.8, SIDE, -17.6], sp: [10.4, SIDE + 3.55, -18.9],
  ta: [21.2, CAB, -17], tb: [24, CAB, -16.4], tq: [25.1, CAB, -17.6], ts: [24, CAB, -14.7], tt: [26.8, CAB + 3.5, -18.9], o0: [24, 0, 10.5], ol: [23.4, 0, 18.9], or: [25.2, 0, 18.9],
};
const links = [
  ['fl', 'fs', 'walk'], ['fl', 'hy', 'walk'], ['hy', 'hx', 'walk', (s) => !out(s)], ['hx', 'h1', 'walk', (s) => !out(s)], ['h1', 'h0', 'walk', (s) => !out(s)], ['fs', 'hy', 'walk'], ['fl', 'ff', 'walk'], ['ff', 'fw', 'walk'], ['fw', 'fb', 'walk'], ['fs', 'ff', 'walk'],
  ['uc', 'ua', 'walk', out], ['uc', 'uz', 'walk', out], ['uz', 'f6', 'walk'], ['uz', 'h0', 'walk', (s) => !out(s)], ['ua', 'ud', 'walk'], ['ud', 'f1', 'walk'], ['f1', 'hy', 'walk'], ['f1', 'fl', 'walk'], ['f1', 'f2', 'walk'], ['f2', 'f3', 'walk'], ['f3', 'f4', 'walk'], ['f4', 'f5', 'walk'], ['f5', 'f6', 'walk'], ['f6', 'fb', 'walk'],
  ['fs', 'st1', 'jump'], ['st1', 'st2', 'jump'], ['st2', 'se', 'jump', out], ['se', 'sb', 'walk', out], ['se', 'sf', 'walk', out], ['sf', 'ra', 'walk', ramp], ['ra', 'rb', 'walk', ramp], ['rb', 'rc', 'walk', ramp], ['rc', 'rt', 'walk', ramp],
  ['rt', 'tm', 'walk'], ['tm', 'rp', 'walk'], ['tm', 'kn', 'walk'], ['kn', 'kq', 'walk'], ['kn', 'cx', 'walk'], ['kq', 'kb', 'walk'], ['kq', 'pj', 'walk'], ['kb', 'pj', 'walk'], ['kb', 'ke', 'walk', (s) => s.tilt < .3], ['kb', 'cx', 'walk'], ['pj', 'ps', 'jump'], ['ps', 'pl', 'jump'], ['ps', 'pj', 'drop'], ['pl', 'pj', 'drop'], ['cs', 'cx', 'drop'],
  ['cx', 'te', 'walk'], ['cx', 'tf', 'walk'], ['te', 'tf', 'walk'], ['tw', 'tv', 'walk'], ['tw', 'wa', 'walk'], ['tv', 'wa', 'walk'], ['wa', 'ar', 'walk'], ['ap', 'ar', 'drop'], ['wa', 'wm', 'walk'], ['wm', 'le', 'walk'], ['wm', 'ls', 'walk'], ['le', 'ls', 'walk'], ['ls', 'b0', 'walk'], ['wm', 'b0', 'walk'],
  ['b0', 'b1', 'walk', bridge], ['b1', 'b2', 'walk', bridge], ['b2', 'b3', 'walk', bridge], ['b3', 'b4', 'walk', bridge], ['b4', 'ba', 'walk'], ['ba', 'bp', 'walk'], ['b4', 'bp', 'walk'], ['ba', 'c1', 'walk'], ['ba', 'c0', 'walk'], ['c0', 'c1', 'walk'],
  ['sa', 'sm', 'walk'], ['sm', 'sk', 'walk'], ['sk', 'sr', 'walk'], ['sp', 'sk', 'drop'], ['ta', 'tb', 'walk'], ['tb', 'tq', 'walk'], ['tb', 'ts', 'walk'], ['tt', 'tq', 'drop'], ['o0', 'ol', 'walk'], ['o0', 'or', 'walk'], ['ol', 'or', 'walk'], ['ff', 'o0', 'walk', (s) => s.dock], ['fl', 'o0', 'walk', (s) => s.dock],
];

export const ORDER = ['start', 'chair', 'right', 'stand', 'tray', 'left', 'lamp', 'bridge', 'bar', 'air', 'side', 'lantern', 'top', 'slide', 'out'], rank = Object.fromEntries(ORDER.map((n, i) => [n, i]));
/** Which part of the room is this? */
export function zone(sim, f, old, p) {
  const S = sim.S, [x, y, z] = f;
  if (p?.carry) return 'air'; if (!S.dock && inLantern(S, f)) return 'lantern'; if (y > CAB - .6 && z < -13.4 && x > 16) return 'top'; if (S.runK > 0 && x > 21 && x < 27 && z > -14.5 && z < 8.6 && y > .35) return 'slide';
  if (z < -15.9 && y > SIDE - .5) return 'side'; if (x < -22.8 && y > BAR - .5) return 'bar'; if (onLamp(S, f)) return 'lamp'; if (x < -13.9 && z > 1.7 && z < 4.3 && y > T) return 'bridge';
  if (y > T - .4 && Math.abs(x) < 14.6 && Math.abs(z) < 5.4) return y > T + 4.4 && Math.hypot(x - STAND[0], z - STAND[1]) < 2.4 ? 'stand' : onTray(f) ? 'tray' : x > 0 ? 'right' : 'left';
  if (y > .9 && x > 13.6 && x < 20.4 && Math.abs(z) < 5.6) return 'chair'; if (y < 1.5) return S.dock ? 'out' : 'start'; return old || 'start';
}
/** Where to stand on the tray: the middle of the quarter that faces away from the one who blows, turning along with it. */
export const quarter = (s, from) => { const a = s.tray - from.t + from.a; return [1.7 * Math.cos(a), T + .12, -1.7 * Math.sin(a)]; };
export const quarterOf = (s, f) => { const q = Math.PI / 2, a = Math.atan2(-f[2], f[0]) - s.tray; return { t: 0, a: Math.round(a / q) * q }; };
/** Is a quarter of the flower door open towards this side (+1 right, -1 left)? */
export const doorOpen = (s) => { const q = Math.PI / 2, r = s.tray / q; return Math.abs(r - Math.round(r)) < .07; };
const LEDGES = [
  { from: [15, 3.4, -2.5, 20, 9.6, 2.5], to: [13, T, .6], when: (s) => s.chair >= 1 && !s.ramp }, { from: [-12, T - .5, 1, -8, T + 5.5, 4.5], to: [-10.6, T + 3.45, 3.2], when: (s) => !s.art_compass },
  { from: [8, SIDE - .5, -19, 12.5, SIDE + 5.6, -16], to: [10.4, SIDE + 3.55, -18.7], when: (s) => !s.art_shell }, { from: [24, CAB - .5, -19.6, 27.9, CAB + 5.6, -15.8], to: [26.8, CAB + 3.5, -18.8], when: (s) => !s.art_camera },
];
/** Within reach of a treasure that needs a lift: which way is up? */
export const lure = (s, f) => !s.art_compass && Math.abs(f[1] - T) < .5 && flat(f, nodes.ar) < 1 ? 'compass' : !s.art_shell && Math.abs(f[1] - SIDE) < .5 && flat(f, nodes.sk) < .9 ? 'shell' : !s.art_camera && Math.abs(f[1] - CAB) < .5 && flat(f, nodes.tq) < .9 ? 'camera' : null;
const TO = { compass: nodes.ap, shell: nodes.sp, camera: nodes.tt };
/** How hot the lantern's flame should be right now to come to rest at the top of the cabinet. */
export const wantHeat = (s) => { const d = CAB - liftY(s); return Math.abs(d) < .6 ? 0 : Math.max(-.6, Math.min(.8, d * .3)); };

export default {
  nodes, links,
  busy(b) { const f = b.me.feet, S = b.sim.S, z = zone(b.sim, f, b.mem.z, b.me); return ['stand', 'tray', 'lamp', 'bridge', 'air', 'lantern', 'slide'].includes(z) || onKnife(f, HIT) || onKnife(f, LAUNCH) || b.me.boosted > 0 || !!b.mem.fly || b.me.using || z === 'start' && f[2] < 5 && !out(S) || z === 'out'; },
  safe(sim, p) { return !['stand', 'tray', 'lamp', 'bridge', 'air', 'lantern', 'slide', 'chair'].includes(zone(sim, p.feet, null, p)) && !(p.feet[1] > SIDE + 2 && p.feet[2] < -14 && p.feet[1] < CAB - 1) && p.feet[1] < CAB + 2 && !(p.feet[1] > T + .6 && Math.abs(p.feet[0]) < 14.5 && Math.abs(p.feet[2]) < 5); },

  think(b) {
    const sim = b.sim, S = sim.S, me = b.me, hu = b.human, m = b.mem, f = me.feet, hf = hu.feet;
    if (me.grounded || me.carry || !m.z) m.z = zone(sim, f, m.z, me); if (hu.grounded || hu.carry || !m.hz) m.hz = zone(sim, hf, m.hz, hu);
    const z = m.z, h = m.hz, zr = rank[z], hr = rank[h];
    // The human is spraying us up: ride it onto the ledge
    if (me.boosted > 0 && !m.fly) m.fly = LEDGES.find((l) => l.when(S) && sim.inBox(f, l.from));
    if (m.fly) { if (f[1] > m.fly.to[1] + .12) b.steer(m.fly.to[0], m.fly.to[2], { bold: true }); if (me.grounded && b.held('landed', true) > .15) { m.fly = null; b.held('landed', false); } if (!me.grounded) b.held('landed', false); return; }
    if (m.boost?.t > 0) { b.say('Up you go!'); return void b.boost(m.dir); }
    if (!me.grounded && !me.carry) { if (z === 'slide') b.steer(24, f[2] + 4, { bold: true, hop: false }); else if (me.coast > 0) b.steer(STAND[0], STAND[1], { bold: true, hop: false }); return; }
    // F calls us over for a lift, wherever we are not holding something that keeps them safe
    if (b.call > 0 && z === h && !['tray', 'lamp', 'lantern', 'air', 'slide', 'stand', 'start'].includes(z) || b.call > 0 && b.lift && z === h && z === 'start') {
      if (flat(hf, f) > 1.9 || Math.abs(hf[1] - f[1]) > .8) { b.say('Coming!'); b.call = Math.max(b.call, 5); if (b.held('fetch', true) > 3.5 && hu.grounded) return void b.rejoin(); return void b.near(1.1); }
      b.held('fetch', false); if (b.lift || LEDGES.some((l) => l.when(S) && sim.inBox(hf, l.from))) { b.say('Up you go!'); m.dir = null; return void b.boost(); } if (b.explain()) return;
    } else b.held('fetch', false);
    // Someone got ahead and there is no way to follow: catch up
    if (b.held('behind', hr >= rank.side && zr < rank.air || hr >= rank.top && S.dock && zr < rank.lantern || hr >= rank.slide && z !== h && zr < rank.top || zr >= rank.side && hr <= rank.bar && S.gs !== 1) > 3) return void b.lost();
    // Something shiny just out of their reach
    const l = z === h && lure(S, hf); if (l && b.held('lure', Math.hypot(hu.vel[0], hu.vel[2]) < 1.5) > .7) { b.say('Something shiny up there. Hold still!'); const t = TO[l], d = flat(t, hf) || 1; m.dir = [(t[0] - hf[0]) / d, 0, (t[2] - hf[2]) / d]; return void b.boost(m.dir); } if (!l) b.held('lure', false);

    switch (z) {
      case 'start': return this.chair(b, h, hr);
      case 'chair': return this.seat(b, h, hr);
      case 'right': return this.right(b, h, hr);
      case 'stand': if (S.fence) return void (S.fenceK > .9 && b.goto('cx')); b.say('I\'ll get the pad'); return void b.steer(STAND[0], STAND[1]);
      case 'tray': return this.ride(b, h, hr);
      case 'left': return this.left(b, h, hr);
      case 'lamp': return this.swing(b, h, hr);
      case 'bridge': return void (hr >= rank.bar || f[0] < -18 ? b.goto('b4') : b.goto('b0'));
      case 'bar': return this.bar(b, h, hr);
      case 'air': return this.fly(b);
      case 'side': return this.side(b, h, hr);
      case 'lantern': return this.lantern(b, h, hr);
      case 'top': return this.top(b, h, hr);
      case 'slide': return void b.steer(24 + this.dodge(S, f), f[2] + 4, { bold: true, hop: false });
      default: return this.leave(b, h, hr);
    }
  },
  /** Lean away from the next rolling napkin ring. */
  dodge(S, f) { for (let i = 0; i < 5; i++) { const q = ringPos(S, i).p; if (q[2] > f[2] - .3 && q[2] < f[2] + 5) return q[0] > 24 ? -1.3 : 1.3; } return 0; },

  // One handle each, then up the steps
  chair(b, h, hr) {
    const S = b.sim.S, hf = b.human.feet, f = b.me.feet, m = b.mem;
    if (hr >= rank.right && !S.ramp || out(S)) { if (hr <= rank.start && !m.lead && b.patience < 5 && hf[2] > 7.6) return void b.near(); m.lead = true; b.say(hr <= rank.start ? 'This way! Up the steps' : ''); return void b.goto('sf'); }
    if (h !== 'start') { b.say('Down here! We have to move the chair first'); return void b.goto('fs'); }
    if (hf[2] > 7 && !b.human.using && b.patience < 3 && f[2] > 7) { b.say('That chair is in the way. Let\'s pull it out together'); return void b.near(); }
    const d = [0, 1].map((i) => flat(handleAt(S, i), hf)); if (b.human.using || d[0] < 1.4 || d[1] < 1.4) m.side = d[0] < d[1] ? 1 : 0; m.side ??= 0; const at = handleAt(S, m.side);
    b.say(b.human.using ? 'Heave!' : 'Take the other handle and hold E'); if (b.me.using || flat(f, at) < 1.6) { b.steer(at[0] + .65, at[2], { hop: false, stop: .05 }); b.out.look = -Math.PI / 2; b.out.grab = flat(f, at) < 1.35; return; }
    if (b.walkable(f, [at[0] + .65, 0, at[2]])) b.steer(at[0] + .65, at[2], { hop: false }); else b.goto(S.chair < .05 ? 'h' + m.side : 'fb');
  },
  seat(b, h, hr) {
    const S = b.sim.S, hf = b.human.feet, f = b.me.feet;
    if (!out(S)) { b.say('Not yet. We have to pull the chair out first'); return void b.goto('fs'); }
    if (hr >= rank.right) { if (ramp(S)) return void b.goto('rt'); if (hr === rank.right || hr === rank.stand) b.say('Stand on the pad up there to roll out the napkin'); return void b.goto(f[2] < -.6 || f[1] < 3 ? 'se' : 'sb'); }
    if (f[1] < 3.3) return void b.goto(hr >= rank.chair ? 'se' : f[1] > 2 ? 'st2' : 'st1');
    if (S.ramp) { b.say('Walk up the napkin!'); return void (hf[1] > 3.3 ? b.goto('rt') : b.goto('sf')); }
    if (hf[1] > 3.3 && b.human.grounded && hf[0] < 17.4 && hf[2] > -1) { b.say('Hold still, I\'ll spray you up!'); return void b.boost(b.mem.dir = [-1, 0, 0]); }
    if (hf[1] > 3.3) { b.say('Stand on the mark by the table and I\'ll spray you up'); return void b.goto('sf'); }
    b.say('Come up here! Press Space to jump up the steps'); b.goto('sf');
  },

  right(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem;
    if (!S.ramp) { b.say(hr < rank.right ? 'I\'ll get the pad' : ''); return void b.goto('rp'); }
    if (hr < rank.right) { b.say('Walk up the napkin!'); return void (b.near(2.5) && 0) || void b.goto('tm'); }
    if (!S.fence) {
      const hit = onKnife(hf, LAUNCH), pl = nodes.pl, climbing = hf[1] > T + .7 && hf[0] > 9 && hf[2] < 1.4 && hf[2] > -1.4;
      if (h === 'stand') { b.say('Stand on the pad up there!'); return void b.goto(f[1] > T + .8 ? 'pj' : 'cx'); }
      if (climbing || !hit && m.blade && b.held('blade', !climbing) < 5) { m.blade = true; if (climbing) b.held('blade', false); b.say(hf[1] > T + 1.8 ? 'Ready! Jump onto the wooden handle' : 'I\'ll stand on the blade. You climb the plates'); return void (b.goto('ke') || 0); }
      m.blade = false; if (onKnife(hf, HIT) && f[1] < T + .8) { b.say('Now climb the plates. You need to jump from high up'); return void b.goto('kb'); }
      if (hit && b.held('hit', true) > .3 || f[1] > T + 1.8) {
        b.say('Hold on tight! I\'ll jump on the handle'); if (f[1] < T + 1.9) return void b.goto('pl'); if (!b.goto('pl', .25)) return; if (hit && b.speedNow < .6) b.hopTo([HIT[0], T + .3, HIT[1]]); return;
      } if (!hit) b.held('hit', false);
      b.say('Stand on the shiny blade. I\'ll climb the plates'); return void (b.patience > 9 ? b.goto('kq') : b.goto('pj'));
    }
    if (S.fenceK < .97) return void b.near(); if (f[1] > T + .8) return void b.goto('pj');
    return this.door(b, h, hr, 1);
  },
  // Outside the flower door, on the right (+1) or left (-1) side
  door(b, h, hr, sd) {
    const S = b.sim.S, me = b.me, f = me.feet, hu = b.human, hf = hu.feet, m = b.mem, far = sd > 0 && hr > rank.tray, spot = sd > 0 ? 'tf' : 'tv', gate = sd > 0 ? 'te' : 'tw';
    if (h === 'tray') { // blow until they are through, then let go
      const there = hf[0] < -1.1 && Math.abs(hf[2]) < .45; if (there) m.let = b.time; if (Math.hypot(hf[0], hf[2]) > 2.7) { b.say('Go further in, to the middle of your quarter'); return void b.goto(spot); }
      if (there || b.time - (m.let ?? -9) < 1) { b.say('You\'re through! Step off'); return void b.goto(spot); }
      b.say('Round we go! Stay in the middle'); if (b.goto(spot, .35)) { b.out.aim = [0 - me.nozzle[0], T + 1.1 - me.nozzle[1], 0 - me.nozzle[2]]; b.out.spray = true; } return;
    }
    if (far) { b.say('Now you blow, and I\'ll ride'); if (b.goto(gate) && doorOpen(S) && (b.held('gate', true) > .4)) b.steer(1.7 * sd, 0, { bold: true, hop: false }); if (b.speedNow > .5 && flat(f, nodes[gate]) < 1.6 && Math.abs(f[0]) < 5) b.steer(1.7 * sd, 0, { bold: true, hop: false }); return; }
    b.held('gate', false); if (sd < 0) { b.say('Your turn! Step in and I\'ll blow you round'); return void b.goto(spot); }
    b.say('Step into the flower door. I\'ll blow you round'); return void b.goto(spot);
  },
  ride(b, h, hr) {
    const S = b.sim.S, f = b.me.feet, m = b.mem; if (Math.hypot(f[0], f[2]) > 2.9 && m.off) return void b.steer(m.off * 5.2, 0, { bold: true, hop: false });
    if (h === 'tray') { m.off = f[0] > 0 ? 1 : -1; b.say('One at a time! I\'ll step off and blow'); if (doorOpen(S) && Math.abs(f[2]) < Math.abs(f[0])) b.steer(m.off * 5.2, 0, { bold: true, hop: false }); return; } m.off = 0;
    if (!m.q) { m.q = quarterOf(S, f); m.q0 = f[0] > 0 ? 1 : -1; } const at = quarter(S, m.q), goal = -1;
    if (at[0] * goal > 1.3 && Math.abs(at[2]) < .35 && doorOpen(S)) { m.off = goal; return void b.steer(goal * 5.2, 0, { bold: true, hop: false }); }
    b.say(Math.abs(b.human.feet[0]) < 9 ? 'Blow on the sails! Face them and hold Shift' : 'Come back! Blow on the sails for me'); b.steer(at[0], at[2], { bold: true, hop: false });
  },

  left(b, h, hr) {
    const S = b.sim.S, f = b.me.feet, hu = b.human, hf = hu.feet, m = b.mem; m.q = null;
    if (hr <= rank.tray) return void this.door(b, h, hr, -1);
    if (S.draw) { if (hr >= rank.bridge) return void (bridge(S) && b.goto('b4')); b.say('The bridge is down. This way!'); return void (bridge(S) && (b.patience > 3 || hf[0] < -12.4) ? b.goto('b4') : b.near()); }
    if (h === 'lamp' && (hu.grounded || S.lx < -2)) { m.led = false; b.say(Math.abs(S.lx) > 2.6 ? 'Jump off at the far end!' : 'Hold tight, I\'ll push!'); if (b.goto('ls', .35)) { const l = lampPos(S.lx); b.out.aim = l.map((v, i) => v - b.me.nozzle[i]); b.out.spray = true; } return; }
    if (h === 'bar') { b.say('Stand on the pad to let the bridge down'); return void b.goto('ls'); }
    const pushing = hu.spraying && hf[0] < -11.4 && hu.aim[0] < -.3, near = hf[0] < -11.2; if (pushing) m.led = true;
    if (m.led || near && b.held('dither', true) > 9) { b.say('You push the lamp, I\'ll ride it'); const l = lampPos(S.lx); if (b.goto('le', .3) && Math.abs(S.lx) < .6) b.hopTo([l[0] + .25, l[1], 0]); return; } if (!near) b.held('dither', false);
    b.say(near ? 'Jump onto the lamp. I\'ll make it swing' : 'Over here! See that lamp?'); near || b.patience > 3 ? b.goto('ls') : b.near();
  },
  swing(b, h, hr) {
    const S = b.sim.S, me = b.me, l = lampPos(S.lx), v = b.sim.h?.lv ?? 0; if (h === 'lamp') { b.say('Too crowded! I\'ll hop off and push'); if (S.lx > -.6 && v > -.5) b.hopTo([-13.2, T, .3]); return; }
    if (S.draw) { if (S.lx > -.4) b.hopTo([-13.2, T, .3]); return; }
    if (hr >= rank.bar) { b.say('Stand on the pad to let the bridge down'); return; }
    b.say(Math.abs(S.lx) > 2 ? 'Wheee! Keep going!' : 'Face the lamp and hold Shift to push me'); const far = S.lx < -2.75; b.steer(l[0] + (S.lx < -1.2 && v < 0 ? -.75 : 0), 0, { bold: true, hop: false }); if (far && v > -1.4) b.hopTo([-24.8, BAR, 0]);
  },

  bar(b, h, hr) {
    const S = b.sim.S, hu = b.human, hf = hu.feet, f = b.me.feet, m = b.mem; if (!S.draw) { b.say('I\'ll let the bridge down'); return void b.goto('bp'); }
    if (h !== 'bar') { b.say('Walk up the bridge!'); return void (hr < rank.bridge && b.patience > 14 ? b.goto('b0') : b.goto('ba')); }
    const d = [0, 1].map((i) => flat(corner(S, i), hf)); if (hu.using || Math.min(...d) < .8) m.cap = hu.using === 'cap0' ? 1 : hu.using === 'cap1' ? 0 : d[0] < d[1] ? 1 : 0; m.cap ??= 1;
    b.say(hu.using ? 'Here we go!' : 'Take a corner of the napkin and hold E'); const at = corner(S, m.cap); b.goto('c' + m.cap, .25); b.out.grab = flat(f, at) < .9;
  },
  fly(b) {
    const S = b.sim.S, tx = Math.max(-5, Math.min(8, S.gx + 6)), d = [tx - S.gx, -18.4 - S.gz], l = Math.hypot(...d) || 1; b.say(S.gz > -13 ? 'Steer for the sideboard! Hold W and look at it' : 'Hold on, nearly there!'); b.out.grab = true; b.out.mx = d[0] / l; b.out.mz = d[1] / l;
  },
  side(b, h, hr) {
    const S = b.sim.S, f = b.me.feet, hf = b.human.feet, m = b.mem; if (f[1] > SIDE + 1.5 && f[0] < 15) { b.say('Coming down'); return void (b.held('admire', true) > .5 && b.goto('sk')); }
    if (hr > rank.lantern) return void b.goto('sr'); if (h === 'lantern') { b.say('I\'m coming aboard'); return void this.board(b); }
    if (hf[0] > 13 || b.patience > 4 && !m.shy) { b.say('Climb into the lantern!'); if (f[0] > 12.5 && b.patience > 3) return void this.board(b); return void b.goto('sr'); } b.near();
  },
  board(b) { const S = b.sim.S, f = b.me.feet; if (!low(S)) return void b.goto('sr'); if (f[0] < 14) return void b.goto('sr'); b.steer(LANTERN[0] - 1.2, LANTERN[1] + (b.human.feet[0] < LANTERN[0] - .3 && Math.abs(b.human.feet[2] - LANTERN[1]) < .9 ? 1.1 : 0), { bold: true, hop: false }); },
  lantern(b, h, hr) {
    const S = b.sim.S, me = b.me, f = me.feet, hf = b.human.feet, y = liftY(S), m = b.mem, pepper = b.index === 1; if (S.dock) return void b.goto('ta');
    if (h !== 'lantern') { b.say(S.lift > .05 ? 'Hold on, it\'s going down again' : 'Climb aboard! It only flies with both of us'); const far = [LANTERN[0] + 1.2, LANTERN[1]]; return void this.round(b, far); }
    // opposite the human, across the flame
    const a = Math.atan2(hf[2] - LANTERN[1], hf[0] - LANTERN[0]) + Math.PI; this.round(b, [LANTERN[0] + Math.cos(a) * 1.2, LANTERN[1] + Math.sin(a) * 1.2]);
    const w = wantHeat(S), d = CAB - y; if (pepper ? S.heat < w - .1 : S.heat > w + .1) { b.say(pepper ? 'Up, up, up!' : 'Easy now…'); b.out.aim = [LANTERN[0] - me.nozzle[0], y + FLAME - me.nozzle[1], LANTERN[1] - me.nozzle[2]]; b.out.spray = true; }
    else b.say(pepper ? (d < -.4 ? 'Too high! Cool the flame, hold Shift' : 'Gently. Cool the flame a little when we get close') : d > 1 ? 'Heat the flame! Face it and hold Shift' : 'Nearly level. Steady!');
  },
  /** Walk round the burner instead of into it. */
  round(b, to) { const f = b.me.feet, a = Math.atan2(f[2] - LANTERN[1], f[0] - LANTERN[0]), t = Math.atan2(to[1] - LANTERN[1], to[0] - LANTERN[0]), d = Math.atan2(Math.sin(t - a), Math.cos(t - a)), n = Math.abs(d) < .5 ? t : a + Math.sign(d) * .5; if (Math.abs(d) < .12 && Math.hypot(to[0] - f[0], to[1] - f[2]) < .35) return true; b.steer(LANTERN[0] + Math.cos(n) * 1.15, LANTERN[1] + Math.sin(n) * 1.15, { bold: true, hop: false }); return false; },
  top(b, h, hr) {
    const S = b.sim.S, f = b.me.feet, hf = b.human.feet, m = b.mem; if (f[0] < 20.4) return void b.steer(21.4, -17, { bold: true, hop: false }); if (f[1] > CAB + 1) return void (b.held('admire', true) > .5 && b.goto('tq'));
    if (S.runK < 1) { b.say('Come over here, onto the cabinet'); return void b.near(); } if (hr >= rank.slide) { if (b.goto('ts', .4)) b.steer(24, -10, { bold: true, hop: false }); return; }
    b.say('Slide down the cloth! Steer round the napkin rings'); b.patience > 6 && b.goto('ts', .4) && b.steer(24, -10, { bold: true, hop: false }); b.patience <= 6 && b.near();
  },
  leave(b, h, hr) { if (b.held('early', b.sim.S.runK < 1) > 1.5) { b.say('Coming back up to you'); return void (b.held('early', true) > 2.5 && b.rejoin()); } if (hr < rank.out) { b.say('Down here! Slide!'); return void b.goto('o0'); } b.say('Out through the door, both of us!'); b.goto(b.human.feet[0] < 24.3 ? 'or' : 'ol'); },
};
