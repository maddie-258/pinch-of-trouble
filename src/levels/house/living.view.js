// The living room's living parts: touch pads, blanket and slide, sunbeam, remote arrows, speed dial, music, fire, and the vacuum's face.
import * as THREE from 'three';
import { pads } from '../../view/pads.js';
import { cloths, canvas, weave } from '../../view/cloth.js';
import { BUTTONS, MIR, SENSE, PADC, SLIDER, GREEN, DECK, SEAT, DISC, arrow, eyeAt } from './living.js';
import { clamp, lerp } from '../../sim/vec.js';

export function livingView(view, sim) {
  const { scene, env, nodes } = view, S = sim.S, up = [], phys = (o) => new THREE.MeshPhysicalMaterial({ envMap: env, ...o }), add = (m) => { scene.add(m); return m; };
  const glow = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });
  const pad = pads({ env, add, up, S }); for (const k in BUTTONS) pad(BUTTONS[k].pos, 'b_' + k);
  const linen = (base, stripe) => phys({ map: weave(base, stripe), roughness: .96, side: THREE.DoubleSide, sheen: .4, sheenRoughness: .8, sheenColor: new THREE.Color('#fff4e4') });

  const unroll = cloths({ add, up, S });
  unroll(sim.movers.blanket, { len: 10.36, thick: .1, wide: .95, mat: linen('#7f9a86', '#f3ebdc'), r0: .5, r1: .12, axis: 'z', from: -1, key: 'blanketK' });
  const slide = unroll(sim.movers.slide, { len: 22.22, thick: .15, wide: 1.98, mat: linen('#e2a06a', '#f6e3c8'), r0: .85, r1: .2, axis: 'x', lip: .62, from: -1, key: 'runK' }); up.push(() => { if (S.runK <= 0) slide.roll.visible = false; });

  // Things hung on packed models must cancel the scale those carry
  const hang = (n, o, name) => { n.getObjectByName(name)?.removeFromParent(); o.name = name; o.position.divide(n.scale); o.scale.divide(n.scale); n.add(o); };

  // The sunbeam: through the crystal, off one mirror, off the other, onto the sensor. Salt or pepper in the air makes it shine
  {
    const soft = canvas(8, 64, (g) => { const d = g.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, '#000'); d.addColorStop(.5, '#fff'); d.addColorStop(1, '#000'); g.fillStyle = d; g.fillRect(0, 0, 8, 64); });
    const legs = [0, 1, 2, 3].map(() => { const g = new THREE.Group(), mk = (w, c, o) => [0, 1].map((k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, w).rotateX(k * Math.PI / 2).translate(.5, 0, 0), glow({ map: soft, color: c, opacity: o, side: THREE.DoubleSide })); m.frustumCulled = false; g.add(m); return m.material; }); g.mats = [...mk(.62, '#ff9a3c', .5), ...mk(.2, '#ffe9b8', .9)]; g.base = g.mats.map((m) => m.opacity); return add(g); });
    const flare = canvas(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, '#fff'); d.addColorStop(.25, 'rgba(255,214,140,.8)'); d.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
    const spots = [0, 1, 2, 3].map(() => add(new THREE.Sprite(new THREE.SpriteMaterial({ map: flare, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })))), a = new THREE.Vector3(), b = new THREE.Vector3(), Y = SENSE[1] + .1, R = sim.R, F = R.QueryFilterFlags; let shine = 0, off = null;
    const led = add(new THREE.Mesh(new THREE.TorusGeometry(.42, .035, 10, 48), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb45e' }))); led.position.set(SENSE[0], SENSE[1], SENSE[2] + .13); const cold = new THREE.Color('#ffb45e'), hot = new THREE.Color('#8dffcf');
    const leg = (i, from, to, on) => { const g = legs[i]; g.visible = spots[i].visible = on; if (!on) return; a.set(...from); b.set(...to); g.position.copy(a); const d = b.clone().sub(a), l = d.length(); g.quaternion.setFromUnitVectors(X, d.normalize()); g.scale.set(l, 1, 1); g.mats.forEach((m, k) => { m.opacity = g.base[k] * shine; }); spots[i].position.copy(b).addScaledVector(d, -.12); };
    const reach = (from, yaw) => { off ??= new Set([...sim.players.map((p) => p.collider.handle), ...['mir0', 'mir1'].flatMap((n) => sim.movers[n].cols.map((c) => c.handle))]); const d = [Math.sin(yaw), Math.cos(yaw)], h = sim.world.castRay(new R.Ray({ x: from[0], y: from[1], z: from[2] }, { x: d[0], y: 0, z: d[1] }), 16, true, F.EXCLUDE_SENSORS, undefined, undefined, undefined, (c) => !off.has(c.handle)), l = h ? h.timeOfImpact : 16; return [from[0] + d[0] * l, from[1], from[2] + d[1] * l]; };
    up.push((dt, time) => {
      const m = MIR.map((q) => [q[0], Y, q[2]]), near = sim.players.some((p) => p.spraying && p.pos[2] < -12.5 && p.pos[0] < -5); shine += ((near ? 1 : S.lid ? .28 : .55) - shine) * Math.min(1, dt * (near ? 8 : 1.6));
      leg(0, [-28, Y + 1.4, -17.2], [-26.3, Y, -17.5], true); leg(1, [-26.3, Y, -17.5], m[0], true); leg(2, m[0], S.lit ? m[1] : reach(m[0], S.m0), true); leg(3, m[1], S.lit === 2 ? [SENSE[0], Y, SENSE[2] + .15] : S.lit ? reach(m[1], S.m1) : m[1], S.lit > 0);
      spots.forEach((s, i) => s.scale.setScalar((i === 1 ? .9 : 1.25) * (.85 + shine * .4) * (1 + Math.sin(time * 9 + i) * .04))); led.material.emissive.copy(S.lit === 2 ? hot : cold); led.material.emissiveIntensity = S.lit === 2 ? 7 : 2 + Math.sin(time * 3) * 1.2;
    });
  }

  // Four arrows on the remote's round pad. The one somebody stands on lights up
  {
    const sh = new THREE.Shape(); sh.moveTo(0, .34); sh.lineTo(.3, -.12); sh.lineTo(-.3, -.12); sh.closePath(); const g = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2);
    const arrows = [[1, 0], [-1, 0], [0, 1], [0, -1]].map((d) => { const m = add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb45e' }))); m.position.set(PADC[0] + d[0] * .82, SEAT + .325, PADC[2] + d[1] * .82); m.rotation.y = Math.atan2(-d[0], -d[1]); m.d = d; m.on = 0; return m; }), cold = new THREE.Color('#ffb45e'), hot = new THREE.Color('#8dffcf');
    up.push((dt, time) => { for (const m of arrows) { const on = sim.players.some((p) => { if (!p.alive || !p.grounded) return false; const a = arrow(p.feet); return a && a[0] === m.d[0] && a[1] === m.d[1]; }); m.on += ((on ? 1 : 0) - m.on) * Math.min(1, dt * 14); m.material.emissive.copy(cold).lerp(hot, m.on); m.material.emissiveIntensity = lerp(1.7 + Math.sin(time * 3) * .5, 6, m.on); } });
  }

  // The speed dial: a needle, a green part, and three dots for the rounds
  {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const g = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const s = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, sizeAttenuation: false }))); s.scale.set(.25, .188, 1); /* always the same size on the screen */ s.position.set(SLIDER[0] + .4, DECK + 1.75, SLIDER[2] + .9); let was = '';
    const ang = (v) => Math.PI * (1 + clamp(v, 0, 1.05));
    up.push(() => {
      s.visible = S.lidK > .6 && S.trk < 2; if (!s.visible) return; const k = `${Math.round(S.sp * 60)},${S.laps},${S.trk}`; if (k === was) return; was = k; const ok = S.sp >= GREEN[0] && S.sp <= GREEN[1];
      g.clearRect(0, 0, 320, 240); g.fillStyle = 'rgba(24,16,12,.72)'; g.beginPath(); g.roundRect(8, 8, 304, 224, 40); g.fill(); g.lineCap = 'butt'; g.lineWidth = 26; for (const [a, b, c] of [[0, GREEN[0], '#ffb45e'], [GREEN[0], GREEN[1], '#62e6a8'], [GREEN[1], 1, '#ff6b4a']]) { g.strokeStyle = c; g.beginPath(); g.arc(160, 158, 106, ang(a) + .02, ang(b) - .02); g.stroke(); }
      const a = ang(S.sp); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(160, 158); g.lineTo(160 + Math.cos(a) * 92, 158 + Math.sin(a) * 92); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(160, 158, 13, 0, 7); g.fill();
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(110 + i * 50, 200, 14, 0, 7); g.fillStyle = i < S.laps ? '#62e6a8' : 'rgba(255,255,255,.22)'; g.fill(); if (ok) { g.strokeStyle = '#62e6a8'; g.lineWidth = 3; g.stroke(); } } t.needsUpdate = true;
    });
  }

  // Notes drift out of the speaker while the record plays
  {
    const tex = ['♪', '♫'].map((c) => canvas(64, 64, (g) => { g.fillStyle = '#fff2dc'; g.font = '56px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, 32, 34); })), notes = Array.from({ length: 10 }, (_, i) => { const s = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: tex[i % 2], transparent: true, depthWrite: false, opacity: 0 }))); s.k = i / 10; return s; });
    up.push((dt, time) => { const on = S.sp > .36 || S.trk >= 2 && S.vs === 0; notes.forEach((s, i) => { s.k += dt * .28; if (s.k > 1) { s.k = 0; s.on = on; s.z = -16.6 + (Math.random() - .5) * 2; } s.visible = !!s.on; if (!s.on) return; s.position.set(4.3 - s.k * 4.2, DECK + 3.4 + s.k * 2.6 + Math.sin(time * 2 + i) * .15, s.z); s.scale.setScalar(.5 + s.k * .35); s.material.rotation = Math.sin(time * 2.4 + i) * .25; s.material.opacity = Math.sin(Math.PI * s.k) * .85; }); });
  }

  // The fire behind the glass
  {
    const g = new THREE.SphereGeometry(.24, 12, 12); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .24, k = y > 0 ? 1 - y * .8 : 1; p.setXYZ(i, p.getX(i) * k, y > 0 ? p.getY(i) * 4 : p.getY(i), p.getZ(i) * k); } }
    const N = 34, O = new THREE.Object3D(), mk = (c, k) => { const m = add(new THREE.InstancedMesh(g, glow({ color: new THREE.Color(c).multiplyScalar(k), opacity: .55 }), N)); m.frustumCulled = false; return m; }, outer = mk('#ff6a1a', 2.2), inner = mk('#ffd27a', 2), seat = Array.from({ length: N }, (_, i) => [25.45 + Math.sin(i * 7.3) * .55, -5 + (i + .5) / N * 5.9, .7 + Math.abs(Math.sin(i * 3.7)) * .7, i * 1.7]);
    const back = add(new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.9).rotateY(-Math.PI / 2), glow({ color: '#ff7a2a', opacity: .5, map: canvas(64, 64, (c) => { const d = c.createRadialGradient(32, 60, 2, 32, 60, 46); d.addColorStop(0, '#fff'); d.addColorStop(1, '#000'); c.fillStyle = d; c.fillRect(0, 0, 64, 64); }) }))); back.position.set(26.55, 4.7, -2);
    up.push((dt, time) => { back.material.opacity = .45 + Math.sin(time * 7) * .04 + Math.sin(time * 13.1) * .04; for (const [m, k] of [[outer, 1], [inner, .55]]) { seat.forEach(([x, z, s, o], i) => { const f = 1 + Math.sin(time * 6.1 + o) * .22 + Math.sin(time * 11.7 + o * 2) * .12; O.position.set(x + Math.sin(time * 3 + o) * .05, 3.52, z + Math.sin(time * 2.3 + o) * .08); O.scale.set(s * k, s * k * f * 1.15, s * k); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; } });
  }

  if (nodes.vacuum) face(nodes.vacuum, hang, glow, up, sim, view);
  return (dt, time) => { for (const f of up) f(dt, time); };
}
const X = new THREE.Vector3(1, 0, 0);

