// The computer partner in solo games. It presses the same "keys" a person has (see emptyInput) and has no special powers.
// This file knows how to walk, hop, boost and carry; what to do in a room lives with the level (kitchen.bot.js).
import { emptyInput } from './player.js';
import { sub, len } from './vec.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export class Bot {
  /** @param brain { nodes: {id:[x,y,z]}, links: [[from, to, 'walk'|'jump'|'drop', open?, {dash, cost, oneWay}]], think(bot) } */
  constructor(sim, index, brain) {
    this.sim = sim; this.brain = brain; this.nodes = brain.nodes; this.into = {};
    for (const [a, b, kind, open, o = {}] of brain.links) {
      const add = (x, y) => (this.into[y] ??= []).push({ from: x, to: y, kind, open, cost: len(sub(this.nodes[x], this.nodes[y])) + (o.cost || 0), dash: o.dash || 0 });
      add(a, b); if (kind === 'walk' && !o.oneWay) add(b, a);
    }
    this.take(index);
  }
  /** Drive this shaker from now on. */
  take(index) {
    this.index = index; this.hop = null; this.route = null; this.path = null; this.mem = {}; this.timers = {}; this.slow = 0; this.still = 0; this.stuck = 0; this.jumpT = 0; this.text = ''; this.textT = 0; this.wait = 0; this.time = 0; this.mark = null; this.idle = 0; this.call = 0; this.lastHuman = null; this.patience = 0; this.tries = 0; this.out = emptyInput(); this.fresh = true;
  }
  get me() { return this.sim.players[this.index]; }
  get human() { return this.sim.players[1 - this.index]; }
  /** What it is saying right now: shown for a while, then repeated now and then for as long as it stays true. */
  get speech() { const t = this.textT % (this.patience > 6 ? 9 : 16); return this.text && t > .35 && t < 6.5 ? this.text : ''; }
  say(text) { this.said = text; }

  think(dt) {
    const o = this.out = { ...emptyInput(), aim: this.me.in.aim || [0, 0, 1] }, me = this.me; this.dt = dt; this.time += dt; this.said = ''; this.want = false; this.wait += dt;
    if (!me.alive) { this.hop = this.route = null; this.mem = {}; this.stuck = 0; this.mark = null; return o; }
    if (this.human.grounded && this.human.alive) this.lastHuman = this.human.feet;
    if (this.human.emoteT > 1.5 && !this.hailed) { this.hailed = true; this.lift = this.call > 0; this.call = 8; } if (this.human.emoteT < 1) this.hailed = false; this.call = Math.max(0, this.call - dt); // F: come here. F again: lift me
    // How long has the player been standing about? Then we take the lead and speak up sooner
    const hv = this.human.vel; this.patience = Math.hypot(hv[0], hv[2]) > 1 || this.human.spraying || !this.human.alive ? 0 : this.patience + dt;
    this.speedNow = Math.hypot(me.vel[0], me.vel[2]);
    if (this.hop) this.runHop(); else if (!this.climbOff() && !this.offMap()) this.brain.think(this);
    if (this.patience > 7 && !this.hop) this.explain();
    // The player is told to wait for us, yet we have nothing to say: whatever we are doing is not working, so start afresh beside them
    if (this.held('mute', !!this.guide?.now?.wait && !this.said && !me.held && this.human.grounded) > 8) { this.held('mute', false); this.rejoin(); }
    if (!o.mx && !o.mz && !o.spray && o.look === undefined) { const h = sub(this.human.pos, me.pos); if (Math.hypot(h[0], h[2]) < 14) o.look = Math.atan2(h[0], h[2]); }
    if (this.said !== this.text) { this.text = this.said; this.textT = 0; } else this.textT += dt;
    this.watchdog(dt); return o;
  }
  /** Landed on the player's head? Step off, towards wherever there is floor. */
  climbOff() {
    const me = this.me, h = this.human; if (!me.grounded || me.groundBody?.handle !== h.body.handle) { this.off = null; return false; }
    if (!this.off) { const p = h.feet, a0 = Math.atan2(me.pos[0] - p[0], me.pos[2] - p[2]); this.off = [0, 1, -1, 2, -2, 3, -3, 4].map((k) => a0 + k * .785).map((a) => [Math.sin(a), Math.cos(a)]).find((d) => this.floor(p[0] + d[0] * 1.2, p[2] + d[1] * 1.2, p[1]) !== null && this.ray([p[0], p[1] + .5, p[2]], [d[0], 0, d[1]], 1.4) === null) || [Math.sin(a0), Math.cos(a0)]; }
    this.out.mx = this.off[0]; this.out.mz = this.off[1]; return true;
  }
  /** Up on something that is no part of any plan? Say so and get down. If there is no way down, reappear beside the player. */
  offMap() {
    const me = this.me; if (this.time > (this.offT || 0)) { this.offT = this.time + .2; this.lostHere = me.grounded && !this.brain.busy?.(this) && !this.nearest(me.feet); }
    const t = this.held('off', !!this.lostHere); if (t < .5) return false; if (t > 5) { this.rejoin(); return true; } this.say('Oops, wrong place. Coming down!'); this.want = true; this.comeDown(); return true;
  }
  /** Tell the player what their screen guide says they should do, and look that way. */
  explain() {
    const g = this.guide?.now; if (!g?.tip || g.lost) return false; const mine = ['Salt', 'Pepper'][this.index]; if (g.tip.includes(mine) || g.wait) return false;
    this.said = g.tip; const o = this.out, at = g.look || g.at; if (at && !o.mx && !o.mz && !o.spray) this.point(at); return true;
  }
  /** Vanish in a puff and turn up next to the player, or at their checkpoint if there is no safe floor beside them. */
  rejoin() {
    const h = this.human, f = h.feet; let spot = null; if (h.alive && h.grounded && (this.brain.safe?.(this.sim, h) ?? true)) for (let k = 0; k < 8 && !spot; k++) { const a = h.yaw + 2.4 + k * .785, d = [Math.sin(a), 0, Math.cos(a)], y = this.floor(f[0] + d[0] * 1.15, f[2] + d[2] * 1.15, f[1]); if (y !== null && Math.abs(y - f[1]) < .3 && this.walkable(f, [f[0] + d[0] * 1.5, y, f[2] + d[2] * 1.5])) spot = [f[0] + d[0] * 1.15, y, f[2] + d[2] * 1.15]; }
    this.me.checkpoint = h.checkpoint; this.me.back = spot; this.lost(true);
  }
  /** Turn towards something, to show where to go. */
  point(at) { const p = this.me.pos; this.out.look = Math.atan2(at[0] - p[0], at[2] - p[2]); }
  /** Seconds a condition has been true without a break. */
  held(name, on) { const t = this.timers[name]; if (!on) { delete this.timers[name]; return 0; } this.timers[name] ??= this.time; return this.time - this.timers[name]; }

  // ---- eyes ---------------------------------------------------------------------
  ray(o, d, max, dynamic = false) {
    const R = this.sim.R, own = this.own ??= new Set(this.sim.players.map((p) => p.collider.handle)), F = R.QueryFilterFlags;
    this.r ??= new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); this.r.origin = { x: o[0], y: o[1], z: o[2] }; this.r.dir = { x: d[0], y: d[1], z: d[2] };
    const hit = this.sim.world.castRay(this.r, max, true, F.EXCLUDE_SENSORS | (dynamic ? 0 : F.EXCLUDE_DYNAMIC), undefined, undefined, undefined, (c) => !own.has(c.handle)); return hit ? hit.timeOfImpact : null;
  }
  floor(x, z, y) { const t = this.ray([x, y + .7, z], [0, -1, 0], 2); return t === null || this.brain.danger?.(this.sim, x, z, y + .7 - t) ? null : y + .7 - t; }
  /** Can we stroll from a to b in a straight line: no wall, no hole, no big step, nothing hot? */
  walkable(a, b) {
    const d = [b[0] - a[0], 0, b[2] - a[2]], l = Math.hypot(d[0], d[2]); if (Math.abs(a[1] - b[1]) > Math.max(.75, l * .95)) return false; if (l < .3) return true; const u = [d[0] / l, 0, d[2] / l];
    for (const w of [0, .3, -.3]) if (this.ray([a[0] + u[2] * w, Math.max(a[1], b[1]) + .6, a[2] - u[0] * w], u, l) !== null) return false; // room for our shoulders too
    let y = a[1], gap = 0; for (let s = .3; s < l; s += .3) { const f = this.floor(a[0] + u[0] * s, a[2] + u[2] * s, y); if (f === null) { if (++gap > 1) return false; continue; } gap = 0; if (Math.abs(f - y) > .4) return false; y = f; } return Math.abs(y - b[1]) < .8;
  }

  // ---- feet ---------------------------------------------------------------------
  /** Lean on the stick towards x,z. Careful unless told otherwise: stops at edges and hot glass, hops over small things. */
  steer(x, z, { bold = false, stop = .1, hop = true } = {}) {
    const p = this.me.feet, o = this.out, dx = x - p[0], dz = z - p[2], l = Math.hypot(dx, dz); if (l < stop) return true;
    const s = Math.min(1, l / .5) / l; this.want = l > .5;
    const hole = (r) => this.floor(p[0] + dx / l * Math.min(l, r), p[2] + dz / l * Math.min(l, r), p[1]) === null;
    if (!bold && this.me.grounded && hole(.6) && hole(.9) && this.floor(p[0], p[2], p[1]) !== null) return false; // a mere crack is fine
    o.mx = dx * s; o.mz = dz * s;
    this.slow = hop && this.me.grounded && l > .5 && this.speedNow < .8 ? this.slow + this.dt : 0; if (this.slow > .28) { this.jumpT = .4; this.slow = 0; }
    this.jumpT -= this.dt; o.jump = this.jumpT > 0; return false;
  }
  hopTo(to, { jump = true, dash = 0, drop = false } = {}) { this.hop = { to, jump, dash, drop, t: 0 }; this.route = null; this.runHop(); }
  runHop() {
    const h = this.hop, me = this.me, o = this.out; h.t++; const p = me.feet, dx = h.to[0] - p[0], dz = h.to[2] - p[2], l = Math.hypot(dx, dz) || 1, s = Math.min(1, l / .5) / l; o.mx = dx * s; o.mz = dz * s;
    o.jump = h.jump && h.t > 1 && h.t < 33; o.dash = !!h.dash && h.t === h.dash;
    if (h.t > 14 && me.grounded && !(h.drop && p[1] > h.to[1] + .9) || h.t > 220) this.hop = null;
  }

  // ---- finding the way ------------------------------------------------------------
  costs(target) {
    const c = { [target]: 0 }, next = {}, todo = new Set([target]);
    while (todo.size) { let n = null; for (const k of todo) if (n === null || c[k] < c[n]) n = k; todo.delete(n); for (const l of this.into[n] || []) { if (l.open && !l.open(this.sim.S)) continue; const v = c[n] + l.cost; if (!(v >= c[l.from])) { c[l.from] = v; next[l.from] = l; todo.add(l.from); } } }
    return { c, next };
  }
  /** Node to walk to first. Also used to ask "which node is that player at". */
  nearest(feet, c = null) {
    let best = null, bv = 1e9; for (const id in this.nodes) { const n = this.nodes[id], d = flat(n, feet); if (Math.abs(n[1] - feet[1]) > .75 || d > 9 || c && c[id] === undefined) continue; const v = d + (c ? c[id] : 0); if (v < bv && (d < .3 || this.walkable(feet, n))) { bv = v; best = id; } } return best;
  }
  /** Walk to a named place. True on arrival. */
  goto(target, tol = .3) {
    const me = this.me, f = me.feet; if (!me.grounded && !this.route) return false;
    if (!this.route || this.route.target !== target || (this.time > this.route.until && me.grounded)) {
      const { c, next } = this.costs(target), at = this.nearest(f, c); this.route = { target, next, at, until: this.time + .5 }; if (!at) this.want = true;
    }
    const r = this.route; if (!r.at) { this.comeDown(); return false; } const n = this.nodes[r.at], last = r.at === target;
    if (flat(n, f) < (last ? tol : .38) && Math.abs(n[1] - f[1]) < .8) {
      if (last) { this.steer(n[0], n[2]); return true; }
      const l = r.next[r.at]; if (!l || !me.grounded) return false; if (l.open && !l.open(this.sim.S)) { this.route = null; return false; }
      if (l.kind === 'walk') { r.at = l.to; r.until = this.time + .8; } else { this.hopTo(this.nodes[l.to], { jump: l.kind === 'jump', drop: l.kind === 'drop', dash: l.dash }); return false; }
    }
    const m = this.nodes[r.at]; this.steer(m[0], m[2]); return false;
  }
  /** Standing on something that is not on the map, like the rolling pin: hop down to the closest place that is. */
  comeDown() {
    const f = this.me.feet, T = this.time; let best = null, bd = 9; if (!this.cd || T - this.cd.last > 1) this.cd = { from: f, t: T, skip: new Set(), id: null }; const c = this.cd; c.last = T;
    if (flat(c.from, f) > .8) { c.from = f; c.t = T; } else if (T - c.t > 1.5 && c.id) { if (c.skip.size > 5) c.skip.clear(); c.skip.add(c.id); c.t = T; } // something is in the way: try the next closest
    for (const id in this.nodes) { const n = this.nodes[id], d = flat(n, f), drop = f[1] - n[1]; if (drop > -.3 && drop < 5.4 && d + drop < bd && !c.skip.has(id)) { bd = d; best = n; c.id = id; } } if (best) this.steer(best[0], best[2], { bold: true });
  }
  /** Keep the human company without crowding them. */
  near(dist = 1.7) {
    const t = this.lastHuman; if (!t) return false; const f = this.me.feet, d = flat(t, f), same = Math.abs(t[1] - f[1]) < .8;
    if (same && d < dist + (this.mem.moving ? 0 : .7)) { this.mem.moving = false; if (d < .75) this.steer(f[0] + (f[0] - t[0]) * 2, f[2] + (f[2] - t[2]) * 2, { hop: false }); return true; }
    this.mem.moving = true; if (this.time > (this.seeT || 0)) { this.seeT = this.time + .25; this.see = this.walkable(f, t); this.theirs = this.see ? null : this.nearest(t); }
    if (this.see) this.steer(t[0], t[2]); else if (this.theirs) { if (this.goto(this.theirs)) this.want = false; } else if (!this.nearest(f)) this.comeDown(); return false;
  }

  // ---- working together ------------------------------------------------------------
  /** Spray the human up. dir points at the ledge, so we stand on the other side of them. */
  boost(dir = null) {
    const h = this.human, me = this.me, hf = h.feet, f = me.feet, m = this.mem.boost ??= { t: 0, rest: 0 }; if (h.spraying && m.t === 0) return void this.near(1.2); // they want to lift us instead
    if (m.rest > 0) { m.rest -= this.dt; return; }
    if (m.t === 0) {
      if (h.grounded && f[1] - hf[1] > .6) return void this.steer(hf[0], hf[2], { bold: true }); if (!h.grounded || hf[1] - f[1] > .8) return; const d = flat(hf, f), u = dir || [(hf[0] - f[0]) / (d || 1), 0, (hf[2] - f[2]) / (d || 1)], spot = [hf[0] - u[0], hf[1], hf[2] - u[2]];
      const there = flat(spot, f) < .5 || d > .7 && d < 1.7 && this.speedNow < .8 && this.held('boostWait', true) > 1.6; if (!there) { if (this.walkable(f, spot)) this.steer(spot[0], spot[2]); else this.near(1.1); return; }
      if (this.held('boostReady', Math.hypot(h.vel[0], h.vel[2]) < 1.5) < .35) return;
    }
    m.t += this.dt; this.out.aim = sub(h.pos, me.nozzle); this.out.spray = true;
    if (m.t > 5 || flat(hf, f) > 3.3 || m.t > .5 && h.grounded && hf[1] > f[1] + 1) { m.t = 0; m.rest = 1.6; delete this.timers.boostWait; delete this.timers.boostReady; }
  }
  /** Has the human come to stand where we are working? Then let them have the job for a while. */
  yields(name, at) { if (this.held('y' + name, flat(this.human.feet, at) < 1.1 && Math.abs(this.human.feet[1] - at[1]) < .8) > 1.1) this.timers['Y' + name] = this.time; return this.time - (this.timers['Y' + name] ?? -99) < 6; }

  /** Never leave the player waiting on a lost partner: if we cannot get anywhere, start again from the furthest checkpoint. */
  watchdog(dt) {
    const p = this.me.pos; if (!this.mark || len(sub(p, this.mark)) > 1.2 || !this.want && !this.hop) { this.mark = p; this.stuck = 0; } else this.stuck += dt;
    const n = Math.floor(this.stuck / 1.3); if (this.stuck === 0) this.tries = 0; // getting nowhere: think again, then back off and take a run at it, then give up quickly
    if (n > this.tries) { this.tries = n; this.route = this.hop = null; if (n > 1) delete this.mem.job; if (n > 1 && this.me.grounded) { const a = this.me.yaw + 2.2 + n, f = this.me.feet, to = [f[0] + Math.sin(a), f[1], f[2] + Math.cos(a)]; if (this.floor(to[0], to[2], f[1]) !== null) this.hopTo(to); } }
    if (this.stuck > 6) this.rejoin();
  }
  lost(placed = false) { const me = this.me; if (!placed) me.checkpoint = Math.max(me.checkpoint, this.human.checkpoint); me.invuln = 0; me.die('lost'); this.stuck = 0; this.timers = {}; this.lostCount = (this.lostCount || 0) + 1; }
}
export { flat };
