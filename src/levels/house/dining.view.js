// The dining room's living parts: touch pads, napkin ramp, napkin parachute, paper lantern and flame, cloth slide, menu lettering.
import * as THREE from 'three';
import { pads } from '../../view/pads.js';
import { cloths, canvas, weave } from '../../view/cloth.js';
import { BUTTONS, CORNER, FLAME, SIDE, BAR } from './dining.js';
import { smooth, lerp } from '../../sim/vec.js';

export function diningView(view, sim) {
  const { scene, env, nodes } = view, S = sim.S, up = [], phys = (o) => new THREE.MeshPhysicalMaterial({ envMap: env, ...o }), add = (m) => { scene.add(m); return m; };
  const pad = pads({ env, add, up, S }); for (const k in BUTTONS) pad(BUTTONS[k].pos, 'b_' + k);
  const linen = (stripe, base = '#efe6d6') => phys({ map: weave(base, stripe), roughness: .96, side: THREE.DoubleSide, sheen: .4, sheenRoughness: .8, sheenColor: new THREE.Color('#fff4e4') });

  const unroll = cloths({ add, up, S });
  unroll(sim.movers.ramp, { len: 6.02, thick: .1, wide: .95, mat: linen('#c8694a'), r0: .46, r1: .12, axis: 'x', key: 'rampK' });
  unroll(sim.movers.slide, { len: 27.1, thick: .15, wide: 2.1, mat: linen('#c8694a', '#e9c7a6'), r0: .95, r1: .2, axis: 'z', lip: .62, key: 'runK' });

  // The napkin: lies on the bar, fills like a parachute, settles on the sideboard
  const N = 26, ng = new THREE.PlaneGeometry(1, 1, N, N), nap = add(new THREE.Mesh(ng, linen('#7f9a86', '#f3ebdc'))); nap.castShadow = nap.receiveShadow = true; nap.frustumCulled = false; let fill = 0;
  up.push((dt, time) => {
    fill += ((S.gs === 1 ? 1 : 0) - fill) * Math.min(1, dt * 3.2); const c = Math.cos(S.gh), s = Math.sin(S.gh), p = ng.attributes.position, floor = S.gs === 2 ? SIDE + .03 : S.gs === 0 ? BAR + .03 : 0, y0 = S.gs === 1 ? S.gy + .95 : floor + (S.gy + .95 - floor) * fill;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const u = i / N * 2 - 1, v = j / N * 2 - 1, a = (u + v) / 2, b = (u - v) / 2, e = Math.abs(a) + Math.abs(b), side = a * lerp(1.45, CORNER, fill), fwd = b * lerp(1.45, 1.75, fill); // held at two opposite corners
      const y = fill * (1.55 * (1 - Math.pow(Math.abs(a), 2.2)) * (1 - .14 * b * b) + Math.sin(time * 9 + a * 5 + b * 7) * .05 * e) + (1 - fill) * (.05 + .045 * Math.sin(a * 6 + b * 3) * Math.cos(b * 5));
      p.setXYZ(i * (N + 1) + j, S.gx - c * side + s * fwd, y0 + y, S.gz + s * side + c * fwd);
    }
    p.needsUpdate = true; ng.computeVertexNormals();
  });

  // Packed models carry a scale of their own; things hung on them must cancel it
  const hang = (n, o, name) => { n.getObjectByName(name)?.removeFromParent(); o.name = name; o.position.divide(n.scale); o.scale.divide(n.scale); n.add(o); };

  // Paper lantern: a ribbed balloon over the brass frame, glowing with the flame
  if (nodes.lantern) {
    const rig = new THREE.Group(); hang(nodes.lantern, rig, 'paper');
    const prof = [[1.5, 3.85], [1.72, 4.3], [1.95, 5.1], [2.02, 5.9], [1.92, 6.7], [1.6, 7.4], [1.05, 7.9], [.45, 8.12], [0, 8.16]], curve = new THREE.SplineCurve(prof.map((q) => new THREE.Vector2(...q))).getPoints(52).map((q, i) => new THREE.Vector2(Math.max(0, q.x * (1 + .018 * Math.cos(i * Math.PI / 2))), q.y));
    const pm = phys({ map: ricePaper(), color: '#fff3df', roughness: .9, side: THREE.DoubleSide, transparent: true, opacity: .93, emissive: '#ffa64d', emissiveIntensity: .5, emissiveMap: glowMap() }), paper = new THREE.Mesh(new THREE.LatheGeometry(curve, 64), pm); paper.castShadow = true; rig.add(paper);
    const fg = new THREE.SphereGeometry(.24, 24, 24); { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .24, k = y > 0 ? 1 - y * .72 : 1; p.setXYZ(i, p.getX(i) * k, y > 0 ? p.getY(i) * 2.5 : p.getY(i), p.getZ(i) * k); } }
    const mk = (color, s, o) => { const m = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(s); m.position.y = FLAME - .35; rig.add(m); return m; }, outer = mk('#ff7a1e', 1.25, .75), inner = mk('#ffe3a0', .72, 1), hot = new THREE.Color('#ff7a1e').multiplyScalar(3), calm = new THREE.Color('#7fb2ff').multiplyScalar(1.6), col = new THREE.Color(); let vis = 0;
    up.push((dt, time) => {
      vis += (S.heat - vis) * Math.min(1, dt * 7); const f = 1 + Math.sin(time * 23) * .05 + Math.sin(time * 37 + 1) * .04, size = 1 + vis * .55; outer.scale.set(1.25 * size, 1.25 * size * f * (1 + Math.max(0, vis) * .5), 1.25 * size); inner.scale.set(.72 * size, .72 * size * f, .72 * size);
      outer.material.color.copy(col.copy(hot).lerp(calm, Math.max(0, -vis))); inner.material.color.set('#ffe3a0').multiplyScalar(2.4 + vis); pm.emissiveIntensity = (.55 + vis * .4) * (.96 + f * .04); outer.rotation.z = Math.sin(time * 5) * .06;
      if (vis > .5 && Math.random() < dt * 5) { const y = sim.movers.lantern.pos[1]; view.grains.puff([17.9 + (Math.random() - .5) * .3, y + 1.6, -17.6], [(Math.random() - .5) * .5, 1.6, 0], .7, .4, '#ffd29a', .16); }
    });
  }

  // M E N U, one letter to a panel, and a plate-and-leaf line under each
  [['M', 'Warm bread'], ['E', 'Garden peas'], ['N', 'Lemon tart'], ['U', 'Berry cake']].forEach(([l, dish], i) => {
    const n = nodes['card' + (3 - i)]; if (!n) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 6.4).rotateY(Math.PI / 2), phys({ map: print(l, dish, i % 2 ? '#8aa08c' : '#c98f86'), roughness: .8 })); m.receiveShadow = true;
    m.position.set(.13, 3.5, 1.35); hang(n, m, 'print');
  });
  return (dt, time) => { for (const f of up) f(dt, time); };
}
const ricePaper = () => canvas(1024, 512, (g) => { g.fillStyle = '#fbf0dc'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(150,110,60,${Math.random() * .12})`; g.beginPath(); const x = Math.random() * 1024, y = Math.random() * 512; g.moveTo(x, y); g.quadraticCurveTo(x + 20 * Math.random(), y + 14, x + 50 * Math.random(), y + 26 * Math.random()); g.stroke(); } });
const glowMap = () => canvas(8, 256, (g) => { const d = g.createLinearGradient(0, 256, 0, 0); d.addColorStop(0, '#fff'); d.addColorStop(.45, '#c9a27a'); d.addColorStop(1, '#4a3626'); g.fillStyle = d; g.fillRect(0, 0, 8, 256); });
const print = (letter, dish, color) => canvas(358, 1024, (g, w, h) => {
  g.fillStyle = '#f4ede0'; g.fillRect(0, 0, w, h); g.strokeStyle = color; g.lineWidth = 9; g.strokeRect(16, 16, w - 32, h - 32); g.lineWidth = 2; g.strokeRect(30, 30, w - 60, h - 60);
  g.fillStyle = color; g.textAlign = 'center'; g.font = '260px "Bagel Fat One", sans-serif'; g.fillText(letter, w / 2, 400); g.font = '600 44px "Figtree Variable", sans-serif'; g.fillStyle = '#5d5148'; g.fillText(dish, w / 2, 800);
  g.strokeStyle = '#c99a55'; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, 590, 62, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(w / 2, 590, 42, 0, 7); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 92, 530); g.lineTo(w / 2 + s * 92, 650); g.stroke(); }
});
