// Tells one player what to do next: a goal, one short tip, the button for it, and the spot to glow. It reads the room the same
// way the computer partner does (kitchen.bot.js), so what you are told always fits what the partner is about to do.
import { BUTTONS, HOOD_PADS, hoodPose, C, SHELF, ISLAND } from './kitchen.js';
import brain, { zone, rank, TOWERS, onTower, towerTop, scaleMoves } from './kitchen.bot.js';
import { Bot, flat } from '../../sim/bot.js';

const NAME = ['Salt', 'Pepper'], N = brain.nodes, W = { left: 1, soap: 1, sink: 1 };
const ICE = [7.6, 10.6, -15.3], NOSE = [6.4, 11.4, -18.4], PLATE = [-3.7, ISLAND + .4, 2];
export class Guide {
  /** @param solo the computer partner plays the other half, and it always lets you go first */
  constructor(sim, me, solo = false) { this.sim = sim; this.solo = solo; this.map = new Bot(sim, me, brain); this.take(me); }
  take(me) { this.me = me; this.mem = {}; this.now = null; this.t = 0; this.best = 1e9; this.stale = 0; this.map.take(me); }

  /** @returns { goal, tip, keys: ['Space'|'Shift'|'E'|'Q'|'R'|'W'], at: where to go, look: what to face, r: how close is close enough, wait: nothing to press now } */
  update(dt) {
    const p = this.sim.players[this.me]; this.t -= dt; if (this.now && this.t > 0) return this.now; this.t = .1;
    if (!p.alive) { this.t = 0; this.stale = 0; this.best = 1e9; return this.now = { goal: this.now?.goal || '', tip: '', keys: [], wait: true }; }
    const n = this.think(p, this.sim.players[1 - this.me]); if (n) this.now = { keys: [], r: .5, ...n }; const g = this.now ??= { goal: '', tip: '', keys: [], wait: true };
    // No nearer to the mark for a long time: mention the way back
    const d = g.at ? flat(g.at, p.feet) + Math.abs(g.at[1] - p.feet[1]) : 0, key = g.goal + (g.wait ? 1 : 0); if (g.wait || d < 1.2 || d < this.best - .5 || key !== this.key) { this.best = d; this.key = key; this.stale = 0; } else this.stale += .1;
    g.stuck = this.stale > 25; return g;
  }

  /** The next leg of the way to a named place: as far as you can walk in a straight line, or the next jump. */
  way(to, tip, o = {}) {
    const m = this.map, S = this.sim.S, f = this.sim.players[this.me].feet, { c, next } = m.costs(to), at = m.nearest(f, c); if (!at) return { tip, at: N[to], ...o };
    const legs = [at]; let l = null; for (let n = at; n !== to;) { l = next[n]; if (!l || l.kind !== 'walk') break; legs.push(n = l.to); l = null; }
    const end = N[legs.at(-1)]; if (l && flat(end, f) < (l.kind === 'drop' ? 1.7 : .8)) return l.kind === 'drop' ? { tip: o.drop || 'Drop down', at: N[l.to] } : l.dash ? { tip: 'Jump, then press Q in the air to dash across', keys: ['Space', 'Q'], at: N[l.to], dash: true } : { tip: o.jump || 'Jump across', keys: ['Space'], at: N[l.to] };
    if (!l && flat(end, f) < (o.r ?? .5)) return { tip, at: end, ...o, here: true };
    let k = legs.length - 1; while (k > 0 && !m.walkable(f, N[legs[k]])) k--; return { tip, at: N[legs[k]], ...o, keys: [], look: undefined, wait: false };
  }

