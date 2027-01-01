// AIDAN W's emotes (group B emote overhaul, 2.31.319): THE KNEE, BEARD GROWTH, TROPHY CABINET, OUR YEAR. He's mainly
// the knee and Spurs (the owner). Every prop is built once and shared by every Aidan W (the scarf's shape alone is his
// own: it's worked out each frame from where his hands are); all motion is worked out from t alone (multiplayer:
// everyone plays it from the emote's id and start).
import * as THREE from 'three';
import * as K from './kitb.js';
import * as C from './common.js';
import * as W from './footwork.js';
import { hands, feet, shape, bump, lerp, REST, SPLAY, DEG } from './act.js';
import { part, merge } from '../geo.js';
const { ramp, lin, mixv, outBack, inCubic, X, Y, Z, dirN } = K;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const PALM = [0, -0.025, -0.07], FIST = [0, -0.03, -0.075];
// a prop stood up along `dir` (world) from `base`, its +z kept as near `fwd` as it can be
function stand(o, base, dir, fwd, sc) { _by.copy(dir).normalize(); _bx.crossVectors(_by, fwd); if (_bx.lengthSq() < 1e-6) _bx.set(1, 0, 0); _bx.normalize(); _bz.crossVectors(_bx, _by);
  o.position.copy(base); o.quaternion.setFromRotationMatrix(_m.makeBasis(_bx, _by, _bz)); o.scale.setScalar(sc); }

// ---------------------------------------------------------------- THE KNEE
// an underarm crutch: two aluminium rails bowed out round the hand grip, a padded top, the grip with its bolt, the leg
// below with its row of adjusting holes, a ridged rubber foot. Its own frame: the foot's tip on the origin, up +y, the
// rails either side of the grip along z
const CR_GRIP = 0.8;
const crutchGeo = () => K.geo('aw_crutch', () => { const p = [], al = 0xc9cdd3, dk = 0x2a2a2a;
  for (const sz of [-1, 1]) p.push(part(K.tube([[0, 0.5, sz * 0.008], [0, 0.6, sz * 0.03], [0, 0.8, sz * 0.043], [0, 1.0, sz * 0.042], [0, 1.16, sz * 0.034], [0, 1.228, sz * 0.03]], 0.0085, 28, 8), al));
  p.push(part(new THREE.CylinderGeometry(0.0105, 0.0105, 0.56, 12), al, [0, 0.29, 0]), part(new THREE.CylinderGeometry(0.0165, 0.0145, 0.06, 14), al, [0, 0.52, 0]));
  for (let i = 0; i < 7; i++) p.push(part(new THREE.CylinderGeometry(0.0032, 0.0032, 0.0225, 8), dk, [0, 0.31 + i * 0.026, 0], [0, 0, Math.PI / 2]));
  p.push(part(new THREE.CylinderGeometry(0.0185, 0.0165, 0.055, 16), dk, [0, 0.0275, 0]));
  for (let i = 0; i < 3; i++) p.push(part(new THREE.TorusGeometry(0.0183, 0.0022, 4, 16), 0x161616, [0, 0.012 + i * 0.013, 0], [Math.PI / 2, 0, 0]));
  p.push(part(new THREE.CylinderGeometry(0.0135, 0.0135, 0.086, 14), dk, [0, CR_GRIP, 0], [Math.PI / 2, 0, 0]));
  for (const sz of [-1, 1]) p.push(part(new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 6), 0x9aa0a6, [0, CR_GRIP, sz * 0.053], [Math.PI / 2, 0, 0]));
  p.push(part(K.rbox(0.05, 0.03, 0.17, 0.012), 0x34373c, [0, 1.245, 0]));
  return merge(p); });
// a hinged knee brace: a royal blue sleeve round the knee, the hole for the kneecap, black straps above and below it
// (grey stitched edges), a metal hinge either side. Its frame: the knee joint on the origin, the shin down -y, the kneecap +z
const braceGeo = () => K.geo('aw_brace', () => { const p = [], R = (y) => 0.071 + 0.05 * y;
  p.push(part(K.lathe([-0.1, -0.05, 0, 0.05, 0.1].map(y => [R(y), y]), 32), 0x2c5ca6));
  for (const y of [-0.075, 0.075]) p.push(part(K.lathe([[R(y) + 0.0005, y - 0.016], [R(y) + 0.0035, y - 0.013], [R(y) + 0.0035, y + 0.013], [R(y) + 0.0005, y + 0.016]], 32), 0x1b1d21));
  for (const y of [-0.075, 0.075]) for (const e of [-1, 1]) p.push(part(new THREE.TorusGeometry(R(y) + 0.0038, 0.0009, 3, 28), 0x7c8187, [0, y + e * 0.0135, 0], [Math.PI / 2, 0, 0]));
  p.push(part(new THREE.TorusGeometry(0.023, 0.0055, 8, 22), 0x1f4683, [0, 0.004, R(0) + 0.001]), part(new THREE.CircleGeometry(0.0185, 18), 0x14294d, [0, 0.004, R(0) - 0.002]));
  for (const sx of [-1, 1]) { p.push(part(K.rbox(0.008, 0.19, 0.016, 0.003), 0x8d939a, [sx * (R(0) + 0.004), 0, 0]), part(new THREE.CylinderGeometry(0.015, 0.015, 0.01, 18), 0x7f858c, [sx * (R(0) + 0.008), 0, 0], [0, 0, Math.PI / 2]));
    for (const y of [-0.07, 0.07]) p.push(part(new THREE.CylinderGeometry(0.003, 0.003, 0.004, 8), 0x6d7278, [sx * (R(y) + 0.009), y, 0], [0, 0, Math.PI / 2])); }
  return merge(p); });
