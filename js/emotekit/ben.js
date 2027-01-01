// BEN's emotes (group B emote overhaul, 2.31.314): NEW HAIRLINE, MY BACK, TO TURKEY!, HAIR IN THE WIND.
// Fresh back from his hair transplant in Istanbul (the running joke). Every prop is built once for the whole game
// (kitb.js once/geo/tex: shared shapes, materials and pictures), so a room full of Bens costs a few scene nodes each;
// the Turkish Airlines plane in TO TURKEY! was the heaviest emote prop in the game (about 1MB of pictures per body).
// All motion is worked out from t alone (multiplayer: everyone plays it from the emote's id and start).
import * as THREE from 'three';
import * as K from './kitb.js';
import { part, merge } from '../geo.js';
import * as W from './footwork.js';
import { hands, feet, shape, spring, bump, REST, SPLAY, FIST, POINT } from './act.js';
const { ramp, lin, ss, pulse, mixv, lerp, clamp01, outBack, hash, X, Y } = K;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _e = new THREE.Euler();

// ---------------------------------------------------------------- his head, as his own model has it (hair and all)
// A point on his head: th round from the front (+ to his left), ph up from the middle of his head (his hairline ~0.5
// at the front). An egg shape (HD: per 1.68m, from the head's centre, in its own frame) plus how far his hair stands
// out from it there (measured once per model off its own shape, like kitb.js faceOf: his quiff is 2cm proud at the front)
const HD = { rx: 0.089, ry: 0.117, rzF: 0.118, rzB: 0.105 }, HT = 24, HPN = 16, PHA = -0.1, PHB = Math.PI / 2, _heads = new Map(), _byGeo = new WeakMap();
const FLAT = { key: '', ex: () => 0, k: 1, y: 0, z: 0 };
function headOf(em) {
  const r = em.c.rag, g = r && r.mesh && r.mesh.geometry; if (!g) return FLAT; let h = _byGeo.get(g); if (h) return h;
  const hd = r.parts && r.parts.head && r.parts.head.def, P = g.attributes && g.attributes.position; if (!P || !hd || !P.count) return FLAT;
  const key = P.count + '_' + P.getX(0).toFixed(4) + '_' + P.getY(P.count >> 1).toFixed(4);      // (the model, not this body's copy of it: every Ben shares one)
  h = _heads.get(key); if (h) { _byGeo.set(g, h); return h; }
  // where his head really is, and how big: from its own top, back and brow (the joint it's hung on isn't always in the middle of it)
  const E = new Float32Array(HT * HPN).fill(NaN), c0 = hd.center, k0 = (r.height || 1.68) / 1.68; let top = -9, back = 9, brow = -9;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) - c0.x, y = P.getY(i) - c0.y, z = P.getZ(i) - c0.z; if (y < -0.03 || x * x + y * y + z * z > 0.045) continue; top = Math.max(top, y); if (y < 0.08) back = Math.min(back, z); if (Math.abs(x) < 0.015 && Math.abs(y - 0.04) < 0.008) brow = Math.max(brow, z); }
  const off = top > 0 && brow > back ? (brow - back) / 0.2104 / k0 : 1, kk = Math.abs(off - 1) < 0.03 || off < 0.8 || off > 1.25 ? 1 : off, k = k0 * kk, near0 = (v) => Math.abs(v) < 0.004 ? 0 : v, oy = top > 0 ? near0(top - 0.1167 * k) : 0, oz = top > 0 ? near0(back + 0.1125 * k) : 0, c = { x: c0.x, y: c0.y + oy, z: c0.z + oz };
  for (let i = 0; i < P.count; i++) { const dx = (P.getX(i) - c.x) / k, dy = (P.getY(i) - c.y) / k, dz = (P.getZ(i) - c.z) / k; if (dy < -0.03 || dx * dx + dy * dy + dz * dz > 0.0289) continue;
    const ux = dx / HD.rx, uy = dy / HD.ry, uz = dz / (dz > 0 ? HD.rzF : HD.rzB), rho = Math.hypot(ux, uy, uz); if (rho < 0.6) continue;      // (well inside: the backs of the eyes, the mouth)
    const ti = ((Math.round(Math.atan2(ux, uz) / (2 * Math.PI) * HT) % HT) + HT) % HT, pi = Math.round((Math.asin(uy / rho) - PHA) / (PHB - PHA) * (HPN - 1)); if (pi < 0 || pi >= HPN) continue;
    const ex = (rho - 1) * Math.hypot(dx, dy, dz) / rho, j = ti * HPN + pi; if (!(E[j] >= ex)) E[j] = ex; }
  for (let pass = 0; pass < 6; pass++) for (let i = 0; i < HT; i++) for (let j = 0; j < HPN; j++) { if (!isNaN(E[i * HPN + j])) continue; let m = NaN;      // (gaps: from their neighbours)
    for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) { if (b < 0 || b >= HPN) continue; const v = E[((a + HT) % HT) * HPN + b]; if (!isNaN(v) && !(m >= v)) m = v; } if (!isNaN(m)) E[i * HPN + j] = m; }
  const D = new Float32Array(HT * HPN); for (let i = 0; i < HT; i++) for (let j = 0; j < HPN; j++) D[i * HPN + j] = Math.max(...[i - 1, i, i + 1].map(a => E[((a + HT) % HT) * HPN + j]).map(v => isNaN(v) ? 0 : v));      // (the outside of it, round the way)
  h = { key, k: kk, y: oy / k0, z: oz / k0, ex: (th, ph) => { let x = th / (2 * Math.PI) * HT; x = ((x % HT) + HT) % HT; const i0 = Math.floor(x) % HT, fx = x - Math.floor(x), i1 = (i0 + 1) % HT;
    const y = Math.max(0, Math.min(HPN - 1.0001, (ph - PHA) / (PHB - PHA) * (HPN - 1))), j0 = Math.floor(y), fy = y - j0;
    return (D[i0 * HPN + j0] * (1 - fx) + D[i1 * HPN + j0] * fx) * (1 - fy) + (D[i0 * HPN + j0 + 1] * (1 - fx) + D[i1 * HPN + j0 + 1] * fx) * fy; } };
  _heads.set(key, h); _byGeo.set(g, h); return h;
}
function scalpN(th, ph, out = new THREE.Vector3()) { const c = Math.cos(ph), z = Math.cos(th);
  return out.set(Math.sin(th) * c / HD.rx, Math.sin(ph) / HD.ry, z * c / (z > 0 ? HD.rzF : HD.rzB)).normalize(); }
// the point (head frame, per 1.68m), `lift` out from his hair there
function scalp(H, th, ph, out = new THREE.Vector3(), lift = 0) { const c = Math.cos(ph), z = Math.cos(th);
  out.set(HD.rx * Math.sin(th) * c, HD.ry * Math.sin(ph), (z > 0 ? HD.rzF : HD.rzB) * z * c);
  out.addScaledVector(scalpN(th, ph, _v5), H.ex(th, ph) + lift).multiplyScalar(H.k); out.y += H.y; out.z += H.z; return out; }
// that point in the world this frame (the head as the body is posed now, before it's drawn: for an arm to reach to)
function onHead(em, th, ph, lift, out, bob = 0) { const s = K.kH(em); K.headFK(em, bob, out, _hq); return out.add(scalp(headOf(em), th, ph, _v3, lift).multiplyScalar(s).applyQuaternion(_hq)); }

// ---------------------------------------------------------------- NEW HAIRLINE
// the new hairline: a dense fringe of fresh grafts along the front of his hair, a little pink at the roots (a strip
// laid on his forehead and up the front of his quiff, cut out of a picture of short dark hairs)
const graftTex = () => K.tex('ben_grafts', 1024, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const R = K.rnd(11);
  for (let i = 0; i < 5200; i++) { const up = Math.pow(R(), 1.5), x = R() * w, end = Math.min(x, w - x) / w; if (end < 0.01 + R() * R() * 0.24 + up * 0.04) continue; const y = h - 20 - R() * 10 - up * (h - 70), len = 16 + R() * 22, a = -Math.PI / 2 + (R() - 0.5) * 0.8, c = R();      // (thick along the front, thinning out up into his own hair)
    g.strokeStyle = `rgba(${38 + c * 34 | 0},${24 + c * 22 | 0},${15 + c * 14 | 0},${0.8 + R() * 0.2})`; g.lineWidth = 1.4 + R() * 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * len * 0.4, y + Math.sin(a) * len * 0.6, x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); }
  for (let i = 0; i < 90; i++) { const x = 6 + R() * (w - 12), y = h - 14 - R() * 10; g.fillStyle = `rgba(206,84,74,${0.55 + R() * 0.3})`; g.beginPath(); g.arc(x, y, 1.8 + R() * 1.4, 0, 7); g.fill(); } });
