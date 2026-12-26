// Tiny array-vector helpers shared by the simulation (no Three.js, so it also runs in Node tests).
export const v3 = (o) => [o.x, o.y, o.z];
export const xyz = (a) => ({ x: a[0], y: a[1], z: a[2] });
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const approach = (x, target, step) => (x < target ? Math.min(target, x + step) : Math.max(target, x - step));
export const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qconj = (q) => [-q[0], -q[1], -q[2], q[3]];
export const qaxis = (ax, ang) => { const s = Math.sin(ang / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(ang / 2)]; };
export const qrot = (q, v) => {
  const t = mul(cross(q, v), 2);
  return add(add(v, mul(t, q[3])), cross(q, t));
};
/** Rotation taking unit vector a to unit vector b. */
export const qfromto = (a, b) => {
  const c = cross(a, b), w = 1 + dot(a, b), l = Math.hypot(c[0], c[1], c[2], w) || 1;
  return [c[0] / l, c[1] / l, c[2] / l, w / l];
};
export const q4 = (o) => [o.x, o.y, o.z, o.w];
export const qobj = (q) => ({ x: q[0], y: q[1], z: q[2], w: q[3] });
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
