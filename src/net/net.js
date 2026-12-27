// Everything that talks to the other computer goes through this file.
// PeerJS's public service only introduces the two browsers by code; the game itself flows directly between them.
import { Peer } from 'peerjs';
import { VERSION } from '../version.js';
import { options } from './relay.js';
import { Probe } from './probe.js';

const PATIENCE = 30000; // a relayed link on a slow network can take well over ten seconds

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
const PREFIX = 'pinch-of-trouble-v1-';
export const CODE_LENGTH = 6;
export const makeCode = () => Array.from(crypto.getRandomValues(new Uint32Array(CODE_LENGTH)), (n) => ALPHABET[n % ALPHABET.length]).join('');
export const cleanCode = (s) => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
export const validCode = (s) => s.length === CODE_LENGTH && [...s].every((c) => ALPHABET.includes(c));

const token = () => { let t = null; try { t = sessionStorage.getItem('pot.token'); if (!t) sessionStorage.setItem('pot.token', t = makeCode() + makeCode()); } catch { t = makeCode() + makeCode(); } return t; };

export class Net extends EventTarget {
  constructor() { super(); this.peer = null; this.r = null; this.u = null; this.isHost = false; this.code = ''; this.up = false; this.lastHeard = 0; this.closed = false; this.friendToken = null; this.seq = 0; this.heard = 0; this.rtt = 0; this.report = ''; }
  fire(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  on(type, fn) { this.addEventListener(type, (e) => fn(e.detail)); return this; }

  /** Open a game and resolve with its code. */
  async host(code = makeCode(), tries = 0) {
    this.isHost = true; this.code = code;
    try { await this.open(PREFIX + code.toLowerCase()); }
    catch (e) {
      if (e.type !== 'unavailable-id' || tries > 5) throw e;
      if (tries < 4 && this.reclaim) { await new Promise((r) => setTimeout(r, 2500)); return this.host(code, tries + 1); }
      return this.host(makeCode(), tries + 1);
    }
    this.peer.on('connection', (c) => this.accept(c));
    return this.code;
  }

  /** Join a friend's game. Rejects with { type } so the screen can explain what went wrong. */
  async join(code) {
    this.isHost = false; this.code = code;
    if (!this.peer || this.peer.destroyed) await this.open();
    await this.dial();
  }

  open(id) {
    return new Promise((res, rej) => {
      const p = this.peer = id ? new Peer(id, options()) : new Peer(options());
      let ok = false; const t = setTimeout(() => { if (!ok) { p.destroy(); rej({ type: 'network' }); } }, 12000);
      p.on('open', () => { if (!ok) { ok = true; clearTimeout(t); this.watch(); res(); } });
      p.on('error', (e) => { if (!ok) { ok = true; clearTimeout(t); p.destroy(); rej(e); } else this.fire('peererror', e); });
      p.on('disconnected', () => { if (!this.closed && !p.destroyed) setTimeout(() => { if (!this.closed && !p.destroyed && p.disconnected) p.reconnect(); }, 2000); });
      p.on('call', (c) => this.onCall(c));
    });
  }

  dial() {
    return new Promise((res, rej) => {
      const meta = { token: token(), v: VERSION }, id = PREFIX + this.code.toLowerCase();
      const r = this.peer.connect(id, { label: 'r', reliable: true, serialization: 'json', metadata: meta });
      const u = this.peer.connect(id, { label: 'u', reliable: false, serialization: 'json', metadata: meta });
      let done = false; const probe = new Probe(r.peerConnection, 'joining', () => this.fire('found'));
      const fail = (e) => { if (done) return; done = true; clearTimeout(t); probe.stop(); this.report = probe.report(e.type); this.removeEventListener('peererror', pe); r.close(); u.close(); rej(e); };
      const pe = (e) => fail(e.detail); const t = setTimeout(() => fail({ type: probe.answered ? 'blocked' : 'noanswer' }), PATIENCE);
      this.addEventListener('peererror', pe);
      r.on('data', (m) => {
        if (m.t === 'full' || m.t === 'version') return fail({ type: m.t });
        if (m.t === 'welcome' && !done) { done = true; clearTimeout(t); probe.stop(); this.removeEventListener('peererror', pe); this.r = r; this.u = u; this.setUp(true); res(); }
        else if (this.r === r) this.receive(m);
      });
      u.on('data', (m) => this.u === u && this.receiveFast(m));
      r.on('error', (e) => fail({ type: e.type === 'negotiation-failed' ? 'blocked' : 'closed' }));
      r.on('close', () => { fail({ type: 'closed' }); if (this.r === r) this.lose(); });
    });
  }

  /** Host side: exactly one friend at a time; the same friend may come back. */
  accept(c) {
    const m = c.metadata || {};
    if (c.label === 'r' && !this.up) { // tell the waiting host too, and explain if it goes wrong on this side
      const probe = new Probe(c.peerConnection, 'hosting'), end = (bad) => { if (!t) return; clearTimeout(t); t = 0; probe.stop(); if (bad && !this.up && !this.closed) { this.report = probe.report('blocked'); this.fire('missed'); } };
      let t = setTimeout(() => end(true), PATIENCE); this.fire('found'); c.on('open', () => end(false)); c.on('error', () => end(true)); c.on('close', () => end(true));
    }
    c.on('open', () => {
      if (m.v !== VERSION) { c.send({ t: 'version' }); return setTimeout(() => c.close(), 500); }
      const free = !this.friendToken || this.friendToken === m.token || !this.up;
      if (!free) { if (c.label === 'r') c.send({ t: 'full' }); return setTimeout(() => c.close(), 500); }
      if (c.label === 'r') { const old = this.r; this.friendToken = m.token; this.r = c; if (old && old !== c) old.close(); c.send({ t: 'welcome' }); this.setUp(true); }
      else { const old = this.u; this.u = c; if (old && old !== c) old.close(); this.heard = 0; }
    });
    c.on('data', (d) => { if (c === this.r) this.receive(d); else if (c === this.u) this.receiveFast(d); });
    c.on('close', () => { if (c === this.r) this.lose(); });
  }

  setUp(v) { this.lastHeard = performance.now(); this.heard = 0; if (v !== this.up) { this.up = v; this.fire(v ? 'up' : 'down'); } }
  lose() { this.r = null; this.setUp(false); if (!this.isHost && !this.closed) this.retry(); }
  async retry() {
    if (this.retrying) return; this.retrying = true;
    while (!this.closed && !this.up) { try { if (this.peer.destroyed) await this.open(); await this.dial(); } catch { await new Promise((r) => setTimeout(r, 2500)); } }
    this.retrying = false;
  }
  watch() {
    clearInterval(this.beat);
    this.beat = setInterval(() => {
      if (!this.up) return;
      this.send({ t: 'ping', at: performance.now() });
      if (performance.now() - this.lastHeard > 7000) { const r = this.r; this.lose(); r?.close(); }
    }, 1000);
  }

  receive(m) {
    this.lastHeard = performance.now();
    if (m.t === 'ping') return this.send({ t: 'pong', at: m.at });
    if (m.t === 'pong') { this.rtt = performance.now() - m.at; return; }
    if (m.t === 'bye') { this.fire('bye'); return; }
    this.fire('msg', m);
  }
  receiveFast(m) { this.lastHeard = performance.now(); if (m.n <= this.heard) return; this.heard = m.n; this.fire('fast', m); }
  send(m) { if (this.r?.open) this.r.send(m); }
  /** Position updates: may arrive late or not at all, only the newest counts. */
  sendFast(m) { m.n = ++this.seq; const c = this.u?.open ? this.u : this.r; if (c?.open && (c.dataChannel?.bufferedAmount || 0) < 60000) c === this.u ? c.send(m) : c.send({ t: 'fast', m }); }

  // --- voice: each side places its own one-way call -------------------------
  onCall(c) {
    if (!this.r || c.peer !== this.r.peer) return c.close();
    this.callIn?.close(); this.callIn = c; c.answer(); c.on('stream', (s) => this.fire('voice', s));
  }
  callWith(stream) { this.callOut?.close(); this.callOut = null; if (this.r) this.callOut = this.peer.call(this.r.peer, stream); }

  close() { this.closed = true; this.send({ t: 'bye' }); clearInterval(this.beat); setTimeout(() => this.peer?.destroy(), 150); this.up = false; }
}
