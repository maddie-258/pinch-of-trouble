// Kitchen. 1 unit = 10 cm, counter top at y = 9. Geometry and colliders come from tools/kitchen.py;
// this file holds the rules. Route: bread bin > sink > ice wall > hob > pop-up towers > hood ride > scale > door.
import { clamp, approach, smooth, lerp, add, sub, len, qaxis } from '../../sim/vec.js';

export const C = 9, SHELF = 14.7, HOOD = 17, ISLAND = 9.2;
export const BUTTONS = {
  bread: { pos: [-8.1, 12.6, -16.9], r: 0.75 },
  tap: { pos: [-3.3, C, -19.25], r: 0.7 },
  board: { pos: [5.0, C, -18.2], r: 0.75 },
  hobA: { pos: [10.35, C, -15.2], r: 0.75 },
  hobB: { pos: [15.5, C + 0.22, -16.75], r: 0.75 },
  hobC: { pos: [21.0, C, -14.8], r: 0.75 },
  tower: { pos: [21.3, C, -18.6], r: 0.75 },
  lift: { pos: [24.9, SHELF, -18.7], r: 0.75 },
};
export const HOOD_PADS = [[-3.1, 0, 2.1], [3.1, 0, -2.1]]; // relative to the hood's top centre
export const TARGET = 500; // grams
const VAC = [[-16, 12], [16, 12], [16, 16], [-16, 16]];

