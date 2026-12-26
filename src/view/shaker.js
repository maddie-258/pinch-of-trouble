// The two heroes. Modelled in code so they can blink, squash, waddle and pull faces.
import * as THREE from 'three';
const V = (r, y) => new THREE.Vector2(r, y);
const canvasTex = (s, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = c.height = s; draw(c.getContext('2d'), s); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

function grainTexture(pepper) {
  return canvasTex(256, (g, s) => {
    g.fillStyle = pepper ? '#1c1613' : '#e9e6df'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 5200; i++) {
      const l = pepper ? 12 + Math.random() ** 3 * 62 : 78 + Math.random() * 22, r = 1 + Math.random() * 2.6;
      g.fillStyle = pepper ? `hsl(${22 + Math.random() * 16} ${16 + Math.random() * 22}% ${l}%)` : `hsl(${34 + Math.random() * 20} 9% ${l}%)`;
      g.save(); g.translate(Math.random() * s, Math.random() * s); g.rotate(Math.random() * 3); g.fillRect(-r / 2, -r / 2, r, r); g.restore();
    }
  });
}
const blushTex = () => canvasTex(64, (g, s) => { const d = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); d.addColorStop(0, 'rgba(255,120,120,.85)'); d.addColorStop(.5, 'rgba(255,120,120,.42)'); d.addColorStop(1, 'rgba(255,120,120,0)'); g.fillStyle = d; g.fillRect(0, 0, s, s); });

const SKIN = [
  { body: '#f3efe6', cap: '#dfe2e6', capRough: .16, iris: '#4a3426', mouth: '#7a4036' },
  { body: '#2a2d33', cap: '#d9a85a', capRough: .2, iris: '#6b3f22', mouth: '#f0b7a8' },
];
export const FINISHES = { classic: null, elephant: ['#d9b8a0', '#7a4a33'], watch: ['#c9d3d6', '#3a5560'], goblet: ['#f0d9a4', '#5b3a63'] };

