// Tells one player what to do next in the living room. It reads the room the same way the computer partner does (living.bot.js),
// so what you are told always fits what the partner is about to do.
import { SEAT, BEN, DECK, TOP, MAN, CUSH, HOME, BAY, TRY, MIR, AIM, SLIDER, DISC, GREEN, FROM, LEVEL, onCush, arrow, inShag, onDisc, pastArm, stepAt, bookAt, aboard, leafEnd, puffDir, eyeAt } from './living.js';
import brain, { zone, rank, nextPush, arrowAt, homeNow, atBench, puller, pullAt, climbFrom, sideOf, trail, lowEnough, discAt, flee, facing, floorway, TREAT } from './living.bot.js';
import { flat } from '../../sim/bot.js';
import { GuideBase, NAME } from '../../sim/guide.js';

const N = brain.nodes;
export class Guide extends GuideBase {
  constructor(sim, me, solo = false) { super(sim, me, solo, brain); }

  think(p, o) {
    const sim = this.sim, S = sim.S, m = this.mem, f = p.feet, q = o.feet, you = NAME[1 - this.me], first = this.solo || this.me === 0;
    if (p.grounded || !m.z || S.gone) m.z = zone(sim, f, m.z); if (o.grounded || !m.o || S.gone) m.o = zone(sim, q, m.o); const z = m.z, h = m.o, zr = rank[z], hr = rank[h], go = (n, tip, x) => this.way(n, tip, x);
    const G = (goal, x) => (x ? { goal, ...x } : null), hold = (x, tip) => (x.here ? { ...x, tip, wait: true } : x), wait = (at, tip) => ({ tip, at, wait: true }), lost = (goal, tip = 'Hold R to go back to your last checkpoint') => G(goal, { tip, keys: ['R'], lost: true });
    if (z === 'floor') return this.chase(p, o, you);

    // Lifted towards a treasure
    if (p.boosted > 0 && ['sofa', 'bench', 'mantel'].includes(z)) { const to = TREAT[z === 'sofa' ? 'ukulele' : z === 'bench' ? 'cassette' : 'clock']; return G('Reach the treasure', f[1] > to[1] + .1 ? { tip: 'Now move onto it', keys: ['W'], at: to } : { tip: 'Up you go!', at: f, look: to, wait: true }); }

    if (z === 'stool' && !S.blanket) return G('Bounce each other up onto the sofa', this.bounce(p, o, h, hr, you, first));
    if (z === 'start' || z === 'stool') {
      const goal = 'Bounce each other up onto the sofa'; if (!p.grounded && !this.now?.land) return null; if (S.run) return G('Slide down to the floor', { tip: `Wait here for ${you}`, at: [2.4, 0, 1.6], wait: f[0] < 4.4, r: 2 }); if (p.checkpoint >= 2) return lost('Get back to your partner');
      if (S.blanket) return G('Get up onto the sofa', S.blanketK < 1 ? wait(f, 'The blanket is rolling down') : go('b3', 'Walk up the blanket', { drop: 'Hop down. The blanket is on the other side' }));
      if (hr >= rank.sofa) return G('Get up onto the sofa', hold(go('g0', `Wait here. ${you} drops a blanket for you`, { drop: 'Hop down to the floor' }), `Wait here. ${you} drops a blanket for you`));
      m.cu = onCush(q, 0) ? 1 : onCush(q, 1) ? 0 : m.cu ?? (first ? 0 : 1); return G(goal, go('c' + m.cu, 'Go to the round footstool', { jump: 'Jump onto the cushion' }));
    }
    if (z === 'sofa') return this.sofa(p, o, h, hr, G, go, hold, wait, you, first);
    if (z === 'trolley') { const g = this.trolley(p, o, h, G, you, first); return g && { ...g, ride: true }; }
    if (z === 'bench') return S.lid ? this.record(p, o, h, hr, G, go, hold, wait, you, first) : this.mirrors(p, o, h, hr, G, go, hold, wait, you, first);
    if (z === 'hall') return this.shelf(p, o, h, hr, G, go, hold, wait, you, first);
    if (z === 'top' || z === 'mobile') return this.mobile(p, o, z, h, hr, G, go, hold, wait, you, first);
    if (z === 'mantel') {
      const goal = 'Slide down to the floor'; if (!p.grounded) return null; if (f[1] > MAN + 1) return G(goal, go('k2', 'Drop back down', { drop: 'Drop back down' }));
      if (!S.run) return G('Get both of you onto the mantelpiece', f[0] < 24 ? { tip: 'Step across onto the mantelpiece', at: N.k0 } : hold(go('k1', `Wait here for ${you}`), `Wait here for ${you}`)); if (S.runK < 1) return G(goal, wait(f, 'A cloth is rolling out. That is your slide'));
      const w = go('k4', 'Go to the top of the slide', { r: .6 }); return G(goal, w.here ? { tip: 'Walk onto the cloth and slide!', at: [22, MAN - 1.4, 1] } : w);
    }
    return G('Slide down to the floor', { tip: 'Wheee!', at: [Math.max(1.5, f[0] - 5), 0, 1], slide: true });
  }

