// The glow that shows where to go next: a pulsing ring on the ground with a soft column of light. Only you see yours.
import * as THREE from 'three';
export class Marker {
  constructor() {
    const g = this.root = new THREE.Group(), c = '#8dffcf', mat = (o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.5, .6, 56).rotateX(-Math.PI / 2), mat({ opacity: .9 })); this.wave = new THREE.Mesh(new THREE.RingGeometry(.54, .59, 56).rotateX(-Math.PI / 2), mat({}));
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128; const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#fff'); x.fillStyle = gr; x.fillRect(0, 0, 4, 128);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(.52, .52, 2.1, 40, 1, true).translate(0, 1.05, 0), mat({ map: new THREE.CanvasTexture(cv), opacity: .3 })); g.add(this.ring, this.wave, this.beam); g.visible = false; g.renderOrder = 5; this.k = 0;
  }
  /** @param at feet-level point or null, @param d how far away the player is */
  update(dt, time, at, d, cam) {
    const on = !!at; this.k = Math.max(0, Math.min(1, this.k + (on ? dt : -dt) * 5)); this.root.visible = this.k > .01; if (!this.root.visible) return; const p = this.root.position;
    if (at) { const to = V.set(at[0], at[1] + .05, at[2]); if (p.distanceTo(to) > 1.2 && this.k > .2 || !this.was) { if (this.was) this.k = .05; p.copy(to); } else p.copy(to); } this.was = on;
    const w = time * .9 % 1, near = Math.min(1, Math.max(.25, (d - .5) / 1.5)); this.ring.material.opacity = this.k * .95; this.wave.scale.setScalar(1 + w * .55); this.wave.material.opacity = this.k * (1 - w) * .8; const c = cam && cam.y > p.y - .4 && cam.y < p.y + 2.8 ? Math.min(1, Math.max(0, (Math.hypot(cam.x - p.x, cam.z - p.z) - .7) / .8)) : 1; /* no green haze when you look out from inside it */ this.beam.material.opacity = this.k * near * c * (.34 + Math.sin(time * 3) * .06);
  }
}
const V = new THREE.Vector3();
