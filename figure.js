// Original toon riders in snowboard gear, flexing board, snow puck, camera.
import * as T from './three.module.min.js';
import { Trick, HALF } from './ride.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), INK = '#111111', ICE = '#22C7F2';
export const LOOKS = {
  davy: { jacket: '#1E8060', panel: '#C2A573', hood: '#C2A573', pants: '#2A2A2E', glove: '#17171A', helmet: '#CF2436', skin: '#EDBE9C', hair: '#3B271D', stubble: '#C99A7C', goatee: 1, lens: '#5B1420', frame: '#111111', strap: '#F4F1EA', neck: '#17171A', boot: '#2B2B30', zip: '#0F5B43' },
  jeremy: { jacket: '#F6F0E4', grid: 1, panel: '#F6F0E4', hood: '#F6F0E4', pants: '#24262C', glove: '#17171A', helmet: '#8B9196', splash: '#E4622B', skin: '#DDA57F', hair: '#2A1C15', stubble: '#A87A5F', lens: '#1E63E8', frame: '#111111', strap: '#111111', neck: '#222B49', boot: '#F1ECDF', zip: '#F07A1F', toggles: '#F07A1F' }
};
const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
const GRID = () => canvasTex(64, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#B9AFA0'; x.lineWidth = 5; x.strokeRect(0, 0, 64, 64); });
const ramp = (() => { const t = new T.DataTexture(new Uint8Array([140, 205, 255]), 3, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (c, o = {}) => new T.MeshToonMaterial({ color: c, gradientMap: ramp, ...o });
const line = w => { const m = new T.MeshBasicMaterial({ color: INK, side: T.BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(4)};`); }; m.customProgramCacheKey = () => 'o' + w; return m; };
const L1 = line(.0085), L2 = line(.005);
const lathe = (pts, sx = 1, sz = 1) => { const c = new T.SplineCurve(pts.map(([y, r]) => new T.Vector2(r, y))), g = new T.LatheGeometry(c.getPoints(24).map(p => new T.Vector2(Math.max(.0005, p.x), p.y)), 22); const i = g.index.array; if (pts[0][0] > pts.at(-1)[0]) for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; g.scale(sx, 1, sz); g.computeVertexNormals(); return g; };
function gfx(base, flip) { // board graphics, drawn on a canvas
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const x = c.getContext('2d'); x.fillStyle = base ? '#FFD21F' : '#111'; x.fillRect(0, 0, 1024, 192);
  x.fillStyle = base ? '#111' : '#FFD21F'; const drip = (a, b, y0, s) => { x.beginPath(); x.moveTo(a, y0); for (let i = a; i <= b; i += 32) { const h = 26 + 34 * Math.abs(Math.sin(i * .021 + s)); x.bezierCurveTo(i + 4, y0 + h, i + 24, y0 + h, i + 28, y0 + 12); x.lineTo(i + 32, y0 + 12); } x.lineTo(b, y0); x.fill(); }; drip(0, 1024, 0, 1);
  x.save(); if (flip) { x.translate(1024, 0); x.scale(-1, 1); } x.font = '900 104px Archivo, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = base ? '#111' : '#fff'; if (base) x.fillText('BUTTER LAB', 512, 118); else { x.font = '900 74px Archivo, Impact, sans-serif'; x.fillText('LAB', 512, 122); x.fillText('BUT', 170, 122); x.fillText('TER', 854, 122); } x.restore();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
class Board {
  constructor() { this.g = new T.Group(); this.NS = 56; this.NW = 6; this.top = this.sheet(toon('#ffffff')); this.bot = this.sheet(toon('#ffffff')); this.rim = this.sheet(new T.MeshBasicMaterial({ color: INK, side: T.DoubleSide }), true); this.skin(false); }
  skin(f) { for (const [m, b] of [[this.top, 0], [this.bot, 1]]) { m.material.map?.dispose(); m.material.map = gfx(b, f !== !!b); m.material.needsUpdate = true; } }
  sheet(mat, rim) { const g = new T.BufferGeometry(), nx = rim ? 1 : this.NW, n = (this.NS + 1) * (nx + 1), id = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3 * (rim ? 2 : 1)), 3)); const uv = new Float32Array(n * 2 * (rim ? 2 : 1)); for (let i = 0; i <= this.NS; i++) for (let j = 0; j <= nx; j++) { const k = i * (nx + 1) + j; uv[k * 2] = i / this.NS; uv[k * 2 + 1] = j / nx; if (i < this.NS && j < nx) { const a = k, b = k + 1, c = k + nx + 1, d = c + 1; id.push(a, c, b, b, c, d); if (rim) id.push(a + n, c + n, b + n, b + n, c + n, d + n); } } g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(id); mat.side = T.DoubleSide; const m = new T.Mesh(g, mat); m.castShadow = true; m.frustumCulled = false; this.g.add(m); return m; }
  width(s) { const a = Math.abs(s); return a < .58 ? .124 + .022 * (a / .58) ** 2 : .146 * Math.sqrt(Math.max(0, 1 - ((a - .58) / (HALF - .58)) ** 2.4)); }
  update(J) {
    const v = V(), th = .014; for (let i = 0; i <= this.NS; i++) {
      const s = -HALF + 2 * HALF * i / this.NS, l = J.line(s), a = Math.abs(s), press = J.o.ph && Math.sign(s) === Math.sign(J.o.ph) ? Math.min(1, Math.abs(J.o.ph) / 14) : 0, tip = a > .6 ? ((a - .6) / .18) ** 1.8 * .052 * (1 - .55 * press) : 0, w = this.width(s);
      for (const [m, y, o] of [[this.top, th, 0], [this.bot, 0, 0]]) for (let j = 0; j <= this.NW; j++) { v.set((j / this.NW * 2 - 1) * w, y + tip, 0).applyQuaternion(l.q).add(l.p); m.geometry.attributes.position.setXYZ(i * (this.NW + 1) + j, v.x, v.y, v.z); }
      const n = (this.NS + 1) * 2; for (const sd of [0, 1]) for (const j of [0, 1]) { const e = w + .007; v.set((sd * 2 - 1) * (j ? e : e), (j ? th + .003 : -.003) + tip, 0).applyQuaternion(l.q).add(l.p); this.rim.geometry.attributes.position.setXYZ(i * 2 + j + sd * n, v.x, v.y, v.z); }
    }
    for (const m of [this.top, this.bot, this.rim]) { m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); }
  }
}
export class Rider {
  constructor(look) {
    this.g = new T.Group(); this.parts = {}; const P = this.P = LOOKS[look];
    const reg = (z, m, c) => { m.userData.base = new T.Color(c); (this.parts[z] ||= []).push(m); return m; };
    const add = (z, geo, c, par = this.g, ol = L1) => { const m = new T.Mesh(geo, toon(c)); if (P.grid && c === P.jacket && z !== 'head') { const t = this.gt ||= GRID(); m.material.map = t.clone(); m.material.map.needsUpdate = true; m.material.map.repeat.set(z === 'core' ? 16 : 9, z === 'core' ? 5 : 5); } m.castShadow = true; if (ol) m.add(new T.Mesh(geo, ol)); par.add(m); return reg(z, m, c); };
    const at = (m, x, y, z) => (m.position.set(x, y, z), m);
    this.pelvis = add('hips', lathe([[-.14, .02], [-.12, .13], [-.03, .175], [.06, .17], [.13, .15], [.16, .001]], 1.06, .84), P.pants);
    this.waist = add('core', lathe([[-.16, .001], [-.155, .192], [-.06, .19], [.05, .172], [.15, .158], [.22, .13], [.23, .001]], 1.08, .82), P.jacket);
    this.chest = add('core', lathe([[-.05, .001], [-.04, .14], [.03, .168], [.13, .19], [.21, .185], [.26, .13], [.29, .075], [.3, .001]], 1.14, .8), P.jacket);
    this.yoke = add('shoulders', lathe([[.09, .001], [.1, .19], [.15, .197], [.215, .19], [.262, .135], [.3, .08], [.305, .001]], 1.15, .815), P.panel);
    this.hood = add('core', (() => { const g = new T.TorusGeometry(.098, .052, 10, 22); g.rotateX(Math.PI / 2 - .5); g.scale(1.12, .95, 1.02); return g; })(), P.hood); this.collar = add('core', (() => { const g = new T.CylinderGeometry(.082, .098, .1, 18); return g; })(), P.neck);
    this.zip = new T.Group(); this.g.add(this.zip); { const zp = new T.CapsuleGeometry(.009, .3, 4, 8); at(add('core', zp, P.zip, this.zip, null), 0, .09, .148); if (P.toggles) for (const x of [-1, 1]) { const tg = new T.CapsuleGeometry(.013, .03, 4, 8); const m = at(add('core', tg, P.toggles, this.zip, L2), x * .075, .245, .118); m.rotation.z = x * .9; } }
    this.head = new T.Group(); this.g.add(this.head); const H = (geo, c, x = 0, y = 0, z = 0, ol = L2) => at(add('head', geo, c, this.head, ol), x, y, z), two = m => { m.material.side = T.DoubleSide; return m; };
    const sk = new T.SphereGeometry(.125, 30, 24), sp = sk.attributes.position; for (let i = 0; i < sp.count; i++) { const y = sp.getY(i), d = Math.max(0, -y / .125); sp.setXYZ(i, sp.getX(i) * .88 * (1 - .16 * d * d), y * 1.12, sp.getZ(i) * .94 + .012 * d); } sk.computeVertexNormals(); H(sk, P.skin, 0, 0, 0, L1);
    const hg = new T.SphereGeometry(.15, 32, 20, 0, Math.PI * 2, 0, 1.62); hg.scale(.94, 1.1, 1.02); const hm = H(hg, P.splash ? '#ffffff' : P.helmet, 0, .02, -.012, L1); hm.rotation.x = -.2;
    if (P.splash) hm.material.map = canvasTex(256, 128, x => { x.fillStyle = P.helmet; x.fillRect(0, 0, 256, 128); x.fillStyle = P.splash; for (const [a, b, r] of [[40, 70, 26], [66, 84, 18], [24, 92, 16], [170, 66, 24], [196, 88, 18], [150, 90, 14]]) { x.beginPath(); for (let k = 0; k < 9; k++) { const q = k / 9 * 6.28, d = r * (k % 2 ? 1.15 : .6); x.lineTo(a + Math.cos(q) * d, b + Math.sin(q) * d * .8); } x.fill(); } });
    for (const x of [-1, 1]) { const ear = new T.SphereGeometry(.05, 14, 12); ear.scale(.42, 1.35, .95); H(ear, '#1A1A1D', x * .117, -.032, -.012); }
    const band = new T.CylinderGeometry(.153, .153, .03, 28, 1, true, 1.0, Math.PI * 2 - 2.0); band.scale(.95, 1, 1.02); two(H(band, P.strap, 0, .03, -.01, null));
    const fr = new T.CylinderGeometry(.139, .136, .098, 26, 1, true, -1.16, 2.32); fr.scale(.94, 1, 1); two(H(fr, P.frame, 0, .012, .006, null)); const vis = new T.CylinderGeometry(.1445, .1415, .074, 26, 1, true, -1.04, 2.08); vis.scale(.94, 1, 1); const vm = two(H(vis, P.lens, 0, .013, .006, null)); vm.material.map = canvasTex(128, 64, x => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(1, P.grid ? '#6ffff0' : '#ffb0b0'); x.fillStyle = g; x.fillRect(0, 0, 128, 64); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.moveTo(20, 0); x.lineTo(44, 0); x.lineTo(24, 64); x.lineTo(0, 64); x.fill(); }); if (!P.grid) vm.material.emissive = new T.Color('#3a0d14'); else vm.material.emissive = new T.Color('#0b2f7a');
    const nose = new T.SphereGeometry(.021, 12, 10); nose.scale(.9, 1.15, 1.15); H(nose, P.skin, 0, -.046, .126);
    const st = new T.SphereGeometry(.1255, 28, 16, 0, Math.PI * 2, 1.98, 1.0); st.scale(.885, 1.125, .965); H(st, P.stubble, 0, -.001, .0085, null);
    for (const x of [-1, 1]) { const mo = new T.CapsuleGeometry(.0115, .034, 4, 10); const m = H(mo, P.hair, x * .021, -.077, .118, null); m.rotation.z = x * (Math.PI / 2 - .35); m.rotation.y = x * .3; }
    if (P.goatee) { const go = new T.SphereGeometry(.026, 14, 12); go.scale(1, 1.05, .6); H(go, P.hair, 0, -.124, .101, null); } else { const sm = new T.CapsuleGeometry(.0075, .034, 4, 8); sm.rotateZ(Math.PI / 2); H(sm, '#ffffff', 0, -.093, .1185, null); }
    for (const s of ['L', 'R']) {
      const o = this[s] = {}, leg = s === 'L' ? 'front leg' : 'back leg';
      o.sho = add('shoulders', new T.SphereGeometry(.082, 18, 14), P.panel); o.up = add('arms', lathe([[.03, .001], [.02, .074], [-.08, .076], [-.2, .068], [-.31, .062], [-.32, .001]]), P.jacket);
      o.fo = add('arms', lathe([[.045, .001], [.035, .06], [-.05, .066], [-.16, .06], [-.215, .056], [-.222, .001]]), P.jacket); o.hand = new T.Group(); this.g.add(o.hand);
      const ha = new T.SphereGeometry(.056, 14, 12); ha.scale(.85, 1.25, .7); at(add('arms', ha, P.glove, o.hand), 0, -.055, 0); const cu = new T.CylinderGeometry(.052, .046, .05, 14); at(add('arms', cu, P.glove, o.hand), 0, -.005, 0); const th = new T.CapsuleGeometry(.017, .032, 4, 8); at(add('arms', th, P.glove, o.hand, L2), 0, -.04, .05).rotation.x = -.6;
      o.th = add(leg, lathe([[.05, .001], [.045, .1], [-.05, .116], [-.2, .106], [-.36, .095], [-.46, .09], [-.475, .001]]), P.pants); o.kn = add(leg, new T.SphereGeometry(.0915, 16, 14), P.pants);
      o.shin = add(leg, lathe([[.05, .001], [.04, .088], [-.08, .098], [-.22, .1], [-.345, .108], [-.365, .1], [-.37, .001]]), P.pants);
      o.foot = new T.Group(); this.g.add(o.foot); const F = (geo, c, x, y, z, ol = L2) => at(add(leg, geo, c, o.foot, ol), x, y, z);
      const bt = new T.CapsuleGeometry(.062, .15, 6, 16); bt.rotateX(Math.PI / 2); bt.scale(.95, .95, 1); F(bt, P.boot, 0, .066, .035, L1); const sh = new T.CylinderGeometry(.068, .064, .17, 16); F(sh, P.boot, 0, .14, -.03, L1).rotation.x = -.08;
      const pl = new T.BoxGeometry(.15, .022, .25); F(pl, '#111', 0, .023, .01); const hb = new T.CylinderGeometry(.088, .078, .2, 18, 1, true, Math.PI * .62, Math.PI * .76); F(hb, '#FFD21F', 0, .14, -.02, null).material.side = T.DoubleSide;
      for (const [y, z] of [[.1, .055], [.055, .11]]) { const st = new T.TorusGeometry(.07, .013, 8, 18, Math.PI); st.scale(1, y > .08 ? 1 : .8, 1.6); F(st, '#111', 0, y - .015, z, null).rotation.x = -.35; }
    }
    this.board = new Board(); this.g.add(this.board.g);
  }
  highlight(z) { const ice = new T.Color(ICE); for (const [n, ms] of Object.entries(this.parts)) for (const m of ms) { m.material.color.copy(m.userData.base); if (z === n || (z === 'legs' && /leg/.test(n))) m.material.color.lerp(ice, .82); } }
  apply(J) {
    const seg = (m, a, b, front) => { const y = a.clone().sub(b).normalize(), z = front.clone().addScaledVector(y, -front.dot(y)); if (z.lengthSq() < 1e-6) z.set(0, 0, 1).addScaledVector(y, -y.z); z.normalize(); m.position.copy(a); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z), y, z)); };
    this.pelvis.position.copy(J.pel); this.pelvis.quaternion.copy(J.q0); this.waist.position.copy(J.lum); this.waist.quaternion.copy(J.q1); for (const m of [this.chest, this.yoke]) { m.position.copy(J.che); m.quaternion.copy(J.q2); }
    this.hood.position.copy(V(0, .275, -.035).applyQuaternion(J.q2).add(J.che)); this.hood.quaternion.copy(J.q2); this.collar.position.copy(V(0, .315, .012).applyQuaternion(J.q2).add(J.che)); this.collar.quaternion.copy(J.q2); this.zip.position.copy(J.che); this.zip.quaternion.copy(J.q2); this.head.position.copy(V(0, .2, .02).applyQuaternion(J.q3).add(J.sho)); this.head.quaternion.copy(J.q3);
    for (const s of ['L', 'R']) { const o = this[s], j = J[s], fr = j.leg.pole; seg(o.th, j.hip, j.leg.mid, fr); o.kn.position.copy(j.leg.mid); seg(o.shin, j.leg.mid, j.leg.end, fr); o.foot.position.copy(j.foot.p).add(V(0, .014, 0).applyQuaternion(j.foot.q)); o.foot.quaternion.copy(j.foot.q); const ef = j.arm.pole.clone().negate(); o.sho.position.copy(j.sh); seg(o.up, j.sh, j.arm.mid, ef); seg(o.fo, j.arm.mid, j.arm.end, ef); seg(o.hand, j.arm.end, j.arm.end.clone().add(j.arm.end.clone().sub(j.arm.mid)), ef); }
    this.board.update(J);
  }
}
function snow() { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#E3EAEE'; for (let i = 0; i < 512; i += 16) x.fillRect(i, 0, 5, 512); x.fillStyle = '#FFD21F'; x.beginPath(); x.moveTo(256, 70); x.lineTo(306, 130); x.lineTo(274, 130); x.lineTo(274, 200); x.lineTo(238, 200); x.lineTo(238, 130); x.lineTo(206, 130); x.fill(); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(2, 2); return t; }
export const VIEWS = { Side: [-90, .13], Downhill: [-14, .16], Behind: [118, .2], Top: [-90, 1.25] };
export class Viewer {
  constructor(o = {}) {
    this.canvas = document.createElement('canvas'); this.r = new T.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!o.keep }); this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.r.shadowMap.enabled = true; this.r.toneMapping = T.NoToneMapping;
    this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(26, 1, .1, 40); this.s.add(new T.HemisphereLight('#ffffff', '#d8d2c0', 1.7)); const sun = new T.DirectionalLight('#ffffff', 2.2); sun.position.set(-2.4, 4.5, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.001; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -2 }); this.s.add(sun);
    this.W = new T.Group(); this.s.add(this.W); this.tex = snow(); const R = 1.55, top = new T.Mesh(new T.CircleGeometry(R, 72), new T.MeshToonMaterial({ map: this.tex, gradientMap: ramp })); top.rotation.x = -Math.PI / 2; top.rotation.z = Math.PI; top.receiveShadow = true; top.position.y = -.004; this.W.add(top); const sd = new T.Mesh(new T.CylinderGeometry(R, R * .93, .16, 72, 1, true), new T.MeshToonMaterial({ color: '#BFD6E0', gradientMap: ramp })); sd.position.y = -.084; this.W.add(sd); const rg = new T.Mesh(new T.CylinderGeometry(R + .02, R * .93 + .02, .19, 72), new T.MeshBasicMaterial({ color: INK, side: T.BackSide })); rg.position.y = -.09; this.W.add(rg); this.puck = [top, sd, rg];
    this.time = 0; this.speed = 1; this.playing = true; this.loop = null; this.yaw = -90; this.pitch = .13; this.dist = 0; this.drag(); this.tick = this.tick.bind(this); this.ro = new ResizeObserver(() => this.size()); this.riders = {};
  }
  drag() { let on = null; const c = this.canvas; c.style.touchAction = 'pan-y'; c.addEventListener('pointerdown', e => { on = [e.clientX, e.clientY, this.yaw, this.pitch]; try { c.setPointerCapture(e.pointerId); } catch {} }); c.addEventListener('pointermove', e => { if (!on) return; this.goal = null; this.yaw = on[2] - (e.clientX - on[0]) * .5 * (this.goofy ? -1 : 1); this.pitch = Math.min(1.4, Math.max(.03, on[3] + (e.clientY - on[1]) * .006)); this.onview?.(null); this.draw(); }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => on = null); }
  rider(look, goofy) { const k = look; if (this.fig) this.W.remove(this.fig.g); this.fig = this.riders[k] ||= new Rider(look); this.W.add(this.fig.g); this.goofy = !!goofy; this.W.scale.x = goofy ? -1 : 1; this.fig.board.skin(!!goofy); this.draw(); }
  load(tr) { this.clip = new Trick(tr); this.tr = tr; this.time = 0; this.loop = null; this.draw(); }
  view(n, now) { const g = VIEWS[n]; this.goal = g; if (now) { [this.yaw, this.pitch] = g; this.goal = null; } this.onview?.(n); this.draw(); }
  mount(el) { el.prepend(this.canvas); this.ro.disconnect(); this.ro.observe(el); this.el = el; this.size(); this.start(); }
  size() { const w = this.canvas.parentElement && (this.canvas.offsetWidth || this.el.clientWidth), h = w && (this.canvas.offsetHeight || this.el.clientHeight); if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.draw(); }
  start() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } } stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  tick(n) {
    if (!this.canvas.isConnected) { this.raf = 0; return; } const dt = Math.min(.1, (n - this.last) / 1000); this.last = n;
    if (this.goal) { const d = ((this.goal[0] - this.yaw + 540) % 360) - 180; this.yaw += d * Math.min(1, dt * 8); this.pitch += (this.goal[1] - this.pitch) * Math.min(1, dt * 8); if (Math.abs(d) < .3 && Math.abs(this.goal[1] - this.pitch) < .005) this.goal = null; }
    if (this.playing && this.clip) { const [a, b] = this.loop || [0, this.clip.len], hold = .7; this.time += dt * this.speed; if (this.time > b + hold * this.speed) this.time = a; if (this.time < a) this.time = a; }
    if (this.playing || this.goal) this.draw(); this.raf = requestAnimationFrame(this.tick);
  }
  draw() {
    if (!this.clip || !this.fig) return; const t = Math.min(this.time, this.loop ? this.loop[1] : this.clip.len), J = this.J = this.clip.at(t); this.fig.apply(J); this.tex.offset.y = -((t * (this.tr.v ?? 1.6)) / 1.55) % 1; this.onframe?.(J.o, t);
    const a = this.yaw * Math.PI / 180, sx = this.goofy ? -1 : 1, dir = V(Math.sin(a) * Math.cos(this.pitch) * sx, Math.sin(this.pitch), Math.cos(a) * Math.cos(this.pitch)), up = (this.tr.up || 0) * 1.6, c = V(0, .74 + up * .5, 0), k = Math.tan(this.cam.fov * Math.PI / 360), hh = .93 + up * .5 + .2 * Math.sin(this.pitch), d = Math.max(hh / k, 1.08 / (k * this.cam.aspect)) + .3;
    this.cam.position.copy(c).addScaledVector(dir, d); this.cam.lookAt(c); this.r.render(this.s, this.cam);
  }
}
