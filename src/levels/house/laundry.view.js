// The living parts of the bathroom and laundry: rain on the windows, bath water and suds, foggy mirror, bubble, towel, warm air and sock parachutes, the drum's lights, foam.
import * as THREE from 'three';
import { pads } from '../../view/pads.js';
import { cloths, canvas, weave } from '../../view/cloth.js';
import { rippleTexture } from '../../view/water.js';
import { BUTTONS, WATER, BATH, SOAPS, ROUNDS, TAPAT, BOARD, RIM, strip, VENTS, LIFT, DRUM, STOP, LAND } from './laundry.js';
import { clamp, lerp, smooth } from '../../sim/vec.js';

const INK = ['#3f9c86', '#c98a1d', '#c4525c', '#4a76c9'], NOISE = 'float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }';
const UV = 'varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
/** The four shapes, drawn on the mirror and pressed into the soaps. */
export function shape(g, k, x, y, r) {
  g.beginPath();
  if (k === 0) for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, s = i % 2 ? r * .44 : r; g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); }
  else if (k === 1) { g.arc(x - r * .1, y, r * .92, -1.15, 1.15, true); g.quadraticCurveTo(x - r * .28, y, x - r * .1 + r * .92 * Math.cos(1.15), y - r * .92 * Math.sin(1.15)); }
  else if (k === 2) { g.moveTo(x, y + r * .85); g.bezierCurveTo(x - r * 1.5, y - r * .15, x - r * .75, y - r * 1.15, x, y - r * .35); g.bezierCurveTo(x + r * .75, y - r * 1.15, x + r * 1.5, y - r * .15, x, y + r * .85); }
  else { g.moveTo(x, y - r); g.bezierCurveTo(x + r * .25, y - r * .35, x + r * .75, y, x + r * .75, y + r * .3); g.arc(x, y + r * .3, r * .75, 0, Math.PI); g.bezierCurveTo(x - r * .75, y, x - r * .25, y - r * .35, x, y - r); }
  g.closePath();
}

