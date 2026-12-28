import RAPIER from '@dimforge/rapier3d-compat';
import { View } from './view/view.js';
import { download, build } from './view/assets.js';
import { Sound } from './audio/audio.js';
import { Game, loadSave, putSave, clearSave } from './game.js';
import { Net, cleanCode, validCode } from './net/net.js';
import { Voice } from './net/voice.js';
import { emptyInput } from './sim/player.js';
import { T } from './sim/tuning.js';
import { clamp } from './sim/vec.js';
import { ROOMS, roomOf, after, fresh } from './levels/index.js';

const $ = (id) => document.getElementById(id), NAME = ['Salt', 'Pepper'];
const mem = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('pot.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('pot.' + k, JSON.stringify(v)); } catch {} } };
const ses = { get: (k) => { try { return sessionStorage.getItem('pot.' + k); } catch { return null; } }, set: (k, v) => { try { v === null ? sessionStorage.removeItem('pot.' + k) : sessionStorage.setItem('pot.' + k, v); } catch {} } };
const view = new View($('view')), sound = new Sound();
const cfg = mem.get('cfg', { sens: 1, inv: false, quality: 'medium', voice: 1 });
let game = null, net = null, voice = null, screen = 'boot', back = 'title', hostChar = 0, attract = null, finish = mem.get('finish', 'classic'), friendFinish = 'classic';
const noDraw = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('nodraw'); // automated tests only
const keys = new Set(); let mouseSpray = false, yaw = Math.PI / 2, pitch = -0.2, emote = 0, locked = false;

// ---- screens --------------------------------------------------------------
function show(s) {
  if (['how', 'settings', 'shelf'].includes(s) && !['how', 'settings', 'shelf'].includes(screen)) back = screen;
  if (s === 'back') s = back; screen = s; document.body.dataset.screen = s;
  if (s === 'shelf') drawShelf(); if (s === 'title') titleButtons(); else alertTitle('');
  if (s !== 'play') { if (document.pointerLockElement && s !== 'next') document.exitPointerLock(); keys.clear(); mouseSpray = false; sound.quiet(); }
}
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => show(b.dataset.go)));
document.addEventListener('click', (e) => { if (e.target.closest('button')) { sound.unlock(); sound.play('click'); } }, true);
function titleButtons() { const s = saved(), c = ses.get('host'); $('bContinue').hidden = !s; if (s) $('bContinue').textContent = `Continue solo in ${roomOf(s.level).the}`; $('bReopen').hidden = !(s && c); if (c) $('bReopen').textContent = `Reopen game ${c}`; $('deviceNote').hidden = !matchMedia('(pointer: coarse) and (hover: none)').matches; }

function drawShelf() {
  const found = mem.get('arts', []), all = ROOMS.flatMap((r) => r.level.artifacts.map((a) => ({ ...a, room: r }))); $('shelfCount').textContent = `${all.filter((a) => found.includes(a.id)).length} of ${all.length} found so far. Each one unlocks a new cap for your shaker.`;
  $('shelfList').replaceChildren(...all.map((a) => {
    const has = found.includes(a.id), li = document.createElement('li'), d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'); li.className = has ? '' : 'no';
    b.textContent = has ? a.name : 'Still out there'; s.textContent = has ? a.note : `Look somewhere high in ${a.room.the}.`; d.append(b, s); li.append(d);
    if (has) { const w = document.createElement('button'); w.textContent = finish === a.id ? 'Wearing' : 'Wear cap'; w.onclick = () => { finish = finish === a.id ? 'classic' : a.id; mem.set('finish', finish); applyFinish(); net?.send({ t: 'fin', f: finish }); drawShelf(); }; li.append(w); } return li;
  }));
}
function applyFinish() { const me = game ? game.me : 0; view.shakers?.forEach((s, i) => s.setFinish(i === me ? finish : net ? friendFinish : finish)); }

