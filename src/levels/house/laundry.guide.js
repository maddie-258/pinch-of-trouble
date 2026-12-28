// Tells one player what to do next in the bathroom and laundry. It reads the room the same way the computer partner does
// (laundry.bot.js), so what you are told always fits what the partner is about to do.
import { RIM, TOP, HIGH, FAR, BOARD, SOAPS, RING, VENTS, PADS, DRUM, STOP, TAPAT, PUMP, CRANKS, onBoard, strip, aboard, tray, trayUnder, hopOver, boarding, hopsNow, onWasher } from './laundry.js';
import brain, { zone, rank, needs, grippy, off, deck, astern, atHome, wanted, toSoap, nudge, ventFor, pace, lure } from './laundry.bot.js';
import { flat } from '../../sim/bot.js';
import { GuideBase, NAME } from '../../sim/guide.js';

const N = brain.nodes, SHAPE = ['star', 'moon', 'heart', 'drop'], up = (v, k) => [v[0], v[1] + k, v[2]];
export class Guide extends GuideBase {
  constructor(sim, me, solo = false) { super(sim, me, solo, brain); }

  think(p, o) {
    const sim = this.sim, S = sim.S, m = this.mem, f = p.feet, q = o.feet, you = NAME[1 - this.me], first = this.solo || this.me === 0;
    const rests = (x) => x.grounded || Math.hypot(...x.vel) < .3; if (rests(p) || !m.z || S.out || S.dr || S.bub === 2 || p.chute) m.z = zone(sim, f, m.z); if (rests(o) || !m.o || S.out || S.dr || S.bub === 2 || o.chute) m.o = zone(sim, q, m.o); const z = m.z, h = m.o, zr = rank[z], hr = rank[h];
    const c = { S, m, f, q, p, o, h, hr, you, first, go: (n, tip, x) => this.way(n, tip, x), G: (goal, x) => (x ? { goal, ...x } : null), hold: (x, tip) => (x.here ? { ...x, tip, wait: true } : x), wait: (at, tip) => ({ tip, at, wait: true }) }, { go, G, hold, wait } = c;
    if (z === 'out') return this.leave(c); if (z === 'drum') return this.drum(c);
    if (p.boosted > 0 && z === 'rim') return G('Reach the treasure', f[1] > 9.2 ? { tip: 'Now move onto it', keys: ['W'], at: N.rd } : { tip: 'Up you go!', at: f, look: N.rd, wait: true });
    if (z === 'bubble') return this.bubbled(c); if (z === 'air') return this.air(c); if (!p.grounded) return null;
    // Someone has to start again further back than the other can help from
    if (zr < rank.shelf && hr >= rank.table || zr <= rank.table && hr >= rank.air || zr === rank.start && hr > rank.boat && !(this.solo && 0)) { if (p.checkpoint >= o.checkpoint - 1 && p.checkpoint > { start: 0, rim: 1 }[z]) return G('Get back to your partner', { tip: 'Hold R to go back to your last checkpoint', keys: ['R'], lost: true }); }
    if (z === 'start') return this.board(c); if (z === 'rim') return this.rim(c); if (z === 'boat') { const g = this.boat(c); return g && { ...g, ride: true }; }
    if (z === 'shelf') return S.fr < 2 || f[0] < -13.9 ? this.fog(c) : this.soap(c);
    if (z === 'ledge') {
      if (!S.towel) return G(`Bring ${you} up`, go('lc', 'Stand on the pad by the cord. It rolls a towel down')); if (hr < rank.ledge) return G(`Bring ${you} up`, hold(go('l1', `Wait here for ${you}`), `Wait here for ${you}`)); const goal = 'Slide through the hatch into the laundry';
      if (S.flapK < .95) return G(goal, hold(go('l1', 'The hatch is opening'), 'The hatch is opening')); const w = go('lh', 'Go to the open hatch', { r: .5 }); return G(goal, w.here ? { tip: 'Walk in and slide down', at: [2.4, 9.8, 6.4], slide: true } : w);
    }
    if (z === 'table') { if (hr < rank.table) return G('Cross the laundry on the washing lines', hold(go('t3', `Wait here for ${you}`), `Wait here for ${you}`)); return this.lines(c); }
    if (z === 'line') return this.ride(c); if (z === 'far') return hr <= rank.line ? this.lines(c) : this.far(c); return this.dryer(c);
  }