const FOOT = (sx) => [sx * 0.34, 0.2], ARMPIT = (sx) => [-sx * 0.045, -0.085, -0.015], ARM0 = (sx) => [sx * 0.155, 1.275, -0.035];
const FALLTO = (sx) => sx > 0 ? [0.5, 0, -0.87] : [-0.3, 0, -0.95];      // (which way each crutch goes over: down either side of him)
const G_AL = [0, -1, 0.08], G_BK = (sx) => [sx, 0.05, 0];
const T_SLIP = 2.55, T_LET = 2.8, T_DOWN = 3.15;
const KR_AL = [0.05, 0.4, 0.92], KR_BK = [-1, 0, 0.05], KL_AL = [-0.95, -0.1, 0.2], KL_BK = [0.05, 0.72, 0.7];      // (his hands round the knee, as he'd be stood up)
const _f = new THREE.Vector3(), _d0 = new THREE.Vector3(), _ax = new THREE.Vector3();
// how he moves (made again 1 January 2027; the crutches, the brace, what's said and when as they were):
//   0.25 the crutches go out ahead, he leans on to them, swings through and lands on his good foot; and again; 1.72 he tries the bad one on the floor: no
//   2.2  out they go a third time... 2.55 and the right one slides away from him: a hop, his arm going round; 2.8 he lets go, and over he goes from his heel; 3.15 down. The crutches clatter down either side
//   3.3  his knee hugged to his chest, his head thrown back, rolling one side to the other, his good heel drumming; 4.75 a hand slapped on the floor: that's enough
//   5.6  sat up off his hands, up on to the good leg, and a hop, and a hop home
const _kn = {}, _kf = feet(), _kh = hands(), CRZ = [0.2, 0.42, 0.62, 0.84], CRT = [[0.25, 0.46], [1.0, 1.2], [2.2, 2.42]];
export function knee(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 7.0, st = W.stood(em), hy = r.parts.uLegR.def.a.y / s;
  const go = ramp(t, T_LET - 0.05, T_DOWN), sit = ramp(t, 5.6, 6.0), rise = ramp(t, 6.04, 6.5), lie = go * (1 - sit), low = go * (1 - rise), slip = inCubic(lin(t, T_SLIP, T_LET + 0.05)), hk = 1 - ramp(t, T_LET - 0.05, T_LET + 0.1), kl = ramp(t, T_DOWN + 0.02, T_DOWN + 0.36) * (1 - ramp(t, 5.45, 5.7));
  const lean = bump(t, 0.28, 0.46, 0.5, 0.74) + bump(t, 1.02, 1.2, 1.25, 1.5) + 0.9 * bump(t, 2.24, 2.42, 2.52, 2.62), swing = bump(t, 0.46, 0.6, 0.66, 0.8) + bump(t, 1.22, 1.36, 1.42, 1.56), land = bump(t, 0.72, 0.82, 0.86, 1.02) + bump(t, 1.48, 1.58, 1.62, 1.76), ow = bump(t, 1.88, 1.96, 2.02, 2.24), tryIt = bump(t, 1.66, 1.84, 1.88, 1.98);
  const wob = bump(t, 2.54, 2.64, 2.74, 2.86), roll = (d) => Math.sin((t - d - 3.3) * 4.4) * kl, hop2 = bump(t, 6.52, 6.6, 6.64, 6.74) + bump(t, 6.74, 6.82, 6.86, 6.94), slap = Math.abs(Math.sin((t - 4.78) * Math.PI / 0.22)), tap = ramp(t, 4.68, 4.84) * (1 - ramp(t, 5.3, 5.5)), cry = bump(t, 3.5, 3.7, 4.1, 4.4);
  const L = W.paces(s, [[0.48, 0.78, 0, 0.2, 0, 0.08], [1.24, 1.54, 0, 0.4, 0, 0.08], [2.58, 2.72, 0.06, 0.34, 0.1, 0.06], [6.52, 6.68, 0.04, 0.18, 0, 0.07], [6.74, 6.9, 0, 0, 0, 0.06]]), R = W.paces(s, [[0.48, 0.78, 0, 0.2, 0, 0.08], [1.24, 1.54, 0, 0.4, 0, 0.08], [2.58, 2.72, 0.0, 0.34, 0, 0.06], [6.52, 6.68, 0, 0.18, 0, 0.07], [6.74, 6.9, 0, 0, 0, 0.06]]);
  W.steps(_kf, st, t, L, R, s); const on = (1 - 0.5 * lean) * (1 - 0.6 * swing);
  W.over(_kf, st, (0.8 * on - 0.5 * slip) * (1 - low) + 0.2 * low, 1); _kf.sway -= s * 0.05 * wob * Math.sin((t - 2.55) * 20); _kf.shift += s * (0.1 * lean - 0.05 * swing - 0.05 * ow + 0.06 * bump(t, 6.1, 6.26, 6.34, 6.5)); _kf.bob = s * (-0.02 + 0.04 * swing - 0.055 * land - 0.03 * lean - 0.03 * ow - 0.04 * wob + 0.02 * hop2);
  // over from his heel: his hips back and down round it; sat up, they slide in to his feet; and up over them
  const tip = go * Math.PI / 2, dn = Math.max(-0.78, 0.06 * Math.sin(tip) - hy * (1 - Math.cos(tip))); _kf.shift -= s * lerp(hy * Math.sin(tip), 0.56, sit) * (1 - ramp(t, 6.08, 6.46)); _kf.bob = _kf.bob * (1 - low) + s * (lerp(dn, -0.74, sit) * (1 - ramp(t, 6.0, 6.48)) - 0.03 * bump(t, 3.12, 3.2, 3.22, 3.36) * -1);
  W.pose(P.pelvis, 0, 9 * lean * (1 - go) - 7 * swing + 5 * ow - 27 * sit * (1 - rise), 9 * slip * (1 - go) + 13 * roll(0), (4 + 4 * slip) * (1 - go)); W.pose(P.chest, 0, (10 + 11 * lean - 9 * swing + 7 * land + 12 * ow - 9 * wob) * (1 - go) + (16 + 16 * kl - 13 * cry) * lie + (26 - 20 * rise) * sit * (1 - ramp(t, 6.6, 6.9)), 7 * slip * (1 - go) + 15 * roll(0.06) + 6 * ow, -11 * wob * Math.sin((t - 2.5) * 18) - 5 * land + 7 * hop2);
  W.pose(P.head, 0, (9 + 7 * lean - 10 * land + 15 * tryIt - 20 * ow - 15 * wob) * (1 - go) + (24 * kl - 44 * cry - 10 * ramp(t, 2.8, 3.0) * (1 - kl) * (1 - ramp(t, 5.3, 5.5)) + 28 * ramp(t, 5.4, 5.6)) * lie + 9 * sit * (1 - rise), 9 * ow + 12 * wob + 11 * roll(0.13) + 20 * Math.sin((t - 4.8) * 13) * tap, 8 * roll(0.1) - 5 * wob + 9 * ow);
  for (const S of ['L', 'R']) _kf[S].up += 0.05 * s * bump(t, 5.5, 5.66, 5.96, 6.08);      // (put down where they're to be, not slid there)
  const sq = low * ramp(t, 5.5, 5.6) * (1 - ramp(t, 6.3, 6.5)); if (sq > 0) for (const [S, sx] of [['L', 1], ['R', -1]]) _kf[S].knee = (_kn[S] || (_kn[S] = new THREE.Vector3())).set(sx * 0.3 * sq, 1.1 * sq, 1 - 0.6 * sq);      // (sat on the floor, his knees point up)
  const bob = W.plant(em, st, _kf), A = _kh, flip = -Math.PI / 2 * lie + 0.1 * Math.sin((t - 3.3) * 5.4) * kl;
  // ---- his legs: the bad one bent up behind him off the floor; down to try it, and back up sharpish. On his back: the knee up to his chest, the good heel drumming
  const hold = Math.max((1 - go) * (1 - tryIt * 0.96), ramp(t, 6.34, 6.58) * (1 - ramp(t, 6.8, 7.0))); W.laid(em, 'R', -1, [0.1, -0.95, 0.24 + 0.1 * swing + 0.3 * ow + 0.24 * wob], [0.05, -0.56, -0.83 + 0.16 * lean + 0.3 * wob], Math.min(1, hold) * ramp(t, 0.02, 0.2));
  const dr = Math.max(0, Math.sin((t - 3.3) * 11)) * kl * (1 - tap * 0.6), lg = ramp(t, T_LET, T_LET + 0.14) * (1 - ramp(t, 5.68, 6.0)); W.laid(em, 'R', -1, [0.1, lerp(-0.5, 0.36, kl), 0.9], [0.06, lerp(-0.8, -0.95, kl), lerp(-0.5, -0.25, kl)], lg); W.laid(em, 'L', 1, [0.12 + 0.1 * roll(0.05), lerp(-1, -0.72, kl), 0.1 + 0.62 * kl + 0.14 * dr], [0.1, lerp(-1, -0.66, kl), 0.06 - 0.78 * kl + 0.34 * dr], lg);
  // ---- the crutches: stood on their feet, their tops in his armpits (hands on the grips), lifted ahead of him together; let go, over sideways about the
  // foot, a bounce, flat on the floor
  const fw = K.facing(em, _f), k = Math.max(0.01, outBack(lin(t, 0, 0.3)) * (1 - lin(t, D - 0.4, D - 0.15)));
  let cz = CRZ[0], up = 0; CRT.forEach(([a, b], i) => { const u = lin(t, a, b); cz += (CRZ[i + 1] - CRZ[i]) * K.ss(u); up += 0.06 * Math.sin(Math.PI * u); });
  const wind = ramp(t, T_SLIP + 0.1, T_LET) * (1 - ramp(t, T_DOWN, T_DOWN + 0.2));
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const c = em.prop('crutch' + S, () => K.mesh(crutchGeo(), K.VCP(70, 0x777777))); c.visible = t < D - 0.15;
    const sl = sx < 0 ? slip : 0, F = K.onFloor(em, sx * (0.34 + 0.32 * sl), cz + 0.3 * sl, _v2), sc = s * k; F.y += up * s;
    if (t < T_LET) { const T = W.real(em, () => K.shoulder(em, S, bob, _v3)).add(K.dirW(em, ...ARMPIT(sx), _v4).multiplyScalar(s)); stand(c, F, T.sub(F), fw, sc); }
    else { const a0 = ARM0(sx), T = K.at(em, a0[0], a0[1], 0.36, _v3), d0 = _d0.subVectors(T, F).normalize(), h = K.dirW(em, ...FALLTO(sx), _v4).normalize();
      const pm = Math.acos(Math.max(-1, Math.min(1, d0.dot(h)))), u = lin(t, T_LET, T_LET + 0.5), ph = pm * u * u - (u >= 1 ? 0.12 * K.bounces(lin(t, T_LET + 0.5, T_LET + 0.95), 2, 0.35) : 0);
      _ax.crossVectors(d0, h).normalize(); F.y += 0.034 * s * Math.min(1, ph / pm); stand(c, F, d0.applyAxisAngle(_ax, ph), fw, sc); }
    // his arms: on the grips; thrown up and out as he goes; then the floor behind him to sit up off, out in front to get up with
    W.armOn(em, S, sx, 0, 4, 14 + 16 * hop2, 24); W.armTo(em, S, sx, 0, [0.85, 0.5 + 0.35 * Math.sin(t * 21 + sx), 0.3 + 0.3 * Math.cos(t * 21 + sx)], [0.6, 0.85, 0.35], wind); W.armTo(em, S, sx, 0, [0.52, -0.72, -0.5], [0.22, -0.96, -0.2], ramp(t, 5.5, 5.72) * (1 - ramp(t, 6.0, 6.2))); W.armTo(em, S, sx, 0, [0.5 + 0.3 * hop2, -0.18, 0.84], [0.34, 0.12, 0.94], ramp(t, 6.02, 6.2) * (1 - ramp(t, 6.66, 6.96)));
    W.hang(em, A, S, sx, 0); shape(A.hand[S], REST, SPLAY, Math.max(wind, sit * (1 - ramp(t, 6.6, 6.9))));
    if (hk > 0) W.place(em, A, S, _v.set(0, CR_GRIP * sc, 0).applyQuaternion(c.quaternion).add(c.position), FIST, G_AL, G_BK(sx), [sx * 0.7, 0, -0.7], hk * (sx < 0 ? 1 - ramp(t, 2.72, 2.8) : 1), bob, 0, K.GRIP.pole); }
  // the brace, on his right knee all the way through
  const br = em.prop('brace', () => K.mesh(braceGeo(), K.VCP(18, 0x222222))); br.visible = t < D - 0.1; br.userData.k = Math.max(0.01, outBack(lin(t, 0, 0.25)) * (1 - lin(t, D - 0.35, D - 0.1)));
  { const ld = r.parts.lLegR.def; K.wear(em, br, 'lLegR', (ld.a.x - ld.center.x) / s, (ld.a.y - ld.center.y) / s, (ld.a.z - ld.center.z) / s); }
  // on his back, curled up round it: his right hand round the outside of the knee (fingers over the top), his left over
  // the kneecap; then that one slapping the floor
  if (kl > 0) { const kn = W.real(em, () => K.kneeFK(em, 'R', bob, _v5)); W.place(em, A, 'R', _v.copy(kn).add(K.dirW(em, -0.07, 0.01, 0.0, _v4).multiplyScalar(s)), PALM, KR_AL, KR_BK, [-0.9, 0.1, -0.4], kl, bob, 0, K.GRIP.claw);
    W.place(em, A, 'L', _v.copy(kn).add(K.dirW(em, 0.0, 0.045, 0.045, _v4).multiplyScalar(s)), PALM, KL_AL, KL_BK, [0.9, 0.2, -0.2], kl * (1 - tap), bob, 0, K.GRIP.claw);
    if (tap > 0) { W.armTo(em, 'L', 1, 0, [0.88, -0.25, 0.05 + 0.3 * slap], [0.85, -0.3, -0.12 + 0.62 * slap], tap); const l = W.fore(em, 'L'); W.hand(A, 'L', [l.x, l.y, l.z], [0.1, 0.05, 1], tap); shape(A.hand.L, A.hand.L, K.GRIP.flat, tap); } }
  K.face(em, { jaw: Math.max(K.talk(t, 0.3, 0.8, 0.35), K.talk(t, T_SLIP + 0.05, 0.5, 0.8), K.talk(t, 3.6, 1.6, 0.85), 0.3 * kl), shut: Math.max(0.75 * kl, 0.8 * ow), brow: t > T_DOWN ? -0.9 * kl : t > T_SLIP ? 1.0 : -0.3 - 0.5 * ow });
  em.at(t, 0.3, 'a', () => em.say('*HOBBLE* *HOBBLE*')); em.at(t, T_SLIP + 0.05, 'b', () => em.say('WHOA—', null, 'boing')); em.at(t, T_DOWN, 'c', () => em.say('', null, 'thud'));
  em.at(t, T_LET + 0.5, 'e', () => em.say('', null, 'clack')); em.at(t, 3.6, 'd', () => em.say('ARGH! THE KNEE! IT\'S GONE AGAIN!', null, 'sadviolin'));
  const H = W.tipped(A, flip); return { hand: A.hand, along: H.along, back: H.back, bob, flip, full: true };
}

