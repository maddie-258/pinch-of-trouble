import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSim, Bots } from './helpers.js';
import { hoodPose } from '../src/levels/house/kitchen.js';

test('two shakers can finish the whole kitchen with ordinary inputs and collect every artifact', async () => {
  const sim = await makeSim(), b = new Bots(sim), S = sim.S, say = (m) => process.env.TRACE && console.log(sim.time.toFixed(1), m, sim.players.map((p) => p.pos.map((x) => +x.toFixed(1)) + ' h' + p.hearts).join(' | '));
  b.tick(60); say('start');
  // rolling pin
  for (const k of [0, 1]) { b.go(k, -13.6, -16.2 - k); b.jumpTo(k, -11.2, -16.2 - k); } say('over the pin');
  // bread bin
  b.go(1, -10.9, -17); b.go(0, -11.4, -16.6);
  b.boost(0, 1, -8.3, 12.6, -17); say('on the bread bin'); b.go(1, -8.1, -16.9); b.tick(80); assert.equal(S.bread, 1);
  b.go(1, -9.2, -17.0); b.jumpTo(1, -9.2, -18.8); b.go(1, -9.2, -18.7); assert.equal(S.art_elephant, 1, 'elephant');
  b.go(0, -10.9, -16.9); b.go(0, -5.4, -16.9); say('tunnel');
  b.go(1, -9.2, -17.9, { hop: false }); b.go(1, -5.3, -17.2, { hop: false }); say('both at the sink');
  // artifact on the soap block
  b.go(1, -3, -19.25, { tol: .3 }); b.go(0, -5.0, -19.2); b.boost(0, 1, -0.9, 13.2, -19.25); assert.equal(S.art_watch, 1, 'watch');
  b.go(1, -3.4, -19.2, { hop: false }); b.go(1, -5.3, -17.6); say('watch');
  // sponge ferry
  b.go(1, -2.9, -16, { tol: .5 }); say('on sponge'); b.go(0, -3.3, -19.25);
  b.until(() => { const s = sim.prop('sponge').pos; b.steer(1, s[0] + 0.2, s[2]); return S.water > 0.97; }, 14, 'water rises'); say('afloat');
  b.until(() => { const s = sim.prop('sponge').pos; b.cmd[1].aim = [-1, 0, 0]; b.cmd[1].spray = true; b.steer(1, s[0] + 0.3, s[2]); return s[0] > 1.7; }, 14, 'row'); b.stop(1);
  b.jumpTo(1, 4.6, -16.3, { dash: 8 }); say('crossed'); b.go(1, 5, -18.2); b.tick(130); assert.equal(S.boardOut, 1);
  b.go(0, -5.2, -17.6); b.go(0, -5.0, -15.9); b.go(0, 5, -15.9, { hop: false }); say('board');
  // ice
  b.go(0, 5.4, -15.4); b.go(1, 4.6, -18.4);
  b.face(0, [7.6, 10.6, -15.3]); b.face(1, [6.4, 11.4, -18.4]); b.cmd[0].spray = b.cmd[1].spray = true;
  b.until(() => S.iceGone, 12, 'ice'); b.stop(0); b.stop(1); say('ice gone');
  // hob
  b.go(1, 9.9, -16); b.go(0, 10.35, -15.2); b.tick(30); b.go(1, 15.5, -16.75, { hop: true }); b.tick(30); say('trivet');
  b.go(0, 21.2, -14.8); b.tick(20); b.go(1, 21, -16.6); say('over the hob'); assert.equal(sim.players[0].hearts, 3); assert.equal(sim.players[1].hearts, 3); b.tick(5); assert.equal(S.hobOff, 1);
  // towers: Pepper works the pad, Salt climbs
  b.go(1, 21.3, -18.6); b.tick(100);
  b.go(1, 21.3, -16.6); b.tick(110); b.go(0, 22.5, -14.45, { tol: .3 }); b.go(1, 21.3, -18.6); b.tick(100); say('t0 up');
  b.go(1, 21.2, -17.2, { tol: .3 }); b.until(() => sim.movers.tower1.pos[1] - 9 > 0.9, 4, 't1'); b.jumpTo(0, 24.5, -14.45); b.tick(80); say('t1 up');
  b.go(1, 21.3, -18.6); b.until(() => sim.movers.tower2.pos[1] - 9 > 1.4, 4, 't2'); b.jumpTo(0, 24.5, -16.4); b.tick(90); say('t2 up');
  b.jumpTo(0, 24.5, -18.5); say('shelf'); assert.equal(S.onShelf, 1);
  b.go(1, 23.3, -17); b.go(0, 24.9, -18.7); b.tick(170); b.go(1, 21.5, -16.5); b.go(0, 23.2, -18.7); b.tick(170); b.go(1, 22.6, -18.7); say('both on shelf'); assert.equal(S.both_up, 1);
  // goblet
  b.go(0, 23.0, -18.0); b.go(1, 22.2, -18.6); b.boost(1, 0, 24.6, 18.4, -18.9); assert.equal(S.art_goblet, 1, 'goblet'); b.go(0, 22.8, -18.5, { hop: false });
  // hood ride
  for (const k of [1, 0]) { b.go(k, 22.3, -18.7); b.jumpTo(k, 21, -18.7); b.jumpTo(k, 18.6, -18 + k); }
  say('on hood'); let lost = 0;
  b.go(0, 15.5 - 3.1, -14.9);
  b.until(() => { const h = hoodPose(S.hood); b.steer(0, h[0] - 3.1, h[2] + 2.1); b.steer(1, h[0] + 3.1, h[2] - 2.1); if (sim.players.some((p) => !p.alive)) lost++; return S.hoodDone; }, 40, 'hood ride'); say('hood done, frames lost ' + lost);
  b.go(0, 4, 1.5, { hop: false }); b.go(1, 4.2, 3, { hop: false }); b.go(1, 0.5, 5.2, { hop: false }); b.tick(60); say('island');
  // scale: carry two apples and a lemon, then season with salt
  const carry = (k, n, x, z) => {
    for (let tries = 0; tries < 4; tries++) {
      const pr = sim.prop(n); const q = pr.pos, side = 1.15;
      const zz = q[2] > 2.5 ? q[2] - 1.4 : q[2] + 1.4; b.go(k, q[0] - 0.6, zz, { tol: .4, time: 12, hop: false }); b.go(k, q[0] + side, zz, { tol: .4, hop: false }); b.go(k, pr.pos[0] + side, pr.pos[2], { tol: .4, hop: false }); b.until(() => { b.steer(k, pr.pos[0], pr.pos[2]); b.cmd[k].grab = true; return sim.players[k].held === n; }, 3, 'grab ' + n);
      try { b.until(() => { b.cmd[k].grab = true; const d = b.steer(k, x + 1.0, z); b.cmd[k].jump = sim.players[k].grounded && sim.players[k].vel[0] > -0.5; return d || (sim.players[k].held !== n); }, 9, 'carry ' + n); } catch (e) { if (tries === 3) throw e; }
      b.stop(k); b.tick(50); const e = pr.pos; say('dropped ' + n + ' at ' + e.map((x) => x.toFixed(2)) + ' grams ' + S.grams.toFixed(0) + ' me ' + k); if (Math.abs(e[0] + 4) < 2.05 && Math.abs(e[2] - 2) < 2.05) return;
    }
    throw new Error('could not place ' + n + ' ' + sim.prop(n).pos);
  };
  carry(0, 'apple1', -4.6, 2); carry(0, 'apple2', -4.4, 3); carry(1, 'lemon1', -4.4, 1); say('fruit on scale ' + S.grams.toFixed(0));
  b.go(0, 0.2, 2.4); b.go(1, 1.5, 4.5); b.tick(30);
  b.until(() => { const g = S.grams; b.face(0, [-3.4, 9.6, 2]); b.face(1, [-3.4, 9.6, 2]); b.cmd[0].spray = g < 496 && !S.open; b.cmd[1].spray = g > 506 && !S.open; return S.open; }, 25, 'season, grams ' + S.grams); b.stop(0); b.stop(1); say('drawers open');
  b.tick(200);
  for (const k of [0, 1]) { b.go(k, -0.6, 4.7); b.go(k, -8.1, 4.95); for (const [x, z] of [[-8.1, 7.6], [-5.5, 7.6], [-2.9, 7.6], [-0.3, 7.6], [0.5, 11]]) b.go(k, x, z, { hop: false }); } say('floor');
  b.go(0, -0.8, 18.8, { time: 12 }); b.go(1, 0.8, 18.8, { time: 12 });
  b.cmd[0].grab = b.cmd[1].grab = true; b.until(() => { const e = S.exit * 5; b.steer(0, -0.8 - e, 18.7); b.steer(1, 0.8 + e, 18.7); return S.done; }, 10, 'doors'); say('done');
  if (process.env.TRACE) console.log(JSON.stringify(b.events));
  assert.equal(b.events.filter((e) => e[1] === 'die').length, 0, 'nobody should have to die: ' + JSON.stringify(b.events.filter((e) => e[1] === 'die')));
});
