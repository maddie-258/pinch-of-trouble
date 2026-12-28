// Two real browsers, a local matching server, real peer-to-peer data and a fake microphone.
// node tests/online.e2e.cjs [direct|relay|blocked|rooms]   (needs a built site: npm run build)
//   direct: the computers reach each other.  relay: direct links refused, everything passes a relay.  blocked: no way through, so the player gets an explanation.
//   rooms: from the kitchen into the dining room together, with one slow computer, a dropout, and carrying on later with either player hosting.
const { chromium } = require('playwright'); const { spawn } = require('node:child_process'); const assert = require('node:assert/strict');
const MODE = process.argv[2] || 'direct', K = { direct: 0, relay: 1, blocked: 2, rooms: 3 }[MODE], DIRECT = MODE === 'direct' || MODE === 'rooms', BROKER = 9123 + K, WEB = 4180 + K, TURN = 3490 + K * 10;
const procs = []; const run = (c, a) => { const p = spawn(c, a, { stdio: 'ignore' }); procs.push(p); return p; };
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--disable-features=WebRtcHideLocalIpsWithMdns'];
const log = (...a) => console.log('ok  ', ...a);
(async () => {
  if (!DIRECT) run('node', ['-e', `new (require('node-turn'))({ listeningPort: ${TURN}, listeningIps: ['127.0.0.1'], relayIps: ['127.0.0.1'], minPort: ${50000 + K * 2000}, maxPort: ${51900 + K * 2000}, authMech: 'long-term', credentials: { test: 'test' }, realm: 'test' }).start()`]);
  run('node', ['-e', `require('peer').PeerServer({ port: ${BROKER}, host: '127.0.0.1', path: '/' })`]); run('node_modules/.bin/vite', ['preview', '--port', String(WEB), '--strictPort', '--host', 'localhost', '--bypass-lock']); for (const u of [`http://localhost:${WEB}/`, `http://127.0.0.1:${BROKER}/`]) for (let i = 0; ; i++) { try { await fetch(u); break; } catch (e) { if (i > 40) throw e; await new Promise((r) => setTimeout(r, 400)); } }
  const b = await chromium.launch({ args }), page = async (q = '') => { const c = await b.newContext({ viewport: { width: 480, height: 320 }, permissions: ['microphone'] }); await c.addInitScript(() => { if (!localStorage.getItem('pot.cfg')) localStorage.setItem('pot.cfg', JSON.stringify({ sens: 1, inv: false, quality: 'low', voice: 1 })); }); const p = await c.newPage(); p.on('pageerror', (e) => { console.log('PAGEERROR', e.message, (e.stack || '').split('\n')[1]); process.exitCode = 1; }); await p.goto(`http://localhost:${WEB}/?nodraw&broker=${BROKER}${DIRECT ? '' : `&route=relay&turn=${TURN}`}${MODE === 'blocked' ? '&turnpass=wrong' : ''}` + q); await p.waitForFunction(() => document.body.dataset.screen === 'title', null, { timeout: 60000 }); return p; };
  const scr = (p, s, t = 20000) => p.waitForFunction((s) => document.body.dataset.screen === s, s, { timeout: t });
  const click = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
  const [A, B] = await Promise.all([page(), page()]); log('two browsers loaded');
  // wrong code
  await click(B, '#bFriend'); await B.fill('#code', 'zzzzzz'); await click(B, '#bJoin'); await B.waitForFunction(() => /No game is open/.test(document.querySelector('#friendMsg').textContent), null, { timeout: 20000 }); log('wrong code explained');
  // host and join
  await click(A, '#bFriend'); await click(A, '#bGetCode'); await scr(A, 'lobby'); const code = await A.textContent('#myCode'); assert.match(code, /^[A-Z2-9]{6}$/); log('got a code', code);
  if (MODE === 'blocked') {
    await B.fill('#code', code); await click(B, '#bJoin'); const said = (p, sel, re) => p.waitForFunction(([s, r]) => new RegExp(r).test(document.querySelector(s).textContent), [sel, re], { timeout: 45000 });
    await Promise.all([said(B, '#friendMsg', 'something is blocking'), said(A, '#lobbyMsg', 'something is blocking')]); log('both players are told what is wrong');
    for (const [p, side] of [[B, 'joining'], [A, 'hosting']]) {
      await p.evaluate(() => { navigator.clipboard.writeText = async (t) => { window.copied = t; }; [...document.querySelectorAll('.report')].find((b) => b.offsetParent).click(); }); const r = await p.evaluate(() => window.copied); if (side === 'joining') console.log(r.replace(/^/gm, '      '));
      assert.match(r, new RegExp('Side: ' + side)); assert.match(r, /relay error 4\d\d/); assert.doesNotMatch(r, /\d+\.\d+\.\d+\.\d+|[0-9a-f]+:[0-9a-f]+:[0-9a-f]*:|\.local/i); assert.ok(!r.includes(code)); }
    log('the report names the cause and holds no address or code'); await b.close(); return console.log('ALL BLOCKED CHECKS PASSED');
  }
  await B.fill('#code', ' ' + code.toLowerCase()); await click(B, '#bJoin'); await scr(B, 'lobby'); await A.waitForFunction(() => !document.querySelector('#bStart').disabled); log('friend joined with the code');
  const routes = (p) => p.evaluate(async () => { const out = []; for (const c of [__pot.net.r, __pot.net.u, __pot.net.callOut]) { if (!c?.peerConnection) continue; const m = new Map(); (await c.peerConnection.getStats()).forEach((v) => m.set(v.id, v)); for (const v of m.values()) if (v.type === 'candidate-pair' && v.nominated && v.state === 'succeeded') out.push(m.get(v.localCandidateId).candidateType); } return out; });
  if (MODE === 'relay') { await B.waitForTimeout(500); const r = [...await routes(A), ...await routes(B)]; assert.ok(r.length >= 2 && r.every((x) => x === 'relay'), 'routes ' + r); log('every link goes through the relay', r.join(' ')); }
  // third player is turned away
  const C = await page(); await click(C, '#bFriend'); await C.fill('#code', code); await click(C, '#bJoin'); await C.waitForFunction(() => /already has two/.test(document.querySelector('#friendMsg').textContent), null, { timeout: 20000 }); log('third player turned away'); await C.close();
  // friend picks salt, then the host starts
  await click(B, '#pick0'); await A.waitForFunction(() => document.querySelector('#pick1').classList.contains('on')); await click(A, '#bStart'); await scr(A, 'play'); await scr(B, 'play'); await Promise.all([A, B].map((p) => p.waitForFunction(() => window.__pot.game.running)));
  assert.deepEqual([await A.evaluate(() => __pot.game.me), await B.evaluate(() => __pot.game.me)], [1, 0]); log('both in one game, as different shakers');
  if (MODE === 'rooms') {
    const g = (p, f) => p.evaluate(f), room = (p, id, t = 45000) => p.waitForFunction((id) => window.__pot.game?.level.id === id && window.__pot.game.running && document.body.dataset.screen === 'play', id, { timeout: t });
    // The friend's download crawls: the host must wait on the "next" screen
    await B.route('**/assets/dining/scene.glb', async (q) => { await new Promise((f) => setTimeout(f, 7000)); await q.continue(); });
    await g(A, () => { const s = __pot.game.sim; s.S.done = 1; s.emit('levelDone', {}); }); await scr(A, 'next'); await scr(B, 'next'); log('kitchen done, both see what comes next');
    await A.waitForFunction(() => /Waiting for your friend/.test(document.querySelector('#nextText').textContent), null, { timeout: 40000 }); assert.equal(await g(A, () => __pot.game.running), false); log('the faster computer waits');
    await Promise.all([room(A, 'dining'), room(B, 'dining')]); assert.deepEqual([await g(A, () => __pot.game.me), await g(B, () => __pot.game.me)], [1, 0]); log('both arrive in the dining room together, as the same shakers');
    assert.ok((await g(B, () => JSON.parse(localStorage['pot.save.v1']).level)) === 'dining'); log('saved on the friend\'s computer too');
    // something changes, the friend drops out and returns
    await g(A, () => { const s = __pot.game.sim; Object.assign(s.S, { chair: 1, ramp: 1, rampK: 1 }); s.players[1].teleport([9, 7.8, 1]); }); await g(B, () => __pot.game.sim.players[0].teleport([8, 7.8, -1])); await A.waitForFunction(() => __pot.game.sim.players.every((p) => p.checkpoint >= 1), null, { timeout: 15000 }); await A.waitForTimeout(1200);
    await B.reload(); await scr(A, 'lost', 20000); await scr(B, 'title', 60000); await click(B, '#bFriend'); await B.fill('#code', code); await click(B, '#bJoin'); await Promise.all([room(A, 'dining'), room(B, 'dining')]); assert.deepEqual(await g(B, () => [__pot.game.sim.S.chair, __pot.game.sim.players[0].checkpoint]), [1, 1]); log('dropping out and coming back with the same code keeps the room and the progress');
    // another day: either player can host and carry on
    for (const [H, F, who] of [[A, B, 'host'], [B, A, 'friend']]) {
      await Promise.all([H.goto(H.url()), F.goto(F.url())]); await Promise.all([scr(H, 'title', 60000), scr(F, 'title', 60000)]); await click(H, '#bFriend'); await click(H, '#bGetCode'); await scr(H, 'lobby'); const c2 = await H.textContent('#myCode'); await click(F, '#bFriend'); await F.fill('#code', c2); await click(F, '#bJoin'); await H.waitForFunction(() => !document.querySelector('#bStartSaved').disabled, null, { timeout: 20000 });
      assert.match(await H.textContent('#bStartSaved'), /Continue together in the dining room/); await click(H, '#bStartSaved'); await Promise.all([room(H, 'dining'), room(F, 'dining')]); log('Continue together works when the former', who, 'opens the game');
    }
    // and on into the living room. This time the friend hosts, and the other computer is the slow one
    await A.route('**/assets/living/scene.glb', async (q) => { await new Promise((f) => setTimeout(f, 7000)); await q.continue(); });
    await g(B, () => { const s = __pot.game.sim; s.S.done = 1; s.emit('levelDone', {}); }); await Promise.all([scr(A, 'next'), scr(B, 'next')]); await B.waitForFunction(() => /Waiting for your friend/.test(document.querySelector('#nextText').textContent), null, { timeout: 40000 }); assert.equal(await g(B, () => __pot.game.running), false); log('dining room done, the faster computer waits');
    await Promise.all([room(A, 'living'), room(B, 'living')]); for (const p of [A, B]) await p.waitForFunction(() => JSON.parse(localStorage['pot.save.v1']).level === 'living'); log('both arrive in the living room together, and it is saved on both');
    const mates = await Promise.all([A, B].map((p) => g(p, () => __pot.game.me))); assert.deepEqual([...mates].sort(), [0, 1]);
    await g(B, () => { const s = __pot.game.sim; Object.assign(s.S, { blanket: 1, blanketK: 1 }); }); for (const p of [A, B]) await g(p, () => { const s = __pot.game.sim; s.players[__pot.game.me].teleport([-6 + __pot.game.me * 2, 6.3, 7.4]); }); await B.waitForFunction(() => __pot.game.sim.players.every((p) => p.checkpoint >= 1), null, { timeout: 15000 }); await B.waitForTimeout(1200);
    await A.reload(); await scr(B, 'lost', 20000); await scr(A, 'title', 60000); const c3 = await B.evaluate(() => __pot.net.code); await click(A, '#bFriend'); await A.fill('#code', c3); await click(A, '#bJoin'); await Promise.all([room(A, 'living'), room(B, 'living')]); assert.deepEqual(await g(A, () => [__pot.game.sim.S.blanket, __pot.game.sim.players[__pot.game.me].checkpoint]), [1, 1]); log('dropping out of the living room and coming back keeps the progress');
    { const [H, F] = [A, B]; await Promise.all([H.goto(H.url()), F.goto(F.url())]); await Promise.all([scr(H, 'title', 60000), scr(F, 'title', 60000)]); await click(H, '#bFriend'); await click(H, '#bGetCode'); await scr(H, 'lobby'); const c2 = await H.textContent('#myCode'); await click(F, '#bFriend'); await F.fill('#code', c2); await click(F, '#bJoin'); await H.waitForFunction(() => !document.querySelector('#bStartSaved').disabled, null, { timeout: 20000 });
      assert.match(await H.textContent('#bStartSaved'), /Continue together in the living room/); await click(H, '#bStartSaved'); await Promise.all([room(H, 'living'), room(F, 'living')]); log('Continue together works in the living room'); }
    // caught by the vacuum: both start the chase again, on both computers
    await g(A, () => { const s = __pot.game.sim; Object.assign(s.S, { auto: 1, lid: 1, lidK: 1, trk: 2, grillK: 1, lk: 8, over: 1, run: 1, runK: 1 }); }); await A.waitForTimeout(600); for (const p of [A, B]) await g(p, () => { const s = __pot.game.sim, q = s.players[__pot.game.me]; q.teleport([8.4 + __pot.game.me * 1.2, .6, 2.2]); }); await A.waitForFunction(() => __pot.game.sim.S.gone === 1, null, { timeout: 20000 });
    await A.waitForFunction(() => __pot.game.sim.S.bn >= 1, null, { timeout: 60000 }); await Promise.all([A, B].map((p) => p.waitForFunction(() => { const s = __pot.game.sim; return s.S.bn >= 1 && s.players.every((q) => q.alive && q.checkpoint === 7); }, null, { timeout: 20000 }))); log('standing still gets you caught, and both start the chase again');
    // the last room so far
    await g(A, () => { const s = __pot.game.sim; s.S.done = 1; s.emit('levelDone', {}); }); await Promise.all([scr(A, 'end'), scr(B, 'end')]); assert.match(await A.textContent('#endNext'), /laundry and the bathroom/); log('finishing the living room shows what is coming');
    await b.close(); return console.log('ALL ROOM CHECKS PASSED');
  }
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
  await b.close(); console.log(`ALL ONLINE CHECKS PASSED (${MODE})`);
})().catch((e) => { console.log('FAILED', e.message.slice(0, 700)); process.exitCode = 1; }).finally(() => { procs.forEach((p) => p.kill()); setTimeout(() => process.exit(), 300); });