// (its bottom edge: straight across the front, dipping at the temples, as a hairline's drawn on; up over the front of his quiff)
const graftGeo = (H) => K.geo('ben_graftG' + H.key, () => { const N = 40, M = 7, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const u = i / N, th = (u - 0.5) * 2.3, lo = 0.43 - 0.1 * ramp(Math.abs(th), 0.75, 1.15), hi = 0.95; for (let j = 0; j <= M; j++) { const v = j / M, p = scalp(H, th, lo + (hi - lo) * v, _v, 0.0015 + 0.002 * v); pos.push(p.x, p.y, p.z); uv.push(u, v); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; });
const graftMat = () => K.lamb('ben_graftM', { map: graftTex(), alphaTest: 0.35, side: THREE.DoubleSide });
function grafts(em, k) { const gr = em.prop('grafts', () => K.mesh(graftGeo(headOf(em)), graftMat())); gr.geometry = graftGeo(headOf(em));      // (his own model's: the shape's made once it's loaded)
  gr.visible = k > 0.01; gr.userData.k = 1.02 * k; if (gr.visible) K.wear(em, gr, 'head', 0, 0, 0); return gr; }
// a pink plastic hand mirror: the frame, the back, the glass (a soft reflection with streaks of light), the handle
const mirrorTex = () => K.tex('ben_mirror', 128, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#e8f2fa'); gr.addColorStop(0.5, '#a9bccb'); gr.addColorStop(1, '#5d6f7d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.85; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(18, 60); g.lineTo(60, 18); g.lineTo(74, 18); g.lineTo(18, 74); g.fill(); g.globalAlpha = 0.5; g.beginPath(); g.moveTo(30, 82); g.lineTo(82, 30); g.lineTo(88, 30); g.lineTo(30, 88); g.fill(); });
function mirrorMesh() { const g = new THREE.Group(), pink = K.phong('ben_pink', { color: 0xf27aa8, shininess: 70, specular: 0x666666 });
  g.add(K.mesh(K.geo('ben_mHandle', () => K.lathe([[0.0001, -0.055], [0.011, -0.053], [0.012, 0.03], [0.016, 0.05], [0.0001, 0.052]], 14)), pink));
  const head = new THREE.Group(); head.position.y = 0.115; g.add(head);
  head.add(K.mesh(K.geo('ben_mRim', () => new THREE.TorusGeometry(0.066, 0.008, 10, 36)), pink));
  const back = K.mesh(K.geo('ben_mBack', () => new THREE.CylinderGeometry(0.066, 0.066, 0.008, 36)), pink); back.rotation.x = Math.PI / 2; back.position.z = -0.004; head.add(back);
  const glass = K.mesh(K.geo('ben_mGlass', () => new THREE.CircleGeometry(0.062, 36)), K.phong('ben_mGlassM', { map: mirrorTex(), shininess: 120, specular: 0xffffff })); glass.position.z = 0.0015; head.add(glass);
  return g; }
// held by its handle: the handle across the fist (out of the thumb side), the glass facing back at him
const MIRROR_Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0)));
const MIRROR_AT = [0, -0.022, -0.078];
// 0.0  the mirror up and a hip dropped; a look this way and that in it, a finger run right along the new hairline, in close
// 1.65 his hand back through it, twice, all of him going with it, over on to the other hip
// 3.1  the mirror lowered: a step in at you, both eyes on you, the wink, his finger at you (FRESH FROM TURKEY)
// 4.0  a turn of his shoulders either way so you get it from both sides, tapping it; and away
const _bh = hands(), _bf = feet();
export function hairline(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.4, st = W.stood(em);
  const show = ramp(t, 0.05, 0.4) * (1 - ramp(t, D - 0.42, D - 0.12)), point = ramp(t, 0.5, 0.78) * (1 - ramp(t, 1.45, 1.66)), brushK = ramp(t, 1.55, 1.75) * (1 - ramp(t, 3.02, 3.24)), b = t > 1.7 && t < 3.14 ? ((t - 1.7) % 0.72) / 0.72 : 0, n2 = t > 2.42 ? 1 : 0;
  const u = b < 0.75 ? ss(b / 0.75) : 1 - ss((b - 0.75) / 0.25), lift = 0.006 + (b < 0.75 ? 0 : 0.05 * Math.sin(Math.PI * (b - 0.75) / 0.25));      // (over the top, then lifted off and back to the front)
  const wink = pulse(t, 3.66, 0.14), you = bump(t, 3.14, 3.4, 3.94, 4.14), tap = bump(t, 4.0, 4.2, 4.82, 5.04), swing = Math.sin(Math.PI * u) * brushK, pat = Math.max(0, Math.sin((t - 4.16) * Math.PI / 0.13)) * tap;
  const turn = (d) => (-0.5 * bump(t - d, 0.44, 0.66, 0.9, 1.08) + 0.6 * bump(t - d, 0.96, 1.16, 1.4, 1.6) + 1.0 * bump(t - d, 4.02, 4.24, 4.36, 4.54) - 1.05 * bump(t - d, 4.42, 4.64, 4.78, 5.0)), h = 0.3 * bump(t, 1.56, 1.82, 2.36, 2.6) - 0.3 * bump(t, 2.36, 2.62, 3.0, 3.2);
  const L = W.paces(s, [[0.3, 0.5, 0.03, 0.03, 0.1, 0.05, 1.1], [1.58, 1.76, 0.04, 0, 0.3, 0.06, 1.15], [2.52, 2.68, 0.02, 0, -0.1, 0.05, 1.15], [3.3, 3.5, 0, 0.14, 0.1, 0.06], [4.9, 5.08, 0, 0, 0, 0.05]]), R = W.paces(s, [[0.08, 0.26, -0.03, 0, 0, 0.05, 1.15], [1.74, 1.9, 0, 0, 0.15, 0.04, 1.15], [2.34, 2.52, -0.03, 0.02, -0.3, 0.06, 1.2], [3.1, 3.3, 0, 0.16, 0, 0.07, 1.05], [5.08, 5.26, 0, 0, 0, 0.05]]);
  const wt = W.steps(_bf, st, t, L, R, s), w = Math.max(-1, Math.min(1, 0.8 * wt - 0.75 * bump(t, 0.12, 0.34, 0.86, 1.06) + 0.75 * bump(t, 0.92, 1.14, 1.4, 1.62) + 0.9 * bump(t, 1.66, 1.9, 2.34, 2.5) - 0.9 * bump(t, 2.42, 2.64, 3.0, 3.16) + 0.7 * turn(0.03) * tap));
  W.over(_bf, st, w, 1.05); _bf.shift += s * (0.04 * point - 0.04 * swing + 0.04 * you); _bf.bob = s * (0.012 - 0.014 * Math.abs(w) - 0.022 * swing - 0.03 * bump(t, 3.34, 3.46, 3.5, 3.64) - 0.02 * point - 0.014 * pat);
  _bf.L.th = Math.max(_bf.L.th, 0.34 * Math.max(0, -w)); _bf.R.th = Math.max(_bf.R.th, 0.34 * Math.max(0, w));
  W.pose(P.pelvis, h, 2 * point - 3 * swing, 7 * turn(0), -7 * w); W.pose(P.chest, h, 9 * point - 11 * swing + 9 * you - 3 * tap, 13 * turn(0.05) - 8 * you + 5 * swing * (1 - 2 * n2), 9 * w - 4 * swing);
  W.pose(P.head, h, 5 * point - 9 * swing + 3 * you - 6 * you * wink, 17 * show * (1 - you) * (1 - tap) + 24 * turn(0.09) + 7 * you - 6 * swing, -4 * w + 9 * turn(0.12) + 8 * wink * you);
  const bob = W.plant(em, st, _bf), A = _bh;
  W.armOn(em, 'L', 1, h, 4, 11, 20); W.armOn(em, 'R', -1, h, 5 + 5 * swing, 12, 20); W.hang(em, A, 'L', 1, h); W.hang(em, A, 'R', -1, h); shape(A.hand.L, REST, K.GRIP.pole, 1); shape(A.hand.R, REST, REST, 0);
  // left: the mirror up to his left and in front, its glass turned to his face wherever it goes; down by his chest when he's done with it
  const low = Math.max(you, 0.75 * tap), md = [lerp(0.28, 0.3, low) + 0.02 * turn(0.1), lerp(-0.05, -0.42, low) + 0.02 * Math.sin(t * 3), lerp(0.27, 0.24, low)], ml = Math.hypot(...md), bk = [md[0] / ml, md[1] / ml, md[2] / ml], al = [-bk[2], 0.14, bk[0]];
  const hp = W.real(em, () => K.headFK(em, bob, _v2, _hq)), mp = _v.copy(hp).add(K.dirW(em, ...W.spin(md, h), _v4).multiplyScalar(s));
  W.place(em, A, 'L', mp, [MIRROR_AT[0] + 0.115 / 1.02, MIRROR_AT[1], MIRROR_AT[2]], al, bk, [0.85, -0.8, 0.1], show, bob, h);
  // right: a finger along the hairline (his right temple right over to the left), then his hand back over the top of his head (fingers first), twice; at you; then tapping it
  const on = (...a) => W.real(em, () => onHead(em, ...a, bob));
  if (point > 0) W.place(em, A, 'R', on(-0.7 + 0.86 * ss((t - 0.66) / 0.78), 0.56, 0.012, _v), [0.0, -0.005, -0.175], [0.84, -0.32, -0.4], [0.05, 0.8, 0.6], [-1, 0.05, 0.3], point, bob, h, POINT);
  if (brushK > 0) { const pp = 0.55 + u * 1.3, p = pp <= Math.PI / 2 ? on(-0.5, pp, lift, _v) : on(-Math.PI + 0.5, Math.PI - pp, lift, _v);
    W.place(em, A, 'R', p, [0.0, -0.02, -0.085], mixv([0.95, 0.3, -0.1], [1, -0.2, -0.1], u), mixv([-0.2, 0.6, 0.75], [0.1, 0.95, -0.3], u), [-1, -0.15, 0.3], brushK, bob, h, K.GRIP.flat); }
  if (you > 0) { const kick = spring(t, 3.42, 18, 0.5); W.armTo(em, 'R', -1, h, [0.36, lerp(-0.9, -0.42, kick), 0.8], [lerp(0.2, -0.1, kick), 0.16, 1], you); const l = W.fore(em, 'R'); W.hand(A, 'R', [l.x, l.y, l.z], W.spin([-0.95, 0.25, 0.1], h), you); shape(A.hand.R, A.hand.R, { thumb: 0.05, index: 0, middle: 0.95, ring: 1, pinky: 1 }, you); }
  if (tap > 0) W.place(em, A, 'R', on(-0.3, 0.6, 0.014 + 0.03 * (1 - pat), _v), [0.0, -0.02, -0.15], [0.93, 0.3, -0.2], [-0.05, 0.6, 0.8], [-1, -0.1, 0.35], tap, bob, h, { thumb: 0.3, index: 0.08, middle: 0.12, ring: 0.3, pinky: 0.4 });
  // the mirror, and his new hairline (on from the start: he's showing it off)
  const m = em.prop('mirror', mirrorMesh); m.visible = show > 0.02; m.userData.k = Math.max(0.01, outBack(lin(t, 0.05, 0.3)) * (1 - lin(t, D - 0.4, D - 0.15)));
  K.hold(em, m, 'L', MIRROR_AT, null, MIRROR_Q);
  grafts(em, t < D - 0.2 ? Math.min(1, t / 0.25) * (1 - lin(t, D - 0.45, D - 0.2)) : 0);
  // a gleam off it as he turns to the light
  const gl = em.prop('gleam', () => K.makePuff(1, 0xfff6c8)), gk = (t * 0.9) % 1;
  K.late(em, () => { const p = K.mouthNow(em, 0.15, 0.03, _v); K.drawPuff(gl, p, gk < 0.5 && t > 0.9 && t < D - 0.6 ? gk * 2 : 0, 0.1 * s); });
  K.face(em, { jaw: Math.max(K.talk(t, 0.95, 0.9), K.talk(t, 2.3, 0.8), K.talk(t, 3.6, 0.9), 0.25 * point), shut: 0.85 * wink, brow: 0.55 * show * (1 - wink) });
  em.at(t, 0.95, 'a', () => em.say('LOOK AT THAT. LOOK.', null, 'ting')); em.at(t, 2.3, 'b', () => em.say(' 4,000 GRAFTS ', null, 'coin'));
  em.at(t, 3.55, 'c', () => em.say('FRESH FROM TURKEY, BOYS', null, 'ding'));
  return { hand: A.hand, along: A.along, back: A.back, bob };
}

