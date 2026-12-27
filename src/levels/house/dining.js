// Dining room. 1 unit = 10 cm, table top at y = 7.2. Geometry and colliders come from tools/dining.py; this file holds the rules.
// Route: chair > table > cake stand > flower door > lamp > bar > napkin glide > sideboard > lantern > cabinet > slide > exit.
import { clamp, approach, smooth, lerp, add, qaxis, wrap } from '../../sim/vec.js';

export const T = 7.2, BAR = 9.35, SIDE = 6.5, CAB = 15.5, PULL = 4.5;
export const BUTTONS = {
  ramp: { pos: [11.4, T, -2.9], r: .75 },
  card: { pos: [7.4, T + 5, -2.1], r: .75 },
  draw: { pos: [-26.1, BAR, 1.1], r: .75 },
};
export const LAUNCH = [7, 2.6], HIT = [12.3, 2.6], STAND = [7.4, -2.1], LAMP = [-16.8, 8.3, 0], ROPE = 18.2, SWING = 3.5, FLAME = 1.1, CORNER = 1.15;
export const LANTERN = [17.9, -17.6], GLIDE0 = [-25.6, BAR, -2.2], SIDEBOX = [-8, 15.7, -20, -16.2];
const HAND = .9; // how far above our feet we hold the napkin
export const liftY = (s) => lerp(SIDE, 19, s.lift), DOCK = (CAB - SIDE) / (19 - SIDE);
export const lampPos = (x) => [LAMP[0] + x, LAMP[1] + ROPE * (1 - Math.cos(Math.asin(clamp(x / ROPE, -1, 1)))), 0];
export const chairX = (s) => smooth(s.chair) * PULL;
export const handleAt = (s, i) => [16.05 + chairX(s), .7, i ? 1.6 : -1.6];
export const ringPos = (s, i) => { const u = [.17, .33, .5, .66, .82][i], x = 24 + Math.sin(s.ring * .9 + i * 2.1) * 1.25; return { p: [x, CAB * (1 - u) + .02, -14 + 22 * u], roll: -(x - 24) / .57 }; };
/** The corner of the napkin that shaker i holds, at hand height. */
export function corner(s, i) { const c = Math.cos(s.gh), n = Math.sin(s.gh), k = i ? CORNER : -CORNER; return [s.gx - c * k, s.gy + HAND, s.gz + n * k]; }
export const onKnife = (f, at) => Math.abs(f[0] - at[0]) < 1.05 && Math.abs(f[2] - at[1]) < .95 && f[1] > T - .1 && f[1] < T + 1.9;
export const onTray = (f) => Math.hypot(f[0], f[2]) < 3.42 && f[1] > T - .1 && f[1] < T + 7;
export const onLamp = (s, f) => { const l = lampPos(s.lx); return Math.abs(f[0] - l[0]) < 1.45 && Math.abs(f[2]) < 1.45 && f[1] > l[1] - .4 && f[1] < l[1] + 2; };
export const inLantern = (s, f) => Math.hypot(f[0] - LANTERN[0], f[2] - LANTERN[1]) < 1.95 && Math.abs(f[1] - liftY(s)) < 1;
export const overSide = (x, z, m = 0) => x > SIDEBOX[0] + m && x < SIDEBOX[1] - m && z > SIDEBOX[2] && z < SIDEBOX[3] - m;

