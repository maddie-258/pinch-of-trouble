import RAPIER from '@dimforge/rapier3d-compat';
import { readFileSync } from 'node:fs';
import { Sim } from '../src/sim/sim.js';
import { emptyInput } from '../src/sim/player.js';
import kitchen from '../src/levels/house/kitchen.js';
import dining from '../src/levels/house/dining.js';
import living from '../src/levels/house/living.js';
import laundry from '../src/levels/house/laundry.js';
const LEVELS = { kitchen, dining, living, laundry };
let ready;
export async function makeSim(opts) {
  await (ready ??= RAPIER.init());
  const room = opts?.room || 'kitchen', geo = JSON.parse(readFileSync(new URL(`../src/levels/house/${room}.geo.json`, import.meta.url)));
  return new Sim(RAPIER, LEVELS[room], geo, opts);
}
/** Drives both shakers with the same inputs a person has: direction, jump, dash, spray, grab. */
export class Bots {
  constructor(sim) { this.sim = sim; this.log = []; this.cmd = [emptyInput(), emptyInput()]; this.events = []; this.trace = process.env.TRACE; }
  tick(n = 1) {
    for (let i = 0; i < n; i++) {
      this.sim.players.forEach((p, k) => { p.in = { ...this.cmd[k] }; });
      this.sim.step();
      for (const e of this.sim.events) if (!['land', 'jump', 'button'].includes(e.type)) this.events.push([+this.sim.time.toFixed(1), e.type, e.p ?? e.id ?? '', e.why ?? '']);
      this.sim.events.length = 0;
    }
  }
  p(k) { return this.sim.players[k]; }
  face(k, t) { const p = this.p(k).pos, d = [t[0] - p[0], t[1] - p[1], t[2] - p[2]]; this.cmd[k].aim = d; }
  /** Walk to x,z. opts: jump (height differences are jumped automatically), dash, tol, time */
  steer(k, x, z, o = {}) {
    const p = this.p(k), q = p.pos, dx = x - q[0], dz = z - q[2], l = Math.hypot(dx, dz), c = this.cmd[k];
    const s = Math.min(1, l / 0.5); c.mx = dx / (l || 1) * s; c.mz = dz / (l || 1) * s; return l < (o.tol ?? 0.25);
  }
  stop(k) { const c = this.cmd[k]; c.mx = c.mz = 0; c.jump = c.dash = c.spray = c.grab = false; }
  until(fn, time = 10, what = '') {
    const end = this.sim.time + time;
    while (this.sim.time < end) { this.tick(); if (fn()) return true; }
    throw new Error(`timeout: ${what} | salt ${this.p(0).pos.map((x) => x.toFixed(2))} pepper ${this.p(1).pos.map((x) => x.toFixed(2))} | ${JSON.stringify(this.events.slice(-6))}`);
  }
  go(k, x, z, o = {}) {
    const start = this.sim.time; let j = 0;
    this.until(() => {
      const done = this.steer(k, x, z, o), p = this.p(k), v = p.vel, c = this.cmd[k];
      // hop when something blocks the way
      if (o.hop !== false && p.grounded && Math.hypot(v[0], v[2]) < 0.8 && Math.hypot(c.mx, c.mz) > 0.5 && this.sim.time - start > 0.25) j = 24;
      c.jump = j-- > 0; return done && p.grounded;
    }, o.time ?? 8, `go ${k} ${x},${z} ${o.why || ''}`);
    this.stop(k); this.tick(4);
  }
  jumpTo(k, x, z, o = {}) {
    const c = this.cmd[k]; this.steer(k, x, z); c.jump = true; let t = 0;
    this.until(() => { t++; this.steer(k, x, z); if (o.dash && t === o.dash) c.dash = true; if (t === 30) c.jump = false; return t > 12 && this.p(k).grounded; }, 3, `jump ${k} ${x},${z}`);
    this.stop(k); this.tick(6);
  }
  /** a sprays b upwards; b floats onto (x,z) at height y */
  boost(a, b, x, y, z, o = {}) {
    const c = this.cmd[a]; let phase = 0;
    this.until(() => {
      this.face(a, this.p(b).pos); c.spray = phase < 2;
      const q = this.p(b);
      if (phase === 0 && q.feet[1] > y + 0.25) phase = 1;
      if (phase >= 1) this.steer(b, x, z);
      if (phase === 1 && Math.hypot(q.pos[0] - x, q.pos[2] - z) < 0.7) phase = 2;
      return phase === 2 && q.grounded && q.feet[1] > y - 0.3;
    }, o.time ?? 6, `boost ${a}->${b} to ${x},${y},${z} phase`);
    this.stop(a); this.stop(b); this.tick(6);
  }
}
