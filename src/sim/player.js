import { T } from './tuning.js';
import { v3, xyz, add, sub, mul, dot, len, norm, cross, clamp, qmul, qconj, qaxis, qrot, qfromto, q4, qobj, wrap } from './vec.js';

export const SALT = 0, PEPPER = 1;
export const emptyInput = () => ({ mx: 0, mz: 0, jump: false, dash: false, spray: false, grab: false, emote: 0, aim: [0, 0, 1], camYaw: 0 });

/** One shaker. Local ones are real dynamic bodies kept upright by a spring; the remote one follows network state. */
export class Player {
  constructor(sim, index, spawn, local) {
    this.sim = sim; this.index = index; this.local = local;
    const R = sim.R;
    const desc = (local ? R.RigidBodyDesc.dynamic() : R.RigidBodyDesc.kinematicPositionBased())
      .setTranslation(...spawn).setCcdEnabled(true).setCanSleep(false);
    this.body = sim.world.createRigidBody(desc);
    // Real mass properties: the weight sits low, like a filled shaker.
    if (local) this.body.setAdditionalMassProperties(T.mass, { x: 0, y: -0.12, z: 0 }, { x: 0.16, y: 0.09, z: 0.16 }, { x: 0, y: 0, z: 0, w: 1 }, true);
    this.collider = sim.world.createCollider(R.ColliderDesc.capsule(0.08, 0.36).setTranslation(0, 0.06, 0) /* as wide as the glass */.setDensity(0)
      .setFriction(0.05).setFrictionCombineRule(R.CoefficientCombineRule.Min).setRestitution(0.05), this.body);
    this.probe = new R.Ball(0.2);
    this.in = emptyInput();
    this.yaw = 0; this.aim = [0, 0, 1];
    this.grounded = false; this.groundBody = null; this.groundVel = [0, 0, 0];
    this.air = 0; this.jumpBuf = 0; this.rising = false; this.prevJump = false; this.prevDash = false; this.prevSpray = false;
    this.dashT = 0; this.dashCd = 0; this.dashDir = [0, 0, 1]; this.airDash = true;
    this.tumble = 0; this.dead = 0; this.invuln = 0;
    this.spraying = false; this.sprayT = 0; this.held = null; this.using = null; this.emote = 0; this.emoteT = 0;
    this.boosted = 0; this.checkpoint = 0; this.wet = 0; this.lastVy = 0;
    this.spawn = spawn; this.net = null; this.carry = null; this.coast = 0; this.tell = null; this.eager = 0;
  }
  get pos() { return v3(this.body.translation()); }
  get vel() { return this.local ? v3(this.body.linvel()) : (this.net?.v || [0, 0, 0]); }
  get rot() { return q4(this.body.rotation()); }
  get alive() { return this.dead <= 0; }
  get feet() { const p = this.pos; return [p[0], p[1] - T.ride, p[2]]; }
  /** Where the grains come out: the cap. */
  get nozzle() { return add(this.pos, qrot(this.rot, [0, 0.42, 0.12])); }

  teleport(p, yaw = this.yaw) {
    this.body.setTranslation(xyz(p), true);
    if (this.local) {
      this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      this.body.setRotation(qobj(qaxis([0, 1, 0], yaw)), true);
    }
    this.yaw = yaw; this.lastVy = 0; this.carry = null; this.coast = 0;
  }
  /** Thrown through the air: flies the whole arc, still steerable, for t seconds. */
  launch(v, t) { this.body.setLinvel(xyz(v), true); this.rising = true; this.jumped = false; this.grounded = false; this.air = 1; this.coast = t; }
  /** Riding something that needs a steady partner? Then nobody can lift this shaker. */
  get still() { return !!this.sim.level.still?.(this.sim, this); }

  die(why) {
    if (!this.local || this.dead > 0 || this.invuln > 0) return;
    this.dead = 1.15; this.held = null; this.using = null; this.spraying = false;
    this.sim.emit('die', { p: this.index, why, pos: this.pos });
  }

  hurt(dir, power = 8) {
    if (!this.local || this.invuln > 0 || this.dead > 0) return;
    this.invuln = 1.1; this.tumble = 0.55; this.held = null;
    this.rising = true; this.jumped = false; this.grounded = false;
    this.body.applyImpulse(xyz(mul(dir, power * T.mass)), true);
    this.body.applyTorqueImpulse({ x: dir[2] * 0.5, y: 0.1, z: -dir[0] * 0.5 }, true);
    this.sim.emit('hurt', { p: this.index, pos: this.pos });
  }