/** Every puzzle has to be solved. Remembers how a shaker got where it is; anyone who slipped past goes back to their checkpoint. */
function fairPlay(sim, p, dt) {
  const S = sim.S, f = p.feet, [x, y, z] = f; if (!p.alive) { p.pass = null; return; }
  const table = y > T - .3 && Math.abs(z) < 5.6 && Math.abs(x) < 14.6;
  const m = p.pass ??= { left: table && x < -3.4 || x < -14, flung: y > T + 4 && x > 4, turn: 0, tray: S.tray, bad: 0, swung: x < -20 && y > BAR - 1, flew: z < -14 };
  const tr = onTray(f) && p.grounded; if (tr) m.turn += S.tray - m.tray; m.tray = S.tray;
  if (p.grounded && table && x > 3.5) { m.turn = 0; m.left = false; if (y < T + 2.6) m.flung = false; } // each crossing starts afresh
  if (p.grounded && onLamp(S, f) && Math.abs(S.lx) > 1.7) m.swung = true; if (p.grounded && table) m.swung = false;
  if (p.carry) m.flew = true; if (table && x < -3.4 && p.grounded && m.turn > 2.5) m.left = true;
  let why = null;
  if (table) {
    if (S.chair < .97) why = 1; else if (!S.fence && x < 4) why = 1; else if (x < -3.6 && !m.left && !tr) why = 1; else if (y > T + 4.4 && Math.hypot(x - STAND[0], z - STAND[1]) < 2.3 && !m.flung && !S.fence) why = 1;
  } else if (y > BAR - .4 && x < -22.7 && Math.abs(z) < 5) { if (!m.swung && !S.draw) why = 1; } else if (z < -13.7 && y > SIDE - .4) { if (x > 19.9 ? !S.dock : !m.flew && S.gs !== 2) why = 1; }
  else if (y < 3 && p.grounded && p.checkpoint >= 1 && !S.dock) why = 'floor';
  m.bad = why ? m.bad + dt : p.grounded ? 0 : m.bad; if (m.bad > .3) { p.invuln = 0; p.die(why === 'floor' ? 'floor' : 'shortcut'); }
}

