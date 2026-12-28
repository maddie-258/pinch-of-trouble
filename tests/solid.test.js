// What you see must be what you bump into, and no place you can get to may be a dead end.
import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { makeSim, Bots } from './helpers.js';
const ROOM = process.env.ROOM || 'kitchen', dine = ROOM === 'dining', live = ROOM === 'living';
const LIVE = [[-22, .1, 12], [-19, .1, 0], [-7, .1, -7], [0, .1, 3], [6.6, .1, 3], [12, .1, 12], [20, .1, 4], [12, .1, -9], [22, .1, -9], [-3, .1, 16], [-20, .1, -11], [22, .1, 12], [-15, 1.6, 8], [-11, 5.6, 7], [-6, 5.6, 8.6], [0, 5.6, 7], [4, 5.6, 8.6], [0, 9.7, 12], [-1, 2.8, -1], [-12, 1.9, -11], [-24, 6.2, -16], [-18, 6.2, -16], [-11.6, 6.2, -16.6], [-8, 6.2, -17], [-4, 6.9, -14.6], [2.8, 6.9, -15], [6, 6.2, -16.6], [10, 6.2, -17], [13, 6.2, -18], [18, 6.2, -16], [16.6, 7.7, -14.4], [13.3, 9.2, -16.6], [14.9, 13.7, -17], [25.5, 13.5, -3], [25.5, 13.5, 1], [11.5, 4, -5]];
const ALL = { blanket: 1, auto: 1, lid: 1, lidK: 1, trk: 2, grillK: 1, lk: 8, over: 1 }, ROOMY = [['on the floor before the blanket', {}, [-22, 0, 15], [-15, 1.6, 6.4], [-27.4, 27.6, -12.8, 19, 12, -.5]], ['on the sofa', { blanket: 1 }, [-6, 5.6, 7], [2, 5.6, 5.8], [-13, 8, 4.8, 13.4, 14, 5]], ['on the bench, by the mirrors', { auto: 1 }, [-17, 6.2, -15.6], [-17, 6.2, -15.6], [-27.8, -6.2, -19.8, -13.4, 11, 6]], ['on the record player', { lid: 1, lidK: 1, trk: 2, grillK: 1 }, [-8, 6.2, -16], [9.6, 6.2, -16.4], [-27.8, 13.8, -19.8, -13.4, 11.4, 6]], ['by the bookshelf', { lk: 8 }, [9.6, 6.2, -16.4], [15, 13.7, -15], [8.2, 22, -19.8, -13.4, 16, 6]], ['on the mantelpiece', { over: 1 }, [25.2, 13.5, -3], [24.4, 13.5, 1], [23.5, 27.9, -6.9, 2.9, 20, 13]], ['on the floor with the vacuum', { gone: 1, run: 1, hits: 3, vs: 6 }, [8.4, 0, 2.2], [18.4, 0, 17], [-27.4, 27.6, -12.8, 19, 12, -.5]]];
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, F = RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC;
const others = (sim) => { const own = new Set(sim.players.map((p) => p.collider.handle)); return (c) => !own.has(c.handle); };

test('everything visible within a shaker\'s reach is solid', async () => {
  await MeshoptDecoder.ready; const sim = await makeSim({ room: ROOM }); sim.step(); const ok = others(sim);
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(new URL(`../public/assets/${ROOM}/scene.glb`, import.meta.url).pathname);
  const tris = []; let sum = 0; const P = (m, v) => [0, 1, 2].map((k) => m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k]);
  for (const n of doc.getRoot().listNodes()) { const me = n.getMesh(), name = n.getName(); if (!me || /^(art_|apple|lemon|lime|onion|sponge|pan_|sink_board|ring\d|knife)/.test(name)) continue; const m = n.getWorldMatrix();
    for (const p of me.listPrimitives()) { const a = p.getAttribute('POSITION'), ix = p.getIndices(), mat = p.getMaterial()?.getName(), pts = Array.from({ length: a.getCount() }, (_, i) => P(m, a.getElement(i, [])));
      for (let i = 0; i < ix.getCount(); i += 3) { const [A, B, C] = [0, 1, 2].map((k) => pts[ix.getScalar(i + k)]), u = B.map((x, k) => x - A[k]), v = C.map((x, k) => x - A[k]), ar = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; if (ar > 1e-5) tris.push([sum += ar, A, u, v, mat, name]); } } }
  const bad = {}; let seen = 0;
  for (let n = 0; n < 220000; n++) {
    const t = rnd() * sum; let lo = 0, hi = tris.length - 1; while (lo < hi) { const k = lo + hi >> 1; tris[k][0] < t ? lo = k + 1 : hi = k; } const [, A, u, v, mat, name] = tris[lo]; let r = rnd(), s = rnd(); if (r + s > 1) { r = 1 - r; s = 1 - s; } const q = A.map((x, k) => x + u[k] * r + v[k] * s); if (q[1] > 20 || q[1] < .1 || live && q[0] < -18 && q[2] > 20.2) continue; // (behind the closed glass door in the living room)
    const at = { x: q[0], y: q[1], z: q[2] }, near = sim.world.projectPoint(at, true, F, undefined, undefined, undefined, ok), d = near.isInside ? 0 : Math.hypot(near.point.x - q[0], near.point.y - q[1], near.point.z - q[2]); if (d < .17) continue;
    const fl = sim.world.castRay(new RAPIER.Ray(at, { x: 0, y: -1, z: 0 }), .95, true, F, undefined, undefined, undefined, ok); if (!fl) continue; seen++; // nothing to stand on below: out of reach
    const key = `${name}/${mat} near ${q.map((x) => Math.round(x)).join(',')}`; bad[key] = (bad[key] || 0) + 1;
  }
  const list = Object.entries(bad).filter(([k, n]) => n > 1 && !/potted|leaf|petal|basket\/brass|book\d_mesh\/brass/.test(k)).sort((a, b) => b[1] - a[1]); if (process.env.TRACE) console.log(list.slice(0, 40).map((e) => e.join(' x')).join('\n'));
  assert.ok(list.length === 0, 'you could walk through: ' + list.slice(0, 8).map((e) => e.join(' x')).join(' | '));
});

