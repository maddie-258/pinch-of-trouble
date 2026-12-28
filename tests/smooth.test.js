// What stands on a moving platform must look still against it, whatever the frame rate. Uses the same between-steps rule as view.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { readFileSync } from 'node:fs';
import { Game } from '../src/game.js';
import kitchen from '../src/levels/house/kitchen.js';
import dining from '../src/levels/house/dining.js';
import living from '../src/levels/house/living.js';
import laundry, { tray } from '../src/levels/house/laundry.js';
import { STATES as WASHING } from './laundry.steps.js';
import { STATES } from './living.steps.js';
import { discAt } from '../src/levels/house/living.bot.js';
import { emptyInput } from '../src/sim/player.js';
import { T } from '../src/sim/tuning.js';
const geo = JSON.parse(readFileSync(new URL('../src/levels/house/kitchen.geo.json', import.meta.url)));
test('riding the hood and the basket is steady at 60, 120 and 144 frames a second', async () => {
  await RAPIER.init();
  for (const fps of [60, 120, 144]) for (const ride of ['hood', 'basket']) {
    const g = new Game({ R: RAPIER, room: { id: "kitchen", level: kitchen, geo }, quiet: true, net: null, me: 0 }), S = g.sim.S; g.running = true; for (const p of g.sim.pans) p.body.setTranslation({ x: 0, y: 24, z: 0 }, true); const [a, b] = g.sim.players;
    Object.assign(S, { bread: 1, breadDoor: 1, board: 1, boardOut: 1, iceGone: 1, ice: 0, hobOff: 1 }); if (ride === 'hood') { a.teleport([12.4, 17.6, -14.9]); b.teleport([18.6, 17.6, -19.1]); } else { a.teleport([21.5, 15.2, -16.5]); b.teleport([24.9, 15.3, -18.7]); } for (const q of [a, b]) q.pass = { side: 2, up: true, rowed: true, bad: 0, cl: 9, cr: 9, hot: [0, 0, 0, 0] };
    const m = g.sim.movers[ride], rel = [], at = (o, was) => { const k = g.acc / T.dt, n = o.pos; return n.map((x, i) => was.p[i] + (x - was.p[i]) * k); };
    for (let i = 0; i < fps * 4; i++) { g.update(1 / fps, emptyInput()); if (i > fps * 1.5) { const x = at(a, g.prev[0]), y = at(m, g.prevMovers[ride]); rel.push(x.map((v, k) => v - y[k])); } }
    let worst = 0; for (let i = 2; i < rel.length; i++) worst = Math.max(worst, Math.hypot(...rel[i].map((v, k) => v - 2 * rel[i - 1][k] + rel[i - 2][k]))); assert.ok(Math.abs(m.pos[1] - m.home[1]) + Math.abs(m.pos[2] - m.home[2]) > .5, ride + ' moved'); assert.ok(worst < .004, `${ride} at ${fps}: shakes by ${worst.toFixed(4)}`);
  }
});

