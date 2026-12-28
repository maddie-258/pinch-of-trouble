// A pretend player who knows nothing about the room and only does what the screen says: walk to the glow, press the button shown.
import { Bot, flat } from '../src/sim/bot.js';
import kitchenBrain from '../src/levels/house/kitchen.bot.js';
import { Guide as KitchenGuide } from '../src/levels/house/kitchen.guide.js';
import diningBrain from '../src/levels/house/dining.bot.js';
import { Guide as DiningGuide } from '../src/levels/house/dining.guide.js';
import livingBrain from '../src/levels/house/living.bot.js';
import { Guide as LivingGuide } from '../src/levels/house/living.guide.js';
import laundryBrain from '../src/levels/house/laundry.bot.js';
import { Guide as LaundryGuide } from '../src/levels/house/laundry.guide.js';
import { emptyInput } from '../src/sim/player.js';
import { makeSim } from './helpers.js';
export const BRAINS = { kitchen: kitchenBrain, dining: diningBrain, living: livingBrain, laundry: laundryBrain }, GUIDES = { kitchen: KitchenGuide, dining: DiningGuide, living: LivingGuide, laundry: LaundryGuide };
export const rng = (s) => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, (s >>> 0) / 4294967296);
export class Follower {
  /** @param how { slow: reaction time in s, idle: chance per second of standing still, wander: chance per second of walking off, deaf: chance per second of doing the wrong thing } */
  constructor(sim, me, solo, how = {}, seed = 1) { this.sim = sim; this.me = me; this.how = how; this.r = rng(seed); const brain = BRAINS[sim.level.id]; this.guide = new GUIDES[sim.level.id](sim, me, solo); this.legs = new Bot(sim, me, { nodes: brain.nodes, links: brain.links, busy: () => true, think: (b) => this.act(b) }); this.pause = 0; this.stray = 0; this.log = []; this.rT = 0; }
  think(dt) {
    const g = this.guide.update(dt), key = `${g.goal} | ${g.tip} [${g.keys}]`; if (this.log.at(-1)?.[1] !== key) this.log.push([+this.sim.time.toFixed(1), key]);
    if (g !== this.seen) { (this.queue ??= []).push([this.sim.time + (this.how.slow || .15), g]); this.seen = g; } while (this.queue.length && this.queue[0][0] <= this.sim.time) this.see = this.queue.shift()[1];
    const p = this.sim.players[this.me], h = this.how; if (!p.alive) { this.queue = []; this.see = null; } if (this.pause <= 0 && this.stray <= 0) { if (this.r() < (h.idle || 0) * dt) this.pause = 3 + this.r() * 9; else if (this.r() < (h.wander || 0) * dt) { this.stray = 1 + this.r() * 3; this.dir = this.r() * 6.28; this.wild = this.r() < .5; } } this.pause -= dt; this.stray -= dt;
    if (g.lost || g.stuck) { this.rT += dt; if (this.rT > 1.5) { this.rT = 0; this.resets = (this.resets || 0) + 1; p.invuln = 0; p.die('stuck'); } } else this.rT = 0;
    this.legs.tries = 0; this.legs.patience = 0; this.legs.stuck = 0; return this.legs.think(dt); // a person never gives up and restarts by themselves
  }
  act(b) {
    const now = this.guide.now, g = this.see && now && now.tip === this.see.tip ? now : this.see, o = b.out, f = b.me.feet; if (!g || this.pause > 0) return; if (g.ride && now?.ride && now !== g && !g.keys.includes('Space')) g.at = now.keys[0] === 'Space' ? f : now.at; // the mark rides along
    if (this.stray > 0) { b.steer(f[0] + Math.sin(this.dir) * 3, f[2] + Math.cos(this.dir) * 3, { bold: this.wild }); o.spray = this.wild; o.jump = this.r() < .1; return; }
    const key = (k) => g.keys.includes(k); if (g.land) { b.steer(g.at[0], g.at[2], { bold: true, hop: false }); const v = b.me.vel[1]; o.jump = v < -3 && f[1] < 1.5 - v * (.16 + (this.how.late || 0) * this.r()); return; } if (g.glide2) { if (f[1] > 3.5) b.steer(g.at[0], g.at[2], { bold: true, hop: false }); return; } // press as you land; steer in the air
    if (g.flee) { b.steer(g.at[0], g.at[2], { bold: true, hop: true, stop: .1 }); o.dash = key('Q') && this.r() < .05; return; } if (g.move) { if (g.look) o.aim = g.look.map((v, i) => v - b.me.nozzle[i]); o.spray = key('Shift'); b.steer(g.at[0], g.at[2], { bold: true, hop: true }); return; }
    if (key('Shift') && g !== now) { o.spray = true; if (g.look) o.aim = g.look.map((v, i) => v - b.me.nozzle[i]); return; } // still doing the last thing until the new tip sinks in
    if (g.look) { o.aim = g.look.map((v, i) => v - b.me.nozzle[i]); o.look = Math.atan2(g.look[0] - f[0], g.look[2] - f[2]); }
    if (key('Space') && b.me.grounded) { if (this.jumped === g && this.sim.time - this.jt < .6) return; this.jumped = g; this.jt = this.sim.time; return b.hopTo(g.at, { dash: g.dash ? 3 : 0 }); }
    if (g.carry) { o.grab = true; b.steer(g.at[0], g.at[2], { bold: true, stop: .15 }); return; } if (g.let) return; if (g.grab) { o.grab = true; b.steer(g.at[0], g.at[2], { bold: true }); return; }
    if (g.glide) { o.grab = true; const d = [g.at[0] - f[0], g.at[2] - f[2]], l = Math.hypot(...d) || 1; o.mx = d[0] / l; o.mz = d[1] / l; return; } if (g.slide) { b.steer(g.at[0], g.at[2], { bold: true, hop: false }); return; }
    if (g.hold) { o.grab = flat(f, g.at) < 1.3; b.steer(g.at[0], g.at[2], { hop: false }); return; }
    const close = g.at && flat(g.at, f) < Math.min(.3, g.r); if (key('Shift') && flat(g.at, f) < g.r + .2) { o.spray = true; if (!close && !g.wait) b.steer(g.at[0], g.at[2], { hop: false, bold: false }); return; }
    if (g.at && !close && !(g.wait && flat(g.at, f) < .35)) b.steer(g.at[0], g.at[2], { bold: true, stop: .1 });
  }
}
/** Play the whole room. solo: the computer partner has the other half. Otherwise two of these pretend players share it. */
export async function follow(me, solo, how, seed, limit = 420, room = 'kitchen') {
  const sim = await makeSim({ room }), brain = BRAINS[room], a = new Follower(sim, me, solo, how, seed), b = solo ? new Bot(sim, 1 - me, brain) : new Follower(sim, 1 - me, false, how, seed + 99); if (solo) b.guide = a.guide; let last = [0, ''], worst = [0, ''];
  while (!sim.S.done && sim.time < limit) {
    sim.players[me].in = a.think(1 / 60); sim.players[1 - me].in = b.think(1 / 60); sim.step(); for (const e of sim.events) if (e.type === 'die') a.log.push([+sim.time.toFixed(1), `  ${e.p ? 'Pepper' : 'Salt'} restarts (${e.why})`]); sim.events.length = 0;
    const goal = a.guide.now.goal; if (goal !== last[1]) { if (sim.time - last[0] > worst[0]) worst = [sim.time - last[0], last[1]]; last = [sim.time, goal]; }
  }
  const at = sim.players.map((p) => p.feet.map((x) => +x.toFixed(1)).join(',')).join(' | ');
  return { sim, a, b, done: !!sim.S.done, time: sim.time, worst, text: `${sim.S.done ? 'done' : 'STUCK'} ${sim.time.toFixed(0)}s, me ${me ? 'Pepper' : 'Salt'} ${solo ? 'solo' : 'friends'} ${JSON.stringify(how)} slowest ${worst[0].toFixed(0)}s "${worst[1]}" resets ${a.resets || 0}/${solo ? b.lostCount || 0 : b.resets || 0} at ${at}\n    ${a.log.slice(-7).map((l) => l.join(' ')).join('\n    ')}${solo ? '\n    robot says: ' + b.text : '\n    other: ' + b.log.slice(-3).map((l) => l.join(' ')).join(' / ')}` };
}
