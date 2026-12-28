// The bathroom and laundry played by script, up to any point you like. Used by several tests.
import { makeSim, Bots } from './helpers.js';
import { SOAPS, ROUNDS, TOP, SILL, TAB, FAR, HIGH, RIM, strip, onBoard, upBoard, tray, trayUnder, hopOver, boarding, VENTS, PADS, DRUM, DR, SPEED, STOP, KNOBS, lean, inDrum, inBoat, LAND, DOCKED, CRANKS, HOME, SPIKES } from '../src/levels/house/laundry.js';
import { wrap } from '../src/sim/vec.js';
export async function stops(until = 'done', opts = {}) {
  const sim = await makeSim({ room: 'laundry', ...opts }), b = new Bots(sim), S = sim.S, c = b.cmd, say = (m) => process.env.TRACE && console.log(sim.time.toFixed(1), m, sim.players.map((p) => p.feet.map((x) => +x.toFixed(1)).join(',')).join(' | '), JSON.stringify(b.events.slice(-3))), P = (k) => b.p(k), at = (n) => until === n, a = opts.first ?? 0, o = 1 - a, out = { sim, b };
  b.tick(60);
  // 1. soapy board: one sprays, the other climbs; then the one on top sprays
  b.go(o, -28.2, 9.4); b.go(a, -30, 8); const climb = (k, s) => { b.until(() => { const u = Math.max(0, Math.min(1, upBoard(P(k).feet))), t = strip(Math.min(6, Math.floor(u * 7 + .6))); b.face(s, t); c[s].spray = true; if (S['g' + Math.min(6, Math.floor(u * 7 + .5))] > .5) b.steer(k, -30, -7); else b.steer(k, -30, onBoard(P(k).feet) ? -7 : 7.6); return P(k).feet[1] > 5.9 && P(k).grounded; }, 25, 'up the board'); b.stop(k); b.stop(s); };
  climb(a, o); b.go(a, -28.6, -6.4); b.go(o, -30, 8); climb(o, a); b.go(o, -30.2, -7, { hop: false }); say('both on the bath'); if (at('bath')) return out;
  // rubber duck, up in the corner
  b.go(a, -33.4, -6.3); b.go(o, -32.4, -6.2); b.boost(o, a, -35, 9.1, -7.5); b.until(() => S.art_duck, 3, 'duck'); say('duck'); b.go(a, -33, -6.4, { hop: false });
  // 2. boat: a stands left at the back, o right; both spray backwards
  row(sim, b, a, o); say('moored'); b.go(a, -14.9, -11.4); b.go(o, -14.9, -10.2); b.jumpTo(a, -13, -13); b.jumpTo(o, -13, -14.4); say('on the shelf'); if (at('shelf')) return out;
  // 3. mirror
  b.go(a, -10, -14.6); b.go(a, -8.8, -15.7); b.until(() => { c[a].grab = true; return P(a).using === 'hot'; }, 3, 'tap'); b.go(o, -7.8, -14.4);
  b.until(() => { c[a].grab = S.fr < 2; if (S.fr > 1) return true; const s = SOAPS[S['k' + (S.fr * ROUNDS[0] + S.fs)]], f = P(o).feet; if (S.steam < .6) { b.steer(o, f[0], -14.4); return false; } if (Math.abs(f[0] - s[0]) > .5) b.steer(o, f[2] < -14 ? s[0] : f[0], -14.5); else { b.steer(o, s[0], s[2]); } if (f[1] > TOP + .2 && Math.abs(f[0] - s[0]) > .7) b.steer(o, f[0], -14.6); return false; }, 60, 'mirror'); b.stop(a); b.stop(o); say('mirror solved'); if (at('pump')) return out;
  // 4. bubble: o rides, a pumps and sprays; past the boat on its shelf, under one brush, over the next
  b.go(a, -7.6, -14.6); b.go(a, -4.6, -14.9); b.go(o, -7.6, -14.4); b.go(o, -2.7, -14.4); b.go(o, -2.7, -14.8); b.go(a, -4.5, -15.4); b.until(() => { c[a].grab = true; b.steer(o, -2.7, -14.8); return S.bub === 2; }, 6, 'bubble'); c[a].grab = false; b.stop(o); say('in the bubble');
  drift(sim, b, a, o); say('over the ledge'); b.until(() => P(o).grounded, 3, 'landed'); b.go(o, -1.8, 7.4, { hop: false }); b.tick(100); say('towel down'); b.go(o, -2, 5.4); if (P(a).feet[0] > -3.1 && P(a).feet[2] > -1.8) b.go(a, -4, P(a).feet[2], { hop: false }); b.go(a, -4, -2.2, { hop: false }); b.go(a, -4, 5.6, { hop: false, time: 6 }); say('both on the ledge'); b.until(() => S.flapK >= 1, 4, 'hatch'); if (at('hatch')) return out;
  // through the hatch
  for (const k of [a, o]) { b.go(k, -2, 6.5, { hop: false }); b.until(() => { b.steer(k, 8, 6.5); return P(k).feet[0] > 6 && P(k).grounded; }, 6, 'chute'); b.go(k, 7.5, k === a ? 4.6 : 8.4); } say('folding table'); if (at('table')) return out;
  // 5. washing lines: a cranks, o rides; then o cranks from the far side
  ride(sim, b, o, a, 0); say('across'); b.go(o, 33.4, 12.2, { hop: false }); ride(sim, b, a, o, 1); say('both across'); if (at('far')) return out;
  // 6. warm air
  fly(sim, b, a, o, 0, true); say('on the dryer'); b.go(a, 30, -13); fly(sim, b, o, a, 1); say('both on the dryer'); if (at('dryer')) return out;
  for (const k of [a, o]) { b.go(k, 22.4, -10.4 - k * .4, { hop: false }); b.jumpTo(k, 19, -10.4 - k * .4); b.go(k, 17.6 - k * 1.1, -10.4, { hop: false }); } say('on the washing machine'); b.until(() => S.lidK >= 1, 4, 'lid'); for (const k of [a, o]) b.until(() => { b.steer(k, 14.2 + k - .5, -13.3); return P(k).feet[1] < 4 && P(k).grounded; }, 6, 'into the drum'); b.stop(a); b.stop(o); say('in the drum'); if (at('drum')) return out;
  tumble(sim, b); say('beaten'); b.until(() => S.out && S.exit >= 1, 14, 'foam'); b.stop(a); b.stop(o); b.tick(40); say('out of the machine'); if (at('floor')) return out;
  for (const k of [0, 1]) { b.go(k, 25.6, -2 + k * 0, { hop: false, time: 12 }); b.go(k, 25.6 - k, 15.6, { hop: false, time: 12 }); b.go(k, 15.6 + k, 15.8, { time: 12 }); } b.until(() => { for (const k of [0, 1]) b.steer(k, 15.7 + k, 18.6); return S.done; }, 12, 'out'); say('done'); return out;
}
/** Both aboard and round the toys. */
export function row(sim, b, a, o, time = 60) {
  const S = sim.S, c = b.cmd, P = (k) => b.p(k); b.go(a, -30.6, -7.6, { hop: false }); b.jumpTo(a, -31.2, -10.2); b.go(o, -29.4, -7.6, { hop: false }); b.jumpTo(o, -30, -10.2); const path = [[-28.4, -12.6], [-24.4, -11.4], [-21.4, -13.3], [-17.6, -12.4]]; let leg = 0;
  const stand = (k, l, s) => { const t = [Math.cos(S.oy) * l + Math.sin(S.oy) * s, -Math.sin(S.oy) * l + Math.cos(S.oy) * s]; b.steer(k, S.ox + t[0], S.oz + t[1]); };
  b.until(() => { if (S.know) return true; while (leg < 3 && S.ox > path[leg][0] - 1) leg++; const t = path[leg], w = wrap(Math.atan2(-(t[1] - S.oz), t[0] - S.ox) - S.oy); stand(a, -1.2, -.85); stand(o, -1.2, .85); const back = [-Math.cos(S.oy), -.1, Math.sin(S.oy)]; c[a].aim = back; c[o].aim = back; c[a].spray = w < .25; c[o].spray = w > -.25; return false; }, time, 'rowing'); b.stop(a); b.stop(o); b.until(() => S.moor, 8, 'mooring'); b.tick(20);
}
/** k sprays the bubble along from underneath. */
export function drift(sim, b, k, r, time = 60) {
  const S = sim.S, c = b.cmd; b.until(() => { if (S.bub !== 2) return true; const z = S.bz, first = z < -4.2, y = first ? 9.4 : 12.4, rise = S.by < y, along = first || S.by > 11.7, f = b.p(k).feet;
    b.steer(k, -4.2, Math.min(2.4, along ? z - (first ? 3.2 : 2) : z - .5)); const n = b.p(k).nozzle, d = [S.bx - n[0], S.by - n[1], S.bz - n[2]], l = Math.hypot(...d); c[k].aim = d; c[k].spray = l < 5.8 && (along ? d[2] > .9 && S.by < y + .6 : rise); return false; }, time, 'bubble ride'); b.stop(k); if (b.p(r).feet[2] < 4) throw Error('bubble popped at ' + [S.bx, S.by, S.bz].map((x) => x.toFixed(1)));
}
/** r rides both lines while w turns handle i. */
export function ride(sim, b, r, w, i, time = 60) {
  const S = sim.S, c = b.cmd, P = (k) => b.p(k); if (i) b.go(w, 33.6, 12.2, { hop: false }); else b.go(w, 7, 3.9); b.until(() => { c[w].grab = true; return P(w).using === 'crank' + i; }, 3, 'handle'); b.go(r, 8.9, 5, { hop: false });
  b.until(() => { const f = P(r).feet, t = trayUnder(S, f, 1.2); c[r].jump = false; c[w].grab = true; if (f[0] > 31.2 && P(r).grounded) return true; if (!P(r).grounded) return false; if (t < 0) { b.steer(r, 8.9, 5); const n = boarding(S); if (n && S.lv < .1 && Math.hypot(f[0] - 8.9, f[2] - 5) < .4) b.jumpTo(r, n[0], n[2]); return false; }
    const m = tray(t, S.line), q = t < 3 ? hopOver(S, t) : -1; b.steer(r, m[0], m[2]); if (S.lv < .1 && q >= 0) { const n = tray(q, S.line); b.jumpTo(r, n[0], n[2]); } else if (S.lv < .1 && t > 2 && m[0] > 29.3) b.jumpTo(r, 33, m[2]); return false; }, time, 'washing line'); b.stop(w); b.stop(r);
}
/** r floats from vent to vent while w stands on the pads. */
export function fly(sim, b, r, w, s, radio) {
  const S = sim.S, c = b.cmd, P = (k) => b.p(k), pad = (i) => PADS[s][i]; b.go(w, pad(0)[0], pad(0)[2], { hop: false }); b.go(r, 34, 6.8, { hop: false }); b.tick(40); c[r].jump = true; let v = 0, high = false;
  b.until(() => { const f = P(r).feet, q = v < 3 ? VENTS[v] : [33, -12]; c[r].jump = f[2] > 5.4; b.steer(w, pad(Math.min(v, 2))[0], pad(Math.min(v, 2))[2]); const top = [10.9, radio && !S.art_radio ? 16.9 : 11.7, 14.2][v]; if (radio && v === 1 && f[1] > 16.6) b.steer(r, 34.4, -1.9); else b.steer(r, q[0], q[1]);
    if (v < 3 && P(r).chute && f[1] > top && Math.abs(f[2] - q[1]) < .7 && (v !== 1 || !radio || S.art_radio)) { v++; } return v === 3 && P(r).grounded && f[1] > HIGH - .3; }, 40, 'warm air ' + s); b.stop(r); b.stop(w);
}
/** Both run against the drum, hop the buttons, and when it slows down one lifts the other to the stop button. skill 1 plays well. */
export function tumble(sim, b, { skill = 1, time = 200, r = () => .5, watch } = {}) {
  const S = sim.S, c = b.cmd, late = [[], []]; let up = 0;
  b.until(() => { watch?.(); if (S.dr === 4) return true;
    for (const k of [0, 1]) { const p = b.p(k), q = p.pos, a = lean(q), g = Math.sign(SPEED[Math.min(2, S.hits)]); c[k].spray = c[k].jump = false; let mx = 0, mz = Math.max(-1, Math.min(1, (DRUM[2] + (k ? .9 : -.9) - q[2]) * 2));
      if (S.dr === 2 || S.dr === 1) { const goal = -.12 * g, d = goal - a; mx = Math.abs(S.dw) > .3 ? (d * g < .08 ? -g : g * -.2) : Math.max(-1, Math.min(1, d * 4)); let near = false; for (const [kn, z] of KNOBS) { const t = wrap(kn + S.da - a) * DR * -g; if (t > .3 && t < 1.7 && Math.abs(q[2] - DRUM[2] - z) < 1.35) near = true; } late[k].push(near); const n = late[k].at(-1 - Math.round((1 - skill) * 14)); if (n && Math.abs(S.dw) > .4) c[k].jump = true; }
      else if (S.dr === 3) { const o = b.p(1 - k); if (k === up) { mx = -.25 * g; mz = (DRUM[2] - .5 - q[2]) * 2; if (Math.hypot(o.pos[0] - q[0], o.pos[2] - q[2]) < 1.6) { b.face(k, o.pos); c[k].spray = true; } } else { const lift = b.p(up); if (p.grounded || q[1] < 5) { mx = (lift.pos[0] + .55 - q[0]) * 2; mz = (lift.pos[2] + .2 - q[2]) * 2; } else { mx = (STOP[0] - q[0]) * 2; mz = (STOP[2] - q[2]) * 2; } } }
      const l = Math.hypot(mx, mz); c[k].mx = l > 1 ? mx / l : mx; c[k].mz = l > 1 ? mz / l : mz; }
    if (S.dr !== 3) up = S.hits % 2; return false; }, time, 'washing machine hits ' + S.hits); b.stop(0); b.stop(1);
}
const A = { know: 1, moor: 1, ox: DOCKED[0], oz: DOCKED[1] }, B = { ...A, fr: 2 }, C = { ...B, towel: 1, towelK: 1 }, D = { ...C, flap: 1, flapK: 1 }, E = { ...D, lid: 1, lidK: 1 }, F = { ...E, dr: 4, hits: 3, port: 1, portK: 1, foam: 1, out: 1 };
/** What is already solved at each checkpoint. */
export const STATES = [{}, {}, A, B, C, D, D, D, { ...E, dr: 1 }, F];
export async function at(cp, opts = {}) { const sim = await makeSim({ room: 'laundry', ...opts }), b = new Bots(sim); Object.assign(sim.S, STATES[cp]); sim.level.fresh(sim); sim.players.forEach((p, i) => { p.checkpoint = cp; const s = sim.level.checkpoints[cp].spawn; p.teleport([s[0] + (i ? .45 : -.45), s[1] + .6, s[2]]); p.pass = null; }); b.tick(20); return { sim, b, S: sim.S }; }