// ---- settings: all of these stay on this computer ---------------------------
function drawMusic() { const on = sound.musicOn; $('music').setAttribute('aria-pressed', on); $('musicText').textContent = $('sMusicOn').textContent = on ? 'Music on' : 'Music off'; }
const toggleMusic = () => { sound.unlock(); sound.toggleMusic(); drawMusic(); };
$('music').onclick = $('sMusicOn').onclick = toggleMusic; $('sMusic').value = sound.musicVol; $('sFx').value = sound.fxVol; $('sVoice').value = cfg.voice; $('sSens').value = cfg.sens; $('sQual').value = cfg.quality; $('sInv').checked = cfg.inv; drawMusic();
$('sMusic').oninput = (e) => { sound.setVolume('music', +e.target.value); if (!sound.musicOn && +e.target.value > 0) { sound.setMusic(true); drawMusic(); } }; $('sFx').oninput = (e) => sound.setVolume('fx', +e.target.value);
const saveCfg = () => mem.set('cfg', cfg), setFirst = (on) => { cfg.first = on; $('sCam').value = on ? 'first' : 'third'; saveCfg(); }; $('sVoice').oninput = (e) => { cfg.voice = +e.target.value; if (voice) voice.el.volume = cfg.voice; saveCfg(); }; $('sSens').oninput = (e) => { cfg.sens = +e.target.value; saveCfg(); }; $('sCam').value = cfg.first ? 'first' : 'third'; $('sCam').onchange = (e) => { setFirst(e.target.value === 'first'); }; $('sInv').onchange = (e) => { cfg.inv = e.target.checked; saveCfg(); }; $('sQual').onchange = (e) => { cfg.quality = e.target.value; view.auto = 1; view.setQuality(cfg.quality); saveCfg(); };