/** One round eye: sleepy, cross, blinded with salt, dizzy, and content once it is beaten. */
function face(n, hang, glow, up, sim, view) {
  const S = sim.S, rig = new THREE.Group(); hang(n, rig, 'face'); const eye = new THREE.Group(); eye.position.set(0, .6, 1.73); rig.add(eye);
  const disc = (r, c, z, o = {}) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: c, ...o })); m.position.z = z; eye.add(m); return m; };
  const iris = disc(.27, '#ff5a2a', 0), pupil = disc(.12, '#1a0b06', .004), spark = disc(.045, '#ffffff', .008); spark.position.set(.07, .08, .008);
  const lid = new THREE.Mesh(new THREE.CircleGeometry(.29, 40), new THREE.ShaderMaterial({ uniforms: { cut: { value: 0 } }, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; uniform float cut; void main() { if (q.y < cut) discard; gl_FragColor = vec4(vec3(.012, .009, .007) + smoothstep(.02, .0, q.y - cut) * .05, 1.); }' })); lid.position.z = .012; // a rounded lid: only the part above the cut is there
  eye.add(lid); const crust = disc(.285, '#e9e4da', .016, { transparent: true, opacity: 0, map: canvas(64, 64, (g) => { g.fillStyle = '#d9d3c7'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < .3 ? '#5b463a' : '#ffffff'; g.fillRect(Math.random() * 64, Math.random() * 64, 1.6, 1.6); } }) });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.16, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5a2a' })); ring.position.y = .885; rig.add(ring);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6).rotateX(-Math.PI / 2), glow({ color: '#ff6a3a', opacity: 0, map: canvas(64, 128, (g) => { const im = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const v = y / 127, w = .16 + (1 - v) * .84, u = Math.abs(x / 31.5 - 1) / w, a = Math.max(0, 1 - u * u) * v * v, i = (y * 64 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * a; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }) })); beam.rotation.y = Math.PI; beam.position.set(0, .06, 4.7); rig.add(beam);
  const star = canvas(64, 64, (g) => { g.fillStyle = '#ffe08a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 12 : 29; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); }), stars = [0, 1, 2, 3].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: star, transparent: true, depthWrite: false })); s.scale.setScalar(.5); rig.add(s); return s; });
  const hot = new THREE.Color('#ff5a2a').multiplyScalar(2.4), calm = new THREE.Color('#8dffcf').multiplyScalar(1.6), sleepy = new THREE.Color('#ffb45e').multiplyScalar(1.1), c = new THREE.Color('#ffb45e'); let shut = 1, tilt = 0, puffT = 0, look = 0;
  up.push((dt, time) => {
    const e = Math.min(1, dt * 7), v = S.vs, want = v === 2 ? hot : v >= 5 ? calm : v === 4 ? calm : sleepy; c.lerp(want, e); iris.material.color.copy(c); ring.material.color.copy(c).multiplyScalar(v === 4 ? .7 + Math.sin(time * 14) * .3 : 1);
    shut += ((v === 0 ? 1 : v === 1 ? .55 + Math.sin(time * 5) * .2 : v === 2 ? .3 : v === 3 ? .75 : .15) - shut) * e; tilt += ((v === 2 ? -.42 : 0) - tilt) * e; lid.material.uniforms.cut.value = .3 - shut * .6; lid.rotation.z = tilt; const t = sim.players[S.vt]?.pos, w = t ? Math.sin(Math.atan2(t[0] - S.vx, t[2] - S.vz) - S.vy) : 0; look += (w * .1 - look) * e; pupil.position.x = v === 4 ? Math.cos(time * 9) * .08 : look; pupil.position.y = v === 4 ? Math.sin(time * 9) * .08 : -.03; spark.position.x = pupil.position.x + .06;
    crust.material.opacity = clamp(v === 3 || v === 4 ? Math.max(S.eye, .6) : S.eye * .95); beam.material.opacity += ((v === 2 ? .5 : 0) - beam.material.opacity) * e; stars.forEach((s, i) => { s.visible = v === 4; const a = time * 3 + i * Math.PI / 2; s.position.set(Math.cos(a) * 1.35, 1.75 + Math.sin(time * 5 + i) * .1, Math.sin(a) * 1.35); });
    if (S.suck && (puffT -= dt) < 0) { puffT = .05; const q = eyeAt(S), a = S.vy + (Math.random() - .5) * 1.2, d = 3 + Math.random() * 2.5; view.grains.puff([S.vx + Math.sin(a) * d, .3 + Math.random() * .8, S.vz + Math.cos(a) * d], [-Math.sin(a) * 9, 0, -Math.cos(a) * 9], .5, .35, '#efe4d2', .35); }
  });
}
