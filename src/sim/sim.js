import { T } from './tuning.js';
import { Player } from './player.js';
import { v3, xyz, add, sub, mul, dot, len, norm, clamp, qrot, q4, qobj } from './vec.js';

/** A loose physical object. */
class Prop {
  constructor(sim, d) {
    this.sim = sim; this.name = d.name; this.mass = d.mass; this.half = d.half; this.radius = Math.min(1.3, Math.max(...d.half));
    this.home = d.pos; this.homeQ = d.quat || [0, 0, 0, 1]; this.float = d.float || 0; this.drag = d.drag ?? 0.15;
    const R = sim.R;
    this.body = sim.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...d.pos).setRotation(qobj(this.homeQ))
      .setLinearDamping(this.drag).setAngularDamping(d.adrag ?? 0.35).setCcdEnabled(true));
    for (const c of d.colliders) {
      const cd = sim.shape(c); if (!cd) continue;
      cd.setMass(d.mass / d.colliders.length).setFriction(d.friction ?? 0.6).setRestitution(d.bounce ?? 0.25);
      sim.tags.set(sim.world.createCollider(cd, this.body).handle, d.tag || 'prop');
    }
  }
  get pos() { return v3(this.body.translation()); }
  get rot() { return q4(this.body.rotation()); }
  reset() { this.body.setTranslation(xyz(this.home), true); this.body.setRotation(qobj(this.homeQ), true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true); }
}

/** A platform moved by the level script (kinematic, so it carries riders and shoves props). */
class Mover {
  constructor(sim, d) {
    this.name = d.name; this.home = d.pos; this.p = [...d.pos]; this.q = d.quat ? [...d.quat] : [0, 0, 0, 1]; this.homeQ = [...this.q];
    const R = sim.R;
    this.body = sim.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...d.pos).setRotation(qobj(this.q)));
    this.cols = d.colliders.map((c) => { const col = sim.world.createCollider(sim.shape(c).setFriction(c.friction ?? 0.8), this.body); sim.tags.set(col.handle, c.tag || d.tag || 'mover'); return col; });
  }
  enable(on) { for (const c of this.cols) if (c.isEnabled() !== on) c.setEnabled(on); }
  set(p, q) { this.p = p; if (q) this.q = q; this.body.setNextKinematicTranslation(xyz(p)); if (q) this.body.setNextKinematicRotation(qobj(q)); }
  get pos() { return v3(this.body.translation()); }
  get rot() { return q4(this.body.rotation()); }
}

export class Sim {
  /**
   * @param R       initialised Rapier module
   * @param level   level definition (src/levels/**)
   * @param geo     collider data exported from Blender
   * @param opts    { host: is this machine the authority, local: which players are driven here }
   */
  constructor(R, level, geo, { host = true, local = [0, 1] } = {}) {
    this.R = R; this.level = level; this.host = host; this.time = 0; this.tick = 0;
    this.world = new R.World({ x: 0, y: -T.gravity, z: 0 });
    this.world.timestep = T.dt; this.world.numSolverIterations = 6;
    this.tags = new Map(); this.events = []; this.S = {}; this.Star = null; this.handles = []; this.waters = [];
    this.fixed = this.world.createRigidBody(R.RigidBodyDesc.fixed());
    for (const c of geo.statics) {
      const d = this.shape(c); if (!d) continue;
      const col = this.world.createCollider(d.setFriction(c.friction ?? 0.7).setRestitution(c.bounce ?? 0.1), this.fixed);
      this.tags.set(col.handle, c.tag || 'static');
    }
    this.movers = Object.fromEntries((geo.movers || []).map((m) => [m.name, new Mover(this, m)]));
    this.props = (geo.props || []).map((p) => new Prop(this, { ...p, ...(level.props?.[p.name] || {}) }));
    this.byName = new Map(this.props.map((p) => [p.name, p]));
    this.players = [0, 1].map((i) => new Player(this, i, add(level.checkpoints[0].spawn, [i ? 0.55 : -0.55, T.ride, 0]), local.includes(i)));
    this.artifacts = (level.artifacts || []).map((a) => ({ ...a }));
    for (const a of this.artifacts) this.S['art_' + a.id] = 0;
    level.setup?.(this);
  }