// ---------------------------------------------------------------- BEARD GROWTH
// his beard grows out of the one he's got, in its gingery browns. Round his jaw and chin, the moustache, up to his
// sideburns: made off his own face (the skin there, pushed out from inside his jaw: a little at the cheeks, most at the
// chin; a hairy edge; not over his lips), out from under the skin as it grows. Then the long part off his chin, down
// over his chest and belly: shaped each frame round him as he is (his belly too, however big it's got)
const BEARD = [0xb8a898, 0xd8ccc0, 0xf0e8e0, 0xffffff];      // (tints on top of the picture's browns: a lock a bit darker or lighter)
const curlNoise = (x, y, z, f) => Math.sin(x * f + 1.3 * Math.sin(y * f * 0.7)) * Math.sin(y * f * 1.1 + z * f * 0.6) * Math.sin(z * f + x * 0.8 * f);
const hash = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const _hA = new THREE.Color(BEARD[1]), _hB = new THREE.Color(BEARD[3]), _hC = new THREE.Color(BEARD[0]);
function hairColour(col, n, i) { return col.copy(_hA).lerp(n > 0 ? _hB : _hC, Math.min(1, Math.abs(n) * 1.3)).offsetHSL(0, 0, ((i * 7919) % 13) / 13 * 0.04 - 0.02); }
// hair: wavy strands top to bottom, all the browns (it tiles both ways)
const strandTex = () => K.tex('aw_strands', 256, 256, (c, w, h) => { c.fillStyle = '#7a4426'; c.fillRect(0, 0, w, h); const R = K.rnd(5), cols = ['#4a2310', '#5e2f16', '#7a4424', '#93552c', '#a8693a', '#c08050'];
  for (let i = 0; i < 1100; i++) { const x0 = R() * w, f = 2 * Math.PI * (1 + Math.floor(R() * 3)) / h, ph = R() * 6.3, amp = 1 + R() * 3.5; c.strokeStyle = cols[Math.floor(R() * cols.length)]; c.globalAlpha = 0.4 + R() * 0.55; c.lineWidth = 0.7 + R() * 1.4;
    for (const o of [-w, 0, w]) { if ((o < 0 && x0 < w - amp - 2) || (o > 0 && x0 > amp + 2)) continue; c.beginPath(); for (let y = 0; y <= h; y += 8) { const x = x0 + o + Math.sin(y * f + ph) * amp; y ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } }      // (again past an edge only if it crosses it)
  c.globalAlpha = 1; }, { repeat: [1, 1] });
const beardMat = () => K.lamb('aw_beardM', { map: strandTex(), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
// how much of a place on his head is beard (0-1; the head's frame, per 1.68m; m: his mouth's height)
function beardZone(x, y, z, m) { const ax = Math.abs(x);
  const top = ax >= 0.072 ? -0.015 : ax > 0.034 ? m + 0.026 + (-0.015 - m - 0.026) * Math.pow((ax - 0.034) / 0.038, 0.8) : m + 0.024 + 0.002 * ax / 0.034;
  const lips = (x / 0.027) ** 2 + ((y - m) / 0.0115) ** 2, ear = y > -0.07 ? K.ramp(ax, 0.084, 0.078) : 1;
  return K.ramp(z, -0.016, 0.002) * K.ramp(y, top + 0.004, top - 0.004) * K.ramp(lips, 0.85, 1.3) * K.ramp(y, -0.163, -0.153) * ear; }
const C_JAW = [0, -0.085, 0];      // (inside his jaw: the beard grows out from here)
function jawGeo(em) { const r = em.c.rag, src = r.mesh && r.mesh.geometry; if (!src || !src.index || !r.parts.head) return null;
  return K.geo('aw_beardJaw_' + src.attributes.position.count, () => { const P = src.attributes.position, N = src.attributes.normal, I = src.index, n = P.count, hd = r.parts.head.def, k = (r.height || 1.68) / 1.68, m = K.faceOf(em).mouth;      // (every body of his has its own copy of his model: keyed by the model, not the copy)
    const si = src.attributes.skinIndex, sw = src.attributes.skinWeight, hi = r.defs ? r.defs.findIndex(d => d.name === 'head') : -1, ni = r.bones ? r.bones.findIndex(b => b.name === 'neck') : -1;      // (his chin is on the neck's bones)
    const headShare = (i) => { if (!si || !sw || hi < 0 || !r.coarseOf) return 1; let t = 0; for (let j = 0; j < 4; j++) { const c = r.coarseOf(si.getComponent(i, j)); if (c === hi || c === ni) t += sw.getComponent(i, j); } return t; };
    const W = new Float32Array(n).fill(-1), rel = (i, o) => o.set((P.getX(i) - hd.center.x) / k, (P.getY(i) - hd.center.y) / k, (P.getZ(i) - hd.center.z) / k);
    for (let i = 0; i < n; i++) { rel(i, _v); if (_v.y < -0.175 || _v.y > 0.002 || _v.z < -0.03 || Math.abs(_v.x) > 0.11) continue; W[i] = beardZone(_v.x, _v.y, _v.z, m) * K.ramp(headShare(i), 0.45, 0.8); }
    const map = new Int32Array(n).fill(-1), tri = []; let nv = 0;
    for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (W[a] < 0 || W[b] < 0 || W[c] < 0 || Math.max(W[a], W[b], W[c]) < 0.02) continue;
      for (const q of [a, b, c]) { if (map[q] < 0) map[q] = nv++; tri.push(map[q]); } }
    const p0 = new Float32Array(nv * 3), p1 = new Float32Array(nv * 3), n0 = new Float32Array(nv * 3), col = new Float32Array(nv * 4), uv = new Float32Array(nv * 2), cc = new THREE.Color();
    for (let i = 0; i < n; i++) { const j = map[i]; if (j < 0) continue; rel(i, _v); const { x, y, z } = _v, w = Math.max(0, W[i]);
      // which way it grows: out from inside his jaw (so it never folds over itself), a little along the skin
      _v2.set(x - C_JAW[0], y - C_JAW[1], z - C_JAW[2]).normalize().multiplyScalar(0.65); _v3.set(N.getX(i), N.getY(i), N.getZ(i)); _v2.addScaledVector(_v3, 0.35).normalize();
      const lips = (x / 0.027) ** 2 + ((y - m) / 0.0115) ** 2, nn = curlNoise(x, y, z, 210);
      const T = (0.009 + 0.014 * K.ramp(y, m + 0.02, m - 0.035)) * (y > m + 0.008 && Math.abs(x) < 0.036 ? 1.2 : 1) * (0.55 + 0.45 * K.ramp(lips, 1.2, 2.8)) * Math.pow(w, 0.6) * (1 + 0.28 * nn);
      p0.set([x - _v2.x * 0.002, y - _v2.y * 0.002, z - _v2.z * 0.002], j * 3);      // (to begin with: just under his skin)
      p1.set([x + _v2.x * (0.0012 + T), y + _v2.y * (0.0012 + T), z + _v2.z * (0.0012 + T)], j * 3); n0.set([_v3.x, _v3.y, _v3.z], j * 3);
      hairColour(cc, nn, i); col.set([cc.r, cc.g, cc.b, Math.min(1, Math.max(0, w + 0.34 * (hash(x * 50, y * 50, z * 50) - 0.5)))], j * 4); uv.set([Math.atan2(x, z + 0.02) * 1.6, y * 7], j * 2); }
    const g = new THREE.BufferGeometry(); g.setIndex(tri); g.setAttribute('position', new THREE.BufferAttribute(p1, 3)); g.computeVertexNormals(); const n1 = g.attributes.normal.array.slice();
    g.setAttribute('position', new THREE.BufferAttribute(p0, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n0, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.morphAttributes.position = [new THREE.BufferAttribute(p1, 3)]; g.morphAttributes.normal = [new THREE.BufferAttribute(n1, 3)]; g.computeBoundingSphere(); return g; }); }
// the front of his body (bind pose, the chest's frame, per 1.68m): 1cm steps down from just under his chin; with his
// belly's swell (the fat morph) as well
const _bodies = new Map(), BY0 = 0.2, BN = 80;
function bodyOf(em) { const r = em.c.rag, src = r.mesh && r.mesh.geometry; if (!src || !r.parts.chest) return null; const key = src.attributes.position.count; let b = _bodies.get(key); if (b) return b;
  const P = src.attributes.position, M = src.morphAttributes.position && src.morphAttributes.position[0], rl = src.morphTargetsRelative, cd = r.parts.chest.def, k = (r.height || 1.68) / 1.68;
  const Z0 = new Float32Array(BN).fill(-1), Z1 = new Float32Array(BN).fill(-1);
  for (let i = 0; i < P.count; i++) { const x = (P.getX(i) - cd.center.x) / k; if (Math.abs(x) > 0.1) continue; const bi = Math.round((BY0 - (P.getY(i) - cd.center.y) / k) * 100); if (bi < 0 || bi >= BN) continue;
    const z = (P.getZ(i) - cd.center.z) / k, z1 = M ? (rl ? z + M.getZ(i) / k : (M.getZ(i) - cd.center.z) / k) : z; if (z > Z0[bi]) Z0[bi] = z; if (z1 > Z1[bi]) Z1[bi] = z1; }
  for (const Z of [Z0, Z1]) { for (let i = 0; i < BN; i++) if (Z[i] < -0.5) Z[i] = Math.max(Z[Math.max(0, i - 1)], Z[Math.min(BN - 1, i + 1)]); const c = Z.slice(); for (let i = 0; i < BN; i++) Z[i] = Math.max(c[Math.max(0, i - 1)], c[i], c[Math.min(BN - 1, i + 1)]); }
  b = { Z0, Z1 }; _bodies.set(key, b); return b; }
function bodyZ(B, y, fat) { if (!B) return -1; const f = Math.max(0, Math.min(BN - 1.001, (BY0 - y) * 100)), i = Math.floor(f), u = f - i; if (y > BY0) return -1;
  const a = B.Z0[i] + (B.Z0[i + 1] - B.Z0[i]) * u, b = B.Z1[i] + (B.Z1[i + 1] - B.Z1[i]) * u; return a + (b - a) * Math.min(1.5, fat); }
const smax = (a, b, k) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) / 2;
// the long part: rows down it; round each, the front (rounded, its locks rippling) and the flat back on him
const LR = 22, LF = 12, LB = 6, LN = LF + LB + 1;
function longMesh() { const g = new THREE.BufferGeometry(), n = LR * LN, idx = [], col = new Float32Array(n * 4), uv = new Float32Array(n * 2), c = new THREE.Color();
  for (let i = 0; i < LR - 1; i++) for (let j = 0; j < LN - 1; j++) { const a = i * LN + j, b = a + 1, d = a + LN, e = d + 1; idx.push(a, d, b, b, d, e); }
  for (let i = 0; i < LR; i++) for (let j = 0; j < LN; j++) { const q = i * LN + j; hairColour(c, Math.sin(j * 2.3 + i * 0.7) * Math.cos(i * 1.3 - j), q);
    col.set([c.r, c.g, c.b, i < LR - 1 ? 1 : 0.1 + 0.8 * hash(j % (LN - 1), 3, 7)], q * 4); uv.set([j / (LN - 1) * 2.2, i / (LR - 1) * 3.2], q * 2); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return new THREE.Mesh(g, beardMat()); }
// where it hangs from, under his chin: [up, ahead] from the middle of his own head (it was a number off one head: on another it hung in front of him with a gap)
const _chin = [0, 0]; function chinOf(em) { const F = K.faceOf(em); _chin[0] = F.mouth - 0.024; _chin[1] = F.z(F.mouth - 0.032) - 0.05; return _chin; }
// its row i: how far down (y), half its width, how thick, where its back is (z, the chest's frame)
const ROW = { y: 0, hw: 0, th: 0, zb: 0 };
// (down: how far ahead of his chest's own down straight down is, a metre of it: it hangs off him as he leans over it, and comes in to rest on him as he leans back)
const _dn = new THREE.Vector3(); function down(q) { _dn.set(0, -1, 0).applyQuaternion(q); return Math.max(-0.45, Math.min(0.5, _dn.z / Math.max(0.3, -_dn.y))); }
function rowAt(i, L, g, A, B, fat, zPrev, dn = 0) { const v = i / (LR - 1), y = A.y - v * L;
  ROW.y = y; ROW.hw = (0.058 + 0.042 * g * Math.sin(Math.PI * Math.min(1, v * 1.2))) * (1 - 0.78 * Math.pow(v, 2.4)); ROW.th = (0.032 + 0.03 * g * Math.sin(Math.PI * v * 0.9)) * (1 - 0.6 * Math.pow(v, 3));
  { const y0 = Math.min(1, 0.15 + L / 0.13); ROW.hw *= y0; ROW.th *= Math.min(1, 0.4 + L / 0.13); }      // (a tuft to begin with, not a plate)
  const bz = bodyZ(B, y, fat), zh = A.z - 0.028; ROW.zb = Math.max(zPrev > -0.9 ? zPrev + dn * L / (LR - 1) : zPrev, bz < -0.5 ? zh + Math.min(0, dn) * v * L : smax(zh + Math.min(0, dn) * v * L, bz + 0.013, 0.03)); return ROW; }      // (it hangs: never tucks back in under his belly)
const _A = new THREE.Vector3(), _cq = new THREE.Quaternion(), _cqi = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _cp = new THREE.Vector3();
function shapeLong(em, lm, L, g, t) { const r = em.c.rag, s = K.kH(em), B = bodyOf(em), fat = (r.mesh && r.mesh.morphTargetInfluences && r.mesh.morphTargetInfluences[0]) || 0;
  r.partQuat('chest', _cq); r.pos('chest', _cp); _cqi.copy(_cq).invert(); r.partQuat('head', _hq);
  const CH = chinOf(em); r.pos('head', _A).add(_v.set(0, CH[0] * s, CH[1] * s).applyQuaternion(_hq)).sub(_cp).applyQuaternion(_cqi).divideScalar(s);      // (under his chin, inside the beard there)
  const pos = lm.geometry.attributes.position, a = pos.array; const dn = down(_cqi); let zp = -1;
  for (let i = 0; i < LR; i++) { const R = rowAt(i, L, g, _A, B, fat, zp, dn), v = i / (LR - 1), sw = Math.sin(t * 2.1) * 0.012 * v * v * g; zp = R.zb;
    for (let j = 0; j < LN; j++) { const jj = j % (LN - 1); let x, z;
      if (jj <= LF) { const sx = -1 + 2 * jj / LF; x = sx * R.hw + Math.sin(i * 1.7 + jj * 2.1) * 0.003 * v; z = R.zb + R.th * Math.sqrt(Math.max(0, 1 - sx * sx)) + 0.004 * Math.sin(sx * 11 + i * 0.9) * (1 - sx * sx); }
      else { const sx = 1 - 2 * (jj - LF) / LB; x = sx * R.hw * 0.94; z = R.zb; }
      _v.set(x + sw, R.y, z).multiplyScalar(s).applyQuaternion(_cq).add(_cp); a.set([_v.x, _v.y, _v.z], (i * LN + j) * 3); } }
  pos.needsUpdate = true; lm.geometry.computeVertexNormals(); lm.geometry.computeBoundingSphere(); lm.position.set(0, 0, 0); lm.quaternion.identity(); lm.scale.setScalar(1); }
// where his palm goes on the front of it: u 0 at his chin, 1 at the end
function strokeAt(em, u, L, g, off, out, bob = 0, x = 0) { const r = em.c.rag, F = K.faceOf(em), yc = F.mouth - 0.032, d = u * (L + 0.03);
  if (d < 0.03 || !r.parts.chest) return K.onHead(em, x - 0.004, yc - d * 0.6, F.z(yc) + 0.004 + 0.022 * g + 0.016 + off, out, bob);
  const hd = r.parts.head.def, cd = r.parts.chest.def, k = (r.height || 1.68) / 1.68, A = _v6.set((hd.center.x - cd.center.x) / k, (hd.center.y - cd.center.y) / k + chinOf(em)[0], (hd.center.z - cd.center.z) / k + chinOf(em)[1]);
  const i = Math.min(LR - 1, (d - 0.03) / Math.max(0.01, L) * (LR - 1)), B = bodyOf(em), fat = (r.mesh && r.mesh.morphTargetInfluences && r.mesh.morphTargetInfluences[0]) || 0;
  const dn = down(_cqi.copy(r.pose.chest).invert()); let zp = -1; for (let q = 0; q <= Math.floor(i); q++) zp = rowAt(q, L, g, A, B, fat, zp, dn).zb; const R = rowAt(i, L, g, A, B, fat, zp, 0);
  return K.onBody(em, 'chest', x - 0.004, R.y, R.zb + R.th + 0.016 + off, out, bob); }
function beardMesh(em) { const g = new THREE.Group(), j = jawGeo(em); if (j) g.add(K.mesh(j, beardMat(), 'jaw')); return g; }
// how he moves (made again 1 January 2027; the beard, what's said and when as they were; it comes in three goes, each with its word):
//   0.0  a think: weight on one hip, his chin in his hand, that elbow in the other
//   1.15 NOVEMBER: out it comes, and he jumps back from it, hands off: what's that? A feel of it, one hand, then the other: that's all right, that
//   2.25 DECEMBER: it pushes his chin up and him up on his toes; down it hand over hand, like a rope
//   3.25 THE WHOLE YEAR: it pours down him, his knees giving under the weight; round he goes to show it you from the side, smoothing it down with both hands
//   4.4  one foot, the other, planted wide, fists on his hips, his chin thrown up: BEHOLD. This side, that side
const _bf = feet(), _bh = hands(), GROW = [[0.5, 1.0, 0.08], [1.15, 1.6, 0.24], [2.25, 2.8, 0.3], [3.25, 4.1, 0.38]];
export function beard(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 7.0, st = W.stood(em);
  let grow = 0; for (const [a, b, k] of GROW) grow += k * K.ss(lin(t, a, b)); const g = Math.min(1, grow + Math.max(0, Math.sin(t * 9)) * 0.03 * (grow > 0 && grow < 1 ? 1 : 0)), L = 0.02 + g * 0.48;
  const proud = ramp(t, 4.4, 4.74) * (1 - ramp(t, D - 0.6, D - 0.2)), think = ramp(t, 0.04, 0.34) * (1 - ramp(t, 1.14, 1.26)), jump = bump(t, 1.14, 1.28, 1.34, 1.54), eye = bump(t, 1.3, 1.46, 1.6, 1.8), rise = bump(t, 2.24, 2.44, 2.54, 2.76), pour = bump(t, 3.24, 3.5, 3.66, 3.96), side = ramp(t, 3.56, 3.84) * (1 - ramp(t, 4.3, 4.56)), h = 0.95 * side, toss = bump(t, 4.56, 4.7, 4.76, 5.0), vain = (d) => bump(t - d, 4.96, 5.16, 5.36, 5.56) - bump(t - d, 5.5, 5.7, 5.9, 6.12), nod = Math.sin((t - 1.7) * 9) * bump(t, 1.7, 1.84, 2.06, 2.2), mull = (d) => Math.sin((t - d) * 5.2) * think;
  const Lf = W.paces(s, [[0.1, 0.26, 0.02, 0, 0.1, 0.05, 1.1], [1.2, 1.36, 0.03, -0.14, 0.1, 0.08, 1.2], [1.86, 2.04, 0.02, 0.0, 0.05, 0.06, 1.1], [3.02, 3.18, 0.03, 0.02, 0.1, 0.06, 1.25], [3.6, 3.78, 0.0, -0.04, 0.95, 0.07, 1.1], [4.44, 4.62, 0.03, 0.05, 0.1, 0.1, 1.4], [6.42, 6.58, 0, 0, 0, 0.05]]), Rf = W.paces(s, [[0.3, 0.44, -0.02, 0.03, -0.2, 0.05, 1.1], [1.14, 1.28, -0.03, -0.12, -0.1, 0.09, 1.2], [2.06, 2.22, -0.02, 0.02, -0.05, 0.06, 1.1], [3.16, 3.3, -0.03, 0.0, -0.1, 0.05, 1.25], [3.74, 3.9, -0.02, 0.05, 0.8, 0.07, 1.05], [4.28, 4.46, -0.03, 0.05, -0.1, 0.11, 1.4], [6.26, 6.42, 0, 0, 0, 0.05]]);
  const wt = W.steps(_bf, st, t, Lf, Rf, s), ho = Math.sin((t - 2.56) * Math.PI / 0.2) * bump(t, 2.5, 2.66, 3.0, 3.16), w = Math.max(-1, Math.min(1, 0.7 * wt + 0.75 * think + 0.25 * mull(0) + 0.5 * ho + 0.7 * vain(0) + 0.35 * Math.sin(t * 2.6) * eye));
  W.over(_bf, st, w, 1.05); _bf.shift += s * (-0.07 * jump - 0.03 * eye + 0.03 * rise - 0.04 * pour + 0.03 * proud); _bf.bob = s * (0.01 - 0.05 * jump - 0.025 * eye + 0.05 * rise - 0.1 * pour - 0.02 * Math.abs(ho) + 0.025 * toss - 0.05 * bump(t, 4.36, 4.48, 4.52, 4.66) + 0.018 * Math.abs(Math.sin(t * 7)) * proud);
  _bf.L.th = Math.max(_bf.L.th, 0.6 * rise, 0.25 * Math.max(0, -w)); _bf.R.th = Math.max(_bf.R.th, 0.6 * rise, 0.25 * Math.max(0, w));
  W.pose(P.pelvis, h * 0.8, 4 * jump - 5 * rise + 3 * pour - 4 * proud, 5 * ho + 6 * vain(0.02), -7 * w); W.pose(P.chest, h, -3 * think + 15 * jump + 9 * eye - 11 * rise + 9 * pour + 7 * Math.abs(ho) - 10 * proud - 7 * toss + 3 * nod, 8 * mull(0.06) - 7 * ho + 12 * vain(0.06), 8 * w + 4 * mull(0.1));
  W.pose(P.head, h, -5 * think + 17 * jump + 19 * eye - 11 * rise + 9 * pour + 7 * side + 8 * nod - 7 * proud - 15 * toss + 6 * Math.abs(ho), 14 * mull(0.1) + 5 * ho - 20 * side * (1 - ramp(t, 4.0, 4.2)) + 24 * vain(0.1), -6 * w + 9 * mull(0.14) + 6 * nod + 5 * vain(0.14));
  const bob = W.plant(em, st, _bf), A = _bh;
  // the beard: the part round his face out of his skin; the long part down him
  const bd = em.prop('beard', () => beardMesh(em)); bd.visible = t < D - 0.1; bd.userData.k = 1;
  let jaw = bd.getObjectByName('jaw'); if (!jaw) { const j = jawGeo(em); if (j) { jaw = K.mesh(j, beardMat(), 'jaw'); bd.add(jaw); } }
  if (jaw && jaw.morphTargetInfluences) jaw.morphTargetInfluences[0] = g * (1 - ramp(t, D - 0.45, D - 0.12));
  K.wear(em, bd, 'head', 0, 0, 0);
  const lm = em.prop('beardLong', longMesh), out = 1 - ramp(t, D - 0.45, D - 0.12); lm.visible = g > 0.07 && t < D - 0.1 && !!bodyOf(em);
  if (lm.visible) K.late(em, () => { if (lm.parent) shapeLong(em, lm, 0.02 + (L - 0.02) * out, g * out, t); });
  // ---- his hands. A stroke: on the beard at the top, down it, off it and up again; each hand's own goes [from, to]
  const go = (list) => { let k = 0, u = 0, off = 1; for (const [a, b, n = 1] of list) { const on = ramp(t, a - 0.16, a) * (1 - ramp(t, b, b + 0.16)); if (on > k) { const q = lin(t, a, b) * n, f = q % 1, dn = f < 0.68 || q >= n; k = on; u = q >= n ? 1 : dn ? K.ss(f / 0.68) : 1 - K.ss((f - 0.68) / 0.32); off = dn && t < b ? 0 : 1; } } return [k, u, off]; };
  const gR = go([[0.3, 1.1, 2], [1.66, 1.96], [2.5, 2.74], [2.94, 3.16], [3.44, 4.34, 2]]), gL = go([[1.92, 2.2], [2.72, 2.96], [3.6, 4.34, 1.5]]);
  for (const [S, sx, [k, u, off]] of [['R', -1, gR], ['L', 1, gL]]) { W.armOn(em, S, sx, h, 5 * ho * sx, 11 + 8 * eye, 26); W.armTo(em, S, sx, h, [0.66, -0.5, 0.3], [0.42, 0.55, 0.72], Math.max(jump, 0.4 * eye, 0.85 * rise)); W.hang(em, A, S, sx, h); shape(A.hand[S], REST, SPLAY, Math.max(jump, rise));
    if (S === 'L' && think > 0) W.place(em, A, 'L', W.pt(em, _bf, h, -0.16, 1.1, 0.24, _v5), W.PALM, [-0.9, 0.12, 0.25], [0, -0.55, 0.8], [0.9, -0.75, 0.15], think, bob, h, K.GRIP.cradle);      // (that elbow in it, his forearm well clear of his front)
    if (k > 0) W.place(em, A, S, W.real(em, () => strokeAt(em, u, L, g, 0.012 + 0.035 * off, _v4, bob, sx * (gL[0] > 0.3 && gR[0] > 0.3 ? 0.03 : 0))), PALM, [-sx * 0.7, -0.62, -0.05], [-sx * 0.05, 0.25, 1], [sx * 0.85, -0.5, 0.35], k, bob, h, K.GRIP.claw);
    if (proud > 0) { W.place(em, A, S, W.real(em, () => K.onBody(em, 'pelvis', sx * 0.2, 0.1, -0.01, _v, bob)), FIST, [-sx * 0.3, -0.6, 0.75], [sx * 0.95, 0.2, 0.2], [sx, 0.1, -0.3], proud, bob, 0, K.GRIP.fist); } }
  K.face(em, { jaw: Math.max(K.talk(t, 1.2, 0.9, 0.4), K.talk(t, 2.3, 0.7, 0.4), K.talk(t, 3.3, 0.9, 0.4), K.talk(t, 4.6, 1.2, 0.6)), brow: 0.2 + 0.5 * proud + 0.6 * Math.max(jump, rise, pour), shut: 0.25 * think, smile: 0.7 * proud + 0.4 * side });
  em.at(t, 0.3, 'a', () => em.say('*strokes chin*')); em.at(t, 1.2, 'b', () => em.say('NO-SHAVE NOVEMBER...', null, 'grow')); em.at(t, 2.3, 'c', () => em.say('...DECEMBER...', null, 'grow'));
  em.at(t, 3.3, 'd', () => em.say('...THE WHOLE YEAR', null, 'grow')); em.at(t, 4.6, 'e', () => em.say(' BEHOLD. THE BEARD.', null, 'cheer'));
  return { hand: A.hand, along: A.along, back: A.back, bob };
}

// ---------------------------------------------------------------- TROPHY CABINET
// a tall, narrow glass-fronted display cabinet in dark wood (plinth, cornice, THFC TROPHIES on a navy board), its glass
// shelves bare: one small silver cup, 2008, under the cobwebs. Its frame: the floor at its middle, the glass door +z,
// hinged on its +x side (away from him), the knob by him. A tumbleweed rolls out
const CW = 0.62, CH = 1.75, CD = 0.38;
const cabGeo = () => K.geo('aw_cab', () => { const p = [], wd = 0x4a2e1b, dk = 0x23160d, lt = 0x6b4630;
  p.push(part(new THREE.BoxGeometry(CW + 0.04, 0.1, CD + 0.03), dk, [0, 0.05, 0.005]));
  for (const sx of [-1, 1]) p.push(part(new THREE.BoxGeometry(0.03, CH - 0.14, CD), wd, [sx * (CW / 2 - 0.015), 0.1 + (CH - 0.14) / 2, 0]));
  p.push(part(new THREE.BoxGeometry(CW, 0.04, CD), wd, [0, CH - 0.06, 0]), part(new THREE.BoxGeometry(CW + 0.06, 0.05, CD + 0.05), lt, [0, CH - 0.02, 0.01]), part(new THREE.BoxGeometry(CW + 0.03, 0.025, CD + 0.03), wd, [0, CH - 0.055, 0.005]));
  p.push(part(new THREE.BoxGeometry(CW - 0.06, CH - 0.14, 0.015), 0x1d120b, [0, 0.1 + (CH - 0.14) / 2, -CD / 2 + 0.008]), part(new THREE.BoxGeometry(CW - 0.06, 0.02, CD - 0.02), wd, [0, 0.11, 0]));
  for (const y of [0.52, 0.95]) p.push(part(new THREE.BoxGeometry(CW - 0.06, 0.012, CD - 0.06), 0xb9c9cf, [0, y, -0.01]));      // (glass shelves, a hint of green at the edge)
  p.push(part(new THREE.BoxGeometry(CW - 0.06, 0.012, CD - 0.06), 0xb9c9cf, [0, 1.36, -0.01]), part(new THREE.BoxGeometry(CW, 0.13, 0.03), wd, [0, CH - 0.145, CD / 2 - 0.015]));
  // the cup: a little silver one with two handles on a black base, on the middle shelf
  const cup = K.lathe([[0.0001, 0], [0.028, 0], [0.028, 0.018], [0.02, 0.022], [0.007, 0.03], [0.006, 0.055], [0.012, 0.062], [0.03, 0.08], [0.036, 0.11], [0.034, 0.112], [0.0001, 0.1]], 24);
  p.push(part(new THREE.BoxGeometry(0.06, 0.03, 0.06), 0x111111, [0.08, 0.966 + 0.015, -0.03]), part(cup, 0xd9dde2, [0.08, 0.996, -0.03]));
  for (const sx of [-1, 1]) p.push(part(new THREE.TorusGeometry(0.016, 0.0035, 6, 14, Math.PI), 0xd9dde2, [0.08 + sx * 0.034, 1.085, -0.03], [0, 0, -sx * Math.PI / 2]));
  return merge(p); });
const doorGeo = () => K.geo('aw_cabDoor', () => { const p = [], wd = 0x5a3824, W = CW - 0.02, H = CH - 0.32;
  p.push(part(new THREE.BoxGeometry(0.035, H, 0.025), wd, [-0.0175, H / 2, 0]), part(new THREE.BoxGeometry(0.035, H, 0.025), wd, [-W + 0.0175, H / 2, 0]));
  p.push(part(new THREE.BoxGeometry(W, 0.035, 0.025), wd, [-W / 2, 0.0175, 0]), part(new THREE.BoxGeometry(W, 0.035, 0.025), wd, [-W / 2, H - 0.0175, 0]));
  p.push(part(new THREE.SphereGeometry(0.012, 12, 8), 0xc9a24a, [-W + 0.03, H * 0.52, 0.025]), part(new THREE.CylinderGeometry(0.005, 0.006, 0.014, 10), 0xc9a24a, [-W + 0.03, H * 0.52, 0.014], [Math.PI / 2, 0, 0]));
  for (const y of [0.15, H - 0.15]) p.push(part(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 10), 0xc9a24a, [0.002, y, -0.004]));
  return merge(p); });
const glassGeo = () => K.geo('aw_cabGlass', () => new THREE.PlaneGeometry(CW - 0.08, CH - 0.39).translate(-(CW - 0.02) / 2, (CH - 0.32) / 2, 0.002));
const plaqueTex = () => K.tex('aw_thfc', 512, 96, (c, w, h) => { c.fillStyle = '#132257'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9a24a'; c.lineWidth = 6; K.rrect(c, 6, 6, w - 12, h - 12, 10); c.stroke();
  K.txt(c, 'THFC TROPHIES', w / 2, h / 2 + 3, 52, '#ffffff', { max: w - 60 }); });
const plaqueGeo = () => K.geo('aw_thfcG', () => new THREE.PlaneGeometry(CW - 0.08, 0.1).translate(0, CH - 0.145, CD / 2 + 0.0015));
const tagGeo = () => K.geo('aw_2008G', () => new THREE.PlaneGeometry(0.05, 0.022).translate(0, 0.981, -0.03 + 0.0305));
const tagTex = () => K.tex('aw_2008', 128, 56, (c, w, h) => { c.fillStyle = '#c9a24a'; c.fillRect(0, 0, w, h); K.txt(c, '2008', w / 2, h / 2 + 2, 40, '#111111'); });
// cobwebs: a web picture (spokes and a spiral, see-through between) in the top corners and over the cup
const webTex = () => K.tex('aw_web', 256, 256, (c, w, h) => { c.strokeStyle = 'rgba(235,235,235,0.95)'; c.lineWidth = 2.2; const cx = 8, cy = 8;
  for (let a = 0; a <= 8; a++) { const t = (a / 8) * Math.PI / 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(t) * 250, cy + Math.sin(t) * 250); c.stroke(); }
  c.lineWidth = 1.6; for (let k = 1; k < 10; k++) { c.beginPath(); for (let a = 0; a <= 8; a++) { const t = (a / 8) * Math.PI / 2, rr = k * 24 + Math.sin(a * 2 + k) * 4 - (a % 2) * 5; const x = cx + Math.cos(t) * rr, y = cy + Math.sin(t) * rr; a ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } });
const webGeo = () => K.geo('aw_webG', () => { const pl = (w, h, x, y, z, ry, rz) => new THREE.PlaneGeometry(w, h).translate(w / 2, -h / 2, 0).rotateZ(rz).rotateY(ry).translate(x, y, z);
  return merge([pl(0.2, 0.2, -CW / 2 + 0.03, CH - 0.09, -0.06, 0.5, 0), pl(0.2, 0.2, CW / 2 - 0.03, CH - 0.09, -0.06, -0.5, -Math.PI / 2), pl(0.13, 0.13, 0.03, 1.34, 0.0, 0.2, 0), pl(0.12, 0.12, -CW / 2 + 0.03, 0.95, 0.0, 0.7, Math.PI / 2)]); });
function cabMesh() { const g = new THREE.Group(); g.add(K.mesh(cabGeo(), K.VCP(30, 0x333333)), K.mesh(plaqueGeo(), K.lamb('aw_thfcM', { map: plaqueTex() }), 'plq')); const tg = K.mesh(tagGeo(), K.lamb('aw_2008M', { map: tagTex() }), 'tag'); tg.position.x = 0.08; g.add(tg);
  g.add(K.mesh(webGeo(), K.lamb('aw_webM', { map: webTex(), alphaTest: 0.4, side: THREE.DoubleSide })));
  const d = new THREE.Group(); d.name = 'door'; d.position.set(CW / 2 - 0.01, 0.13, CD / 2 + 0.013); d.add(K.mesh(doorGeo(), K.VCP(30, 0x333333)), K.mesh(glassGeo(), K.phong('aw_glass', { color: 0xdcefff, transparent: true, opacity: 0.16, depthWrite: false, shininess: 120, specular: 0xffffff, side: THREE.DoubleSide }))); g.add(d); return g; }
// the tumbleweed: a ball of dry, tangled, thin twigs
const tumbleGeo = () => K.geo('aw_tumble', () => { const p = [], R = K.rnd(7), cols = [0x9c7a4a, 0xb8955e, 0x7d5f36, 0xa88656];
  for (let i = 0; i < 30; i++) { const a = R() * Math.PI * 2, b = Math.acos(2 * R() - 1), rr = i < 22 ? 0.13 + R() * 0.03 : 0.05 + R() * 0.06, pts = [];
    const ax = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), v0 = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a));
    for (let k = 0; k <= 5; k++) { const v = v0.clone().applyAxisAngle(ax, k * 0.45).multiplyScalar(rr * (1 + Math.sin(k * 2 + i) * 0.08)); pts.push([v.x, v.y, v.z]); }
    p.push(part(K.tube(pts, 0.0032, 10, 3), cols[i % 4])); }
  return merge(p); });