// ---------------------------------------------------------------- MY BACK
// a tweed flat cap, made to fit his head (hair and all): the band low on the back of his head and across his
// forehead, the crown puffed out and pulled forward over the peak, a button on top; the peak stitched to the band
const tweedTex = () => K.tex('ben_tweed', 256, 256, (g, w, h) => { g.fillStyle = '#6e6253'; g.fillRect(0, 0, w, h); const R = K.rnd(5);
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const her = ((x >> 3) + (y >> 2)) % 4 < 2; g.fillStyle = her ? 'rgba(160,145,120,0.35)' : 'rgba(40,34,28,0.3)'; g.fillRect(x, y, 4, 2); }
  for (let i = 0; i < 900; i++) { g.fillStyle = ['rgba(150,60,40,0.5)', 'rgba(200,190,160,0.45)', 'rgba(30,26,20,0.5)', 'rgba(90,110,80,0.4)'][i % 4]; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1); } }, { repeat: [1, 1] });
const BAND = (th) => 0.1 + 0.32 * (1 + Math.cos(th)) / 2;
function capPoint(H, th, k, out) { const p0 = BAND(th), cf = Math.max(0, Math.cos(th)), p = scalp(H, th, p0 + (Math.PI / 2 - p0) * k, out, 0.008 + 0.008 * k), puff = Math.sin(Math.PI * Math.min(1, k * 1.15));
  p.x *= 1 + 0.12 * puff; p.z = H.z + (p.z - H.z) * (1 + 0.1 * puff) + 0.012 * cf * cf * puff; return p; }
const capGeo = (H) => K.geo('ben_capG' + H.key, () => { const NT = 40, NK = 9, pos = [], uv = [], idx = [];
  for (let i = 0; i <= NT; i++) { const th = -Math.PI + 2 * Math.PI * i / NT; for (let j = 0; j <= NK; j++) { const p = capPoint(H, th, j / NK, _v); pos.push(p.x, p.y, p.z); uv.push(i / NT * 4, j / NK * 1.5); } }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NK; j++) { const a = i * (NK + 1) + j, b = a + NK + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; });