  board({ S, m, f, q, o, h, hr, you, first, go, G, hold, wait }) {
    const goal = 'Get both of you up onto the bath'; if (hr >= rank.rim) m.climb = true; else if (onBoard(q)) m.climb = false; else if (onBoard(f)) m.climb = true; else m.climb ??= first;
    if (m.climb) {
      if (onBoard(f)) return G(goal, grippy(S, f) ? { tip: 'Run up! The salt and pepper make it grippy', keys: ['W'], at: up(N.ra, 0), slide: true } : { tip: `Slippery! ${you} has to spray the board ahead of you`, keys: ['W'], at: N.ra, slide: true });
      const w = go('fa', 'Go to the soapy board', { r: .6 }); const near = Math.abs(f[0] - BOARD.x) < 1.1 && f[2] < 10.2 && f[2] > 6.5; return G(goal, !w.here && !near ? w : S.g0 > .3 ? { tip: 'Now run up the board!', keys: ['W'], at: N.ra, slide: true } : { ...w, tip: `The board is slippery. Wait until ${you} sprays it`, wait: true });
    }
    if (onBoard(f)) return G(goal, { tip: 'Slide down again. You spray first', at: N.fa, slide: true }); const w = go('fs', 'Go beside the soapy board', { r: .8 }); return G(goal, w.here ? { tip: onBoard(q) ? `Keep spraying the board in front of ${you}` : 'Hold Shift to spray the board. That makes it grippy', keys: ['Shift'], at: N.fs, look: up(strip(needs(q)), .1), r: 1 } : w);
  }
  rim({ S, m, f, q, h, hr, you, go, G, hold, wait }) {
    if (f[1] > RIM + 1.5) return G('Sail across the bath', go('rb', 'Drop back down', { drop: 'Drop back down' }));
    if (hr < rank.rim) { const w = go('rc', 'Go to the top of the board', { r: .8 }); return G(`Help ${you} up`, w.here ? { tip: `Hold Shift to spray the board in front of ${you}`, keys: ['Shift'], at: N.rc, look: up(strip(needs(q)), .1), r: 1 } : w); }
    const goal = S.know ? 'Follow your partner across' : 'Sail across the bath', w = go('re', 'Go to the edge above the boat', { r: .6 }); return G(goal, !w.here ? w : atHome(S) ? { tip: 'Jump into the boat', keys: ['Space'], at: deck(S, -.6, h === 'boat' ? (aboard(S, q, 4)?.[1] > 0 ? -.7 : .7) : this.me ? .7 : -.7) } : { ...w, tip: 'Wait here. The boat floats back by itself', wait: true });
  }
  boat({ S, m, f, q, h, hr, you, first, G, wait }) {
    const goal = 'Sail across the bath', l = aboard(S, f, 4) || [0, 0], s = l[1] < 0 ? -1 : 1; if (S.moor) return G(goal, l[0] < .2 ? { tip: 'Walk to the front of the boat', at: deck(S, .6, .95 * s), r: .2 } : l[0] < 1.3 ? { tip: 'Walk to the front of the boat', at: deck(S, 1.6, .95 * s), r: .2 } : { tip: 'Hop out onto the edge', keys: ['Space'], at: [-15, RIM, f[2]] });
    if (S.know) return G(goal, wait(deck(S, l[0], l[1]), 'Hold still. It floats the last bit by itself')); if (hr < rank.rim && atHome(S)) return G(`Help ${you} up`, { tip: `Hop back out. ${you} needs your spray on the soapy board`, keys: ['Space'], at: N.re }); if (h !== 'boat') return G(goal, wait(deck(S, -.8, .75 * s), `Wait. ${you} has to get in too`));
    const hs = aboard(S, q, 4)?.[1] ?? 0; if (Math.abs(hs) > .3 && Math.abs(l[1]) < Math.abs(hs) + .5) m.side = -Math.sign(hs); m.side ??= first ? -1 : 1; if (hs * m.side > .3 && Math.abs(hs) > .3) m.side = first ? -1 : 1; const at = deck(S, -1.2, .8 * m.side), a = astern(S), w = off(S) * m.side; if (flat(f, at) > .75) return G(goal, { tip: 'Stand at the back, one of you on each side', at, r: .4 });
    m.push = this.solo || w > (m.push ? -.3 : -.12); return G(goal, m.push ? { tip: 'Face backwards and hold Shift. That pushes the boat', keys: ['Shift'], at, look: [f[0] + a[0] * 6, f[1] + .3, f[2] + a[2] * 6], r: 1 } : { tip: `Stop spraying for a moment, so ${you} can turn the boat`, at, wait: true, r: 1 });
  }