  think(p, o) {
    const sim = this.sim, S = sim.S, m = this.mem, f = p.feet, q = o.feet, you = NAME[1 - this.me], salt = this.me === 0, first = this.solo || salt, on = (w, k) => sim.onSpot(w, BUTTONS[k].pos, BUTTONS[k].r);
    if (p.grounded || !m.z) m.z = zone(sim, f, m.z); if (o.grounded || !m.o) m.o = zone(sim, q, m.o); const z = m.z, h = m.o, zr = rank[z], hr = rank[h], go = (n, tip, x) => this.way(n, tip, x);
    const G = (goal, x) => ({ goal, ...x }), hold = (x, tip) => (x.here ? { ...x, tip, wait: true } : x);
    if (p.grounded && !S.hoodDone && f[1] < 5.5 || S.hoodDone && f[2] < -12.5 && p.grounded && h !== 'hood') return G('Get back to your partner', { tip: 'Hold R to go back to your last checkpoint', keys: ['R'], lost: true });

    if (!S.bread) {
      const goal = 'Open the little door in the bread bin';
      if ((p.boosted > 0 || !p.grounded && f[1] > C + 1.6) && f[0] > -12.4) return G(goal, f[1] > 12.7 ? { tip: 'Now move onto the bread bin', keys: ['W'], at: N.bt } : { tip: 'Up you go! Move onto the bread bin when you are above it', at: [f[0], f[1], f[2]], look: N.bt, wait: true });
      if (!p.grounded) return null;
      if (z === 'start') return G(goal, go('b0', f[0] < -14.2 ? 'W walks forward. A and D turn you' : 'Jump over the rolling pin', { jump: 'Jump over the rolling pin' }));
      if (z === 'top') return G(goal, go('bt', 'Stand on the glowing pad'));
      if (h !== 'bin') return G(goal, hold(go('b1', `Wait here for ${you}`), h === 'top' ? `${you} is opening the door` : `Wait here for ${you}`));
      if (first) return G(goal, hold(go('b1', `Stand on the mark. ${you} will spray you up`), `Stay on the mark. ${you} will spray you up`));
      return G(goal, q[0] > -11.4 && Math.abs(q[1] - f[1]) < .9 || o.boosted > 0 ? { tip: `Face ${you} and hold Shift to lift them`, keys: ['Shift'], at: [Math.max(-12, q[0] - 1.1), C, q[2]], look: o.pos, r: .6 } : { tip: `Wait until ${you} stands on the mark by the bread bin`, at: [-12, C, -16.9], wait: true });
    }
    if (!p.grounded && z !== 'sink') return null;
    if (zr < rank.left) return G('Go through the bread bin', S.breadDoor > .95 || z === 'top' ? go('c0', 'Walk through the bread bin') : { tip: 'The door is opening', at: N.b1, wait: true });

    if (W[z] && !S.board) {
      const goal = 'Get one of you across the sink', sp = sim.prop('sponge').pos, aboard = (w) => Math.abs(w[0] - sp[0]) < 1.6 && Math.abs(w[2] - sp[2]) < 1.2 && w[1] > sp[1] - .1 && w[1] < sp[1] + 1.4, A = aboard(f), B = aboard(q);
      if (h === 'ice') return G(goal, hold(go('c2', `${you} is putting out a bridge`), `${you} is putting out a bridge`));
      const rider = A && !B ? true : B && !A ? false : on(p, 'tap') && !on(o, 'tap') && !(this.solo && m.rider) ? false : on(o, 'tap') ? true : first; m.rider = rider && z === 'sink';
      if (z === 'soap') return G(goal, go('tap', 'Drop down again'));
      if (hr < rank.left) return G(goal, hold(go('c0', `Wait here for ${you}`), `Wait here for ${you}`));
      const ready = sp[0] > -3.4 && sp[0] < -1.5;
      if (rider) {
        if (A) {
          if (S.water < .95 && sp[0] < 1.5) return G(goal, { tip: on(o, 'tap') ? 'Stay on the sponge while the sink fills' : `Stay on the sponge. ${you} needs to stand on the tap pad`, at: [sp[0], sp[1] + .3, sp[2]], wait: true });
          if (sp[0] > 1.7) return G(goal, { tip: 'Turn round and jump ashore', keys: ['Space'], at: [4.6, C, -16.3] });
          return G(goal, { tip: 'Turn back to face the bread bin, then hold Shift to row away from it', keys: ['Shift'], at: [sp[0], sp[1] + .3, sp[2]], look: [-6, C + .8, sp[2]] });
        }
        if (!p.grounded) return null;
        if (z === 'sink') return G(goal, { tip: 'Climb onto the sponge', keys: ['Space'], at: [sp[0], sp[1] + .3, sp[2]] });
        const w = go('c2', ready ? 'Go to the edge by the sponge' : 'Wait here until the sponge floats back'); if (!w.here) return G(goal, w);
        return G(goal, ready && (S.water < .4 || S.water > .85) ? { tip: 'Hop down onto the sponge', keys: S.water > .5 ? ['Space'] : [], at: [sp[0], sp[1] + .3, sp[2]] } : { ...w, tip: ready ? 'Wait for the water to go down' : 'Wait here until the sponge floats back', wait: true });
      }
      if (!p.grounded) return null;
      if (z === 'sink') return G(goal, go('c2', 'Climb out by the steel step', { jump: 'Jump up the steel step' }));
      if (!B) return G(goal, on(p, 'tap') ? { tip: 'Step off the pad so the water runs out', at: N.c1 } : { tip: `Wait here until ${you} is on the sponge`, at: N.c1, wait: flat(N.c1, f) < 1 });
      return G(goal, hold(go('tap', 'Stand on the tap pad to fill the sink'), `Stay on the pad while ${you} rows across`));
    }
    if (!p.grounded) return null;
    if (W[z]) return G('Cross the sink', S.boardOut > .98 ? go('d2', 'Walk over the bridge', { jump: 'Jump up the steel step' }) : { tip: 'The bridge is sliding out', at: N.c2, wait: true });
    if (z === 'ice' && !S.board) return G('Bring your partner across', go('d0', 'Stand on the pad to slide out the bridge'));
    if (z === 'ice' && !S.iceGone) {
      const w = salt ? go('d3', 'Go to the front of the ice wall') : go('nose', 'Go to the machine\'s vents'); if (!w.here) return G('Get rid of the ice wall', w);
      return G('Get rid of the ice wall', { ...w, tip: salt ? 'Face the ice and hold Shift. Salt melts it' : 'Face the vents and hold Shift. Pepper makes the machine sneeze', keys: ['Shift'], look: salt ? ICE : NOSE, wait: false });
    }
    if (!S.hobOff && zr <= rank.tower) {
      const goal = 'Get both of you over the hot glass', cool = (s) => s.heatL < .3 && s.heatR < .3;
      if (z === 'ice' || z === 'gap') return G(goal, go('e0', 'Go through the gap'));
      if (z === 'tower') return G(goal, hold(go('hc', 'Stand on the pad to cool the glass'), `Stay on the pad until ${you} is across`));
      if (z === 'hobL') return G(goal, on(o, 'hobB') ? go('hc', 'Keep running!') : go('hb', 'Run to the middle pad')); if (z === 'hobR') return G(goal, go('hc', 'Keep going!'));
      if (z === 'hobM') {
        if (h === 'tower') return G(goal, S.heatR < .3 && on(o, 'hobC') ? go('hc', 'Run across to the other side') : hold(go('hb', `Wait for ${you} to stand on the far pad`), `Wait for ${you} to stand on the far pad`));
        if (h === 'hobM' && on(o, 'hobB') && !first) return G(goal, S.heatR < .3 ? go('hc', 'Run across to the other side') : go('hb', 'Wait for the glass to cool'));
        return G(goal, hold(go('hb', 'Stand on the middle pad'), `Stay on the pad while ${you} crosses`));
      }
      if (on(o, 'hobB') && cool(S)) return G(goal, go('hc', 'Run all the way across while the glass is cool'));
      if (h === 'tower') return G(goal, S.heatL < .3 ? go('hb', 'Run to the middle pad') : go('hb', 'Go to the dark strip by the hot glass'));
      if (h === 'hobM' || h === 'hobL') return G(goal, hold(go('ha', 'Stand on the pad to cool the glass'), `Stay on the pad while ${you} runs across`));
      if (on(o, 'hobA')) return G(goal, S.heatL < .3 ? go('hb', 'Run to the middle pad while the glass is cool') : { tip: 'Wait for the glass to cool', at: N.ej, wait: true });
      if (first && !(on(p, 'hobA') && !this.solo)) return G(goal, hold(go('ej', `Wait here. ${you} will cool the glass`), `Wait here. ${you} will cool the glass`));
      return G(goal, hold(go('ha', 'Stand on the pad to cool the glass'), `Stay on the pad while ${you} runs across`));
    }
    if (zr < rank.tower) return G('Go on to the sockets', go('f0', 'The glass is cold now. Walk across'));
    if (!S.hoodDone && (z === 'tower' || hr <= rank.tower)) return G('Get both of you up to the shelf', this.climb(p, o, z, h, on, go, hold, you, first));
    if (!S.hoodDone) {
      const goal = 'Ride the cooker hood over the kitchen'; if (z === 'shelf') return G(goal, f[1] > 17.5 ? go('s0', 'Drop back down', { drop: 'Drop back down' }) : go('hd', 'Jump onto the tin, then onto the hood', { jump: f[0] > 21.8 ? 'Jump onto the tin' : 'Jump onto the hood' }));
      const b = hoodPose(S.hood), at = HOOD_PADS.map((u) => [b[0] + u[0], b[1], b[2] + u[2]]), d = (w, i) => flat(w, at[i]); let i = first ? 0 : 1;
      if (h === 'hood' && d(q, 0) < 1.2) i = 1; else if (h === 'hood' && d(q, 1) < 1.2) i = 0; else if (d(f, 0) < .9) i = 0; else if (d(f, 1) < .9) i = 1;
      const here = d(f, i) < .5; return G(goal, { tip: !here ? 'Stand on this pad' : h === 'hood' ? 'Stay on your pad. If a pan bumps you off it, walk back' : `Stay on the pad and wait for ${you}`, at: at[i], wait: here });
    }
    if (z === 'hood') return G('Get down to the worktop', go('i0', 'Hop down onto the worktop', { drop: 'Hop down onto the worktop' }));
    if (z === 'island' && !S.open) return G('Make the scale read exactly 500 g', this.scale(p, o, salt, first, you));
    if (z === 'island' || z === 'stairs') return G('Climb down the drawers', S.drawers < 1 ? { tip: 'The drawers are sliding out', at: N.i3, wait: true } : go('fl', 'Climb down the open drawers like stairs', { drop: 'Climb down the open drawers like stairs' }));
    // Doors: one handle each
    if (hr < rank.stairs) return G('Open the glass doors together', hold(go('fl', `Wait here for ${you}`), `Wait here for ${you}`));
    if (!m.side || q[2] > 17 && Math.abs(q[0]) > .3) m.side = q[2] > 17 ? (q[0] < 0 ? 1 : -1) : first ? -1 : 1; const at = [m.side * (.8 + S.exit * 5), 0, 18.7];
    if (f[2] < 17.2) return G('Open the glass doors together', { tip: 'Go to the door handle', at }); return G('Open the glass doors together', { tip: o.using ? 'Hold E and walk with the handle' : 'Hold E to pull the handle', keys: ['E'], at, hold: true });
  }

