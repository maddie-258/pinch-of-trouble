// The two heroes: tapered blue glass, their own salt or pepper sloshing inside, a grey screw cap and a drawn-on face. No arms, no legs.
import * as THREE from 'three';
const BOT = -.55, NECK = .2, LEVEL = .075, INK = '#33343c';
const canvasTex = (s, draw) => { const c = document.createElement('canvas'); c.width = c.height = s; draw(c.getContext('2d'), s); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const grainTexture = (pepper) => canvasTex(512, (g, s) => {
  g.fillStyle = pepper ? '#83644c' : '#eaf7ff'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) {
    const r = 2 + Math.random() * 5, k = Math.random();
    g.fillStyle = pepper ? `hsl(${25 + Math.random() * 9} ${24 + Math.random() * 14}% ${k < .14 ? 18 + Math.random() * 9 : 36 + Math.random() * 24}%)` : `hsl(${196 + Math.random() * 14} ${20 + Math.random() * 40}% ${k < .12 ? 82 : 92 + Math.random() * 8}%)`;
    g.save(); g.translate(Math.random() * s, Math.random() * s); g.rotate(Math.random() * 3); pepper ? (g.beginPath(), g.ellipse(0, 0, r * .6, r * .42, 0, 0, 7), g.fill()) : g.fillRect(-r / 2, -r / 2, r, r); g.restore();
  }
});

/** Stack rounded-square rings [y, half width, squareness] into a smooth closed skin. */
function loft(rows, seg = 64) {
  const P = [], U = [], I = [], m = seg + 1;
  rows.forEach(([y, w, n]) => { for (let i = 0; i <= seg; i++) { const a = (i % seg) / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = w / (Math.abs(c) ** n + Math.abs(s) ** n) ** (1 / n), flat = w < wide(y) - .058; P.push(r * c, y, r * s); U.push(...flat ? [r * c * 1.5, r * s * 1.5] : [i / seg * 3, y * 1.5]); } });
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < seg; i++) { const a = k * m + i, b = a + 1, c = a + m, d = b + m; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let k = 0; k < rows.length; k++) { a.fromBufferAttribute(N, k * m).add(b.fromBufferAttribute(N, k * m + seg)).normalize(); N.setXYZ(k * m, a.x, a.y, a.z); N.setXYZ(k * m + seg, a.x, a.y, a.z); } // hide the seam
  return g;
}
const E = 1e-4, wide = (y) => { const t = (y - BOT) / (NECK - BOT); return .345 + (.235 - .345) * t; }, sq = (y) => 4.6 - 1.9 * Math.max(0, (y - BOT) / (NECK - BOT)); // the taper of the glass
const wall = (from, to, inset, n = 7) => Array.from({ length: n }, (_, i) => { const y = from + (to - from) * i / (n - 1); return [y, wide(y) - inset, sq(y)]; });
const LEAN = Math.atan((.345 - .235) / (NECK - BOT));

/** A squeezed-shut eye: two tapered pen strokes meeting in a point. */
function chevron() {
  const s = new THREE.Shape(); s.moveTo(.052, 0); s.quadraticCurveTo(-.01, .016, -.062, .062); s.quadraticCurveTo(-.03, .02, .008, .001); s.quadraticCurveTo(-.03, -.018, -.062, -.062); s.quadraticCurveTo(-.01, -.018, .052, 0);
  return new THREE.ExtrudeGeometry(s, { depth: .004, bevelEnabled: true, bevelSize: .005, bevelThickness: .004, bevelSegments: 3, curveSegments: 10 });
}

const CAP = '#b4c0dc';
/** Found artifacts unlock a different cap: [salt, pepper]. */
export const FINISHES = { classic: null, elephant: ['#d99a78', '#b06a4c'], watch: ['#8fb0bd', '#4f6f7c'], goblet: ['#efc978', '#c9973f'], compass: ['#9fc0a4', '#4e7a63'], shell: ['#f3c4b4', '#c77f8c'], camera: ['#c3b3d6', '#6a5a86'] };