// (its back edge is the crown's own front edge, so there's never forehead between them; out and down from there, a few mm thick)
const peakGeo = (H) => K.geo('ben_peakG' + H.key, () => { const N = 24, M = 4, A = 1.02, pos = [], uv = [], idx = [], L = (M + 1) * 2;
  for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, th = u * A, p = capPoint(H, th, 0.03, _v), len = 0.07 * Math.pow(Math.max(0, 1 - u * u), 0.6), x = p.x, y = p.y, z = p.z;
    for (const lay of [0, 1]) for (let j = 0; j <= M; j++) { const v = j / M, d = len * v; pos.push(x + Math.sin(th) * 0.3 * d, y - 0.3 * d - 0.12 * d * v - lay * 0.005, z - 0.004 + d * 0.95); uv.push(i / N * 1.6, v * 0.6); } }
  for (let i = 0; i < N; i++) { const a = i * L, b = a + L; for (let j = 0; j < M; j++) { idx.push(a + j, a + j + 1, b + j, b + j, a + j + 1, b + j + 1); const q = M + 1 + j; idx.push(a + q, b + q, a + q + 1, b + q, b + q + 1, a + q + 1); } idx.push(a + M, a + L - 1, b + M, b + M, a + L - 1, b + L - 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; });
function capMesh(em) { const g = new THREE.Group(), tw = K.lamb('ben_tweedM', { map: tweedTex() }), H = headOf(em);
  g.add(K.mesh(capGeo(H), tw, 'crown')); g.add(K.mesh(peakGeo(H), tw, 'peak'));
  const bt = K.mesh(K.geo('ben_capBtn', () => new THREE.SphereGeometry(0.009, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)), tw, 'button'); bt.position.copy(capPoint(H, 0, 1, _v)); g.add(bt); return g; }
// a walking stick: a crook handle in dark walnut, a straight shaft, a brass collar, a black rubber foot. The grip (the
// top of the crook) is at its origin, running along x; the shaft hangs from its +x end, down -y
const caneGeo = () => K.geo('ben_cane', () => { const p = [], wood = 0x4a2c16, dark = 0x2e1a0c;
  const crook = new THREE.CatmullRomCurve3([[0.055, -0.04], [0.056, 0.0], [0.03, 0.022], [-0.02, 0.024], [-0.06, 0.01], [-0.072, -0.025], [-0.064, -0.05]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  p.push(part(new THREE.TubeGeometry(crook, 28, 0.0125, 10, false), wood));
  p.push(part(new THREE.SphereGeometry(0.0125, 10, 8), dark, [-0.064, -0.05, 0]));
  p.push(part(new THREE.CylinderGeometry(0.0115, 0.0105, 0.82, 10), wood, [0.055, -0.45, 0]));
  for (let i = 0; i < 6; i++) p.push(part(new THREE.CylinderGeometry(0.0117, 0.0117, 0.004, 10), dark, [0.055, -0.12 - i * 0.12, 0]));      // (the grain: darker rings)
  p.push(part(new THREE.CylinderGeometry(0.0128, 0.0128, 0.018, 12), 0xc9a24a, [0.055, -0.05, 0]));
  p.push(part(new THREE.CylinderGeometry(0.0125, 0.014, 0.035, 12), 0x111111, [0.055, -0.875, 0]));
  const g = merge(p); g.translate(-0.005, -0.023, 0); g.computeVertexNormals(); return g; });
const CANE_TIP = [0.05, -0.92, 0], CANE_AT = [0.0, -0.02, -0.07];
// 0.0  down he goes over the stick, a hand to the small of his back: OOOH, ME BACK
// 0.55 three shuffles: the stick out, his weight on to it, one foot, then the other dragged up to it, a wince on each
// 1.9  IN MY DAY: he stops, off comes the stick, and it goes all the way round what used to be fields, his head after it
// 2.95 he tries standing up straight, his chest right out... 3.5 CRICK: he's stuck, over to one side, shaking
// 3.9  ARE WE NEARLY THERE: a look about, little steps round to see, back round, and he's himself again
const SHUF = [0.62, 1.04, 1.46];
export function oldman(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 6.3, st = W.stood(em), ow = pulse(t, 3.56, 0.13);
  const on = ramp(t, 0.03, 0.44) * (1 - ramp(t, D - 0.5, D - 0.15)), up = ramp(t, 2.96, 3.44) * (1 - ramp(t, 3.5, 3.6)), crick = spring(t, 3.5, 22, 0.35) * (1 - ramp(t, 3.98, 4.3)), hunch = on * (1 - 0.85 * up), fields = bump(t, 1.84, 2.12, 2.7, 2.94), sweep = ss((t - 2.06) / 0.66), seek = bump(t, 4.16, 4.46, 4.96, 5.3);
  const shake = Math.sin(t * 41) * bump(t, 3.54, 3.6, 3.7, 4.0), leanIn = (d) => SHUF.reduce((v, a) => v + bump(t - d, a - 0.06, a + 0.1, a + 0.16, a + 0.36), 0), ouch = SHUF.reduce((v, a) => v + bump(t, a + 0.14, a + 0.2, a + 0.24, a + 0.36), 0);
  const H = (d) => 0.42 * fields * (1 - 2 * sweep) * 0.7 - 0.75 * bump(t - d, 4.1, 4.46, 4.8, 5.3), h = H(0.05), hc = H(0);
  const L = W.paces(s, [[0.12, 0.3, 0.03, 0, 0, 0.04, 1.15], [0.78, 0.96, 0.02, 0.1, 0, 0.022, 1.1], [1.2, 1.38, 0.02, 0.2, 0, 0.022, 1.1], [1.62, 1.8, 0.02, 0.29, 0.1, 0.022, 1.1], [3.5, 3.64, 0.09, 0.25, 0.1, 0.05, 1.15], [4.3, 4.46, 0.03, 0.2, -0.45, 0.03, 1.05], [4.66, 4.82, 0.02, 0.15, -0.55, 0.025], [5.16, 5.34, 0, 0.06, -0.1, 0.03], [5.66, 5.84, 0, 0, 0, 0.05]]), R = W.paces(s, [[0.6, 0.76, -0.02, 0.12, 0, 0.022, 1.1], [1.02, 1.18, -0.02, 0.22, 0, 0.022, 1.1], [1.44, 1.6, -0.02, 0.31, -0.05, 0.022, 1.1], [4.1, 4.26, 0, 0.22, -0.3, 0.03, 1.05], [4.5, 4.64, 0, 0.16, -0.7, 0.025], [4.98, 5.14, 0, 0.1, -0.3, 0.03], [5.4, 5.58, 0, 0, 0, 0.04]]);
  const wt = W.steps(_bf, st, t, L, R, s), w = Math.max(-1, Math.min(1, 0.95 * wt - 0.25 * hunch + 0.6 * fields * (1 - 1.6 * sweep) + 0.75 * crick + 0.35 * Math.sin((t - 4.1) * 7) * seek));
  W.over(_bf, st, w, 1.1); _bf.shift += s * (0.03 * leanIn(0) - 0.04 * hunch); _bf.bob = s * (0.01 - 0.1 * hunch - 0.035 * leanIn(0.03) + 0.012 * up - 0.05 * crick + 0.006 * shake);
  _bf.L.th = Math.max(_bf.L.th, 0.12 * hunch); _bf.R.th = Math.max(_bf.R.th, 0.12 * hunch, 0.4 * crick);
  W.pose(P.pelvis, h, 12 * hunch + 5 * leanIn(0) - 5 * up, 4 * w, -5 * w - 7 * crick); W.pose(P.chest, hc, 28 * hunch + 8 * leanIn(0.04) - 13 * up + 9 * crick, -7 * w + 11 * fields * (1 - 2 * sweep) + 2.5 * shake, 6 * w + 17 * crick + 1.5 * shake);
  W.pose(P.head, hc, -20 * hunch - 5 * leanIn(0.07) - 13 * up + 9 * crick + 7 * ouch, 30 * fields * (1 - 2 * sweep) + 40 * Math.sin((t - 4.08) * 5.4) * seek + 3 * shake, -6 * w - 14 * crick + 5 * ouch);
  const bob = W.plant(em, st, _bf), A = _bh;
  W.armOn(em, 'R', -1, hc, 12, 14, 30); W.armOn(em, 'L', 1, hc, -4, 14, 24); W.hang(em, A, 'L', 1, hc); W.hang(em, A, 'R', -1, hc); shape(A.hand.L, REST, K.GRIP.flat, on); shape(A.hand.R, REST, K.GRIP.pole, on);
  // right: the stick. Its foot goes out ahead first, and stays there while he comes up to it; off the floor and round the fields; planted again to lean on
  let tx = -0.36, tz = 0.3, ty = 0; for (const [a, b, x, z, y] of [[0.46, 0.64, -0.39, 0.44, 0.05], [0.9, 1.06, -0.39, 0.54, 0.05], [1.32, 1.48, -0.39, 0.64, 0.05], [2.76, 2.98, -0.36, 0.52, 0.04], [3.48, 3.62, -0.3, 0.56, 0.05], [4.14, 4.34, -0.44, 0.44, 0.06], [4.56, 4.74, -0.5, 0.3, 0.06], [5.04, 5.24, -0.44, 0.4, 0.06], [5.44, 5.62, -0.36, 0.34, 0.05]]) { const u = lin(t, a, b), e = ss(u); tx += (x - tx) * e; tz += (z - tz) * e; ty += y * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0); }
  const al = [1, -0.05, 0.12], bk = [0.03, 1, -0.05], tip = K.at(em, tx, ty, tz, _v), foot = tip.clone();
  W.place(em, A, 'R', tip, [CANE_AT[0] + CANE_TIP[0] / 1.02, CANE_AT[1] + CANE_TIP[1] / 1.02, CANE_AT[2]], al, bk, [-0.8, 0.1, -0.5], on, bob);
  if (fields > 0) { const x = lerp(0.5, -0.62, sweep) + 0.04 * Math.sin(t * 15), d = [x, -0.42, 0.84], l = Math.hypot(...d), b2 = [-d[0] / l, -d[1] / l, -d[2] / l];      // (held out in front, its foot at knee height, from one side of him right round to the other)
    W.place(em, A, 'R', W.pt(em, _bf, hc, lerp(-0.02, -0.34, sweep), 1.06, 0.4 - 0.06 * sweep), W.PALM, [0.9, lerp(-0.1, 0.1, sweep), 0.4], b2, [-0.9, -0.5, -0.2], fields, bob, hc); }
  // left: the palm flat on the small of his back, fingers to his spine; rubbing it after each one
  const lb = W.real(em, () => K.onBody(em, 'pelvis', 0.075, 0.11 + 0.015 * Math.sin(t * 9) * (1 - fields), -0.165, _v2, bob));
  W.place(em, A, 'L', lb, [0.0, -0.02, -0.08], [-0.75, -0.6, -0.1], [0.1, 0.05, -1], [0.9, -0.15, -0.55], on, bob, h);
  const cane = em.prop('cane', () => K.mesh(caneGeo(), K.VCP(30, 0x332211))); cane.visible = on > 0.02; cane.userData.k = Math.max(0.01, outBack(lin(t, 0.05, 0.3)) * (1 - lin(t, D - 0.45, D - 0.2)));
  K.hold(em, cane, 'R', CANE_AT);
  // (its foot stays where he put it: it turns a little in his hand as he goes over it)
  K.late(em, () => { const k = on * (1 - fields), d = _v5.set(...CANE_TIP).multiplyScalar(cane.scale.x).applyQuaternion(cane.quaternion), a = _v.copy(foot).sub(cane.position); if (k < 0.01 || em.warm) return; const len = a.length() / d.length(); cane.quaternion.premultiply(_q2.setFromUnitVectors(d.normalize(), a.normalize()).slerp(_q.identity(), 1 - k)); cane.scale.multiplyScalar(1 + (Math.max(0.9, Math.min(1.1, len)) - 1) * k); });
  K.late(em, () => { const fy = K.floorY(cane.position.x, cane.position.z), tip = _v5.set(...CANE_TIP).multiplyScalar(cane.scale.x).applyQuaternion(cane.quaternion).add(cane.position);      // (never through the floor: while his arm's still getting there, it's shorter)
    if (tip.y < fy && cane.position.y > fy) cane.scale.multiplyScalar((cane.position.y - fy) / (cane.position.y - tip.y)); });
  const cap = em.prop('cap', () => capMesh(em)), HD0 = headOf(em); for (const [n, g] of [['crown', capGeo(HD0)], ['peak', peakGeo(HD0)]]) { const o = cap.getObjectByName(n); if (o) o.geometry = g; }
  cap.visible = t > 0.05 && t < D - 0.2; cap.userData.k = outBack(lin(t, 0.05, 0.35)) * (1 - lin(t, D - 0.45, D - 0.2)); K.wear(em, cap, 'head', 0, 0, 0);
  const pf = em.prop('puff', () => K.makePuff(6)); K.late(em, () => { K.drawPuff(pf, r.pos('head', _v3).add(_v4.set(0, 0.12 * s, 0)), lin(t, 0.02, 0.45), 0.22 * s); });
  K.face(em, { jaw: Math.max(K.talk(t, 0.6, 1.0, 0.7), K.talk(t, 1.9, 1.6), K.talk(t, 3.95, 1.2), 0.5 * ow + 0.3 * crick), shut: 0.2 + 0.4 * ouch + 0.6 * ow, brow: -0.5 * on + 0.9 * crick });
  em.at(t, 0.6, 'a', () => em.say('OOOH, ME BACK...', null, 'grunt')); em.at(t, 1.9, 'b', () => em.say('IN MY DAY THIS WAS ALL FIELDS'));
  em.at(t, 3.5, 'c', () => em.say('CRICK!', null, 'snap')); em.at(t, 3.9, 'd', () => em.say('...ARE WE NEARLY THERE?'));
  return { hand: A.hand, along: A.along, back: A.back, bob };
}
// ---------------------------------------------------------------- TO TURKEY!
// the airliner, in Turkish Airlines colours: a white fuselage (windows, doors, the cockpit, TURKISH AIRLINES on both
// sides, a huge Turkish flag down the back of it), swept wings with engines under them, the red tail with the white
// disc and the bird, tailplanes, landing gear, and the steps up to the door. One of each part for the whole game.
// Built nose to +z, its left side (the door side) +x, at the size of a small airliner (PS scales it down)
const FUS = { nose: 6.3, tail: -7.05, R: 0.95 }, DOOR = 4.05;
function fusR(y) { if (y > 4.2) { const k = (FUS.nose - y) / (FUS.nose - 4.2); return FUS.R * Math.sqrt(Math.max(0, 1 - (1 - k) ** 2.2)); }
  if (y > -3.0) return FUS.R; const k = (y + 3.0) / (FUS.tail + 3.0); return Math.max(0.0005, FUS.R * (1 - k ** 1.6 * 0.92) - (k > 0.97 ? (k - 0.97) * 4 : 0)); }
const ROWS = 72, fusV = (y) => (y - FUS.tail) / (FUS.nose - FUS.tail);
const fusGeo = () => K.geo('ben_fus', () => { const pts = []; for (let i = 0; i <= ROWS; i++) { const y = FUS.tail + (FUS.nose - FUS.tail) * i / ROWS; pts.push(new THREE.Vector2(Math.max(0.0005, fusR(y)), y)); }
  const g = new THREE.LatheGeometry(pts, 40); g.rotateX(Math.PI / 2); const P = g.attributes.position;      // (lathe y to +z: the nose; the tail swept up a little)
  for (let i = 0; i < P.count; i++) { const z = P.getZ(i); if (z < -3.0) P.setY(i, P.getY(i) + ((-3.0 - z) / 4.05) ** 2 * 0.55); }
  g.computeVertexNormals(); return g; });
// the fuselage's picture: u round it (0 underneath, 0.25 the left side, 0.5 the top, 0.75 the right), v tail (0) to
// nose (1). Each side is drawn in its own turned frame (x along the plane the way it reads from that side, -y up it)
const fusTex = () => K.tex('ben_fusT', 512, 1024, (g, W, H) => {
  g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, W, H);
  for (const [a, b] of [[0.13, 0], [0.87, 1]]) { const gb = g.createLinearGradient(a * W, 0, b * W, 0); gb.addColorStop(0, 'rgba(196,200,206,0)'); gb.addColorStop(1, 'rgba(184,189,196,1)'); g.fillStyle = gb; g.fillRect(Math.min(a, b) * W, 0, 0.13 * W, H); }      // (a grey belly)
  const yOf = (up) => -Math.asin(up) / (Math.PI * 2) * W;
  for (const side of [1, -1]) {
    g.save(); const u0 = (side > 0 ? 0.25 : 0.75) * W; if (side > 0) g.setTransform(0, 1, -1, 0, u0, 0); else g.setTransform(0, -1, 1, 0, u0, H);
    const along = (y) => side > 0 ? (1 - fusV(y)) * H : fusV(y) * H;      // (from the nose on his left side, from the tail on the right: both read front to back... as seen)
    // a huge Turkish flag down the back half (the crescent and star towards the nose, as a flag is worn)
    const fh = yOf(-0.06) - yOf(0.84), fw = fh * 1.5, fc = along(-1.55), fy0 = yOf(0.84), fl = fc - fw / 2, dir = side > 0 ? 1 : -1;
    g.fillStyle = '#e30a17'; g.fillRect(fl, fy0, fw, fh); const hx = dir > 0 ? fl + fh * 0.5 : fl + fw - fh * 0.5, cy = fy0 + fh / 2;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(hx, cy, fh * 0.25, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(hx + dir * fh * 0.0625, cy, fh * 0.2, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (dir > 0 ? Math.PI : 0) + i * Math.PI / 5, rr = i % 2 ? fh * 0.05 : fh * 0.125; g.lineTo(hx + dir * fh * 0.354 + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill();
    // windows, front door to back door (over the flag, as on a real one)
    g.fillStyle = '#1f2630'; for (let y = 3.6; y > -2.4; y -= 0.24) { if (Math.abs(y - 0.3) < 0.13) continue; g.beginPath(); g.ellipse(along(y), yOf(0.3), 5.2, 7.6, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.25)'; for (let y = 3.6; y > -2.4; y -= 0.24) { if (Math.abs(y - 0.3) < 0.13) continue; g.beginPath(); g.ellipse(along(y) - 1.5, yOf(0.3) - 2.5, 1.6, 2.4, 0, 0, 7); g.fill(); }
    // the doors (outlined, with the little window), front and back
    g.strokeStyle = '#99a1ac'; g.lineWidth = 1.6; for (const y of [DOOR, -2.75]) { const x = along(y), t = yOf(0.76), b = yOf(-0.16); g.beginPath(); g.roundRect(x - 15, t, 30, b - t, 6); g.stroke(); g.fillStyle = '#1f2630'; g.beginPath(); g.ellipse(x, yOf(0.42), 4, 5.5, 0, 0, 7); g.fill(); }
    // the cockpit windows
    g.fillStyle = '#151b23'; const cx = along(5.42); for (let i = 0; i < 4; i++) { const x0 = cx + dir * (i - 1.5) * 9 * (side > 0 ? 1 : -1); g.beginPath(); g.moveTo(x0 - 4, yOf(0.5)); g.lineTo(x0 + 4, yOf(0.5)); g.lineTo(x0 + 4, yOf(0.66)); g.lineTo(x0 - 4, yOf(0.62)); g.closePath(); g.fill(); }
    // TURKISH AIRLINES above the windows, ahead of the wing
    g.fillStyle = '#16365f'; g.font = '900 30px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TURKISH AIRLINES', along(1.7), yOf(0.6), 330);
    g.restore();
  }
}, { aniso: 8 });
const wingGeo = () => K.geo('ben_wing', () => { const s = new THREE.Shape(); s.moveTo(0, 0.9); s.lineTo(4.9, -1.3); s.lineTo(4.9, -1.9); s.lineTo(4.2, -2.0); s.lineTo(0, -1.0); s.lineTo(0, 0.9);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -0.07); g.rotateX(Math.PI / 2); return g; });      // (x out along the wing, z forward)
const tailplaneGeo = () => K.geo('ben_tplane', () => { const s = new THREE.Shape(); s.moveTo(0, 0.6); s.lineTo(2.0, -0.45); s.lineTo(2.0, -0.8); s.lineTo(0, -0.6); s.lineTo(0, 0.6);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }); g.translate(0, 0, -0.04); g.rotateX(Math.PI / 2); return g; });
const finGeo = () => K.geo('ben_fin', () => { const s = new THREE.Shape(); s.moveTo(0, 2.2); s.lineTo(1.0, 2.2); s.lineTo(3.0, -0.5); s.lineTo(3.0, -1.3); s.lineTo(0, -1.3); s.lineTo(0, 2.2);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); g.translate(0, 0, -0.06); g.rotateY(-Math.PI / 2); return g; });      // (shape x to +z: the trailing edge at 0, forward from there; y up the fin)
// the logo on the tail: a white disc with the red bird in it, on both sides
const birdTex = () => K.tex('ben_bird', 256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  g.fillStyle = '#c8102e'; g.beginPath(); g.moveTo(60, 150); g.quadraticCurveTo(110, 120, 128, 70); g.quadraticCurveTo(140, 110, 200, 92); g.quadraticCurveTo(160, 128, 150, 150); g.quadraticCurveTo(182, 160, 204, 186); g.quadraticCurveTo(160, 176, 128, 168); g.quadraticCurveTo(96, 176, 60, 150); g.fill();
  g.beginPath(); g.arc(196, 90, 9, 0, 7); g.fill(); });
