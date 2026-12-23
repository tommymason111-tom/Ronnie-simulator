// THE LOBBY'S IDLES, THEIR OWN (js/idles.js says how): group D: Alfie, Aidan W, Ben, Joe
//   ALFIE    i_alfie_ball      a little football rolled from hand to hand
//            i_alfie_tattoo    a look over each shoulder at the half-finished tattoo on his back
//   AIDAN W  i_aidanw_knee     bends to rub the bad knee (his right), wincing
//            i_aidanw_beard    strokes his beard, thinking
//   BEN      i_ben_mirror      his new hairline, checked in a hand mirror
//            i_ben_back        a hand on his sore back, easing it
//   JOE      i_joe_salute      the three-finger Scout salute, proud
//            i_joe_cloth       wipes his hands down with a duster (a shift at the supermarket)
// Everything comes out of a back pocket and goes back in it. Hands are put where they go by emotekit/kitb.js reach(), and
// what's in them is put there after the body's moved (late(), hold()), so nothing floats or trails.
import * as THREE from 'three';
import * as K from '../emotekit/common.js';
import * as B from '../emotekit/kitb.js';
import { ballModel } from '../emotekit/connor.js';
import { anatomy } from '../anatomy.js';

const { X, Y, Z, ramp, lerp, ss } = B;
const _q = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
const SIDES = [['L', 1], ['R', -1]], hold = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const turn = (P, part, y, x = 0, z = 0) => P[part].setFromAxisAngle(Y, y).multiply(_q.setFromAxisAngle(X, x)).multiply(_q.setFromAxisAngle(Z, z));
const PALM = [0, -0.025, -0.07], LOOSE = { thumb: 0.22, index: 0.22, middle: 0.27, ring: 0.31, pinky: 0.35 };
const curls = (a, b, k) => { const o = {}; for (const f in LOOSE) o[f] = lerp(a[f], b[f], k); return o; };

// both arms at his sides, the feet planted; then go(): a hand `k` of the way from where it's got to, to `pt` (world, the
// point `at` of the hand's own frame on it), its fingers along `al`, its back to `bk` (his own frame), the elbow to `pole`
function atRest(em, spread = 0.09) {
  em.legsStand(spread, 0.03); const H = { hand: {}, along: {}, back: {} };
  for (const [S, sx] of SIDES) { em.standArms(S, sx, [0.2, -1, 0.03], [0.13, -1, 0.13]); H.hand[S] = LOOSE; H.along[S] = [0, -1, 0.14]; H.back[S] = [sx, 0, 0.12]; }
  return H;
}
function go(em, H, S, k, pt, at, al, bk, pole, curl, bob = 0) {
  if (k <= 0) return; H.along[S] = B.dirN(H.along[S], al, k); H.back[S] = B.dirN(H.back[S], bk, k); H.hand[S] = curls(H.hand[S], curl, k);
  B.reach(em, S, pt, at, H.along[S], H.back[S], B.dirW(em, ...pole, _p), k, bob);
}
// a back pocket (the hand's in it: palm to him, fingers down)
const pocket = (em, H, S, k, at, curl) => { const sx = S === 'L' ? 1 : -1; go(em, H, S, k, B.onBody(em, 'pelvis', sx * 0.13, 0.03, -0.17, _d), at, [-sx * 0.15, -1, 0.1], [sx * 0.35, 0.05, -1], [sx, 0, -0.7], curl); };

