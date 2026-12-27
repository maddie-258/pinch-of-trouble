// A scripted human plays; the computer partner has to work out its half by itself. Shared by the solo tests.
import { makeSim, Bots } from './helpers.js';
import { Bot } from '../src/sim/bot.js';
import brain, { zone } from '../src/levels/house/kitchen.bot.js';
import { hoodPose } from '../src/levels/house/kitchen.js';

export class Solo extends Bots {
  constructor(sim, me, mind = brain) { super(sim); this.me = me; this.ai = new Bot(sim, 1 - me, mind); this.said = []; }
  tick(n = 1) {
    for (let i = 0; i < n; i++) {
      this.cmd[1 - this.me] = this.ai.think(1 / 60); const s = this.ai.speech; if (s && s !== this.said.at(-1)?.[1]) { this.said.push([+this.sim.time.toFixed(1), s]); if (this.trace) console.log(this.sim.time.toFixed(1), '   bot:', s); }
      if (this.trace === '2' && this.sim.tick % 30 === 0) { const a = this.ai; console.log(this.sim.time.toFixed(1), a.mem.z, a.mem.hz, a.me.feet.map((x) => +x.toFixed(2)).join(' '), 'vs', a.human.feet.map((x) => +x.toFixed(2)).join(' '), `${a.route?.at}>${a.route?.target}`, a.hop ? 'hop ' + a.hop.to : '', a.stuck.toFixed(1)); }
      super.tick(1);
    }
  }
  where(k) { return zone(this.sim, this.p(k).feet); }
  until(fn, time, what) { try { return super.until(fn, time, what); } catch (e) { const a = this.ai; e.message += ` | bot zone ${a.mem.z} human zone ${a.mem.hz} says "${a.text}" route ${a.route?.at}>${a.route?.target} hop ${JSON.stringify(a.hop)} job ${JSON.stringify(a.mem.job)}`; throw e; } }
}