  shape(c) {
    const C = this.R.ColliderDesc; let d;
    if (c.type === 'box') d = C.cuboid(...c.half);
    else if (c.type === 'ball') d = C.ball(c.r);
    else if (c.type === 'cyl') d = C.cylinder(c.half[1], c.r);
    else if (c.type === 'hull') d = C.convexHull(new Float32Array(c.verts));
    else if (c.type === 'mesh') d = C.trimesh(new Float32Array(c.verts), new Uint32Array(c.idx));
    if (!d) return null;
    if (c.pos) d.setTranslation(...c.pos);
    if (c.quat) d.setRotation(qobj(c.quat));
    return d;
  }
  prop(n) { return this.byName.get(n); }
  emit(type, d = {}) { this.events.push({ type, ...d }); }
  /** Lines of sight are only blocked by fixed scenery and movers. */
  blocked(a, b) {
    const d = sub(b, a), l = len(d); if (l < 0.05) return false;
    const f = this.R.QueryFilterFlags.EXCLUDE_DYNAMIC | this.R.QueryFilterFlags.EXCLUDE_SENSORS;
    const own = new Set(this.players.map((p) => p.collider.handle));
    return !!this.world.castRay(new this.R.Ray(xyz(a), xyz(mul(d, 1 / l))), l - 0.1, true, f, undefined, undefined, undefined, (c) => !own.has(c.handle));
  }
  /** Is this shaker spraying at a point? */
  sprayedAt(p, pos, r = 1) {
    if (!p.spraying || !p.alive) return false;
    const d = sub(pos, p.nozzle), l = len(d);
    return l < T.sprayRange + r && dot(d, p.aim) > 0 && len(sub(d, mul(p.aim, dot(d, p.aim)))) < r + l * 0.18;
  }
  onSpot(p, pos, r, h = 0.9) { const f = p.feet; return p.alive && Math.hypot(f[0] - pos[0], f[2] - pos[2]) < r && f[1] > pos[1] - 0.35 && f[1] < pos[1] + h; }
  inBox(q, b) { return q[0] > b[0] && q[0] < b[3] && q[1] > b[1] && q[1] < b[4] && q[2] > b[2] && q[2] < b[5]; }

  step() {
    const dt = T.dt; this.time += dt; this.tick++;
    if (this.host) { this.level.host?.(this, dt); this.hostCommon(dt); }
    this.level.apply?.(this, dt);
    this.waterForces(dt);
    this.sprayForces(dt);
    this.grabForces(dt);
    for (const p of this.players) p.step(dt);
    this.world.step();
    this.checkpointsStep();
  }

  checkpointsStep() {
    for (const p of this.players) if (p.local && p.alive) this.level.checkpoints.forEach((c, i) => {
      if (i > p.checkpoint && c.box && p.grounded && this.inBox(p.feet, c.box) && (!c.when || c.when(this.S, p))) { p.checkpoint = i; this.emit('checkpoint', { p: p.index, i }); }
    });
  }

  hostCommon() {
    for (const a of this.artifacts) if (!this.S['art_' + a.id]) {
      const at = a.at ? a.at(this) : a.pos;
      for (const p of this.players) if (p.alive && len(sub(p.pos, at)) < 1.15) { this.S['art_' + a.id] = 1; break; }
    }
    for (const pr of this.props) if (pr.pos[1] < -4 || (this.level.resetProp && this.level.resetProp(this, pr))) pr.reset();
  }