test('a shaker that runs and dashes at the furniture never ends up inside it', async () => {
  const sim = await makeSim({ room: ROOM }), b = new Bots(sim), spots = live ? LIVE : dine ? [[17, .1, 10], [13, .1, 8], [16.4, .1, 3], [18.8, .1, -2], [12, .1, -8], [0, .1, 9], [-6, .1, -9], [-20, .1, 5], [-22, .1, -9], [23, .1, 14], [24.5, .1, 16.5], [0, .1, 0], [10, 7.2, 2], [6, 7.2, -.5], [12, 7.2, -3.6], [5.6, 7.2, 3], [-6, 7.2, 1.5], [-9, 7.2, -2], [-11, 7.2, 1], [-25, 9.35, 0], [-26.6, 9.35, -3], [0, 6.5, -17.5], [8, 6.5, -18], [12.6, 6.5, -18.4], [22, 15.5, -17], [25, 15.5, -17.6]] : [[-15, 9.1, -16.6], [-11.2, 9, -16.6], [-5.4, 9, -16.9], [5, 9, -16.2], [10, 9, -16.6], [21.4, 9, -16.8], [22.6, 14.7, -18.7], [2, 9.2, 2], [4, 9.2, 4], [0, .12, 12], [8, .12, 11], [-15, 0, -10], [0, 0, -10], [14, 0, -10], [6, 0, -4], [-14, 0, 2], [18, 0, 4], [-2, 6.4, -14.6]];
  Object.assign(sim.S, live ? { blanket: 1, auto: 1, lid: 1, lidK: 1, trk: 2, grillK: 1, lk: 8, over: 1 } : dine ? { chair: 1, ramp: 1, rampK: 1, draw: 1, drawK: 1, gs: 2, dock: 1, lift: .72 } : { hobOff: 1 }); let worst = 0, where = '';
  for (const s of spots) for (let k = 0; k < 12; k++) {
    const a = k / 12 * 6.283, p = sim.players[0]; p.teleport([s[0], s[1] + .56, s[2]]); if (dine) p.pass = { left: true, flung: true, turn: 9, tray: sim.S.tray, bad: -99, swung: true, flew: true }; if (live) { p.checkpoint = 5; p.pass = { sprung: true, rode: true, flew: true, bad: -99 }; } sim.players[1].teleport(live ? [-22, .6, 15] : dine ? [-17, .6, 14] : [-15, 9.7, -14.4]); b.stop(0); b.tick(4);
    for (let t = 0; t < 60; t++) { Object.assign(b.cmd[0], { mx: Math.sin(a), mz: Math.cos(a), dash: t % 36 === 2, jump: t % 50 > 34 }); b.tick(); if (!p.alive) break; const c = p.pos, h = sim.world.projectPoint({ x: c[0], y: c[1], z: c[2] }, true, F, undefined, undefined, undefined, others(sim)), d = h.isInside ? 0 : Math.hypot(h.point.x - c[0], h.point.y - c[1], h.point.z - c[2]); if (.36 - d > worst) { worst = .36 - d; where = `${c.map((x) => x.toFixed(1))} from ${s} heading ${k * 30}`; } }
  }
  assert.ok(worst < (dine ? .2 : live ? .17 : .14), // the seesaw knife moves under you
     `sank ${worst.toFixed(2)} in at ${where}`);
});

