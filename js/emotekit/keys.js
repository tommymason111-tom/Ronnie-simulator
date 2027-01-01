// KEY POSES: an emote acted the way an animator does it, on top of act.js and moves.js (Tommy's, Ian's, Ronnie's, Chloe's and Lewis's own four, 31 December 2026).
//   keys(rows, lag)            rows of [time, number, number...] (null: nothing said for that one just then); returns (t, out) -> the numbers at t. Smooth through every key,
//                              never past one, stopping only where a number turns back or stays put. lag: how much later each number's told (what makes one part follow another)
//   BODY rows                  [t, sway, shift, bob (cm, his hips from where he's stood: to his left, ahead, up), hips forward, turned, over; chest the same; head the same (degrees, each
//                              from upright: + forward / to his left / over to his left), heels (degrees, both up)]. The hips go first, the chest 0.03 s after, the head 0.06
//   ARM rows                   [t, forward, out, elbow (degrees from hanging: act.js armAt), in (-1 out .. 1 across him, x100), palm (+ turned down, - up, 0 thumb up), wrist (+ bent
//                              to the palm)]. The shoulder goes first, the elbow 0.03 s after, the palm 0.05, the wrist 0.08
//   body(em, t, B, F)          poses hips, chest, head and legs (F: act.js feet(), its steps already told), the heel of a foot he's off coming up by itself. Returns the bob
//   arm(em, H, S, sx, a)       an arm from its numbers, going with his chest, and his hand on the end of it (H: act.js hands())
//   handOn(em, H, S, sx, palm, wrist)   the hand again, once the arm's been put somewhere else (common.js reach)
//   turned(H, S, along, back, k)        that hand k of the way to facing so;   onHip(em, H, S, sx, k, bob): it on his hip, the elbow out
//   put(em, S, at, tip, k, pole, bob)   common.js reach with the elbow sent any way at all: pole, a direction in his own frame (to his left, up, ahead)
//   spun(em, s, a), spunHand(H, S, a)   an emote that turns all of him round by a (out.spin, times its weight): his hips' way from his feet turned with him, and a hand's (body and arm before it)
//   hop(F, t, t0, t1, h)       both feet off the floor between t0 and t1, h metres
import * as THREE from 'three';
import { DEG, ss, turnBy } from './act.js';
import { stood, plant } from './moves.js';
import { reach, fk, onPart, surface } from './common.js';

const { max, min, sin, cos, hypot } = Math, _u = new THREE.Vector3(), _l = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _h = new THREE.Vector3();
export function keys(rows, lag = null) {
  const cols = []; for (let c = 1; c < rows[0].length; c++) { const T = [], V = [], M = []; for (const r of rows) if (r[c] != null) { T.push(r[0]); V.push(r[c]); }
    for (let i = 0; i < T.length; i++) { if (!i || i === T.length - 1) { M.push(0); continue; } const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], d0 = (V[i] - V[i - 1]) / h0, d1 = (V[i + 1] - V[i]) / h1; M.push(d0 * d1 <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1)); }
    cols.push({ T, V, M, i: 0, lag: lag ? lag[c - 1] || 0 : 0 }); }
  const own = new Array(cols.length).fill(0);
  return (t, out = own) => { for (let c = 0; c < cols.length; c++) { const C = cols[c], T = C.T, x = t - C.lag, n = T.length - 1; if (x <= T[0]) { out[c] = C.V[0]; continue; } if (x >= T[n]) { out[c] = C.V[n]; continue; }
    let i = C.i; if (x < T[i] || i >= n) i = 0; while (x > T[i + 1]) i++; C.i = i; const h = T[i + 1] - T[i], u = (x - T[i]) / h, u2 = u * u, u3 = u2 * u; out[c] = (2 * u3 - 3 * u2 + 1) * C.V[i] + (u3 - 2 * u2 + u) * h * C.M[i] + (3 * u2 - 2 * u3) * C.V[i + 1] + (u3 - u2) * h * C.M[i + 1]; } return out; };
}
const LB = [0, 0, 0, 0, 0, 0, 0.03, 0.03, 0.03, 0.06, 0.06, 0.06, 0], LA = [0, 0, 0.03, 0.03, 0.05, 0.08];
export const bodyKeys = (rows, lag = LB) => keys(rows, lag), armKeys = (rows, lag = LA) => keys(rows, lag);
export const FLAT = { thumb: 0.12, index: 0.03, middle: 0.03, ring: 0.05, pinky: 0.08 };      // (a flat hand, the fingers together)
export const HANG = [6, 9, 10, 12, 0, 6];      // (an arm by his side, as an ARM row: where they start and end)