const CAB_AT = [0.74, 0.0];      // (beside him, a touch ahead; the emote camera stands back for it: CHAR_EMOTES cam)
function cabSide(em) { if (em._aws) return em._aws; let pick = 1;
  for (const sd of [1, -1]) { let ok = true; for (const [x, z] of [[0, 0], [-0.3, -0.18], [0.3, -0.18], [-0.3, 0.2], [0.3, 0.2], [0.3, 0.9]]) { K.onFloor(em, sd * (CAB_AT[0] + x), CAB_AT[1] + z, _v); if (!K.roomAt(em, _v.x, _v.z, 0.05, 0.1, 1.6)) { ok = false; break; } } if (ok) { pick = sd; break; } }
  em._aws = pick; em.onStop(() => { em._aws = null; }); return pick; }
// how he moves (made again 1 January 2027; the cabinet, the tumbleweed, what's said and when as they were; he used to stand with an arm through the side of it):
//   0.0  his hands rubbed together; over to it in three steps, LET'S HAVE A LOOK; 0.82 the knob, and he backs off round it as the door swings
//   1.15 the dust gets him: back he rocks, wafting at it; 1.6 in he leans, a hand on his knee: top shelf, middle, bottom...
//   2.3  something goes past his feet: a foot up out of its way, and he watches it all the way off
//   2.65 round to you: NOTHING SINCE 2008, palms up, shoulders up, twice
//   3.6  it gets to him: back to it, a hand over his eyes, shaking his head, a sad pat on the side of it; a breath, and home
const _pf = feet(), _ph = hands();
export function spurs(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 6.0, yaw = r.yaw, sd = cabSide(em), S = sd > 0 ? 'L' : 'R', O = sd > 0 ? 'R' : 'L', st = W.stood(em);
  const rub = bump(t, 0.0, 0.14, 0.38, 0.56), open = ramp(t, 0.86, 1.46), grab = ramp(t, 0.58, 0.82) * (1 - ramp(t, 1.28, 1.46)), dust = bump(t, 1.14, 1.3, 1.5, 1.72), peer = ramp(t, 1.56, 1.8) * (1 - ramp(t, 2.24, 2.5)), lift = bump(t, 2.32, 2.48, 2.56, 2.7), tw = lin(t, 1.6, 4.4), watch = ramp(t, 2.24, 2.42) * (1 - ramp(t, 2.72, 2.96)), shrug = ramp(t, 2.66, 2.88) * (1 - ramp(t, 3.48, 3.7)), sh2 = bump(t, 2.68, 2.84, 2.96, 3.12) + bump(t, 3.1, 3.22, 3.32, 3.5), slump = ramp(t, 3.6, 4.0) * (1 - ramp(t, 5.02, 5.3)), shake = (d) => Math.sin((t - d - 3.95) * 9) * bump(t, 3.95, 4.12, 4.7, 4.95), pats = Math.abs(Math.sin((t - 4.28) * Math.PI / 0.26)), pat = ramp(t, 4.06, 4.26) * (1 - ramp(t, 4.84, 5.04)), sigh = bump(t, 4.96, 5.12, 5.18, 5.4);
  const turn = (d) => 0.95 * ramp(t - d, 0.34, 0.78) + 0.35 * ramp(t - d, 1.5, 1.7) - 0.25 * ramp(t - d, 2.2, 2.4) - 0.95 * ramp(t - d, 2.5, 2.84) + 0.75 * ramp(t - d, 3.66, 3.98) - 0.85 * ramp(t - d, 5.06, 5.4), h = sd * turn(0.02);
  const side = (q) => q.map(([a, b, x, z, y, u, wd]) => [a, b, x * sd, z, y * sd, u == null ? 0.07 : u, wd || 1]), N = W.paces(s, side([[0.46, 0.64, 0.04, 0.2, 0.85], [1.02, 1.18, -0.08, 0.26, 0.95], [1.56, 1.74, 0.1, 0.38, 1.2, 0.07, 1.15], [2.56, 2.76, -0.06, 0.12, 0.15, 0.08, 1.15], [3.62, 3.8, 0.0, 0.1, 0.7], [5.1, 5.28, 0, 0, 0]])), F = W.paces(s, side([[0.28, 0.46, 0.0, 0.12, 0.5], [0.66, 0.84, 0.02, 0.24, 1.0], [1.2, 1.36, -0.14, 0.24, 0.9], [1.72, 1.88, 0.07, 0.4, 1.15, 0.06, 1.15], [2.3, 2.6, -0.1, 0.1, 0.5, 0.16, 1.1], [3.8, 3.98, -0.02, 0.12, 0.75], [5.3, 5.46, 0, 0, 0]]));
  const wt = W.steps(_pf, st, t, sd > 0 ? N : F, sd > 0 ? F : N, s), w = Math.max(-1, Math.min(1, 0.75 * wt + sd * (0.3 * grab + 0.35 * peer - 0.2 * dust + 0.35 * slump * (1 - 0.5 * pat)) + 0.5 * sh2 * Math.sin(t * 5) + 0.3 * Math.sin(t * 20) * rub));
  W.over(_pf, st, w, 1); const c0 = Math.cos(h), s0 = Math.sin(h), go = s * (0.06 * grab * (1 - open) - 0.09 * dust - 0.06 * peer + 0.03 * slump); _pf.shift += go * c0; _pf.sway += go * s0;
  _pf.bob = s * (0.012 + 0.02 * rub - 0.03 * grab - 0.03 * dust - 0.13 * peer - 0.02 * lift - 0.03 * bump(t, 2.66, 2.74, 2.78, 2.9) + 0.02 * sh2 - 0.055 * slump - 0.02 * pats * pat + 0.025 * sigh); _pf.L.th = Math.max(_pf.L.th, 0.4 * rub + 0.3 * Math.max(0, -w)); _pf.R.th = Math.max(_pf.R.th, 0.4 * rub + 0.3 * Math.max(0, w));
  const top = 1 - 2 * lin(t, 1.72, 2.2), nose = Math.sin((t - 1.16) * 20) * dust;
  W.pose(P.pelvis, h * 0.85, 7 * grab * (1 - open) - 4 * dust + 17 * peer + 3 * slump, 0, -6 * w); W.pose(P.chest, h, -3 * rub + 12 * grab * (1 - open) - 15 * dust + 22 * peer + 5 * lift - 5 * shrug + 22 * slump - 9 * sigh, 7 * Math.sin((t - 0.02) * 20) * rub - sd * 9 * open * grab + sd * 12 * dust - sd * 14 * watch, 7 * w + 5 * shake(0.05) * 0.6 + sd * 8 * peer);
  // (his eyes: on the knob; away from the dust; up the shelves and down; then on the tumbleweed, wherever it's got to)
  const R0 = 0.166 * s, d = tw * 3.2, ox = sd * CAB_AT[0] - sd * Math.max(0, d - 0.72), oz = CAB_AT[1] + Math.min(d, 0.72), see = Math.atan2(ox * s - _pf.sway, oz * s - _pf.shift + 0.12 * s) / DEG - h / DEG, eye = Math.max(-66, Math.min(66, see));
  W.pose(P.head, h, 6 * rub + 11 * grab + 2 * dust - (7 + 11 * top) * peer + 20 * watch - 5 * shrug + 17 * slump - 15 * sigh, sd * 9 * grab - sd * 34 * dust + 7 * nose + sd * 5 * peer * Math.sin(t * 7) + eye * watch * 0.9 + 24 * shake(0) - 5 * sh2, -6 * w - sd * 9 * peer + 11 * shrug * Math.sin(t * 5) - 5 * shake(0.1));
  const bob = W.plant(em, st, _pf), A = _ph;
  for (const [H, sx] of [['L', 1], ['R', -1]]) { W.armOn(em, H, sx, h, 9 * slump, 13, 24 - 10 * slump); W.hang(em, A, H, sx, h); shape(A.hand[H], REST, REST, 1);
    if (rub > 0) W.place(em, A, H, W.pt(em, _pf, h, sx * 0.02, 1.16 + sx * 0.02 * Math.sin(t * 40), 0.34 + sx * 0.02 * Math.cos(t * 40), _v5), W.PALM, [-sx * 0.35, 0.42, 0.84], [sx * 0.95, 0.1, 0.3], [sx * 0.9, -0.8, 0.1], rub, bob, h, K.GRIP.flat); }
  const sf = -sd;      // (which side his hand away from the cabinet's on)
  if (dust > 0) { W.armTo(em, O, sf, h, [0.5, -0.28, 0.72], [-0.12 + 0.5 * nose, 0.8, 0.5], dust); W.hang(em, A, O, sf, h, 1); shape(A.hand[O], A.hand[O], K.GRIP.flat, dust); }
  if (peer > 0) for (const [H, sx] of [['L', 1], ['R', -1]]) { const kn = W.real(em, () => K.kneeFK(em, H, bob, _v5)); kn.y += 0.05 * s; W.place(em, A, H, kn, W.PALM, [-sx * 0.1, -0.5, 0.85], [sx * 0.25, 0.85, 0.45], [sx * 0.95, 0.2, -0.3], peer, bob, h, K.GRIP.cradle); }
  if (lift > 0) for (const [H, sx] of [['L', 1], ['R', -1]]) { W.armTo(em, H, sx, h, H === S ? [0.3, -0.8, 0.5] : [0.8, -0.5, 0.1], H === S ? [-0.1, 0.1, 0.98] : [0.72, 0.2, 0.5], lift); W.hang(em, A, H, sx, h); shape(A.hand[H], REST, SPLAY, lift); }
  const cab = em.prop('cab', cabMesh), k = Math.max(0.01, outBack(lin(t, 0, 0.3)) * (1 - lin(t, D - 0.4, D - 0.15))); cab.visible = t < D - 0.15;
  K.onFloor(em, sd * CAB_AT[0], CAB_AT[1], cab.position); cab.rotation.set(0, yaw, 0); cab.scale.set(sd * s * k, s * k, s * k);      // (the other way round on his right, hinges on the far side; the writing turned back the right way)
  for (const nm of ['plq', 'tag']) { const o = cab.getObjectByName(nm); if (o) o.scale.x = sd; }
  const door = cab.getObjectByName('door'); if (door) door.rotation.y = open * 1.75;
  // his hand on the knob (it goes round with the door)
  if (grab > 0) { const a = open * 1.75, kx = -(CW - 0.02) + 0.03, ky = 0.13 + (CH - 0.32) * 0.52, kz = 0.06;      // (the knob on the door, his fist just in front of it)
    const lx = CW / 2 - 0.01 + kx * Math.cos(a) + kz * Math.sin(a), lz = CD / 2 + 0.013 - kx * Math.sin(a) + kz * Math.cos(a);
    _v.set(sd * lx, ky, lz).multiplyScalar(s * k).applyAxisAngle(UP, yaw).add(cab.position);
    W.place(em, A, S, _v, FIST, [-sd * 0.1, -0.1, 0.98], [sd * 0.3, 0.92, 0.1], [sd * 0.8, -0.6, -0.2], grab, bob, h, K.GRIP.claw); }
  // dust off the shelves as it opens
  const pf = C.puff(em, 'dust', 10); C.puffAt(pf, _v.set(0, 1.05 * s, (CD / 2 + 0.08) * s).applyAxisAngle(UP, yaw).add(cab.position), 0.55 * s, lin(t, 1.0, 1.9));
  // the shrug: palms up, out at his sides, up with his shoulders
  if (shrug > 0) for (const [H, sx] of [['L', 1], ['R', -1]]) W.place(em, A, H, W.pt(em, _pf, h, sx * 0.42, 1.1 + 0.07 * sh2, 0.3, _v), PALM, SH_AL(sx), SH_BK, [sx * 0.5, -0.85, -0.25], shrug, bob, h, K.GRIP.cradle);
  // a hand over his eyes; the other on the side of the cabinet, patting it
  if (slump > 0) { W.place(em, A, O, W.real(em, () => K.onHead(em, 0, -0.005, 0.135, _v, bob)), W.PALM, [-sf * 0.72, 0.6, 0.1], [-sf * 0.1, 0.15, 1], [sf * 0.75, -0.9, 0.35], slump, bob, h, K.GRIP.cradle);
    if (pat > 0) { _v.set(-sd * (CW / 2 + 0.05 + 0.07 * pats), 1.2, 0.08).multiplyScalar(s).applyAxisAngle(UP, yaw).add(cab.position); W.place(em, A, S, _v, W.PALM, [-sd * 0.05, 0.8, 0.6], [-sd, 0, 0], [-sd * 0.1, -0.9, -0.4], pat, bob, 0, K.GRIP.flat); } }
  // the tumbleweed: off the bottom shelf, out onto the floor, rolling away across in front of him
  const tb = em.prop('tumble', () => K.mesh(tumbleGeo(), K.VC())); tb.visible = t > 1.6 && t < 4.45; tb.userData.k = 1;
  if (tb.visible) { const hop = Math.abs(Math.sin(d * 5)) * 0.09 * s * Math.max(0.3, 1 - tw);
    K.onFloor(em, ox, oz, tb.position); tb.position.y += R0 + hop + (d < 0.35 ? (0.12 - d * 0.34) * s : 0); tb.scale.setScalar(s * (t < 1.75 ? lin(t, 1.6, 1.75) : 1 - lin(t, 4.25, 4.45)) + 0.001);
    const dir = d < 0.72 ? K.dirW(em, 0, 0, 1, _v3) : K.dirW(em, -sd, 0, 0, _v3); _v2.crossVectors(UP, dir).normalize(); tb.quaternion.setFromAxisAngle(_v2, d / 0.15); }
  K.face(em, { jaw: Math.max(K.talk(t, 0.3, 1.2, 0.45), K.talk(t, 2.6, 1.4, 0.4), 0.25 * peer, 0.4 * dust), brow: 0.4 * peer - 0.5 * slump + 0.5 * watch, shut: Math.max(0.3 * slump, 0.9 * dust), smile: 0.7 * rub });
  em.at(t, 0.3, 'a', () => em.say('LET\'S HAVE A LOOK AT THE TROPHIES ')); em.at(t, 1.5, 'b', () => em.say('...', null, 'whistle')); em.at(t, 2.6, 'c', () => em.say('...NOTHING SINCE 2008.', null, 'sadviolin'));
  return { hand: A.hand, along: A.along, back: A.back, bob };
}