// ======================================================================= ALFIE
const BR = 0.055, IN_HAND = [0, -BR - 0.02, -0.082], CUP = { thumb: 0.16, index: 0.2, middle: 0.2, ring: 0.22, pinky: 0.26 }, ROUND = { thumb: 0.34, index: 0.42, middle: 0.44, ring: 0.48, pinky: 0.54 };
const ROLLS = [1.35, 2.2, 3.05, 3.9], ROLL = 0.68;
const frame = () => ({ wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }), FL = frame(), FR = frame();
// a point over a hand's palm, `l` along the fingers, the ball's middle a ball's radius off it
const over = (F, l, out) => out.set(0, IN_HAND[1], -l).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr);
function ball(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em);
  let u = 0, lean = 0; ROLLS.forEach((a, i) => { const k = ramp(t, a, a + ROLL); u = i % 2 ? u * (1 - k) : u + (1 - u) * k; lean += (i % 2 ? -1 : 1) * hold(t, a - 0.2, a + 0.1, a + ROLL - 0.15, a + ROLL + 0.1); });      // (u: 0 in his right hand, 1 in his left; lean: the hand it's leaving held a little higher)
  const out = hold(t, 0.5, 1.1, 4.75, 5.35), pk = Math.max(hold(t, 0.05, 0.45, 0.6, 1.0), hold(t, 4.8, 5.3, 5.6, 6.0)), two = hold(t, 0.65, 1.2, 4.6, 5.2);
  turn(P, 'chest', 0.05 * (u - 0.5) * two, 0.05 * out); turn(P, 'head', lerp(-0.13, 0.13, u) * two - 0.2 * pk, 0.36 * two + 0.1 * out);
  pocket(em, H, 'R', Math.max(ramp(t, 0.05, 0.45) * (1 - ramp(t, 5.55, 6.0)), 0), IN_HAND, ROUND);
  for (const [S, sx] of SIDES) go(em, H, S, S === 'R' ? out : two, B.at(em, sx * 0.1, 1.05 - sx * 0.018 * lean, 0.31, _a), IN_HAND, [-sx * 0.74, sx * 0.13 * lean + 0.02, 0.6], [0, -1, 0], [sx * 0.8, -1, -0.25], S === 'R' ? curls(ROUND, CUP, two) : CUP);
  const b = em.prop('ball', ballModel), k = ramp(t, 0.35, 0.65) * (1 - ramp(t, 5.3, 5.55)); b.visible = k > 0.01;
  B.late(em, () => { if (!b.parent) return; B.handFrame(em, 'R', FR); B.handFrame(em, 'L', FL);
    if (u < 0.38) over(FR, lerp(0.082, 0.155, u / 0.38), b.position); else if (u > 0.62) over(FL, lerp(0.082, 0.155, (1 - u) / 0.38), b.position); else b.position.lerpVectors(over(FR, 0.155, _a), over(FL, 0.155, _b), (u - 0.38) / 0.24);      // (along his fingers, across to the other hand's, down them)
    b.quaternion.setFromAxisAngle(B.dirW(em, 0, 0, 1, _c), -u * 0.29 / BR); b.scale.setScalar(Math.max(0.01, BR / 0.11 * s * k)); });
  B.face(em, { brow: 0.2, smile: 0.35 * two });
  return H;
}
// a look over his right shoulder, the back of his top pulled round to see it; then over the left; no good
const BACK = { thumb: 0.3, index: 0.35, middle: 0.4, ring: 0.42, pinky: 0.45 };
function tattoo(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.1), a = hold(t, 0.15, 0.75, 2.45, 3.0), b = hold(t, 2.75, 3.35, 4.9, 5.5), y = b - a, on = a + b, strain = Math.sin(t * 5.2) * 0.05 * on;
  P.pelvis.setFromAxisAngle(Y, 0.1 * y); turn(P, 'chest', 0.42 * y, -0.03 * on, -0.05 * y); turn(P, 'head', (1.18 + strain) * y, 0.2 * on, 0.1 * y);
  for (const [S, sx, k] of [['R', -1, a], ['L', 1, b]]) go(em, H, S, k, B.onBody(em, 'pelvis', sx * 0.075, 0.12 + 0.012 * Math.sin(t * 4), -0.15, _a), [0, -0.02, -0.08], [-sx * 0.75, -0.55, -0.1], [sx * 0.1, 0.05, -1], [sx * 0.9, -0.2, -0.4], BACK);
  B.face(em, { brow: 0.5 * a - 0.5 * b, shut: 0.25 * on, jaw: 0.12 * b, smile: 0.2 * a });
  return H;
}

