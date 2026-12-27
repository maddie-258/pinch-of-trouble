// Tells one player what to do next in the dining room. It reads the room the same way the computer partner does (dining.bot.js),
// so what you are told always fits what the partner is about to do.
import { BUTTONS, T, BAR, SIDE, CAB, LAUNCH, HIT, STAND, LANTERN, FLAME, lampPos, handleAt, corner, liftY, onKnife, ringPos } from './dining.js';
import brain, { zone, rank, quarter, quarterOf, doorOpen, wantHeat, lure } from './dining.bot.js';
import { flat } from '../../sim/bot.js';
import { GuideBase, NAME } from '../../sim/guide.js';

const N = brain.nodes, SAILS = [0, T + 1.1, 0];
export class Guide extends GuideBase {
  constructor(sim, me, solo = false) { super(sim, me, solo, brain); }

  think(p, o) {
    const sim = this.sim, S = sim.S, m = this.mem, f = p.feet, q = o.feet, you = NAME[1 - this.me], first = this.solo || this.me === 0;
    if (p.grounded || p.carry || !m.z) m.z = zone(sim, f, m.z, p); if (o.grounded || o.using || !m.o) m.o = o.using?.startsWith('cap') && S.gs === 1 ? 'air' : zone(sim, q, m.o, o); const z = m.z, h = m.o, zr = rank[z], hr = rank[h], go = (n, tip, x) => this.way(n, tip, x);
    const G = (goal, x) => ({ goal, ...x }), hold = (x, tip) => (x.here ? { ...x, tip, wait: true } : x), wait = (at, tip) => ({ tip, at, wait: true });
    if (p.grounded && f[1] < 1 && !S.dock && p.checkpoint >= 1) return G('Get back to your partner', { tip: 'Hold R to go back to your last checkpoint', keys: ['R'], lost: true });

    if (S.chair < 1 && zr < rank.right) {
      const goal = 'Pull the heavy chair out from the table'; if (z === 'chair') return G(goal, go('fs', 'Hop down. The chair has to move first', { drop: 'Hop down. The chair has to move first' })); if (!p.grounded) return null;
      const d = [0, 1].map((i) => flat(handleAt(S, i), q)); if (p.using) m.side = +p.using.slice(-1); else if (o.using || Math.min(...d) < 1.3) m.side = d[0] < d[1] ? 1 : 0; m.side ??= first ? 1 : 0;
      const at = handleAt(S, m.side), g = [at[0] + .62, 0, at[2]]; if (flat(f, g) > 1.1 && !p.using) return G(goal, this.map.walkable(f, g) ? { tip: 'Go to the brass handle behind the chair', at: g } : go(S.chair < .05 ? 'h' + m.side : 'fb', 'Go to the brass handle behind the chair'));
      return G(goal, { tip: o.using ? 'Hold E and walk backwards with the chair' : `Hold E to pull. ${you} takes the other handle`, keys: ['E'], at: g, look: [at[0] - 1, .7, at[2]], hold: true });
    }
    if (zr < rank.right) {
      const goal = 'Get both of you up onto the table';
      if (p.boosted > 0 || !p.grounded && f[1] > 5.4) return G(goal, f[1] > T + .1 ? { tip: 'Now move onto the table', keys: ['W'], at: [13.2, T, .6] } : { tip: 'Up you go! Move onto the table when you are above it', at: f, look: [13, T, .6], wait: true });
      if (!p.grounded) return null;
      if (z === 'start') return G(goal, go('se', 'Go to the steps beside the chair', { jump: 'Jump up the steps' }));
      if (S.ramp) return G(goal, S.rampK < 1 ? wait(N.se, 'The napkin is rolling out') : go('rt', 'Walk up the napkin', { jump: 'Jump up the steps' }));
      if (f[1] < 3.3) return G(goal, go('se', 'Jump up the steps', { jump: 'Jump up the steps' }));
      if (hr >= rank.right) return G(goal, hold(go('se', `Wait here. ${you} will make a ramp`, { jump: 'Jump up the steps' }), `Wait here. ${you} will make a ramp`));
      if (h !== 'chair' || q[1] < 3.3) return G(goal, hold(go('sf', `Wait here for ${you}`, { jump: 'Jump up the steps' }), `Wait here for ${you}`));
      if (first) return G(goal, hold(go('sb', `Stand on the mark. ${you} will spray you up`), `Stay on the mark. ${you} will spray you up`));
      return G(goal, q[0] < 17.4 && Math.abs(q[1] - f[1]) < .9 || o.boosted > 0 ? { tip: `Face ${you} and hold Shift to lift them`, keys: ['Shift'], at: [Math.max(17.5, Math.min(18.6, q[0] + 1.15)), 3.6, Math.max(-.2, Math.min(1.8, q[2]))], look: o.pos, r: .6 } : { tip: `Wait until ${you} stands on the mark by the table`, at: N.se, wait: true });
    }
    // Lifted towards a treasure
    if (p.boosted > 0 && ['left', 'side', 'top'].includes(z)) { const to = z === 'left' ? N.ap : z === 'side' ? N.sp : N.tt; return G('Reach the treasure', f[1] > to[1] + .1 ? { tip: 'Now move onto it', keys: ['W'], at: to } : { tip: 'Up you go!', at: f, look: to, wait: true }); }

    if (z === 'right' || z === 'stand') {
      if (hr < rank.right) return G('Bring your partner up', S.ramp ? hold(go('tm', `Wait here for ${you}`), `Wait here for ${you}`) : go('rp', 'Stand on the pad to roll out a napkin'));
      if (!S.fence) return G('Get one of you up onto the cake stand', this.knife(p, o, z, h, go, hold, you, first));
      if (!p.grounded) return null; if (z === 'stand') return G('Go on past the card', go('cx', 'Hop down onto the table', { drop: 'Hop down onto the table' }));
      if (S.fenceK < .97) return G('Go on past the card', wait([Math.max(5.6, f[0]), T, f[2]], 'The card is folding away'));
      return this.door(p, o, z, h, hr, go, hold, you, first, 1);
    }
    if (z === 'tray') return this.ride(p, o, h, hr, you);
    if (z === 'left' && hr <= rank.tray) return this.door(p, o, z, h, hr, go, hold, you, first, -1);

    if (z === 'left' || z === 'lamp' || z === 'bridge' || z === 'bar' && !S.draw) {
      const goal = 'Get across to the bar';
      if (z === 'bar') return G(goal, go('bp', 'Stand on the pad to let down the bridge')); if (z === 'bridge') return G(goal, go('b4', 'Walk up the bridge'));
      if (z === 'lamp') {
        const l = lampPos(S.lx); if (!p.grounded) return null; if (S.draw) return G(goal, { tip: 'Jump back to the table. The bridge is down', keys: ['Space'], at: [-13.2, T, .3] });
        if (h === 'lamp' && !first) return G(goal, { tip: 'One at a time. Jump back to the table', keys: S.lx > -.6 ? ['Space'] : [], at: S.lx > -.6 ? [-13.2, T, .3] : l });
        if (S.lx < -3.1 || S.lx < -2.2 && m.lx > S.lx + .03) { m.lx = S.lx; return G(goal, { tip: 'Now! Jump to the bar', keys: ['Space'], at: [-24.8, BAR, 0] }); } m.lx = S.lx;
        return G(goal, { tip: Math.abs(S.lx) > 1.6 ? 'Get ready to jump off at the far end' : `Stay on the lamp while ${you} pushes it`, at: [l[0] - .45, l[1], 0], wait: true, r: .35 });
      }
      if (S.draw) return G(goal, !p.grounded ? null : S.drawK < 1 ? wait(N.ls, 'The bridge is coming down') : go('b4', 'Walk up the bridge')); if (!p.grounded) return null;
      if (h === 'bar') return G(goal, hold(go('ls', `Wait here. ${you} will let the bridge down`), `Wait here. ${you} will let the bridge down`));
      const l = lampPos(S.lx), push = { tip: h === 'lamp' ? `Face the lamp and hold Shift to swing ${you} across` : `Wait here until ${you} is on the lamp`, keys: h === 'lamp' ? ['Shift'] : [], look: l, wait: h !== 'lamp', r: .6 };
      if (h === 'lamp' || !first) { const w = go('ls', 'Go to the end of the table', { r: .6 }); return G(goal, w.here ? { ...w, ...push } : w); }
      const w = go('le', 'Go to the end of the table', { r: .4 }); return G(goal, w.here ? Math.abs(S.lx) < .6 ? { tip: 'Jump onto the lamp', keys: ['Space'], at: [l[0] + .25, l[1], 0] } : { ...w, tip: 'Wait until the lamp hangs still', wait: true } : w);
    }

    if (z === 'bar') {
      const goal = 'Float down to the sideboard with the napkin'; if (!p.grounded) return null; if (h !== 'bar') return G(goal, hold(go('ba', `Wait here for ${you}`), `Wait here for ${you}`));
      const d = [0, 1].map((i) => flat(corner(S, i), q)); if (p.using) m.cap = +p.using.slice(-1); else if (o.using || Math.min(...d) < .8) m.cap = d[0] < d[1] ? 1 : 0; m.cap ??= first ? 0 : 1; const at = corner(S, m.cap), g = [at[0], BAR, at[2]];
      if (flat(f, g) > .8 && !p.using) return G(goal, go('c' + m.cap, 'Go to a corner of the napkin', { r: .75 })); return G(goal, { tip: o.using ? 'Keep holding E. Off we go!' : `Hold E to grab the corner. ${you} takes the other one`, keys: ['E'], at: g, look: [g[0] + 1, BAR, g[2] - .8], hold: true });
    }
    if (z === 'air') { const over = S.gz < -16; return G('Float down to the sideboard with the napkin', { tip: over ? 'Hold on! Nearly there' : 'Keep holding E, look at the sideboard and hold W to steer', keys: over ? ['E'] : ['E', 'W'], at: [Math.max(-4, Math.min(8, S.gx + 6)), SIDE, -18.2], look: [Math.max(-4, Math.min(8, S.gx + 6)), SIDE, -18.4], glide: true }); }
    if (z === 'side') {
      const goal = 'Fly the lantern up to the top of the cabinet'; if (!p.grounded) return null; if (f[1] > SIDE + 1.5) return G(goal, go('sk', 'Drop back down', { drop: 'Drop back down' }));
      if (S.dock) return G(goal, { tip: 'Hold R to join your partner', keys: ['R'], lost: true }); if (S.gs !== 2) return G(goal, go('sm', 'Wait for your partner'));
      if (S.lift > .02) return G(goal, hold(go('sr', 'Wait for the lantern to come down'), 'Wait for the lantern to come down')); const w = go('sr', 'Go to the paper lantern', { r: .7 }); return G(goal, w.here ? { tip: 'Climb aboard the lantern', at: this.seat(q, h) } : w);
    }
    if (z === 'lantern') return G('Fly the lantern up to the top of the cabinet', this.fly(p, o, h, you));
    if (z === 'top') {
      if (!p.grounded) return null; if (f[1] > CAB + 1) return G('Slide down to the floor', go('tq', 'Drop back down', { drop: 'Drop back down' })); if (S.runK < 1) return G('Get both of you onto the cabinet', S.run ? hold(go('tb', 'The cloth is rolling out'), 'The cloth is rolling out') : hold(go('tb', f[0] < 20.8 ? 'Step across onto the cabinet' : `Wait on the cabinet for ${you}`), `Wait here for ${you}`));
      const w = go('ts', 'Go to the top of the cloth slide', { r: .6 }); return G('Slide down to the floor', w.here ? { tip: 'Walk onto the cloth and slide!', at: [24, CAB - 1, -12.4] } : w);
    }
    if (z === 'slide') { let x = 24; for (let i = 0; i < 5; i++) { const r = ringPos(S, i).p; if (r[2] > f[2] - .3 && r[2] < f[2] + 5) { x = r[0] > 24 ? 22.7 : 25.3; break; } } return G('Slide down to the floor', { tip: 'Steer round the napkin rings', at: [x, 0, f[2] + 4], slide: true }); }
    if (S.dock && !S.run) return G('Get back to your partner', { tip: 'Hold R to go back to your last checkpoint', keys: ['R'], lost: true });
    if (!p.grounded) return null; m.exit ??= first ? 'ol' : 'or'; if (h === 'out' && flat(q, N[m.exit]) < .8) m.exit = m.exit === 'ol' ? 'or' : 'ol'; const w = go(m.exit, 'Go out through the open door'); return G('Leave the dining room together', hold(w, `Wait here for ${you}`));
  }

