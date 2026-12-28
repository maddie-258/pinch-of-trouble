import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSim } from './helpers.js';
import { Solo, play } from './solo.js';
const rng = (s) => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, (s >>> 0) / 4294967296);

test('a player who only mashes keys, from every checkpoint: the partner copes and never leaves the room', async () => {
  for (let cp = 0; cp < 9; cp++) {
    const sim = await makeSim(), me = cp % 2, r = rng(cp + 5), b = new Solo(sim, me), c = b.cmd[me]; const S = sim.S;
    if (cp > 0) S.bread = S.breadDoor = 1; if (cp > 2) S.board = S.boardOut = 1; if (cp > 3) { S.iceGone = 1; S.ice = 0; } if (cp > 4) S.hobOff = 1; if (cp > 6) { S.hood = 1; S.hoodDone = 1; } if (cp > 7) { S.open = 1; S.drawers = 1; }
    sim.players.forEach((p, i) => { p.checkpoint = cp; const k = sim.level.checkpoints[cp]; p.teleport([k.spawn[0] + (i ? .45 : -.45), k.spawn[1] + .55, k.spawn[2]], k.yaw || 0); });
    for (let n = 0; n < 90; n++) { const a = r() * 7; Object.assign(c, { mx: Math.sin(a) * (r() > .3), mz: Math.cos(a) * (r() > .3), jump: r() > .6, dash: r() > .8, spray: r() > .7, grab: r() > .7, emote: r() > .95 ? 1 : 0, aim: [Math.sin(a), r() - .3, Math.cos(a)] }); b.tick(30); }
    const p = b.p(1 - me).pos; assert.ok(p.every(Number.isFinite) && Math.abs(p[0]) < 27 && p[1] > -1 && Math.abs(p[2]) < 21, 'checkpoint ' + cp + ' bot at ' + p);
  }
});
test('swapping shakers in the middle of things: the partner picks up the other one', async () => {
  const sim = await makeSim(), b = new Solo(sim, 0); b.tick(90); b.me = 1; b.cmd[0] = { ...b.cmd[0] }; b.ai.take(0); b.go(1, -13.6, -16.2); b.jumpTo(1, -11.2, -16.2); b.go(1, -10.9, -17);
  b.until(() => b.p(1).feet[1] > 12.9, 15, 'Salt, now the partner, lifts Pepper');
});

test('the same in the dining room', async () => {
  const at = [{}, { chair: 1, ramp: 1, rampK: 1 }, { fence: 1, fenceK: 1 }, { draw: 1, drawK: 1 }, { gs: 2 }, { dock: 1, lift: .72 }, { run: 1, runK: 1 }], brain = (await import('../src/levels/house/dining.bot.js')).default;
  for (let cp = 0; cp < 7; cp++) {
    const sim = await makeSim({ room: 'dining' }), me = cp % 2, r = rng(cp + 5), b = new Solo(sim, me, brain), c = b.cmd[me]; for (let i = 0; i <= cp; i++) Object.assign(sim.S, at[i]);
    sim.players.forEach((p, i) => { p.checkpoint = cp; const k = sim.level.checkpoints[cp]; p.teleport([k.spawn[0] + (i ? .45 : -.45), k.spawn[1] + .55, k.spawn[2]], k.yaw || 0); });
    for (let n = 0; n < 90; n++) { const a = r() * 7; Object.assign(c, { mx: Math.sin(a) * (r() > .3), mz: Math.cos(a) * (r() > .3), jump: r() > .6, dash: r() > .8, spray: r() > .7, grab: r() > .7, emote: r() > .95 ? 1 : 0, aim: [Math.sin(a), r() - .3, Math.cos(a)] }); b.tick(30); }
    for (const p of sim.players) assert.ok(p.pos.every(Number.isFinite) && Math.abs(p.pos[0]) < 28 && p.pos[1] > -1 && p.pos[2] > -20 && p.pos[2] < 26, 'checkpoint ' + cp + ' at ' + p.pos);
  }
});

test('and in the living room', async () => {
  const { STATES } = await import('./living.steps.js'), brain = (await import('../src/levels/house/living.bot.js')).default;
  for (let cp = 0; cp < 8; cp++) {
    const sim = await makeSim({ room: 'living' }), me = cp % 2, r = rng(cp + 5), b = new Solo(sim, me, brain), c = b.cmd[me]; Object.assign(sim.S, STATES[cp]); sim.level.fresh(sim);
    sim.players.forEach((p, i) => { p.checkpoint = cp; const k = sim.level.checkpoints[cp]; p.teleport([k.spawn[0] + (i ? .45 : -.45), k.spawn[1] + .55, k.spawn[2]], k.yaw || 0); });
    for (let n = 0; n < 90; n++) { const a = r() * 7; Object.assign(c, { mx: Math.sin(a) * (r() > .3), mz: Math.cos(a) * (r() > .3), jump: r() > .6, dash: r() > .8, spray: r() > .7, grab: r() > .7, emote: r() > .95 ? 1 : 0, aim: [Math.sin(a), r() - .3, Math.cos(a)] }); b.tick(30); }
    for (const p of sim.players) assert.ok(p.pos.every(Number.isFinite) && Math.abs(p.pos[0]) < 28 && p.pos[1] > -1 && p.pos[2] > -20 && p.pos[2] < 26, 'checkpoint ' + cp + ' at ' + p.pos);
  }
});

test('and in the bathroom and laundry', async () => {
  const { STATES } = await import('./laundry.steps.js'), brain = (await import('../src/levels/house/laundry.bot.js')).default;
  for (let cp = 0; cp < 10; cp++) {
    const sim = await makeSim({ room: 'laundry' }), me = cp % 2, r = rng(cp + 5), b = new Solo(sim, me, brain), c = b.cmd[me]; Object.assign(sim.S, STATES[cp]); sim.level.fresh(sim);
    sim.players.forEach((p, i) => { p.checkpoint = cp; const k = sim.level.checkpoints[cp]; p.teleport([k.spawn[0] + (i ? .45 : -.45), k.spawn[1] + .55, k.spawn[2]], k.yaw || 0); });
    for (let n = 0; n < 90; n++) { const a = r() * 7; Object.assign(c, { mx: Math.sin(a) * (r() > .3), mz: Math.cos(a) * (r() > .3), jump: r() > .6, dash: r() > .8, spray: r() > .7, grab: r() > .7, emote: r() > .95 ? 1 : 0, aim: [Math.sin(a), r() - .3, Math.cos(a)] }); b.tick(30); }
    for (const p of sim.players) assert.ok(p.pos.every(Number.isFinite) && Math.abs(p.pos[0]) < 37 && p.pos[1] > -1 && p.pos[2] > -18.5 && p.pos[2] < 26, 'checkpoint ' + cp + ' at ' + p.pos);
  }
});