  climb(p, o, z, h, on, go, hold, you, first) {
    const sim = this.sim, S = sim.S, m = this.mem, f = p.feet, q = o.feet, inside = (w) => Math.abs(w[0] - 21.5) < .85 && Math.abs(w[2] + 16.5) < .75 && Math.abs(w[1] - sim.movers.basket.pos[1] - .1) < .6;
    if (z === 'shelf' || z === 'hood') { // we are up, they are not: send the basket
      if (inside(f)) return go('s0', 'Step out onto the shelf');
      m.haul = inside(q) && (S.basket < .06 || m.haul); return m.haul ? hold(go('sw', `Step off the pad to pull ${you} up`), `${you} is coming up`) : hold(go('s1', 'Stand on the pad to send the basket down'), `Stay on the pad until ${you} is in the basket`);
    }
    const mine = onTower(sim, p), i = o.grounded ? m.seen = onTower(sim, o) : m.seen ?? -1, up = (k) => k >= 0 && towerTop(sim, k) > C + .4; // a partner in mid-jump is still climbing
    const mePad = on(p, 'tower'), oPad = on(o, 'tower'), climbs = up(mine) !== up(i) ? up(mine) : oPad !== mePad ? oPad : first;
    if (rank[h] > rank.tower) {
      if (inside(f)) return S.basket > .97 ? go('s0', 'Step out onto the shelf') : { tip: 'Stay in the basket', at: [21.5, f[1], -16.5], wait: true };
      return S.basket < .04 ? go('bk', 'Get into the basket') : hold(go('bk0', `Wait here. ${you} will send the basket down`), `Wait here. ${you} will send the basket down`);
    }
    if (rank[h] < rank.tower) return hold(go('f0', `Wait here for ${you}`), `Wait here for ${you}`);
    if (climbs) {
      const next = (k, lo) => { const d = towerTop(sim, k) - f[1]; return d > lo && d < 1.3 && sim.S['t' + k] < .97 ? { tip: 'Now! Jump to the next socket', keys: ['Space'], at: [TOWERS[k][0], towerTop(sim, k), TOWERS[k][1]] } : null; }, stay = (tip) => ({ tip, at: [TOWERS[mine][0], f[1], TOWERS[mine][1]], wait: true });
      if (mine < 0) { const w = go('t0w', 'Go to the short socket'); return !w.here ? w : S.t0 < .12 ? { tip: 'Hop onto the short socket', keys: ['Space'], at: [22.5, C, -14.45] } : { ...w, tip: `Wait until ${you} steps off the pad`, wait: true }; }
      if (mine === 0) return next(1, -.8) || stay('Get ready to jump to the next socket as it passes'); if (mine === 1) return next(2, -.8) || stay('Get ready to jump to the last socket as it passes');
      return SHELF - f[1] < 1.4 ? { tip: 'Jump onto the shelf', keys: ['Space'], at: [24.5, SHELF, -18.5] } : stay('Going up! Get ready to jump to the shelf');
    }
    // working the pad: on for the first socket, off for the second, on for the third
    if (m.i !== i) { m.i = i; m.on = i === 0 || i === 2; m.since = 0; } if (i === 0 && m.on && S.t0 >= 1) m.on = ++m.since < 8; else if (i === 0 && !m.on && S.t1 >= 1 && ++m.since > 25) { m.on = true; m.since = 0; } else if (i === 1 && !m.on && S.t1 >= 1) m.on = ++m.since > 8; else if (i === 1 && m.on && S.t2 >= 1 && ++m.since > 35) { m.on = false; m.since = 0; }
    if (m.on) return hold(go('tp', `Stand on the pad to lift ${you}`), `Stay on the pad. It lifts ${you}`); return on(p, 'tower') ? { tip: 'Now step off the pad', at: N.tpo } : hold(go('tpo', 'Wait beside the pad'), i < 0 ? `Wait here until ${you} is on the short socket` : `Wait here while ${you} jumps across`);
  }