const nacelleGeo = () => K.geo('ben_nac', () => { const g = K.lathe([[0.0005, -1.12], [0.16, -1.0], [0.3, -0.85], [0.44, -0.4], [0.47, 0.3], [0.46, 0.72], [0.42, 0.82], [0.38, 0.78], [0.37, 0.6]], 28); g.rotateX(Math.PI / 2); return g; });
const fanTex = () => K.tex('ben_fan', 128, 128, (g) => { g.fillStyle = '#15181c'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#4a5058'; g.lineWidth = 3; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; g.beginPath(); g.moveTo(64, 64); g.quadraticCurveTo(64 + Math.cos(a + 0.4) * 40, 64 + Math.sin(a + 0.4) * 40, 64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); g.stroke(); }
  g.fillStyle = '#c0c6cc'; g.beginPath(); g.arc(64, 64, 12, 0, 7); g.fill(); });
const wheelGeo = () => K.vcGeo('ben_wheel', () => [part(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 20), 0x1a1a1a, [0, 0, 0], [0, 0, Math.PI / 2]), part(new THREE.CylinderGeometry(0.17, 0.17, 0.235, 14), 0xb8bcc2, [0, 0, 0], [0, 0, Math.PI / 2])]);
const strutGeo = () => K.vcGeo('ben_strut', () => [part(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), 0xa8adb3, [0, 0.5, 0]), part(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), 0x8a9096, [0.1, 0.5, 0.2], [0.35, 0, 0])]);
// the steps up to the door: a little stair truck (white sides, grey treads, handrails), the top step at the door's sill
const stairsGeo = () => K.vcGeo('ben_stairs', () => { const p = [], n = 10, run = 0.25, rise = 0.18, ty = (x) => -0.06 - (x - 0.15) / run * rise, ang = Math.atan2(rise, run), len = Math.hypot((n - 1) * run, (n - 1) * rise), mx = 0.15 + (n - 1) * run / 2;
  for (let i = 0; i < n; i++) p.push(part(new THREE.BoxGeometry(0.3, 0.05, 0.8), 0x8c9299, [0.15 + i * run, ty(0.15 + i * run), 0]));
  for (const sz of [-0.42, 0.42]) { p.push(part(new THREE.BoxGeometry(len + 0.3, 0.26, 0.04), 0xf2f2f2, [mx, ty(mx) - 0.1, sz], [0, 0, -ang])); p.push(part(new THREE.CylinderGeometry(0.02, 0.02, len + 0.2, 6), 0xc8ccd0, [mx, ty(mx) + 0.85, sz], [0, 0, Math.PI / 2 - ang]));
    for (let i = 0; i < 4; i++) { const x = 0.3 + i * 0.68; p.push(part(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 6), 0xc8ccd0, [x, ty(x) + 0.43, sz])); } }
  p.push(part(new THREE.BoxGeometry(1.7, 0.2, 0.95), 0xe8e8e8, [2.1, -1.8, 0])); for (const x of [1.5, 2.7]) for (const sz of [-0.42, 0.42]) p.push(part(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), 0x1a1a1a, [x, -1.83, sz], [Math.PI / 2, 0, 0]));
  return p; });
function planeMesh() {
  const g = new THREE.Group(), white = K.phong('ben_white', { color: 0xf6f6f4, shininess: 60, specular: 0x555555 }), grey = K.phong('ben_grey', { color: 0xc4c9cf, shininess: 50, specular: 0x444444 }), red = K.phong('ben_red', { color: 0xc8102e, shininess: 40, specular: 0x333333 });
  const add = (o, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.x = sx; g.add(o); return o; };
  add(K.mesh(fusGeo(), K.phong('ben_fusM', { map: fusTex(), shininess: 60, specular: 0x555555 })), 0, 2.0, 0);
  for (const sx of [1, -1]) {
    add(K.mesh(wingGeo(), white), sx * 0.7, 1.35, -0.3, 0, 0, sx * 0.06, sx);
    add(K.mesh(K.geo('ben_winglet', () => new THREE.BoxGeometry(0.06, 0.75, 0.5)), red), sx * 5.6, 2.0, -1.95, -0.3, 0, sx * -0.25);
    add(K.mesh(nacelleGeo(), grey), sx * 2.35, 0.85, 0.7);
    add(K.mesh(K.geo('ben_pylon', () => new THREE.BoxGeometry(0.12, 0.45, 1.3)), grey), sx * 2.35, 1.22, 0.3);
    add(K.mesh(K.geo('ben_fanG', () => new THREE.CircleGeometry(0.38, 24)), K.basic('ben_fanM', { map: fanTex() })), sx * 2.35, 0.85, 1.3).name = 'fan';
    add(K.mesh(tailplaneGeo(), white), sx * 0.15, 2.55, -6.15, 0, 0, sx * 0.12, sx);
    add(K.mesh(K.geo('ben_logoG', () => new THREE.CircleGeometry(0.62, 32)), K.basic('ben_logoM', { map: birdTex(), transparent: true, alphaTest: 0.5 })), sx * 0.1, 3.85, -5.05, 0, sx * Math.PI / 2, 0, sx);
  }
  add(K.mesh(finGeo(), red), 0, 2.85, -6.0);
  // gear: the nose leg and the two main legs with their wheels (they turn as it rolls)
  g.userData.wheels = [];
  for (const [x, z, n] of [[0, 4.2, 1], [-1.15, -0.55, 2], [1.15, -0.55, 2]]) { add(K.mesh(strutGeo(), K.VC()), x, 0.3, z);
    for (let i = 0; i < n; i++) g.userData.wheels.push(add(K.mesh(wheelGeo(), K.VC()), x + (n > 1 ? (i ? 0.14 : -0.14) : 0), 0.3, z)); }
  add(K.mesh(stairsGeo(), K.VC()), 0.96, 1.95, DOOR).name = 'stairs';
  return g;
}
const trFlagTex = () => K.tex('ben_trflag', 256, 170, (c) => { c.fillStyle = '#e30a17'; c.fillRect(0, 0, 256, 170); c.fillStyle = '#fff'; c.beginPath(); c.arc(85, 85, 42, 0, 7); c.fill(); c.fillStyle = '#e30a17'; c.beginPath(); c.arc(96, 85, 34, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, rr = i % 2 ? 8.5 : 21; c.lineTo(145 + Math.cos(a) * rr, 85 + Math.sin(a) * rr); } c.closePath(); c.fill(); });
// his little flag on a stick (the cloth ripples: its own few points, the rest shared)
function handFlag() { const g = new THREE.Group(), gold = K.lamb('ben_gold', { color: 0xd4af37 });
  g.add(K.mesh(K.geo('ben_fpole', () => new THREE.CylinderGeometry(0.006, 0.006, 0.5, 6).translate(0, 0.18, 0)), gold));
  g.add(K.mesh(K.geo('ben_fknob', () => new THREE.SphereGeometry(0.012, 8, 6).translate(0, 0.435, 0)), gold));
  const cl = K.mesh(new THREE.PlaneGeometry(0.3, 0.2, 10, 1), K.lamb('ben_trflagM', { map: trFlagTex(), side: THREE.DoubleSide })); cl.position.set(0.156, 0.33, 0); cl.name = 'cloth'; g.add(cl); return g; }
