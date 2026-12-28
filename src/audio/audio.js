// All sound is synthesised here: no samples to download. Music and effects have separate volumes,
// and both are settings of this computer only. Nothing about them is ever sent to the friend.
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export class Sound {
  constructor() { this.musicOn = store('pot.music') !== 'off'; this.musicVol = +(store('pot.musicVol') ?? .6); this.fxVol = +(store('pot.fxVol') ?? .8); this.ctx = null; this.spray = []; }
  /** Browsers only allow sound after a click or key press. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.connect(c.destination);
    this.fx = c.createGain(); this.fx.gain.value = this.fxVol; this.fx.connect(comp); this.music = c.createGain(); this.music.gain.value = this.musicOn ? this.musicVol * .55 : 0;
    const wet = c.createConvolver(), n = c.sampleRate * 1.3, ir = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } wet.buffer = ir;
    this.room = c.createGain(); this.room.gain.value = .22; this.room.connect(wet); wet.connect(comp); this.music.connect(comp); this.music.connect(this.room); this.fx.connect(this.room);
    this.duck = 1; const nb = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.next = c.currentTime + .15; this.step = 0; this.timer = setInterval(() => this.schedule(), 60);
  }
  setMusic(on) { this.musicOn = on; store('pot.music', on ? 'on' : 'off'); this.mix(); }
  toggleMusic() { this.setMusic(!this.musicOn); return this.musicOn; }
  setVolume(kind, v) { this[kind === 'music' ? 'musicVol' : 'fxVol'] = v; store(kind === 'music' ? 'pot.musicVol' : 'pot.fxVol', v); this.mix(); }
  /** Music dips while someone is talking. */
  setDuck(on) { this.duck = on ? .3 : 1; this.mix(); }
  mix() { if (!this.ctx) return; const t = this.ctx.currentTime; this.music.gain.setTargetAtTime(this.musicOn ? this.musicVol * .55 * this.duck : 0, t, .08); this.fx.gain.setTargetAtTime(this.fxVol, t, .05); }

  tone(f, t, len, vol, { type = 'sine', out = this.fx, to = null, attack = .004, detune = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); o.detune.value = detune;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  }
  hiss(t, len, vol, freq, { q = .8, type = 'bandpass', out = this.fx, to = null, attack = .005 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len); f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + .02);
  }

  // --- music: a light kitchen shuffle for double bass, marimba, celesta and brushes ---
  schedule() {
    if (!this.ctx || document.hidden) { if (this.ctx) this.next = Math.max(this.next, this.ctx.currentTime + .1); return; }
    if (this.next < this.ctx.currentTime - .3) this.next = this.ctx.currentTime + .1;
    while (this.next < this.ctx.currentTime + .25) { if (this.musicOn) this.beat(this.step, this.next); const e = 60 / 116 / 2; this.next += this.step % 2 ? e * .74 : e * 1.26; this.step++; }
  }
  beat(s, t) {
    const chords = [[48, [64, 67, 71, 74]], [45, [64, 67, 72, 76]], [50, [65, 69, 72, 76]], [43, [65, 69, 71, 76]], [48, [64, 67, 71, 74]], [52, [62, 67, 71, 74]], [53, [65, 69, 72, 76]], [43, [65, 68, 71, 74]],
      [53, [65, 69, 72, 76]], [54, [66, 69, 72, 75]], [55, [64, 67, 72, 76]], [57, [64, 67, 72, 76]], [50, [66, 69, 72, 76]], [50, [65, 69, 72, 77]], [43, [65, 69, 71, 76]], [43, [65, 68, 71, 74]]];
    const bar = Math.floor(s / 8), i = s % 8, [root, ch] = chords[bar % 16], sect = Math.floor(bar / 16) % 4, out = this.music, r = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
    if (i % 2 === 0) { const w = [root, root + 7, root + 12, chords[(bar + 1) % 16][0] - 1][i / 2] - 12; this.tone(hz(w), t, .46, .34, { type: 'triangle', out }); this.tone(hz(w) * 2, t, .16, .07, { out }); }
    if (i === 2 || i === 6) this.hiss(t, .13, .05, 3400, { out, q: .5 }); this.hiss(t, i % 2 ? .04 : .07, i % 2 ? .012 : .02, 8200, { type: 'highpass', out });
    const mar = (n, v, at = t) => { this.tone(hz(n), at, .42, v, { out }); this.tone(hz(n) * 3.98, at, .07, v * .32, { out }); };
    const pat = [[0, 3, 5], [1, 3, 6], [0, 2, 5, 7], [1, 4, 6]][(bar + sect) % 4]; if (pat.includes(i)) { const k = pat.indexOf(i); mar(ch[k % 4], .115); mar(ch[(k + 2) % 4], .07); }
    if (sect !== 0) { // melody wanders over the chord but repeats every eight bars, so it feels like a tune
      const seed = (bar % 8) * 8 + i + (sect === 2 ? 100 : 0); if (r(seed) > (i % 2 ? .66 : .42)) { const n = ch[Math.floor(r(seed + 50) * 4)] + 12; this.tone(hz(n), t, .75, .055, { out }); this.tone(hz(n) * 2.01, t, .38, .026, { out }); this.tone(hz(n) * 5.4, t, .05, .012, { out }); }
    }
    if (bar % 16 === 15 && i > 4) mar([79, 77, 74][i - 5], .1);
  }

  /** near: 0..1, quieter for things far away */
  play(type, near = 1, e = {}) {
    if (!this.ctx) return; const t = this.ctx.currentTime, v = .25 + near * .75, pep = e.p === 1;
    switch (type) {
      case 'jump': this.tone(pep ? 300 : 370, t, .16, .16 * v, { to: pep ? 560 : 690 }); break;
      case 'land': { const a = Math.min(1, e.v / 14) * v; this.tone(2350 + Math.random() * 300, t, .09, .07 * a); this.tone(pep ? 820 : 980, t, .07, .13 * a, { type: 'triangle' }); this.hiss(t, .05, .12 * a, 500, { type: 'lowpass' }); break; }
      case 'dash': this.hiss(t, .22, .2 * v, 700, { to: 2600 }); break;
      case 'boost': this.tone(330, t, .5, .1 * v, { to: 880, attack: .05 }); break;
      case 'button': this.tone(e.on ? 660 : 440, t, .1, .16 * v, { type: 'triangle' }); if (e.on) this.tone(990, t + .07, .22, .13 * v); break;
      case 'sneeze': this.hiss(t, .16, .1 * v, 900, { to: 2400, attack: .12 }); this.hiss(t + .2, .32, .5 * v, 2600, { to: 500, q: .5 }); break;
      case 'icebreak': for (let i = 0; i < 16; i++) this.tone(1500 + Math.random() * 3800, t + Math.random() * .5, .2, .07 * v, { type: 'triangle' }); this.hiss(t, .5, .4 * v, 3000, { to: 700 }); break;
      case 'hurt': this.tone(520, t, .2, .2 * v, { type: 'square', to: 190 }); this.hiss(t, .35, .25 * v, 5200, { type: 'highpass' }); break;
      case 'die': for (let i = 0; i < 9; i++) this.tone(1800 + Math.random() * 3200, t + i * .018, .14, .09 * v, { type: 'triangle' }); this.hiss(t, .3, .35 * v, e.why === 'water' ? 700 : 2600); break;
      case 'respawn': [523, 659, 784].forEach((f, i) => this.tone(f, t + i * .06, .2, .1 * v)); break;
      case 'checkpoint': [659, 988].forEach((f, i) => this.tone(f, t + i * .09, .3, .09 * v)); break;
      case 'grab': this.tone(240, t, .07, .14 * v, { type: 'triangle' }); break;
      case 'emote': (pep ? [523, 440, 587] : [784, 880, 1047]).forEach((f, i) => this.tone(f, t + i * .1, .12, .13 * v, { type: 'triangle', to: f * 1.18 })); break;
      case 'swap': this.tone(500, t, .08, .1); this.tone(750, t + .06, .1, .1); break;
      case 'artifact': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { this.tone(f, t + i * .085, .9, .12); this.tone(f * 2, t + i * .085, .4, .04); }); break;
      case 'win': [[0, 523], [0, 659], [.16, 784], [.32, 1047], [.32, 1319]].forEach(([d, f]) => this.tone(f, t + d, .8, .12, { type: 'triangle' })); break;
      case 'levelDone': [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => { this.tone(f, t + i * .13, .9, .14, { type: 'triangle' }); this.tone(f / 2, t + i * .13, .6, .08); }); break;
      case 'lap': [0, 1].forEach((i) => this.tone(hz(67 + (e.n || 1) * 4 + i * 12), t + i * .05, .3, .12 * v, { type: 'triangle' })); break;
      case 'skip': this.hiss(t, .28, .3 * v, 3200, { to: 500, q: 2 }); this.tone(900, t, .2, .08 * v, { type: 'sawtooth', to: 180 }); break;
      case 'clonk': this.tone(150, t, .16, .3 * v, { type: 'triangle', to: 80 }); this.hiss(t, .08, .22 * v, 480, { type: 'lowpass' }); break;
      case 'blind': this.hiss(t, .4, .35 * v, 3600, { to: 900 }); this.tone(620, t, .5, .1 * v, { type: 'square', to: 130 }); break;
      case 'crash': this.tone(95, t, .4, .42 * v, { type: 'triangle', to: 42 }); this.hiss(t, .45, .5 * v, 900, { to: 160, q: .5 }); for (let i = 0; i < 6; i++) this.tone(700 + Math.random() * 1500, t + .04 + Math.random() * .3, .16, .06 * v, { type: 'triangle' }); break;
      case 'vac': { const n = { 1: [392, 330], 2: [262, 392, 523], 4: [784, 740, 698, 659], 5: [523, 440, 349], 6: [523, 784] }[e.s]; n?.forEach((f, i) => this.tone(f, t + i * .11, .16, .12 * v, { type: e.s === 2 ? 'square' : 'triangle' })); break; }
      case 'bubble': this.tone(280, t, .5, .13 * v, { to: 760, attack: .06 }); this.tone(560, t + .1, .4, .05 * v, { to: 1500, attack: .05 }); break;
      case 'pop': this.tone(900, t, .07, .2 * v, { to: 240 }); this.hiss(t, .06, .22 * v, 3600); break;
      case 'bump': { const a = Math.min(1, (e.v || 1) / 3) * v; this.tone(190, t, .16, .22 * a, { type: 'triangle', to: 90 }); this.hiss(t, .4, .2 * a, 900, { to: 350, q: .5 }); break; }
      case 'chute': this.hiss(t, .3, .18 * v, 600, { to: 1500, q: .5, attack: .05 }); this.tone(330, t, .3, .06 * v, { to: 520, attack: .05 }); break;
      case 'drum': { const n = { 1: [330, 392, 440], 2: [196, 247], 3: [523, 659, 784], 4: [784, 988, 1175, 1568] }[e.s]; n?.forEach((f, i) => this.tone(f, t + i * .12, .24, .12 * v, { type: 'triangle' })); if (e.s === 2) this.tone(70, t, .9, .3 * v, { type: 'triangle', to: 120, attack: .2 }); if (e.s === 4) this.hiss(t + 1.4, 2.6, .28 * v, 1500, { to: 500, q: .4, attack: .5 }); break; }
      case 'click': this.tone(700, t, .05, .1, { type: 'triangle' }); break;
    }
  }
  /** Continuous sounds, updated every frame. */
  loops(sim, me) {
    if (!this.ctx) return; const c = this.ctx, near = (p) => Math.max(0, 1 - Math.hypot(...p.map((x, i) => x - me[i])) / 22);
    const loop = (k, f, q) => { let l = this.spray[k]; if (!l) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(this.fx); s.start(0, k * .3); l = this.spray[k] = g; } return l; };
    sim.players.forEach((p, i) => loop(i, i ? 2700 : 5200, .7).gain.setTargetAtTime(p.spraying && p.dead <= 0 ? .16 * near(p.pos) : 0, c.currentTime, .03));
    loop(2, 1100, .5).gain.setTargetAtTime(sim.S.b_tap ? .16 * near([-.5, 9, -17]) : 0, c.currentTime, .1);
    loop(3, 260, 1.2).gain.setTargetAtTime(sim.S.pad0 && sim.S.pad1 && !sim.S.hoodDone ? .3 : 0, c.currentTime, .15);
    const S = sim.S; loop(4, 340, 1.1).gain.setTargetAtTime(S.vs === 2 || S.vs === 3 || S.vs === 5 ? (S.vs === 2 ? .34 : .22) * near([S.vx, .5, S.vz]) : 0, c.currentTime, .12); // the vacuum's motor
    loop(5, 150, 1.4).gain.setTargetAtTime(S.sp > .05 ? .3 * Math.min(1, S.sp) * near([-1.4, 7, -16.6]) : 0, c.currentTime, .12); // the record's rumble
    const wash = sim.level.id === 'laundry', x = me[0]; loop(6, 1900, .25).gain.setTargetAtTime(wash ? .022 + .03 * Math.max(0, Math.abs(x) / 36 - .35) : 0, c.currentTime, .4); // soft rain on the windows: an effect, not music
    loop(7, 1500, .5).gain.setTargetAtTime(wash && S.steam > .05 && S.fr < 2 ? .13 * near([-10.9, 8, -16.4]) : 0, c.currentTime, .1); // the hot tap
    const air = wash ? Math.max(S.a0, S.a1, S.a2) : 0; loop(8, 420, .6).gain.setTargetAtTime(air > .05 ? .2 * Math.min(1.3, air) * near([33.6, 7, -2]) : 0, c.currentTime, .12); // the dryer blows
    loop(9, 170, .9).gain.setTargetAtTime(wash && Math.abs(S.dw) > .05 ? .36 * Math.min(1, Math.abs(S.dw)) * near([14.2, 6, -13]) : 0, c.currentTime, .12); // the drum turns
    loop(10, 700, 1.6).gain.setTargetAtTime(wash && Math.abs(S.lv) > .2 ? .05 : 0, c.currentTime, .08); // the washing lines creak along
  }
  quiet() { if (this.ctx) for (const g of this.spray) g?.gain.setTargetAtTime(0, this.ctx.currentTime, .05); }
}