  scale(p, o, salt, first, you) {
    const sim = this.sim, S = sim.S, f = p.feet, m = this.mem, plan = scaleMoves(sim, p, o), over = Math.abs(f[0] + 4) < 2.4 && Math.abs(f[2] - 2) < 2.4;
    const aside = { tip: 'Keep off the scale', at: salt ? N.i1 : N.i0, wait: true };
    if (p.held && !sim.prop(p.held).fixed) {
      const pr = sim.prop(p.held), add = plan.want.has(p.held), l = add ? [plan.free[0], ISLAND + .4, plan.free[1]] : [1.5, ISLAND, 3], drop = flat(pr.pos, l) < .8; m.drop = drop;
      return drop ? { tip: 'Let go of E', keys: [], at: l, let: true } : { tip: add ? 'Keep holding E and carry it onto the scale' : 'Keep holding E and take it off the scale', keys: ['E'], at: [l[0] + (add ? pr.radius + .42 : 0), l[1], l[2]], look: l, carry: true, r: .2 };
    }
    const mv = plan.moves[first || plan.moves.length < 2 ? 0 : 1], near = mv && flat(sim.prop(mv.n).pos, f);
    if (mv && !(plan.moves.length < 2 && !first && !this.solo && !o.held)) { const pr = sim.prop(mv.n), P = pr.pos; return near < pr.radius + 1.1 && Math.abs(P[1] - f[1]) < 1.6 ? { tip: mv.add ? 'Hold E to pick this up' : 'Too heavy. Hold E to take this off', keys: ['E'], at: P, look: P, grab: true } : { tip: mv.add ? 'Put this on the scale' : 'Too heavy. Take this off the scale', at: P }; }
    if (over) return { tip: 'Step off the scale. You weigh too much', at: [.2, ISLAND, 2.4] };
    if (plan.moves.length) return aside; const need = plan.need;
    if (S.match > 0 || Math.abs(need) <= 6) return { ...aside, tip: 'Hands off! It is counting' };
    if (need > 0 !== salt) return { ...aside, tip: need > 0 ? `${need} g to go. ${you} can add a little salt` : `${-need} g too much. ${you} can blow some off` };
    const w = this.way('i1', 'Go to the front of the scale', { r: .7 }); if (!w.here) return w; return { ...w, tip: need > 0 ? `${need} g to go. Face the scale and hold Shift` : `${-need} g too much. Face the scale and hold Shift to blow salt off`, keys: ['Shift'], look: PLATE };
  }
}