export function laundryView(view, sim) {
  const { env, nodes, camera } = view, S = sim.S, up = [], phys = (o) => new THREE.MeshPhysicalMaterial({ envMap: env, ...o });
  const left = new THREE.Group(), right = new THREE.Group(); view.scene.add(left, right); const L = (m) => { left.add(m); return m; }, R = (m) => { right.add(m); return m; }, O = new THREE.Object3D();
  const glow = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o }), hang = (n, o, name) => { n.getObjectByName(name)?.removeFromParent(); o.name = name; o.position.divide(n.scale); o.scale.divide(n.scale); n.add(o); };
  const at = (i) => view.at?.(i) ?? sim.players[i].pos, foamM = phys({ color: '#f7fbfd', roughness: .55, sheen: .5, sheenColor: new THREE.Color('#dceffa'), clearcoat: .3, clearcoatRoughness: .4, emissive: '#dcebf4', emissiveIntensity: .16 }), ball = new THREE.IcosahedronGeometry(1, 2);
  for (const k in BUTTONS) pads({ env, add: k === 'cord' ? L : R, up, S })(BUTTONS[k].pos, 'b_' + k);

  // Rain: drops running down both windows, streaks falling outside
  {
    const t = { value: 0 }, mk = (add, x, y0, y1, z0, z1, turn) => { const w = z1 - z0, h = y1 - y0, m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(turn), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t, size: { value: new THREE.Vector2(w, h) } }, vertexShader: UV, fragmentShader: `varying vec2 q; uniform float t; uniform vec2 size; ${NOISE}
      vec2 run(vec2 p, float s, float seed) { // one layer of running drops: x how solid, y how light
        p *= s; float col = floor(p.x); p.y += t * (.35 + h(vec2(col, seed)) * .9) + h(vec2(col, seed + 3.)) * 20.; vec2 c = vec2(col, floor(p.y / 3.)), f = vec2(fract(p.x) - .5, fract(p.y / 3.) * 3. - 1.5); float r = h(c + seed); if (r < .45) return vec2(0.);
        f.x += (h(c + seed + 7.) - .5) * .5 + sin(p.y * 2.2 + r * 9.) * .06; f.y -= sin(t * (.4 + r) + r * 40.) * .55; float R0 = .10 + r * .11, d = length(f * vec2(1., .82)), a = smoothstep(R0, R0 * .72, d), trail = smoothstep(R0 * .55, 0., abs(f.x)) * smoothstep(0., .2, f.y) * smoothstep(1.5, .1, f.y) * .28; return vec2(max(a, trail), a * (.5 - f.y / R0 * .55) + trail * .5); }
      vec2 rest(vec2 p, float s) { p *= s; vec2 c = floor(p), f = fract(p) - .5; float r = h(c); f += (vec2(r, h(c + 9.)) - .5) * .6; float R0 = .06 + r * .13, k = .5 + .5 * sin(t * .13 + r * 30.), a = smoothstep(R0, R0 * .7, length(f)) * step(.3, r) * smoothstep(0., .4, k); return vec2(a, a * (.5 - f.y / R0 * .5)); }
      void main() { vec2 p = q * size; vec2 a = run(p, .9, 1.), b = run(p + 3.7, 1.6, 5.), c = rest(p, 1.9), e = rest(p + 4.1, 3.4); float solid = max(max(a.x, b.x), max(c.x, e.x * .8)), light = max(max(a.y, b.y), max(c.y, e.y));
        vec2 s = vec2(p.x * 2.6 + p.y * .16, p.y * .09 + t * 2.6); float fall = pow(n2(vec2(floor(s.x * 4.), s.y * 3. + h(vec2(floor(s.x * 4.), 2.)) * 50.)), 9.) * .55; vec3 col = mix(vec3(.10, .13, .15), vec3(.95, 1.02, 1.08), clamp(light, 0., 1.)); gl_FragColor = vec4(mix(vec3(.8, .87, .92), col, step(.01, solid)), max(solid * .5, fall * .4)); }` }))); m.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2); m.renderOrder = 4; };
    mk(L, -36.42, 4, 22, -6, 14, Math.PI / 2); mk(R, 36.42, 5, 23, -8, 15, -Math.PI / 2); up.push((dt) => { t.value += dt; });
  }

  // The soapy board: a wet shine with suds, and grains where somebody made it grippy
  {
    const tilt = Math.atan2(RIM, BOARD.foot - BOARD.head), salt = canvas(128, 128, (g) => { for (let i = 0; i < 1500; i++) { g.fillStyle = Math.random() < .5 ? '#ffffff' : '#6b5442'; g.fillRect(Math.random() * 128, Math.random() * 128, 1.7, 1.7); } });
    const N = 90, suds = L(new THREE.InstancedMesh(ball, foamM, N)), seat = Array.from({ length: N }, (_, i) => [i % BOARD.n, (Math.sin(i * 12.9) * .5) * 2.9, (Math.sin(i * 78.2) * .5) * 1.75, .05 + Math.abs(Math.sin(i * 3.1)) * .11]); suds.frustumCulled = false; suds.receiveShadow = true;
    const grit = Array.from({ length: BOARD.n }, (_, i) => { const m = L(new THREE.Mesh(new THREE.PlaneGeometry(3.05, 1.8).rotateX(-Math.PI / 2).rotateX(tilt), new THREE.MeshStandardMaterial({ map: salt, transparent: true, depthWrite: false, opacity: 0, roughness: .9, envMap: env }))), p = strip(i); m.position.set(p[0], p[1] + .07, p[2]); m.renderOrder = 2; return m; });
    up.push((dt, time) => {
      grit.forEach((m, i) => { m.material.opacity = S['g' + i]; m.visible = S['g' + i] > .02; });
      seat.forEach(([i, x, z, r], n) => { const p = strip(i), slide = ((z + time * .12 + .875) % 1.75) - .875, k = (1 - S['g' + i] * .85) * Math.min(1, (.875 - Math.abs(slide)) * 6); O.position.set(p[0] + x, p[1] + .02 + -slide * Math.sin(tilt), p[2] + slide * Math.cos(tilt)); O.scale.set(r * k, r * k * .6, r * k); O.updateMatrix(); suds.setMatrixAt(n, O.matrix); }); suds.instanceMatrix.needsUpdate = true;
    });
  }

  // Bath water and drifting suds
  {
    const nt = rippleTexture(), w = L(new THREE.Mesh(new THREE.PlaneGeometry(BATH[1] - BATH[0], BATH[3] - BATH[2]).rotateX(-Math.PI / 2), phys({ color: '#7fc2c4', transparent: true, opacity: .72, roughness: .05, normalMap: nt, normalScale: new THREE.Vector2(.3, .3), envMapIntensity: 1.4, ior: 1.33 }))); w.position.set((BATH[0] + BATH[1]) / 2, WATER, (BATH[2] + BATH[3]) / 2); w.receiveShadow = true; nt.repeat.set(5, 2.3);
    const N = 170, m = L(new THREE.InstancedMesh(ball, foamM, N)), hash = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return x - Math.floor(x); }; m.frustumCulled = false; m.receiveShadow = true; // little rafts of foam that keep clear of the boat and the toys
    const b = Array.from({ length: N }, (_, i) => { const c = i % 14, near = hash(i, 1) ** .6 * 1.25, a = hash(i, 2) * 6.28, x = lerp(BATH[0] + 1, BATH[1] - 1, hash(c, 3)), z = c % 2 ? BATH[2] + .7 : BATH[3] - .7; return { x: x + Math.cos(a) * near, z: clamp(z + Math.sin(a) * near * .6, BATH[2] + .15, BATH[3] - .15), r: .12 + (1.35 - near) * .22 * (.5 + hash(i, 4)), dx: 0, dz: 0, o: hash(i, 5) * 6 }; });
    up.push((dt, time) => {
      nt.offset.set(time * .02, time * .03); const things = [[S.ox - .85, S.oz, 1.75], [S.ox + .85, S.oz, 1.75], ...[0, 1, 2].map((i) => [S[`t${i}x`], S[`t${i}z`], 1.25])], e = Math.min(1, dt * 1.2);
      b.forEach((s, i) => { let x = s.x + s.dx, z = s.z + s.dz; for (const [tx, tz, r] of things) { const dx = x - tx, dz = z - tz, d = Math.hypot(dx, dz) || 1; if (d < r) { x = tx + dx / d * r; z = tz + dz / d * r; } } s.dx = lerp(x - s.x, 0, e * .3); s.dz = lerp(z - s.z, 0, e * .3); O.position.set(clamp(x + Math.sin(time * .5 + s.o) * .05, BATH[0] + .1, BATH[1] - .1), WATER + Math.sin(time * 1.4 + s.o) * .02, clamp(z, BATH[2] + .1, BATH[3] - .1)); O.scale.set(s.r, s.r * .75, s.r); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true;
    });
  }

  // Foggy mirror: steam shows this round's shapes in order. The four soaps carry the same shapes
  {
    const W = 1024, H = 1004, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; let was = '';
    const fogU = { map: { value: t }, k: { value: 0 }, t: { value: 0 } }, m = L(new THREE.Mesh(new THREE.PlaneGeometry(10, 9.8), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: fogU, vertexShader: UV, fragmentShader: `varying vec2 q; uniform sampler2D map; uniform float k, t; ${NOISE} void main() { float n = n2(q * 5. + vec2(0., -t * .1)) * .6 + n2(q * 13. - t * .05) * .4, e = min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)), fog = (.30 + .62 * k) * smoothstep(0., .1 + n * .1, e + k * .06) * (.72 + n * .4); vec4 s = texture2D(map, q); float a = s.a * smoothstep(.15, .85, k + n * .25 - .12); gl_FragColor = vec4(mix(vec3(.74, .79, .80), s.rgb, a), clamp(max(fog, a * .96), 0., 1.)); }` }))); m.position.set(-7, 14.3, -17.74); m.renderOrder = 3;
    up.push((dt, time) => {
      fogU.t.value = time; fogU.k.value += (S.steam - fogU.k.value) * Math.min(1, dt * 6); m.visible = true; const r = Math.min(S.fr, 1), n = S.fr < 2 ? ROUNDS[r] : 0, key = `${S.fr},${S.fs},${n ? Array.from({ length: n }, (_, i) => S['k' + (r * ROUNDS[0] + i)]) : ''}`; if (key === was) return; was = key; g.clearRect(0, 0, W, H);
      for (let i = 0; i < n; i++) { const k = S['k' + (r * ROUNDS[0] + i)], step = W * .9 / n, x = W * .05 + step * (i + .5), y = H * .56, R0 = Math.min(118, step * .4), done = i < S.fs; g.lineJoin = 'round'; g.fillStyle = 'rgba(250,253,253,.94)'; g.beginPath(); g.arc(x, y, R0 * 1.2, 0, 7); g.fill(); if (i === S.fs) { g.strokeStyle = '#17b978'; g.lineWidth = 14; g.stroke(); }
        shape(g, k, x, y, R0 * .84); g.fillStyle = done ? 'rgba(120,140,140,.35)' : INK[k]; g.fill(); if (done) { g.strokeStyle = '#17b978'; g.lineWidth = 24; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - R0 * .45, y + R0 * .05); g.lineTo(x - R0 * .1, y + R0 * .4); g.lineTo(x + R0 * .5, y - R0 * .38); g.stroke(); }
        if (i < n - 1) { g.fillStyle = 'rgba(60,80,84,.75)'; g.beginPath(); const ax = x + step / 2; g.moveTo(ax - 13, y - 22); g.lineTo(ax + 15, y); g.lineTo(ax - 13, y + 22); g.fill(); } } t.needsUpdate = true;
    });
    SOAPS.forEach((_, i) => { const n = nodes['soap' + i]; if (!n) return; if (i === 3) n.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set('#8fabdf'); } });
      const tex = canvas(256, 256, (c) => { shape(c, i, 128, 130, 92); c.fillStyle = INK[i]; c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 7; c.lineJoin = 'round'; c.stroke(); }), d = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: .3, envMap: env, polygonOffset: true, polygonOffsetFactor: -3 })); d.position.y = .335; hang(n, d, 'mark'); d.receiveShadow = true; const ring = new THREE.Mesh(new THREE.TorusGeometry(.8, .03, 8, 48).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#8dffcf' })); ring.position.y = .32; hang(n, ring, 'lit'); let k = 0; up.push((dt) => { k += ((S.pd === i + 1 ? 1 : 0) - k) * Math.min(1, dt * 12); ring.material.emissiveIntensity = k * 5; ring.visible = k > .02; }); });
    const jet = L(new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 1.7, 16, 1, true), phys({ color: '#e6f6f8', transparent: true, opacity: .5, roughness: .05 }))); jet.position.set(-10.9, 8.6, -16.35); let wait = 0;
    up.push((dt) => { jet.visible = S.steam > .05 && S.fr < 2; if (jet.visible && (wait -= dt) < 0) { wait = .06; view.grains.puff([-10.9 + (Math.random() - .5) * 1.4, 8.3, -16.4], [(Math.random() - .3) * 1.4, 3 + Math.random() * 2.4, .4], 2.6, 1.7, '#f4fafa', .3 * S.steam); } });
  }

  // The bubble: thin, shiny and full of colours. It grows round whoever stands in the ring
  {
    const g = new THREE.SphereGeometry(1, 40, 28), u = { t: { value: 0 }, env: { value: null } }, m = L(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec3 n, v, p; void main() { p = position; n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position, 1.); v = normalize(-q.xyz); gl_Position = projectionMatrix * q; }', fragmentShader: `varying vec3 n, v, p; uniform float t; ${NOISE} void main() { vec3 N = gl_FrontFacing ? n : -n; float f = 1. - abs(dot(N, v)), swirl = n2(p.xy * 2.2 + t * .25) + n2(p.zy * 3.1 - t * .2) + p.y * .9; vec3 film = .5 + .5 * cos(6.283 * (vec3(0., .33, .67) + f * 1.3 + swirl * .55)); float spec = pow(max(0., dot(reflect(-v, N), normalize(vec3(-.45, .7, .55)))), 60.) * 1.6 + pow(max(0., dot(reflect(-v, N), normalize(vec3(.5, -.5, .6)))), 40.) * .5; gl_FragColor = vec4(mix(vec3(.82, .93, .97), film * 1.25, .62) + spec, .07 + pow(f, 2.2) * .72 + spec * .8); }` }))); m.renderOrder = 7; m.frustumCulled = false; let pops = S.pop, last = [0, 0, 0];
    up.push((dt, time) => {
      u.t.value = time; m.visible = S.bub > 0; if (S.pop !== pops) { pops = S.pop; for (let i = 0; i < 14; i++) view.grains.puff(last, [Math.sin(i * 2.4) * 4, Math.cos(i * 1.7) * 4, Math.cos(i * 2.4) * 4], .6, .45, '#e8f7ff', .5); }
      if (!m.visible) return; const r = S.bub === 2 ? 1.12 : .25 + smooth(S.bk) * .87, a = S.bub === 2 ? at(S.bw) : [S.bx, S.by - .1, S.bz]; last = [a[0], a[1] + .1, a[2]]; m.position.set(...last); if (S.bub === 1) m.position.y = S.by - 1.05 + r; const w = Math.sin(time * 4.1) * .025; m.scale.set(r * (1 + w), r * (1 - w), r * (1 + Math.sin(time * 3.3) * .02));
    });
  }

  // The towel that rolls down from the ledge
  cloths({ add: L, up, S })(sim.movers.towel, { len: 6.26, thick: .1, wide: .9, mat: phys({ map: weave('#cf8a6c', '#f6ece0'), roughness: .97, side: THREE.DoubleSide, sheen: .5, sheenRoughness: .8, sheenColor: new THREE.Color('#fff4e4') }), r0: .55, r1: .14, axis: 'z', from: -1, key: 'towelK' });

  // Warm air: soft rising ribbons over each vent, as high as it will carry you, and a sock for a parachute
  {
    const cols = VENTS.map((q, i) => { const u = { t: { value: i * 3 }, k: { value: 0 } }, m = R(new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.2, 1, 36, 1, true).translate(0, .5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: UV, fragmentShader: `varying vec2 q; uniform float t, k; ${NOISE} void main() { float a = n2(vec2(q.x * 16. + sin(q.y * 5. + t) * .6, q.y * 3.2 - t * 2.4)), b = n2(vec2(q.x * 34., q.y * 5. - t * 3.6)); a = smoothstep(.5, .95, a * .7 + b * .42); gl_FragColor = vec4(vec3(1., .72, .42) * .8, a * k * smoothstep(0., .06, q.y) * pow(1. - q.y, .7) * .62); }` }))); m.position.set(q[0], 5.2, q[1]); m.frustumCulled = false; m.renderOrder = 6; const hot = R(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2), glow({ color: '#ff8a3a', opacity: 0 }))); hot.position.set(q[0], 5.11, q[1]); return { u, m, hot, wait: 0 }; });
    up.push((dt, time) => cols.forEach(({ u, m, hot }, i) => { const a = S['a' + i]; u.t.value += dt * (.6 + a * .5); u.k.value = Math.min(1, a) * (.75 + Math.max(0, a - 1) * .5); m.visible = a > .02; m.scale.y = LIFT[i] - 4.6 + Math.max(0, a - 1.25) * 7.4; hot.material.opacity = Math.min(1, a) * (.42 + Math.sin(time * 9 + i) * .05); }));
    const socks = [0, 1].map((i) => {
      const g = new THREE.Group(), c = i ? ['#c4604e', '#f3e3cf'] : ['#4f8f93', '#f6efe2'], tex = canvas(64, 256, (d) => { for (let y = 0; y < 8; y++) { d.fillStyle = c[y % 2]; d.fillRect(0, y * 32, 64, 32); } d.fillStyle = 'rgba(0,0,0,.05)'; for (let x = 0; x < 64; x += 4) d.fillRect(x, 0, 2, 256); }), mat = phys({ map: tex, roughness: .95, side: THREE.DoubleSide, sheen: .6, sheenColor: new THREE.Color('#fff'), sheenRoughness: .8 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.05, 36, 16, 0, Math.PI * 2, 0, 1.45), mat); dome.scale.y = .72; const toe = new THREE.Mesh(new THREE.CapsuleGeometry(.3, .55, 8, 20), mat); toe.position.set(.42, .82, 0); toe.rotation.z = -1.05; const cuff = new THREE.Mesh(new THREE.TorusGeometry(1.04, .07, 10, 40).rotateX(Math.PI / 2), phys({ color: c[1], roughness: .95 })); cuff.position.y = .09; g.add(dome, toe, cuff); [dome, toe, cuff].forEach((o) => { o.castShadow = o.receiveShadow = true; });
      const line = phys({ color: '#efe6d6', roughness: .9 }); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .78, p = new THREE.Vector3(Math.cos(a) * 1.0, .06, Math.sin(a) * 1.0), q = new THREE.Vector3(Math.cos(a) * .2, -1.0, Math.sin(a) * .2), d = q.clone().sub(p), s = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, d.length(), 6), line); s.position.copy(p).addScaledVector(d, .5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(s); } g.k = 0; return R(g); });
    up.push((dt, time) => socks.forEach((g, i) => { const p = sim.players[i], f = p.feet, on = p.alive && !p.grounded && f[0] > 31 && f[2] < 5.5 && f[2] > -9.5 && f[1] > 5.7 || p.alive && p.local && p.chute; g.k += ((on ? 1 : 0) - g.k) * Math.min(1, dt * (on ? 9 : 14)); g.visible = g.k > .03; if (!g.visible) return; const a = at(i); g.position.set(a[0], a[1] + .62 + g.k * .95, a[2]); g.scale.set(g.k, .3 + g.k * .7, g.k); g.rotation.set(Math.sin(time * 2.1 + i) * .07, i * 1.3 + time * .15, Math.cos(time * 1.7 + i) * .07); }));
  }

  // Inside the machine: a lamp, a glowing stop button that turns green when it is within reach, and three lights for the hits
  {
    const lamp = R(new THREE.PointLight('#e8f2ff', 0, 9.5, 1.6)); lamp.position.set(DRUM[0], DRUM[1] + 2.9, DRUM[2] + 1.7); up.push((dt) => { lamp.intensity += ((S.lidK > .1 || S.dr ? 22 : 8) - lamp.intensity) * Math.min(1, dt * 3); });
    const z = -14.3 + .5, ring = R(new THREE.Mesh(new THREE.TorusGeometry(1.12, .075, 12, 64), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ff7a5a' }))); ring.position.set(STOP[0], STOP[1], -14.05); const face = R(new THREE.Mesh(new THREE.PlaneGeometry(.92, .92), new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, color: '#000', emissive: '#fff', emissiveMap: canvas(128, 128, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(30, 30, 68, 68, 12); g.fill(); }), alphaMap: canvas(128, 128, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(30, 30, 68, 68, 12); g.fill(); }) }))); face.position.set(STOP[0], STOP[1], z + .0); const red = new THREE.Color('#ff7a5a'), green = new THREE.Color('#8dffcf');
    const dots = [0, 1, 2].map((i) => { const m = R(new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 14), new THREE.MeshStandardMaterial({ color: '#223', emissive: '#8dffcf', emissiveIntensity: 0, roughness: .2, envMap: env }))); m.position.set(DRUM[0] + (i - 1) * .75, DRUM[1] + 2.55, -15.95); return m; });
    up.push((dt, time) => { const go = S.dr === 3; ring.material.emissive.copy(go ? green : red); ring.material.emissiveIntensity = go ? 5 + Math.sin(time * 9) * 2.5 : S.dr === 4 ? .4 : 1.3; ring.scale.setScalar(go ? 1 + Math.sin(time * 9) * .05 : 1); face.material.emissiveIntensity = go ? 1.6 : .8; dots.forEach((d, i) => { const on = S.hits > i; d.material.emissiveIntensity = on ? 4 : i === S.hits && S.dr && S.dr < 4 ? .5 + Math.sin(time * 4) * .4 : 0; }); });
    nodes.drum?.traverse((o) => { if (o.isMesh && /^(drum|hole)$/.test(o.material.name)) { o.material.side = THREE.FrontSide; o.castShadow = false; } }); // see-through from behind, so you can always look in
    // Suds tumbling along with the washing
    const N = 34, suds = R(new THREE.InstancedMesh(ball, foamM, N)), b = Array.from({ length: N }, (_, i) => ({ a: Math.sin(i * 5.1) * 1.1, h: Math.sin(i * 5.1) * 1.1, z: Math.sin(i * 2.7) * 2.2, r: .05 + Math.abs(Math.sin(i * 9.7)) * .1, v: .6 + Math.abs(Math.sin(i * 3.3)) * .5 })); suds.frustumCulled = false;
    up.push((dt) => { suds.visible = S.dr > 0 && S.dr < 4 || S.lidK > .1; if (!suds.visible) return; b.forEach((s, i) => { s.a += S.dw * s.v * dt * .8 - Math.sin(s.a - s.h) * dt * 1.6; const R0 = 4.8 - s.r * .5; O.position.set(DRUM[0] + Math.sin(s.a) * R0, DRUM[1] - Math.cos(s.a) * R0, DRUM[2] + s.z); O.scale.setScalar(s.r); O.updateMatrix(); suds.setMatrixAt(i, O.matrix); }); suds.instanceMatrix.needsUpdate = true; });
  }

  // Wet socks: ribbed cuff, heel and toe in a second colour
  [['#e0a04a', '#f4ead8'], ['#5f97a3', '#f4ead8'], ['#c8645c', '#f4ead8']].forEach(([a, b], i) => {
    const n = nodes['sock' + i]; if (!n) return; n.children.forEach((o) => { if (o.name !== 'knit') o.visible = false; });
    const path = new THREE.CatmullRomCurve3([[-.95, 0, .02], [-.6, 0, .02], [-.15, 0, 0], [.25, 0, .02], [.5, 0, .2], [.58, 0, .5], [.6, 0, .74]].map((p) => new THREE.Vector3(p[0] + .065, 0, p[2] - .33))), N = 46, K = 22, pos = [], uv = [], ix = [], Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    for (let j = 0; j <= N; j++) { const u = j / N, c = path.getPointAt(u), t = path.getTangentAt(u); d.crossVectors(Y, t).normalize(); const w = (u < .04 ? .245 + Math.sin(u / .04 * 3.14) * .02 : lerp(.25, .225, u)) + Math.exp(-(((u - .62) / .09) ** 2)) * .085, end = u > .86 ? Math.sqrt(Math.max(0, 1 - ((u - .86) / .14) ** 2)) : 1, rib = u < .16 ? Math.sin(u * 230) * .008 : 0, off = Math.exp(-(((u - .62) / .1) ** 2)) * -.05;
      for (let k = 0; k <= K; k++) { const q = k / K * Math.PI * 2, r = (w + rib) * end; pos.push(c.x + d.x * (Math.cos(q) * r - off), Math.sin(q) * r * .62, c.z + d.z * (Math.cos(q) * r - off)); uv.push(k / K, u); if (j < N && k < K) { const e = j * (K + 1) + k; ix.push(e, e + K + 1, e + 1, e + 1, e + K + 1, e + K + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const knit = canvas(128, 256, (c) => { c.fillStyle = a; c.fillRect(0, 0, 128, 256); c.fillStyle = b; for (const [y0, y1] of [[0, .13], [.2, .235], [.27, .305], [.88, 1]]) c.fillRect(0, 256 * (1 - y1), 128, 256 * (y1 - y0)); c.beginPath(); c.ellipse(64, 256 * .38, 40, 24, 0, 0, 7); c.fill(); for (let y = 0; y < 256; y += 4) for (let x = 0; x < 128; x += 5) { c.fillStyle = `rgba(40,25,15,${.05 + Math.random() * .07})`; c.fillRect(x + (y / 4 % 2) * 2.5, y, 1.4, 3); } });
    const m = new THREE.Mesh(g, phys({ map: knit, roughness: .92, side: THREE.DoubleSide, sheen: .5, sheenRoughness: .8, sheenColor: new THREE.Color('#fff6ea') })); m.castShadow = m.receiveShadow = true; hang(n, m, 'knit');
  });

  // The wave of foam that carries both of you out, and settles on the floor
  {
    const N = 420, m = R(new THREE.InstancedMesh(ball, foamM, N)), rnd = (i, k) => { const x = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return x - Math.floor(x); }; m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
    const b = Array.from({ length: N }, (_, i) => { const s = (i + rnd(i, 1)) / N, w = 1.5 + s * 3.4, u = (rnd(i, 2) - .5) * 2, z = lerp(-11, LAND[2] + 3.2, s), rest = z < -8.6 ? DRUM[1] - 2.1 : 0; return { s, x: DRUM[0] + u * w * (z < -8.6 ? .62 : 1), z, top: (z < -8.6 ? 1.5 : lerp(2.6, .7, (z + 8.6) / 8.6)) * (1 - u * u * .7) * rnd(i, 3), rest, r: .32 + rnd(i, 4) * .5, o: rnd(i, 5) * 6 }; }); let low = 0;
    up.push((dt, time) => { m.visible = S.dr === 4 && S.portK > .3; if (!m.visible) { low = 0; return; } low = S.out ? Math.min(1, low + dt * .16) : low; const f = S.foam * 1.15; b.forEach((p, i) => { const k = smooth((f - p.s) * 5) * lerp(1, p.rest ? 0 : .42, low) * (camera ? clamp((Math.hypot(camera.position.x - p.x, camera.position.y - p.rest - p.top, camera.position.z - p.z) - 1.2) / 1.6) : 1); /* never in front of your eyes */ O.position.set(p.x + Math.sin(time * .8 + p.o) * .04, p.rest + p.top * lerp(1, .12, low) + Math.sin(time * 5 + p.o) * .05 * (1 - low) - .05, p.z); O.scale.setScalar(Math.max(.0001, p.r * k)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; });
  }

  // Only draw the half you can see. The other one shows through the glass door and the open hatch
  if (camera) { // the pole a tray hangs from never fills your view
    const poles = [0, 1, 2, 3, 4, 5].map((i) => nodes['tray' + i]).filter(Boolean).map((n) => { const l = []; n.traverse((o) => { if (o.isMesh && /brass/.test(o.material.name)) l.push(o); }); return [n, l]; });
    up.push(() => { for (const [n, l] of poles) { const w = n.position, near = Math.hypot(camera.position.x - w.x, camera.position.z - w.z) < 1.5; for (const o of l) o.visible = !near; } });
    const own = { left: ['static_room', 'board', 'boat', 'toy0', 'toy1', 'toy2', 'hot', 'pump', 'soap0', 'soap1', 'soap2', 'soap3'], right: ['static_lroom', 'exit_door', 'lid', 'port', 'drum', 'stop', 'crank0', 'crank1', 'sock0', 'sock1', 'sock2', ...[0, 1, 2, 3, 4, 5].map((i) => 'tray' + i), ...[0, 1, 2, 3].map((i) => 'wheel' + i)] };
    const holes = [new THREE.Box3(new THREE.Vector3(-.6, -.2, 11), new THREE.Vector3(.6, 21, 17)), new THREE.Box3(new THREE.Vector3(-.8, 10, 4.4), new THREE.Vector3(.8, 14.4, 8.6))], f = new THREE.Frustum(), M = new THREE.Matrix4();
    up.push(() => { camera.updateMatrixWorld(); f.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const x = camera.position.x, open = Math.abs(x) < 1.2 || f.intersectsBox(holes[0]) || S.flapK > 0 && f.intersectsBox(holes[1]), l = open || x < 0, r = open || x > 0; left.visible = l; right.visible = r; for (const n of own.left) if (nodes[n]) nodes[n].visible = l; for (const n of own.right) if (nodes[n]) nodes[n].visible = r; });
  }
  return (dt, time) => { for (const f of up) f(dt, time); };
}