  bounce(p, o, h, hr, you, first) {
    const S = this.sim.S, m = this.mem, f = p.feet, q = o.feet, v = p.vel; const on = [0, 1].find((k) => onCush(f, k, 9)), k = on !== undefined && !(o.grounded && onCush(q, on)) ? on : onCush(q, 0, 9) ? 1 : 0, at = CUSH[k];
    if (!p.grounded) {
      const top = f[1] + Math.max(0, v[1]) ** 2 / 56; if (v[1] > 0 && top > 6) m.leap = true; if (m.leap && v[1] < 0 && f[1] < 5.1) m.leap = false;
      if (m.leap) return { tip: 'High enough! Steer onto the sofa', keys: ['W'], at: [-11.2, SEAT, 7.8], look: [-11.2, SEAT, 7.8], glide2: true };
      return f[1] > 1.6 || this.now?.land ? { tip: 'Press Space just as you land', keys: ['Space'], at, land: true } : null;
    }
    m.leap = false; if (hr >= rank.sofa) return { tip: `Wait here. ${you} drops a blanket for you`, at: f, wait: true }; if (Math.hypot(f[0] - at[0], f[2] - at[2]) > .7) return { tip: 'Stand in the middle of your cushion', at, r: .3 };
    if (h !== 'stool') return { tip: `Wait for ${you} to get on the other cushion`, at, wait: true }; if (!o.grounded) { m.quiet = 0; return { tip: `Stay here. ${you}'s landing throws you up`, at, wait: true }; }
    m.quiet = (m.quiet || 0) + .1; return first || m.quiet > 2.5 ? { tip: `Jump! Your landing throws ${you} up`, keys: ['Space'], at } : { tip: `Stay here. ${you} jumps first and throws you up`, at, wait: true };
  }

  sofa(p, o, h, hr, G, go, hold, wait, you, first) {
    const S = this.sim.S, m = this.mem, f = p.feet, q = o.feet; if (!p.grounded) return null; if (f[1] > SEAT + 1) return G('Steer the trolley across to the television', go('s4', 'Drop back down', { drop: 'Drop back down' }));
    if (!S.blanket) return G(`Help ${you} up`, go('s0', 'Stand on the pad to drop the blanket')); if (hr < rank.sofa) return G(`Help ${you} up`, hold(go('s1', `Wait here for ${you}`), `Wait here for ${you}`));
    const goal = 'Steer the trolley across to the television', board = () => { const w = go('se', 'Go to the edge above the trolley', { r: .5 }); return !w.here ? w : homeNow(S) ? { tip: 'Jump onto the trolley', keys: ['Space'], at: [S.tx, TRY, S.tz] } : { ...w, tip: 'Wait here for the trolley', wait: true }; };
    if (hr >= rank.bench) return G('Cross over to your partner', !S.auto ? hold(go('se', `Wait here. ${you} sends the trolley back`), `Wait here. ${you} sends the trolley back`) : board());
    if (h === 'trolley') m.job = 'drive'; else if (arrow(q)) m.job = 'ride'; else m.job ??= first ? 'ride' : 'drive'; if (m.job === 'ride') return G(goal, board());
    if (flat(f, N.rm) > 2.2) return G(goal, go('rm', 'Go to the big remote control')); if (h !== 'trolley') return G(goal, homeNow(S) ? hold(go('rm', `Wait here. ${you} gets onto the trolley`), `Wait here. ${you} gets onto the trolley`) : wait(N.rm, 'Step off the arrows. The trolley comes back by itself'));
    if (atBench(S)) return G(goal, wait(N.rm, `There! ${you} jumps onto the bench`)); const a = arrowAt(nextPush(S)), here = flat(f, a) < .55; return G(goal, { tip: here ? S.stuck ? `Stay on this arrow. ${you} blows it over the rug` : 'Stay on this arrow' : 'Stand on the glowing arrow to steer', at: a, r: .5, wait: here });
  }
  trolley(p, o, h, G, you, first) {
    const S = this.sim.S, f = p.feet, q = o.feet, goal = S.auto ? 'Cross over to your partner' : 'Steer the trolley across to the television', at = [S.tx, TRY, S.tz]; if (!p.grounded) return null;
    if (h === 'trolley' && !S.auto && !first) return G(goal, homeNow(S) ? { tip: 'One of you has to steer. Jump back to the sofa', keys: ['Space'], at: N.se } : { tip: 'Nobody is steering, so it drives back by itself', at, wait: true });
    if (atBench(S) && (!S.auto || Math.hypot(S.tx - BAY[0], S.tz - BAY[1]) < .4)) return G(goal, { tip: 'Jump onto the bench', keys: ['Space'], at: [S.tx, BEN, -14.7] });
    if (S.auto) return G(goal, { tip: 'Stand still. It drives by itself', at, wait: true, r: .9 }); const d = arrow(q); if (!d) return G(goal, { tip: `Stay here. ${you} steers with the remote`, at, wait: true, r: .9 });
    if (inShag(S.tz)) return G(goal, { tip: 'The rug holds the wheels! Face backwards and hold Shift', keys: ['Shift'], at, look: [f[0] - d[0] * 6, f[1] + .5, f[2] - d[1] * 6], r: 1.1 }); return G(goal, { tip: `Hold on tight! ${you} is steering`, at, wait: true, r: .9 });
  }

