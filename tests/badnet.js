// Two copies of the game joined by a deliberately bad connection: 90 to 150 ms late, 10% of updates lost.
import RAPIER from '@dimforge/rapier3d-compat';
import { readFileSync } from 'node:fs';
import { Game } from '../src/game.js';
import kitchen from '../src/levels/house/kitchen.js';
import dining from '../src/levels/house/dining.js';
import living from '../src/levels/house/living.js';
import laundry from '../src/levels/house/laundry.js';
import { emptyInput } from '../src/sim/player.js';
const geo = JSON.parse(readFileSync(new URL('../src/levels/house/kitchen.geo.json', import.meta.url)));
let clock = 1000; Object.defineProperty(globalThis, 'performance', { value: { now: () => clock }, configurable: true });
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

class BadNet {
  constructor(isHost) { this.isHost = isHost; this.up = true; this.h = { msg: [], fast: [] }; this.q = []; this.n = 0; this.seen = 0; }
  on(t, f) { this.h[t]?.push(f); return this; }
  send(m) { const o = this.other, at = Math.max((o.lastR || 0), clock + 90 + rnd() * 60); o.lastR = at; o.q.push({ at, t: 'msg', m: JSON.stringify(m) }); }
  sendFast(m) { m.n = ++this.n; if (rnd() < .1) return; this.other.q.push({ at: clock + 90 + rnd() * 60, t: 'fast', m: JSON.stringify(m) }); }
  pump() { const due = this.q.filter((x) => x.at <= clock).sort((a, b) => a.at - b.at); this.q = this.q.filter((x) => x.at > clock); for (const x of due) { const m = JSON.parse(x.m); if (x.t === 'fast') { if (m.n <= this.seen) continue; this.seen = m.n; } this.h[x.t].forEach((f) => f(m)); } }
}
export const DINE = { id: 'dining', level: dining, geo: JSON.parse(readFileSync(new URL('../src/levels/house/dining.geo.json', import.meta.url))) };
export const LIVING = { id: 'living', level: living, geo: JSON.parse(readFileSync(new URL('../src/levels/house/living.geo.json', import.meta.url))) };
export const LAUNDRY = { id: 'laundry', level: laundry, geo: JSON.parse(readFileSync(new URL('../src/levels/house/laundry.geo.json', import.meta.url))) };
export async function pair(room = { id: 'kitchen', level: kitchen, geo }) {
  await RAPIER.init(); const a = new BadNet(true), b = new BadNet(false); a.other = b; b.other = a;
  const A = new Game({ R: RAPIER, room, quiet: true, net: a, me: 0 }), B = new Game({ R: RAPIER, room, quiet: true, net: b, me: 1 }); A.running = B.running = true;
  const inA = emptyInput(), inB = emptyInput();
  return { A, B, inA, inB, run(s, fn) { for (let i = 0; i < s * 60; i++) { clock += 1000 / 60; a.pump(); b.pump(); fn?.(i / 60); A.update(1 / 60, inA); B.update(1 / 60, inB); } } };
}
export const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));