export default {
  id: 'dining', name: 'The dining room', geo: 'dining',
  smooth: ['chair', 'rampK', 'fenceK', 'tilt', 'tray', 'lx', 'drawK', 'gx', 'gy', 'gz', 'gh', 'lift', 'heat', 'runK', 'ring', 'exit'],
  checkpoints: [
    { spawn: [17, 0, 11.5], yaw: Math.PI },
    { spawn: [12, T, -1.4], yaw: -Math.PI / 2, box: [4.6, T - .2, -4.5, 14, T + .5, 4.5], when: (S) => S.chair >= .97 },
    { spawn: [-5.4, T, 0], yaw: -Math.PI / 2, box: [-14, T - .2, -4.5, -3.7, T + .5, 4.5], when: (S, p) => p.pass?.left },
    { spawn: [-25.8, BAR, 0], yaw: Math.PI / 2, box: [-28, BAR - .2, -4.5, -23.1, BAR + .5, 4.5], when: (S, p) => S.draw || p.pass?.swung },
    { spawn: [2, SIDE, -17.4], yaw: Math.PI / 2, box: [-8, SIDE - .2, -20, 15.7, SIDE + .5, -16.2], when: (S) => S.gs === 2 },
    { spawn: [23, CAB, -16.6], yaw: 0, box: [20, CAB - .2, -20, 28, CAB + .5, -14], when: (S) => S.dock },
    { spawn: [24, 0, 11.5], yaw: 0, box: [18, -.2, 7, 28, .6, 20], when: (S) => S.runK >= 1 },
  ],
  artifacts: [
    { id: 'compass', name: 'Old sea compass', note: 'It points to the nearest biscuit. North is just a coincidence.', pos: [-10.6, T + 3.95, 3.3] },
    { id: 'shell', name: 'Spider conch', note: 'Hold it to your ear and you can hear the washing-up.', pos: [10.4, SIDE + 4.05, -18.9] },
    { id: 'camera', name: 'Folding camera', note: 'One picture left on the film. Say cheese, or say nothing. It has all day.', pos: [26.8, CAB + 4.05, -18.9] },
  ],
  props: {},

  setup(sim) {
    Object.assign(sim.S, { chair: 0, ramp: 0, rampK: 0, fence: 0, fenceK: 0, tilt: 0, fling: 0, fw: 0, fp: 0, tray: 0, lx: 0, draw: 0, drawK: 0, gs: 0, gx: GLIDE0[0], gy: GLIDE0[1], gz: GLIDE0[2], gh: 1.95,
      lift: 0, heat: 0, dock: 0, run: 0, runK: 0, ring: 0, exit: 0, done: 0, ...Object.fromEntries(Object.keys(BUTTONS).map((k) => ['b_' + k, 0])) });
    const free = (s, p, id) => !s.players.some((o) => o !== p && o.alive && o.using === id); // one shaker to a handle
    sim.handles = [0, 1].map((i) => ({ id: 'loop' + i, r: 1.5, enabled: (s, p) => s.S.chair < 1 && free(s, p, 'loop' + i), at: (s) => handleAt(s.S, i) }))
      .concat([0, 1].map((i) => ({ id: 'cap' + i, r: 1.45, enabled: (s, p) => s.S.gs < 2 && free(s, p, 'cap' + i), at: (s) => corner(s.S, i) })));
    this.fresh(sim);
  },
  fresh(sim) { sim.h = { lv: 0, tv: 0, turned: 0, rider: -1, rest: 0, fall: [0, 0], off: 0, alone: 0, still: 0, gv: 0, ready: 0 }; sim.flingSeen = sim.S.fling; },
  onRestore(sim) { const S = sim.S; if (S.gs === 1) S.gs = 0; if (!S.dock) { S.lift = 0; S.heat = 0; } S.lx = 0; S.tray = Math.round(S.tray / (Math.PI / 2)) * Math.PI / 2; this.fresh(sim); },
  /** Nobody can lift a shaker who rides the tray, the lamp, the lantern or the napkin. */
  still(sim, p) { const f = p.feet, S = sim.S; return onTray(f) || f[0] < -13.45 && f[0] > -23.3 && f[1] > 5 && Math.abs(f[2]) < 1.65 || !S.dock && inLantern(S, f) || S.gs === 1 && /^cap/.test(p.using || '') || S.runK > 0 && f[2] > -14 && f[2] < 8 && f[0] > 21 && f[1] > .4; },

  /** Rules. Only the host runs this; the results travel in sim.S. */
  host(sim, dt) {
    const S = sim.S, P = sim.players, h = sim.h, Q = P.map((p) => p.feet), up = (i) => P[i].alive;
    for (const k in BUTTONS) {
      const b = BUTTONS[k], on = P.some((p) => sim.onSpot(p, b.pos, b.r)) ? 1 : 0;
      if (on !== S['b_' + k]) { S['b_' + k] = on; sim.emit('button', { on, pos: b.pos, id: k }); if (on && !S[{ ramp: 'ramp', card: 'fence', draw: 'draw' }[k]]) sim.emit('win', { pos: b.pos }); }
    }
    // 1. The chair takes two
    if (S.chair < 1) { const both = [0, 1].every((i) => P.some((p) => p.using === 'loop' + i)); S.chair = both ? Math.min(1, S.chair + dt / 3.4) : Math.max(0, S.chair - dt / 9); if (S.chair >= 1) sim.emit('win', { pos: handleAt(S, 0) }); }
    if (S.b_ramp) S.ramp = 1; S.rampK = approach(S.rampK, S.ramp, dt / 1.2);
    // 2. The cake knife: whoever lands hard on the handle throws the other one off the blade
    const L = P.findIndex((p, i) => up(i) && p.grounded && onKnife(Q[i], LAUNCH)), H = P.findIndex((p, i) => up(i) && p.grounded && onKnife(Q[i], HIT));
    P.forEach((p, i) => {
      if (!p.grounded) { h.fall[i] = Math.min(h.fall[i], p.vel[1]); return; } const v = -h.fall[i]; h.fall[i] = 0; if (v < 4 || !up(i) || !onKnife(Q[i], HIT) || L < 0 || L === i) return;
      S.fw = L; S.fp = v > 11 ? 1 : .35; S.fling = (S.fling + 1) % 1000; if (S.fp === 1) h.flip = .9; sim.emit('land', { p: i, v: 14, pos: Q[i] });
    });
    h.flip = Math.max(0, (h.flip || 0) - dt); const down = h.flip > 0 || H >= 0 && L < 0; S.tilt = approach(S.tilt, down ? 1 : 0, dt / (down ? .11 : .35));
    if (S.b_card) S.fence = 1; S.fenceK = approach(S.fenceK, S.fence, dt / 1.6);
    // 3. The flower door turns one way for as long as somebody outside blows on it; it clicks into place at every quarter
    const riders = [0, 1].filter((i) => up(i) && onTray(Q[i]) && P[i].grounded), wind = P.some((p, i) => !riders.includes(i) && Math.abs(Q[i][1] - T) < 1.2 && sim.sprayedAt(p, [0, T + 1.1, 0], 3.3)), q4 = Math.PI / 2;
    if (riders[0] !== h.rider) { h.rider = riders[0] ?? -1; h.from = Math.round(S.tray / q4); h.rest = 0; }
    const pinch = P.some((p, i) => up(i) && Q[i][1] > T - .1 && Q[i][1] < T + 6 && Math.hypot(Q[i][0], Q[i][2]) > 2.75 && Math.hypot(Q[i][0], Q[i][2]) < 4.1), left = h.rider >= 0 ? (h.from + 2) * q4 - S.tray : 9;
    if (h.rider >= 0 && left < .01) h.rest += dt; if (h.rest > 5) { h.from += 2; h.rest = 0; } // half a turn brings the rider to the other side; then it waits for them to get off
    let want = 0; if (pinch) h.tv = 0; else if (wind && left > .01) want = Math.min(.95, .12 + left * 1.6); else if (h.rider < 0 || left > .01) { const e = Math.round(S.tray / q4) * q4 - S.tray; want = clamp(e * 3, -.5, .5); }
    h.tv = approach(h.tv, want, dt * (Math.abs(want) < Math.abs(h.tv) ? 4 : 1.1)); S.tray += h.tv * dt;
    // 4. A real pendulum: spray pushes it, but only while it swings away from you
    const lamp = lampPos(S.lx), blow = !S.draw && P.some((p, i) => sim.sprayedAt(p, lamp, 1.7) && Q[i][0] > lamp[0] && !onLamp(S, Q[i])); const aboard = P.some((p, i) => p.grounded && onLamp(S, Q[i])), most = aboard ? SWING : .45; let a = -28 / ROPE * S.lx - h.lv * (aboard ? .05 : 1.3); // empty, it soon hangs still again
    if (blow && h.lv <= .15) a -= 3.1; const amp = Math.hypot(S.lx, h.lv / Math.sqrt(28 / ROPE)); if (amp > most) a -= h.lv * Math.min(8, (amp - most) * 9);
    h.lv += a * dt; S.lx += h.lv * dt;
    if (S.b_draw) S.draw = 1; S.drawK = approach(S.drawK, S.draw, dt / 2.6);
    // 5. The napkin
    const cap = [0, 1].map((i) => P.findIndex((p, k) => up(k) && p.using === 'cap' + i));
    if (S.gs === 0) { h.ready = cap[0] >= 0 && cap[1] >= 0 ? h.ready + dt : 0; S.gx = GLIDE0[0]; S.gy = GLIDE0[1]; S.gz = GLIDE0[2]; S.gh = 1.95; if (h.ready > .5) { S.gs = 1; h.off = 0; h.air = 0; sim.emit('boost', { p: 0, pos: GLIDE0 }); } }
    else if (S.gs === 1) {
      h.air += dt; let dx = 0, dz = 0; for (const p of P) { const l = Math.hypot(p.in.mx, p.in.mz); if (l > .2) { dx += p.in.mx / l; dz += p.in.mz / l; } }
      if (Math.hypot(dx, dz) > .15) S.gh += clamp(wrap(Math.atan2(dx, dz) - S.gh), -1, 1) * 1.15 * dt; S.gh = wrap(S.gh);
      const v = Math.min(4.6, h.air * 3), over = overSide(S.gx, S.gz, .5), breeze = S.gx > -20 && S.gx < -11 ? .9 : 0;
      S.gx = clamp(S.gx + Math.sin(S.gh) * v * dt, -26.4, 26.4); S.gz = clamp(S.gz + (Math.cos(S.gh) * v + breeze) * dt, -18, 18);
      S.gy += (h.air < .9 ? 1.5 : over ? -1.7 : S.gy > SIDE + 1.4 || !over ? -.52 : 0) * dt;
      h.off = cap.every((k) => k >= 0) ? 0 : h.off + dt;
      if (over && S.gy < SIDE + .15) { S.gs = 2; sim.emit('win', { pos: [S.gx, S.gy, S.gz] }); } else if (h.off > .45 || S.gy < SIDE - 1.4) { S.gs = 0; h.ready = -1.2; }
    }
    // 6. The lantern: Pepper makes the flame flare, Salt calms it. It only flies with both aboard
    if (!S.dock) {
      const y = liftY(S), fl = [LANTERN[0], y + FLAME, LANTERN[1]], ab = Q.map((f, i) => up(i) && inLantern(S, f)), both = ab[0] && ab[1];
      if (both) { h.alone = 0; if (sim.sprayedAt(P[1], fl, .9)) S.heat = Math.min(1, S.heat + dt * .6); if (sim.sprayedAt(P[0], fl, .9)) S.heat = Math.max(-1, S.heat - dt * .6); h.gv = approach(h.gv, S.heat * 2.1, dt * 1.6); }
      else { h.alone += dt; S.heat = approach(S.heat, 0, dt); h.gv = approach(h.gv, h.alone > 1.2 ? -1.8 : 0, dt * 3); }
      const was = S.lift; S.lift = clamp(S.lift + h.gv * dt / (19 - SIDE)); if (S.lift === was) { h.gv = 0; if (S.lift <= 0 && S.heat < 0) S.heat = 0; }
      const e = Math.abs(liftY(S) - CAB); h.still = both && e < .8 && Math.abs(h.gv) < .85 ? h.still + dt : 0; if (h.still > .5) { S.dock = 1; S.heat = 0; sim.emit('win', { pos: fl }); }
    } else S.lift = approach(S.lift, DOCK, dt * .12);
    // 7. The long cloth slide, and out
    if (S.dock && !S.run && Q.every((f, i) => up(i) && f[1] > CAB - .3 && f[0] > 20)) { S.run = 1; sim.emit('win', { pos: [24, CAB, -14] }); }
    S.runK = approach(S.runK, S.run, dt / 2); S.ring += dt;
    S.exit = approach(S.exit, S.runK >= 1 && Q.some((f) => f[1] < 1 && f[2] > 6) ? 1 : 0, dt / 1.8);
    if (!S.done && S.exit >= 1 && Q.every((f, i) => up(i) && f[0] > 21.8 && f[0] < 26.8 && f[2] > 18.3 && f[1] < 1.5)) { S.done = 1; sim.emit('levelDone', {}); }
  },

  /** Turns the shared state into moving geometry. Runs on both machines. */
  apply(sim, dt) {
    const S = sim.S, M = sim.movers, y1 = [0, 1, 0], z1 = [0, 0, 1];
    M.chair.set(add(M.chair.home, [chairX(S), 0, 0]));
    const clear = (b) => sim.players.every((p) => !p.alive || !sim.inBox(p.feet, b));
    if (S.rampK >= 1 && !sim.rampOn && clear([13.6, 3.4, -2.8, 19.5, 6.5, 0])) sim.rampOn = true; M.ramp.enable(!!sim.rampOn); M.ramp.set(M.ramp.home, M.ramp.homeQ);
    M.knife.set(M.knife.home, qaxis(z1, lerp(.15, -.15, S.tilt)));
    const k = smooth(S.fenceK); for (let i = 0; i < 4; i++) { const c = M['card' + i]; c.set([c.home[0] + (i % 2 ? .1 : 0) * k, c.home[1], lerp(c.home[2], 5.0 + i * .16, k)], [0, 0, 0, 1]); }
    M.tray.set(M.tray.home, qaxis(y1, S.tray));
    const l = lampPos(S.lx); M.lamp.set(l, qaxis(z1, Math.asin(clamp(S.lx / ROPE, -1, 1))));
    M.draw.set(M.draw.home, qaxis(z1, lerp(1.5, -Math.atan2(BAR - T, 9.55), smooth(S.drawK))));
    M.lantern.set([LANTERN[0], liftY(S), LANTERN[1]]);
    M.slide.enable(S.runK >= 1); M.slide.set(M.slide.home, M.slide.homeQ);
    for (let i = 0; i < 5; i++) { const r = ringPos(S, i), m = M['ring' + i]; m.enable(S.runK >= 1); m.set(S.runK > .2 + i * .15 ? r.p : [r.p[0], -20, r.p[2]], qaxis(z1, r.roll)); }
    M.exit_door.set(add(M.exit_door.home, [-smooth(S.exit) * 4.9, 0, .5 * Math.min(1, S.exit * 6)]));
    if (S.fling !== sim.flingSeen) {
      sim.flingSeen = S.fling; const p = sim.players[S.fw], f = p.feet;
      if (p.local && p.alive && onKnife(f, LAUNCH)) { if (S.fp < 1) p.launch([0, 5.5, 0], 0); else { const v = 18.4, t = (v + Math.sqrt(v * v - 56 * 5.05)) / 28; p.launch([(STAND[0] - f[0]) / t, v, (STAND[1] - f[2]) / t], t); (p.pass ??= {}).flung = true; } sim.emit('boost', { p: p.index, pos: p.pos }); }
    }
    for (const p of sim.players) {
      if (!p.local) continue; const i = p.using === 'cap0' ? 0 : p.using === 'cap1' ? 1 : -1, was = p.carry; p.carry = null;
      if (S.gs === 1 && i >= 0 && p.alive) { const c = corner(S, i), v = 1 / dt, o = was?.at || c; p.carry = { to: [c[0], c[1] - HAND + .55, c[2]], at: c, v: [0, 1, 2].map((k) => clamp((c[k] - o[k]) * v, -8, 8)) }; }
      if (S.gs === 2 && p.checkpoint === 3) p.checkpoint = 4; if (S.dock) p.checkpoint = Math.max(p.checkpoint, 5); // no way back from here, so nobody is sent back
      if (S.runK >= 1 && !p.jumped && p.boosted <= 0 && p.vel[1] > 4.5 && Math.abs(p.feet[0] - 24) < 2.3 && p.feet[2] > -14 && p.feet[2] < 8) { const v = p.vel; p.body.setLinvel({ x: v[0], y: 4.5, z: v[2] }, true); } // caught between a ring and the edge: a hop, not a cannon
      if (S.runK >= 1 && p.alive && p.invuln <= 0) for (let r = 0; r < 5; r++) { const q = ringPos(S, r).p, d = [p.feet[0] - q[0], p.feet[2] - q[2]]; if (Math.hypot(...d) < 1.0 && Math.abs(p.feet[1] - q[1]) < 1.2) { p.hurt([Math.sign(d[0] || 1) * .45, .7, .25], 5); break; } }
      fairPlay(sim, p, dt);
    }
  },

  resetProp: (sim, pr) => pr.pos[1] < 1 && pr.home[1] > 5,
};
