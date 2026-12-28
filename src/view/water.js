// Rippling water: a normal map to drift over any water surface. Shared by the rooms.
import * as THREE from 'three';
export function rippleTexture(n = 256) {
  const h = new Float32Array(n * n), w = Array.from({ length: 26 }, () => { const a = Math.random() * 6.28, f = 1 + Math.floor(Math.random() * 9); return [Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), Math.random() * 6.28, 1 / (1 + f)]; });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [a, b, p, s] of w) h[y * n + x] += Math.sin((a * x + b * y) / n * 6.2832 + p) * s;
  const d = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, dx = (at(x - 1, y) - at(x + 1, y)) * 2.4, dy = (at(x, y - 1) - at(x, y + 1)) * 2.4, l = Math.hypot(dx, dy, 1); d[i] = (dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
