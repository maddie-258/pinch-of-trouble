// The living room played by script, up to any point you like. Used by several tests.
import { makeSim, Bots } from './helpers.js';
import { MIR, AIM, SLIDER, DISC, GREEN, pastArm, stepAt, bookAt, STEPS, leafEnd, puffDir, eyeAt, BEN, TOP, MAN, PADC, BAY, VR, onDisc, onLeaf, aboard } from '../src/levels/house/living.js';
export async function stops(until = 'done', opts = {}) {
  const sim = await makeSim({ room: 'living', ...opts }), b = new Bots(sim), S = sim.S, c = b.cmd, say = (m) => process.env.TRACE && console.log(sim.time.toFixed(1), m, sim.players.map((p) => p.feet.map((x) => +x.toFixed(1)).join(',')).join(' | '), JSON.stringify(b.events.slice(-3))), P = (k) => b.p(k), at = (n) => until === n;
  const clamp = (x, l, h) => Math.max(l, Math.min(h, x)), onLeafNow = (k) => { const l = aboard(S, P(k).feet); return l && l[2] < .4 && l[0] < 6.9; };
  b.tick(60); const out = { sim, b };
  // 1. footstool
  const bounce = () => {
    b.go(0, -17.8, 6.4); b.jumpTo(0, -15.05, 6.4); b.go(0, -15.05, 6.4); b.go(1, -17.8, 9.6); b.jumpTo(1, -15.05, 9.6); b.go(1, -15.05, 9.6); b.tick(20); say('on the cushions'); c[0].jump = true; b.tick(20); c[0].jump = false; let who = -1;
    b.until(() => { for (const k of [0, 1]) { const p = P(k), z = k ? 9.6 : 6.4; if (S.fp > 15.4 && S.fw === k && !p.grounded && p.feet[0] > -17.5) { who = k; b.steer(k, -11.5, 7.8); c[k].jump = false; continue; } b.steer(k, -15.05, z); c[k].jump = !p.grounded && p.vel[1] < -6 && p.feet[1] < 2.9; } return who >= 0 && P(who).grounded && P(who).feet[1] > 5.3; }, 20, 'bounce up'); b.stop(0); b.stop(1); return who;
  };
  const a = bounce(), o = 1 - a; say('sofa'); b.go(a, -12, 7.6); b.tick(100); say('blanket'); b.go(o, -18.8, 6); b.go(o, -18.8, -4.6); b.go(o, -12, -4.6); b.go(o, -12, 4.4, { hop: false }); b.go(o, -11.5, 6.5); say('both on sofa'); if (at('sofa')) return out;
  // ukulele, on top of the sofa's back
  b.go(a, 2.4, 9.8); b.go(o, 2.4, 8.6); b.boost(o, a, 2.4, 9.7, 12); say('ukulele'); b.until(() => S.art_ukulele, 3, 'ukulele'); b.go(a, 1, 9.5, { hop: false }); say('down');
  // 2. trolley: o drives, a rides
  b.go(a, 2, 5.6); b.jumpTo(a, 2, 3.6); b.go(a, 2, 3.6); b.go(o, PADC[0] - 1.1, PADC[2]); const push = (dx, dz) => { b.steer(o, PADC[0] + dx * 1.1, PADC[2] + dz * 1.1); b.steer(a, S.tx, S.tz); };
  b.until(() => { push(-1, 0); return S.tx < -8.5; }, 20, 'left'); say('trolley left'); b.until(() => { push(0, -1); c[a].spray = true; c[a].aim = [0, 0, 1]; return S.tz < -7.3; }, 25, 'over the rug'); b.until(() => { push(-1, 0); c[a].aim = [1, 0, 0]; return S.tx < -16.9; }, 25, 'left again'); b.until(() => { push(0, -1); c[a].aim = [0, 0, 1]; return S.tz < -12; }, 20, 'to the bench'); b.stop(a); b.stop(o); say('docked');
  b.jumpTo(a, S.tx, -14.6); b.go(a, -19.6, -15.3); say('on the bench'); b.go(a, -21.5, -15.4); b.go(o, 2, 7); b.until(() => Math.hypot(S.tx - 2, S.tz - 3.6) < .2, 30, 'trolley home'); b.jumpTo(o, 2, 3.6); b.until(() => { b.steer(o, S.tx, S.tz); return Math.hypot(S.tx - BAY[0], S.tz - BAY[1]) < .2; }, 30, 'fetched'); b.stop(o); b.jumpTo(o, S.tx, -14.6); say('both on bench'); if (at('bench')) return out;
  b.go(a, -23.6, -15.6); b.go(o, -22.8, -16.4); b.boost(o, a, -25, 9.8, -14.8); say('cassette'); b.until(() => S.art_cassette, 3, 'cassette'); b.go(a, -22.4, -15, { hop: false });
  // 3. mirrors
  b.go(a, -21.3, -16.2); b.go(o, -12.4, -14.9); if (at('mirrors')) return out; b.until(() => { for (const [k, i] of [[a, 0], [o, 1]]) { c[k].grab = true; c[k].aim = [Math.sin(AIM[i] + .1), 0, Math.cos(AIM[i] + .1)]; } return S.lid; }, 15, 'mirrors'); b.stop(a); b.stop(o); b.tick(150); say('lid open'); if (at('lid')) return out;
  // 4. record
  const ride = (r, w) => {
    b.go(w, -5.4, -15.2); b.until(() => { c[w].grab = true; return P(w).using === 'slider'; }, 3, 'slider'); c[w].grab = false; b.go(r, -5.2, -17.2, { why: 'to the record' }); b.go(r, -3.3, -16.8, { hop: false }); let j = 0, n = S.trk;
    b.until(() => { c[w].grab = S.sp < .58; const f = P(r).feet, x = pastArm(f), rr = Math.hypot(f[0] - DISC[0], f[2] - DISC[1]), u = [(f[0] - DISC[0]) / rr, (f[2] - DISC[1]) / rr], e = 1.9 - rr; c[r].mx = u[0] * e * 1.5; c[r].mz = u[1] * e * 1.5; if (x < -.02 && x * rr > -1.3 && P(r).grounded) j = 26; if (j > 0 || !P(r).grounded) { c[r].mx -= u[1] * .75; c[r].mz += u[0] * .75; } c[r].jump = j-- > 0; return S.trk > n; }, 45, 'three laps'); c[w].grab = false; b.stop(r); b.until(() => S.sp < .02, 10, 'stopping');
  };
  ride(a, o); say('first ride'); b.go(a, -5.2, -17.2); b.go(a, -7.6, -17); b.go(a, -7.6, -14.8); b.go(o, -5.2, -17.4); ride(o, a); say('second ride'); b.tick(100);
  b.go(o, 3.8, -16.2, { time: 9 }); b.go(o, 3.9, -16.6); b.go(o, 9.4, -16.6, { hop: false }); b.go(a, -5, -17.4); b.go(a, -1.4, -18.7, { hop: false, time: 12 }); b.go(a, 3.9, -16.6, { time: 9 }); b.go(a, 9.4, -16, { hop: false }); say('through the speaker'); if (at('shelf')) return out;
  // 5. bookshelf: a on the left, o on the right
  b.go(o, 12.6, -16.8); b.go(o, 17.6, -16.8, { hop: false }); for (let i = 0; i < 8; i++) {
    const L = i % 2 ? o : a, M = 1 - L, h = bookAt(i), s = stepAt(i), sd = i % 2 ? 1 : -1; const up = (k, n) => { for (let m = n % 2; m <= n; m += 2) { const t = stepAt(m), d = m % 2 ? -1 : 1; if (m >= 0 && P(k).feet[1] < t[1] - .4) { if (m < 2) b.go(k, t[0] + d * .9, t[2] - 1.9, { hop: false }); b.jumpTo(k, t[0], t[2]); } } }; if (i > 1) { up(L, i % 2 ? i - 3 : i - 1); up(M, i - 2); } b.go(L, h[0] + sd * .45, h[2], { hop: false, tol: .2 }); b.until(() => { c[L].grab = true; return S.ext > .95; }, 5, 'pull ' + i); if (i > 1) { const q = stepAt(i - 2); b.go(M, q[0] - sd * .2, q[2], { hop: false }); } else b.go(M, s[0] - sd * 1.9, s[2] + (i ? 0 : 0), { hop: false });
    for (let n = 0; n < 4 && S.lk === i; n++) { b.jumpTo(M, s[0], s[2]); if (S.lk === i && P(M).feet[1] < s[1] - .4) say('missed ' + i); } b.until(() => S.lk > i, 2, 'step ' + i); c[L].grab = false; }
  say('all steps out'); b.jumpTo(a, 14.8, -16.2); b.jumpTo(o, 15.1, -16.8); b.go(a, 14.95, -14); b.go(o, 14.95, -16); say('top'); if (at('top')) return out;
  // 6. mobile
  // walks along the leaf to a distance d from the middle, round the hub
  const along = (k, d, tol = .25) => { const f = P(k).feet, l = onLeaf(S, f), g = Math.abs(l[0]) < 1.5 && Math.sign(d) !== Math.sign(l[0] - Math.sign(d) * .8) ? .85 : 0, t = [Math.abs(d - l[0]) < .1 ? 0 : clamp((d - l[0]) * 3, -1, 1), clamp((g - l[1]) * 3, -1, 1)], q = Math.cos(S.ma), n = Math.sin(S.ma); c[k].mx = t[0] * q + t[1] * n; c[k].mz = -t[0] * n + t[1] * q; return Math.abs(l[0] - d) < tol && P(k).grounded; };
  b.go(a, 15.2, -12, { hop: false }); b.until(() => along(a, -1.9), 14, 'past the middle'); say('past the middle ' + S.mt.toFixed(2));
  b.until(() => { along(a, -1.9); b.steer(o, 15.2, -13.2, { hop: false }); return P(o).feet[2] > -13.5; }, 6, 'to the edge'); b.until(() => { along(a, onLeafNow(o) ? -3.9 : -1.9); b.steer(o, ...[0, 2].map((k) => leafEnd(S, 1, 5.6)[k])); c[o].jump = P(o).grounded && !onLeafNow(o) || !P(o).grounded; return onLeafNow(o) && P(o).grounded; }, 8, 'second aboard'); c[o].jump = false; say('both aboard'); b.until(() => { const x = along(a, -6.2), y = along(o, 6.2); return x && y && Math.abs(S.mt) < .08; }, 8, 'level'); say('level');
  b.until(() => { for (const [k, e] of [[a, -1], [o, 1]]) { along(k, e * 6.2); c[k].spray = true; c[k].aim = puffDir(S, e); } return S.mob; }, 30, 'turn'); b.stop(a); b.stop(o); b.tick(90); say('docked at the mantel'); b.go(a, 24.6, -4.4, { hop: false }); b.go(a, 25, -5.6);
  b.until(() => along(o, -6), 14, 'over the leaf too'); say('second across'); if (at('mantel')) return out; b.go(o, 24.8, -3.4, { hop: false }); say('both on the mantel');
  b.go(a, 26, -4.7); b.go(o, 25.4, -3.2); b.boost(o, a, 27, MAN + 3.7, -4.7); b.until(() => S.art_clock, 3, 'clock'); b.go(a, 26.2, .4, { hop: false }); say('clock'); b.until(() => S.runK >= 1, 5, 'slide'); say('slide out');
  b.go(o, 24.2, 1, { hop: false }); b.until(() => { b.steer(o, 0, 1); return P(o).feet[1] < .3; }, 10, 'slide down'); b.go(o, 2, 3, { hop: false }); say('first is down'); b.go(a, 24.2, 1, { hop: false }); b.until(() => { b.steer(a, 0, 1); return P(a).feet[1] < .3; }, 10, 'slide down 2'); b.stop(a); b.stop(o); b.until(() => S.gone, 3, 'the cloth is swallowed'); say('boss'); if (at('boss')) return out;
  // 7. the vacuum: the hunted one runs in wide circles, the other keeps in front of its eye and sprays
  chase(sim, b, { a, o }); say('beaten'); if (at('beaten')) return out;
  b.until(() => S.exit >= 1, 25, 'door'); for (const k of [0, 1]) wander(sim, b, k, [18.4 + k, 17.2], 25); b.until(() => { for (const k of [0, 1]) b.steer(k, 18.5 + k, 20.4); return S.done; }, 15, 'out'); return out;
}
/** Follows the vacuum's own map of the free floor, so nobody runs into a chair. */
export function wander(sim, b, k, to, time) { const G = sim.grid, f = G.flow(...to); b.until(() => { const p = b.p(k).feet, n = Math.hypot(p[0] - to[0], p[2] - to[1]) < 1.2 ? to : G.next(f, p[0], p[2], 4) || to; return b.steer(k, ...n); }, time, 'walk to ' + to); b.stop(k); }
/** skill: 1 plays well; lower reacts later and aims worse. */
export function chase(sim, b, { skill = 1, time = 240, until = 3, r = () => .5, watch } = {}) {
  const S = sim.S, c = b.cmd, w = [0, 0], tgt = [[0, 0], [0, 0]], end = sim.time + time; const spots = []; let tries = S.bn; const seen = [];
  while (S.hits < until) {
    if (sim.time > end) throw Error(`never beat it: hits ${S.hits} caught ${S.bn - tries} at ${S.vx.toFixed(1)},${S.vz.toFixed(1)} state ${S.vs}`);
    const G = sim.grid; if (!G) { b.tick(); continue; } if (!spots.length) for (let x = -24; x <= 24; x += 3) for (let z = -16; z <= 16; z += 3) { if (G.free(x, z)) spots.push([x, z]); }
    seen.push([S.vx, S.vz, S.vy, S.vs, S.vt]); const late = seen[Math.max(0, seen.length - 1 - Math.round((1 - skill) * 30))], v = [late[0], late[1]], hd = [Math.sin(late[2]), Math.cos(late[2])];
    for (const k of [0, 1]) {
      const p = b.p(k), f = p.feet, d = Math.hypot(f[0] - v[0], f[2] - v[1]); c[k].spray = false; c[k].jump = false; c[k].dash = false; if (!p.alive) continue;
      const run = (x, z) => { if (sim.time > w[k] || tgt[k][0] !== x || tgt[k][1] !== z) { w[k] = sim.time + .3 + r() * .2; tgt[k] = [x, z]; tgt[k].f = G.flow(x, z); } const n = Math.hypot(f[0] - x, f[2] - z) < 1.2 ? [x, z] : G.next(tgt[k].f, f[0], f[2], 4) || [x, z]; b.steer(k, ...n); };
      if (late[3] === 4) { // up on its button
        const n = k === S.vt ? 1 : 0; if (n) { c[k].mx = c[k].mz = 0; continue; } if (d > 3.1) run(v[0] + (f[0] - v[0]) / d * 2.7, v[1] + (f[2] - v[1]) / d * 2.7); else { b.steer(k, S.vx, S.vz); c[k].jump = p.grounded && f[1] < .5 && d < 2.9 ? true : !p.grounded; }
      } else if (late[3] === 2 && late[4] === k) { // hunted: the free spot that is far from it, and not past it
        if (!(tgt[k].run > sim.time) || d < 3.6) { let best = -99, to = null; for (const q of spots) { const a = Math.hypot(q[0] - v[0], q[1] - v[1]), m = Math.hypot(q[0] - f[0], q[1] - f[2]), al = ((q[0] - f[0]) * (f[0] - v[0]) + (q[1] - f[2]) * (f[2] - v[1])) / (m * d || 1), s = Math.min(a, 15) + r() * 3 * (1.3 - skill) - Math.abs(m - 7) * .5 + al * 5 - Math.hypot(...q) * .12; if (s > best) { best = s; to = q; } } tgt[k].to = to; const again = sim.time + .5; run(...to); tgt[k].run = again; tgt[k].to = to; } else run(...tgt[k].to); if (d < 3 && p.grounded && skill > .5) c[k].dash = true;
      } else if (late[3] === 2) { // ahead of the eye, a little to one side
        const side = Math.sign((f[0] - v[0]) * hd[1] - (f[2] - v[1]) * hd[0]) || 1, x = v[0] + hd[0] * 3.6 + hd[1] * side * 2.4, z = v[1] + hd[1] * 3.6 - hd[0] * side * 2.4; run(Math.max(-25, Math.min(25, x)), Math.max(-17, Math.min(17, z))); const e = [v[0] + hd[0] * 1.7, .6, v[1] + hd[1] * 1.7]; b.face(k, e); if (d < 6.2) c[k].spray = true;
      } else if (late[3] === 3 && d < 4) run(f[0] + (f[0] - v[0]), f[2] + (f[2] - v[1])); else { c[k].mx = c[k].mz = 0; if (late[3] === 1 && d < 6) run(0, 0); }
    }
    b.tick(); watch?.();
  }
  for (const k of [0, 1]) b.stop(k); return { tries: S.bn - tries };
}
const B = { blanket: 1, b_drop: 0 }, C = { ...B, auto: 1, tx: BAY[0], tz: BAY[1] }, D = { ...C, lid: 1, lidK: 1 }, E = { ...D, trk: 2, grillK: 1 }, F = { ...E, lk: 8 }, G = { ...F, over: 1 }, H = { ...G, run: 1, runK: 1, gone: 1, vs: 1 };
/** What has been solved by the time you reach each checkpoint. */
export const STATES = [{}, B, C, D, E, F, G, H];
/** Both shakers at a checkpoint, with everything before it done. */
export async function at(cp, opts = {}) { const sim = await makeSim({ room: 'living', ...opts }), b = new Bots(sim); Object.assign(sim.S, STATES[cp]); sim.level.fresh(sim); sim.players.forEach((p, i) => { p.checkpoint = cp; const c = sim.level.checkpoints[cp]; p.teleport([c.spawn[0] + (i ? .45 : -.45), c.spawn[1] + .56, c.spawn[2]], c.yaw); }); b.tick(30); return { sim, b, S: sim.S }; }