const confettiMat = () => K.once('ben_confM', () => new THREE.SpriteMaterial({ map: trFlagTex(), transparent: true }));
// his part of it (how he moves made again 31 December 2026; the plane, what's said and when as they were):
//   0.0  he hears it: a hand up over his eyes, round to his left to find it, and there it is: the flag up, waving it in from his toes
//   1.0  round with it as it comes in, bouncing; 2.3 it's down: both arms up
//   2.6  ISTANBUL: a fist at you; round he goes, and off to the steps with the flag held high (gone in a puff at the foot of them; he's away till 8.3)
//   8.3  back, with a full head of it: three big steps out to you, the flag going, arms wide; his hand back through it, and a bow to show you
const _bk = new THREE.Vector3(), _bk2 = new THREE.Vector3();
export function turkey(em, t) {
  // the Turkish Airlines plane lands right behind him (side on), the steps come down, he waves his little flag, turns
  // and heads for them (gone in a puff); it takes off; "two weeks later" it's back, and so is he (new hairline and all)
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 10.4, gone = t > 3.72 && t < 8.3, st = W.stood(em), T1 = 8.3, home = t > 5;
  if (!em._benBack) { em._benBack = true; em.onStop(() => { if (r.group) r.group.visible = true; em._benBack = false; }); }
  if (r.group) r.group.visible = !gone;
  const out = ramp(t, 0.02, 0.2), spot = bump(t, 0.02, 0.2, 0.44, 0.66), wave = bump(t, 0.5, 0.7, 2.3, 2.5), yes = bump(t, 2.24, 2.4, 2.52, 2.66), ist = bump(t, 2.5, 2.68, 2.9, 3.06), off = ramp(t, 2.92, 3.1) * (home ? 0 : 1), back = home ? 1 - ramp(t, 8.98, 9.2) : 0, wide = bump(t, 8.3, 8.42, 9.1, 9.3), brush = bump(t, 9.16, 9.36, 9.66, 9.84), bow = bump(t, 9.62, 9.82, 9.94, 10.14), end = home ? 1 - ramp(t, D - 0.3, D - 0.04) : 1;
  const H = (d) => (home ? 0.25 * Math.sin((t - d - 8.4) * 5) * back : 0.75 * ramp(t - d, 0.02, 0.26) - 1.2 * ramp(t - d, 0.9, 2.2) + 0.45 * ramp(t - d, 2.3, 2.6) + 3.14 * ramp(t - d, 2.88, 3.26)), h = H(0.03), hc = H(0);
  const Z = -0.95, L = W.paces(s, home ? [[8.0, 8.05, 0, Z, 0, 0], [8.34, 8.54, 0.02, Z + 0.3, 0.1, 0.11], [8.76, 8.96, 0, -0.1, 0, 0.11], [9.2, 9.36, 0.04, 0, 0.1, 0.05, 1.1], [10.04, 10.2, 0, 0, 0, 0.04]] : [[0.1, 0.27, 0.02, 0, 0.55, 0.06], [1.2, 1.36, 0.02, 0.02, 0.1, 0.06, 1.1], [1.84, 2.0, 0, 0, -0.3, 0.06, 1.15], [2.52, 2.7, 0, 0.1, 0.05, 0.08], [2.94, 3.1, 0.06, -0.12, 2.0, 0.08], [3.24, 3.42, 0.03, -0.46, 3.14, 0.11], [3.6, 3.78, 0, Z, 3.14, 0.11]]), R = W.paces(s, home ? [[8.0, 8.05, 0, Z, 0, 0], [8.54, 8.76, -0.02, -0.34, -0.1, 0.11], [8.96, 9.14, 0, 0, 0, 0.1], [9.56, 9.72, -0.03, 0, -0.1, 0.05, 1.1]] : [[0.3, 0.46, 0, 0, 0.6, 0.06, 1.1], [0.9, 1.06, 0, 0, 0.35, 0.06, 1.1], [1.54, 1.7, -0.02, 0.02, -0.1, 0.06, 1.15], [2.14, 2.3, 0, 0, -0.35, 0.06, 1.15], [2.72, 2.88, -0.03, 0, 0.2, 0.06], [3.08, 3.26, -0.03, -0.3, 3.0, 0.1], [3.42, 3.6, 0, -0.74, 3.14, 0.11]]);
  const beat = (d) => Math.abs(Math.sin((t - d - 0.56) * Math.PI / 0.3)) * wave, wv = (d) => Math.sin((t - d - 0.5) * Math.PI / 0.21), hop = bump(t, 2.28, 2.38, 2.42, 2.52) + bump(t, 8.3, 8.38, 8.42, 8.52);
  const wt = W.steps(_bf, st, t, L, R, s), w = Math.max(-1, Math.min(1, 0.8 * wt + 0.55 * wv(0) * wave - 0.5 * ist + 0.5 * brush));
  W.over(_bf, st, w, 1); const hk = Math.sin(h), hz = Math.cos(h); _bf.sway += s * hk * 0.04 * off; _bf.shift += s * (hz * 0.04 * off + 0.05 * ist + 0.03 * back); _bf.bob = s * (0.012 - 0.045 * beat(0) - 0.03 * spot + 0.05 * hop - 0.05 * bump(t, 2.16, 2.24, 2.26, 2.34) - 0.03 * ist - 0.03 * (off + back) * Math.abs(wt) - 0.06 * bow);
  _bf.L.th = Math.max(_bf.L.th, 0.5 * hop, 0.3 * spot); _bf.R.th = Math.max(_bf.R.th, 0.5 * hop, 0.3 * spot); for (const S of ['L', 'R']) { const a = h + (S === 'L' ? 0.08 : -0.08); _bf[S].knee = (S === 'L' ? _bk : _bk2).set(Math.sin(a), 0, Math.cos(a)); }
  W.pose(P.pelvis, h, 5 * off + 10 * bow, 6 * wv(0) * wave, -6 * w); W.pose(P.chest, hc, 5 * spot - 7 * wave + 3 * beat(0.04) - 11 * yes + 12 * ist + 6 * off - 7 * wide - 8 * brush + 24 * bow, -9 * wv(0.03) * wave - 14 * ist - 9 * wt * (off + back), 8 * w + 5 * wv(0.04) * wave);
  W.pose(P.head, hc, -8 * spot - 9 * wave - 12 * yes + 2 * ist - 5 * wide - 9 * brush + 9 * bow, 12 * spot + 14 * bump(t, 0.5, 0.7, 1.2, 1.6) - 14 * bump(t, 1.5, 1.9, 2.2, 2.4) + 10 * ist - 10 * brush, -5 * w + 7 * wv(0.07) * wave + 7 * brush);
  const bob = W.plant(em, st, _bf), A = _bh; W.armOn(em, 'L', 1, hc, 4 + 26 * wt * (off + back), 12, 24 + 26 * (off + back)); W.armOn(em, 'R', -1, hc, 6, 12, 22);
  // right: the flag, waved from his shoulder with his elbow bent, his hand after it, held high as he goes; left: over his eyes, out to balance him, a fist at you, out wide, back through his hair
  const fw = Math.min(1, wave + 0.8 * off + back * 0.9 + 0.5 * wide * 0) * (1 - yes), a0 = (home ? wv(0) * (1 - brush) : wv(0) * (wave + 0.35 * off)), held = Math.max(0.25, 1 - spot * 0.5) * out * end;
  W.armTo(em, 'R', -1, hc, [0.72 + 0.12 * a0, 0.1, 0.42], [0.18 + 0.5 * a0, 0.84, 0.5], Math.min(1, Math.max(fw, home ? 0.95 - 0.7 * bow : 0.3, wide)) * held); W.armTo(em, 'R', -1, hc, [0.6, 0.72, 0.1], [0.3, 0.95, 0.2], yes); W.armTo(em, 'L', 1, hc, [0.6, 0.72, 0.1], [0.3, 0.95, 0.2], yes);
  W.armTo(em, 'L', 1, hc, [0.62, -0.66, 0.1 + 0.16 * wv(0.05)], [0.55, 0.05 + 0.2 * beat(0.06), 0.6], wave * ramp(t, 0.6, 0.8)); W.armTo(em, 'L', 1, hc, [0.45, -0.5, 0.68], [-0.15, 0.55, 0.7], ist); W.armTo(em, 'L', 1, hc, [0.88, -0.12, 0.3], [0.7, 0.42, 0.5], wide);
  W.hang(em, A, 'L', 1, hc, Math.max(yes, wide)); shape(A.hand.L, REST, SPLAY, Math.max(yes, wide, 0.5 * wave)); shape(A.hand.L, A.hand.L, FIST, ist);
  if (spot > 0) W.place(em, A, 'L', W.real(em, () => K.onHead(em, 0.045, 0.072, 0.135, _v, bob)), [0, -0.01, -0.13], [-0.93, 0.2, 0.2], [0.05, 1, 0.12], [0.95, -0.25, 0.35], spot, bob, hc, K.GRIP.flat);
  if (brush > 0) { const u = ss((t - 9.28) / 0.44), pp = 0.55 + u * 1.25, p = W.real(em, () => (pp <= Math.PI / 2 ? onHead(em, 0.5, pp, 0.012, _v, bob) : onHead(em, Math.PI - 0.5, Math.PI - pp, 0.012, _v, bob))); W.place(em, A, 'L', p, [0.0, -0.02, -0.085], mixv([-0.95, 0.3, -0.1], [-1, -0.2, -0.1], u), mixv([0.2, 0.6, 0.75], [-0.1, 0.95, -0.3], u), [1, -0.15, 0.3], brush, bob, hc, K.GRIP.flat); }
  // (his fist as you'd hold a little flag: its stick up out of the top of it, his knuckles to the front)
  { const l = W.fore(em, 'R'), q = W.spin([-l.z * 0 - 0.9, 0.12, 0.25], hc), up = Math.max(0, l.y); W.hand(A, 'R', [l.x + Math.sin(hc) * 0.7 * up, l.y * (1 - 0.75 * up), l.z + Math.cos(hc) * 0.7 * up], q); shape(A.hand.R, REST, K.GRIP.pole, 1); }
  const fl = em.prop('trflag', handFlag); fl.visible = !gone; K.hold(em, fl, 'R', [0.0, -0.02, -0.075], [0, 0, Math.PI / 2]);
  const pa = fl.getObjectByName('cloth').geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) + 0.15; pa.setZ(i, Math.sin(x * 16 - t * 11) * 0.022 * x * 4); } pa.needsUpdate = true;
  const pl = em.prop('plane', planeMesh);
  let x, y, pitch = 0, roll = 0;
  if (t < 3.8) { const k = clamp01(t / 2.6); x = -26 * (1 - k) ** 2; y = 7 * (1 - clamp01(k * 1.25)) ** 2; pitch = -0.08 * (1 - k); roll = (1 - k) * 2; }
  else if (t < 6.2) { const k = clamp01((t - 3.8) / 2.0); x = 32 * k * k; y = 10 * (Math.max(0, k - 0.25) / 0.75) ** 1.6; pitch = 0.22 * Math.min(1, k * 3); roll = k * 2; }
  else { const k = clamp01((t - 6.2) / 1.9); x = -26 * (1 - k) ** 2; y = 7 * (1 - clamp01(k * 1.25)) ** 2; pitch = -0.08 * (1 - k); roll = (1 - k) * 2; }
  // side on behind him (so a camera in front sees it), nose to his right, the door right behind him
  const PS = 0.5; em.L((DOOR - x) * PS, 0, -2.9, pl.position); pl.position.y = K.floorY(pl.position.x, pl.position.z) + y * PS * s; pl.rotation.set(0, r.yaw - Math.PI / 2, 0); pl.rotateX(-pitch); pl.scale.setScalar(PS * s);
  for (const w of pl.userData.wheels) w.rotation.x = -roll * 12;
  for (const o of pl.children) if (o.name === 'fan') o.rotation.z = t * 40;
  pl.getObjectByName('stairs').visible = (t > 2.4 && t < 3.9) || t > 7.9;
  for (let i = 0; i < 10; i++) { const tx = em.prop('cf' + i, () => new THREE.Sprite(confettiMat())), k = (t * 0.55 + hash(i + 20)) % 1, a = 0.75 + (2 * Math.PI - 1.5) * (i + 0.5) / 10, rr = 0.6 + 0.45 * hash(i + 30);      // (round him, none in front of him)
    tx.visible = t > 8.3; em.L(Math.sin(a) * rr + Math.sin(k * 9 + i) * 0.08, 0, Math.cos(a) * rr, tx.position); tx.position.y = K.floorY(tx.position.x, tx.position.z) + (2.3 - k * 1.9) * s; tx.scale.set(0.14 * s, 0.093 * s, 1); }
  // gone in a puff at the steps, back in one
  const pf = em.prop('poof', () => K.makePuff(8)); const px = W.pt(em, _bf, 0, 0, 1.15, 0); K.late(em, () => { K.drawPuff(pf, px, t < 6 ? lin(t, 3.6, 4.05) : lin(t, 8.22, 8.7), 0.55 * s); });
  // ...with his new hairline
  grafts(em, t > 8.3 ? Math.min(1, (t - 8.3) / 0.2) : 0);
  em.at(t, 0.3, 'a', () => em.say(' MY FLIGHT\'S IN, LADS', null, 'plane')); em.at(t, 2.6, 'b', () => em.say('ISTANBUL, HERE I COME!'));
  em.at(t, 3.9, 'c', () => em.say('', null, 'plane')); em.at(t, 5.6, 'd', () => em.say('...TWO WEEKS LATER...'));
  em.at(t, 8.4, 'e', () => em.say('I\'M BACK! TEŞEKKÜRLER TURKEY!', null, 'fanfare'));
  K.face(em, { jaw: Math.max(K.talk(t, 0.3, 1.0), K.talk(t, 2.6, 1.0), K.talk(t, 8.4, 1.1), 0.6 * yes, 0.5 * wide), smile: 0.6 * (wave + wide), brow: 0.5 });
  return { hand: A.hand, along: A.along, back: A.back, bob };
}

