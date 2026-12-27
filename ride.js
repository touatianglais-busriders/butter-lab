// Snowboard motion: a trick is a list of keys; every channel is interpolated, then turned into joints and a bent board.
// Board frame: +z nose, -x toe side, +y up. Regular rider. Goofy is an exact mirror of the whole scene.
import * as T from './three.module.min.js';
import { solve } from './rig.js';
const D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const HALF = .78, FOOT = .26, ANK = .115;
export const BASE = { yaw: 0, ph: 0, ct: .46, edge: 0, air: 0, hy: .83, hz: 0, hx: 0, hip: 8, sh: 8, fb: 14, sb: 0, look: 82, lt: 4, fh: [.43, -.27, .13], bh: [-.43, -.27, .13], hw: 0, w: 50 };
// Monotone cubic interpolation: no overshoot, so the board never dips through the snow between two keys.
function track(ts, vs) {
  const n = ts.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (vs[i + 1] - vs[i]) / (ts[i + 1] - ts[i]);
  m[0] = m[n - 1] = 0; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return t => { if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1]; let i = 0; while (t > ts[i + 1]) i++; const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * vs[i + 1] + (u3 - u2) * h * m[i + 1]; };
}
export function board(ph, ct) { // centre line of the flexed board: s along the board -> { z, y, a }
  const up = Math.abs(ph) * D, sg = ph < 0 ? -1 : 1, N = 64, P = [], fl = .6, c = ct;
  const ang = d => up * Math.min(1, d / fl) * (d < fl ? (1 + .0 * d) : 1); const h = (c + HALF) / N; let z = c, y = 0; P.push([c, z, y, 0]);
  for (let i = 1; i <= N; i++) { const a = ang((i - .5) * h); z -= Math.cos(a) * h; y += Math.sin(a) * h; P.push([c - i * h, z, y, ang(i * h)]); }
  return s => { const q = s * sg; let r; if (q >= c) r = [q, 0, 0]; else { const f = (c - q) / h, i = Math.min(N - 1, Math.floor(f)), u = f - i, A = P[i], B = P[i + 1]; r = [A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, A[3] + (B[3] - A[3]) * u]; } return { z: r[0] * sg, y: r[1], a: r[2] * sg }; }; // a > 0: slopes up toward the tail
}
export class Trick {
  constructor(tr) {
    this.tr = tr; let last = { ...BASE }; this.K = tr.k.map(([t, o = {}]) => { last = { ...last, ...(o === 'ride' ? { ...BASE, yaw: last.yaw } : o) }; return { t, ...last }; });
    this.len = tr.k.at(-1)[0]; this.ch = {}; const ts = this.K.map(k => k.t);
    for (const c of Object.keys(BASE)) this.ch[c] = Array.isArray(BASE[c]) ? [0, 1, 2].map(i => track(ts, this.K.map(k => k[c][i]))) : track(ts, this.K.map(k => k[c]));
    this.bad = null;
  }
  par(t) { const o = {}; for (const [c, f] of Object.entries(this.ch)) o[c] = Array.isArray(f) ? f.map(g => g(t)) : f(t); if (this.bad) { const e = this.bad.env ? this.bad.env(t, this) : Math.min(1, Math.abs(o.ph) / 10 + Math.abs(o.sh - 8) / 60); for (const [c, d] of Object.entries(this.bad.add || {})) o[c] = Array.isArray(d) ? o[c].map((x, i) => x + d[i] * e) : o[c] + d * e; for (const [c, m] of Object.entries(this.bad.mul || {})) o[c] = o[c] * (1 + (m - 1) * e); } return o; }
  at(t) { return place(this.par(Math.max(0, Math.min(this.len, t)))); }
}
export function place(o) {
  const C = board(o.ph, o.ct), Y = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), o.yaw * D), R = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), o.edge * D), toe = V(-1, 0, 0);
  const lift = .148 * Math.sin(Math.abs(o.edge) * D), piv = o.hz * .9; // the rider's mass stays on the line of travel, the board swings around it
  const W = v => v.applyQuaternion(R).add(V(0, lift + o.air, 0)).add(V(0, 0, -piv)).applyQuaternion(Y);
  const line = s => { const c = C(s); return { p: W(V(0, c.y, c.z)), q: Y.clone().multiply(R).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), c.a * D * (180 / Math.PI))) }; };
  const wb = v => v.add(V(0, 0, -piv)).applyQuaternion(Y), mid = C(0);
  const feet = {}; for (const [k, s, duck] of [['L', FOOT, 15], ['R', -FOOT, -12]]) { const l = line(s), up = V(0, 1, 0).applyQuaternion(l.q); feet[k] = { p: l.p, q: l.q.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), (-90 + duck) * D)), a: l.p.clone().addScaledVector(up, ANK + .012) }; }
  const rot = o.yaw - 90, pel = wb(V(-.02 - o.hx, o.hy + mid.y * .5 + o.air + lift, o.hz));
  const qy = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), (rot + o.hip) * D);
  const q0 = qy.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(o.fb * .45 * D, 0, -o.sb * .5 * D, 'YXZ')));
  const nk = Math.max(-88, Math.min(88, o.look - o.sh)), P = { p: pel.toArray(), q: q0, s: [o.fb * .55, -o.sb * .5, o.sh - o.hip], n: [o.lt - o.fb * .75, 0, nk] };
  const inv = (h, sx) => { if (o.hw <= 0) return { hand: h, world: 0 }; return null; };
  for (const [k, h, sx] of [['L', o.fh, 1], ['R', o.bh, -1]]) {
    const f = V(0, 0, 1).applyQuaternion(feet[k].q), S = P[k] = { F: { a: feet[k].a, yaw: 0, pitch: 0, roll: 0 }, knee: f.clone().add(V(0, .15, 0)).toArray(), elbow: [sx * .5, -.6, -.7], flat: 0, ...(inv(h, sx) || {}) };
    if (o.hw > 0) { const j = solve({ ...P, L: { F: { a: feet.L.a, yaw: 0, pitch: 0 }, hand: o.fh, world: 0 }, R: { F: { a: feet.R.a, yaw: 0, pitch: 0 }, hand: o.bh, world: 0 } }), loc = V(...h).applyQuaternion(j.q2).add(j.sho), g = wb(V(sx * .23, .055, 1.16)); S.hand = loc.lerp(g, o.hw).toArray(); S.world = 1; S.flat = o.hw > .9 ? 1 : 0; }
  }
  const J = solve(P); for (const k of ['L', 'R']) { J[k].foot = { a: feet[k].a, p: feet[k].p, q: feet[k].q }; } J.o = o; J.line = line; return J;
}