// ---- friend: codes, lobby ----------------------------------------------------
const WHY = { 'peer-unavailable': 'No game is open with that code. Check it with your friend, and make sure their page is still open.', full: 'That game already has two players.', version: 'One of you has an older copy of the game. Both refresh the page and try again.', blocked: 'Found your friend, but something is blocking the link between your two computers. Turn off any VPN, refresh both pages and try again. If it still fails, copy the report below and send it to the game\'s maker.', noanswer: 'Your friend\'s page did not answer. Ask them to keep it open in front, then try again.', closed: 'The connection closed before the game could start. Try once more.' };
const why = (e) => WHY[e?.type] || 'Could not reach the matching service. Check your internet connection and try again.';
function newNet() {
  net?.close(); voice?.close(); net = new Net(); voice = new Voice(net); voice.el.volume = cfg.voice; voice.onUpdate = drawMic; friendFinish = 'classic';
  const mine = net; net.on('msg', (m) => mine === net && onMsg(m)); net.on('up', () => mine === net && onUp()); net.on('down', () => mine === net && onDown()); net.on('bye', () => mine === net && friendLeft()); net.on('found', () => { if (mine !== net || game || net.up) return; setReport(''); $(net.isHost ? 'lobbyMsg' : 'friendMsg').textContent = 'Found your friend, connecting…'; });
  net.on('missed', () => { if (mine !== net || game) return; $('lobbyMsg').textContent = WHY.blocked; setReport(net.report); }); setReport(''); drawMic();
}
function closeNet() { voice?.close(); net?.close(); voice = net = null; ses.set('host', null); drawMic(); }
$('bFriend').onclick = () => { $('friendMsg').textContent = ''; show('friend'); $('code').focus(); };
$('code').oninput = (e) => { e.target.value = cleanCode(e.target.value); };
$('joinForm').onsubmit = async (e) => {
  e.preventDefault(); const code = cleanCode($('code').value);
  if (!validCode(code)) { $('friendMsg').textContent = code.length < 6 ? 'Codes have 6 letters and numbers.' : 'That code has a character we never use. Look again: there is no O, 0, I, 1 or L.'; return; }
  busy(true); $('friendMsg').textContent = 'Looking for your friend…'; newNet(); const n = net;
  try { await n.join(code); if (n !== net) return; $('codeBox').hidden = true; $('lobbyTitle').textContent = 'You are in'; drawLobby(); if (!game) show('lobby'); }
  catch (err) { if (n === net) { $('friendMsg').textContent = why(err); setReport(/blocked|noanswer|closed/.test(err?.type) ? n.report : ''); closeNet(); } } finally { busy(false); }
};
let report = ''; const reportButtons = [...document.querySelectorAll('.report')];
function setReport(r) { report = r; reportButtons.forEach((b) => { b.hidden = !r; b.textContent = 'Copy report'; }); }
reportButtons.forEach((b) => { b.onclick = async () => { try { await navigator.clipboard.writeText(report); b.textContent = 'Report copied'; } catch { prompt('Copy this report:', report); } }; });
const busy = (b) => { $('bJoin').disabled = $('bGetCode').disabled = b; };
async function openGame(code) {
  busy(true); $('friendMsg').textContent = 'Getting a code…'; show('friend'); newNet(); const n = net; n.reclaim = !!code;
  try { const c = await n.host(code || undefined); if (n !== net) return; ses.set('host', c); $('myCode').textContent = c; $('codeBox').hidden = false; $('lobbyTitle').textContent = 'Waiting for your friend'; $('friendMsg').textContent = ''; drawLobby(); show('lobby'); }
  catch (err) { if (n === net) { $('friendMsg').textContent = why(err); closeNet(); } } finally { busy(false); }
}
$('bGetCode').onclick = () => openGame(); $('bReopen').onclick = () => openGame(ses.get('host'));
$('bCopy').onclick = async () => { try { await navigator.clipboard.writeText($('myCode').textContent); $('bCopy').textContent = 'Copied'; } catch { getSelection().selectAllChildren($('myCode')); $('bCopy').textContent = 'Press Ctrl C'; } setTimeout(() => { $('bCopy').textContent = 'Copy'; }, 1800); };
$('bLeaveLobby').onclick = () => { closeNet(); show('title'); };
function drawLobby() {
  if (!net) return; const me = net.isHost ? hostChar : 1 - hostChar; [0, 1].forEach((i) => { const b = $('pick' + i); b.classList.toggle('on', i === me); b.setAttribute('aria-pressed', i === me); });
  if (net.isHost) $('lobbyTitle').textContent = net.up ? 'Your friend is here' : 'Waiting for your friend';
  $('bStart').hidden = !net.isHost; $('bStart').disabled = !net.up; { const s = saved(); $('bStartSaved').hidden = !(net.isHost && s); if (s) $('bStartSaved').textContent = `Continue together in ${roomOf(s.level).the}`; } $('bStartSaved').disabled = !net.up;
  $('lobbyMsg').textContent = net.isHost ? (net.up ? 'Either of you can swap shakers. Try the talk button up top.' : '') : 'Your friend starts the game. Either of you can swap shakers.';
}
[0, 1].forEach((i) => { $('pick' + i).onclick = () => { if (!net) return; const h = net.isHost ? i : 1 - i; if (net.isHost) { hostChar = h; net.send({ t: 'lobby', h }); drawLobby(); } else net.send({ t: 'want', h }); }; });
$('bStart').onclick = () => hostStart(null); $('bStartSaved').onclick = () => hostStart(saved());
// The host opens the game straight away and tells the friend. Both load the room, and it only starts once both have it on screen
async function hostStart(state) { if (!net?.up) return; if (!state) clearSave(); const p = begin({ me: hostChar, resume: state }), g = game; g.running = false; net.send({ t: 'start', me: 1 - hostChar, state: g.state() }); if (await p && game === g) maybeGo(); }
function maybeGo() { if (!net?.isHost || !game || !mineReady) return; if (!friendReady) { $('nextText').textContent = 'Waiting for your friend…'; return; } net.send({ t: 'go' }); go(); }
function onUp() {
  net.send({ t: 'fin', f: finish }); drawMic();
  if (net.isHost) { net.send({ t: 'lobby', h: hostChar }); if (game && !game.solo) { friendReady = false; game.buf.length = 0; game.clock = null; net.send({ t: 'start', me: 1 - game.me, state: game.state(), done: !!game.sim.S.done }); } }
  drawLobby();
}
function onDown() { drawMic(); if (game && !game.solo && screen !== 'end') { game.running = false; $('lostCode').textContent = net.code; show('lost'); } else drawLobby(); }
function friendLeft() { if (game && !game.solo && screen !== 'end') { toast('Your friend left the game', 'The code still works if they want to come back.'); } }
function onMsg(m) {
  if (m.t === 'lobby' && !net.isHost) { hostChar = m.h ? 1 : 0; drawLobby(); }
  else if (m.t === 'want' && net.isHost && !game) { hostChar = m.h ? 1 : 0; net.send({ t: 'lobby', h: hostChar }); drawLobby(); }
  else if (m.t === 'start' && !net.isHost) { const n = net; begin({ me: m.me ? 1 : 0, resume: m.state }).then((ok) => { if (ok && n === net) { $('nextText').textContent = 'Waiting for your friend…'; net.send({ t: 'ready' }); } }); }
  else if (m.t === 'ready' && net.isHost && game) { friendReady = true; maybeGo(); }
  else if (m.t === 'go' && !net.isHost) go();
  else if (m.t === 'fin') { friendFinish = String(m.f); applyFinish(); }
  else if (m.t === 'again' && net.isHost && game) hostStart(fresh(game.room));
}
const go = () => { if (game && !loading) { game.running = true; if (screen !== 'play' && screen !== 'pause') show('play'); } }; // the mouse stays captured from the room before

