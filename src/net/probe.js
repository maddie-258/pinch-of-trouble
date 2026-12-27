// Watches one connection attempt, so a failure can say where it stopped. Never keeps addresses, names or codes.
const KIND = { host: 'direct', srflx: 'outside', prflx: 'outside', relay: 'relay' };
const browser = () => { const u = navigator.userAgent, b = u.match(/(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/g)?.pop() || 'unknown', o = /CrOS/.test(u) ? 'Chromebook' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'other'; return `${b.replace('Version', 'Safari').replace('Edg/', 'Edge/').replace('OPR', 'Opera')} on ${o}`; };

export class Probe {
  constructor(pc, side, onFound) {
    this.pc = pc; this.side = side; this.t0 = performance.now(); this.steps = []; this.mine = {}; this.theirs = {}; this.errors = new Set(); this.pairs = ''; this.answered = side === 'hosting'; this.hidden = 0; if (!pc) return;
    pc.addEventListener('icecandidate', (e) => { const c = e.candidate; if (!c?.candidate) return; const k = KIND[c.type] || 'other'; this.mine[k] = (this.mine[k] || 0) + 1; if (/\.local /.test(c.candidate)) this.hidden++; });
    pc.addEventListener('icecandidateerror', (e) => this.errors.add(`${/^turns?:/.test(e.url || '') ? 'relay' : 'finder'} error ${+e.errorCode || '?'}`));
    pc.addEventListener('iceconnectionstatechange', () => this.step(pc.iceConnectionState));
    pc.addEventListener('signalingstatechange', () => { if (pc.signalingState === 'stable' && pc.remoteDescription && !this.answered) { this.answered = true; this.step('answered'); onFound?.(); } });
    this.timer = setInterval(() => this.look(), 1000);
  }
  step(s) { this.steps.push(`${s} ${((performance.now() - this.t0) / 1000).toFixed(1)}s`); }
  async look() {
    try {
      const n = {}, pairs = {}; (await this.pc.getStats()).forEach((s) => { if (s.type === 'remote-candidate') { const k = KIND[s.candidateType] || 'other'; n[k] = (n[k] || 0) + 1; } if (s.type === 'candidate-pair') pairs[s.state] = (pairs[s.state] || 0) + 1; });
      if (Object.keys(n).length) this.theirs = n; if (Object.keys(pairs).length) this.pairs = list(pairs);
    } catch { /* already closed */ }
  }
  stop() { clearInterval(this.timer); }
  report(result) {
    return ['A Pinch of Trouble: connection report', `Side: ${this.side}, ${browser()}`, `Result: ${result} after ${((performance.now() - this.t0) / 1000).toFixed(0)}s`, `Friend's page answered: ${this.answered ? 'yes' : 'no'}`,
      `My routes: ${list(this.mine)}${this.hidden ? ` (${this.hidden} hidden by the browser)` : ''}`, `Friend's routes: ${list(this.theirs)}`, `Tries: ${this.pairs || 'none'}`, `Helper servers: ${[...this.errors].join(', ') || 'no errors'}`, `Steps: ${this.steps.join(' > ') || 'none'}`].join('\n');
  }
}
const list = (o) => Object.entries(o).map(([k, n]) => `${k} ${n}`).join(', ') || 'none';
