// Nothing that moves in the living room may ever hurl a shaker about, wherever it stands and whatever it presses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { at as inLiving } from './living.steps.js';
import { at as inLaundry } from './laundry.steps.js';
import { tray, TRAY, DRUM, DR, VENTS, strip } from '../src/levels/house/laundry.js';
import { rng } from './follower.js';
import { TRY, DISC, RISE, stepAt, leafEnd, CUSH, FROM, TO } from '../src/levels/house/living.js';
const near = (c, r, dy = 0) => (q) => { const a = q() * 6.283, l = Math.sqrt(q()) * r; return [c[0] + Math.cos(a) * l, c[1] + dy, c[2] + Math.sin(a) * l]; };
// fast: a dash is 12.5, plus whatever the thing underneath is doing
const PARTS = {
  footstool: { cp: 0, spot: (S, q) => near(CUSH[q() < .5 ? 0 : 1], 2.2, .1)(q), move: (S, sim) => { if (Math.random() < .02) { S.fw = 0; S.fp = 17.2; S.fling = (S.fling + 1) % 1000; } }, up: 9.6, fast: 13.2 },
  trolley: { cp: 1, spot: (S, q) => near([S.tx, TRY, S.tz], 2, .1)(q), move: (S, sim, t, q) => { if (t % 60 === 0) sim.tq = Math.floor(q() * 4); sim.players[1].teleport([-8.2 + [1.1, -1.1, 0, 0][sim.tq], 6.46, 7.3 + [0, 0, 1.1, -1.1][sim.tq]]); }, up: 8, fast: 16 },
  record: { cp: 3, spot: (S, q) => near([DISC[0], RISE, DISC[1]], 3, .1)(q), move: (S, sim, t, q) => { S.sp = q() < .5 ? .6 : S.sp; }, up: 10.8, fast: 17 },
  steps: { cp: 4, set: { lk: 3 }, spot: (S, q) => near(stepAt(Math.floor(q() * 4)), 1.4, .1)(q), move: (S, sim, t) => { S.ext = t % 80 < 40 ? Math.min(1, S.ext + .05) : S.ext; }, up: 13.4, fast: 14.2 },
  mobile: { cp: 5, spot: (S, q) => near(leafEnd(S, q() * 2 - 1), 1.2, .15)(q), move: (S, sim, t, q) => { if (t % 40 === 0) sim.tq = q() * 2 - 1; sim.h.mw = sim.tq * .5; sim.h.mv += sim.tq * .01; if (S.ma > TO - .1 || S.ma < FROM) sim.h.mw *= -1; S.mob = 0; }, up: 17, fast: 14.8 },
  board: { wash: 1, cp: 0, spot: (S, q) => near(strip(Math.floor(q() * 7)), 1.2, .15)(q), move: (S, sim, t) => { if (t % 50 === 0) for (let i = 0; i < 7; i++) S['g' + i] = Math.random() < .5 ? 1 : 0; }, up: 8.2, fast: 13.6 },
  boat: { wash: 1, cp: 1, spot: (S, q) => near([S.ox, 5.4, S.oz], 1.2, .1)(q), move: (S, sim, t, q) => { sim.players[1].teleport([S.ox - 1, 6, S.oz]); if (t % 30 === 0) sim.tq = [q() * 5 - 2.5, q() * 5 - 2.5, q() * 2 - 1]; sim.h.v[0] += sim.tq[0] / 60 * 2; sim.h.v[1] += sim.tq[1] / 60 * 2; sim.h.w += sim.tq[2] / 60; }, up: 8.8, fast: 17 },
  bubble: { wash: 1, cp: 3, set: { bub: 2, bw: 0, bx: -3, by: 9.5, bz: -12 }, spot: (S, q) => [S.bx, S.by - .6, S.bz], move: (S, sim, t, q) => { if (S.bub === 2 && Array.isArray(sim.h.b)) sim.h.b[1] += q() * .4; if (S.bub === 2 && Array.isArray(sim.h.b)) sim.h.b[2] += q() * .3; }, up: 17, fast: 13.6 },
  lines: { wash: 1, cp: 5, spot: (S, q) => near(tray(Math.floor(q() * 6), S.line), 1.1, .15)(q), move: (S, sim, t) => { S.lv = 0; S.line += .04; }, up: 12.4, fast: 16.5 },
  air: { wash: 1, cp: 6, spot: (S, q) => near([33.6, 5.2 + q() * 5, VENTS[Math.floor(q() * 3)][1]], 1.4)(q), move: (S, sim, t, q) => { if (t % 40 === 0) sim.tq = Math.floor(q() * 4); for (let i = 0; i < 3; i++) S['a' + i] = sim.tq === i ? 2 : Math.max(0, S['a' + i] - .04); }, up: 21, fast: 13.6 },
  drum: { wash: 1, cp: 8, set: { dr: 2 }, spot: (S, q) => { const a = q() * 6.283, r = q() * 3.9; return [DRUM[0] + Math.sin(a) * r, DRUM[1] - Math.cos(a) * r - .5, DRUM[2] + (q() - .5) * 3.6]; }, move: (S, sim, t) => { if (t % 90 === 0) { S.hits = Math.floor(Math.random() * 3); S.dr = Math.random() < .8 ? 2 : 3; } sim.h.t = 1; }, up: 10, fast: 21, inside: true },
  vacuum: { cp: 7, set: { vs: 2, vt: 1 }, spot: (S, q) => near([S.vx, .95, S.vz], 2.6)(q), move: (S, sim, t, q) => { if (S.vs !== 4 && t % 200 === 0) S.vs = q() < .5 ? 2 : 3; sim.players[1].invuln = 9; }, up: 6, fast: 17 },
};
const only = process.env.PART?.split(',');
for (const [name, P] of Object.entries(PARTS).filter(([k]) => !only || only.includes(k))) test(`${name}: never flung`, async () => {
  let top = 0, fast = 0, where = ''; const q = rng(77);
  for (let n = 0; n < 45; n++) {
    const { sim, b, S } = await (P.wash ? inLaundry : inLiving)(P.cp); Object.assign(S, P.set || {}); b.tick(20); const p = sim.players[0]; p.checkpoint = P.cp; let c = null;
    for (let t = 0; t < 240; t++) {
      if (t % 80 === 0) { const s = P.spot(S, q); p.invuln = 0; p.pass = { sprung: true, rode: true, flew: true, climbed: true, sailed: true, floated: true, lined: true, bad: -99 }; if (p.alive) p.teleport([s[0], s[1] + .56, s[2]]); }
      if (t % 20 === 0) { const a = q() * 6.283, w = q() > .25; c = { mx: Math.sin(a) * w, mz: Math.cos(a) * w, jump: q() > .5, dash: q() > .7, spray: q() > .7, aim: [Math.sin(a), 0, Math.cos(a)] }; } Object.assign(b.cmd[0], c); if (sim.level.host) P.move(S, sim, t, q);
      b.tick(); if (!p.alive) continue; const v = p.vel, h = Math.hypot(v[0], v[2]), y = p.feet[1]; assert.ok(p.pos.every(Number.isFinite) && Math.abs(p.pos[0]) < (P.wash ? 36.2 : 28.2) && (!P.inside || Math.hypot(p.pos[0] - DRUM[0], p.pos[1] - DRUM[1]) < DR && Math.abs(p.pos[2] - DRUM[2]) < 2.8) && Math.abs(p.pos[2]) < 26 && y > -.4, `${name}: left the room at ${p.pos}`); if (y > top) top = y; if (h > fast) { fast = h; where = p.feet.map((x) => x.toFixed(1)) + ' try ' + n; }
    }
    sim.free();
  }
  if (process.env.TRACE) console.log(name, 'highest', top.toFixed(1), 'fastest', fast.toFixed(1), where); assert.ok(top < P.up, `${name}: flew up to ${top.toFixed(1)}`); assert.ok(fast < P.fast, `${name}: ${fast.toFixed(1)} fast at ${where}`);
});
