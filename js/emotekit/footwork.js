// FOOTWORK, and what goes with it: a little more on top of act.js and moves.js, for emotes that walk about, turn round and dance (Harry's, Oliver's, Ben's, Aidan's, Aidan W's, Joe's: 31 December 2026).
//   - steps(o, s, t, L, R): each foot goes from spot to spot, told in time order; the hips stay over them, over the one that's down as the other lifts
//   - lean(P, h, ...): hips, chest and head turned with him (h: which way he's facing, + to his left, radians), each a moment after the last
//   - armOn(em, S, sx, ...): act.js armAt, but the arm goes with a chest that's turned; look(em, at, ...): his head turned to a point; reachTo(...): his hand to a point, the elbow where an elbow goes
// All of it from the emote's clock and his own sizes, like the rest.
import * as THREE from 'three';
import { stood as stoodNow, plant as plantNow } from './moves.js';
import { DEG, armAt, bump, ss, shape } from './act.js';
import { reach as handReach, handQ, floorY, facing, headFK, mouth, dirW, armTo as wristTo } from './kitb.js';
import { pintRadius, PINT } from '../pint.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), { sin, cos, max, min, atan2, hypot } = Math;
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3();
export const spin = (v, h) => { const c = cos(h), s = sin(h); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };      // (a direction turned round with him)
// ---- WHERE HE'S STOOD, kept from the moment the emote starts. The walking under it finds his feet again each picture from a body that's stepped away, so on a walk of 30 cm the spot he set off
// from went back 30 cm with it (moves.js stood is for somebody who stays put), and his hips came down with it. plant hands back the bob from where his hips really are now
export function stood(em) { const s = stoodNow(em); if (em.warm || !em.marks) return s; let h = em._stand; if (!h || h.marks !== em.marks) h = em._stand = { marks: em.marks, L: { ...s.L }, R: { ...s.R }, bob: s.bob }; for (const S of ['L', 'R']) { const a = s[S], b = h[S]; a.x = b.x; a.z = b.z; a.yaw = b.yaw; } s.bob = h.bob; return s; }
export function plant(em, s, o) { const now = em.c.rag.bob || 0, bob = plantNow(em, s, o); return em.warm ? bob : bob + s.bob - now; }
// ---- FEET. A step: [from when, to when, x, z, which way he faces there (h), how high (0.075), how wide his stance (1)]: x, z the middle of his stance, metres from where he was stood
function spot(s, S, st, out) { const [, , x, z, h = 0, , wide = 1] = st, mx = (s.L.x + s.R.x) / 2, mz = (s.L.z + s.R.z) / 2, bx = (s[S].x - mx) * wide, bz = s[S].z - mz, c = cos(h), n = sin(h); out.x = mx + x + bx * c + bz * n; out.z = mz + z - bx * n + bz * c; out.yaw = s[S].yaw - h; return out; }
const _a = {}, _b = {};
export function steps(o, s, t, L, R, k = 1) {
  let w = 0;
  for (const [S, list, sx] of [['L', L, 1], ['R', R, -1]]) { const F = o[S]; _a.x = s[S].x; _a.z = s[S].z; _a.yaw = s[S].yaw; F.up = F.th = 0; F.air = 0; F.knee = null;
    for (const st of list) { const [t0, t1, , , , up = 0.075] = st; w -= sx * bump(t, t0 - 0.14, t0 + 0.03, t1 - 0.05, t1 + 0.13); if (t <= t0) continue; const u = min(1, (t - t0) / (t1 - t0)), e = ss(u); spot(s, S, st, _b); _a.x += (_b.x - _a.x) * e; _a.z += (_b.z - _a.z) * e; _a.yaw += (_b.yaw - _a.yaw) * e;
      if (u < 1) { F.up = up * k * sin(Math.PI * min(1, max(0, (u - 0.06) / 0.94))); F.th = max(0, F.up - 0.06) * 3.4 + 0.5 * bump(u, 0, 0.16, 0.3, 0.6) - 0.16 * bump(u, 0.6, 0.8, 0.92, 1); } }      // (a knee brought right up: its toes hang)
    F.ax = _a.x; F.az = _a.z; F.x = _a.x - s[S].x; F.z = _a.z - s[S].z; F.yaw = _a.yaw; }
  return max(-1, min(1, w)); }