const SH_AL = (sx) => [sx * 0.45, 0.05, 0.89], SH_BK = [0, -1, 0.1];      // (the shrug: fingers forward and out, palms up)

// ---------------------------------------------------------------- OUR YEAR
// a knitted Spurs bar scarf (navy, white bars at the ends, white edging, THIS IS OUR YEAR, tasselled ends), held up
// over his head: the middle between his hands, the ends hanging off them. Its shape is worked out every frame from his
// hands (a little sag between them for its length, the ends hanging, never through the floor)
const SN = 40, SW = 0.18, SL = 1.5, U_R = 0.28, U_L = 0.72;
const scarfTex = () => K.tex('aw_scarf', 1024, 128, (c, w, h) => { c.clearRect(0, 0, w, h); const f0 = 26, x0 = f0, x1 = w - f0;
  c.fillStyle = '#132257'; c.fillRect(x0, 0, x1 - x0, h); c.fillStyle = '#ffffff';
  for (const [a, b] of [[0.02, 0.06], [0.09, 0.12], [0.15, 0.17]]) { c.fillRect(x0 + a * w, 0, (b - a) * w, h); c.fillRect(x1 - b * w, 0, (b - a) * w, h); }
  c.fillRect(x0, 9, x1 - x0, 5); c.fillRect(x0, h - 14, x1 - x0, 5);
  K.txt(c, 'THIS IS OUR YEAR', w / 2, h / 2 + 2, 62, '#ffffff', { max: (U_L - U_R) * w - 40 });
  c.globalAlpha = 0.18; for (let y = 2; y < h; y += 6) for (let x = x0 + ((y / 6) % 2) * 3; x < x1; x += 6) { c.fillStyle = (x + y) % 12 < 6 ? '#000000' : '#ffffff'; c.fillRect(x, y, 3, 2); } c.globalAlpha = 1;      // (the knit)
  for (const [a, b] of [[0, x0], [x1, w]]) for (let y = 4; y < h - 4; y += 8) { c.fillStyle = (y / 8) % 2 ? '#ffffff' : '#132257'; c.fillRect(a, y, b - a, 4); } });