export function hop(F, t, t0, t1, h) { if (t <= t0 || t >= t1) return F; const u = (t - t0) / (t1 - t0), y = 4 * u * (1 - u) * h; F.L.up += y; F.R.up += y; F.bob += y; const th = 0.5 * sin(Math.PI * u); F.L.th = max(F.L.th, th); F.R.th = max(F.R.th, th); return F; }
export function body(em, t, B, F, s = stood(em)) {
  const b = B(t), k = em.kH / 100, P = em.c.rag.pose; F.sway += b[0] * k; F.shift += b[1] * k; F.bob += b[2] * k;
  // (whichever foot his weight's gone off: its heel up, its knee soft)
  const L = F.L, R = F.R, lx = s.L.x + L.x, lz = s.L.z + L.z, dx = s.R.x + R.x - lx, dz = s.R.z + R.z - lz, on = ((s.sway + F.sway - lx) * dx + (s.shift + F.shift - lz) * dz) / max(0.01, dx * dx + dz * dz), up = (b[12] || 0) * DEG;
  L.th = max(L.th, up, 0.42 * ss((on - 0.62) / 0.42)); R.th = max(R.th, up, 0.42 * ss((0.38 - on) / 0.42));
  turnBy(P.pelvis, b[3], b[4], b[5]); turnBy(P.chest, b[6], b[7], b[8]); turnBy(P.head, b[9], b[10], b[11]); return plant(em, s, F);
}
// (his chest's own turn, for an arm: which way it faces all of it, how it leans by as much as the arm's lifted: a hanging arm hangs straight down)
function withChest(P, y, v) { const c = P.chest, n = hypot(c.y, c.w) || 1; _q.set(0, c.y / n, 0, c.w / n).slerp(c, max(0, min(1, (1 + y) / 2))); return v.applyQuaternion(_q); }
export function arm(em, H, S, sx, a) {
  const f = a[0] * DEG, o = a[1] * DEG, e = max(4, a[2]) * DEG, r = em.c.rag; _u.set(sx * sin(o), -cos(o) * cos(f), cos(o) * sin(f)); _p.set(-sx * a[3] / 100, 0.25, 1); _p.addScaledVector(_u, -_p.dot(_u)).normalize(); _l.copy(_u).multiplyScalar(cos(e)).addScaledVector(_p, sin(e));
  const y = _u.y; withChest(r.pose, y, _u); _l.applyQuaternion(_q); _p.applyQuaternion(_q); r.aim('uArm' + S, _u.x, _u.y, _u.z); r.aim('lArm' + S, _l.x, _l.y, _l.z); facing(H, S, sx, a[4], a[5]);
}
function facing(H, S, sx, palm, wrist) { _n.crossVectors(_p, _u).multiplyScalar(sx); _n.addScaledVector(_l, -_n.dot(_l)).normalize().applyAxisAngle(_l, sx * palm * DEG); const w = wrist * DEG, A = H.along[S], B = H.back[S], c = cos(w), n = sin(w);
  A[0] = _l.x * c - _n.x * n; A[1] = _l.y * c - _n.y * n; A[2] = _l.z * c - _n.z * n; B[0] = _n.x * c + _l.x * n; B[1] = _n.y * c + _l.y * n; B[2] = _n.z * c + _l.z * n; }
