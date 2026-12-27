// What you see must be what you bump into, and no place you can get to may be a dead end.
import test from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { makeSim, Bots } from './helpers.js';
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, F = RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC;
const others = (sim) => { const own = new Set(sim.players.map((p) => p.collider.handle)); return (c) => !own.has(c.handle); };

test('everything visible within a shaker\'s reach is solid', async () => {
  await MeshoptDecoder.ready; const sim = await makeSim(); sim.step(); const ok = others(sim);
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(new URL('../public/assets/kitchen/scene.glb', import.meta.url).pathname);
  const tris = []; let sum = 0; const P = (m, v) => [0, 1, 2].map((k) => m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k]);
  for (const n of doc.getRoot().listNodes()) { const me = n.getMesh(), name = n.getName(); if (!me || /^(art_|apple|lemon|lime|onion|sponge|pan_|sink_board)/.test(name)) continue; const m = n.getWorldMatrix();
    for (const p of me.listPrimitives()) { const a = p.getAttribute('POSITION'), ix = p.getIndices(), mat = p.getMaterial()?.getName(), pts = Array.from({ length: a.getCount() }, (_, i) => P(m, a.getElement(i, [])));
      for (let i = 0; i < ix.getCount(); i += 3) { const [A, B, C] = [0, 1, 2].map((k) => pts[ix.getScalar(i + k)]), u = B.map((x, k) => x - A[k]), v = C.map((x, k) => x - A[k]), ar = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; if (ar > 1e-5) tris.push([sum += ar, A, u, v, mat, name]); } } }
  const bad = {}; let seen = 0;
  for (let n = 0; n < 220000; n++) {
    const t = rnd() * sum; let lo = 0, hi = tris.length - 1; while (lo < hi) { const k = lo + hi >> 1; tris[k][0] < t ? lo = k + 1 : hi = k; } const [, A, u, v, mat, name] = tris[lo]; let r = rnd(), s = rnd(); if (r + s > 1) { r = 1 - r; s = 1 - s; } const q = A.map((x, k) => x + u[k] * r + v[k] * s); if (q[1] > 20 || q[1] < .1) continue;
    const at = { x: q[0], y: q[1], z: q[2] }, near = sim.world.projectPoint(at, true, F, undefined, undefined, undefined, ok), d = near.isInside ? 0 : Math.hypot(near.point.x - q[0], near.point.y - q[1], near.point.z - q[2]); if (d < .17) continue;
    const fl = sim.world.castRay(new RAPIER.Ray(at, { x: 0, y: -1, z: 0 }), .95, true, F, undefined, undefined, undefined, ok); if (!fl) continue; seen++; // nothing to stand on below: out of reach
    const key = `${name}/${mat} near ${q.map((x) => Math.round(x)).join(',')}`; bad[key] = (bad[key] || 0) + 1;
  }
  const list = Object.entries(bad).filter(([k, n]) => n > 1 && !/potted|leaf|basket\/brass/.test(k)).sort((a, b) => b[1] - a[1]); if (process.env.TRACE) console.log(list.slice(0, 40).map((e) => e.join(' x')).join('\n'));
  assert.ok(list.length === 0, 'you could walk through: ' + list.slice(0, 8).map((e) => e.join(' x')).join(' | '));
});

