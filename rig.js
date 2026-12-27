// Squelette articulé : une pose décrit le bassin, le dos et les points d'appui ;
// les coudes et genoux sont résolus par cinématique inverse (IK à deux segments).
import * as T from './three.module.min.js';
const D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const DIM = { thigh: .44, shin: .43, upper: .29, fore: .26, hipX: .095, hipY: -.06, shX: .172, shY: -.02, lum: .08, waist: .14, chest: .26 };
const E = (a = [0, 0, 0]) => { // rotation x, y, z + 4e valeur : roulis autour de l'axe du corps
  const q = new T.Quaternion().setFromEuler(new T.Euler((a[0] || 0) * D, (a[1] || 0) * D, (a[2] || 0) * D, 'YXZ'));
  return a[3] ? q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a[3] * D)) : q;
};
const flip = a => a && [-a[0], ...a.slice(1)];
const flipFoot = f => f && (f.m === 'a' ? { m: 'a', v: [-f.v[0], f.v[1], f.v[2], -(f.v[3] || 0), f.v[4] || 0, -(f.v[5] || 0)] } : { m: 'f', v: [-f.v[0], f.v[1], -(f.v[2] || 0), f.v[3] || 0, f.v[4] || 0] });

// Forme courte (voir exercises.js) -> pose complète gauche/droite.
export function pose(o) {
  if (o.L) return o;
  const foot = (s) => {
    if (o['a' + s]) return { m: 'a', v: o['a' + s] };
    if (o['f' + s]) return { m: 'f', v: o['f' + s] };
    const b = o.a ? { m: 'a', v: o.a } : { m: 'f', v: o.f || [.11, 0, 8] };
    return s === 'L' ? b : flipFoot(b);
  };
  const side = s => {
    const g = k => o[k + s] || (o[k] ? (s === 'L' ? o[k] : flip(o[k])) : null);
    const world = o['h' + s] ? (o['w' + s] ?? o.w ?? 0) : (o.w ?? 0);
    return { foot: foot(s), knee: g('k'), hand: g('h') || (s === 'L' ? [.25, -.54, .05] : [-.25, -.54, .05]), world: o['h' + s] || o.h ? world : 0, elbow: g('e'), flat: o['hf' + s] ?? o.hf ?? 0 };
  };
  return { p: o.p || [0, .99, 0], r: o.r || [0, 0, 0], s: o.s || [0, 0, 0], n: o.n || [0, 0, 0], L: side('L'), R: side('R') };
}
export function mirror(o) {
  const P = pose(o), m = x => ({ foot: flipFoot(x.foot), knee: flip(x.knee), hand: flip(x.hand), world: x.world, elbow: flip(x.elbow), flat: x.flat });
  const r = a => [a[0], -(a[1] || 0), -(a[2] || 0), -(a[3] || 0)];
  return { p: [-P.p[0], P.p[1], P.p[2]], r: r(P.r), s: r(P.s), n: r(P.n), L: m(P.R), R: m(P.L) };
}
function trunk(P) {
  const pel = V(...P.p), q0 = P.q || E(P.r), half = [P.s[0] / 2, P.s[2] / 2, P.s[1] / 2];
  const lum = V(0, DIM.lum, 0).applyQuaternion(q0).add(pel), q1 = q0.clone().multiply(E(half));
  const che = V(0, DIM.waist, 0).applyQuaternion(q1).add(lum), q2 = q1.clone().multiply(E(half));
  const sho = V(0, DIM.chest, 0).applyQuaternion(q2).add(che);
  const q3 = q2.clone().multiply(E([P.n[0], P.n[2], P.n[1]]));
  const head = V(0, .215, .025).applyQuaternion(q3).add(sho);
  return { pel, q0, lum, q1, che, q2, sho, q3, head };
}
function footWorld(f) {
  if (f.m === 'a') return { a: V(f.v[0], f.v[1], f.v[2]), yaw: f.v[3] || 0, pitch: f.v[4] || 0, roll: f.v[5] || 0 };
  const [x, z, yaw = 0, pitch = 0, lift = 0] = f.v, y = yaw * D;
  const ball = V(x + Math.sin(y) * .13, .02 + lift, z + Math.cos(y) * .13);
  return { a: V(0, .06, -.13).applyQuaternion(E([pitch, yaw, 0])).add(ball), yaw, pitch, roll: 0 };
}
const unit = v => v.lengthSq() < 1e-9 ? v : v.normalize();
function ik(a, target, l1, l2, pole) {
  const d = target.clone().sub(a); let len = d.length(); const max = l1 + l2 - .0005, miss = Math.max(0, len - max);
  len = Math.min(Math.max(len, .12), max); const u = unit(d);
  let p = pole.clone().addScaledVector(u, -pole.dot(u));
  if (p.lengthSq() < 1e-6) p = V(0, 1, 0).addScaledVector(u, -u.y);
  unit(p);
  const c = (l1 * l1 + len * len - l2 * l2) / (2 * l1 * len), s = Math.sqrt(Math.max(0, 1 - c * c));
  return { mid: a.clone().addScaledVector(u, l1 * c).addScaledVector(p, l1 * s), end: a.clone().addScaledVector(u, len), pole: p, miss };
}
const p0 = (k, u) => unit(k.clone().addScaledVector(u, -k.dot(u)));
// Pose interpolée -> positions de toutes les articulations.
export function solve(P) {
  const t = trunk(P), out = { ...t, miss: 0 };
  for (const [s, sx] of [['L', 1], ['R', -1]]) {
    const S = P[s], hip = V(sx * DIM.hipX, DIM.hipY, 0).applyQuaternion(t.q0).add(t.pel);
    const F = S.F || footWorld(S.foot), y = F.yaw * D;
    const kp = S.knee ? V(...S.knee) : V(Math.sin(y), .05, Math.cos(y));
    let leg = ik(hip, F.a, DIM.thigh, DIM.shin, unit(kp));
    if (leg.mid.y < .046) { // un genou ne traverse jamais le sol : il s'ouvre vers l'extérieur
      const u = unit(leg.end.clone().sub(hip)), q = u.clone().cross(leg.pole); if (q.x * sx < 0) q.negate();
      for (let a = 4; a <= 100 && leg.mid.y < .046; a += 4) leg = ik(hip, F.a, DIM.thigh, DIM.shin, q.clone().multiplyScalar(Math.sin(a * D)).addScaledVector(p0(kp, u), Math.cos(a * D)));
    }
    const sh = V(sx * DIM.shX, DIM.shY, 0).applyQuaternion(t.q2).add(t.sho);
    const ht = S.world ? V(...S.hand) : V(...S.hand).applyQuaternion(t.q2).add(t.sho);
    const ep = S.elbow ? V(...S.elbow) : V(sx * .35, -.35, -1);
    ep.applyQuaternion(t.q2);
    const arm = ik(sh, ht, DIM.upper, DIM.fore, unit(ep));
    out[s] = { hip, leg, foot: { a: leg.end, q: E([F.pitch, F.yaw, F.roll || 0]) }, sh, arm, flat: S.flat };
    out.miss = Math.max(out.miss, leg.miss, arm.miss);
  }
  return out;
}
const mix = (a, b, t) => a.map((v, i) => v + ((b[i] || 0) - v) * t);
export function blend(A, B, t) {
  const o = { p: mix(A.p, B.p, t), q: E(A.r).slerp(E(B.r), t), s: mix(A.s, B.s, t), n: mix(A.n, B.n, t) };
  for (const [s, sx] of [['L', 1], ['R', -1]]) {
    const a = A[s], b = B[s]; let F;
    if (a.foot.m === b.foot.m) F = footWorld({ m: a.foot.m, v: mix([...a.foot.v, 0, 0, 0, 0].slice(0, 6), [...b.foot.v, 0, 0, 0, 0].slice(0, 6), t) });
    else { const x = footWorld(a.foot), y = footWorld(b.foot); F = { a: x.a.lerp(y.a, t), yaw: x.yaw + (y.yaw - x.yaw) * t, pitch: x.pitch + (y.pitch - x.pitch) * t, roll: x.roll + (y.roll - x.roll) * t }; }
    let hand, world;
    if (!!a.world === !!b.world) { hand = mix(a.hand, b.hand, t); world = a.world; }
    else { // repères différents : on interpole dans le repère du buste
      const loc = (P, S) => { if (!S.world) return S.hand; const k = trunk(P); return V(...S.hand).sub(k.sho).applyQuaternion(k.q2.clone().invert()).toArray(); };
      hand = mix(loc(A, a), loc(B, b), t); world = 0;
    }
    const pole = (k, d) => (a[k] || b[k]) ? mix(a[k] || d, b[k] || d, t) : null;
    const yw = F.yaw * D;
    o[s] = { F, hand, world, knee: pole('knee', [Math.sin(yw), .05, Math.cos(yw)]), elbow: pole('elbow', [sx * .35, -.35, -1]), flat: a.flat + (b.flat - a.flat) * t };
  }
  return o;
}
// Animation : liste de [pose, durée du mouvement vers la suivante, tenue].
export class Clip {
  constructor(ex, mir = false) {
    this.k = ex.k.map(([p, move = 1, hold = 0]) => ({ P: mir ? mirror(p) : pose(p), move, hold }));
    this.lin = !!ex.lin; this.len = this.k.reduce((s, k) => s + k.move + k.hold, 0);
    this.end = ex.end ?? Math.min(1, this.k.length - 1);
  }
  timeOf(i) { let t = 0; for (let j = 0; j < i; j++) t += this.k[j].hold + this.k[j].move; return t + Math.min(.01, this.k[i].hold); }
  at(time) {
    if (this.k.length === 1) return solve(blend(this.k[0].P, this.k[0].P, 0));
    let t = ((time % this.len) + this.len) % this.len;
    for (let i = 0; i < this.k.length; i++) {
      const k = this.k[i], n = this.k[(i + 1) % this.k.length];
      if (t < k.hold) return solve(blend(k.P, k.P, 0)); t -= k.hold;
      if (t < k.move) { const u = t / k.move; return solve(blend(k.P, n.P, this.lin ? u : u * u * (3 - 2 * u))); } t -= k.move;
    }
    return solve(blend(this.k[0].P, this.k[0].P, 0));
  }
}
