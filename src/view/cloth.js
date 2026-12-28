// Cloth that unrolls down a slope, and the woven pattern on it. Shared by the rooms.
import * as THREE from 'three';
import { lerp } from '../sim/vec.js';
/** @returns unroll(mover, options): a strip that grows along the mover's x or z axis as S[key] goes from 0 to 1, with the rest of the roll at its end. from -1 starts at the far end; lip turns the edges up. */
export function cloths({ add, up, S }) {
  return (mover, { len, thick, wide, mat, r0, r1, axis, lip: high = 0, from = 1, key }) => {
    const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), onZ = axis === 'z', h = mover.home, q = new THREE.Quaternion(...mover.homeQ), along = onZ ? Z : X, across = onZ ? X : Z, n = 90, w = high ? 26 : 8;
    const g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * (w + 1) * 3), uv = new Float32Array((n + 1) * (w + 1) * 2), ix = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= w; j++) { const k = i * (w + 1) + j; uv[k * 2] = j / w; uv[k * 2 + 1] = i / n * len / (wide * 2); if (i < n && j < w) ix.push(k, k + 1, k + w + 1, k + 1, k + w + 2, k + w + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = add(new THREE.Mesh(g, mat)); m.position.set(...h); m.quaternion.copy(q); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    const roll = add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, wide * 2, 40).rotateX(onZ ? 0 : Math.PI / 2).rotateZ(onZ ? Math.PI / 2 : 0), mat)); roll.castShadow = roll.receiveShadow = true; let last = -1; const a = new THREE.Vector3();
    up.push(() => {
      const k = S[key]; if (k !== last) {
        last = k; for (let i = 0; i <= n; i++) for (let j = 0; j <= w; j++) { const s = (-.5 + i / n * k) * len * from, u = (j / w * 2 - 1) * wide, e = Math.max(0, Math.abs(u) - (wide - .42)) / .42, lip = high ? Math.sin(Math.min(1, e) * Math.PI * .62) * high : 0; a.copy(along).multiplyScalar(s).addScaledVector(across, u - (high ? Math.sign(u) * e * e * .12 : 0)); a.y += thick + .015 + lip + (high ? 0 : Math.sin(s * 3.1 + j) * .012); const o = (i * (w + 1) + j) * 3; pos[o] = a.x; pos[o + 1] = a.y; pos[o + 2] = a.z; }
        g.attributes.position.needsUpdate = true; g.computeVertexNormals();
      }
      const r = lerp(r0, r1, k); m.visible = k > .005; roll.visible = k < .995; a.copy(along).multiplyScalar(((-.5 + k) * len + r * .4) * from); a.y += thick + r; a.applyQuaternion(q); roll.position.set(h[0] + a.x, h[1] + a.y, h[2] + a.z); roll.scale.set(onZ ? 1 : r, r, onZ ? r : 1); roll.quaternion.copy(q); if (onZ) roll.rotateX(k * len / .5 * from); else roll.rotateZ(-k * len / .4 * from);
    });
    return { strip: m, roll };
  };
}
export const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export function weave(base, stripe) {
  const t = canvas(512, 512, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.fillStyle = stripe; for (const [x, w] of [[34, 20], [64, 7], [441, 7], [458, 20]]) g.fillRect(x, 0, w, 512);
    for (let i = 0; i < 512; i += 3) { g.fillStyle = `rgba(70,50,35,${.03 + Math.random() * .07})`; g.fillRect(i, 0, 1, 512); g.fillStyle = `rgba(255,255,255,${.03 + Math.random() * .09})`; g.fillRect(0, i, 512, 1); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