export function handOn(em, H, S, sx, palm = 0, wrist = 0) {
  const r = em.c.rag, P = r.pose; _u.copy(r.parts['uArm' + S].def.dir).applyQuaternion(P['uArm' + S]).normalize(); _l.copy(r.parts['lArm' + S].def.dir).applyQuaternion(P['lArm' + S]).normalize();
  _p.set(0, 0.25, 1).applyQuaternion(P.chest).multiplyScalar(0.06).add(_l); _p.addScaledVector(_u, -_p.dot(_u)).normalize(); facing(H, S, sx, palm, wrist);
}
export function turned(H, S, along, back, k) { k = max(0, min(1, k)); if (k <= 0) return; for (const [v, w] of [[H.along[S], along], [H.back[S], back]]) if (w) for (let i = 0; i < 3; i++) v[i] += (w[i] - v[i]) * k; }
const HIPA = { L: [-0.35, -0.55, 0.76], R: [0.35, -0.55, 0.76] }, HIPB = { L: [0.9, 0.15, 0.4], R: [-0.9, 0.15, 0.4] };
export function onHip(em, H, S, sx, k, bob = 0) {
  if (k <= 0.001 || em.warm) return; const r = em.c.rag, kH = em.kH, F = surface(r, sx * 0.15 * kH, r.parts.uLegL.def.a.y + 0.15 * kH, 0.03 * kH); _h.copy(F.p); _h.x += sx * 0.03 * kH; const at = onPart(em, 'pelvis', _h, bob, _h);
  reach(em, S, at, 0.05, k, [1.2, 0.1], bob); turned(H, S, HIPA[S], HIPB[S], k);
}
const _s = new THREE.Vector3(), _d = new THREE.Vector3(), _w = new THREE.Vector3(), _e = new THREE.Vector3(), _u0 = new THREE.Quaternion(), _l0 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
export function put(em, S, at, tip = 0, k = 1, pole = [0, -1, 0], bob = 0) {
  const r = em.c.rag, Up = r.parts['uArm' + S], Lp = r.parts['lArm' + S], U = r.pose['uArm' + S], L = r.pose['lArm' + S]; if (em.warm || !Up || !Lp || !(k > 0.001)) return;
  const par = r.parts[Up.def.parent], C = fk(em, null, bob)[r.defs.indexOf(par.def)], L1 = Up.def.a.distanceTo(Up.def.b), L2 = max(0.12, Lp.def.a.distanceTo(Lp.def.b) - tip); r.shoulderA(Up.def, r.pose.chest, U, _s).sub(par.def.center).applyQuaternion(C.q).add(C.p);
  for (let n = 0; n < 5; n++) { _d.copy(at).sub(_s); const D = min(L1 + L2 - 0.005, max(Math.abs(L1 - L2) + 0.02, _d.length())); _d.normalize(); const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D); _w.set(pole[0], pole[1], pole[2]).applyAxisAngle(Y, r.yaw); _w.addScaledVector(_d, -_w.dot(_d)).normalize();
    _e.copy(_s).addScaledVector(_d, a).addScaledVector(_w, Math.sqrt(max(0, L1 * L1 - a * a))); _w.copy(_s).addScaledVector(_d, D); if (!r.girdle || !r.shoulderMoved(S, C.p, C.q, _s, _e)) break; }      // (the shoulder goes with the arm: common.js reach)
  _w.sub(_e).applyAxisAngle(Y, -r.yaw); _e.sub(_s).applyAxisAngle(Y, -r.yaw); _u0.copy(U); _l0.copy(L); r.aim('uArm' + S, _e.x, _e.y, _e.z); r.aim('lArm' + S, _w.x, _w.y, _w.z); if (k < 0.999) { U.copy(_u0.slerp(U, k)); L.copy(_l0.slerp(L, k)); }
}
export function spun(em, s, a) { if (em.warm || !a) return; const r = em.c.rag, f = r.legIK ? 1.25 : 1, x = r.swayX / f, z = r.shiftZ, c = cos(a), n = sin(a); r.swayX = s.mySway = (x * c + z * n) * f; r.shiftZ = s.myShift = z * c - x * n; }
export function spunHand(H, S, a) { if (!a) return; const c = cos(a), n = sin(a); for (const v of [H.along[S], H.back[S]]) { const x = v[0], z = v[2]; v[0] = x * c + z * n; v[2] = z * c - x * n; } }