export class ShakerView {
  constructor(index, env) {
    const pep = index === 1, K = SKIN[index]; this.index = index; this.root = new THREE.Group(); this.squash = new THREE.Group(); this.root.add(this.squash);
    const phys = (o) => new THREE.MeshPhysicalMaterial({ envMap: env, ...o }), g = this.squash, add = (geo, mat, x = 0, y = 0, z = 0, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    this.bodyMat = phys({ color: K.body, roughness: .22, clearcoat: 1, clearcoatRoughness: .05, sheen: .15 });
    const cap = phys({ color: K.cap, metalness: 1, roughness: K.capRough }), dark = phys({ color: '#050506', roughness: .9 });
    // Ceramic body sitting on a clear glass base you can see the grains through
    add(new THREE.LatheGeometry([V(0, -.27), V(.36, -.27), V(.375, -.25), V(.385, -.12), V(.38, .02), V(.35, .16), V(.31, .25), V(.295, .29), V(.29, .31), V(0, .31)], 56), this.bodyMat);
    add(new THREE.LatheGeometry([V(0, -.5), V(.25, -.5), V(.3, -.47), V(.33, -.4), V(.345, -.27), V(0, -.27)], 40), phys({ map: grainTexture(pep), roughness: .95, bumpMap: null }));
    const glass = add(new THREE.LatheGeometry([V(.0, -.53), V(.27, -.53), V(.33, -.5), V(.365, -.42), V(.376, -.26)], 48), phys({ color: '#ffffff', transparent: true, opacity: .2, roughness: .02, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); glass.castShadow = false;
    // Metal cap with a rolled rim and the letter picked out in holes
    add(new THREE.LatheGeometry([V(.29, .29), V(.335, .295), V(.345, .315), V(.335, .335), V(.31, .345), V(.305, .4), V(.285, .455), V(.23, .5), V(.13, .528), V(0, .535)], 56), cap);
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = add(new THREE.CapsuleGeometry(.008, .035, 3, 6), cap, Math.cos(a) * .309, .372, Math.sin(a) * .309); r.castShadow = false; }
    const S = [[-1, 1.6], [0, 2], [1, 1.6], [-1, .8], [0, 0], [1, -.8], [-1, -1.6], [0, -2], [1, -1.6]], P = [[-1, -2], [-1, -1], [-1, 0], [-1, 1], [-1, 2], [0, 2], [1, 1.5], [1, .6], [0, 0]];
    for (const [x, z] of pep ? P : S) { const X = x * .062, Z = -z * .052, h = .537 - (X * X + Z * Z) * 1.25; const d = add(new THREE.CylinderGeometry(.018, .018, .01, 12), dark, X, h, Z); d.castShadow = false; }
    // Face
    this.eyes = []; this.lids = [];
    const black = phys({ color: '#0b0706', roughness: .06, clearcoat: 1, clearcoatRoughness: .02 }), iris = phys({ color: K.iris, roughness: .2, clearcoat: 1 }), hi = new THREE.MeshBasicMaterial({ color: '#ffffff' }), scl = phys({ color: '#fffdf8', roughness: .1, clearcoat: 1 });
    this.face = new THREE.Group(); g.add(this.face);
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); const a = s * .36; e.position.set(Math.sin(a) * .345, .06, Math.cos(a) * .345); e.rotation.y = a; this.face.add(e);
      const white = add(new THREE.SphereGeometry(.098, 28, 20), scl, 0, 0, 0, e); white.scale.set(1, 1.16, .5); white.castShadow = false;
      const p = new THREE.Group(); e.add(p);
      const ir = add(new THREE.SphereGeometry(.078, 24, 18), iris, 0, -.004, .024, p); ir.scale.set(1, 1.14, .42); ir.castShadow = false;
      const pu = add(new THREE.SphereGeometry(.063, 24, 18), black, 0, -.004, .033, p); pu.scale.set(1, 1.14, .45); pu.castShadow = false;
      add(new THREE.SphereGeometry(.021, 12, 10), hi, .022, .034, .062, p).castShadow = false; add(new THREE.SphereGeometry(.0105, 10, 8), hi, -.022, -.03, .063, p).castShadow = false;
      this.eyes.push({ e, p });
      const b = add(new THREE.PlaneGeometry(.15, .1), new THREE.MeshBasicMaterial({ map: blushTex.t ??= blushTex(), transparent: true, depthWrite: false, opacity: pep ? .75 : .8, polygonOffset: true, polygonOffsetFactor: -2 }), Math.sin(s * .74) * .388, -.075, Math.cos(s * .74) * .388, this.face); b.rotation.y = s * .74; b.castShadow = b.receiveShadow = false;
      const br = add(new THREE.CapsuleGeometry(.011, .06, 4, 8), phys({ color: pep ? '#0c0c0e' : '#8a7563', roughness: .6 }), Math.sin(a) * .345, .2, Math.cos(a) * .345, this.face); br.rotation.set(0, a, Math.PI / 2 + s * .18, 'YXZ'); br.castShadow = false; (this.brows ??= []).push(br);
    }
    const mm = phys({ color: K.mouth, roughness: .35, clearcoat: .6 });
    this.smile = add(new THREE.TorusGeometry(.042, .0105, 10, 24, Math.PI), mm, 0, -.045, .388, this.face); this.smile.rotation.z = Math.PI; this.smile.castShadow = false;
    this.oh = add(new THREE.SphereGeometry(.034, 18, 14), phys({ color: '#5a201c', roughness: .5 }), 0, -.075, .378, this.face); this.oh.scale.set(.9, 1.15, .4); this.oh.visible = false; this.oh.castShadow = false;
    // Hands and feet are little beads of the same ceramic
    this.feet = [-1, 1].map((s) => { const f = add(new THREE.SphereGeometry(.105, 22, 16), this.bodyMat, s * .15, -.5, .06, this.root); f.scale.set(.95, .6, 1.3); return f; });
    this.hands = [-1, 1].map((s) => add(new THREE.SphereGeometry(.072, 20, 14), this.bodyMat, s * .42, -.06, .08));
    this.t = Math.random() * 9; this.blink = 2; this.sy = 1; this.vy = 0; this.walk = 0; this.look = [0, 0]; this.pop = 0;
  }
  setFinish(name) { const f = FINISHES[name]; this.bodyMat.color.set(f ? f[this.index] : SKIN[this.index].body); }
  bump(v) { this.vy += v; }