// his hips over his feet: w -1 (all on his right) .. 1 (his left)
export function over(o, s, w, k = 1) { const f = 0.62 * k; o.sway = (o.L.ax + o.R.ax - s.L.x - s.R.x) / 2 + w * f * (o.L.ax - o.R.ax) / 2; o.shift = (o.L.az + o.R.az - s.L.z - s.R.z) / 2 + w * f * (o.L.az - o.R.az) / 2; return o; }
// ---- HIS BODY: a part turned from how he is: which way he faces (radians), then forward, round, over to his left (degrees)
export const pose = (q, h, fwd = 0, yaw = 0, side = 0) => q.multiply(_q.setFromAxisAngle(Y, h + yaw * DEG)).multiply(_q.setFromAxisAngle(X, fwd * DEG)).multiply(_q.setFromAxisAngle(Z, -side * DEG));
// ---- AN ARM (act.js armAt) on a chest turned h (radians): the whole arm goes round with it, not just where it points. Returns which way the forearm points (his own frame)
export function armOn(em, S, sx, h, f, o, e, inn = 0) { const P = em.c.rag.pose, l = armAt(em, S, sx, f, o, e, inn); if (h) { _q.setFromAxisAngle(Y, h); P['uArm' + S].premultiply(_q); P['lArm' + S].premultiply(_q); l.applyQuaternion(_q); } return l; }
// an arm already aimed (worked back from a hand) turned about its own length to go with him: its bones face where they point, not where he set off facing
export function roll(r, S, h) { for (const n of ['uArm' + S, 'lArm' + S]) { const d = r.parts[n].def.dir, v = _v.copy(d).applyQuaternion(r.pose[n]).applyAxisAngle(Y, -h).normalize(); r.pose[n].setFromUnitVectors(d, v).premultiply(_q.setFromAxisAngle(Y, h)); } }
// (the walking eases a sway a fifth of the way back before it's drawn, so plant asks for that much more: what's worked out from where he'll really be goes in here)
export function real(em, f) { const r = em.c.rag, x = r.swayX; if (r.legIK && !em.warm) r.swayX = x / 1.25; try { return f(); } finally { r.swayX = x; } }
// his hand's `at` (the hand's own frame) on a point (world), fingers `along`, its back `back` (his own frame), the elbow towards `pole` (his own frame): k of the way from where the arm is
export function reachTo(em, S, point, at, along, back, pole, k = 1, bob = 0, h = 0) { const r = em.c.rag; if (k <= 0) return; _w.set(pole[0], pole[1], pole[2]).applyAxisAngle(Y, r.yaw); const u = r.pose['uArm' + S].clone(), l = r.pose['lArm' + S].clone();
  real(em, () => handReach(em, S, point, at, along, back, _w, 1, bob)); if (h) roll(r, S, h); if (k < 1) { r.pose['uArm' + S].copy(u.slerp(r.pose['uArm' + S], k)); r.pose['lArm' + S].copy(l.slerp(r.pose['lArm' + S], k)); } }
