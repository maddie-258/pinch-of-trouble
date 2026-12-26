// Push-to-talk. Hold to speak; double-click (or double-tap V) to stay on, double-click again to stop.
// The microphone is only opened the first time you talk, and nothing is recorded or stored.
export class TalkGesture {
  constructor(onChange, gap = 380) { this.onChange = onChange; this.gap = gap; this.latched = false; this.down = false; this.last = -1e9; this.live = false; }
  press(now) {
    if (this.down) return; this.down = true;
    if (now - this.last < this.gap) { this.latched = !this.latched; this.last = -1e9; if (!this.latched) this.down = false; } else this.last = now;
    this.update();
  }
  release() { this.down = false; this.update(); }
  /** Losing focus must never leave a held mic open; a deliberately latched one stays. */
  blur() { this.down = false; this.update(); }
  off() { this.latched = this.down = false; this.update(); }
  update() { const v = this.latched || this.down; if (v !== this.live) { this.live = v; this.onChange(v); } else this.onLatch?.(); }
}

export class Voice {
  constructor(net) {
    this.net = net; this.stream = null; this.error = ''; this.friendLive = false; this.opening = null; this.onUpdate = () => {};
    this.gesture = new TalkGesture((on) => this.set(on)); this.gesture.onLatch = () => this.onUpdate();
    this.el = new Audio(); this.el.autoplay = true;
    net.on('voice', (s) => { this.el.srcObject = s; this.el.play().catch(() => addEventListener('pointerdown', () => this.el.play(), { once: true })); });
    net.on('msg', (m) => { if (m.t === 'talk') { this.friendLive = !!m.on; this.onUpdate(); } });
    net.on('up', () => { if (this.stream) this.net.callWith(this.stream); });
    net.on('down', () => { this.friendLive = false; this.onUpdate(); });
  }
  get live() { return this.gesture.live && !!this.stream; }
  get latched() { return this.gesture.latched; }
  async open() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    for (const t of this.stream.getAudioTracks()) { t.enabled = false; t.onended = () => { this.stream = null; this.gesture.off(); }; }
    this.net.callWith(this.stream);
  }
  async set(on) {
    this.error = '';
    if (on && !this.stream) {
      this.onUpdate();
      try { await (this.opening ??= this.open()); }
      catch (e) { this.error = e.name === 'NotAllowedError' ? 'Your browser is blocking the microphone. Allow it from the address bar, then try again.' : e.name === 'NotFoundError' ? 'No microphone found on this computer.' : 'The microphone could not be opened.'; this.gesture.latched = this.gesture.down = this.gesture.live = false; }
      this.opening = null;
    }
    const v = this.gesture.live && !!this.stream; // the button may have been let go while the browser asked
    this.stream?.getAudioTracks().forEach((t) => { t.enabled = v; });
    this.net.send({ t: 'talk', on: v }); this.onUpdate();
  }
  close() { this.gesture.off(); this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; this.el.srcObject = null; }
}