test('riding the lamp, the tray and the lantern is steady too', async () => {
  await RAPIER.init(); const geo = JSON.parse(readFileSync(new URL('../src/levels/house/dining.geo.json', import.meta.url))), free = { left: true, flung: true, turn: 9, bad: -99, swung: true, flew: true };
  for (const fps of [60, 120, 144]) for (const ride of ['lamp', 'tray', 'lantern']) {
    const g = new Game({ R: RAPIER, room: { id: 'dining', level: dining, geo }, quiet: true, net: null, me: 0 }), S = g.sim.S, m = g.sim.movers[ride], [a, b] = g.sim.players; g.running = true;
    Object.assign(S, { chair: 1, ramp: 1, rampK: 1, fence: 1, fenceK: 1 }, ride === 'lamp' ? { lx: 2.6 } : ride === 'lantern' ? { gs: 2, heat: .5 } : {}); g.sim.step(); const r = a.feet[1] - a.pos[1], put = (p, x, y, z) => { p.teleport([x, y - r + .02, z]); p.pass = { ...free, tray: S.tray }; };
    if (ride === 'lamp') { put(a, -16.8 + S.lx, m.pos[1] + .02, 0); put(b, -8, 7.2, 1); } else if (ride === 'tray') { put(a, 2.2, 7.33, 0); put(b, -5.2, 7.2, 1.6); } else { put(a, 16.7, 6.5, -17.6); put(b, 19.1, 6.5, -17.6); }
    const rel = [], q = (o, was) => { const k = g.acc / T.dt; return o.pos.map((x, i) => was.p[i] + (x - was.p[i]) * k); }, turn = (v, a) => [v[0] * Math.cos(a) - v[2] * Math.sin(a), v[1], v[0] * Math.sin(a) + v[2] * Math.cos(a)]; let far = 0; const from = S.tray;
    for (let i = 0; i < fps * 3; i++) { if (ride === 'tray') b.in = { ...emptyInput(), spray: true, aim: [1, 0, -.3] }; if (g.guide) g.guide = null; g.bot && (g.bot.think = () => b.in); g.update(1 / fps, emptyInput()); if (i > fps) { const x = q(a, g.prev[0]), y = q(m, g.prevMovers[ride]), d = x.map((v, k) => v - y[k]); rel.push(d); far = Math.max(far, ride === 'tray' ? Math.abs(S.tray - from) : Math.hypot(...m.pos.map((v, k) => v - m.home[k]))); } }
    let worst = 0; for (let i = 2; i < rel.length; i++) worst = Math.max(worst, Math.hypot(...rel[i].map((v, k) => v - 2 * rel[i - 1][k] + rel[i - 2][k]))); assert.ok(far > .3, `${ride} moved (${far.toFixed(2)})`); assert.ok(worst < .006, `${ride} at ${fps}: shakes by ${worst.toFixed(4)}`);
  }
});

test('riding the trolley, the record and the mobile is steady too', async () => {
  await RAPIER.init(); const geo = JSON.parse(readFileSync(new URL('../src/levels/house/living.geo.json', import.meta.url)));
  for (const fps of [60, 120, 144]) for (const ride of ['trolley', 'platter', 'mobile']) {
    const g = new Game({ R: RAPIER, room: { id: 'living', level: living, geo }, quiet: true, net: null, me: 0 }), S = g.sim.S, m = g.sim.movers[ride], [a, b] = g.sim.players; g.running = true; const cp = { trolley: 1, platter: 4, mobile: 6 }[ride];
    Object.assign(S, STATES[cp]); living.fresh(g.sim); g.sim.step(); const put = (p, x, y, z) => { p.teleport([x, y + .57, z]); p.checkpoint = cp; p.pass = { sprung: true, rode: true, flew: true, bad: -99 }; };
    if (ride === 'trolley') { put(a, 2, 5.5, 3.6); put(b, -9.3, 5.9, 7.3); } else if (ride === 'platter') { put(a, ...discAt(.7)); put(b, 9.6, 6.2, -16.4); } else { put(a, 15.2, 13.65, -9.5); put(b, 25.4, 13.5, -3.4); }
    const rel = [], q = (o, was) => { const k = g.acc / T.dt; return o.pos.map((x, i) => was.p[i] + (x - was.p[i]) * k); }; let far = 0; const from = [S.tx, S.rec, S.ma]; if (g.guide) g.guide = null; g.bot && (g.bot.think = () => ({ ...emptyInput() }));
    for (let i = 0; i < fps * 3; i++) { if (ride === 'platter') { S.trk = 1; S.sp = .3; S.r1 = 0; S.lidK = 1; } g.update(1 / fps, emptyInput()); if (i > fps) { const x = q(a, g.prev[0]), y = q(m, g.prevMovers[ride]); rel.push(ride === 'trolley' ? x.map((v, k) => v - y[k]) : x); far = Math.max(far, Math.abs(S.tx - from[0]), Math.abs(S.rec - from[1]), Math.abs(S.ma - from[2])); } }
    let worst = 0; for (let i = 2; i < rel.length; i++) worst = Math.max(worst, Math.hypot(...rel[i].map((v, k) => v - 2 * rel[i - 1][k] + rel[i - 2][k]))); if (process.env.TRACE) console.log(ride, fps, 'moved', far.toFixed(2), 'shake', worst.toFixed(4), 'alive', a.alive, a.feet.map((v) => v.toFixed(1)).join()); assert.ok(far > .3, `${ride} moved (${far.toFixed(2)})`); assert.ok(worst < .006, `${ride} at ${fps}: shakes by ${worst.toFixed(4)}`);
  }
});