/** @param role 'lead': the human goes first and is helped.  'help': the human holds pads and boosts, the bot goes first. */
export async function play(me, role, stopAt = 'done') {
  const sim = await makeSim(), b = new Solo(sim, me), S = sim.S, ai = 1 - me, lead = role === 'lead', say = (m) => b.trace && console.log(sim.time.toFixed(1), m, sim.players.map((p) => p.pos.map((x) => +x.toFixed(1))).join(' | '), 'poofs', b.ai.lostCount || 0);
  const wait = (f, t, w) => b.until(f, t, w), botIn = (...z) => () => z.includes(b.where(ai)) && b.p(ai).grounded;
  b.tick(60);
  b.go(me, -13.6, -16.2); b.jumpTo(me, -11.2, -16.2); say('over the pin');
  if (lead) { // the bot sprays us up
    b.go(me, -10.9, -17); wait(() => b.p(me).feet[1] > 12.9, 14, 'lifted onto the bin'); wait(() => { b.steer(me, -8.3, -17); return b.p(me).grounded && b.p(me).feet[1] > 12.3; }, 5, 'land'); b.stop(me);
    b.go(me, -8.1, -16.9); b.tick(80); b.go(me, -9.2, -17); b.jumpTo(me, -9.2, -18.8); b.go(me, -9.2, -18.7); b.go(me, -9.2, -17.9, { hop: false }); b.go(me, -5.3, -17.2, { hop: false });
  } else { wait(botIn('bin'), 10, 'bot over the pin'); b.tick(40); b.go(me, -11.5, -16.7); wait(() => { b.face(me, b.p(ai).pos); b.cmd[me].spray = !S.bread && !(b.where(ai) === 'top' && b.p(ai).grounded); return S.bread; }, 20, 'bot boosted'); b.stop(me); b.tick(80); b.go(me, -10.9, -16.9); b.go(me, -5.4, -16.9); }
  say('at the sink');
  if (lead) {
    b.go(me, -5, -19.2); b.go(me, -2.2, -19.25, { tol: .3 }); wait(() => { b.steer(me, b.p(me).feet[1] > 13.3 ? -.9 : -2.2, -19.25); return S.art_watch; }, 20, 'watch'); b.stop(me); say('watch');
    wait(() => b.p(me).grounded, 3, 'soap'); b.go(me, -3.4, -19.2, { hop: false }); b.go(me, -5.3, -17.6); b.go(me, -5.2, -16); wait(() => S.water < .03, 25, 'drained'); b.go(me, -2.9, -16, { tol: .5 });
    wait(() => { const s = sim.prop('sponge').pos; b.steer(me, s[0] + .2, s[2]); return S.water > .97; }, 25, 'bot holds the tap');
    wait(() => { const s = sim.prop('sponge').pos; b.cmd[me].aim = [-1, 0, 0]; b.cmd[me].spray = true; b.steer(me, s[0] + .3, s[2]); return s[0] > 1.7; }, 14, 'row'); b.stop(me); b.jumpTo(me, 4.6, -16.3, { dash: 8 }); b.go(me, 5, -18.2);
  } else { b.go(me, -5, -19.2); b.go(me, -3.3, -19.25, { time: 14 }); wait(() => { const off = /Step off/.test(b.ai.text); b.steer(me, off ? -4.6 : -3.3, -19.25); return S.board; }, 90, 'bot rides over'); b.stop(me); b.tick(120); b.go(me, -5, -19.2); b.go(me, -5.4, -17); b.go(me, -5.0, -15.9); b.go(me, 5, -15.9, { hop: false }); }
  wait(botIn('ice'), 25, 'bot across the sink'); say('across');
  b.go(me, ...(me ? [4.6, -18.4] : [5.4, -15.4])); wait(() => { b.face(me, me ? [6.4, 11.4, -18.4] : [7.6, 10.6, -15.3]); b.cmd[me].spray = true; return S.iceGone; }, 25, 'ice'); b.stop(me); say('ice');
  if (lead) { b.go(me, 9.9, -16.6); wait(() => S.b_hobA, 14, 'bot cools the left'); b.tick(40); b.go(me, 15.5, -16.75); wait(() => { b.steer(me, 15.5, -16.75); return S.hobOff || b.p(ai).feet[0] > 20.2; }, 20, 'bot crosses first'); b.stop(me); b.tick(30); b.go(me, 21, -16.6); }
  else { b.go(me, 9.9, -16); b.go(me, 10.35, -15.2, { time: 14 }); wait(() => S.b_hobB, 20, 'bot on the middle pad'); b.tick(40); b.go(me, 15, -16); b.go(me, 21, -15.8); wait(() => { b.steer(me, 21, -14.8); return S.hobOff; }, 20, 'cooling the glass for the bot'); b.stop(me); }
  wait(() => S.hobOff, 20, 'both over the hob'); say('hob');
  if (lead) {
    const tw = [[22.5, -14.45], [24.5, -14.45], [24.5, -16.4]], top = (i) => sim.movers['tower' + i].pos[1] + .06, y = () => b.p(me).feet[1];
    b.go(me, 21.2, -14.6); wait(() => S.t0 < .1 && b.p(ai).grounded, 10, 't0 down'); b.jumpTo(me, ...tw[0]); // hop up as each next one passes
    for (const i of [1, 2]) for (let n = 0; ; n++) { wait(() => { b.steer(me, ...tw[i - 1]); const d = top(i) - y(); return d > .3 && d < 1.2; }, 20, 'socket ' + i); b.jumpTo(me, ...tw[i]); if (y() > top(i) - .5 && Math.abs(b.p(me).feet[0] - tw[i][0]) < 1 && Math.abs(b.p(me).feet[2] - tw[i][1]) < 1) break; if (n > 3) throw new Error('cannot reach socket ' + i); }
    wait(() => { b.steer(me, ...tw[2]); return S.t2 >= .95; }, 20, 't2 up'); b.jumpTo(me, 24.5, -18.5); b.go(me, 24.9, -18.7);
    wait(() => { b.steer(me, 24.9, -18.7); return b.ai.text === 'I\'m in! Step off the pad'; }, 30, 'bot in the basket'); b.go(me, 23.3, -18.8);
  } else { b.go(me, 21.3, -18.6, { time: 12 }); wait(() => /climb|Step off/.test(b.ai.text), 6, 'bot offers to climb'); // then follow what it asks for
    wait(() => { const t = b.ai.text, on = /Stand on|Back on|Hold|Keep holding/.test(t); b.steer(me, 21.3, on ? -18.6 : -17.1); return b.where(ai) === 'shelf' && b.p(ai).grounded; }, 60, 'bot climbs the sockets'); b.stop(me); say('bot up');
    b.go(me, 23.3, -17); wait(() => S.basket < .04, 20, 'basket comes'); b.go(me, 21.5, -16.5); wait(() => { b.steer(me, 21.5, -16.5); return S.basket > .98; }, 20, 'hauled up'); b.go(me, 22.6, -18.7); }
  wait(() => S.both_up, 20, 'both up'); say('shelf');
  if (lead) { b.go(me, 23.1, -18.2, { time: 12 }); wait(() => { const q = b.p(me); b.steer(me, q.feet[1] > 18.6 ? 24.6 : 23.1, q.feet[1] > 18.6 ? -18.9 : -18.2); return S.art_goblet; }, 20, 'goblet'); b.stop(me); wait(() => b.p(me).grounded, 3, 'ledge'); b.go(me, 22.8, -18.5, { hop: false }); }
  b.go(me, 22.3, -18.7, { time: 12 }); b.jumpTo(me, 21, -18.7); b.jumpTo(me, 18.6, -17.6); say('on the hood'); const pad = lead ? -1 : 1; b.go(me, 15.5 + 3.1 * pad, -17 - 2.1 * pad);
  wait(() => { const h = hoodPose(S.hood); b.steer(me, h[0] + 3.1 * pad, h[2] - 2.1 * pad); return S.hoodDone; }, 60, 'hood ride'); say('landed');
  b.go(me, 4, 1.5, { hop: false }); wait(botIn('island'), 15, 'bot on the island'); b.go(me, 1.2, 5.2, { hop: false }); say('island');
  if (me === 0) { b.go(me, .2, 3.4); wait(() => { const g = S.grams, ask = /short/.test(b.ai.text); b.face(me, [-3.4, 9.6, 2]); b.cmd[me].spray = ask && g < 497 && !S.open; return S.open; }, 150, 'bot fills the scale, we salt it'); } else wait(() => S.open, 150, 'bot fills and salts the scale'); b.stop(me);
  say('drawers'); b.tick(200); b.go(me, -.6, 4.9); b.go(me, -8.1, 4.95); for (const [x, z] of [[-8.1, 7.6], [-5.5, 7.6], [-2.9, 7.6], [-.3, 7.6], [.5, 11]]) b.go(me, x, z, { hop: false });
  const side = lead ? -1 : 1; b.go(me, side * .8, 18.8, { time: 14 }); b.cmd[me].grab = true; wait(() => { b.cmd[me].grab = true; b.steer(me, side * (.8 + S.exit * 5), 18.7); return S.done; }, 30, 'doors'); say('done');
  return { sim, b, S };
}
