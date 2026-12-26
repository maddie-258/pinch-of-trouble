// Two real browsers, a local matching server, real peer-to-peer data and a fake microphone.
// node tests/online.e2e.cjs   (needs a built site: npm run build)
const { chromium } = require('playwright'); const { spawn } = require('node:child_process'); const assert = require('node:assert/strict');
const procs = []; const run = (c, a) => { const p = spawn(c, a, { stdio: 'ignore' }); procs.push(p); return p; };
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--disable-features=WebRtcHideLocalIpsWithMdns'];
const log = (...a) => console.log('ok  ', ...a);
(async () => {
  run('node', ['-e', "require('peer').PeerServer({ port: 9123, host: '127.0.0.1', path: '/' })"]); run('node_modules/.bin/vite', ['preview', '--port', '4180', '--strictPort', '--host', 'localhost', '--bypass-lock']); for (const u of ['http://localhost:4180/', 'http://127.0.0.1:9123/']) for (let i = 0; ; i++) { try { await fetch(u); break; } catch (e) { if (i > 40) throw e; await new Promise((r) => setTimeout(r, 400)); } }
  const b = await chromium.launch({ args }), page = async (q = '') => { const c = await b.newContext({ viewport: { width: 480, height: 320 }, permissions: ['microphone'] }); await c.addInitScript(() => { if (!localStorage.getItem('pot.cfg')) localStorage.setItem('pot.cfg', JSON.stringify({ sens: 1, inv: false, quality: 'low', voice: 1 })); }); const p = await c.newPage(); p.on('pageerror', (e) => { console.log('PAGEERROR', e.message, (e.stack || '').split('\n')[1]); process.exitCode = 1; }); await p.goto('http://localhost:4180/?nodraw&broker=9123' + q); await p.waitForFunction(() => document.body.dataset.screen === 'title', null, { timeout: 60000 }); return p; };
  const scr = (p, s, t = 20000) => p.waitForFunction((s) => document.body.dataset.screen === s, s, { timeout: t });
  const click = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
  const [A, B] = await Promise.all([page(), page()]); log('two browsers loaded');
  // wrong code
  await click(B, '#bFriend'); await B.fill('#code', 'zzzzzz'); await click(B, '#bJoin'); await B.waitForFunction(() => /No game is open/.test(document.querySelector('#friendMsg').textContent), null, { timeout: 20000 }); log('wrong code explained');
  // host and join
  await click(A, '#bFriend'); await click(A, '#bGetCode'); await scr(A, 'lobby'); const code = await A.textContent('#myCode'); assert.match(code, /^[A-Z2-9]{6}$/); log('got a code', code);
  await B.fill('#code', ' ' + code.toLowerCase()); await click(B, '#bJoin'); await scr(B, 'lobby'); await A.waitForFunction(() => !document.querySelector('#bStart').disabled); log('friend joined with the code');
  // third player is turned away
  const C = await page(); await click(C, '#bFriend'); await C.fill('#code', code); await click(C, '#bJoin'); await C.waitForFunction(() => /already has two/.test(document.querySelector('#friendMsg').textContent), null, { timeout: 20000 }); log('third player turned away'); await C.close();
  // friend picks salt, then the host starts
  await click(B, '#pick0'); await A.waitForFunction(() => document.querySelector('#pick1').classList.contains('on')); await click(A, '#bStart'); await scr(A, 'play'); await scr(B, 'play'); await Promise.all([A, B].map((p) => p.waitForFunction(() => window.__pot.game.running)));
  assert.deepEqual([await A.evaluate(() => __pot.game.me), await B.evaluate(() => __pot.game.me)], [1, 0]); log('both in one game, as different shakers');
  // movement crosses over
  const pos = (p, i) => p.evaluate((i) => __pot.game.sim.players[i].pos, i); const x0 = (await pos(A, 0))[2];
  await B.bringToFront(); await B.evaluate(() => { __pot.cam(0, -.2); }); await B.keyboard.down('KeyW'); await A.waitForFunction((x) => __pot.game.sim.players[0].pos[2] - x > 1, x0, { timeout: 10000 }); await B.keyboard.up('KeyW'); await B.waitForTimeout(700);
  const a = await pos(A, 0), bb = await pos(B, 0); assert.ok(a[2] - x0 > .6, 'moved ' + (a[2] - x0)); assert.ok(Math.hypot(a[0] - bb[0], a[2] - bb[2]) < .35, `both screens agree ${a} ${bb}`); log('walking shows on the other screen', (a[2] - x0).toFixed(1), 'units');
  // a rule fired by the friend reaches both
  const put = (p, i, at) => p.evaluate(([i, at]) => { const q = __pot.game.sim.players[i]; q.teleport(at); }, [i, at]); await put(B, 0, [-8.1, 13.2, -16.9]); await A.waitForFunction(() => __pot.game.sim.S.bread === 1); await B.waitForFunction(() => __pot.game.sim.S.breadDoor > .9, null, { timeout: 15000 }); log('friend presses a pad, both see the door open');
  // boost between computers: host sprays, friend floats
  await put(A, 1, [-11.2, 9.6, -16.6]); await put(B, 0, [-10.6, 9.6, -16.6]); await A.waitForTimeout(500); await A.evaluate(() => { __pot.cam(Math.PI / 2, .3); __pot.keys.add('ShiftLeft'); });
  await B.waitForFunction(() => __pot.game.sim.players[0].feet[1] > 12, null, { timeout: 12000 }); await A.evaluate(() => __pot.keys.clear()); log('spray boost works across the connection');
  // music is private
  await click(B, '#music'); assert.equal(await B.evaluate(() => __pot.sound.musicOn), false); assert.equal(await A.evaluate(() => __pot.sound.musicOn), true); await B.keyboard.press('m'); assert.equal(await B.evaluate(() => __pot.sound.musicOn), true); await click(B, '#music'); log('music switch only affects your own side');
  // voice: hold, release, double-tap
  await B.keyboard.down('v'); await A.waitForFunction(() => __pot.voice.friendLive && __pot.voice.el.srcObject, null, { timeout: 15000 }); await A.waitForTimeout(400);
  const level = await A.evaluate(async () => { const c = new AudioContext(), s = c.createMediaStreamSource(__pot.voice.el.srcObject), n = c.createAnalyser(); s.connect(n); const d = new Float32Array(n.fftSize); let m = 0; for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 50)); n.getFloatTimeDomainData(d); m = Math.max(m, ...d.map(Math.abs)); } return m; }); assert.ok(level > .01, 'heard ' + level); log('friend hears the microphone, level', level.toFixed(2));
  await B.keyboard.up('v'); await A.waitForFunction(() => !__pot.voice.friendLive); assert.equal(await B.evaluate(() => __pot.voice.stream.getAudioTracks()[0].enabled), false); log('letting go closes the mic');
  await B.waitForTimeout(500); const m = await B.locator('#mic').boundingBox(); await B.mouse.dblclick(m.x + 8, m.y + 8, { delay: 40 }); await A.waitForFunction(() => __pot.voice.friendLive); await B.waitForTimeout(900); assert.equal(await B.evaluate(() => __pot.voice.live), true); await B.mouse.dblclick(m.x + 8, m.y + 8, { delay: 40 }); await A.waitForFunction(() => !__pot.voice.friendLive); log('double-click keeps the mic on, double-click again stops it');
  // friend vanishes and comes back with the same code
  await B.reload(); await scr(A, 'lost', 20000); log('host is told the friend dropped'); await scr(B, 'title', 60000); assert.equal(await B.evaluate(() => __pot.sound.musicOn), false); log('music choice remembered');
  await click(B, '#bFriend'); await B.fill('#code', code); await click(B, '#bJoin'); await scr(B, 'play', 25000); await scr(A, 'play', 25000); assert.equal(await B.evaluate(() => __pot.game.sim.S.bread), 1); log('same code brings them back with progress kept');
  await b.close(); console.log('ALL ONLINE CHECKS PASSED');
})().catch((e) => { console.log('FAILED', e.message.slice(0, 700)); process.exitCode = 1; }).finally(() => { procs.forEach((p) => p.kill()); setTimeout(() => process.exit(), 300); });