  /** Pick what the spray points at: gently locks onto the partner, so boosting feels generous. */
  computeAim() {
    const a = norm(this.in.aim), o = this.sim.players[1 - this.index];
    if (o && o.alive && !o.still) {
      const d = sub(o.pos, this.nozzle), h = Math.hypot(d[0], d[2]), l = len(d);
      if (l < T.sprayRange + 0.4 && h < 2.7) {
        const c = h < 0.9 ? 1 : (a[0] * d[0] + a[2] * d[2]) / (h * (Math.hypot(a[0], a[2]) || 1));
        if (c > 0.62 && dot(a, norm(d)) > -0.1) return norm(d);
      }
    }
    return a;
  }

  /** Apply the partner's spray to this shaker. Runs on this player's own machine, so there is no lag in the boost. */
  receiveSpray(dt) {
    const o = this.sim.players[1 - this.index];
    this.boosted = Math.max(0, this.boosted - dt);
    if (!o || !o.spraying || !o.alive || this.carry || this.still) return;
    const n = o.nozzle, d = sub(this.pos, n), l = len(d);
    if (l > T.sprayRange + 0.6 || dot(norm(d), o.aim) < 0.8) return;
    if (this.sim.blocked(n, this.pos)) return;
    const v = this.vel, hx = d[0] / (Math.hypot(d[0], d[2]) || 1), hz = d[2] / (Math.hypot(d[0], d[2]) || 1);
    let ax, ay, az;
    const hd = Math.hypot(d[0], d[2]);
    if (hd > 3.1 && this.grounded) return; // from across the room it is only a tickle, never a shove off a pad
    if (o.grounded && d[1] > -1.7 && hd <= 3.1) {
      const top = o.feet[1] + T.boostHeight + T.ride;
      ay = T.gravity + clamp((top - this.pos[1]) * 26 - v[1] * 8.5, -T.gravity, T.boostAccel);
      ax = hx * 3.2; az = hz * 3.2;
      if (this.boosted <= 0) this.sim.emit('boost', { p: this.index, pos: this.pos });
      this.boosted = 0.2; this.rising = true;
    } else { ax = o.aim[0] * 16; ay = o.aim[1] * 10; az = o.aim[2] * 16; }
    this.body.applyImpulse(xyz(mul([ax, ay, az], T.mass * dt)), true);
  }