// ======================================================================= AIDAN W
const RUB = { thumb: 0.32, index: 0.34, middle: 0.36, ring: 0.38, pinky: 0.4 };
function knee(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, H = atRest(em), k = hold(t, 0.15, 1.0, 4.3, 5.2), ow = Math.max(B.pulse(t, 1.35, 0.25), B.pulse(t, 2.9, 0.3)), rub = hold(t, 1.1, 1.4, 3.9, 4.3), w = t * 6.2;
  // (his ankles stay where he's stood, the hips come down over them, his heels on the floor. His ankle isn't quite on his shin's
  // own line: where it lands is looked at, and the reach put right by that)
  const bob = -0.17 * s * k, an = SIDES.map(([S]) => K.onPart(em, 'lLeg' + S, B.ankleRest(em, S), 0, new THREE.Vector3()));
  turn(P, 'pelvis', 0, 0.62 * k); if (!em.warm) SIDES.forEach(([S, sx], i) => { _a.copy(an[i]); for (let n = 0; n < 5; n++) { B.legTo(em, S, _a, B.dirW(em, sx * 0.14, 0, 1, _c), bob, 1); _a.add(an[i]).sub(K.onPart(em, 'lLeg' + S, B.ankleRest(em, S), bob, _b)); } B.flatFoot(em, S, sx * 0.1, k); }); turn(P, 'chest', -0.14 * k, 1.2 * k); turn(P, 'head', -0.16 * k, 0.86 * k - 0.16 * ow, 0.08 * ow);
  const kR = B.kneeFK(em, 'R', bob, _b).add(B.dirW(em, (-0.012 + 0.02 * Math.cos(w) * rub) * s, (0.02 + 0.026 * Math.sin(w) * rub) * s, 0.062 * s, _c));
  go(em, H, 'R', k, kR, PALM, [0.22, -0.82, 0.5], [-0.12, 0.5, 0.86], [-1, 0.1, -0.35], RUB, bob);
  const kL = B.kneeFK(em, 'L', bob, _b).add(B.dirW(em, 0.005, 0.1 * s, 0.045 * s, _c));      // (his weight on the good one)
  go(em, H, 'L', k, kL, PALM, [-0.25, -0.7, 0.66], [0.1, 0.72, 0.68], [1, 0.1, -0.35], RUB, bob);
  B.face(em, { shut: 0.3 * k + 0.6 * ow, brow: -0.7 * k, sad: 0.45 * k, jaw: 0.1 * k + 0.35 * ow });
  return { ...H, bob };
}
const OPEN = { thumb: 0.12, index: 0.08, middle: 0.08, ring: 0.1, pinky: 0.14 };      // (a flat hand)
const CHIN = { thumb: 0.32, index: 0.38, middle: 0.42, ring: 0.5, pinky: 0.58 }, CHIN2 = { thumb: 0.45, index: 0.55, middle: 0.58, ring: 0.64, pinky: 0.7 };
function beard(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em), on = hold(t, 0.15, 0.85, 4.8, 5.5), idea = hold(t, 3.95, 4.15, 4.7, 5.1), ph = Math.max(0, t - 0.9) / 1.05 % 1, u = ph < 0.65 ? ss(ph / 0.65) : 1 - ss((ph - 0.65) / 0.35), st = u * (1 - idea);
  turn(P, 'chest', 0.06 * on, -0.02 * on, 0.02 * on); turn(P, 'head', (0.24 * (1 - idea)) * on, (-0.08 + 0.1 * idea * Math.abs(Math.sin((t - 3.95) * 6))) * on, 0.09 * on * (1 - idea));
  // his right hand round his chin, down it and off the end, up again; its elbow in his left hand
  const chin = B.mouth(em, -0.022 - 0.045 * st, 0.012 + (ph > 0.65 ? 0.012 * Math.sin(Math.PI * (ph - 0.65) / 0.35) : 0), _a);
  go(em, H, 'R', on, chin, [0, -0.022, -0.115], [0.6, 0.66, -0.36], [-0.3, 0.05, 1], [-0.45, -1, 0.3], curls(CHIN, CHIN2, st));
  if (on > 0 && !em.warm) { const el = K.endAt(em, 'lArmR', 'a', 0, _b).add(_c.set(0, -0.078 * s, 0)).add(B.dirW(em, 0.02 * s, 0, 0.012 * s, _d)); go(em, H, 'L', hold(t, 0.35, 1.0, 4.7, 5.35), el, PALM, [-0.95, -0.04, 0.3], [0.05, -1, 0.1], [0.9, -0.8, -0.1], OPEN); }
  B.face(em, { shut: 0.32 * on * (1 - idea), brow: -0.25 * on * (1 - idea) + 0.8 * idea, smile: 0.35 * idea });
  return H;
}