  // One on the blade, the other off the tall plates onto the handle
  knife(p, o, z, h, go, hold, you, first) {
    const S = this.sim.S, m = this.mem, f = p.feet, q = o.feet; if (z === 'stand') return go('cs', 'Stand on the pad') && { tip: 'Stand on the pad', at: BUTTONS.card.pos };
    if (p.coast > 0) return { tip: 'Steer onto the cake stand', at: [STAND[0], T + 5, STAND[1]] }; if (!p.grounded) return null;
    if (h === 'stand') return hold(go('kq', `Wait here. ${you} is on the cake stand`), `Wait here. ${you} is on the cake stand`);
    const B = onKnife(q, LAUNCH), A = onKnife(f, LAUNCH) && f[1] < T + .75, high = f[1] > T + .7 && f[0] > 9.2 && f[2] < 1.4, qHigh = q[1] > T + .7 && q[0] > 9.2 && q[2] < 1.4; // who took which half?
    const fly = high ? false : qHigh ? true : B && !(this.solo && A) ? false : A ? true : m.fly ?? first; m.fly = fly;
    if (fly) { const w = go('ke', 'Stand on the shiny blade of the cake knife', { r: .55, drop: 'Hop down again' }); return hold(w, `Stay on the blade. ${you} will jump on the handle`); }
    const w = go('pl', 'Climb the plates', { jump: 'Jump up the plates', r: .5 }); if (!w.here) return onKnife(f, HIT) ? go('pj', 'That was too low. Climb the plates and jump from the top') : w; if (!B) return { ...w, tip: `Wait until ${you} stands on the blade`, wait: true };
    return { tip: 'Jump onto the wooden handle to throw them up', keys: ['Space'], at: [HIT[0], T + .4, HIT[1]] };
  }
  // Outside the flower door. sd: +1 on the right of it, -1 on the left
  door(p, o, z, h, hr, go, hold, you, first, sd) {
    const S = this.sim.S, m = this.mem, f = p.feet, q = o.feet, goal = 'Take turns through the flower door', G = (x) => ({ goal, ...x }), spot = sd > 0 ? 'tf' : 'tv', gate = sd > 0 ? 'te' : 'tw'; m.q = null; if (!p.grounded) return null;
    if (h === 'tray') {
      const w = go(spot, `Go and blow on the sails for ${you}`, { r: .6 }); if (!w.here) return G(w); if (Math.hypot(q[0], q[2]) > 2.72) return G({ ...w, tip: `${you} has to go to the middle of a quarter first`, wait: true });
      return G(q[0] < -1.1 && Math.abs(q[2]) < .4 ? { ...w, tip: `Let go. ${you} is through`, wait: true } : { ...w, tip: 'Face the sails and hold Shift to turn them', keys: ['Shift'], look: SAILS, wait: false });
    }
    if (sd > 0 ? hr > rank.tray : false) return G(this.enter(go, gate, sd, you)); if (sd < 0) return G(hold(go(spot, 'Go and stand by the sails'), `Wait here. ${you} steps into the flower door`));
    if (first) return G(this.enter(go, gate, sd, you)); return G(hold(go(spot, 'Go and stand by the sails'), `Wait here. ${you} steps into the flower door`));
  }
  enter(go, gate, sd, you) { const S = this.sim.S, w = go(gate, 'Go to the flower door', { r: .5 }), f = this.sim.players[this.me].feet; if (!w.here && !(Math.abs(f[2]) < .7 && Math.abs(f[0]) < 5.4)) return w; return doorOpen(S) ? { tip: 'Step in between the sails', at: [1.7 * sd, T, 0], r: .3 } : { tip: 'Wait for the door to stop turning', at: N[gate], wait: true }; }
  ride(p, o, h, hr, you) {
    const S = this.sim.S, m = this.mem, f = p.feet, goal = 'Take turns through the flower door'; if (!p.grounded) return null;
    if (h === 'tray') { const s = f[0] > 0 ? 1 : -1; return { goal, tip: 'One at a time. Step out again', at: [s * 5.2, T, 0] }; } const to = -1;
    if (!m.q) m.q = quarterOf(S, f); const at = quarter(S, m.q); if (at[0] * to > 1.3 && Math.abs(at[2]) < .35 && doorOpen(S) || Math.hypot(f[0], f[2]) > 2.9 && f[0] * to > 0) return { goal, tip: 'You are through. Step out!', at: [to * 5.2, T, 0] };
    return { goal, tip: `Stay in the middle of your quarter while ${you} blows`, at, wait: Math.hypot(f[0] - at[0], f[2] - at[2]) < .5 };
  }
  /** The free place across the flame from the partner. */
  seat(q, h) { const y = liftY(this.sim.S); if (h !== 'lantern') return [LANTERN[0] - 1.2, y, LANTERN[1]]; const a = Math.atan2(q[2] - LANTERN[1], q[0] - LANTERN[0]) + Math.PI; return [LANTERN[0] + Math.cos(a) * 1.2, y, LANTERN[1] + Math.sin(a) * 1.2]; }
  fly(p, o, h, you) {
    const S = this.sim.S, f = p.feet, pepper = this.me === 1, y = liftY(S), at = [f[0], y, f[2]], fl = [LANTERN[0], y + FLAME, LANTERN[1]]; if (S.dock) return { tip: 'Step across onto the cabinet', at: N.ta }; if (!p.grounded) return null;
    const r = Math.hypot(f[0] - LANTERN[0], f[2] - LANTERN[1]), out = [LANTERN[0] + (f[0] - LANTERN[0]) / (r || 1) * 1.2, y, LANTERN[1] + (f[2] - LANTERN[1]) / (r || 1) * 1.2]; if (r < .8 || r > 1.6) return { tip: 'Stand beside the flame', at: out, r: .25 };
    if (h !== 'lantern') { const c = [LANTERN[0] + .35, y, LANTERN[1] + 1.15]; return { tip: `Make room and wait for ${you} to climb aboard`, at: c, r: .4, wait: Math.hypot(c[0] - f[0], c[2] - f[2]) < .4 }; } const w = wantHeat(S), d = CAB - y, near = Math.abs(d) < .5;
    if (pepper && S.heat < w - .1) return { tip: d > 1.5 ? 'Face the flame and hold Shift. Pepper makes it flare' : 'A little more. Hold Shift for a moment', keys: ['Shift'], at, look: fl, r: .9 }; if (!pepper && S.heat > w + .1) return { tip: d < 0 ? 'Too high! Hold Shift to cool the flame' : 'Slow down now. Hold Shift. Salt calms the flame', keys: ['Shift'], at, look: fl, r: .9 };
    return { tip: near && Math.abs(S.heat) < .2 ? 'Steady! Almost level with the cabinet' : pepper ? (S.heat > w + .1 ? `Let go. ${you} can cool the flame` : 'Good. Let it rise') : (S.heat < w - .1 ? `Let go. ${you} can heat the flame` : 'Good. Let it rise'), at, wait: true, look: fl };
  }
}