  mirrors(p, o, h, hr, G, go, hold, wait, you, first) {
    const S = this.sim.S, m = this.mem, f = p.feet, q = o.feet, goal = 'Bounce the sunbeam onto the black sensor'; if (!p.grounded) return null; if (f[1] > BEN + 1) return G(goal, go('n2', 'Drop back down', { drop: 'Drop back down' }));
    if (hr < rank.bench) return G('Bring your partner over', S.auto ? hold(go('n1', `Wait here for ${you}`), `Wait here for ${you}`) : go('n1', 'Stand on the pad to send the trolley back'));
    const d = [0, 1].map((i) => flat(MIR[i], q)); if (p.using) m.mi = +p.using.slice(-1); else if (o.using) m.mi = 1 - +o.using.slice(-1); else if (Math.min(...d) < 1.7) m.mi = d[0] < d[1] ? 1 : 0; m.mi ??= first ? 0 : 1; const i = m.mi, a = AIM[i], w = go('m' + i, 'Go to the round mirror', { r: .6 }); if (!w.here && !p.using) return G(goal, w);
    const ok = Math.abs(S['m' + i] - a) < .06; return G(goal, { tip: ok ? i ? S.lit ? 'Hold it there!' : `Good. Keep holding E until ${you}'s light gets here` : `Good. Keep holding E. ${you} turns the other mirror` : i ? 'Hold E and look at the black sensor' : 'Hold E and look at the other mirror', keys: ['E'], at: N['m' + i], look: [f[0] + Math.sin(a) * 6, BEN + 1.2, f[2] + Math.cos(a) * 6], hold: true });
  }