  step(dt) {
    if (!this.local) return this.stepRemote(dt);
    const sim = this.sim, b = this.body, inp = this.in, m = T.mass;
    this.invuln = Math.max(0, this.invuln - dt);
    this.tumble = Math.max(0, this.tumble - dt);
    if (this.dead > 0) {
      this.dead -= dt;
      b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setGravityScale(0, true); this.collider.setEnabled(false);
      if (this.dead <= 0) {
        this.collider.setEnabled(true); b.setGravityScale(1, true);
        this.invuln = 1; this.tumble = 0; this.wet = 0;
        const c = sim.level.checkpoints[this.checkpoint];
        this.teleport(this.back ? add(this.back, [0, T.ride + .1, 0]) : add(c.spawn, [this.index ? 0.45 : -0.45, T.ride, 0]), c.yaw || 0); this.back = null;
        sim.emit('respawn', { p: this.index, pos: this.pos });
      }
      return;
    }
    let p = this.pos, v = this.vel; this.eager = inp.jump && !this.prevJump ? .55 : Math.max(0, this.eager - dt); // pressed jump a moment ago

    // Ground: a soft ball sweep, so small steps are walked over smoothly.
    const hit = sim.world.castShape(xyz(p), { x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: -1, z: 0 }, this.probe, 0, 1.0, true,
      sim.R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, b);
    const gap = hit ? hit.time_of_impact + 0.2 : 9, ny = hit ? Math.abs(hit.normal1.y) : 0;
    const wasGrounded = this.grounded;
    const gb = hit ? hit.collider.parent() : null;
    let gv = [0, 0, 0];
    if (gb && !gb.isFixed()) gv = v3(gb.velocityAtPoint(xyz([p[0], p[1] - gap, p[2]])));
    const tag = hit && sim.tags.get(hit.collider.handle), drum = tag === 'drum', sloped = tag === 'slip' || tag === 'soap' || tag === 'ramp' || drum; let nrm = null;
    if (sloped) { const h2 = sim.world.castRayAndGetNormal(new sim.R.Ray(xyz(p), { x: 0, y: -1, z: 0 }), 1.6, true, sim.R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, b); if (h2 && h2.normal.y > .5) nrm = v3(h2.normal); }
    const relVy = v[1] - (drum && nrm ? 0 : gv[1]) + (nrm ? clamp((nrm[0] * v[0] + nrm[2] * v[2]) / nrm[1], -9, 9) : 0); // on a slope, moving along it is not falling
    if (this.rising && relVy < 0.5) this.rising = false;
    this.grounded = !!hit && gap < T.ride + (wasGrounded ? 0.2 : 0.05) && !this.rising && this.boosted <= 0 && ny > 0.6;
    this.groundBody = this.grounded ? gb : null; this.groundVel = gv;
    this.groundTag = this.grounded ? tag : null; if (this.grounded) this.coast = 0; this.coast = Math.max(0, this.coast - dt);
    if (this.grounded) {
      if (!wasGrounded && this.lastVy < -3) {
        sim.emit('land', { p: this.index, v: -this.lastVy, pos: this.feet });
        if (this.lastVy < -T.smashSpeed && !['soft', 'slip', 'soap', 'drum'].includes(this.groundTag) && !sim.level.padded?.(this)) return this.die('smash');
      }
      this.air = 0; this.airDash = true;
      const f = clamp((T.ride - gap) * 620 - relVy * 42, -120, 320) * m;
      b.applyImpulse({ x: 0, y: (f + T.gravity * m) * dt, z: 0 }, true);
      // Newton's third law: our weight really presses on whatever we stand on.
      if (gb && gb.isDynamic()) gb.applyImpulseAtPoint({ x: 0, y: -clamp(f + T.gravity * m, 0, 90) * dt, z: 0 }, xyz([p[0], p[1] - gap, p[2]]), true);
    } else { this.air += dt; }
    this.lastVy = v[1] - (hit && gap < 1 ? gv[1] : 0);

    // Move
    const ml = Math.hypot(inp.mx, inp.mz), s = ml > 1 ? 1 / ml : 1;
    const slow = this.held ? 0.62 : this.using ? 0.25 : 1;
    let want = [inp.mx * s * T.runSpeed * slow, 0, inp.mz * s * T.runSpeed * slow];
    if (this.dashT > 0) { this.dashT -= dt; want = mul(this.dashDir, T.dashSpeed); }
    const base = this.grounded ? gv : sim.level.frame?.(sim, this) || [0, 0, 0]; // inside something that turns, even a jump goes along with it
    if (drum && this.grounded && nrm) want = [want[0] * nrm[1] + nrm[0] * 2.5, 0, want[2] + nrm[2] * 2.5]; // uphill is slower, and the curved wall lets you slip back a little
    let dvx = want[0] + base[0] - v[0], dvz = want[2] + base[2] - v[2];
    const acc = (this.dashT > 0 ? 260 : this.grounded ? T.groundAccel : (this.coast > 0 ? (ml > 0.05 ? 3 : 0) : ml > 0.05 ? T.airAccel : 7)) * (this.tumble > 0 ? 0.15 : 1) * dt;
    const dl = Math.hypot(dvx, dvz); if (dl > acc) { dvx *= acc / dl; dvz *= acc / dl; }
    if ((this.groundTag === 'slip' || this.groundTag === 'soap') && nrm) { // silky cloth: gravity does the running, you only steer
      const g = T.gravity * nrm[1], dl2 = Math.hypot(nrm[0], nrm[2]) || 1, dn = [nrm[0] / dl2, nrm[2] / dl2], al = inp.mx * s * dn[0] + inp.mz * s * dn[1], ac = [inp.mx * s - dn[0] * al * .75, inp.mz * s - dn[1] * al * .75], va = v[0] * dn[0] + v[2] * dn[1];
      dvx = (nrm[0] * g + ac[0] * 26 - (v[0] - va * dn[0]) * 4 - va * dn[0] * 1.35) * dt; dvz = (nrm[2] * g + ac[1] * 26 - (v[2] - va * dn[1]) * 4 - va * dn[1] * 1.35) * dt;
    }
    if (this.carry) { const c = this.carry, e = sub(c.to, p), k = [0, 1, 2].map((i) => c.v[i] + clamp(e[i] * 9, -7, 7)); b.setLinvel({ x: k[0], y: k[1] + T.gravity * dt, z: k[2] }, true); this.grounded = false; this.air = 1; this.rising = true; this.jumped = false; this.coast = 0; dvx = dvz = 0; }
    b.applyImpulse({ x: dvx * m, y: 0, z: dvz * m }, true);
    if (this.grounded && gb && gb.isDynamic()) gb.applyImpulseAtPoint({ x: -dvx * m * 0.5, y: 0, z: -dvz * m * 0.5 }, xyz([p[0], p[1] - gap, p[2]]), true);

    // Jump (buffered, with coyote time and a shorter hop on early release)
    this.jumpBuf = inp.jump && !this.prevJump ? T.jumpBuffer : Math.max(0, this.jumpBuf - dt);
    if (this.jumpBuf > 0 && !this.carry && (this.grounded || this.air < T.coyote) && !this.rising && this.tumble <= 0) {
      v = this.vel;
      b.setLinvel({ x: v[0], y: T.jumpSpeed * (this.groundTag === 'soap' ? .4 : 1) /* nothing to push off from */ + (drum ? 0 : Math.max(0, gv[1])), z: v[2] }, true);
      if (gb && gb.isDynamic()) gb.applyImpulseAtPoint({ x: 0, y: -T.jumpSpeed * m * 0.5, z: 0 }, xyz([p[0], p[1] - gap, p[2]]), true);
      this.rising = true; this.grounded = false; this.air = 1; this.jumpBuf = 0; this.jumped = true; if (this.groundTag === 'soap') this.coast = .5;
      sim.emit('jump', { p: this.index, pos: this.feet });
    }
    if (this.jumped && !inp.jump && this.rising && this.boosted <= 0) { v = this.vel; if (v[1] > 3) b.setLinvel({ x: v[0], y: v[1] * 0.86, z: v[2] }, true); }
    if (!this.rising) this.jumped = false;
    this.prevJump = inp.jump;

    // Dash
    this.dashCd = Math.max(0, this.dashCd - dt);
    if (inp.dash && !this.prevDash && this.dashCd <= 0 && (this.grounded || this.airDash) && !this.held) {
      this.dashDir = ml > 0.05 ? [inp.mx * s / (ml * s), 0, inp.mz * s / (ml * s)] : [Math.sin(this.yaw), 0, Math.cos(this.yaw)];
      this.dashT = T.dashTime; this.dashCd = T.dashCooldown; if (!this.grounded) this.airDash = false;
      v = this.vel; if (v[1] < 0) b.setLinvel({ x: v[0], y: 0, z: v[2] }, true);
      sim.emit('dash', { p: this.index, pos: this.pos });
    }
    this.prevDash = inp.dash;

    // Spray, with real recoil on whatever carries us (this is how you row a sponge)
    this.spraying = inp.spray && this.tumble <= 0;
    this.sprayT = this.spraying ? this.sprayT + dt : 0;
    this.aim = this.computeAim();
    if (this.spraying) {
      const r = mul(this.aim, -1);
      if (this.grounded && gb && gb.isDynamic()) gb.applyImpulseAtPoint(xyz(mul([r[0], 0, r[2]], 9 * dt)), xyz([p[0], p[1] - gap, p[2]]), true);
      else if (!this.grounded && this.sprayT < 0.7) b.applyImpulse(xyz(mul([r[0] * 6, Math.max(0, r[1]) * 20, r[2] * 6], m * dt)), true);
    }
    this.receiveSpray(dt);

    // Balance: a torsion spring keeps us upright. Knock us hard and it goes slack, so we really topple.
    const spraying = this.spraying && Math.hypot(this.aim[0], this.aim[2]) > 0.2;
    const wantYaw = spraying ? Math.atan2(this.aim[0], this.aim[2]) : inp.look ?? (ml > 0.05 ? Math.atan2(inp.mx, inp.mz) : this.yaw);
    this.yaw = wrap(this.yaw + wrap(wantYaw - this.yaw) * Math.min(1, dt * 14));
    const lean = this.grounded ? 0.02 : 0.01;
    const up = norm([clamp((want[0] - v[0] + base[0]) * lean * 1.6 + want[0] * lean, -0.4, 0.4), 1, clamp((want[2] - v[2] + base[2]) * lean * 1.6 + want[2] * lean, -0.4, 0.4)]);
    const target = qmul(qfromto([0, 1, 0], up), qaxis([0, 1, 0], this.yaw));
    let e = qmul(target, qconj(this.rot)); if (e[3] < 0) e = mul4(e, -1);
    const w = v3(b.angvel()), k = this.tumble > 0 ? 6 : 210, c = this.tumble > 0 ? 1.5 : 17;
    b.applyTorqueImpulse({ x: (e[0] * 2 * k - w[0] * c) * 0.16 * dt, y: (e[1] * 2 * k - w[1] * c) * 0.09 * dt, z: (e[2] * 2 * k - w[2] * c) * 0.16 * dt }, true);

    this.emoteT = Math.max(0, this.emoteT - dt);
    if (inp.emote && this.emoteT <= 0) { this.emote = inp.emote; this.emoteT = 1.6; sim.emit('emote', { p: this.index, e: inp.emote }); }

    this.updateGrab(dt);
    if (this.wet > 0 && this.alive) this.die('water');
    if (p[1] < -6) this.die('fall');
  }

