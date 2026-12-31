// MOVEMENT FOR THE SHARED EMOTES (js/emotekit/shared.js): a real person's, on whoever's doing it.
//   - stood(em): where his own feet are stood this frame, as the walking left them, and how. An emote that keeps his feet there never slides them.
//   - plant(em, w, o): his legs worked back from his feet (two bones from the hips as they'll be drawn), a planted foot rolling about its ball, his
//     hips never higher than a planted leg reaches. Returns the bob to give back.
//   - play(D, t): a recorded movement's picture at t (turns, arm directions, hips and feet in leg lengths), smooth between pictures (flipdata.js).
// All of it is a function of the emote's clock and the body's own sizes, so it's the same on every screen.
import * as THREE from 'three';
import { measure, limbQuat, twoBone } from './griddy.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), { sin, cos, max, min, sqrt, atan2 } = Math;
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _hip = new THREE.Vector3(), _ank = new THREE.Vector3(), _pole = new THREE.Vector3(), _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3(), _sb = new THREE.Quaternion(), _fb = new THREE.Quaternion();
const SIDES = [['L', 1], ['R', -1]], ST = new WeakMap();

// ---- where he's stood: read before the emote's touched his pose. { L, R: {x, z, y, yaw}, sway, shift, bob, leg (hip to ankle), G }
export function stood(em) {
  const r = em.c.rag, P = r.pose, G = measure(r); let s = ST.get(r); if (!s) ST.set(r, s = { L: {}, R: {}, q: new THREE.Quaternion(), pel: new THREE.Quaternion() });
  s.G = G; const was = (v, w) => (w && Math.abs(v - w) < 1e-9 ? 0 : v || 0); s.sway = r.legIK ? r.swayX || 0 : was(r.swayX, s.mySway); s.shift = was(r.shiftZ, s.myShift);      // (last frame's own lean isn't where he's stood)
  s.bob = r.bob || 0; s.leg = G.leg.L.L1 + G.leg.L.L2; s.pel.copy(P.pelvis); const pa = r.parts.pelvis.def.a;
  for (const [S, sx] of SIDES) { const L = G.leg[S], F = s[S];
    _hip.copy(L.hip).sub(pa).applyQuaternion(P.pelvis).add(pa).addScaledVector(_v.copy(L.vT).applyQuaternion(P['uLeg' + S]), L.L1).addScaledVector(_v.copy(L.vS).applyQuaternion(P['lLeg' + S]), L.L2);
    F.x = _hip.x + s.sway; F.z = _hip.z + s.shift; _v.set(0, 0, 1).applyQuaternion(P['lLeg' + S]); F.yaw = -atan2(_v.x, _v.z);
    if (em.warm || !(Math.abs(F.x - L.rest.x) < 0.25 && Math.abs(F.z - L.rest.z) < 0.3)) { F.x = L.rest.x; F.z = L.rest.z; F.yaw = -sx * 0.12; } }      // (mid stride: under him)
  return s;
}
// ---- his feet: o.L / o.R = { x, z (from where he's stood, m), up (off the floor, m), th (tipped, toes down +), yaw, down: planted, knee: which way it points (or nothing), ax/ay/az: in the air, the ankle itself }
// o.sway, o.bob, o.shift: his hips from where they were stood. The hips' turn (P.pelvis) is set first
export function plant(em, s, o) {
  const r = em.c.rag, P = r.pose, G = s.G, w = em.w == null ? 1 : em.w, pa = r.parts.pelvis.def.a, base = s.bob; let bob = o.bob || 0; const sway = s.sway + (o.sway || 0), shift = s.shift + (o.shift || 0);
  for (const [S] of SIDES) { const L = G.leg[S], F = o[S], f = L.foot;      // (each ankle: over a planted foot, round its ball as the heel comes up)
    const th = F.th || 0, z = f.ball, y1 = th > 0 ? f.A0 * cos(th) + z * sin(th) : f.A0, z1 = th > 0 ? z + f.A0 * sin(th) - z * cos(th) : 0, yaw = F.yaw == null ? s[S].yaw : F.yaw;
    F.Y = yaw; F.px = s[S].x + (F.x || 0) - z1 * sin(yaw); F.py = L.sole + (F.up || 0) + y1; F.pz = s[S].z + (F.z || 0) + z1 * cos(yaw);
    if (F.air > 0) { F.px += (F.ax - F.px) * F.air; F.py += (F.ay - F.py) * F.air; F.pz += (F.az - F.pz) * F.air; } }
  for (const [S] of SIDES) { const L = G.leg[S], F = o[S]; if (F.air >= 1) continue;
    _hip.copy(L.hip).sub(pa).applyQuaternion(P.pelvis).add(pa); const hx = _hip.x + sway - F.px, hz = _hip.z + shift - F.pz, R = (L.L1 + L.L2) * 0.9965, top = F.py + sqrt(max(0, R * R - hx * hx - hz * hz));
    if (_hip.y + base + bob > top) bob += (top - _hip.y - base - bob) * (1 - (F.air || 0)); }
  for (const [S, sx] of SIDES) { const L = G.leg[S], F = o[S];
    _hip.copy(L.hip).sub(pa).applyQuaternion(P.pelvis).add(pa); _hip.x += sway; _hip.y += base + bob; _hip.z += shift; _ank.set(F.px, F.py, F.pz);
    if (F.knee) _pole.copy(F.knee); else { _v.set(0, 0, 1).applyQuaternion(P.pelvis); const py = -atan2(_v.x, _v.z), ky = F.Y * 0.6 + py * 0.4 - sx * 0.05; _pole.set(-sin(ky), 0, cos(ky)); }
    twoBone(_hip, _ank, _pole, L.L1, L.L2, _d1, _d2); _sb.copy(P['lLeg' + S]); limbQuat(P['uLeg' + S], L.vT, _d1, _pole); limbQuat(P['lLeg' + S], L.vS, _d2, _pole);
    // (his foot turned as told whatever the shin does, from how he stood on it; the walking takes a posed foot a fifth of the way back before it's drawn: griddy.js)
    const fp = r.footPose && r.footPose['lLeg' + S]; if (!fp || em.warm) continue; const gt = r.legIK;
    if (gt && gt.written && gt.frame === r.frameNo) _fb.copy(_sb).multiply(fp.q); else { _v.set(0, 0, 1).applyQuaternion(_sb); _fb.setFromAxisAngle(Y, atan2(_v.x, _v.z)); }
    _fb.slerp(_q.setFromAxisAngle(Y, -F.Y).multiply(_q2.setFromAxisAngle(X, F.th || 0)), w); _sb.slerp(P['lLeg' + S], w); _q2.copy(_sb).invert().multiply(_fb); if (_q2.w < 0) _q2.set(-_q2.x, -_q2.y, -_q2.z, -_q2.w);
    const a = 2 * Math.acos(min(1, _q2.w)); if (a < 1e-5) fp.q.identity(); else { const n = sin(a / 2); fp.q.setFromAxisAngle(_v.set(_q2.x / n, _q2.y / n, _q2.z / n), min(1.05, a) * (w > 0 && gt ? 1.25 : 1)); } }
  // (an arm hung by his side rests on his shirt: Tommy's were held out from his, as if he'd a carpet under each: tommyanim.js clearArms)
  if (!em.warm) { const ar = r.armRoom || (r.armRoom = { f: 0, u: 0, l: 0 }); ar.f = r.frameNo || 0; ar.u = 0.055 * w; ar.l = 0.13 * w; }
  if (!em.warm) { r.keyed = r.frameNo; r.swayX = (s.sway + (sway - s.sway) * w) * (r.legIK ? 1.25 : 1); r.shiftZ = s.shift + (shift - s.shift) * w; s.mySway = r.swayX; s.myShift = r.shiftZ;
    em.at(1, 0, 'planted', () => em.onStop(() => { if (r.shiftZ === s.myShift) r.shiftZ = 0; if (!r.legIK && r.swayX === s.mySway) r.swayX = 0; s.mySway = s.myShift = 0; })); }
  return bob;
}