test('a shaker that runs and dashes at the furniture never ends up inside it', async () => {
  const sim = await makeSim(), b = new Bots(sim), spots = [[-15, 9.1, -16.6], [-11.2, 9, -16.6], [-5.4, 9, -16.9], [5, 9, -16.2], [10, 9, -16.6], [21.4, 9, -16.8], [22.6, 14.7, -18.7], [2, 9.2, 2], [4, 9.2, 4], [0, .12, 12], [8, .12, 11], [-15, 0, -10], [0, 0, -10], [14, 0, -10], [6, 0, -4], [-14, 0, 2], [18, 0, 4], [-2, 6.4, -14.6]];
  Object.assign(sim.S, { hobOff: 1 }); let worst = 0, where = '';
  for (const s of spots) for (let k = 0; k < 12; k++) {
    const a = k / 12 * 6.283, p = sim.players[0]; p.teleport([s[0], s[1] + .56, s[2]]); sim.players[1].teleport([-15, 9.7, -14.4]); b.stop(0); b.tick(4);
    for (let t = 0; t < 60; t++) { Object.assign(b.cmd[0], { mx: Math.sin(a), mz: Math.cos(a), dash: t % 36 === 2, jump: t % 50 > 34 }); b.tick(); if (!p.alive) break; const c = p.pos, h = sim.world.projectPoint({ x: c[0], y: c[1], z: c[2] }, true, F, undefined, undefined, undefined, others(sim)), d = h.isInside ? 0 : Math.hypot(h.point.x - c[0], h.point.y - c[1], h.point.z - c[2]); if (.36 - d > worst) { worst = .36 - d; where = `${c.map((x) => x.toFixed(1))} from ${s} heading ${k * 30}`; } }
  }
  assert.ok(worst < .14, `sank ${worst.toFixed(2)} in at ${where}`);
});

test('from every place you can get to there is a way on', async () => {
  const sim = await makeSim(); for (let i = 0; i < 60; i++) sim.step(); const S = sim.S, ok = others(sim), ball = new RAPIER.Ball(.33), id = { x: 0, y: 0, z: 0, w: 1 }, G = .5;
  for (const [stage, set, start, goal] of [['before the bridge', { bread: 1, breadDoor: 1 }, [-5.4, 9, -16.9], [-5.4, 9, -16.9]], ['after the bridge', { board: 1, boardOut: 1 }, [4.7, 9, -16.2], [4.7, 9, -16.2]], ['by the sockets', { iceGone: 1, ice: 0, hobOff: 1 }, [21.4, 9, -16.8], [21.4, 9, -16.8]]]) {
    Object.assign(S, set); for (let i = 0; i < 150; i++) sim.step(); const nodes = [], at = new Map();
    for (let x = -16.5; x <= 25.5; x += G) for (let z = -19.5; z <= -13.6; z += G) { let y = 16; for (let n = 0; n < 6 && y > 1; n++) { const h = sim.world.castRay(new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 20, false, F, undefined, undefined, undefined, ok); if (!h) break; if (h.timeOfImpact < .02) { y -= .25; continue; } const f = y - h.timeOfImpact; if (f > 1 && !sim.world.intersectionWithShape({ x, y: f + .6, z }, id, ball, F, undefined, undefined, undefined, ok)) { const o = { x, y: f, z, i: nodes.length }; nodes.push(o); const k = `${Math.round(x / G)},${Math.round(z / G)}`; at.get(k)?.push(o) ?? at.set(k, [o]); } y = f - .05; } }
    const free = (a, b) => { const y = Math.max(a.y, b.y) + .85, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); return !l || !sim.world.castShape({ x: a.x, y, z: a.z }, id, { x: dx / l, y: 0, z: dz / l }, ball, 0, l, true, F, undefined, undefined, undefined, ok); };
    const adj = nodes.map((a) => { const o = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) for (const b of at.get(`${Math.round(a.x / G) + i},${Math.round(a.z / G) + j}`) || []) { const up = b.y - a.y, d = Math.hypot(b.x - a.x, b.z - a.z); if (b !== a && d <= 3 && up < 1.45 && up > -5.4 && !(up > .6 && d > 2.2) && free(a, b)) o.push(b.i); } return o; }), rev = nodes.map(() => []); adj.forEach((l, i) => l.forEach((j) => rev[j].push(i)));
    const flood = (p, g) => { const q = nodes.filter((n) => Math.hypot(n.x - p[0], n.y - p[1], n.z - p[2]) < .9).map((n) => n.i), s = new Set(q); while (q.length) for (const j of g[q.pop()]) if (!s.has(j)) { s.add(j); q.push(j); } return s; };
    const can = flood(start, adj), home = flood(goal, rev), trap = [...can].filter((i) => !home.has(i)).map((i) => nodes[i]); assert.ok(can.size > 20, stage + ': the search found only ' + can.size);
    assert.equal(trap.length, 0, `${stage}: stuck at ${trap.slice(0, 5).map((n) => [n.x, n.y.toFixed(1), n.z].join(','))}`);
  }
});