  fog({ S, m, f, q, p, o, h, hr, you, first, go, G, hold, wait }) {
    const goal = 'Find the shapes in the foggy mirror'; if (f[0] < -13.9) return G(S.fr < 2 ? goal : 'Ride the bubble to the ledge', go('s0', 'Jump up onto the shelf', { jump: 'Jump up onto the shelf' })); if (hr < rank.shelf) return G('Wait for your partner', hold(go('s0', `Wait here. The boat fetches ${you}`), `Wait here. The boat fetches ${you}`));
    if (p.using === 'hot') m.tap = true; else if (o.using === 'hot') m.tap = false; else m.tap ??= !first;
    if (m.tap) { const w = go('ta', 'Go to the hot tap', { r: .6 }); return G(goal, !w.here && !p.using ? w : { tip: S.steam > .6 ? `Keep holding E, so ${you} can see the shapes` : 'Hold E to turn on the hot tap', keys: ['E'], at: N.ta, look: up(TAPAT, .3), hold: true }); }
    const w = wanted(S), t = toSoap(f, w), k = SOAPS.findIndex((s) => flat(s, f) < 1); if (S.steam < .6) return G(goal, k >= 0 ? { tip: 'Step off the soaps', at: [f[0], TOP, N['q' + k][2]], r: .3 } : wait(f, `Wait. ${you} runs the hot water, so the mirror steams up`));
    if (k === w && S.pd === w + 1) return G(goal, { tip: 'Step off, then on again', at: [f[0], TOP, N['q' + k][2] - .1], r: .2 }); return G(goal, { tip: `Step on the soap with the ${SHAPE[w]}`, at: t, r: .3 });
  }
  soap({ S, m, f, q, p, o, h, hr, you, first, go, G, hold, wait }) {
    const goal = 'Ride the bubble to the ledge'; if (S.towel) return G(`Follow ${you} up`, S.towelK < 1 ? hold(go('a3', 'The towel is rolling down'), 'The towel is rolling down') : go('l1', 'Walk up the towel')); if (hr === rank.ledge) return G(`Follow ${you} up`, hold(go('a3', `Wait here. ${you} rolls a towel down for you`), `Wait here. ${you} rolls a towel down for you`));
    if (hr < rank.shelf) return G('Wait for your partner', hold(go('s0', `Wait here. The boat fetches ${you}`), `Wait here. The boat fetches ${you}`));
    if (h === 'bubble') { const n = nudge(S), sh = n.spray(p.nozzle), b = [S.bx, S.by, S.bz]; return G(goal, { tip: S.bz < -7.5 ? 'Hold Shift to push the bubble along. Keep it low, under the brush!' : S.bz < 2 ? 'Now push it high, over the standing brush' : 'Push it on, to the ledge by the hatch', keys: sh ? ['Shift'] : [], at: p.feet[0] < -4.7 && n.at[2] > -13 ? [-3.8, TOP, -14.6] /* round the corner of the shelf, not across it */ : n.at, look: b, r: .8, move: true }); }
    if (p.using || o.using || S.bub || flat(q, RING) < 1 || flat(f, RING) < 1) m.idle = this.sim.time; else if (this.sim.time - (m.idle ??= this.sim.time) > 2.5) m.pump = !first; /* so both players are always told different jobs */
    if (p.using === 'pump') m.pump = true; else if (o.using === 'pump') m.pump = false; else if (flat(q, RING) < 1) m.pump = true; else if (flat(f, RING) < 1 && flat(q, RING) > 1.5) m.pump = false; else m.pump ??= !first;
    if (!m.pump) { const w = go('ri', 'Stand in the brass ring', { r: .5 }); return G(goal, w.here ? { ...w, tip: S.bub ? 'Stand still. The bubble is growing round you!' : `Stay here. ${you} blows a bubble round you`, wait: true } : w); }
    const w = go('pu', 'Go to the soap pump', { r: .6 }); return G(goal, !w.here && !p.using ? w : flat(q, RING) > 1.05 && !S.bub ? { ...w, at: N.pu, tip: `Wait until ${you} stands in the brass ring`, wait: true, let: true } : { tip: `Hold E to blow a bubble round ${you}`, keys: ['E'], at: N.pu, look: PUMP, hold: true });
  }
  bubbled({ S, G, you }) { return G('Ride the bubble to the ledge', { tip: S.bz < -7.5 ? `Enjoy the ride! ${you} pushes you along. Look out for the brush` : S.bz < 1 ? 'Up and over the next brush!' : 'Nearly there! It pops over the ledge', at: [S.bx, S.by, S.bz], wait: true, r: 2 }); }