/** Hood track: out over the room, sideways above the island, then down. */
export function hoodPose(k) {
  const a = clamp(k / 0.5), b = clamp((k - 0.5) / 0.25), c = clamp((k - 0.75) / 0.25);
  return [lerp(15.5, 9.2, smooth(b)), lerp(HOOD, 12.1, smooth(c)), lerp(-17, 1.8, smooth(a))];
}
export const vacPose = (u) => {
  const n = VAC.length, i = Math.floor(u) % n, f = u - Math.floor(u), a = VAC[i], b = VAC[(i + 1) % n];
  return { p: [lerp(a[0], b[0], f), 0.45, lerp(a[1], b[1], f)], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
};

export default {
  id: 'kitchen', name: 'The kitchen', geo: 'kitchen',
  smooth: ['water', 'ice', 'hood', 'drawers', 'exit', 'basket', 't0', 't1', 't2', 'vac', 'breadDoor', 'boardOut', 'heatL', 'heatR'],
  checkpoints: [
    { spawn: [-15, C, -16.6], yaw: Math.PI / 2 },
    { spawn: [-11.2, C, -16.6], yaw: Math.PI / 2, box: [-12, 8.8, -20, -10.2, 10.5, -13.5] },
    { spawn: [-5.4, C, -16.9], yaw: Math.PI / 2, box: [-6.2, 8.8, -20, -4.6, 10.5, -13.5] },
    { spawn: [4.7, C, -16.2], yaw: Math.PI / 2, box: [3.7, 8.8, -20, 6.4, 10.5, -13.5] },
    { spawn: [9.9, C, -17.4], yaw: Math.PI / 2, box: [8.9, 8.8, -20, 10.9, 10.5, -13.5] },
    { spawn: [21.4, C, -16.6], yaw: Math.PI / 2, box: [20.3, 8.8, -20, 26, 10, -13.5] },
    { spawn: [22.6, SHELF, -18.7], yaw: -Math.PI / 2, box: [20.2, 14.5, -20, 26, 16, -17] },
    { spawn: [2, ISLAND, 2], yaw: -Math.PI / 2, box: [-10, 9, -2, 14, 10.6, 6] },
    { spawn: [-4, 0, 11], yaw: 0, box: [-24, -0.2, 6, 24, 0.7, 20] },
  ],
  artifacts: [
    { id: 'elephant', name: 'Rosewood elephant', note: 'Carved in Mysore around 1910. Has seen three kitchens and judged them all.', pos: [-9.2, 14.65, -18.7] },
    { id: 'watch', name: 'Railway pocket watch', note: 'Stopped at 4:12. It will not say which 4:12.', pos: [-0.5, 14.0, -19.2] },
    { id: 'goblet', name: 'Brass wedding goblet', note: 'One of a pair. The other one is still looking for it.', pos: [24.9, 19.2, -18.9] },
  ],
  props: {},
  hints: [
    { id: 'move', box: [-17, 8, -20, -12.4, 13, -13], text: 'WASD to walk, Space to jump, Q to dash' },
    { id: 'boost', box: [-12.4, 8, -20, -10, 12, -13], text: 'Too high to jump. Face your partner and hold Shift to spray them up onto the bread bin', until: 'breadDoor' },
    { id: 'sink', box: [-6.2, 6, -20, 3.6, 11, -13], text: 'One of you holds the tap pad. The other rides the sponge. Neither of you likes water', until: 'boardOut' },
    { id: 'ice', box: [3.6, 8, -20, 8, 12, -13], text: 'Salt melts ice, but the machine keeps freezing it. Pepper up its nose might stop it', until: 'iceGone' },
    { id: 'hob', box: [9, 8, -20, 11, 12, -13], text: 'Glowing glass burns. A held pad switches off its side', until: 'hobOff' },
    { id: 'tower', box: [20.4, 8, -20, 26, 12, -13], text: 'The pad swaps which sockets rise. Hop from one to the next as they pass', until: 'onShelf' },
    { id: 'lift', box: [20.2, 14, -20, 26, 17, -17], text: 'Hold the pad by the wall to send the basket down for your partner', until: 'both_up' },
    { id: 'hood', box: [11, 16.6, -21, 20, 19, -13], text: 'Stand on both pads together and the hood glides. Mind the swinging pans', until: 'hoodDone' },
    { id: 'scale', box: [-10, 9, -2, 14, 13, 6], text: 'Make the scale read exactly 500 g. Hold E to carry fruit. Salt adds a little weight, pepper blows it off', until: 'drawers' },
    { id: 'exit', box: [-24, -1, 6, 24, 3, 20], text: 'Take a door handle each and hold E together' },
  ],

  setup(sim) {
    Object.assign(sim.S, { water: 0, ice: 1, iceGone: 0, chill: 1, heatL: 1, heatR: 1, hobOff: 0, breadDoor: 0, bread: 0, board: 0, boardOut: 0,
      t0: 0, t1: 1, t2: 0, onShelf: 0, both_up: 0, basket: 1, hood: 0, hoodDone: 0, grams: 0, salt: 0, feet: 0, match: 0, drawers: 0, open: 0, exit: 0, done: 0, vac: 0,
      ...Object.fromEntries(Object.keys(BUTTONS).map((k) => ['b_' + k, 0])), pad0: 0, pad1: 0 });
    sim.waters = [{ box: [-4.5, 6, -18.6, 3.5, 9.4, -13.9], level: (s) => 6.4 + s.S.water * 2.35, flow: (s) => (s.S.water > 0.3 ? [1.5, 0, 0] : null) }];
    sim.handles = [-1, 1].map((sx) => ({ id: sx < 0 ? 'doorL' : 'doorR', r: 1.5, enabled: (s) => !s.S.done, at: (s) => [sx * (0.8 + s.S.exit * 5), 0.7, 19.4] }));
    sim.offT = 0; sim.retT = 0;
    // Hanging pans over the hood's path: real pendulums on ball joints.
    sim.pans = ['pan_a', 'pan_b'].map((n) => sim.prop(n)).filter(Boolean);
    for (const pr of sim.pans) {
      const L = 6.2, a = sim.world.createRigidBody(sim.R.RigidBodyDesc.fixed().setTranslation(pr.home[0], pr.home[1] + L, pr.home[2]));
      sim.world.createImpulseJoint(sim.R.JointData.spherical({ x: 0, y: 0, z: 0 }, { x: 0, y: L, z: 0 }), a, pr.body, true);
      pr.fixed = true;
    }
  },

  /** Rules. Only the host runs this; the results travel in sim.S. */
  host(sim, dt) {
    const S = sim.S, P = sim.players, [salt, pepper] = P;
    for (const k in BUTTONS) {
      const b = BUTTONS[k], on = P.some((p) => sim.onSpot(p, b.pos, b.r)) ? 1 : 0;
      if (on !== S['b_' + k]) { S['b_' + k] = on; sim.emit('button', { on, pos: b.pos, id: k }); }
    }
    // Bread bin
    if (S.b_bread) S.bread = 1;
    S.breadDoor = approach(S.breadDoor, S.bread, dt / 1.2);
    // Sink: fills while the tap pad is held, drains otherwise
    if (S.b_board) S.board = 1;
    S.boardOut = approach(S.boardOut, S.board, dt / 1.8);
    S.water = approach(S.water, S.b_tap ? 1 : 0, S.b_tap ? dt / 7 : dt / 11);
    // Ice: salt melts it, the chiller refreezes unless Pepper makes it sneeze
    if (!S.iceGone) {
      if (sim.sprayedAt(pepper, [6.4, 11.4, -18.4], 1.1)) { if (S.chill > 0.5) sim.emit('sneeze', { pos: [6.4, 11.4, -18.4] }); S.chill = -2.2; }
      S.chill = Math.min(1, S.chill + dt);
      const melting = sim.sprayedAt(salt, [7.6, 10.6, -15.3], 2.2);
      S.ice = clamp(S.ice + (melting ? -dt / 5 : 0) + (S.chill > 0 ? dt / 4.2 : 0));
      if (S.ice <= 0.02) { S.iceGone = 1; S.ice = 0; sim.emit('icebreak', { pos: [8.1, 11, -15.3] }); }
    }
    // Hob
    const past = P.every((p) => p.feet[0] > 20.1 && p.feet[1] > 8.5);
    if (past) S.hobOff = 1;
    const offL = S.hobOff || S.b_hobA || S.b_hobB, offR = S.hobOff || S.b_hobB || S.b_hobC;
    S.heatL = approach(S.heatL, offL ? 0 : 1, dt / (offL ? 0.35 : 0.9)); S.heatR = approach(S.heatR, offR ? 0 : 1, dt / (offR ? 0.35 : 0.9));
    // Pop-up sockets leapfrog
    const on = S.b_tower;
    S.t0 = approach(S.t0, on ? 1 : 0, dt / 1.5); S.t1 = approach(S.t1, on ? 0 : 1, dt / 1.5); S.t2 = approach(S.t2, on ? 1 : 0, dt / 1.5);
    const up = P.map((p) => p.feet[1] > SHELF - 0.3 && p.feet[2] < -13);
    if (up.some(Boolean)) S.onShelf = 1;
    if (up.every(Boolean)) S.both_up = 1;
    S.basket = approach(S.basket, S.b_lift ? 0 : 1, dt / 2.4);
    // Hood: both pads, both aboard
    const h = hoodPose(S.hood);
    if (!S.hoodDone) {
      const pads = HOOD_PADS.map((o) => P.some((p) => sim.onSpot(p, add(h, o), 0.95, 1.2)));
      S.pad0 = +pads[0]; S.pad1 = +pads[1];
      const aboard = P.map((p) => p.alive && Math.abs(p.feet[0] - h[0]) < 4.4 && Math.abs(p.feet[2] - h[2]) < 3.5 && Math.abs(p.feet[1] - h[1]) < 3);
      if (pads[0] && pads[1]) { S.hood = Math.min(1, S.hood + dt / 15); sim.retT = 0; }
      else if (S.hood > 0 && !aboard.every(Boolean)) { sim.retT += dt; if (sim.retT > 1.2) S.hood = approach(S.hood, 0, dt / 6); }
      if (S.hood >= 1) { S.hoodDone = 1; sim.emit('win', { pos: h }); }
    }
    for (const [i, pr] of (sim.pans || []).entries()) { // keep the pans swinging, like someone just used them
      const t = sim.time * Math.sqrt(28 / 6.2) + i * 1.7;
      pr.body.applyImpulse({ x: Math.cos(t) * 0.32, y: 0, z: 0 }, true);
    }
    // Scale
    const plate = [-4, ISLAND + 0.35, 2];
    if (!S.open) {
      let g = 0;
      for (const pr of sim.props) { const p = pr.pos; if (Math.abs(p[0] - plate[0]) < 2.05 && Math.abs(p[2] - plate[2]) < 2.05 && p[1] > plate[1] - 0.1 && p[1] < plate[1] + 3 && !P.some((q) => q.held === pr.name)) g += pr.mass * 100; }
      const feet = P.some((p) => sim.onSpot(p, plate, 2.3, 1.5) && Math.abs(p.feet[0] - plate[0]) < 2.05 && Math.abs(p.feet[2] - plate[2]) < 2.05);
      if (sim.sprayedAt(salt, plate, 1.6)) S.salt = Math.min(90, S.salt + dt * 14);
      if (sim.sprayedAt(pepper, plate, 1.6)) S.salt = Math.max(0, S.salt - dt * 26);
      S.feet = +feet; S.grams = lerp(S.grams, g + S.salt, 0.25);
      const ok = !feet && Math.abs(g + S.salt - TARGET) <= 8;
      S.match = ok ? Math.min(1, S.match + dt / 1.6) : 0;
      if (S.match >= 1) { S.open = 1; sim.emit('win', { pos: plate }); }
    }
    S.drawers = approach(S.drawers, S.open, dt / 3);
    // Vacuum patrol, and the glass doors
    S.vac = (S.vac + dt * (Math.floor(S.vac) % 2 ? 0.55 : 0.075)) % 4;
    const L = P.some((p) => p.using === 'doorL'), R = P.some((p) => p.using === 'doorR');
    if (!S.done) S.exit = approach(S.exit, L && R ? 1 : 0, L && R ? dt / 3.2 : dt / 5);
    if (S.exit >= 1 && !S.done) { S.done = 1; sim.emit('levelDone', {}); }
  },

  /** Turns the shared state into moving geometry. Runs on both machines. */
  apply(sim, dt) {
    const S = sim.S, M = sim.movers, at = (n, dx, dy, dz, q) => M[n] && M[n].set(add(M[n].home, [dx, dy, dz]), q);
    at('bread_door', 0, -smooth(S.breadDoor) * 3.45, 0);
    at('sink_board', 0, 0, 0); if (M.sink_board) M.sink_board.set(add(M.sink_board.home, [-smooth(S.boardOut) * 8, 0, 0]));
    if (M.ice) M.ice.enable(!S.iceGone);
    for (let i = 0; i < 3; i++) at('tower' + i, 0, smooth(S['t' + i]) * [1.55, 3.1, 4.65][i], 0);
    at('basket', 0, -smooth(1 - S.basket) * 5.45, 0);
    const h = hoodPose(S.hood); if (M.hood) M.hood.set(h);
    for (let i = 0; i < 4; i++) at('drawer' + i, 0, 0, smooth(clamp(S.drawers * 2.5 - i * 0.5)) * 3.6);
    const v = vacPose(S.vac); if (M.vacuum) M.vacuum.set(v.p, qaxis([0, 1, 0], v.yaw));
    at('door_l', -smooth(S.exit) * 5.4, 0, 0); at('door_r', smooth(S.exit) * 5.4, 0, 0);
    // Once the hood has landed nobody can be sent back to the shelf
    if (S.hoodDone) for (const p of sim.players) if (p.local) p.checkpoint = Math.max(p.checkpoint, 7);
    // Burns are felt on the machine that owns the shaker
    for (const p of sim.players) if (p.local && p.grounded && p.groundTag !== 'mover' && p.feet[1] < C + 0.18 && p.feet[1] > C - 0.4 && p.feet[2] < -13.4) {
      const x = p.feet[0], hot = x > 11 && x < 15 ? S.heatL : x > 16 && x < 20 ? S.heatR : 0;
      if (hot > 0.55) p.hurt([x < 13 || (x > 16 && x < 18) ? -0.6 : 0.6, 1.15, 0], 7.5);
    }
  },

  resetProp(sim, pr) {
    const p = pr.pos;
    if (pr.name === 'sponge') return (sim.S.water < 0.02 && !sim.S.board && p[0] > -1.2 && sim.players.every((q) => len(sub(q.pos, p)) > 2.5)) // nobody left aboard: back to the near side
      || p[1] > 9.8 || p[0] > 4.4 || p[0] < -5.5 || p[2] > -13.3;
    return !pr.fixed && p[1] < 0.9 && pr.home[1] > 5;
  },
};
