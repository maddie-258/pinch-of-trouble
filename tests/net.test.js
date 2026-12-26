import test from 'node:test';
import assert from 'node:assert/strict';
import { TalkGesture } from '../src/net/voice.js';

test('talk button: hold to speak, double-click to latch, double-click to release', () => {
  const log = [], g = new TalkGesture((v) => log.push(v));
  g.press(0); assert.equal(g.live, true); g.release(); assert.equal(g.live, false);
  g.press(1000); g.release(); g.press(1200); g.release(); assert.equal(g.live, true, 'stays on'); assert.equal(g.latched, true);
  g.press(5000); g.release(); assert.equal(g.live, true, 'one click does not stop it');
  g.press(9000); g.release(); g.press(9150); g.release(); assert.equal(g.live, false);
  g.press(20000); g.blur(); assert.equal(g.live, false, 'losing the window closes a held mic');
});
