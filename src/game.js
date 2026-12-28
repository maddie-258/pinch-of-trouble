// One running game: owns the simulation, exchanges state with the friend, and feeds the view.
import { Sim } from './sim/sim.js';
import { emptyInput } from './sim/player.js';
import { T } from './sim/tuning.js';
import { Bot } from './sim/bot.js';

const SAVE = 'pot.save.v1';
export const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE)); } catch { return null; } };
export const putSave = (s) => { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch {} };
export const clearSave = () => { try { localStorage.removeItem(SAVE); } catch {} };

export class Game {
  /** @param o { R, room (levels/index.js), net|null, me: 0|1, resume, onDone: called on both computers when the room is finished } */
  constructor(o) {
    Object.assign(this, o); const { level, geo, brain, Guide } = o.room; this.level = level; this.solo = !o.net; this.active = o.me; this.running = false; this.acc = 0; this.events = []; this.buf = []; this.sendT = 0; this.snapT = 0; this.clock = null; this.delay = 95; this.time = o.resume?.time || 0;
    this.host = this.solo || o.net.isHost;
    this.sim = new Sim(o.R, level, geo, { host: this.host, local: this.solo ? [0, 1] : [this.me] });
    if (o.resume) this.restore(o.resume);
    this.bot = this.solo && !o.quiet ? new Bot(this.sim, 1 - o.me, brain) : null;
    this.guide = !o.quiet ? new Guide(this.sim, o.me, this.solo) : null;
    if (this.bot) this.bot.guide = this.guide; // it reads your on-screen guide, so it can tell you what to do
    this.arts = Object.fromEntries(this.sim.artifacts.map((a) => [a.id, this.sim.S['art_' + a.id]]));
    if (this.net) { this.onFast = (m) => this.fast(m); this.onMsg = (m) => this.msg(m); this.net.on('fast', (m) => this.onFast?.(m)); this.net.on('msg', (m) => this.onMsg?.(m)); }
  }
  get player() { return this.sim.players[this.active]; }
  get friend() { return this.sim.players[1 - this.active]; }
  swap() { if (!this.solo) return; const p = this.player; p.in = { ...p.in, mx: 0, mz: 0, jump: false, dash: false, emote: 0 }; this.active = 1 - this.active; this.bot?.take(1 - this.active); this.guide?.take(this.active); this.events.push({ type: 'swap', p: this.active }); }

  state() { return { level: this.level.id, S: this.sim.snapshot().S, cp: this.sim.players.map((p) => p.checkpoint), time: this.time }; }
  restore(r) {
    Object.assign(this.sim.S, r.S);
    this.sim.players.forEach((p, i) => { p.checkpoint = Math.min(r.cp[i], this.level.checkpoints.length - 1); const c = this.level.checkpoints[p.checkpoint]; if (p.local) p.teleport([c.spawn[0] + (i ? 0.45 : -0.45), c.spawn[1] + T.ride, c.spawn[2]], c.yaw || 0); });
    this.level.onRestore?.(this.sim);
  }
  /** A mistake in the tips or in the robot must never freeze the game. */
  safely(f) { try { f(); } catch (e) { if (!this.oops) console.error(e); this.oops = (this.oops || 0) + 1; } }
  save() { if (this.host && !this.sim.S.done) putSave(this.state()); }

  /** @param input what this computer's keyboard and mouse say */
  update(dt, input) {
    if (!this.running) return 0;
    this.acc = Math.min(this.acc + dt, 0.12); let steps = 0;
    this.time += dt; this.safely(() => this.guide?.update(dt));
    while (this.acc >= T.dt) {
      this.acc -= T.dt; steps++;
      this.player.in = input; if (this.bot) this.safely(() => { this.friend.in = this.bot.think(T.dt); }); if (this.net) this.interpolate();
      this.prev = this.sim.players.map((p) => ({ p: p.pos, q: p.rot }));
      this.prevProps = this.sim.props.map((p) => ({ p: p.pos, q: p.rot })); this.prevMovers = Object.fromEntries(Object.entries(this.sim.movers).map(([n, m]) => [n, { p: m.pos, q: m.rot }]));
      this.sim.step();
      for (const e of this.sim.events) { this.events.push(e); if (this.net && e.type !== 'grab') this.net.send({ t: 'ev', e }); if (e.type === 'checkpoint' || e.type === 'win') this.save(); if (e.type === 'levelDone') this.onDone?.(this); }
      this.sim.events.length = 0;
    }
    for (const a of this.sim.artifacts) if (this.sim.S['art_' + a.id] && !this.arts[a.id]) { this.arts[a.id] = 1; this.events.push({ type: 'artifact', id: a.id }); this.save(); }
    if (this.net?.up) {
      this.sendT += dt; this.snapT += dt;
      if (this.sendT > 1 / 32) {
        this.sendT = 0; const m = { s: this.player.pack(), at: Math.round(this.sim.time * 1000) };
        if (this.host && this.snapT > 1 / 21) { this.snapT = 0; m.w = this.sim.snapshot(); }
        this.net.sendFast(m);
      }
    }
    return steps;
  }

  fast(m) {
    const now = performance.now(), off = now - m.at;
    this.clock = this.clock === null || off < this.clock - 250 || off > this.clock + 600 ? off : Math.min(off, this.clock + 0.4); // earliest arrival wins
    // Buffer just as much as this connection needs: a steady line stays snappy, a jittery one stays smooth
    this.late = Math.max(off - this.clock, (this.late ?? 40) * 0.992); this.delay += (Math.min(260, Math.max(75, this.late + 60)) - this.delay) * 0.06;
    this.buf.push({ at: m.at, s: m.s }); if (this.buf.length > 40) this.buf.shift();
    if (m.w && !this.host) this.sim.applySnapshot(m.w, m.at);
  }
  /** Show the friend a fraction of a second in the past, which hides uneven delivery. */
  interpolate() {
    const b = this.buf; if (!b.length) return;
    const t = performance.now() - this.clock - this.delay, r = this.sim.players[1 - this.me]; if (!this.host) this.sim.playback(t);
    while (b.length > 2 && b[1].at <= t) b.shift();
    const a = b[0], c = b[1];
    if (!c || t <= a.at) { const k = Math.min(0.12, Math.max(0, (t - a.at) / 1000)); r.net = { ...a.s, p: a.s.p.map((x, i) => x + (a.s.f & 4 ? 0 : a.s.v[i] * k)) }; return; }
    const k = Math.min(1.3, (t - a.at) / (c.at - a.at || 1)), jump = Math.hypot(...a.s.p.map((x, i) => c.s.p[i] - x)) > 3;
    if (jump) { r.net = c.s; return; }
    const s = a.s.q.reduce((n, x, i) => n + x * c.s.q[i], 0) < 0 ? -1 : 1, q = a.s.q.map((x, i) => x + (c.s.q[i] * s - x) * k), l = Math.hypot(...q);
    r.net = { ...c.s, p: a.s.p.map((x, i) => x + (c.s.p[i] - x) * k), q: q.map((x) => x / l), aim: a.s.aim.map((x, i) => x + (c.s.aim[i] - x) * k) };
  }
  msg(m) { if (m.t === 'ev') { const e = m.e; if (e && typeof e.type === 'string') { this.events.push({ ...e, far: true }); if (e.type === 'levelDone') this.onDone?.(this); } } else if (m.t === 'fast') this.fast(m.m); }
  takeEvents() { return this.events.splice(0); }
  end() { this.running = false; this.onFast = this.onMsg = null; this.sim.free(); }
}
