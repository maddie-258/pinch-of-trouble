// Every puzzle must be solved: a determined cheater with the jump, the dash, the spray and a boost never gets past one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GATES as KITCHEN, DINING, attempt } from './cheater.js';
const GATES = process.env.ROOM === 'dining' ? DINING : KITCHEN;
const only = process.env.PART?.split(','), ms = +(process.env.MS ?? 9000);
for (const name of Object.keys(GATES).filter((n) => !only || only.includes(n))) test(`${name}: no way past without solving it`, async () => {
  const t0 = Date.now(); let n = +(process.env.SEED ?? 0), done = 0;
  while (Date.now() - t0 < ms || done < 12) { const r = await attempt(name, ++n); done++; assert.ok(r.past < 1, `try ${n} (${r.how}) stood at ${r.at}`); }
});