  lines({ S, m, f, q, p, o, h, hr, you, first, go, G, hold, wait }) {
    const goal = 'Cross the laundry on the washing lines', far = f[0] > 31; if (far) m.turn = true; else if (hr >= rank.far) m.turn = false; else if (h === 'line' || o.using !== 'crank0' && p.using === 'crank0') m.turn = true; else if (o.using === 'crank0') m.turn = false; else m.turn ??= !first;
    if (m.turn) { const n = far ? 'w1' : 't2', w = go(n, 'Go to the handle', { r: .6 }); if (!w.here && !p.using) return G(goal, w); const now = S.lv < .1 && hopsNow(S, o); return G(goal, { tip: h === 'line' ? now ? `Keep holding E. ${you} can jump now` : `Keep holding E to move ${you} along` : now ? `Keep holding E. ${you} can hop on now` : 'Hold E to turn the handle. It moves the trays', keys: ['E'], at: N[n], look: CRANKS[far ? 1 : 0], hold: true }); }
    const w = go('t1', 'Go to the end of the table', { r: .5 }), n = boarding(S); return G(goal, !w.here ? w : n && S.lv < .1 ? { tip: 'Hop onto the tray', keys: ['Space'], at: n } : { ...w, tip: n ? 'Get ready to hop. It stops in a moment' : `Wait. ${you} brings a tray for you`, wait: true });
  }
  ride({ S, f, o, h, you, G }) {
    const goal = 'Cross the laundry on the washing lines', t = trayUnder(S, f, 1.2); if (t < 0) return null; const n = tray(t, S.line), q = t < 3 ? hopOver(S, t) : -1, r = (x) => G(goal, { ride: true, ...x });
    if (q >= 0) return S.lv < .1 ? r({ tip: 'Hop onto the tray beside you', keys: ['Space'], at: tray(q, S.line) }) : r({ tip: 'Get ready to hop. It stops in a moment', at: n, wait: true }); if (t > 2 && n[0] > 29.3) return S.lv < .1 ? r({ tip: 'Jump onto the shelf', keys: ['Space'], at: [33, FAR, Math.min(12, Math.max(8, n[2]))] }) : r({ tip: 'Get ready to hop. It stops in a moment', at: n, wait: true });
    if (h === 'line' && S.lv < .1) return f[0] < o.feet[0] ? G(goal, { tip: 'One of you has to turn the handle. Hold R to go back', keys: ['R'], lost: true }) : r({ tip: `Stand still. ${you} goes back to the handle`, at: n, wait: true, r: .9 });
    return r({ tip: `Stand still. ${you} moves you along`, at: n, wait: true, r: .9 });
  }