  record(p, o, h, hr, G, go, hold, wait, you, first) {
    const S = this.sim.S, m = this.mem, f = p.feet, q = o.feet, i = this.me, goal = S.trk === 1 ? 'Swap places on the record player' : 'Play the record'; if (f[1] > BEN + 1.5 && f[0] < -20) return p.grounded ? G(goal, go('n2', 'Drop back down', { drop: 'Drop back down' })) : null;
    if (S.trk >= 2) { if (!p.grounded) return null; const gl = 'Go on through the speaker'; if (S.grillK < .95) return G(gl, wait(f, 'The music opens a way through the speaker')); if (onDisc(f) && S.sp > .1) return G(gl, wait(f, 'Wait until the record stops')); return G(gl, go('h2', 'Go through the speaker', { drop: 'Hop down', jump: 'Jump up' })); }
    if (hr < rank.bench) return p.grounded ? G('Bring your partner over', hold(go('n4', `Wait here for ${you}`), `Wait here for ${you}`)) : null; if (S.lidK < .9) return p.grounded ? G(goal, hold(go('n6', 'The lid is opening'), 'The lid is opening')) : null;
    const rides = S.trk === 1 ? S.r1 !== i : onDisc(f) && !onDisc(q) ? true : onDisc(q) ? false : o.using === 'slider' || flat(q, N.d1) < 1 ? true : p.using === 'slider' ? false : m.rides ?? first; m.rides = rides; const count = S.laps ? ` ${S.laps} of 3` : '';
    if (rides) {
      if (!onDisc(f)) { if (!p.grounded) return null; const w = go('d0', 'Go to the record player', { jump: 'Jump up onto the record player', r: .6 }); return G(goal, !w.here && !(f[1] > DECK - .2 && f[0] < -3.6 && f[0] > -5.6 && f[2] < -16) ? w : onDisc(q) ? { ...w, tip: `Wait until ${you} steps off`, wait: true } : S.sp > .3 ? { ...w, tip: 'Wait until the record slows down', wait: true } : { tip: 'Step onto the record', at: [-3.2, DECK, -16.9] }); }
      if (!p.grounded) return null; const a = pastArm(f), r = Math.hypot(f[0] - DISC[0], f[2] - DISC[1]) || 1; if (S.sp > .15 && a < 0 && a * r > -1.25 - S.sp * .55) return G(goal, { tip: 'Jump over the needle arm!', keys: ['Space'], at: discAt(1), now: true });
      const at = [DISC[0] + (f[0] - DISC[0]) / r * 1.9, DECK, DISC[1] + (f[2] - DISC[1]) / r * 1.9]; return G(goal, { tip: S.sp < .15 ? `Stand still. ${you} starts the record` : Math.abs(r - 1.9) > .45 ? 'Stand on the grooves, halfway out' : `Get ready to jump over the needle arm.${count || ' Three times!'}`, at, wait: Math.abs(r - 1.9) < .45, r: .3 });
    }
    if (onDisc(f)) return p.grounded ? G(goal, S.sp > .22 && !(pastArm(f) > .4 || pastArm(f) < -2) ? wait(f, 'Wait for a moment, then step off') : { tip: `Step off. ${you} rides next`, at: N.d0 }) : null; if (!p.grounded) return null;
    const w = go('d1', 'Go to the speed slider', { jump: 'Jump up onto the record player', r: .6 }); if (!w.here && !p.using) return G(goal, w); if (!onDisc(q)) return G(goal, { ...w, tip: `Wait until ${you} is on the record`, wait: true, let: true });
    m.fast = S.sp < (m.fast ? .62 : .52); return G(goal, m.fast ? { tip: S.sp < GREEN[0] ? 'Hold E to speed up the record' : `Keep it in the green.${count}`, keys: ['E'], at: N.d1, look: [SLIDER[0], DECK, SLIDER[2]], hold: true } : { ...w, tip: `Let go of E, or it gets too fast.${count}`, at: N.d1, wait: true, let: true });
  }

  shelf(p, o, h, hr, G, go, hold, wait, you, first) {
    const S = this.sim.S, m = this.mem, f = p.feet, q = o.feet, i = S.lk, goal = 'Climb the bookshelf, one on each side'; if (!p.grounded) return null; if (i >= 8) return G('Climb to the top of the bookshelf', go('t0', 'Climb the steps', { jump: 'Jump to the next step', drop: 'Hop down' }));
    if (hr < rank.hall) return G('Go on through the speaker', hold(go('h2', `Wait here for ${you}`), `Wait here for ${you}`));
    const a = sideOf(f), b = sideOf(q), high = f[1] > BEN + 1, qh = q[1] > BEN + 1; if (a !== b && Math.abs(q[0] - 14.95) > .8) m.sd = this.solo && !high && !qh && m.sd ? m.sd : a; else if (high && !qh) m.sd = a; else if (qh && !high) m.sd = -b; m.sd ??= first ? -1 : 1; if (this.solo && a !== b && q[0] > 15.6) m.sd = -1; const mine = m.sd;
    if (puller(i) === mine) { const n = pullAt(i), at = N[n], bk = bookAt(i), w = go(n, mine === a ? 'Go to the red book' : 'Go through the gap to the red book', { jump: 'Jump back to your step', drop: 'Hop down', r: .5 }); return G(goal, !w.here && !p.using ? w : { tip: S.ext > .9 ? `Keep holding E while ${you} jumps` : `Hold E to pull the red book. A step comes out for ${you}`, keys: ['E'], at, look: bk, hold: true }); }
    const n = climbFrom(i), w = go(n, mine === a ? 'Go to your side of the bookshelf' : 'Go through the gap to the other side', { jump: 'Jump back to your step', drop: 'Hop down', r: .6 }); if (!w.here) return G(goal, w);
    return G(goal, S.ext > .95 ? { tip: 'Jump onto the step', keys: ['Space'], at: stepAt(i) } : { ...w, tip: `Wait. ${you} pulls a book and your step comes out`, wait: true });
  }