export class ShakerView {
  constructor(index, env) {
    const pep = index === 1; this.index = index; this.root = new THREE.Group(); this.squash = new THREE.Group(); this.root.add(this.squash);
    const phys = (o) => new THREE.MeshPhysicalMaterial({ envMap: env, ...o }), g = this.squash;
    const add = (geo, mat, x = 0, y = 0, z = 0, parent = g, shadow = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };

    // Salt or pepper. The surface stays level and sloshes as they move
    this.slosh = { value: new THREE.Vector2() };
    const fill = phys({ map: grainTexture(pep), roughness: .85, emissive: pep ? '#000000' : '#dff3ff', emissiveIntensity: .16 }); fill.onBeforeCompile = (s) => {
      s.uniforms.slosh = this.slosh; s.vertexShader = 'uniform vec2 slosh;\n' + s.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nif (objectNormal.y > .8) objectNormal = normalize(vec3(-slosh.x, 1., -slosh.y));`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat top = smoothstep(${(BOT + .1).toFixed(3)}, ${LEVEL.toFixed(3)}, position.y); transformed.y += top * dot(slosh, position.xz);`);
    };
    const F = BOT + .085, top = wide(LEVEL) - .046;
    add(loft([[F, E, 4], [F, wide(F) - .09, 4], [F + .012, wide(F) - .06, 4.4], ...wall(F + .045, LEVEL - .012, .046), [LEVEL, top - .012, 3.2], [LEVEL + .004, top * .6, 3], [LEVEL + .006, E, 3]]), fill, 0, 0, 0, g, true);