  /** Archimedes at four corners, so rafts tip when you stand on the edge. */
  waterForces(dt) {
    for (const w of this.waters) {
      const lvl = w.level(this);
      for (const pr of this.props) {
        if (!pr.float) continue;
        const p = pr.pos; if (!this.inBox(p, w.box) || p[1] - pr.half[1] > lvl) continue;
        const h = pr.half, vol = 8 * h[0] * h[1] * h[2] * pr.float, q = pr.rot;
        for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const c = add(p, qrot(q, [sx * h[0] * 0.9, 0, sz * h[2] * 0.9]));
          const sub1 = clamp((lvl - (c[1] - h[1])) / (2 * h[1])); if (sub1 <= 0) continue;
          const vel = v3(pr.body.velocityAtPoint(xyz(c)));
          const F = [(-(vel[0]) + (w.flow?.(this)?.[0] || 0)) * 1.1 * sub1, (vol / 4) * T.waterDensity * T.gravity * sub1 - vel[1] * 9 * sub1, (-(vel[2]) + (w.flow?.(this)?.[2] || 0)) * 1.1 * sub1];
          pr.body.applyImpulseAtPoint(xyz(mul(F, dt)), xyz(c), true);
        }
        pr.body.setAngvel(mulO(pr.body.angvel(), 0.985), true);
      }
      for (const p of this.players) if (p.local && p.alive && this.inBox(p.pos, w.box) && p.feet[1] < lvl - 0.5) p.wet = 1;
    }
  }

  sprayForces(dt) {
    for (const p of this.players) {
      if (!p.spraying || !p.alive) continue;
      const n = p.nozzle;
      for (const pr of this.props) {
        // You cannot blow on your own sail: whatever we stand on only feels the recoil
        if (this.onSpot(p, add(pr.pos, [0, pr.half[1], 0]), Math.max(pr.half[0], pr.half[2]) + 0.3, 0.6)) continue;
        const d = sub(pr.pos, n), l = len(d);
        if (l > T.sprayRange || l < 0.01) continue;
        const along = dot(d, p.aim); if (along < 0) continue;
        const off = len(sub(d, mul(p.aim, along)));
        if (off > pr.radius + l * 0.16) continue;
        const f = 26 * (1 - l / (T.sprayRange + 1)) * clamp(pr.radius, 0.3, 1);
        pr.body.applyImpulseAtPoint(xyz(mul(p.aim, f * dt)), xyz(add(pr.pos, [0, pr.half[1] * 0.25, 0])), true);
      }
    }
  }

  grabForces(dt) {
    for (const p of this.players) {
      const pr = p.held && this.prop(p.held); if (!pr) continue;
      const hold = add(p.pos, [Math.sin(p.yaw) * (0.42 + pr.radius), clamp(pr.half[1] - 0.35, 0, 0.6), Math.cos(p.yaw) * (0.42 + pr.radius)]);
      const e = sub(hold, pr.pos), v = v3(pr.body.linvel()), pv = p.vel;
      let F = [0, 1, 2].map((i) => (e[i] * 120 - (v[i] - pv[i]) * 16) * Math.min(pr.mass, 3));
      F[1] += pr.mass * T.gravity * 0.92;
      const l = len(F), max = 95; if (l > max) F = mul(F, max / l);
      pr.body.applyImpulse(xyz(mul(F, dt)), true);
      pr.body.setAngvel(mulO(pr.body.angvel(), 0.93), true);
    }
  }

  // --- network state -------------------------------------------------------
  snapshot() {
    const r = (x) => Math.round(x * 1000) / 1000, S = {};
    for (const k in this.S) S[k] = r(this.S[k]);
    const P = [];
    this.props.forEach((p, i) => { const z = p.body.isSleeping(); p.awake = z ? (p.awake ?? 0) - 1 : 40; if (p.awake > 0 || (this.tick + i * 7) % 60 < 6) P.push([i, ...p.pos.map(r), ...p.rot.map(r), ...v3(p.body.linvel()).map(r), ...v3(p.body.angvel()).map(r), z ? 1 : 0]); });
    return { S, P };
  }
  /** Between two messages from the host, slide everything that moves along with them. t: the host's clock, a moment ago. */
  playback(t) {
    const w = this.wave; if (!w?.length) return; while (w.length > 2 && w[1].at <= t) w.shift(); const a = w[0], c = w[1] || a, k = c === a ? 0 : Math.max(0, Math.min(1.25, (t - a.at) / (c.at - a.at || 1)));
    for (const n in c.v) { const x = a.v[n] ?? c.v[n], y = c.v[n]; this.S[n] = Math.abs(y - x) > .7 ? (k < 1 ? x : y) : x + (y - x) * (k > 1 && (y === 0 || y === 1) ? 1 : k); } // bigger steps are resets, not movement
  }
  applySnapshot(s, at) {
    const smoothKeys = this.level.smooth || []; if (at !== undefined) { const v = {}; for (const k of smoothKeys) if (s.S[k] !== undefined) v[k] = s.S[k]; if (this.wave?.length && at < this.wave.at(-1).at - 500) this.wave = null; (this.wave ??= []).push({ at, v }); if (this.wave.length > 40) this.wave.shift(); }
    for (const k in s.S) {
      if (k.startsWith('art_') && s.S[k] && !this.S[k]) this.emit('artifact', { id: k.slice(4) });
      if (at === undefined || !smoothKeys.includes(k) || this.S[k] === undefined) this.S[k] = s.S[k];
    }
    for (const a of s.P) {
      const pr = this.props[a[0]]; if (!pr) continue;
      const tp = a.slice(1, 4), tq = a.slice(4, 8), tv = a.slice(8, 11), tw = a.slice(11, 14), e = sub(tp, pr.pos), d = len(e);
      if (d > 1.6) { pr.body.setTranslation(xyz(tp), true); pr.body.setRotation(qobj(tq), true); pr.body.setLinvel(xyz(tv), true); pr.body.setAngvel(xyz(tw), true); continue; }
      const mine = this.players.some((p) => p.local && (p.held === pr.name || len(sub(p.pos, pr.pos)) < pr.radius + 0.7));
      const g = a[14] ? 0.5 : mine ? 0.12 : 0.35; // once the host's copy has come to rest, settle onto it
      pr.body.setTranslation(xyz(add(pr.pos, mul(e, g))), true);
      const q = pr.rot, s1 = q[0] * tq[0] + q[1] * tq[1] + q[2] * tq[2] + q[3] * tq[3] < 0 ? -1 : 1, nq = q.map((x, i) => x + (tq[i] * s1 - x) * g), l = Math.hypot(...nq);
      pr.body.setRotation(qobj(nq.map((x) => x / l)), true);
      const lv = v3(pr.body.linvel()), av = v3(pr.body.angvel());
      if (a[14] && d < 0.004) { pr.body.setLinvel({ x: 0, y: 0, z: 0 }, true); pr.body.setAngvel({ x: 0, y: 0, z: 0 }, true); continue; }
      pr.body.setLinvel(xyz(lv.map((x, i) => x + (tv[i] - x) * g * 1.5)), true); pr.body.setAngvel(xyz(av.map((x, i) => x + (tw[i] - x) * g * 1.5)), true);
    }
  }
  free() { this.world.free(); }
}
const mulO = (o, s) => ({ x: o.x * s, y: o.y * s, z: o.z * s });