// ---- a recorded movement: t (s) -> its picture, in P: pelvis, chest, head (turns), uL, lL, uR, lR (which way each arm half points), hip, aL, aR (ankles), kL, kR (knees), thL, thR (feet's tip)
const V3 = ['uL', 'lL', 'uR', 'lR', 'hip', 'aL', 'aR', 'kL', 'kR'], PIC = new Map(), _qa = new THREE.Quaternion();
const data = (D) => D.f || (D.f = (() => { const b = atob(D.d), a = new Int16Array(b.length / 2); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(2 * i) | (b.charCodeAt(2 * i + 1) << 8); return a; })());
export function play(D, t, p = PIC.get(D)) {
  const f = data(D), W = D.w, n = D.n; if (!p) PIC.set(D, p = {}); if (!p.pelvis) { for (const k of ['pelvis', 'chest', 'head']) p[k] = new THREE.Quaternion(); for (const k of V3) p[k] = new THREE.Vector3(); }
  const x = min(n - 1, max(0, t * D.fps)), i = min(n - 2, Math.floor(x)), u = x - i, i0 = max(0, i - 1) * W, i1 = i * W, i2 = i1 + W, i3 = min(n - 1, i + 2) * W, u2 = u * u, u3 = u2 * u, c0 = (-u3 + 2 * u2 - u) / 2, c1 = (3 * u3 - 5 * u2 + 2) / 2, c2 = (-3 * u3 + 4 * u2 + u) / 2, c3 = (u3 - u2) / 2;
  const at = (c) => (c0 * f[i0 + c] + c1 * f[i1 + c] + c2 * f[i2 + c] + c3 * f[i3 + c]) / 8192; let c = 0;
  for (const k of ['pelvis', 'chest', 'head']) { p[k].set(f[i1 + c], f[i1 + c + 1], f[i1 + c + 2], f[i1 + c + 3]).normalize().slerp(_qa.set(f[i2 + c], f[i2 + c + 1], f[i2 + c + 2], f[i2 + c + 3]).normalize(), u); c += 4; }
  for (const k of V3) { p[k].set(at(c), at(c + 1), at(c + 2)); c += 3; }
  p.thL = at(c) * 2; p.thR = at(c + 1) * 2; return p;
}
