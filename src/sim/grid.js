// Finding a way across the floor for things on wheels: which places are free, and which way to go from each of them.
export class Grid {
  /** @param free (x, z) => can the middle of the thing be here? */
  constructor([x0, x1, z0, z1], step, free) {
    this.x0 = x0; this.z0 = z0; this.s = step; this.w = Math.round((x1 - x0) / step) + 1; this.h = Math.round((z1 - z0) / step) + 1; this.ok = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.ok[j * this.w + i] = free(x0 + i * step, z0 + j * step) ? 1 : 0;
  }
  cell(x, z) { const i = Math.round((x - this.x0) / this.s), j = Math.round((z - this.z0) / this.s); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i; }
  at(c) { return [this.x0 + (c % this.w) * this.s, this.z0 + Math.floor(c / this.w) * this.s]; }
  free(x, z) { const c = this.cell(x, z); return c >= 0 && !!this.ok[c]; }
  /** The free place closest to a point. */
  near(x, z, max = 9) { let best = -1, bd = max; for (let c = 0; c < this.ok.length; c++) if (this.ok[c]) { const q = this.at(c), d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; best = c; } } return best; }
  /** Steps to the target from everywhere. */
  flow(x, z) {
    const t = this.near(x, z), d = new Int16Array(this.ok.length).fill(-1), q = [t]; if (t < 0) return null; d[t] = 0;
    for (let n = 0; n < q.length; n++) { const c = q[n], i = c % this.w; for (const [a, b] of N8) { if (i + a < 0 || i + a >= this.w) continue; const k = c + a + b * this.w; if (k < 0 || k >= d.length || d[k] >= 0 || !this.ok[k] || a && b && !(this.ok[c + a] && this.ok[c + b * this.w])) continue; d[k] = d[c] + 1; q.push(k); } }
    return { d, t, end: this.at(t) };
  }
  /** Where to head for right now, a few steps along the way. */
  next(f, x, z, ahead = 4) {
    let c = this.near(x, z); if (!f || c < 0 || f.d[c] < 0) return null; if (this.clear(x, z, ...f.end)) return f.end;
    let best = c; for (let n = 0; n < ahead && f.d[c] > 0; n++) { const i = c % this.w; let k = -1, kd = 1e9; for (const [a, b] of N8) { if (i + a < 0 || i + a >= this.w) continue; const m = c + a + b * this.w; if (m < 0 || m >= f.d.length || f.d[m] < 0 || f.d[m] >= f.d[c]) continue; const q = this.at(m), v = f.d[m] + Math.hypot(q[0] - f.end[0], q[1] - f.end[1]) * .01; if (v < kd) { kd = v; k = m; } } if (k < 0) break; c = k; if (this.clear(x, z, ...this.at(c))) best = c; else if (n > 1) break; }
    return this.at(best);
  }
  clear(x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / this.s * 1.5); for (let i = 1; i <= n; i++) if (!this.free(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; }
}
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