  blow({ S, h, q, you, G, goal, go }, s) { const i = h === 'air' ? ventFor(q) : 0, at = PADS[s][i], w = go('p' + s + i, i ? `Go to the next pad. ${you} is over there now` : 'Stand on the pad. It blows warm air for ' + you, { r: .5 }); return G(goal, w.here ? { ...w, at, tip: h === 'air' ? `Stay here while ${you} floats up` : `Stay here. ${you} jumps into the warm air`, wait: true, r: .4 } : w); }
  far(c) {
    const { S, m, f, q, h, hr, you, first, go, G } = c, goal = 'Float up on the warm air to the dryer'; if (h !== 'far') m.idle2 = this.sim.time; else if (!this.solo && this.sim.time - (m.idle2 ??= this.sim.time) > 6) m.fly = first; if (hr >= rank.dryer) m.fly = true; else if (h === 'air') m.fly = false; else m.fly ??= first; if (!m.fly) return this.blow({ ...c, goal }, 0);
    const w = go('w2', 'Go to the end of the shelf', { r: .6 }); return G(goal, w.here ? S.a0 > .5 ? { tip: 'Jump into the warm air', keys: ['Space'], at: [VENTS[0][0], 5.2, VENTS[0][1]] } : { ...w, tip: `Wait. ${you} turns on the warm air`, wait: true } : w);
  }
  air({ S, m, f, p, o, h, hr, you, G }) {
    const i = ventFor(f), top = [10.9, 11.7, 14.2][i], goal = 'Float up on the warm air to the dryer', at = [VENTS[i][0], f[1], VENTS[i][1]]; if (p.grounded && h === 'air' && o.grounded) return G(goal, { tip: `One of you has to stay on the shelf and stand on the pads. Hold R to go back`, keys: ['R'], lost: true });
    if (p.grounded && hr < rank.far) return G('Cross the laundry on the washing lines', { tip: `Too early! ${you} still needs you up there. Hold R to go back`, keys: ['R'], lost: true });
    if (p.grounded) return G(goal, flat(f, at) < .5 ? { tip: `Stay on the vent. ${you} turns on the warm air`, at: [at[0], 5, at[2]], wait: true } : { tip: 'Go to the vent', at: [at[0], 5, at[2]], r: .3 });
    if (f[1] > top) m.on = i; else if (i === 2 && f[1] < 12.7 && f[2] > -8.4) m.on = 1; const n = i < 2 ? VENTS[i + 1] : [33, -12]; if (m.on === i && i < 3) return G(goal, { tip: i === 1 && !S.art_radio && this.sim.time % 8 < 3 ? 'Stay here to go right up, or float on' : i < 2 ? 'Float on to the next vent' : 'Now land on the dryer', keys: ['W'], at: [n[0], i < 2 ? 11 : HIGH, n[1]], slide: true }); return G(goal, { tip: 'Up you go! Stay over the warm air', at, slide: true });
  }
  dryer(c) {
    const { S, f, q, h, hr, you, go, G, hold } = c; if (hr < rank.dryer) return this.blow({ ...c, goal: `Bring ${you} up` }, 1); const goal = 'Jump into the washing machine';
    if (S.lidK >= 1) { const w = go('e1', 'Go to the open lid', { r: .6 }); return G(goal, w.here ? { tip: 'Jump in! The washing is soft', at: [DRUM[0], 1.1, DRUM[2]], slide: true } : w); } return G('Get both of you onto the washing machine', hold(go('e1', 'Go over to the washing machine', { jump: 'Jump across the gap' }), S.lid ? 'The lid is opening' : `Wait here for ${you}`));
  }