// ---------------------------------------------------------------- HAIR IN THE WIND
// a graft: a little plug of scalp with a tuft of hair on it (one shape for all of them)
const tuftGeo = () => K.vcGeo('ben_tuft', () => { const p = [], R = K.rnd(17);
  p.push(part(new THREE.CylinderGeometry(0.011, 0.012, 0.004, 10), 0xd8a088));
  for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2, rr = R() * 0.008; p.push(part(new THREE.CylinderGeometry(0.0009, 0.0013, 0.026 + R() * 0.014, 3), [0x2a1a10, 0x3a2416, 0x22140c][i % 3], [Math.cos(a) * rr, 0.015, Math.sin(a) * rr], [(R() - 0.5) * 0.7, 0, (R() - 0.5) * 0.7])); }
  return p; });
const N_TUFT = 12, TUFTS = Array.from({ length: N_TUFT }, (_, i) => { const th = (hash(i) - 0.5) * 2.0, ph = 0.62 + hash(i + 7) * 0.8;
  return { th, ph, q: new THREE.Quaternion().setFromUnitVectors(Y, scalpN(th, ph)) }; });
// bald: his scalp, shiny, over the top of his head (what's left: the sides and the back, low down). Its bottom edge
// tucks in onto his forehead's skin, so the bald dome rises out of his face rather than sitting on his quiff
const BALD = (th) => 0.47 + 0.17 * Math.sin(th) ** 2 + 0.04 * (1 - Math.cos(th));
const baldGeo = (H) => K.geo('ben_bald' + H.key, () => { const NT = 48, NK = 14, pos = [], col = [], idx = [];
  for (let i = 0; i <= NT; i++) { const th = -Math.PI + 2 * Math.PI * i / NT, p0 = BALD(th), fr = Math.max(0, Math.cos(th)), lo = p0 - 0.1 - 0.2 * fr; for (let j = 0; j <= NK; j++) { const ph = j < 5 ? lo + (p0 - lo) * j / 4 : p0 + (Math.PI / 2 - p0) * (j - 4) / (NK - 4), p = scalp(H, th, ph, _v, 0.001 + 0.004 * ramp(j, 1, 6)); pos.push(p.x, p.y, p.z); col.push(1, 1, 1, ramp(j, 0, 3.6)); } }      // (its edge thins away to nothing down his forehead and into the hair he has left: a hard one read as a swimming cap)
  for (let i = 0; i < NT; i++) for (let j = 0; j < NK; j++) { const a = i * (NK + 1) + j, b = a + NK + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); return g; });
function browSkin(em) { const H = headOf(em), r = em.c.rag, m = r.mesh, P = m.geometry.attributes.position, uv = m.geometry.attributes.uv, map = m.material.map, img = map && ((map.userData && map.userData.thumb) || map.image), hd = r.parts.head.def.center; if (H.skin) return H.skin; let col = null;
  try { const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data, S = [], k = (r.height || 1.68) / 1.68;
    for (let i = 0; i < P.count; i++) { const x = (P.getX(i) - hd.x) / k, y = (P.getY(i) - hd.y) / k - H.y, z = (P.getZ(i) - hd.z) / k - H.z; if (Math.abs(x) > 0.045 || y < 0.02 || y > 0.042 || z < 0.07) continue; const q = (Math.min(N - 1, Math.floor(uv.getY(i) * N)) * N + Math.min(N - 1, Math.floor(uv.getX(i) * N))) * 4, a = d[q], b = d[q + 1], c = d[q + 2]; if (a > 60 && a > b && b > c * 0.9 && c / a > 0.25) S.push([a, b, c]); }
    S.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]); const u = S.slice(S.length * 0.3 | 0, Math.ceil(S.length * 0.8)), t = [0, 0, 0]; for (const q of u) for (let i = 0; i < 3; i++) t[i] += q[i] / u.length / 255; if (u.length > 8) col = new THREE.Color().setRGB(t[0], t[1], t[2], THREE.SRGBColorSpace); } catch (e) { /* (a texture we can't read) */ }
  col = col || (em.skin ? em.skin() : new THREE.Color(0xe2b08c)); if (H !== FLAT) H.skin = col; return col; }
const baldMat = (em) => { const c = browSkin(em);      // (the colour of his own forehead, lit as his face is, with a shine)
  return K.phong('ben_bald' + c.getHexString(), { color: new THREE.Color(c.r * 0.74, c.g * 0.92, c.b * 0.84), emissive: c.clone().multiplyScalar(0.05), shininess: 60, specular: 0x2c2420, vertexColors: true, transparent: true }); };