  /** E holds loose objects on a spring, or works a handle. */
  updateGrab() {
    const inp = this.in, sim = this.sim;
    if (!inp.grab) { this.held = null; this.using = null; return; }
    if (!this.held && !this.using) { // keeps reaching for as long as E is held
      let best = null, bd = 1.75; const p = this.pos;
      for (const h of sim.handles) if (h.enabled(sim, this)) { const d = len(sub(h.at(sim), p)); if (d < h.r && d < bd + 1) { this.using = h.id; return; } }
      for (const pr of sim.props) {
        if (pr.fixed) continue;
        const d = len(sub(pr.pos, p)) - pr.radius;
        const f = norm(sub(pr.pos, p)), face = f[0] * Math.sin(this.yaw) + f[2] * Math.cos(this.yaw);
        if (d < 0.75 && face > 0.1 && d < bd) { bd = d; best = pr; }
      }
      if (best) { this.held = best.name; sim.emit('grab', { p: this.index, pos: best.pos }); }
    }
    if (this.using) { const h = sim.handles.find((x) => x.id === this.using); if (!h || !h.enabled(sim, this) || len(sub(h.at(sim), this.pos)) > h.r + 0.5) this.using = null; }
    if (this.held) { const pr = sim.prop(this.held); if (!pr || len(sub(pr.pos, this.pos)) > pr.radius + 1.9) this.held = null; }
  }