// ---- voice button --------------------------------------------------------------
const micB = $('mic'); let toastT = 0;
micB.addEventListener('pointerdown', (e) => { if (!voice || e.button) return; e.preventDefault(); micB.setPointerCapture(e.pointerId); voice.gesture.press(performance.now()); });
for (const ev of ['pointerup', 'pointercancel']) micB.addEventListener(ev, () => voice?.gesture.release());
micB.addEventListener('contextmenu', (e) => e.preventDefault());
micB.addEventListener('keydown', (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); voice?.gesture.press(performance.now()); } }); micB.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') voice?.gesture.release(); });
let lastErr = '';
function drawMic() {
  micB.hidden = !net?.up; const v = voice; $('friendTalking').hidden = !v?.friendLive; $('friendTalking').textContent = 'Your friend is talking'; sound.setDuck(!!(v?.live || v?.friendLive)); if (!v) return;
  micB.classList.toggle('live', v.live); micB.classList.toggle('latched', v.latched); micB.setAttribute('aria-pressed', v.live);
  $('micText').textContent = v.latched && v.live ? 'Mic on, double-click to stop' : v.live ? 'Talking' : v.gesture.live ? 'Waiting for microphone' : 'Hold to talk';
  if (v.error && v.error !== lastErr) toast('Voice chat is off', v.error); lastErr = v.error;
}

// ---- playing --------------------------------------------------------------------
// Rooms: the kitchen loads with the page. Later ones are fetched quietly while you play the room before, and built when you arrive.
const files = {}, making = {}, built = {}, bars = {};
const fetchRoom = (r) => files[r.id] ??= download(r.id, r.files, (k, got, all) => bars[r.id]?.(k, got, all)).catch((e) => { delete files[r.id]; throw e; });
const roomReady = (r) => making[r.id] ??= fetchRoom(r).then((b) => build(b, view.renderer)).then((x) => built[r.id] = x).catch((e) => { delete making[r.id]; throw e; });
let loading = false, mineReady = false, friendReady = false;
/** Start playing. resume says which room and how far. Resolves to true once the room is on the screen. */
async function begin({ me, resume = null }) {
  attract?.end(); attract = null; game?.end(); const r = roomOf(resume?.level) || ROOMS[0], g = game = new Game({ R: RAPIER, room: r, net, me, resume, onDone: finished });
  mineReady = friendReady = false; tipKey = ''; backT = 0; $('back').classList.remove('on');
  if (view.roomNow !== built[r.id] || !built[r.id]) {
    loading = true; g.running = false;
    try {
      if (!built[r.id]) { if (screen !== 'next') { $('nextTitle').textContent = `Off to ${r.the}`; $('nextStats').textContent = ''; } nextBar(r); show('next'); }
      const room = await roomReady(r); if (game !== g) return false; $('nextText').textContent = 'Nearly there…'; await new Promise((f) => setTimeout(f, 30)); if (game !== g) return false;
      view.setRoom(r.id, room, r.light); view.attach(g.sim, r.view); await view.warm().catch((e) => console.warn('warm-up skipped', e.message)); if (game !== g) return false;
    } catch (e) { console.error(e); if (game === g) { loading = false; quit(); toast(`${cap1(r.the)} did not load`, 'Check your internet connection, then press Continue to try again.'); alertTitle(`${cap1(r.the)} did not load. Check your internet connection, then press Continue to try again.`); } return false; }
    loading = false; last = performance.now();
  } else view.attach(g.sim, r.view);
  applyFinish(); const c = r.level.checkpoints[g.sim.players[g.active].checkpoint]; yaw = c.yaw || 0; pitch = -0.22; mineReady = true; if (!net) g.running = true; return true;
}
const cap1 = (t) => t[0].toUpperCase() + t.slice(1);
function nextBar(r) { bars[r.id] = (k, got, all) => { $('nextBar').style.width = k * 100 + '%'; $('nextText').textContent = k < 1 ? `Next: ${r.the}. ${(got / 1e6).toFixed(1)} of ${(all / 1e6).toFixed(1)} MB` : `Next: ${r.the}`; }; $('nextBar').style.width = '0'; $('nextText').textContent = `Next: ${r.the}`; }
const alertTitle = (t) => { $('titleMsg').textContent = t; $('titleMsg').hidden = !t; };
/** A saved game, or the start of the furthest room you have opened. */
function saved() { const s = loadSave(), n = ROOMS[mem.get('next', 0)]; return s && roomOf(s.level) ? s : n && n !== ROOMS[0] ? fresh(n) : null; }
/** Runs on both computers when a room is finished, so either of you can open the next one later. */
function finished(g) {
  const n = ROOMS.indexOf(g.room) + 1, s = loadSave(), nx = ROOMS[n]; mem.set('next', Math.max(mem.get('next', 0), n));
  if (!g.host && s && ROOMS.indexOf(roomOf(s.level)) >= n) return; if (nx) putSave(fresh(nx, g.time)); else if (g.host) clearSave();
}
$('bSolo').onclick = async () => { closeNet(); clearSave(); if (!await begin({ me: 0 })) return; play(); intro(); setTimeout(partnerNote, 6000); };
$('bContinue').onclick = async () => { closeNet(); if (await begin({ me: 0, resume: saved() })) play(); };
const lock = () => { const p = $('view').requestPointerLock?.(); p?.catch?.(() => {}); };
function play() { show('play'); lock(); }
const intro = () => toast('The electric grinders arrive today', 'Which makes you two yesterday’s news. Time to go.');
const partnerNote = () => { if (game?.solo) toast(`Your partner is ${NAME[1 - game.active]}`, 'Stuck? Press F and it comes to you and tells you what to do. Press F again for a lift. Tab swaps shakers.'); };
function quit() { game?.end(); game = null; loading = false; closeNet(); startAttract(); show('title'); }
$('bResume').onclick = play; $('bQuit').onclick = $('bLostQuit').onclick = $('bEndQuit').onclick = quit; $('bEndShelf').onclick = () => show('shelf');
const goBack = () => { const p = game?.player; if (p?.alive) { p.invuln = 0; p.die('stuck'); } };
$('bUnstick').onclick = () => { goBack(); play(); };
$('bAgain').onclick = () => { if (net) { net.isHost ? hostStart(null) : net.send({ t: 'again' }); } else begin({ me: game.active, resume: fresh(game.room) }).then((ok) => ok && play()); };
$('view').addEventListener('mousedown', (e) => { if (screen !== 'play') return; sound.unlock(); if (!locked) return lock(); if (e.button === 0) mouseSpray = true; }); addEventListener('mouseup', (e) => { if (e.button === 0) mouseSpray = false; });
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === $('view'); document.body.classList.toggle('free', !locked); if (!locked && screen === 'play' && document.hasFocus()) pauseMenu(); });
function pauseMenu() { if (!game) return; $('bResume').textContent = `Back to ${game.room.the}`; $('pauseNote').textContent = net ? `Your friend is still playing, so ${game.room.the} keeps moving.` : ''; show('pause'); }
addEventListener('mousemove', (e) => { if (!locked || screen !== 'play') return; const k = .0023 * cfg.sens, mx = clamp(e.movementX, -200, 200), my = clamp(e.movementY, -200, 200); yaw -= mx * k; pitch = clamp(pitch - my * k * (cfg.inv ? -1 : 1), -1.25, cfg.first ? 1.35 : .95); });
const typing = (e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range';
addEventListener('keydown', (e) => {
  if (typing(e)) return; sound.unlock();
  if (e.code === 'KeyM' && !e.repeat) toggleMusic(); if (e.code === 'KeyV' && !e.repeat && net?.up) voice.gesture.press(performance.now());
  if (screen === 'play') { if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!e.repeat) { if (e.code === 'Tab') game?.swap(); if (e.code === 'KeyF') emote = 1; if (e.code === 'KeyC') setFirst(!cfg.first); if (e.code === 'Escape') pauseMenu(); } keys.add(e.code); }
  else if (screen === 'pause' && e.code === 'Escape' && !e.repeat) play();
});
addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'KeyV') voice?.gesture.release(); });
addEventListener('blur', () => { keys.clear(); mouseSpray = false; voice?.gesture.blur(); });