// ======================================================================= BEN
// his pink hand mirror (the one in NEW HAIRLINE: the same shapes, picture and materials, by the same keys)
function mirror() {
  const g = new THREE.Group(), pink = B.phong('ben_pink', { color: 0xf27aa8, shininess: 70, specular: 0x666666 }), head = new THREE.Group();
  const pic = B.tex('ben_mirror', 128, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#e8f2fa'); gr.addColorStop(0.5, '#a9bccb'); gr.addColorStop(1, '#5d6f7d'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.85; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(18, 60); c.lineTo(60, 18); c.lineTo(74, 18); c.lineTo(18, 74); c.fill(); c.globalAlpha = 0.5; c.beginPath(); c.moveTo(30, 82); c.lineTo(82, 30); c.lineTo(88, 30); c.lineTo(30, 88); c.fill(); });
  g.add(B.mesh(B.geo('ben_mHandle', () => B.lathe([[0.0001, -0.055], [0.011, -0.053], [0.012, 0.03], [0.016, 0.05], [0.0001, 0.052]], 14)), pink)); head.position.y = 0.115; g.add(head);
  head.add(B.mesh(B.geo('ben_mRim', () => new THREE.TorusGeometry(0.066, 0.008, 10, 36)), pink));
  const back = B.mesh(B.geo('ben_mBack', () => new THREE.CylinderGeometry(0.066, 0.066, 0.008, 36)), pink); back.rotation.x = Math.PI / 2; back.position.z = -0.004; head.add(back);
  const glass = B.mesh(B.geo('ben_mGlass', () => new THREE.CircleGeometry(0.062, 36)), B.phong('ben_mGlassM', { map: pic, shininess: 120, specular: 0xffffff })); glass.position.z = 0.0015; head.add(glass);
  return g;
}
const MQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0))), MAT = [0, -0.022, -0.078], POINT = { thumb: 0.6, index: 0.05, middle: 0.8, ring: 0.88, pinky: 0.92 };
function hairline(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em, 0.1), up = hold(t, 0.5, 1.15, 5.0, 5.6), f = hold(t, 1.35, 1.8, 3.1, 3.5), pat = hold(t, 3.2, 3.6, 4.4, 4.85), side = Math.sin((t - 1) * 1.9) * hold(t, 1.0, 1.4, 4.6, 5.0);
  turn(P, 'chest', 0.1 * up, 0.03 * up); turn(P, 'head', 0.3 * up + 0.16 * side, 0.02 * up + 0.08 * f, 0.08 * side);
  const hp = B.headFK(em, 0, _a).add(B.dirW(em, 0.21, -0.06, 0.29, _c).multiplyScalar(s)).clone();
  pocket(em, H, 'L', ramp(t, 0.05, 0.45) * (1 - ramp(t, 5.75, 6.15)), MAT, B.GRIP.pole);
  go(em, H, 'L', up, hp, [MAT[0] + 0.113, MAT[1], MAT[2]], [-0.81, 0.1, 0.57], [0.57, -0.11, 0.81], [0.8, -1, -0.2], B.GRIP.pole);
  // a finger along it, temple to middle; then a light pat of it
  go(em, H, 'R', f, B.onHead(em, lerp(-0.052, -0.004, ss((t - 1.7) / 1.3)), 0.062, lerp(0.112, 0.128, ss((t - 1.7) / 1.3)), _b), [0, -0.005, -0.172], [0.96, 0.15, -0.25], [0.1, 0.4, 1], [-1, -0.45, 0.1], POINT);
  go(em, H, 'R', pat, B.onHead(em, -0.04, 0.106 + 0.014 * Math.max(0, Math.sin((t - 3.5) * 11)), 0.055, _b), [0, -0.02, -0.1], [0.86, 0.1, -0.32], [-0.2, 0.92, 0.3], [-1, -0.2, 0.25], B.GRIP.flat);
  const m = em.prop('mirror', mirror), k = ramp(t, 0.4, 0.85) * (1 - ramp(t, 5.3, 5.7)); m.visible = k > 0.01; m.userData.k = Math.max(0.01, k); B.hold(em, m, 'L', MAT, null, MQ);
  B.face(em, { brow: 0.45 * f + 0.3 * up, smile: 0.3 * up + 0.4 * pat, jaw: 0.12 * f });
  return H;
}
function sore(em, t) {
  const P = em.c.rag.pose, H = atRest(em, 0.11), on = hold(t, 0.35, 0.95, 4.6, 5.3), ow = Math.max(B.pulse(t, 0.55, 0.28), 0.7 * B.pulse(t, 3.0, 0.25)), ease = hold(t, 1.4, 2.3, 4.0, 4.9), w = t * 4.6, rub = hold(t, 0.95, 1.3, 4.2, 4.6);
  P.pelvis.setFromAxisAngle(X, 0.05 * ow - 0.05 * ease); turn(P, 'chest', 0.08 * Math.sin(t * 1.5) * ease, 0.24 * ow - 0.2 * ease, -0.05 * on); turn(P, 'head', -0.12 * on, 0.18 * ow - 0.2 * ease, -0.08 * on);
  go(em, H, 'L', on, B.onBody(em, 'pelvis', 0.07 + 0.014 * Math.cos(w) * rub, 0.11 + 0.018 * Math.sin(w) * rub, -0.145, _a), [0, -0.02, -0.08], [-0.75, -0.6, -0.1], [0.1, 0.05, -1], [0.9, -0.2, -0.4], B.GRIP.flat);
  B.face(em, { shut: 0.6 * ow + 0.55 * ease, brow: -0.6 * on * (1 - ease) + 0.1 * ease, jaw: 0.35 * ow + 0.12 * ease, sad: 0.5 * ow });
  return H;
}