  stepRemote() {
    const n = this.net; if (!n) return;
    this.body.setNextKinematicTranslation(xyz(n.p)); this.body.setNextKinematicRotation(qobj(n.q));
    this.yaw = n.yaw; this.aim = n.aim;
    this.grounded = !!(n.f & 1); this.spraying = !!(n.f & 2) && !(n.f & 4); this.dead = n.f & 4 ? 1 : 0;
    this.tumble = n.f & 8 ? 0.1 : 0; this.boosted = n.f & 16 ? 0.1 : 0;
    this.collider.setEnabled(this.dead <= 0);
    this.held = n.held; this.using = n.using; this.in.mx = n.mv?.[0] || 0; this.in.mz = n.mv?.[1] || 0; this.checkpoint = n.cp; this.emote = n.em; this.emoteT = n.em ? 1 : 0; this.tell = n.tl || null;
  }

  pack() {
    const r = (a) => a.map((x) => Math.round(x * 1000) / 1000);
    return { p: r(this.pos), v: r(this.vel), q: r(this.rot), yaw: Math.round(this.yaw * 1000) / 1000, aim: r(this.aim),
      f: (this.grounded ? 1 : 0) | (this.spraying ? 2 : 0) | (this.dead > 0 ? 4 : 0) | (this.tumble > 0 ? 8 : 0) | (this.boosted > 0 ? 16 : 0),
      held: this.held, using: this.using, mv: this.using ? r([this.in.mx, this.in.mz]) : undefined, cp: this.checkpoint, em: this.emoteT > 0 ? this.emote : 0, tl: this.tell || undefined }; // tl: something only this shaker's own computer can judge
  }
}
const mul4 = (a, s) => a.map((x) => x * s);
