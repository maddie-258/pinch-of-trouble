// The dining room's living parts: touch pads, napkin ramp, napkin parachute, paper lantern and flame, cloth slide, menu lettering.
import * as THREE from 'three';
import { pads } from '../../view/pads.js';
import { BUTTONS, CORNER, FLAME, SIDE, BAR } from './dining.js';
import { smooth, lerp } from '../../sim/vec.js';

export function diningView(view, sim) {
  const { scene, env, nodes } = view, S = sim.S, up = [], phys = (o) => new THREE.MeshPhysicalMaterial({ envMap: env, ...o }), add = (m) => { scene.add(m); return m; };
  const pad = pads({ env, add, up, S }); for (const k in BUTTONS) pad(BUTTONS[k].pos, 'b_' + k);
  const linen = (stripe, base = '#efe6d6') => phys({ map: weave(base, stripe), roughness: .96, side: THREE.DoubleSide, sheen: .4, sheenRoughness: .8, sheenColor: new THREE.Color('#fff4e4') });

  // A long cloth that unrolls down a slope: a strip that grows, with the rest of the roll at its end
  const unroll = (mover, len, half, thick, wide, mat, r0, r1, lipped, key) => {
    const h = mover.home, q = new THREE.Quaternion(...mover.homeQ), along = lipped ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0), across = lipped ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), n = 90, w = lipped ? 26 : 8;
    const g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * (w + 1) * 3), uv = new Float32Array((n + 1) * (w + 1) * 2), ix = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= w; j++) { const k = i * (w + 1) + j; uv[k * 2] = j / w; uv[k * 2 + 1] = i / n * len / (wide * 2); if (i < n && j < w) ix.push(k, k + 1, k + w + 1, k + 1, k + w + 2, k + w + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = add(new THREE.Mesh(g, mat)); m.position.set(...h); m.quaternion.copy(q); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    const roll = add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, wide * 2, 40).rotateX(lipped ? 0 : Math.PI / 2).rotateZ(lipped ? Math.PI / 2 : 0), mat)); roll.castShadow = roll.receiveShadow = true; let last = -1; const a = new THREE.Vector3();
    up.push(() => {
      const k = S[key]; if (k !== last) {
        last = k; for (let i = 0; i <= n; i++) for (let j = 0; j <= w; j++) { const s = (-.5 + i / n * k) * len, u = (j / w * 2 - 1) * wide, e = Math.max(0, Math.abs(u) - (wide - .42)) / .42, lip = lipped ? Math.sin(Math.min(1, e) * Math.PI * .62) * .62 : 0; a.copy(along).multiplyScalar(s).addScaledVector(across, u - (lipped ? Math.sign(u) * e * e * .12 : 0)); a.y += thick + .015 + lip + (lipped ? 0 : Math.sin(s * 3.1 + j) * .012); const o = (i * (w + 1) + j) * 3; pos[o] = a.x; pos[o + 1] = a.y; pos[o + 2] = a.z; }
        g.attributes.position.needsUpdate = true; g.computeVertexNormals();
      }
      const r = lerp(r0, r1, k); m.visible = k > .005; roll.visible = k < .995; a.copy(along).multiplyScalar((-.5 + k) * len + r * .4); a.y += thick + r; a.applyQuaternion(q); roll.position.set(h[0] + a.x, h[1] + a.y, h[2] + a.z); roll.scale.set(lipped ? 1 : r, r, r); roll.quaternion.copy(q); if (lipped) roll.rotateX(k * len / .5); else roll.rotateZ(-k * len / .4);
    });
    if (lipped) roll.scale.x = 1;
  };
  unroll(sim.movers.ramp, 6.02, 1, .1, .95, linen('#c8694a'), .46, .12, false, 'rampK');
  unroll(sim.movers.slide, 27.1, 1, .15, 2.1, linen('#c8694a', '#e9c7a6'), .95, .2, true, 'runK');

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
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
function weave(base, stripe) {
  const t = canvas(512, 512, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.fillStyle = stripe; for (const [x, w] of [[34, 20], [64, 7], [441, 7], [458, 20]]) g.fillRect(x, 0, w, 512);
    for (let i = 0; i < 512; i += 3) { g.fillStyle = `rgba(70,50,35,${.03 + Math.random() * .07})`; g.fillRect(i, 0, 1, 512); g.fillStyle = `rgba(255,255,255,${.03 + Math.random() * .09})`; g.fillRect(0, i, 512, 1); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const ricePaper = () => canvas(1024, 512, (g) => { g.fillStyle = '#fbf0dc'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(150,110,60,${Math.random() * .12})`; g.beginPath(); const x = Math.random() * 1024, y = Math.random() * 512; g.moveTo(x, y); g.quadraticCurveTo(x + 20 * Math.random(), y + 14, x + 50 * Math.random(), y + 26 * Math.random()); g.stroke(); } });
const glowMap = () => canvas(8, 256, (g) => { const d = g.createLinearGradient(0, 256, 0, 0); d.addColorStop(0, '#fff'); d.addColorStop(.45, '#c9a27a'); d.addColorStop(1, '#4a3626'); g.fillStyle = d; g.fillRect(0, 0, 8, 256); });
const print = (letter, dish, color) => canvas(358, 1024, (g, w, h) => {
  g.fillStyle = '#f4ede0'; g.fillRect(0, 0, w, h); g.strokeStyle = color; g.lineWidth = 9; g.strokeRect(16, 16, w - 32, h - 32); g.lineWidth = 2; g.strokeRect(30, 30, w - 60, h - 60);
  g.fillStyle = color; g.textAlign = 'center'; g.font = '260px "Bagel Fat One", sans-serif'; g.fillText(letter, w / 2, 400); g.font = '600 44px "Figtree Variable", sans-serif'; g.fillStyle = '#5d5148'; g.fillText(dish, w / 2, 800);
  g.strokeStyle = '#c99a55'; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, 590, 62, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(w / 2, 590, 42, 0, 7); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 92, 530); g.lineTo(w / 2 + s * 92, 650); g.stroke(); }
});