// ======================================================================= JOE
const SCOUT = { thumb: 0.8, index: 0, middle: 0, ring: 0.02, pinky: 0.85 }, SOFT = { thumb: 0.5, index: 0.6, middle: 0.65, ring: 0.7, pinky: 0.72 };
function salute(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, k = hold(t, 0.4, 0.78, 3.65, 4.05), tall = hold(t, 0.1, 0.6, 4.0, 4.6), H = atRest(em, lerp(0.09, 0.05, tall)), A = anatomy(r), HL = A && A.hands.R ? A.hands.R.HL / (s * 1.02) : 0.18;
  turn(P, 'chest', 0, -0.08 * tall); turn(P, 'head', 0, -0.05 * tall + 0.08 * hold(t, 3.0, 3.2, 3.3, 3.55));
  go(em, H, 'L', tall, B.onBody(em, 'pelvis', 0.215, -0.09, 0.02, _a), PALM, [0, -1, 0.06], [1, 0, 0.05], [0.7, 0, -1], SOFT);
  go(em, H, 'R', hold(t, 0.22, 0.5, 3.95, 4.35), B.at(em, -0.3, 1.16, 0.26, _a), PALM, [0.35, 0.8, 0.45], [-0.5, -0.3, -0.7], [-1, -0.6, -0.1], SOFT);      // (up in front of him, not round behind)
  go(em, H, 'R', k, B.onHead(em, -0.094, 0.04, 0.045, _a), [0, 0, -HL * 0.96], [0.6, 0.79, -0.05], [0.15, 0, -1], [-1, -0.5, -0.05], SCOUT);
  B.face(em, { brow: 0.4 * tall, smile: 0.7 * k });
  return H;
}
// his duster: a square of cloth pinched in his fingers, laid out again each frame: flat under his palm where it's pressed on
// something, the rest of it hanging over the edges in folds
const NU = 12, NV = 10, CW = 0.12, CH = 0.105;
function duster() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, NU, NV), K.mat.std(0xffffff, { rough: 0.95, side: THREE.DoubleSide, map: K.tex('idl_duster', 128, 128, (c, w, h) => { c.fillStyle = '#f2c02c'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(150,95,0,0.16)'; for (let i = 0; i < w; i += 4) { c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1); } c.strokeStyle = '#c8322a'; c.lineWidth = 3; c.setLineDash([7, 4]); c.strokeRect(6, 6, w - 12, h - 12); }) }));
  m.frustumCulled = false; m.castShadow = true; return m;
}
function lay(m, F, flat, k) {
  const s = F.s, pos = m.geometry.attributes.position, A = _a.copy(F.along), S = _b.copy(F.x), n = _c.copy(F.back).negate(); m.position.set(PALM[0], PALM[1] - 0.009, PALM[2] - 0.016).multiplyScalar(s).applyQuaternion(F.q).add(F.wr); m.quaternion.identity(); m.scale.setScalar(1);
  for (let j = 0, i = 0; j <= NV; j++) for (let q = 0; q <= NU; q++, i++) { const u = (q / NU * 2 - 1) * CW, v = (j / NV * 2 - 1) * CH, r = Math.hypot(u, v) || 1e-6, a = Math.atan2(v, u), R = lerp(0.022, 0.07, flat), f = Math.min(r, R), o = r - f, fold = Math.sin(a * 4 + 0.6) * 0.26 + Math.sin(a * 7) * 0.1, w = lerp(0.12, 0.3, flat) + 0.2 * fold;
    _d.set(0, 0, 0).addScaledVector(A, u / r * (f + o * w)).addScaledVector(S, v / r * (f + o * w)).addScaledVector(n, 0.003 * fold * Math.min(1, r / R)); _d.y -= o * (0.93 - 0.12 * fold); _d.multiplyScalar(s * k); pos.setXYZ(i, _d.x, _d.y, _d.z); }
  pos.needsUpdate = true; m.geometry.computeVertexNormals();
}
const PINCH = { thumb: 0.5, index: 0.6, middle: 0.64, ring: 0.68, pinky: 0.72 }, WIPE = { thumb: 0.2, index: 0.16, middle: 0.16, ring: 0.18, pinky: 0.22 };
function wipe(em, t) {
  const P = em.c.rag.pose, s = em.kH, H = atRest(em), up = hold(t, 0.5, 1.1, 5.0, 5.6), two = hold(t, 0.6, 1.15, 4.9, 5.5), th = Math.PI * ramp(t, 2.75, 3.25), lift = hold(t, 2.55, 2.8, 3.2, 3.45) + 1 - hold(t, 1.05, 1.3, 4.75, 5.0), on = 1 - Math.min(1, lift), rub = Math.sin((t - 1.3) * 8.2) * on;
  turn(P, 'chest', 0.03 * rub * two, 0.07 * two); turn(P, 'head', 0.05 * two, 0.38 * two, 0.03 * Math.sin(t * 1.7) * two);
  pocket(em, H, 'R', ramp(t, 0.05, 0.45) * (1 - ramp(t, 5.75, 6.15)), PALM, PINCH);
  // his left hand out flat, the palm of it wiped; turned over, the back of it; his right on it, the cloth between
  const c = B.at(em, 0.03, 1.04, 0.3, _d).clone(), al = [-0.76, 0, 0.62], bk = [0.62 * Math.sin(th), -Math.cos(th), 0.76 * Math.sin(th)];
  go(em, H, 'L', two, c, [0, -0.004, -0.085], al, bk, [0.9, -1, -0.2], OPEN);
  const top = c.clone().add(B.dirW(em, al[0] * 0.042 * rub * s, (0.043 + 0.065 * Math.min(1, lift)) * s, al[2] * 0.042 * rub * s, _b));
  go(em, H, 'R', up, top, PALM, [0.72, -0.06, 0.68], [0, 1, 0.05], [-0.9, -0.7, -0.2], curls(PINCH, WIPE, on));
  const m = em.prop('duster', duster), k = ramp(t, 0.4, 0.8) * (1 - ramp(t, 5.35, 5.7)); m.visible = k > 0.01;
  if (m.visible) B.late(em, () => { if (m.parent) lay(m, B.handFrame(em, 'R', FR), on * up, k); });
  B.face(em, { brow: 0.1 * two, smile: 0.25 * hold(t, 4.3, 4.7, 5.2, 5.6) });
  return H;
}

export const D = {
  alfie: [{ id: 'i_alfie_ball', dur: 6.2, f: ball }, { id: 'i_alfie_tattoo', dur: 5.7, f: tattoo }],
  aidanw: [{ id: 'i_aidanw_knee', dur: 5.5, f: knee }, { id: 'i_aidanw_beard', dur: 5.7, f: beard }],
  ben: [{ id: 'i_ben_mirror', dur: 6.3, f: hairline }, { id: 'i_ben_back', dur: 5.6, f: sore }],
  joe: [{ id: 'i_joe_salute', dur: 4.9, f: salute }, { id: 'i_joe_cloth', dur: 6.3, f: wipe }],
};