test('riding the boat, a tray, the bubble and the turning drum is steady too', async () => {
  await RAPIER.init(); const geo = JSON.parse(readFileSync(new URL('../src/levels/house/laundry.geo.json', import.meta.url)));
  for (const fps of [60, 120, 144]) for (const ride of ['boat', 'tray0', 'bubble', 'drum']) {
    const g = new Game({ R: RAPIER, room: { id: 'laundry', level: laundry, geo }, quiet: true, net: null, me: 0 }), S = g.sim.S, m = ride === 'bubble' ? { get pos() { return [S.bx, S.by, S.bz]; } } : g.sim.movers[ride], [a, b] = g.sim.players; g.running = true; const cp = { boat: 1, tray0: 5, bubble: 3, drum: 8 }[ride];
    Object.assign(S, WASHING[cp]); laundry.fresh(g.sim); if (ride === 'drum') { S.lid = 1; S.dr = 2; } if (ride === 'bubble') Object.assign(S, { bub: 2, bw: 0, bx: -3, by: 9.5, bz: -12 }); g.sim.step(); const put = (p, x, y, z) => { p.teleport([x, y + .57, z]); p.checkpoint = cp; p.pass = { climbed: true, sailed: true, floated: true, lined: true, flew: true, bad: -99 }; };
    if (ride === 'boat') { S.know = 1; put(a, S.ox - .4, 5.42, S.oz); put(b, -9, 7.2, -14); g.sim.h.goal = [-18.4, -11.6, 0]; } else if (ride === 'tray0') { const t = tray(0, S.line); put(a, t[0] + .6, 8.68, t[2]); put(b, 7.4, 8, 3.6); } else if (ride === 'bubble') { put(a, S.bx, S.by - .6, S.bz); put(b, -4.2, 7.2, -16); } else { put(a, 14.2, 1.12, -13.9); put(b, 15, 1.2, -11.6); g.sim.level.tumbled = () => {}; g.sim.props.forEach((q, i) => q.body.setTranslation({ x: 5 + i * 2, y: 1, z: 12 }, true)); /* here only the ride counts, not the buttons and socks */ }
    const rel = [], q = (p, was) => { const k = g.acc / T.dt; return p.map((x, i) => was[i] + (x - was[i]) * k); }; let far = 0; const from = ride === 'drum' ? 0 : [...m.pos]; g.guide = null; b.in = { ...emptyInput(), grab: ride === 'tray0' };
    for (let i = 0; i < fps * 3; i++) { if (ride === 'drum') g.sim.h.t = 1; g.update(1 / fps, ride === 'drum' ? { ...emptyInput(), mx: Math.max(-1, Math.min(1, -S.dw * 4.8 / 5.6 + (14.2 - a.pos[0]) * .6)) } : emptyInput()); if (i > fps * 1.2) { const x = q(a.pos, g.prev[0].p), y = ride === 'boat' || ride === 'tray0' ? q(m.pos, g.prevMovers[ride].p) : null; if (a.tumble > 0) { rel.length = 0; continue; } rel.push(y ? x.map((v, k) => v - y[k]) : x); far = Math.max(far, ride === 'drum' ? Math.abs(S.da) : Math.hypot(...m.pos.map((v, k) => v - from[k]))); } }
    let worst = 0; const all = []; for (let i = 2; i < rel.length; i++) all.push(Math.hypot(...rel[i].map((v, k) => v - 2 * rel[i - 1][k] + rel[i - 2][k]))); all.sort((x, y) => x - y); worst = all[Math.floor(all.length * .985)] ?? 0; if (process.env.TRACE) console.log(ride, fps, 'moved', far.toFixed(2), 'shake', worst.toFixed(4), 'max', all.at(-1)?.toFixed(4), 'alive', a.alive, a.feet.map((v) => v.toFixed(1)).join(), rel.length);
    assert.ok(far > .3, `${ride} moved (${far.toFixed(2)})`); assert.ok(rel.length > fps * .5 && worst < (ride === 'drum' ? .012 : .007), `${ride} at ${fps}: shakes by ${worst.toFixed(4)}`);
  }
});
