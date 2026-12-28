import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, SMAAEffect, SMAAPreset, VignetteEffect, BrightnessContrastEffect, HueSaturationEffect, DepthOfFieldEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { bakeMaterial } from './assets.js';
import { ShakerView } from './shaker.js';
import { Grains } from './grains.js';
import { Marker } from './marker.js';
import { clamp, lerp } from '../sim/vec.js';

const DAY = { dir: [.80, .36, .42], color: '#ffe6c2', power: 6, sky: 1.9 }; // matches tools/lighting.py; a room may bring its own sun
export const QUALITY = {
  low: { scale: .72, shadow: 1024, ao: false, bloom: false, smaa: false },
  medium: { scale: 1, shadow: 2048, ao: true, bloom: true, smaa: true, aoHalf: true },
  high: { scale: 1.5, shadow: 4096, ao: true, bloom: true, smaa: true, dof: true },
};

export class View {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    this.renderer.toneMapping = THREE.NoToneMapping; this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.info.autoReset = false;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(52, 1, .08, 220); this.camPos = new THREE.Vector3(); this.camAt = new THREE.Vector3(); this.dist = 5; this.shake = 0; this.time = 0; this.auto = 1; this.slow = 0; this.quality = 'medium'; this.nodes = {};
    addEventListener('resize', () => this.resize());
  }
  /** Show a room. The one before it leaves the scene and hands back its graphics memory; it can be shown again later. */
  setRoom(id, room, light = DAY) {
    const { gltf, lms, env, sky } = room, old = this.roomNow; if (old === room) return; if (old) this.leave(old);
    this.roomId = id; this.roomNow = room; this.env = env; this.scene.background = sky; this.scene.backgroundBlurriness = .02; this.scene.backgroundIntensity = light.sky; this.scene.add(gltf.scene);
    if (!room.nodes) this.prepare(room); this.nodes = room.nodes;
    this.sunDir = new THREE.Vector3(...light.dir).normalize(); if (this.sun) { this.sun.color.set(light.color); this.sun.intensity = light.power; } else this.light = light;
    if (!this.sun) this.setUp(env); else for (const s of this.shakers) s.root.traverse((o) => { if (o.material?.envMap) o.material.envMap = env; });
  }
  leave({ gltf, lms, env, sky }) {
    this.levelGroup?.removeFromParent(); this.scene.remove(gltf.scene); const seen = new Set();
    for (const root of [gltf.scene, this.levelGroup]) root?.traverse((o) => { if (!o.isMesh) return; seen.add(o.geometry); for (const m of [].concat(o.material)) { seen.add(m); for (const k in m) if (m[k]?.isTexture && m[k] !== env) seen.add(m[k]); } });
    for (const x of [...seen, ...Object.values(lms), sky]) x.dispose();
  }
  prepare(room) {
    const { gltf, lms, env } = room; room.nodes = {};
    const an = Math.min(8, this.renderer.capabilities.getMaxAnisotropy()), cache = new Map();
    for (const o of [...gltf.scene.children]) room.nodes[o.name] = o;
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return; let top = o; while (top.parent !== gltf.scene && top.parent) top = top.parent;
      const st = top.name.match(/^static_(\w+)/); o.castShadow = o.receiveShadow = true;
      const key = o.material.uuid + (st ? st[1] : ''); let m = cache.get(key);
      if (!m) {
        m = st && lms[st[1]] ? bakeMaterial(o.material, lms[st[1]], an) : o.material.clone(); m.envMap = env; m.envMapIntensity = 1;
        if (m.name === 'linen') { m.map = weave(); m.bumpMap = m.map; m.bumpScale = 2; m.color.multiplyScalar(1.12); }
        if (m.name === 'drape') { m.map = weave().clone(); m.map.repeat.set(26, 26); m.color.multiplyScalar(1.12); } // the same cloth, woven much finer
        if (m.map) m.map.anisotropy = an;
        if (/^glass/.test(m.name)) Object.assign(m, { transparent: true, opacity: .12, depthWrite: false, roughness: .02, side: THREE.DoubleSide });
        cache.set(key, m);
      }
      o.material = m; if (/^glass/.test(m.name)) { o.castShadow = false; o.renderOrder = 5; }
      if (st) { o.matrixAutoUpdate = false; o.updateMatrix(); }
    });
  }
  /** Everything that stays the same in every room. */
  setUp(env) {
    this.sun = new THREE.DirectionalLight(this.light.color, this.light.power); this.sun.castShadow = true; const c = this.sun.shadow.camera; c.left = c.bottom = -15; c.right = c.top = 15; c.near = 1; c.far = 110; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .03; this.sun.shadow.radius = 3; this.scene.add(this.sun, this.sun.target);
    // Soft contact shadow under each shaker: also tells you where you will land
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), d = g.createRadialGradient(64, 64, 4, 64, 64, 64); d.addColorStop(0, 'rgba(0,0,0,.75)'); d.addColorStop(.45, 'rgba(0,0,0,.42)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128);
    const bt = new THREE.CanvasTexture(cv); this.blobs = [0, 1].map(() => { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); this.scene.add(b); return b; });
    this.shakers = [0, 1].map((i) => { const s = new ShakerView(i, env); this.scene.add(s.root); return s; });
    this.sparkTex = bt; this.setQuality(this.quality);
  }
  /** Attach a running simulation. */
  attach(sim, levelView) {
    this.grains?.mesh.forEach((m) => this.scene.remove(m)); this.grains?.puffs.forEach((p) => this.scene.remove(p.s)); this.levelGroup && this.scene.remove(this.levelGroup);
    this.sim = sim; this.grains = new Grains(this.scene, this.env, sim);
    const real = this.scene; this.levelGroup = new THREE.Group(); real.add(this.levelGroup);
    this.levelUpdate = levelView({ scene: this.levelGroup, env: this.env, nodes: this.nodes, grains: this.grains, camera: this.camera, at: (i) => this.drawn?.[i] }, sim); this.ghost = new Set((sim.level.seeThrough || []).flatMap((n) => sim.movers[n].cols.map((c) => c.handle))); // parts you can see through never push the camera
    this.arts = sim.artifacts.map((a) => {
      const n = this.nodes['art_' + a.id], g = new THREE.Group(); if (n) { n.position.set(0, 0, 0); g.add(n); n.visible = true; n.updateWorldMatrix(true, true); n.position.sub(new THREE.Box3().setFromObject(n).getCenter(new THREE.Vector3())); }
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: '#ffd9a0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 })); halo.scale.setScalar(3); g.add(halo);
      g.position.set(...a.pos); this.levelGroup.add(g); return { a, g, halo, k: 1 };
    });
    this.levelGroup.add((this.marker = new Marker()).root); this.snapCam = true;
  }
  setQuality(q) {
    this.quality = q; const o = QUALITY[q]; if (!this.sun) return;
    this.sun.shadow.mapSize.set(o.shadow, o.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
    this.auto = 1; this.cap = undefined; this.lite = false; this.aoPass = this.dofPass = null; this.composer?.dispose(); const c = this.composer = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType }); c.addPass(new RenderPass(this.scene, this.camera));
    if (o.ao) { const a = new N8AOPostPass(this.scene, this.camera, 1, 1); Object.assign(a.configuration, { aoRadius: 1.3, distanceFalloff: .6, intensity: 2.6, halfRes: !!o.aoHalf, gammaCorrection: false, aoSamples: 12, denoiseSamples: 6 }); this.aoPass = a; c.addPass(a); }
    const fx = []; if (o.dof) { this.dof = new DepthOfFieldEffect(this.camera, { focusDistance: 5, focusRange: 9, bokehScale: 1.6, resolutionScale: .5 }); c.addPass(this.dofPass = new EffectPass(this.camera, this.dof)); } else this.dof = null;
    if (o.bloom) fx.push(new BloomEffect({ intensity: .35, luminanceThreshold: 1.6, luminanceSmoothing: .4, mipmapBlur: true, radius: .72 }));
    fx.push(new ToneMappingEffect({ mode: ToneMappingMode.AGX }), new BrightnessContrastEffect({ contrast: .17, brightness: .015 }), new HueSaturationEffect({ saturation: .2 }), new VignetteEffect({ darkness: .38, offset: .32 }));
    if (o.smaa) fx.push(new SMAAEffect({ preset: SMAAPreset.MEDIUM })); c.addPass(new EffectPass(this.camera, ...fx)); this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight; this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[this.quality].scale) * this.auto); this.renderer.setSize(w, h, false); this.composer?.setSize(w, h, false);
  }
  /** Lower the resolution quickly when the machine cannot keep up. Raise it rarely, and never back to a level that just failed. */
  adapt(dt) {
    if (dt > .09) return; this.avg = lerp(this.avg ?? dt, dt, .04); this.slow += dt; this.good = this.avg < 1 / 57 ? (this.good || 0) + dt : 0; if (this.slow < 1.8) return;
    if (this.avg > 1 / 48) {
      this.slow = this.good = 0; if (this.auto > .5) { this.cap = this.auto - .01; this.auto = Math.max(.5, this.auto * (this.avg > 1 / 32 ? .75 : .87)); this.resize(); }
      else if (!this.lite) { this.lite = true; if (this.aoPass) this.aoPass.enabled = false; if (this.dofPass) this.dofPass.enabled = false; } // last resort: drop the costliest finishing touches
    } else if (this.good > 25 && this.auto < 1 && this.auto * 1.1 < (this.cap ?? 9)) { this.slow = this.good = 0; this.auto = Math.min(1, this.auto * 1.1); this.resize(); }
  }
  /** Prepare every material, texture and shadow while the loading bar is still up, so nothing stops to load in the middle of a jump. */
  async warm() {
    const was = []; this.scene.traverse((o) => { if (o.isMesh || o.isSprite || o.isGroup) { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } });
    try { this.renderer.setRenderTarget(this.composer.inputBuffer); await this.renderer.compileAsync(this.scene, this.camera); this.renderer.setRenderTarget(null); this.render(); } finally { for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } }
  }

  follow(dt, target, yaw, pitch, first = false) {
    // C switches views: glide between "from behind" (0) and "through the shaker's eyes" (1)
    this.eye = clamp((this.eye ?? +first) + (first ? dt : -dt) * 5.5); const own = this.shakers[this.own]; if (this.stand) this.stand.visible = false;
    if (this.eye < 1) this.behind(dt, target, yaw, pitch); if (this.eye <= 0) return this.lens(52);
    const cp = Math.cos(pitch), d = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp], p = this.sim.players[this.own], k = this.eye * this.eye * (3 - 2 * this.eye), sp = Math.hypot(p.vel[0], p.vel[2]);
    this.bobT = (this.bobT || 0) + dt * sp * 2.6; this.bob = lerp(this.bob || 0, p.grounded ? Math.min(1, sp / 5) * .022 : 0, ease(dt, 9)); this.eyeY = this.eyeY === undefined || this.eye < 1 || Math.abs(target[1] - this.eyeY) > 1.5 ? target[1] : lerp(this.eyeY, target[1], ease(dt, 24));
    this.shake = this.eye === 1 ? Math.max(0, this.shake - dt * 2.2) : this.shake; const s = this.shake * this.shake * .1, e = [target[0] + Math.sin(this.time * 61) * s, this.eyeY + .3 + Math.abs(Math.sin(this.bobT)) * this.bob + Math.sin(this.time * 53) * s, target[2]];
    if (this.eye === 1) { this.camera.position.set(...e); this.camAt.set(target[0], target[1] + .62, target[2]); this.dist = 1.2; this.snapCam = false; } else { this.camera.position.lerp(tmp.set(...e), k); }
    this.camera.lookAt(tmp.copy(this.camera.position).add(aim.set(...d).multiplyScalar(4).lerp(tmp2.copy(this.camAt).sub(this.camera.position), 1 - k))); this.lens(lerp(52, 74, k));
    if (own && this.camera.position.distanceTo(tmp.set(...target)) < 1.25) { // hide our own glass, but keep its shadow on the ground
      own.root.visible = false; if (!this.stand) { this.stand = new THREE.Mesh(new THREE.CylinderGeometry(.24, .34, 1.05, 24), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.stand.castShadow = true; this.scene.add(this.stand); } this.stand.visible = p.alive; this.stand.position.set(...target); this.stand.quaternion.set(...p.rot);
    }
    if (this.dof) this.dof.cocMaterial.focusDistance = lerp(this.dof.cocMaterial.focusDistance, 6, k);
  }
  lens(fov) { if (Math.abs(this.camera.fov - fov) > .01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); } }
  behind(dt, target, yaw, pitch) {
    const cp = Math.cos(pitch), dir = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp], at = [target[0], target[1] + .62, target[2]];
    const R = this.sim.R, f = R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS, own = new Set([...this.sim.players.map((p) => p.collider.handle), ...this.ghost]);
    const reach = (o, d, max) => this.sim.world.castShape({ x: o[0], y: o[1], z: o[2] }, { x: 0, y: 0, z: 0, w: 1 }, { x: d[0], y: d[1], z: d[2] }, this.ball ??= new R.Ball(.2), 0, max, true, f, undefined, undefined, undefined, (c) => !own.has(c.handle))?.time_of_impact ?? max;
    const back = dir.map((x) => -x); const far = this.sim.level.closer?.(this.sim.players[this.own ?? 0]) ?? 5.3; let want = reach(at, back, far), lift = 0;
    // Squeezed against a wall: swing up over the shaker, along a line with nothing in the way
    if (want < 2.8) { let best = want; for (const h of [2, 4, 7, 12]) { const v = [back[0] * 4.5, back[1] * 4.5 + h, back[2] * 4.5], n = Math.hypot(...v), w = reach(at, v.map((x) => x / n), 4.8); if (w > best + .5) { best = w; want = 4.5 * w / n; lift = h * w / n; } if (best > 3.4) break; } }
    want = Math.max(.3, want); this.lift = lerp(this.lift ?? 0, lift, ease(dt, 7)); this.dist = want < this.dist ? lerp(this.dist, want, ease(dt, 22)) : lerp(this.dist, want, ease(dt, 3.5));
    const a = this.camAt, t = new THREE.Vector3(...at); if (this.snapCam || a.distanceTo(t) > 8) { a.copy(t); this.snapCam = false; } else { a.x = lerp(a.x, t.x, ease(dt, 20)); a.z = lerp(a.z, t.z, ease(dt, 20)); a.y = lerp(a.y, t.y, ease(dt, 9)); }
    this.camPos.set(a.x - dir[0] * this.dist, a.y - dir[1] * this.dist + this.lift, a.z - dir[2] * this.dist); this.shake = Math.max(0, this.shake - dt * 2.2); const s = this.shake * this.shake * .22;
    this.camera.position.set(this.camPos.x + Math.sin(this.time * 61) * s, this.camPos.y + Math.sin(this.time * 53) * s, this.camPos.z); this.camera.lookAt(a);
    const near = Math.hypot(this.dist, this.lift); if (near < 1.25 && this.shakers[this.own]) this.shakers[this.own].root.visible = false; // never look out through your own lid
    if (this.dof) this.dof.cocMaterial.focusDistance = near;
  }

  /** @param alpha how far we are between two physics steps */
  update(dt, game, alpha) {
    this.time += dt; const sim = this.sim;
    // Everything is drawn from the same instant between two physics steps, turned as well as moved, so nothing shakes against what it stands on
    const between = (a, b) => { const p = b.pos, q = b.rot; if (!a || Math.hypot(p[0] - a.p[0], p[1] - a.p[1], p[2] - a.p[2]) > 2) return { p, q }; q0.set(...a.q).slerp(q1.set(...q), alpha); return { p: [0, 1, 2].map((k) => lerp(a.p[k], p[k], alpha)), q: [q0.x, q0.y, q0.z, q0.w] }; };
    for (const n in sim.movers) { const o = this.nodes[n]; if (o) { const t = between(game?.prevMovers?.[n], sim.movers[n]); o.position.set(...t.p); o.quaternion.set(...t.q); } }
    if (this.nodes.sink_board) this.nodes.sink_board.visible = sim.S.boardOut > .01;
    sim.props.forEach((p, i) => { const o = this.nodes[p.name]; if (!o) return; const t = between(game?.prevProps?.[i], p); o.position.set(...t.p); o.quaternion.set(...t.q); });
    this.drawn = sim.players.map((p, i) => {
      const { p: pos, q } = between(game?.prev?.[i], p);
      this.shakers[i].update(dt, p, pos, q, this.time);
      const R = sim.R, h = sim.world.castRay(new R.Ray({ x: pos[0], y: pos[1], z: pos[2] }, { x: 0, y: -1, z: 0 }), 12, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, p.body), bl = this.blobs[i];
      bl.visible = !!h && p.dead <= 0; if (h) { bl.position.set(pos[0], pos[1] - h.timeOfImpact + .02, pos[2]); const k = clamp(1 - (h.timeOfImpact - .5) / 9); bl.material.opacity = .35 + .45 * k; bl.scale.setScalar(.75 + .25 * k); }
      return pos;
    });
    for (const x of this.arts) { const got = sim.S['art_' + x.a.id]; x.k = clamp(x.k + (got ? -dt * 2 : dt * 2)); x.g.visible = x.k > 0; x.g.scale.setScalar(x.k + (got ? (1 - x.k) * 1.4 * x.k : 0)); x.g.rotation.y = this.time * .8; x.g.position.y = x.a.pos[1] + Math.sin(this.time * 2) * .08 + (1 - x.k) * 1.2; x.halo.material.opacity = .4 + Math.sin(this.time * 3) * .12; }
    this.levelUpdate(dt, this.time); { const t = this.goTo, f = this.drawn[this.own ?? 0]; this.marker.update(dt, this.time, t, t ? Math.hypot(t[0] - f[0], t[2] - f[2]) : 0, this.camera.position); }
    const inside = this.eye > .5 && sim.players[this.own]; this.grains.eye = inside ? this.camera.position : null; if (inside) { const w = this.drawn[this.own], a = inside.aim; inside.tipPos = [w[0] + a[0] * .5, w[1] + .02 + a[1] * .5, w[2] + a[2] * .5]; }
    this.grains.update(dt);
  }
  render() {
    const f = this.camAt; this.sun.target.position.copy(f); this.sun.position.copy(f).addScaledVector(this.sunDir, 60);
    // Snap the shadow camera to whole texels so edges do not crawl
    const t = 30 / this.sun.shadow.mapSize.x; for (const k of ['x', 'y', 'z']) { const s = Math.round(this.sun.target.position[k] / t) * t - this.sun.target.position[k]; this.sun.target.position[k] += s; this.sun.position[k] += s; }
    this.renderer.info.reset(); this.composer.render();
  }
  /** Where a world point lands on screen, clamped to the edges. */
  project(p) { const v = tmp.set(...p).project(this.camera), behind = v.z > 1; let x = v.x, y = v.y; if (behind) { x = -x; y = -y; } const off = behind || Math.abs(x) > .92 || Math.abs(y) > .86; if (off) { const m = Math.max(Math.abs(x) / .92, Math.abs(y) / .86, .001); x /= m; y /= m; } return { x: (x * .5 + .5) * innerWidth, y: (-y * .5 + .5) * innerHeight, off, a: Math.atan2(-y, x) }; }
}
const ease = (dt, k) => 1 - Math.exp(-k * dt); // same feel at any frame rate
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), aim = new THREE.Vector3(); let _h; const haloTex = () => { if (_h) return _h; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, 'rgba(255,255,255,.7)'); d.addColorStop(.3, 'rgba(255,255,255,.18)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); return (_h = new THREE.CanvasTexture(c)); };

let _w; const weave = () => { // chunky woven wool, for the rug
  if (_w) return _w; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#8d867a'; g.fillRect(0, 0, n, n);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const l = 78 + Math.random() * 18, v = (x + y) % 2; g.save(); g.translate(x * 16 + 8, y * 16 + 8); if (v) g.rotate(Math.PI / 2); for (let k = -3; k <= 3; k++) { g.fillStyle = `hsl(38 14% ${l - k * k * 1.6 + Math.random() * 5}%)`; g.fillRect(-8.5, k * 2, 17, 1.8); } g.restore(); }
  _w = new THREE.CanvasTexture(c); _w.wrapS = _w.wrapT = THREE.RepeatWrapping; _w.repeat.set(4, 4); _w.colorSpace = THREE.SRGBColorSpace; return _w;
};