const streakGeo = () => K.geo('ben_streak', () => new THREE.PlaneGeometry(0.7, 0.012));
const streakMat = () => K.once('ben_streakM', () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
// 0.0  proud: a hip out, his chin up, a hand back through it
// 0.6  the gust (from his left): it knocks him a step to his right; he gets his feet out wide and leans right into it, an arm up against it, the other clamped on his head
// 1.5  he's felt it: both hands on his head, down at the knees, a look after them going over his shoulder
// 2.35 round and after them: three strides and a jump with both hands up for it; another; the last one, got it! he opens his hand: nothing
// 4.55 back round into the wind, head down, and it's all there again
export function windy(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.8, H0 = headOf(em), st = W.stood(em);
  const gust = ramp(t, 0.6, 0.95) * (1 - ramp(t, D - 0.6, D - 0.2)), horror = ramp(t, 1.44, 1.66) * (1 - ramp(t, 2.26, 2.46)), chase = ramp(t, 2.28, 2.5) * (1 - ramp(t, 4.5, 4.74)), proud = 1 - ramp(t, 0.55, 0.72);
  const bald = ramp(t, 0.9, 2.0) * (1 - ramp(t, D - 0.55, D - 0.15)), hit = bump(t, 0.6, 0.7, 0.76, 0.96), brace = bump(t, 0.86, 1.08, 1.4, 1.62), push = bump(t, 4.6, 4.84, 5.1, 5.36), buf = (d) => 0.8 * (Math.sin((t - d) * 11) + 0.5 * Math.sin((t - d) * 19 + 1)) * gust * (1 - chase);
  const J = [2.86, 3.42], jump = J.reduce((v, a) => v + bump(t, a, a + 0.1, a + 0.16, a + 0.3), 0), crouch = J.reduce((v, a) => v + bump(t, a - 0.18, a - 0.06, a - 0.02, a + 0.06) + bump(t, a + 0.24, a + 0.3, a + 0.34, a + 0.46), 0), snatch = bump(t, 3.8, 3.94, 4.02, 4.16), look = bump(t, 3.98, 4.16, 4.44, 4.6), opens = ramp(t, 4.22, 4.34);
  const H = (d) => -0.5 * bump(t - d, 0.62, 0.74, 0.8, 0.98) + 0.3 * bump(t - d, 0.86, 1.06, 1.4, 1.6) - 0.5 * ramp(t - d, 1.5, 1.8) - 0.75 * ramp(t - d, 2.26, 2.5) + 1.25 * ramp(t - d, 4.0, 4.3) + 0.45 * bump(t - d, 4.6, 4.8, 5.1, 5.4), h = H(0.03), hc = H(0);
  const L = W.paces(s, [[0.72, 0.88, -0.02, -0.02, -0.1, 0.06, 1.1], [0.98, 1.14, 0.03, 0.04, 0.3, 0.07, 1.45], [1.72, 1.88, -0.03, 0, -0.35, 0.05, 1.2], [2.3, 2.48, -0.18, 0.1, -1.1, 0.1], [2.7, 2.86, -0.42, 0.12, -1.15, 0.09], [3.26, 3.42, -0.54, 0.14, -1.0, 0.08, 1.1], [3.82, 4.0, -0.5, 0.14, -0.4, 0.07, 1.15], [4.5, 4.68, -0.24, 0.06, 0.3, 0.07, 1.2], [4.96, 5.14, 0.02, 0, 0.2, 0.06, 1.1], [5.42, 5.56, 0, 0, 0, 0.04]]), R = W.paces(s, [[0.1, 0.28, -0.03, 0, 0, 0.05, 1.15], [0.62, 0.78, -0.14, -0.04, -0.3, 0.07, 1.1], [0.86, 1.0, -0.05, -0.02, 0.2, 0.05, 1.45], [1.58, 1.74, -0.02, 0, -0.5, 0.05, 1.25], [2.48, 2.68, -0.32, 0.1, -1.2, 0.1], [3.1, 3.26, -0.5, 0.14, -1.1, 0.08, 1.1], [3.64, 3.82, -0.54, 0.16, -0.7, 0.07, 1.15], [4.3, 4.48, -0.36, 0.08, 0.1, 0.07, 1.15], [4.74, 4.92, -0.1, 0.02, 0.3, 0.07, 1.25], [5.24, 5.4, 0, 0, 0, 0.05]]);
  const wt = W.steps(_bf, st, t, L, R, s), w = Math.max(-1, Math.min(1, 0.8 * wt - 0.8 * proud * ramp(t, 0.06, 0.3) - 0.6 * hit + 0.95 * brace + 0.7 * push + 0.12 * buf(0) - 0.3 * horror));
  W.over(_bf, st, w, 1.1); _bf.sway += s * (0.07 * brace + 0.04 * push - 0.05 * hit); _bf.bob = s * (0.012 - 0.05 * brace - 0.085 * horror - 0.075 * crouch + 0.075 * jump - 0.03 * hit - 0.05 * look - 0.04 * push + 0.004 * buf(0.02));
  _bf.L.th = Math.max(_bf.L.th, 0.3 * proud * ramp(t, 0.1, 0.3)); for (const S of ['L', 'R']) { const F = _bf[S]; F.th = Math.max(F.th, 0.75 * jump); if (jump > 0) F.up += 0.06 * s * jump; }
  W.pose(P.pelvis, h, 5 * horror + 5 * crouch + 3 * look, 5 * buf(0.02), -7 * w + 7 * brace + 5 * push); W.pose(P.chest, hc, -7 * proud - 6 * hit + 9 * brace + 15 * horror + 12 * crouch - 13 * jump + 15 * look + 14 * push + 2 * buf(0.03), -9 * hit + 11 * brace - 8 * snatch + 2.5 * buf(0.04), 6 * w + 17 * brace - 15 * hit + 12 * push + 1.6 * buf(0.05));
  W.pose(P.head, hc, -9 * proud + 11 * brace + 9 * horror - 26 * chase * (1 - look) * (1 - snatch) + 22 * look + 16 * push + 2.5 * buf(0.07), 14 * brace - 28 * bump(t, 1.72, 1.94, 2.2, 2.4) + 13 * Math.sin(t * 7) * bump(t, 1.44, 1.6, 1.8, 1.96) + 12 * hit - 10 * look, -7 * w + 11 * brace - 9 * hit + 8 * look);
  const bob = W.plant(em, st, _bf), A = _bh, on = (...a) => W.real(em, () => onHead(em, ...a, bob));
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const i = S === 'R' ? 0 : 1, run = (S === 'L' ? -1 : 1) * wt; W.armOn(em, S, sx, hc, 4 + 30 * run * chase, 12 + 3 * buf(0.06) + 16 * hit, 22 + 36 * chase); W.armTo(em, S, sx, hc, [0.85, -0.3, 0.2], [0.7, 0.3, 0.5], hit);
    const g = bump(t, J[i] - 0.06, J[i] + 0.1, J[i] + 0.18, J[i] + 0.38), o = bump(t, J[i] - 0.02, J[i] + 0.14, J[i] + 0.2, J[i] + 0.42) * 0, k = Math.max(g, 0.8 * bump(t, J[1 - i], J[1 - i] + 0.12, J[1 - i] + 0.18, J[1 - i] + 0.34)); void o;      // (up for it, one hand higher than the other)
    W.armTo(em, S, sx, hc, [0.5, 0.3 + 0.45 * g, 0.55], [0.14, 0.95, 0.42], k); W.hang(em, A, S, sx, hc, 0.7 * k); shape(A.hand[S], REST, SPLAY, Math.max(hit, k)); shape(A.hand[S], A.hand[S], K.GRIP.fist, bump(t, J[i] + 0.16, J[i] + 0.22, J[i] + 0.34, J[i] + 0.5)); }
  const proudK = proud * ramp(t, 0.02, 0.15);
  if (proudK > 0.01) { const u = ss((t - 0.1) / 0.45), pp = 0.55 + u * 1.25, p = pp <= Math.PI / 2 ? on(-0.5, pp, 0.006, _v) : on(-Math.PI + 0.5, Math.PI - pp, 0.006, _v);      // (one hand back through it, front to back)
    W.place(em, A, 'R', p, [0.0, -0.02, -0.085], mixv([0.95, 0.3, -0.1], [1, -0.2, -0.1], u), mixv([-0.2, 0.6, 0.75], [0.1, 0.95, -0.3], u), [-1, -0.15, 0.3], proudK, bob, hc, K.GRIP.flat); }
  // braced: his right clamped on top of his head, his left up in front of his face, edge on to it
  const brc = Math.max(brace, push); if (brc > 0.01) { W.armTo(em, 'L', 1, hc, [0.72, 0.05, 0.62], [-0.35, 0.62 + 0.05 * buf(0.05), 0.5], brc); const l = W.fore(em, 'L'); W.hand(A, 'L', [l.x, l.y, l.z], W.spin([0.8, 0.1, 0.55], hc), brc); shape(A.hand.L, A.hand.L, K.GRIP.flat, brc);
    W.place(em, A, 'R', on(-0.9, 1.1, 0.008, _v), [0.0, -0.02, -0.085], [0.6, 0.55, -0.3], [-0.55, 0.8, 0.1], [-1, 0.1, 0.2], brc, bob, hc, K.GRIP.flat); }
  if (horror > 0.01) for (const [S, sx] of [['R', -1], ['L', 1]]) W.place(em, A, S, on(sx * (0.8 + 0.25 * Math.sin(t * 9)), 0.95, 0.008, _v), [0.0, -0.02, -0.085], [-sx * 0.3, 0.5, -0.55], [sx * 0.8, 0.55, 0.0], [sx, 0.1, 0.25], horror, bob, hc, K.GRIP.flat);      // (both hands on his head, feeling for it, elbows out)
  // the last one: snatched out of the air in front of him, brought in close in his fist, and opened: nothing there
  const got = Math.max(snatch, look); if (got > 0.01) { W.armTo(em, 'R', -1, hc, mixv([0.3, 0.25, 0.9], [0.42, -0.78, 0.42], look), mixv([-0.1, 0.45, 0.85], [-0.42, 0.62, 0.68], look), got); const l = W.fore(em, 'R'); W.hand(A, 'R', [l.x, l.y, l.z], W.spin(mixv([-0.5, 0.75, 0.2], [0.3, -0.5, 0.8], look), hc), got); shape(A.hand.R, A.hand.R, SPLAY, got); shape(A.hand.R, A.hand.R, K.GRIP.fist, ramp(t, 3.92, 4.0) * (1 - opens) * got);
    W.armTo(em, 'L', 1, hc, [0.6, -0.72, 0.2], [0.25, 0.2, 0.9], look); W.hang(em, A, 'L', 1, hc); }
  // bald: his scalp comes up through his hair (the top first), and goes back as it ends
  const cap = em.prop('bald', () => K.mesh(baldGeo(H0), baldMat(em))); cap.geometry = baldGeo(H0);
  cap.visible = bald > 0.02; cap.userData.k = 0.9 + 0.1 * bald; if (cap.visible) K.wear(em, cap, 'head', 0, -0.006 * (1 - bald), 0);
  // the grafts: each lifts off his scalp, then off with the wind (to his right, and up), tumbling; gone by the end
  for (let i = 0; i < N_TUFT; i++) { const tf = em.prop('tuft' + i, () => K.mesh(tuftGeo(), K.VC())), T = TUFTS[i], k = (t - 0.75 - i * 0.11) / 2.2;
    tf.visible = t > 0.6 && k < 1 && t < D - 0.2; if (!tf.visible) continue; const kk = Math.max(0, k);
    K.late(em, () => { r.partQuat('head', _q2); r.pos('head', tf.position).add(scalp(H0, T.th, T.ph, _v, 0.004).multiplyScalar(s).applyQuaternion(_q2)); tf.quaternion.copy(_q2).multiply(T.q);
      if (kk > 0) { tf.position.add(K.dirW(em, -kk * kk * 2.6 - hash(i + 3) * 0.4 * kk, Math.sin(kk * 7 + i) * 0.12 * kk + kk * 0.9, kk * kk * 0.5 + (hash(i + 5) - 0.5) * 0.6 * kk, _v).multiplyScalar(s));
        tf.quaternion.multiply(_q.setFromEuler(_e.set(kk * 11, kk * 7, kk * 5))); }
      tf.scale.setScalar(s * (1 - 0.3 * kk)); }); }
  // the wind (one see-through material for every streak: each one's fade is in its length)
  for (let i = 0; i < 6; i++) { const w = em.prop('wind' + i, () => K.mesh(streakGeo(), streakMat())), k = (t * 1.4 + i / 6) % 1;
    w.visible = gust > 0.2 && t < D - 0.3; if (!w.visible) continue; em.L(1.6 - k * 3.6, 0, 0.25 + Math.sin(i * 2.3) * 0.35, w.position); w.position.y = K.floorY(w.position.x, w.position.z) + (1.15 + i * 0.16) * s;
    w.rotation.set(0, r.yaw, 0); w.scale.set(s * Math.max(0.05, Math.sin(Math.PI * k)), s, s); }
  K.face(em, { jaw: Math.max(K.talk(t, 0.25, 1.0), K.talk(t, 1.6, 0.8, 0.8), K.talk(t, 2.6, 1.8, 0.7), 0.5 * horror), shut: 0.2 * proud, brow: 0.3 * proud + 0.9 * horror + 0.5 * chase });
  em.at(t, 0.25, 'a', () => em.say('FRESH FROM ISTANBUL. NOT ONE GREY.')); em.at(t, 0.65, 'g', () => em.say('', null, 'gust'));
  em.at(t, 1.6, 'c', () => em.say('...NO. NO NO NO NO.', null, 'boing'));
  em.at(t, 2.6, 'd', () => em.say('MY GRAFTS!! COME BACK!! THAT WAS £2,000!', null, 'sadviolin'));
  return { hand: A.hand, along: A.along, back: A.back, bob };
}