  update(dt, p, pos, quat, time) {
    this.t += dt; const alive = p.dead <= 0;
    this.pop += ((alive ? 1 : 0) - this.pop) * Math.min(1, dt * 14); this.root.visible = this.pop > .02; this.root.scale.setScalar(this.pop);
    this.root.position.set(...pos); this.root.quaternion.set(...quat);
    const v = p.vel, sp = Math.hypot(v[0], v[2]), moving = p.grounded && sp > .6;
    // Squash and stretch on a real spring
    const want = p.grounded ? 1 + Math.sin(this.t * 2.3) * .008 : 1 + Math.min(.12, Math.abs(v[1]) * .009) * (v[1] > 0 ? 1 : .6);
    for (let n = Math.ceil(dt * 120), h = dt / n; n > 0; n--) { this.vy += ((want - this.sy) * 320 - this.vy * 15) * h; this.sy = Math.max(.72, Math.min(1.25, this.sy + this.vy * h)); }
    const k = 1 / Math.sqrt(this.sy); this.squash.scale.set(k, this.sy, k); this.squash.position.y = (this.sy - 1) * .5;
    this.walk += dt * sp * 3.4; const w = moving ? Math.min(1, sp / 4) : 0;
    this.squash.rotation.z = Math.sin(this.walk) * .085 * w; if (p.spraying) { this.squash.rotation.x = Math.sin(this.t * 46) * .02 - .06; } else this.squash.rotation.x *= .8;
    this.feet.forEach((f, i) => { const a = this.walk + i * Math.PI; f.position.z = .06 + Math.cos(a) * .15 * w; f.position.y = -.5 + Math.max(0, Math.sin(a)) * .12 * w + (p.grounded ? 0 : -.05); f.rotation.x = p.grounded ? 0 : .5; });
    const carry = p.held || p.using, wave = p.emoteT > 0;
    this.hands.forEach((h, i) => { const s = i ? 1 : -1, up = p.boosted > 0 || (!p.grounded && v[1] < -2) ? .3 : 0, a = Math.sin(this.walk + i * Math.PI) * .1 * w;
      const tx = carry ? s * .26 : s * (.42 - (up ? .03 : 0)), ty = carry ? .0 : wave ? .22 + Math.sin(this.t * 17 + i) * .09 : -.07 + up + Math.sin(this.t * 2 + i) * .008, tz = carry ? .38 : .08 + a;
      const q = Math.min(1, dt * 15); h.position.x += (tx - h.position.x) * q; h.position.y += (ty - h.position.y) * q; h.position.z += (tz - h.position.z) * q; });
    // Eyes: blink, glance, squeeze shut when hurt
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.4 + Math.random() * 3.6;
    const shut = p.tumble > 0 ? .12 : this.blink < 0 ? Math.max(.08, Math.abs(this.blink + .065) / .065) : wave ? .35 : 1;
    if (Math.random() < dt * .5) this.look = [(Math.random() - .5) * .036, (Math.random() - .5) * .026];
    const wide = p.boosted > 0 || v[1] < -9 ? 1.16 : 1;
    this.eyes.forEach(({ e, p: q }) => { e.scale.set(wide, shut * wide, 1); q.position.x += (this.look[0] - q.position.x) * .2; q.position.y += (this.look[1] - q.position.y) * .2; });
    this.brows.forEach((b) => { b.position.y = .2 + (wide > 1 ? .035 : 0) + (p.spraying ? -.018 : 0); });
    const o = p.boosted > 0 || p.spraying || v[1] < -9 || p.tumble > 0; this.oh.visible = o; this.smile.visible = !o; const sm = wave ? 1.4 : 1; this.smile.scale.set(sm, sm, 1);
    this.root.children.forEach((c) => { c.visible = p.invuln > 0 && p.local ? Math.floor(this.t * 16) % 3 > 0 : true; });
  }
}
