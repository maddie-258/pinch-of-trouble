// Salt and pepper in flight. Every grain is traced against the physics world, bounces once or twice, and leaves little piles behind.
import * as THREE from 'three';
const N = 1500, G = 20, O = new THREE.Object3D();
export class Grains {
  constructor(scene, env, sim) {
    this.sim = sim; this.i = [0, 0]; this.acc = [0, 0];
    const mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, N); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = false; m.receiveShadow = true; O.scale.setScalar(0); O.updateMatrix(); for (let i = 0; i < N; i++) m.setMatrixAt(i, O.matrix); scene.add(m); return m; };
    this.mesh = [mk(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhysicalMaterial({ color: '#eaf7ff', roughness: .25, envMap: env, envMapIntensity: 1.5, emissive: '#9db8c6', emissiveIntensity: .25 })), mk(new THREE.IcosahedronGeometry(.6, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8, envMap: env }))];
    const c = new THREE.Color(); for (let i = 0; i < N; i++) this.mesh[1].setColorAt(i, c.setHSL(.055 + Math.random() * .03, .24, .05 + Math.random() ** 2 * .3));
    this.p = [0, 1].map(() => Array.from({ length: N }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, s: 0, rest: false, b: 0 })));
    // Soft dust that makes the jet readable from afar
    const t = document.createElement('canvas'); t.width = t.height = 64; const g = t.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,.55)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    this.tex = new THREE.CanvasTexture(t); this.puffs = Array.from({ length: 90 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return { s, life: 0, v: [0, 0, 0] }; }); this.pi = 0;
  }
  puff(pos, v, size, life, color, op = .4) { const p = this.puffs[this.pi = (this.pi + 1) % this.puffs.length]; p.life = p.max = life; p.v = v; p.size = size; p.op = op; p.s.position.set(...pos); p.s.material.color.set(color); p.s.visible = true; }
  burst(pos, kind, n = 60, speed = 4) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random() * 1.6 - .5; this.spawn(kind, pos, [Math.cos(a) * speed * Math.random(), u * speed + 2, Math.sin(a) * speed * Math.random()]); } }
  spawn(k, pos, v) { const q = this.p[k][this.i[k] = (this.i[k] + 1) % N]; q.life = 4 + Math.random() * 3; [q.x, q.y, q.z] = pos; [q.vx, q.vy, q.vz] = v; q.s = k ? .035 + Math.random() * .035 : .03 + Math.random() * .025; q.r = Math.random() * 6; q.rest = false; q.b = 0; }
  update(dt) {
    const R = this.sim.R, F = R.QueryFilterFlags.EXCLUDE_SENSORS, own = new Set(this.sim.players.map((p) => p.collider.handle));
    this.sim.players.forEach((p, k) => {
      if (p.spraying && p.dead <= 0) {
        this.acc[k] += dt * 190; const n = p.tipPos || p.nozzle, a = p.aim;
        while (this.acc[k] > 1) { this.acc[k]--; const s = 13 + Math.random() * 4, j = () => (Math.random() - .5) * 2.7; this.spawn(k, [n[0] + a[0] * .1, n[1] + a[1] * .1, n[2] + a[2] * .1], [a[0] * s + j(), a[1] * s + j() + 1, a[2] * s + j()]); }
        if (Math.random() < dt * 34) this.puff([n[0] + a[0] * .3, n[1] + a[1] * .3, n[2] + a[2] * .3], [a[0] * 7, a[1] * 7, a[2] * 7], 1.1, .5, k ? '#7a6456' : '#ffffff', k ? .3 : .26);
      }
      const m = this.mesh[k]; let dirty = false;
      for (let i = 0; i < N; i++) {
        const q = this.p[k][i]; if (q.life <= 0) continue; dirty = true; q.life -= dt;
        if (!q.rest) {
          q.vy -= G * dt; const l = Math.hypot(q.vx, q.vy, q.vz), step = l * dt;
          const h = l > .01 && this.sim.world.castRayAndGetNormal(new R.Ray({ x: q.x, y: q.y, z: q.z }, { x: q.vx / l, y: q.vy / l, z: q.vz / l }), step + .02, true, F, undefined, undefined, undefined, (c) => !own.has(c.handle));
          if (h) {
            const d = Math.max(0, h.timeOfImpact - .015) / l, nn = h.normal; q.x += q.vx * d; q.y += q.vy * d; q.z += q.vz * d;
            const vn = q.vx * nn.x + q.vy * nn.y + q.vz * nn.z; q.vx = (q.vx - 1.35 * vn * nn.x) * .5; q.vy = (q.vy - 1.35 * vn * nn.y) * .5; q.vz = (q.vz - 1.35 * vn * nn.z) * .5;
            if (++q.b > 2 || (nn.y > .7 && Math.abs(vn) < 1.6)) q.rest = nn.y > .5;
          } else { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += dt * 9; }
          if (q.y < -3) q.life = 0;
        }
        let s = q.s * Math.min(1, q.life * 1.5); if (this.eye) s *= Math.min(1, Math.max(.12, (Math.hypot(q.x - this.eye.x, q.y - this.eye.y, q.z - this.eye.z) - .3) / 1.6)); // seen from inside the shaker, near grains must not turn into boulders
        O.position.set(q.x, q.y, q.z); O.rotation.set(q.r, q.r * 1.7, 0); O.scale.setScalar(Math.max(0, s)); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
      }
      if (dirty) m.instanceMatrix.needsUpdate = true;
    });
    for (const p of this.puffs) if (p.life > 0) { p.life -= dt; const k = 1 - p.life / p.max; p.s.position.x += p.v[0] * dt; p.s.position.y += p.v[1] * dt; p.s.position.z += p.v[2] * dt; p.v = p.v.map((x) => x * (1 - 2.2 * dt)); p.s.scale.setScalar(p.size * (.35 + k)); p.s.material.opacity = p.op * (1 - k); if (p.life <= 0) p.s.visible = false; }
  }
}