    // Thick glass: clear when you look straight in, deep blue where you look along the wall
    const glass = phys({ color: '#74c4ff', transparent: true, depthWrite: false, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: .9, emissive: '#2f9be8', emissiveIntensity: .32 });
    glass.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 1.15); diffuseColor.a = clamp(mix(.05, .96, rim) + max(0., dot(outgoingLight, vec3(.33)) - .9) * .35, 0., 1.);\n#include <opaque_fragment>'); };
    const shell = add(loft([[BOT, E, 4], [BOT, .27, 4], [BOT + .008, .305, 4.2], [BOT + .03, .332, 4.5], ...wall(BOT + .065, NECK, 0, 9), [NECK + .02, .222, 2.4]]), glass); shell.renderOrder = 3;
    // The heavy glass foot, and the empty glass above the grains
    const slab = phys({ color: '#74c4ff', emissive: '#2f9be8', emissiveIntensity: .25, transparent: true, opacity: .85, roughness: .06, clearcoat: 1 }); add(loft([[BOT + .006, E, 4], [BOT + .006, .27, 4], [BOT + .03, .318, 4.4], [F - .012, wide(F) - .016, 4.4], [F - .004, wide(F) - .06, 4.4], [F - .004, E, 4]]), slab).renderOrder = 1;
    const back = glass.clone(); back.onBeforeCompile = () => {}; back.side = THREE.BackSide; back.opacity = .62; add(shell.geometry, back).renderOrder = 2;

    // Screw cap: two fat rolled rings and a dome with oval holes
    this.capMat = phys({ color: CAP, metalness: .82, roughness: .3, clearcoat: .5, clearcoatRoughness: .25 });
    const pts = [[.2, .175], [.245, .176]]; for (const [y, r] of [[.216, .252], [.296, .262]]) for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; pts.push([r + Math.cos(a) * .034, y + Math.sin(a) * .04]); }
    pts.push([.236, .34], [.233, .4], [.224, .445], [.203, .488], [.168, .52], [.115, .541], [.055, .549], [0, .551]);
    add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 64), this.capMat, 0, 0, 0, g, true);
    const hole = phys({ color: '#4b4e5c', roughness: .9, metalness: 0 }), H = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * 6.283) * .098, Math.sin(i / 6 * 6.283) * .098])];
    for (const [x, z] of H) { const r = Math.hypot(x, z), h = add(new THREE.SphereGeometry(.021, 16, 10), hole, x, .5505 - r * r * .95, z); h.scale.set(1.35, .14, .85); h.rotation.order = 'YXZ'; h.rotation.y = -Math.atan2(z, x); h.rotation.z = -r * 1.9; }

    // The face is drawn on the front of the glass, in ink
    const ink = phys({ color: INK, roughness: .4, clearcoat: .5, envMapIntensity: .45 }), hi = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.face = new THREE.Group(); g.add(this.face); const Y = -.045; this.face.position.set(0, Y, wide(Y) + .001); this.face.rotation.x = -LEAN; const f = (geo, mat, x, y, z = 0, parent = this.face) => { const m = add(geo, mat, x, y, z, parent); m.renderOrder = 4; return m; };
    this.eyes = [-1, 1].map((s) => {
      const e = new THREE.Group(); e.position.set(s * .118, 0, 0); this.face.add(e);
      const open = new THREE.Group(); e.add(open); f(new THREE.SphereGeometry(.047, 28, 20), ink, 0, 0, 0, open).scale.set(1, 1.28, .3);
      const g1 = f(new THREE.SphereGeometry(.0155, 14, 10), hi, .014, .024, .0125, open), g2 = f(new THREE.SphereGeometry(.0075, 10, 8), hi, -.015, -.02, .0125, open); g1.scale.z = g2.scale.z = .35;
      const shut = f(chevron(), ink, 0, 0, 0, e); shut.scale.x = -s; shut.material = ink.clone(); shut.material.side = THREE.DoubleSide; shut.visible = false; return { e, open, shut };
    });
    this.brows = [-1, 1].map((s) => { const b = f(new THREE.CapsuleGeometry(.0105, .042, 5, 10), ink, s * .118, .135, .001); b.scale.z = .55; b.rotation.z = Math.PI / 2 - s * .22; return b; });
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.036, .01, 0), new THREE.Vector3(0, -.03, .002), new THREE.Vector3(.036, .01, 0)); this.smile = f(new THREE.TubeGeometry(curve, 18, .0088, 8), ink, 0, -.062); this.smile.scale.z = .6;
    for (const s of [-1, 1]) f(new THREE.SphereGeometry(.0088, 10, 8), ink, s * .036, .01, 0, this.smile);
    this.oh = f(new THREE.SphereGeometry(.027, 20, 14), ink, 0, -.066); this.oh.scale.z = .3; this.oh.visible = false;

    this.t = Math.random() * 9; this.blink = 2; this.sy = 1; this.vy = 0; this.walk = 0; this.pop = 0; this.tip = 0; this.look = [0, 0]; this.sl = [0, 0]; this.slv = [0, 0]; this.lastV = [0, 0, 0]; this.cap = new THREE.Vector3();
  }
  setFinish(name) { const f = FINISHES[name]; this.capMat.color.set(f ? f[this.index] : CAP); }
  bump(v) { this.vy += v; }

  update(dt, p, pos, quat) {
    this.t += dt; const alive = p.dead <= 0, sq = this.squash;
    this.pop += ((alive ? 1 : 0) - this.pop) * Math.min(1, dt * 14); this.root.visible = this.pop > .02; this.root.scale.setScalar(this.pop);
    this.root.position.set(...pos); this.root.quaternion.set(...quat);
    const v = p.vel, sp = Math.hypot(v[0], v[2]), moving = p.grounded && sp > .6, wave = p.emoteT > 0;
    // Squash and stretch on a real spring
    const want = p.grounded ? 1 + Math.sin(this.t * 2.3) * .008 : 1 + Math.min(.12, Math.abs(v[1]) * .009) * (v[1] > 0 ? 1 : .6), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) { this.vy += ((want - this.sy) * 320 - this.vy * 15) * h; this.sy = Math.max(.72, Math.min(1.25, this.sy + this.vy * h)); }
    const k = 1 / Math.sqrt(this.sy); sq.scale.set(k, this.sy, k);
    // With no feet they waddle: rock onto one edge, swing round, rock onto the other
    this.walk += dt * sp * 2.6; const w = moving ? Math.min(1, sp / 4) : 0, s = Math.sin(this.walk), q = Math.min(1, dt * 14);
    const roll = wave ? Math.sin(this.t * 13) * .24 : s * .15 * w; sq.rotation.z += (roll - sq.rotation.z) * q; sq.rotation.y += (Math.cos(this.walk) * .16 * w - sq.rotation.y) * q;
    // Spraying: tip over and shake it out, further when aiming down
    const tip = p.spraying ? Math.max(-.15, Math.min(1.15, .78 - p.aim[1] * 1.05)) : 0; this.tip += (tip - this.tip) * Math.min(1, dt * 13); sq.rotation.x = this.tip + (p.spraying ? Math.sin(this.t * 44) * .05 : 0);
    const a = Math.abs(sq.rotation.x), b = Math.abs(sq.rotation.z); sq.position.y = (this.sy - 1) * .55 + Math.max(0, .55 * Math.cos(a) + .3 * Math.sin(a) - .55) + Math.max(0, .55 * Math.cos(b) + .3 * Math.sin(b) - .55) + (wave ? Math.abs(Math.sin(this.t * 6.5)) * .1 : 0);
    sq.position.z = Math.sin(this.tip) * -.12; this.root.updateMatrixWorld(true); p.tipPos = this.cap.set(0, .5, 0).applyMatrix4(sq.matrixWorld).toArray();
    // The grains lag behind every push, then settle level again
    if (dt > 0) {
      const acc = tmp.set(...v.map((x, i) => Math.max(-60, Math.min(60, (x - this.lastV[i]) / Math.max(dt, .008))))); this.lastV = [...v]; acc.y = Math.max(8, acc.y + 26); sq.getWorldQuaternion(rot).invert(); acc.applyQuaternion(rot); const up = Math.max(9, Math.abs(acc.y));
      [-acc.x / up, -acc.z / up].forEach((to, i) => { to = Math.max(-.42, Math.min(.42, to)); for (let j = 0; j < n; j++) { this.slv[i] += ((to - this.sl[i]) * 150 - this.slv[i] * 9) * h; this.sl[i] = Math.max(-.45, Math.min(.45, this.sl[i] + this.slv[i] * h)); } }); this.slosh.value.set(...this.sl);
    }
    // Face: blink, glance about, and screw the eyes up tight with every effort
    this.blink -= dt; if (this.blink < -.13) this.blink = 1.4 + Math.random() * 3.6; if (Math.random() < dt * .5) this.look = [(Math.random() - .5) * .03, (Math.random() - .5) * .02];
    const squeeze = p.spraying || p.tumble > 0 || wave, big = p.boosted > 0 || v[1] < -9, lid = this.blink < 0 ? Math.max(.08, Math.abs(this.blink + .065) / .065) : 1, z = big ? 1.18 : 1;
    this.eyes.forEach(({ open, shut }) => { open.visible = !squeeze; shut.visible = squeeze; open.scale.set(z, z * lid, 1); open.position.x += (this.look[0] - open.position.x) * .2; open.position.y += (this.look[1] - open.position.y) * .2; });
    this.brows.forEach((b) => { b.position.y += (.135 + (big ? .03 : squeeze ? -.02 : 0) - b.position.y) * q; });
    const o = big || p.spraying || p.tumble > 0; this.oh.visible = o; this.smile.visible = !o; this.oh.scale.setScalar(p.spraying ? .85 + Math.sin(this.t * 30) * .12 : 1.1); this.oh.scale.z = .3; const sm = wave ? 1.35 : 1; this.smile.scale.set(sm, sm, .6);
    sq.visible = p.invuln > 0 && p.local ? Math.floor(this.t * 16) % 3 > 0 : true;
  }
}
const tmp = new THREE.Vector3(), rot = new THREE.Quaternion();