test('from every place you can get to there is a way on', async () => {
  const sim = await makeSim({ room: ROOM }); for (let i = 0; i < 60; i++) sim.step(); const S = sim.S, ok = others(sim), ball = new RAPIER.Ball(.33), id = { x: 0, y: 0, z: 0, w: 1 }, G = .5;
  const K = { chair: 1, ramp: 1, rampK: 1 }, box = [-16.5, 25.5, -19.5, -13.6, 16, 1];
  for (const [stage, set, start, goal, area = box] of live ? ROOMY : dine ? [['on the floor', {}, [17, 0, 9.5], [17, 0, 9.5], [-26.5, 26.5, -19, 19, 5, -.5]], ['right half of the table', K, [9, 7.2, .9], [9, 7.2, .9], [4.5, 13.8, -4.2, 4.2, 12, 5]], ['left half of the table', { fence: 1, fenceK: 1 }, [-9, 7.2, 0], [-9, 7.2, 0], [-13.8, -3.6, -4.2, 4.2, 12, 5]], ['on the bar', { draw: 1, drawK: 1 }, [-25, 9.35, 0], [-25, 9.35, 0], [-27.6, -23.3, -4.2, 4.2, 14, 8]], ['on the sideboard', { gs: 2 }, [8, 6.5, -17.4], [8, 6.5, -17.4], [-7.8, 15.4, -19.6, -16.4, 12, 5]], ['on the cabinet', { dock: 1, lift: .72 }, [23, 15.5, -17], [23, 15.5, -17], [20.2, 27.8, -19.6, -14.2, 21, 14]]] : [['before the bridge', { bread: 1, breadDoor: 1 }, [-5.4, 9, -16.9], [-5.4, 9, -16.9]], ['after the bridge', { board: 1, boardOut: 1 }, [4.7, 9, -16.2], [4.7, 9, -16.2]], ['by the sockets', { iceGone: 1, ice: 0, hobOff: 1 }, [21.4, 9, -16.8], [21.4, 9, -16.8]]]) {
    Object.assign(S, set); for (let i = 0; i < 150; i++) sim.step(); const nodes = [], at = new Map();
    for (let x = area[0]; x <= area[1]; x += G) for (let z = area[2]; z <= area[3]; z += G) { let y = area[4]; for (let n = 0; n < 6 && y > area[5]; n++) { const h = sim.world.castRay(new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 20, false, F, undefined, undefined, undefined, ok); if (!h) break; if (h.timeOfImpact < .02) { y -= .25; continue; } const f = y - h.timeOfImpact; if (f > area[5] && !sim.world.intersectionWithShape({ x, y: f + .6, z }, id, ball, F, undefined, undefined, undefined, ok)) { const o = { x, y: f, z, i: nodes.length }; nodes.push(o); const k = `${Math.round(x / G)},${Math.round(z / G)}`; at.get(k)?.push(o) ?? at.set(k, [o]); } y = f - .05; } }
    const free = (a, b) => { const y = Math.max(a.y, b.y) + .85, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); return !l || !sim.world.castShape({ x: a.x, y, z: a.z }, id, { x: dx / l, y: 0, z: dz / l }, ball, 0, l, true, F, undefined, undefined, undefined, ok); };
    const adj = nodes.map((a) => { const o = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) for (const b of at.get(`${Math.round(a.x / G) + i},${Math.round(a.z / G) + j}`) || []) { const up = b.y - a.y, d = Math.hypot(b.x - a.x, b.z - a.z); if (b !== a && d <= 3 && up < (live ? 1.6 : 1.45) && up > -5.4 && !(up > .6 && d > 2.2) && free(a, b)) o.push(b.i); } return o; }), rev = nodes.map(() => []); adj.forEach((l, i) => l.forEach((j) => rev[j].push(i)));
    const flood = (p, g) => { const q = nodes.filter((n) => Math.hypot(n.x - p[0], n.y - p[1], n.z - p[2]) < .9).map((n) => n.i), s = new Set(q); while (q.length) for (const j of g[q.pop()]) if (!s.has(j)) { s.add(j); q.push(j); } return s; };
    const can = flood(start, adj), home = flood(goal, rev), trap = [...can].filter((i) => !home.has(i)).map((i) => nodes[i]); assert.ok(can.size > 20, stage + ': the search found only ' + can.size);
    assert.equal(trap.length, 0, `${stage}: stuck at ${trap.slice(0, 5).map((n) => [n.x, n.y.toFixed(1), n.z].join(','))}`);
  }
});