let turnV = 0;
function turnKeys(dt) { const k = (...c) => screen === 'play' && c.some((x) => keys.has(x)) ? 1 : 0, want = (k('KeyA', 'ArrowLeft') - k('KeyD', 'ArrowRight')) * 2.7; turnV += (want - turnV) * (1 - Math.exp(-dt * 14)); if (!want && Math.abs(turnV) < .02) turnV = 0; yaw += turnV * dt; }
function input() {
  const i = emptyInput(); if (screen !== 'play') { i.aim = game.player.in.aim; return i; } const k = (...c) => c.some((x) => keys.has(x)) ? 1 : 0;
  // Left and right turn you (see turnKeys); forwards and backwards follow the way you face, and backing up keeps you facing ahead
  const f = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') * .75, s = Math.sin(yaw), c = Math.cos(yaw);
  i.mx = s * f; i.mz = c * f; if (f || turnV) i.look = yaw; i.jump = !!k('Space'); i.dash = !!k('KeyQ'); i.spray = mouseSpray || !!k('ShiftLeft', 'ShiftRight'); i.grab = !!k('KeyE'); i.emote = emote;
  const p = cfg.first ? pitch : clamp(pitch + .24, -1.2, 1.3); i.aim = [s * Math.cos(p), Math.sin(p), c * Math.cos(p)]; return i;
}

