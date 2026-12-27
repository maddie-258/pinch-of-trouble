// Touch pads: brass ring, ceramic button, ring of light that turns green while somebody stands on it.
import * as THREE from 'three';
/** @returns pad(pos, key): a pad at pos that follows S[key]. add puts it in the scene, up collects what to run every frame. */
export function pads({ env, add, up, S }) {
  const phys = (o) => new THREE.MeshPhysicalMaterial({ envMap: env, ...o });
  const ringG = new THREE.TorusGeometry(.62, .055, 14, 56).rotateX(Math.PI / 2), topG = new THREE.CylinderGeometry(.55, .57, .13, 48), ledG = new THREE.TorusGeometry(.44, .028, 8, 48).rotateX(Math.PI / 2);
  const brass = phys({ color: '#c99a55', metalness: 1, roughness: .22 }), cer = phys({ color: '#f4f0e8', roughness: .2, clearcoat: 1 });
  return (pos, key) => {
    const g = new THREE.Group(); g.position.set(...pos); const r = new THREE.Mesh(ringG, brass); r.position.y = .03; const t = new THREE.Group(), c = new THREE.Mesh(topG, cer), lm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb45e', emissiveIntensity: 4 }), l = new THREE.Mesh(ledG, lm); l.position.y = .066; t.add(c, l); g.add(r, t); [r, c].forEach((m) => { m.castShadow = m.receiveShadow = true; }); add(g);
    const cold = new THREE.Color('#ffb45e'), hot = new THREE.Color('#8dffcf'); let y = .085;
    up.push((dt, time) => { const on = S[key]; y += ((on ? .012 : .085) - y) * Math.min(1, dt * 18); t.position.y = y; lm.emissive.copy(on ? hot : cold); lm.emissiveIntensity = on ? 7 : 2.4 + Math.sin(time * 3) * 1.4; });
    return g;
  };
}
