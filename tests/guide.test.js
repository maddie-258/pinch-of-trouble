// Pretend players who only follow the on-screen guide, some of them slow, dreamy or wandering off, must all get out of the kitchen, and with ROOM=dining out of the dining room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { follow } from './follower.js';
const SLOW = { slow: .7, idle: .04 }, LOST = { slow: .4, idle: .02, wander: .04 }, runs = (process.env.PART === 'b' ? [[0, false, {}, 3], [0, false, SLOW, 9], [1, false, LOST, 10]] : process.env.PART === 'a' ? [[0, true, SLOW, 5], [1, true, SLOW, 6], [0, true, LOST, 7], [1, true, LOST, 8]] : [[0, true, SLOW, 5], [1, true, LOST, 8], [0, false, {}, 3], [0, false, SLOW, 9]]);
for (const [me, solo, how, seed] of runs) test(`${me ? 'Pepper' : 'Salt'} with ${solo ? 'the computer partner' : 'a friend'}, ${JSON.stringify(how)}`, async () => { const r = await follow(me, solo, how, seed, 420, process.env.ROOM || 'kitchen'); if (process.env.TRACE) console.log(r.text); assert.ok(r.done, r.text); assert.ok(r.worst[0] < 120, 'took too long: ' + r.text); assert.ok((r.a.resets || 0) < 3, 'had to restart by hand: ' + r.text); });