  mobile(p, o, z, h, hr, G, go, hold, wait, you, first) {
    const S = this.sim.S, m = this.mem, f = p.feet, q = o.feet, goal = 'Turn the mobile to the fireplace together', L = aboard(S, f), H = aboard(S, q), on = z === 'mobile' && !!L, to = (d) => trail(S, f, d); if (!p.grounded) return null;
    if (hr < rank.top) return G(`Wait for ${you}`, on ? { tip: `Go back. ${you} is not here yet`, at: to(8) } : hold(go('t1', `Wait here for ${you}`), `Wait here for ${you}`));
    if (S.mob && on && L) return G(goal, L[0] < -5.7 ? { tip: 'Step across onto the mantelpiece', at: N.k0 } : { tip: 'Walk along the leaf to the mantelpiece', at: to(-6.6), r: .2 });
    if (S.over && !(H && L)) {
      const gl = `Follow ${you} across`; if (on) return G(gl, Math.abs(L[0] + 6) < .7 ? { tip: 'Stand still. It takes you over', at: to(-6), wait: true } : { tip: 'Walk to the far end. It turns by itself', at: to(-6), r: .2 });
      const w = go('t1', 'Go to the edge above the mobile', { r: .5 }); return G(gl, !w.here ? w : S.ma < FROM + .05 && Math.abs(S.mt) < .08 ? { tip: 'Hop onto the leaf', keys: ['Space'], at: leafEnd(S, 1, 5.4) } : { ...w, tip: 'Wait for the mobile to swing back', wait: true });
    }
    if (H || L) m.off = this.sim.time; if (H && !L) m.far = false; else if (H && L) m.far = L[0] < H[0]; else if (L) m.far = true; else if (this.sim.time - (m.off ?? -9) > 2.5) m.far = first; m.far ??= first; /* whoever is on it alone goes to the far end; nobody on it: the usual order. So both players are always told the same */
    if (L && on) {
      if (m.far && !H) { const d = Math.abs(L[0] + 3.6); return G(goal, d < .8 ? { tip: `Stop here, so ${you} can hop on behind you`, at: to(-3.6), wait: true } : { tip: L[0] < -4 ? 'Come back a little. The other end is too high' : 'Walk along the leaf, just past the middle', at: to(-3.6), r: .2 }); }
      if (!H) return G(goal, first ? { tip: 'Walk along the leaf, just past the middle', at: to(-3.6), r: .2 } : { tip: `Go back. ${you} goes first`, at: to(8) });
      const e = m.far ? -1 : 1, d = L[0] * e; if (d < 5.4) return G(goal, { tip: 'Walk to the round end', at: to(6.2 * e), r: .2 }); if (H[0] * -e < 3.4 || Math.abs(S.mt) > .11) return G(goal, { tip: `Wait. It has to hang level. ${you} goes to the other end`, at: to(6.2 * e), wait: true });
      const u = puffDir(S, e); return G(goal, { tip: 'Face sideways and hold Shift to turn the mobile', keys: ['Shift'], at: to(6.2 * e), look: [f[0] + u[0] * 6, f[1] + .6, f[2] + u[2] * 6], r: 1 });
    }
    if (m.far) { const w = go('t1', 'Go to the edge above the mobile', { r: .5 }); return G(goal, w.here ? S.ma > FROM + .07 ? { ...w, tip: 'Wait for the mobile to swing back', wait: true } : { tip: 'Hop onto the wooden leaf', keys: ['Space'], at: leafEnd(S, 1, 5.5) } : w); }
    const w = go('t1', 'Go to the edge above the mobile', { r: .6 }); return G(goal, !w.here ? w : H && H[0] < -2.4 && lowEnough(S) ? { tip: 'Hop onto the leaf', keys: ['Space'], at: leafEnd(S, 1, 5.4) } : { ...w, tip: S.ma > FROM + .07 ? 'Wait for the mobile to swing back' : H ? H[0] < -4.6 ? `Too high! ${you} has to come back a little` : `Wait until ${you} is past the middle` : `Wait. ${you} goes first, past the middle`, wait: true });
  }