  drum({ S, m, f, p, o, q, h, you, first, G }) {
    const pos = p.pos, op = o.pos, lane = DRUM[2] + (this.me ? .95 : -.95), left = 3 - S.hits, goal = !S.dr ? 'Jump into the washing machine' : S.dr === 4 ? 'You did it!' : S.hits ? `Stop the washing machine: ${left} more ${left > 1 ? 'hits' : 'hit'}` : 'Stop the washing machine', at = (x, z = lane) => [x, f[1], z];
    if (!S.dr) return G(goal, { tip: h === 'drum' ? 'Here it goes!' : `Wait here for ${you}`, at: at(DRUM[0]), wait: true, r: 1.2 }); if (S.dr === 4) return G(goal, { tip: S.port ? 'Here comes the foam!' : 'It is stopping', at: f, wait: true });
    if (S.dr === 3) {
      if (p.boosted > 0) m.up = true; else if (o.boosted > 0) m.up = false; else if (m.n !== S.hits * 9 + (m.dr3 ? 0 : 0) || m.up === undefined) { m.up = this.solo || S.hits % 2 === this.me; m.n = S.hits * 9; }
      if (m.up) return pos[1] > 3.4 ? G(goal, { tip: 'Move into the red button!', keys: ['W'], at: [STOP[0], f[1], STOP[2]], slide: true }) : G(goal, { tip: `Now! Stand under the red button. ${you} lifts you up`, at: at(STOP[0], STOP[2]), slide: true });
      const l = Math.hypot(op[0] - pos[0], op[2] - pos[2]) || 1, s = o.grounded ? [op[0] - (op[0] - pos[0]) / l * .95, op[2] - (op[2] - pos[2]) / l * .95] : [STOP[0] - .6, STOP[2] + .5]; return G(goal, { tip: l < 1.9 ? `Hold Shift to lift ${you} to the red button` : `Now! Go to ${you}`, keys: l < 1.9 && Math.abs(op[0] - STOP[0]) < 1.7 ? ['Shift'] : [], at: at(s[0], s[1]), look: op, move: true });
    }
    m.up = undefined; const r = pace(S, p, 1.7 + .13 * Math.abs(S.dw) * 4.8); if (S.dr === 1) return G(goal, { tip: S.hits === 1 ? 'Now it turns the other way. Get ready to run!' : S.hits ? 'Last time, and it is fast. Get ready to run!' : 'It starts to turn! Run against it, like in a wheel', at: at(DRUM[0] + r.g * .5), slide: true, r: .8 });
    return r.hop ? G(goal, { tip: 'Jump over the button!', keys: ['Space'], at: at(pos[0] - r.g * 2), now: true }) : G(goal, { tip: 'Run against the turning! Jump over the buttons', keys: ['W'], at: at(Math.abs(r.run) > .9 ? pos[0] + r.run * 2 : pos[0] + r.run * .5), slide: true });
  }
  leave({ S, f, q, p, you, G, go, wait }) {
    const goal = 'Leave the laundry together'; if (!p.grounded) return null; if (f[2] > 15 && Math.abs(f[0] - 16.2) < 2.6) { if (S.exit < 1) return G(goal, wait(f, 'The door is opening')); const x = q[2] > 15.5 ? (q[0] > 16.2 ? 15 : 17.4) : this.me ? 17.4 : 15; return G(goal, { tip: f[2] > 17.4 ? `Wait here for ${you}` : 'Go out through the open door', at: [x, 0, 18.2], wait: f[2] > 17.4 }); } return G(goal, go('o3', 'You did it! Go to the open door'));
  }
}
