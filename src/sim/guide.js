// What every room's guide shares: remembering who you are, noticing when you get nowhere, and finding the next leg of the way.
// A room's own guide (levels/**.guide.js) adds think(me, partner), which says what to do next.
import { Bot, flat } from './bot.js';
export const NAME = ['Salt', 'Pepper'];
export class GuideBase {
  /** @param solo the computer partner plays the other half, and it always lets you go first */
  constructor(sim, me, solo, brain) { this.sim = sim; this.solo = solo; this.N = brain.nodes; this.map = new Bot(sim, me, brain); this.take(me); }
  take(me) { this.me = me; this.mem = {}; this.now = null; this.t = 0; this.best = 1e9; this.stale = 0; this.map.take(me); }

  /** @returns { goal, tip, keys: ['Space'|'Shift'|'E'|'Q'|'R'|'W'], at: where to go, look: what to face, r: how close is close enough, wait: nothing to press now } */
  update(dt) {
    const p = this.sim.players[this.me]; this.t -= dt; if (this.now && this.t > 0) return this.now; this.t = .1;
    if (!p.alive) { this.t = 0; this.stale = 0; this.best = 1e9; return this.now = { goal: this.now?.goal || '', tip: '', keys: [], wait: true }; }
    // Mid-jump the last tip stays up
    const n = this.think(p, this.sim.players[1 - this.me]); if (n && (n.tip !== undefined || !this.now)) this.now = { keys: [], r: .5, tip: '', wait: !n.tip, ...n }; const g = this.now ??= { goal: '', tip: '', keys: [], wait: true };
    // No nearer to the mark for a long time: mention the way back
    const d = g.at ? flat(g.at, p.feet) + Math.abs(g.at[1] - p.feet[1]) : 0, key = g.goal + (g.wait ? 1 : 0); if (g.wait || d < 1.2 || d < this.best - .5 || key !== this.key) { this.best = d; this.key = key; this.stale = 0; } else this.stale += .1;
    g.stuck = this.stale > 25; return g;
  }

  /** The next leg of the way to a named place: as far as you can walk in a straight line, or the next jump. */
  way(to, tip, o = {}) {
    const m = this.map, N = this.N, f = this.sim.players[this.me].feet, { c, next } = m.costs(to), at = m.nearest(f, c); if (!at) return { tip, at: N[to], ...o };
    const legs = [at]; let l = null; for (let n = at; n !== to;) { l = next[n]; if (!l || l.kind !== 'walk') break; legs.push(n = l.to); l = null; }
    const end = N[legs.at(-1)]; if (l && flat(end, f) < (l.kind === 'drop' ? 1.7 : .8)) return l.kind === 'drop' ? { tip: o.drop || 'Drop down', at: N[l.to] } : { tip: o.jump || 'Jump across', keys: ['Space'], at: N[l.to] };
    if (!l && flat(end, f) < (o.r ?? .5)) return { tip, at: end, ...o, here: true };
    let k = legs.length - 1; while (k > 0 && !m.walkable(f, N[legs[k]])) k--; return { tip, at: N[legs[k]], ...o, keys: [], look: undefined, wait: false };
  }
}