  chase(p, o, you) {
    const sim = this.sim, S = sim.S, m = this.mem, f = p.feet, q = o.feet, mine = S.vt === this.me, d = Math.hypot(f[0] - S.vx, f[2] - S.vz), hd = Math.hypot(q[0] - S.vx, q[2] - S.vz), left = 3 - S.hits, goal = S.hits ? `Stop the vacuum: ${left} more ${left > 1 ? 'hits' : 'hit'}` : 'Stop the robot vacuum', G = (x) => ({ goal, ...x }), t = sim.time;
    const run = () => { if (!(m.ft > t)) { m.ft = t + .4; m.fp = flee(sim, f, m.fp); } return floorway(sim, f, m.fp); };
    if (S.vs >= 5) { const gl = 'Leave the living room together'; if (S.exit < 1) return { goal: gl, tip: 'You did it! It drives home and opens the door', at: d < 3.5 ? run() : f, wait: d >= 3.5 }; if (f[2] > 17 && Math.abs(f[0] - 19) < 2.6) { const x = q[2] > 18 && q[0] > 19 ? 18.1 : q[2] > 18 ? 19.9 : this.me ? 19.9 : 18.1; return { goal: gl, tip: f[2] > 19 ? `Wait here for ${you}` : 'Go out through the open door', at: [x, 0, 20.4], wait: f[2] > 19.6 }; } return { goal: gl, tip: 'Go out through the open door', at: floorway(sim, f, [19, 17.6]), far: [19, 0, 19.6] }; }
    if (!p.grounded && S.vs !== 4) return null;
    if (S.vs === 1) return G(S.hits || S.bn ? { tip: mine ? 'It wants you next. Get away from it!' : `It wants ${you} next. Get ready to spray its eye`, at: d < 9 ? run() : f, wait: d >= 9 } : { tip: mine ? 'It is waking up, and it wants you. Get ready to run!' : `It is waking up, and it wants ${you}. Get ready to spray its eye!`, at: d < 9 ? run() : f, wait: d >= 9 });
    if (S.vs === 3) return G({ tip: 'It cannot see! Keep out of its way', at: d < 5 ? run() : f, wait: d >= 5 });
    if (S.vs === 4) {
      if (!p.grounded) return null; const w = [S.vx + (f[0] - S.vx) / (d || 1) * 2.2, S.vz + (f[2] - S.vz) / (d || 1) * 2.2]; if (d > hd + 1.5 && hd < 7) return G({ tip: `Quick! ${you} is nearest. Jump on its red button`, at: d > 4 ? floorway(sim, f, w) : f, wait: d <= 4 });
      return G(d > 2.75 ? { tip: 'Now! Get to it and jump on its red button', at: floorway(sim, f, w) } : { tip: 'Jump on the red button!', keys: ['Space'], at: [S.vx, .9, S.vz] });
    }
    if (mine) return G({ tip: d < 5 ? 'Run! It is right behind you. Q makes you dash' : `Run! ${you} sprays its eye`, keys: d < 5 ? ['W', 'Q'] : ['W'], at: run(), flee: true });
    const e = eyeAt(S), t2 = facing(sim, f), near = Math.hypot(e[0] - f[0], e[2] - f[2]) < 5.6; const back = !near && d < 5.4 && (f[0] - S.vx) * Math.sin(S.vy) + (f[2] - S.vz) * Math.cos(S.vy) < .5; // behind it: salt slows it down, so you can catch up
    return G({ tip: near ? 'Hold Shift to spray its eye, and keep beside it!' : back ? 'Hold Shift! Spraying slows it down. Then get in front' : `Get in front of its eye while it chases ${you}`, keys: near || back ? ['Shift'] : [], at: floorway(sim, f, [t2[0], t2[2]]), look: near ? e : back ? [S.vx, .6, S.vz] : undefined, r: near || back ? 9 : .5, move: true });
  }
}