// ---- heads-up display --------------------------------------------------------------
function toast(title, text = '') { const t = $('toast'); t.replaceChildren(Object.assign(document.createElement('b'), { textContent: title }), Object.assign(document.createElement('span'), { textContent: text })); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 5200); }
let tipKey = '', tipT = 0, backT = 0; const KEY = { W: 'W', Space: 'Space', Shift: 'Shift', E: 'E', Q: 'Q', R: 'R' }, DO = { Space: 'Jump', Shift: 'Hold to spray', E: 'Hold', Q: 'Dash', W: 'Forward', R: 'Hold' };
const cap = (k) => Object.assign(document.createElement('kbd'), { textContent: KEY[k] });
/** The goal line, the tip with its button, and the prompt that sits on the spot itself. */
function guideHud(dt) {
  const g = game.guide?.now, me = view.drawn[game.active]; if (!g) return; $('goal').textContent = g.goal; $('goal').classList.toggle('on', !!g.goal);
  // A tip must hold for a moment before it is shown, so nothing flickers while you are in motion
  const stuck = g.stuck && !g.lost, tip = stuck ? 'Going nowhere? Hold R to go back to your last checkpoint' : g.tip, keys = stuck ? ['R'] : g.keys, id = tip + keys; tipT = id === tipKey ? 0 : tipT + dt;
  if (id !== tipKey && (tipT > .22 || !tipKey || g.now)) { tipKey = id; const t = document.createElement('span'); t.textContent = tip; $('hint').replaceChildren(...keys.map(cap), t); $('hint').classList.toggle('on', !!tip); $('hint').classList.toggle('wait', !!g.wait && !stuck); }
  const at = g.at, d = at ? Math.hypot(at[0] - me[0], at[1] + .55 - me[1], at[2] - me[2]) : 0; view.goTo = at && !(g.wait && d < .6) ? at : null;
  // Where to press it: on the thing you should face if there is one, else on the spot you are heading for
  const face = g.keys.length && g.look, p = face ? g.look : at, m = $('mark'); if (!p || g.lost || !face && d < .9 && !g.keys.length || g.wait && d < 1.2) { m.classList.remove('on'); return; }
  const q = view.project([p[0], p[1] + (face ? .2 : .9), p[2]]), show = g.keys.filter((k) => k !== 'W' && k !== 'R'), near = show.length && (face || d < 4.5); m.classList.add('on'); m.classList.toggle('off', q.off); m.style.transform = `translate(${q.x}px,${clamp(q.y, $('goal').offsetTop + $('goal').offsetHeight + 46, innerHeight - 160)}px) translate(-50%,-50%)`; $('markArrow').style.transform = `rotate(${q.off ? q.a : Math.PI / 2}rad)`;
  const key = near ? show.join() + (g.land ? '!' : '') : ''; if (m.dataset.k !== key) { m.dataset.k = key; $('markKeys').replaceChildren(...(near ? show.flatMap((k) => [cap(k), Object.assign(document.createElement('span'), { textContent: g.land ? 'As you land' : DO[k] })]) : [])); }
}
function hud(dt) {
  const sim = game.sim, S = sim.S; guideHud(dt); { const n = after(game.room); if (n && !files[n.id] && game.player.checkpoint >= game.level.checkpoints.length - 3) fetchRoom(n).catch(() => {}); } // have the next room waiting
  backT = keys.has('KeyR') && screen === 'play' && game.player.alive ? backT + dt : 0; $('back').classList.toggle('on', backT > .08); $('backBar').style.width = Math.min(1, backT / .7) * 100 + '%'; if (backT > .7) { backT = 0; keys.delete('KeyR'); goBack(); }
  $('who').textContent = NAME[game.active]; $('arts').textContent = `${sim.artifacts.filter((a) => S['art_' + a.id]).length} of ${sim.artifacts.length} artifacts`;
  const d = view.drawn[1 - game.active], q = view.project([d[0], d[1] + 1.05, d[2]]), tag = $('friendTag'), dist = Math.hypot(...d.map((x, i) => x - view.drawn[game.active][i])); tag.classList.toggle('off', q.off); const m = $('mark'), r = m.dataset.k && m.classList.contains('on') && !q.off ? m.getBoundingClientRect() : null; tag.style.opacity = (q.off || dist > 5) && !(r && Math.abs(q.x - r.x - r.width / 2) < r.width / 2 + 40 && Math.abs(q.y - r.y - r.height / 2) < r.height / 2 + 30) ? 1 : 0; // never on top of a button prompt
  tag.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-100%)`; tag.firstChild.textContent = NAME[1 - game.active]; tag.lastChild.style.transform = `rotate(${q.a}rad)`;
  const talk = game.bot?.speech || '', bub = $('bubble'); if (talk) bub.textContent = talk; bub.classList.toggle('on', !!talk); bub.classList.toggle('off', q.off);
  if (talk) { const w = bub.offsetWidth / 2 + 14, h = bub.offsetHeight + 14; bub.style.transform = `translate(${clamp(q.x, w, innerWidth - w)}px,${clamp(q.y - (q.off || dist > 5 ? 30 : 6), h + Math.max(60, $('goal').offsetTop + $('goal').offsetHeight - 4), innerHeight - 150)}px) translate(-50%,-100%)`; }
}
function effects(list) {
  const sim = game.sim, me = game.player.pos;
  for (const e of list) {
    const pos = Array.isArray(e.pos) ? e.pos : null, d = pos ? Math.hypot(...pos.map((x, i) => x - me[i])) : 0; sound.play(e.type, Math.max(0, 1 - d / 22), e); const sh = view.shakers[e.p];
    if (e.type === 'land') { sh.bump(-Math.min(5, e.v * .32)); if (e.v > 7) for (let i = 0; i < 6; i++) view.grains.puff([pos[0], pos[1] + .1, pos[2]], [Math.sin(i) * 2.5, .5, Math.cos(i) * 2.5], .7, .45, '#efe9dc', .22); }
    if (e.type === 'jump') sh.bump(2.6); if (e.type === 'dash') sh.bump(-1.5);
    if (e.type === 'die' && e.why === 'shortcut' && e.p === game.active) toast('No shortcuts!', 'That way skips the puzzle. Follow the green glow.');
    if (e.type === 'die' && e.why === 'floor' && e.p === game.active) toast('Back up you go!', `The way out of ${game.room.the} opens later.`);
    if (e.type === 'die' && e.why === 'vacuum') toast('Caught!', e.p === game.active ? 'The vacuum got you. You both start the chase again.' : `The vacuum got ${NAME[e.p]}. You both start the chase again.`);
    if (e.type === 'die' && e.why === 'high' && e.p === game.active) toast('Stay down here!', game.room.id === 'laundry' ? 'The way out is on the floor now.' : 'The chase is on the floor.');
    if (e.type === 'crash') { view.shake = Math.max(view.shake, .9 * Math.max(0, 1 - d / 26)); for (let i = 0; i < 10; i++) view.grains.puff([pos[0], .4, pos[2]], [Math.sin(i * .63) * 5, 1.5, Math.cos(i * .63) * 5], 1.4, .7, '#e8dccb', .4); }
    if (e.type === 'clonk') view.shake = Math.max(view.shake, .35 * Math.max(0, 1 - d / 14));
    if (e.type === 'blind') view.grains.burst(pos, 0, 160, 5);
    if (e.type === 'die' && pos) { view.grains.burst(pos, e.p, 160, 6); for (let i = 0; i < 9; i++) view.grains.puff(pos, [Math.sin(i * .7) * 4, 2, Math.cos(i * .7) * 4], 1.3, .7, e.p ? '#6b5648' : '#ffffff', .4); if (e.p === game.active) view.shake = .8; }
    if (e.type === 'hurt') { if (e.p === game.active) view.shake = .7; for (let i = 0; i < 6; i++) view.grains.puff(pos, [Math.sin(i) * 2, 3, Math.cos(i) * 2], 1, .7, '#ffd9c2', .35); }
    if (e.type === 'respawn' && e.p === game.active) { yaw = game.level.checkpoints[game.player.checkpoint].yaw || 0; turnV = 0; pitch = -.22; }
    if (e.type === 'respawn') for (let i = 0; i < 8; i++) view.grains.puff(pos, [Math.sin(i * .8) * 3, 1, Math.cos(i * .8) * 3], .9, .5, '#fff6e2', .4);
    if (e.type === 'sneeze') { view.grains.burst(pos, 1, 90, 5); for (let i = 0; i < 8; i++) view.grains.puff(pos, [-6 - Math.random() * 4, Math.random() * 2, (Math.random() - .5) * 5], 1.6, .8, '#dfeef4', .4); }
    if (e.type === 'icebreak') { view.shake = .8; view.grains.burst(pos, 0, 420, 8); toast('Ice, broken'); }
    if (e.type === 'artifact') { const a = sim.artifacts.find((x) => x.id === e.id); if (a) toast(a.name, a.note); const have = new Set(mem.get('arts', [])); have.add(e.id); mem.set('arts', [...have]); }
    if (e.type === 'win') view.shake = .4;
    if (e.type === 'levelDone') { const g = game; setTimeout(() => { if (game === g) ending(); }, 1600); }
  }
}
/** Finished a room: on to the next one, or the end screen if that is not built yet. */
function ending() {
  const g = game, r = g.room, S = g.sim.S, n = g.sim.artifacts.filter((a) => S['art_' + a.id]).length, s = Math.round(g.time), stats = `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s so far, with ${n} of ${g.sim.artifacts.length} artifacts from ${r.the}.`, nx = after(r);
  if (!nx) { $('endTitle').textContent = `Out of ${r.the}`; $('endStats').textContent = stats; $('endNext').textContent = r.next; $('bAgain').textContent = `Play ${r.the} again`; return show('end'); }
  $('nextTitle').textContent = `Out of ${r.the}`; $('nextStats').textContent = stats; nextBar(nx); show('next'); g.running = false; fetchRoom(nx).catch(() => {});
  setTimeout(() => { if (game !== g) return; if (!net) begin({ me: g.active, resume: fresh(nx, g.time) }).then((ok) => ok && play()); else if (net.isHost) hostStart(fresh(nx, g.time)); }, 2600); // time to read it
}

// ---- the title screen is the real kitchen, with both shakers idling on their tray --------
function startAttract() { attract?.end?.(); const r = ROOMS[0]; view.setRoom(r.id, built[r.id], r.light); attract = new Game({ R: RAPIER, room: r, quiet: true, net: null, me: 0 }); attract.running = true; attract.sim.players[0].teleport([-15.35, 9.6, -16.0], .55); attract.sim.players[1].teleport([-14.2, 9.6, -16.3], .1); view.attach(attract.sim, r.view); applyFinish(); }
function titleCam(t) { const a = Math.sin(t * .12) * .1; view.camAt.set(-15.9, 9.75, -16.6); view.camera.position.set(-15.9 + Math.sin(.42 + a) * 4.6, 10.25, -16.6 + Math.cos(.42 + a) * 4.6); view.camera.lookAt(view.camAt); if (view.dof) view.dof.cocMaterial.focusDistance = 4.4; }

let last = performance.now(), waveT = 3;
function frame(hidden = false, now = performance.now()) {
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; const g = game || attract; if (!g || loading) return;
  if (g === attract) { waveT -= dt; const i = emptyInput(); if (waveT < 0) { waveT = 4 + Math.random() * 4; attract.sim.players[Math.random() < .5 ? 0 : 1].in.emote = 1; } else attract.sim.players.forEach((p) => { p.in.emote = 0; }); attract.update(dt, attract.sim.players[0].in.emote ? { ...i, emote: 1 } : i); attract.takeEvents(); attract.sim.players.forEach((p) => { p.checkpoint = 0; }); }
  else { const paused = g.solo && screen !== 'play' && screen !== 'end'; if (!paused) { turnKeys(dt); g.update(dt, input()); emote = 0; } if (!hidden) effects(g.takeEvents()); else if (g.events.length > 200) g.events.splice(0, 100); }
  if (hidden) return;
  view.update(dt, g, clamp(g.acc / T.dt)); if (g === attract) titleCam(view.time); else { view.own = g.active; if (!cfg.first && pitch > .95) pitch = Math.max(.95, pitch - dt * 3); view.follow(dt, view.drawn[g.active], yaw, pitch, cfg.first); hud(dt); if (screen === 'play') sound.loops(g.sim, g.player.pos); }
  if (!noDraw) view.render(); if (screen === 'play') view.adapt(dt);
}
const loop = (t) => { requestAnimationFrame(loop); if (!document.hidden) frame(false, t); };
// A hidden tab stops drawing, but the friend still needs our half of the world
new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)']))).onmessage = () => { if (document.hidden && game && !game.solo) frame(true); };

(async () => {
  try {
    view.quality = cfg.quality; await RAPIER.init(); await document.fonts.load('700 20px "Figtree Variable"').catch(() => {});
    const r = ROOMS[0]; bars[r.id] = (k, got, all) => { $('bootBar').style.width = k * 100 + '%'; $('bootText').textContent = k < 1 ? `Laying the counter, ${(got / 1e6).toFixed(1)} of ${(all / 1e6).toFixed(1)} MB` : 'Polishing the marble…'; };
    await roomReady(r); startAttract(); await view.warm().catch((e) => console.warn('warm-up skipped', e.message)); show('title'); requestAnimationFrame(loop);
  } catch (e) { console.error(e); $('bootText').textContent = /webgl/i.test(e.message) ? 'This browser cannot draw 3D. Turn on hardware acceleration in its settings, or try Chrome, Edge or Firefox.' : 'The kitchen did not load. Check your connection and refresh the page.'; }
})();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__pot = { get game() { return game; }, get net() { return net; }, get voice() { return voice; }, view, sound, cam: (y, p) => { yaw = y; pitch = p; }, keys, setLocked: (v) => { locked = v; document.body.classList.toggle('free', !v); } };