function scarfMesh() { const g = new THREE.BufferGeometry(), n = (SN + 1) * 2, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let i = 0; i <= SN; i++) { uv.set([i / SN, 0, i / SN, 1], i * 4); if (i < SN) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  return new THREE.Mesh(g, K.lamb('aw_scarfM', { map: scarfTex(), alphaTest: 0.5, side: THREE.DoubleSide })); }
const PTS = Array.from({ length: SN + 1 }, () => new THREE.Vector3());
const tup3 = (v) => Array.isArray(v) ? v : [v.x, v.y, v.z];
const HOLD_AL = (sx) => [-sx * 0.15, 0.98, 0.1], HOLD_BK = [0, 0.15, -1], DOWN_AL = (sx) => [-sx * 0.2, -0.7, 0.7], DOWN_BK = (sx) => [sx * 0.3, 0.6, -0.75];
// how he moves (made again 1 January 2027; the scarf, what's said and when as they were):
//   0.0  down into his knees and up it goes, right over his head; three jumps, side to side, the scarf going with him
//   1.66 WE'RE GONNA WIN THE LEAGUE: his knees up, one then the other, stamping it out; 2.3 one last jump
//   2.6  and down it comes: his arms first, then his shoulders, then his knees; a big sigh goes out of him
//   3.5  one hand lets go; round he turns and trudges off, the scarf dragging behind him, the back of his hand across his eyes; 4.6 a kick at nothing; home
const _yf = feet(), _yh = hands();
export function year(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 6.0, st = W.stood(em);
  const up = ramp(t, 0.14, 0.46), sag = ramp(t, 2.58, 3.4), rel = ramp(t, 3.5, 3.86), dip = bump(t, 0.02, 0.14, 0.18, 0.34), sigh = bump(t, 2.84, 3.04, 3.1, 3.3), gone = ramp(t, 3.3, 3.6) * (1 - ramp(t, 5.3, 5.6)), wipe = bump(t, 3.84, 4.1, 4.5, 4.74), kick = bump(t, 4.64, 4.84, 4.88, 5.1), plod = (d) => Math.sin((t - d - 3.62) * Math.PI / 0.3) * bump(t, 3.6, 3.75, 4.5, 4.7);
  const q0 = 1 - ramp(t, 0.13, 0.44), JT = [0.46, 0.86, 1.26, 2.22], air = JT.reduce((a, j) => a + Math.sin(Math.PI * lin(t, j, j + 0.28)), 0), sq = JT.reduce((a, j) => a + bump(t, j - 0.12, j - 0.02, j, j + 0.07) + bump(t, j + 0.24, j + 0.31, j + 0.33, j + 0.44), 0), lean = (q) => bump(t - q, 0.46, 0.66, 0.78, 0.96) - bump(t - q, 0.86, 1.06, 1.18, 1.36) + bump(t - q, 1.26, 1.46, 1.58, 1.76) - bump(t - q, 1.66, 1.8, 1.86, 2.0) + bump(t - q, 1.92, 2.06, 2.12, 2.26);
  const h = 1.05 * ramp(t, 3.56, 4.0) * (1 - ramp(t, 5.1, 5.44));
  const L = W.paces(s, [[0.46, 0.74, 0.12, 0, 0.1, 0.1, 1.15], [0.86, 1.14, -0.1, 0, 0, 0.1, 1.15], [1.26, 1.54, 0.06, 0, 0.1, 0.1, 1.15], [1.64, 1.9, 0.02, 0, 0.05, 0.24, 1.1], [2.22, 2.5, 0, 0, 0.05, 0.1, 1.2], [3.88, 4.12, 0.1, 0.03, 0.95, 0.06], [4.56, 5.0, 0.16, 0.06, 1.1, 0.16], [5.18, 5.36, 0.0, 0.0, 0.1, 0.06]]), R = W.paces(s, [[0.46, 0.74, 0.12, 0, -0.1, 0.1, 1.15], [0.86, 1.14, -0.1, 0, 0, 0.1, 1.15], [1.26, 1.54, 0.06, 0, -0.1, 0.1, 1.15], [1.92, 2.16, -0.02, 0, -0.05, 0.24, 1.1], [2.22, 2.5, 0, 0, -0.05, 0.1, 1.2], [3.6, 3.84, 0.02, 0.02, 0.6, 0.06], [4.18, 4.44, 0.16, 0.02, 1.1, 0.06], [5.38, 5.56, 0, 0, 0, 0.05]]);
  const wt = W.steps(_yf, st, t, L, R, s), w = Math.max(-1, Math.min(1, (t < 1.62 || (t > 2.2 && t < 2.56) ? 0.5 * lean(0) : 0.8 * wt) + 0.5 * bump(t, 2.6, 2.9, 3.3, 3.6)));
  W.over(_yf, st, w, 1); _yf.shift += s * (-0.03 * sigh - 0.03 * gone * Math.cos(h) - 0.05 * kick * Math.cos(h)); _yf.sway -= s * 0.05 * kick * Math.sin(h); _yf.bob = s * (0.012 - 0.09 * dip - 0.065 * sq + 0.11 * air + 0.03 * sigh - 0.07 * sag * (1 - 0.35 * gone) * (1 - ramp(t, 5.0, 5.4)) - 0.018 * Math.abs(plod(0)) - 0.03 * kick);
  for (const S of ['L', 'R']) { const F = _yf[S]; F.th = Math.max(F.th, 0.6 * air, 0.3 * Math.max(0, S === 'L' ? -w : w)); }
  const dn = sag * (1 - ramp(t, 4.98, 5.4));
  W.pose(P.pelvis, h * 0.85, 7 * dip + 3 * sq - 3 * air + 5 * dn - 5 * kick, 5 * lean(0) + 7 * plod(0), -6 * w); W.pose(P.chest, h, 12 * dip + 4 * sq - 7 * up * (1 - sag) - 9 * sigh + 24 * dn + 4 * Math.abs(plod(0.06)) + 5 * kick, 7 * lean(0.05) - 9 * plod(0.05), 7 * w + 9 * lean(0.04));
  W.pose(P.head, h, 9 * dip - 15 * up * (1 - sag) + 7 * sq - 13 * sigh + 24 * dn - 8 * wipe + 6 * kick, -10 * lean(0.1) + 6 * plod(0.12) + 11 * Math.sin((t - 2.7) * 8) * bump(t, 2.7, 2.84, 3.3, 3.5), -6 * w - 12 * lean(0.1) + 6 * dn);
  const bob = W.plant(em, st, _yf), A = _yh, tug = 0.03 * sq - 0.05 * air;
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const w1 = S === 'L' ? 1 - rel : 1, q = lean(0.07);
    W.armOn(em, S, sx, h, 7 * plod(0.1) * sx, 12, 22); if (S === 'L' && wipe > 0) W.place(em, A, 'L', W.real(em, () => K.onHead(em, 0.02 + 0.03 * Math.sin(t * 13), 0.0, 0.14, _v, bob)), [0, 0.02, -0.07], [-0.85, 0.4, 0.15], [0, -0.3, -0.95], [0.9, -0.3, 0.4], wipe, bob, h, REST);
    W.hang(em, A, S, sx, h); shape(A.hand[S], REST, REST, 1);
    const hi = W.pt(em, _yf, h, sx * 0.31 + 0.13 * q, 1.95 - tug - sx * 0.07 * q + 0.05 * air, 0.1, _v), lo = W.pt(em, _yf, h, sx * (S === 'L' ? 0.17 : 0.24), S === 'L' ? 0.98 : 0.95, S === 'L' ? 0.3 : 0.24 - 0.3 * gone + 0.04 * plod(0.1), _v2), dwn = Math.max(sag, q0), p = _v3.lerpVectors(hi, lo, dwn); p.addScaledVector(K.dirW(em, ...W.spin([0, 0, 1], h), _v6), 0.2 * s * Math.sin(Math.PI * dwn) + 0.06 * s * q0);
    const al = tup3(dirN(HOLD_AL(sx), DOWN_AL(sx), dwn)), bk = tup3(dirN(HOLD_BK, DOWN_BK(sx), dwn)); if (w1 > 0) W.place(em, A, S, p, FIST, al, bk, [sx * 0.8, -0.3 + 0.3 * dwn, -0.4 * (1 - dwn) + 0.3 * dwn], ramp(t, 0, 0.1) * w1, bob, h, K.GRIP.fist); }
  const sc = em.prop('yscarf', scarfMesh); sc.visible = t < D - 0.12; sc.userData.k = 1;
  const k = Math.max(0.01, outBack(lin(t, 0.0, 0.35)) * (1 - lin(t, D - 0.4, D - 0.12)));
  K.late(em, () => { if (!sc.parent) return; const fw = K.facing(em, _v6), pA = gripAt(em, 'L', _v4), pB = gripAt(em, 'R', _v5), L = SL * s * k, Le = U_R * L, Lm = (U_L - U_R) * L, d = pA.distanceTo(pB), h = d < Lm ? Math.sqrt(3 * d * (Lm - d) / 8) : 0;
    const fy = K.floorY(pB.x, pB.z) + 0.012 * s, swing = (0.1 * lean(0.14) + Math.sin(t * 7) * 0.02) * s * (1 - sag), back = K.dirW(em, ...W.spin([0, 0, lerp(1, -1, gone)], h), new THREE.Vector3());
    for (const q of [pA, pB]) q.y -= (SW * 0.5 - 0.012) * s * k * (1 - rel);      // (held by its top edge, his fingers over it: by its middle only their tips came through)
    for (let i = 0; i <= SN; i++) { const u = i / SN, p = PTS[i];
      if (u <= U_R) p.copy(pB).addScaledVector(UP, -(U_R - u) * L).addScaledVector(_v.set(-fw.z, 0, fw.x), swing * (U_R - u) / U_R).addScaledVector(fw, -0.016 * s * rel * Math.min(1, (U_R - u) * 9)).addScaledVector(_v.set(-fw.z, 0, fw.x), 0.03 * s * rel * Math.min(1, (U_R - u) * 5));      // (hanging off one hand, the short end's behind the long one)
      else if (u >= U_L) p.copy(pA).addScaledVector(UP, -(u - U_L) * L).addScaledVector(_v.set(fw.z, 0, -fw.x), swing * (u - U_L) / (1 - U_L));
      else { const w = (u - U_R) / (U_L - U_R); p.lerpVectors(pB, pA, w).addScaledVector(UP, -4 * h * w * (1 - w)); }
      { const low = lin(Math.max(pA.y, pB.y) - p.y, 0, 0.25 * s) * lin(K.floorY(p.x, p.z) + 1.05 * s - p.y, 0, 0.2 * s) * (1 - rel * (u > U_R ? 0 : 1)); if (low > 0) p.addScaledVector(fw, 0.17 * s * low * (1 - gone)); }      // (down at his thighs it hangs in front of them)
      if (rel > 0 && u > U_R) { const drop = (u - U_R) * L, y = pB.y - drop; _v.copy(pB); if (y < fy) _v.addScaledVector(back, fy - y); _v.y = Math.max(fy, y); p.lerp(_v, rel); }
      if (p.y < K.floorY(p.x, p.z) + 0.012 * s) p.y = K.floorY(p.x, p.z) + 0.012 * s; }
    const pos = sc.geometry.attributes.position, nor = sc.geometry.attributes.normal, hw = SW * 0.5 * s * k;
    // (its face: to the front in the air; flat on its back where it lies on the floor)
    for (let i = 0; i <= SN; i++) { const p = PTS[i], T = _v.subVectors(PTS[Math.min(SN, i + 1)], PTS[Math.max(0, i - 1)]).normalize(), fl = 1 - lin(p.y - K.floorY(p.x, p.z), 0.014 * s, 0.06 * s);
      const W = _v2.crossVectors(_v3.copy(fw).lerp(UP, fl), T); if (W.lengthSq() < 1e-6) W.crossVectors(UP, T); if (W.lengthSq() < 1e-6) W.set(-fw.z, 0, fw.x); W.normalize(); const N = _v3.crossVectors(T, W).normalize();
      pos.setXYZ(i * 2, p.x - W.x * hw, p.y - W.y * hw, p.z - W.z * hw); pos.setXYZ(i * 2 + 1, p.x + W.x * hw, p.y + W.y * hw, p.z + W.z * hw); nor.setXYZ(i * 2, N.x, N.y, N.z); nor.setXYZ(i * 2 + 1, N.x, N.y, N.z); }
    pos.needsUpdate = nor.needsUpdate = true; sc.geometry.computeBoundingBox(); sc.geometry.computeBoundingSphere(); sc.position.set(0, 0, 0); sc.quaternion.identity(); sc.scale.setScalar(1); });
  K.face(em, { jaw: Math.max(K.talk(t, 0.3, 1.0, 0.8), K.talk(t, 1.5, 1.0, 0.7), K.talk(t, 2.8, 1.6, 0.35)), brow: 0.5 * up * (1 - sag) - 0.5 * sag, shut: 0.25 * sag + 0.5 * sigh, smile: 0.8 * up * (1 - sag) });
  em.at(t, 0.3, 'a', () => em.say(' THIS IS OUR YEAR! ', null, 'cheer')); em.at(t, 1.5, 'b', () => em.say('WE\'RE GONNA WIN THE LEAGUE...', null, 'stomp')); em.at(t, 2.8, 'c', () => em.say('...IT\'S THE HOPE THAT KILLS YOU.', null, 'sadviolin'));
  return { hand: A.hand, along: A.along, back: A.back, bob };
}
// where the scarf goes through his fist (the jointed hand as it's drawn this frame)
const _HF = { L: null, R: null };
function gripAt(em, S, out) { const F = K.handFrame(em, S, _HF[S] || (_HF[S] = { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }));
  return out.set(...FIST).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); }