export { handQ };
// ---- HIS HEAD to a point in the world: how far round and down from the way his chest faces (degrees), as far as a neck goes
export function look(em, at, h, out = { yaw: 0, down: 0 }) { const p = em.c.headPos(_u), r = em.c.rag; _v.copy(at).sub(p).applyAxisAngle(Y, -(r.yaw + h)); out.yaw = max(-68, min(68, atan2(_v.x, _v.z) / DEG)); out.down = max(-35, min(42, atan2(-_v.y, hypot(_v.x, _v.z)) / DEG)); return out; }
// an arm by where its two halves point: [out from his side, up, ahead] each, on a chest turned h; k of the way there from how it is
export function armTo(em, S, sx, h, u, l, k = 1) { if (k <= 0) return; const r = em.c.rag, P = r.pose; for (const [n, v] of [['uArm' + S, u], ['lArm' + S, l]]) { const was = k < 1 ? P[n].clone() : null; r.aim(n, sx * v[0], v[1], v[2]); if (h) P[n].premultiply(_q.setFromAxisAngle(Y, h)); if (was) P[n].copy(was.slerp(P[n], k)); } }
// which way a forearm points now (his own frame), and a hand's turn part way to another: { along, back } from act.js hands()
export const fore = (em, S, out = new THREE.Vector3()) => out.copy(em.c.rag.parts['lArm' + S].def.dir).applyQuaternion(em.c.rag.pose['lArm' + S]);
export function hand(H, S, along, back, k = 1) { const A = H.along[S], B = H.back[S]; for (let i = 0; i < 3; i++) { A[i] += (along[i] - A[i]) * k; B[i] += (back[i] - B[i]) * k; } }
export const tup = (v) => [v.x, v.y, v.z];
// ---- the rest of what most of them want: PALM, a hand flat on something; paces, steps told for a man of 1.68 m, for his size; pt, a point that goes with him (x to his left, y up from the floor, z ahead of his
// hips, facing h, on feet o); place, a hand put on a point and kept there (along, back, pole: as his chest has them, turned h), its fingers' shape with it; hang, a hand carried on from its forearm
export const PALM = [0, -0.02, -0.09], paces = (k, L) => L.map(q => [q[0], q[1], q[2] * k, q[3] * k, ...q.slice(4)]);
export function pt(em, o, h, x, y, z, out = new THREE.Vector3()) { const v = spin([x, 0, z], h), k = em.kH, r = em.c.rag; em.L(v[0] + o.sway / k, 0, v[2] + o.shift / k, out); out.y = floorY(r.root.x, r.root.z) + y * k + o.bob; return out; }
export function place(em, H, S, p, at, along, back, pole, k, bob, h = 0, fingers = null) { if (k <= 0.001) return; k = min(1, k); const a = spin(along, h), b = spin(back, h); if (!em.warm) reachTo(em, S, p, at, a, b, spin(pole, h), k, bob, h); hand(H, S, a, b, k); if (fingers) shape(H.hand[S], H.hand[S], fingers, k); }
export function hang(em, H, S, sx, h = 0, open = 0) { const l = fore(em, S), hi = max(0, l.y); hand(H, S, [l.x, l.y, l.z], spin([sx * (1 - 0.8 * hi), 0.06, 0.16 - 1.1 * hi * open + 0.5 * hi * (1 - open)], h)); }
// A GLASS TO HIS LIPS, held from his own side as you'd hold it: kitb.js's sip has the hand round the far side of it, so the forearm went across his face. The arm's worked back from the
// glass's rim on his bottom lip (emotes.js glassFrame's sums, run backwards); give holdGlass `drink: SIP * k`. bob: what plant gave back
export const SIP = 0.5;
const _gA = new THREE.Vector3(), _gP = new THREE.Vector3(), _gL = new THREE.Vector3(), _gW = new THREE.Vector3(), _gM = new THREE.Vector3(), _gF = new THREE.Vector3(), _gS = new THREE.Vector3(), _gT = new THREE.Vector3(), _gI = new THREE.Vector3();
export function sipTo(em, S, k, tilt, pole, bob) { if (k <= 0) return; const s = em.kH, rad = pintRadius(PINT.gY) + 0.016, rTop = pintRadius(PINT.top) - 0.002, inw = S === 'R' ? 1 : -1;
  real(em, () => { const f = facing(em, _gF, _gS), lp = mouth(em, -0.004, 0.004, _gT, bob), mo = headFK(em, bob, _gM).addScaledVector(f, 0.07 * s); mo.y -= 0.06 * s; _gA.set(0, Math.cos(tilt), 0).addScaledVector(f, -Math.sin(tilt)).normalize();
    const w = _gW.copy(lp).addScaledVector(f, 0.08 * s).addScaledVector(_gS, -inw * 0.06 * s); w.y -= 0.06 * s;
    for (let i = 0; i < 8; i++) { _gP.copy(mo).sub(w).normalize(); _gI.copy(_gS).multiplyScalar(inw * 0.55).addScaledVector(f, 0.85).lerp(_gP, SIP); _gP.copy(_gI).addScaledVector(_gA, -_gI.dot(_gA)).normalize(); if (S === 'R') _gL.crossVectors(_gP, _gA); else _gL.crossVectors(_gA, _gP); _gL.normalize();
      w.lerp(_gI.copy(lp).addScaledVector(_gL, -0.052 * s).addScaledVector(_gP, -(rad + rTop) * s).addScaledVector(_gA, -(0.018 + PINT.top) * s), 0.7); }
    wristTo(em, S, w, pole || dirW(em, -inw * 0.9, -0.9, 0.15, _gI), bob, k); }); }
// a leg taken off the floor and put as told, k of the way (thigh and shin: which way each goes, out from his side, up, ahead)
export function laid(em, S, sx, thigh, shin, k) { if (k <= 0) return; const r = em.c.rag, P = r.pose; for (const [n, v] of [['uLeg' + S, thigh], ['lLeg' + S, shin]]) { const was = P[n].clone(); r.aim(n, sx * v[0], v[1], v[2]); P[n].copy(was.slerp(P[n], min(1, k))); } const fp = r.footPose && r.footPose['lLeg' + S]; if (fp && !em.warm) fp.q.slerp(_q.identity(), min(1, k)); }
// his hands' turns once the whole of him's tipped over by `a` round his hips (an emote's `flip` turns his body, not what it says of his hands)
const _tn = { along: { L: [0, 0, 0], R: [0, 0, 0] }, back: { L: [0, 0, 0], R: [0, 0, 0] } };
export function tipped(H, a) { const c = cos(a), s = sin(a); for (const w of ['along', 'back']) for (const S of ['L', 'R']) { const v = H[w][S], o = _tn[w][S]; o[0] = v[0]; o[1] = v[1] * c - v[2] * s; o[2] = v[1] * s + v[2] * c; } return _tn; }
