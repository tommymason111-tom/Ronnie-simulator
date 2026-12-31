// ACTING: the tools the four shared emotes were made again with (shared.js, 31 December 2026), for every emote. With moves.js (feet and legs, recorded movements)
// and common.js / kitb.js (props, reach) they're all an emote needs to move like a person:
//   - everything's told in time order down the body: hips, chest, shoulder, elbow, wrist, fingers, each 0.03 to 0.12 s after the last, and what's thrown settles (spring)
//   - an arm is only ever a shoulder turn and an elbow bend (armAt), or worked back from where the hand goes (common.js reach): it can't come apart or bend backwards
//   - his feet are planted (moves.js) and move by steps (step), his weight over one, then the other
import * as THREE from 'three';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), { sin, cos, exp, max, min } = Math;
export const DEG = Math.PI / 180, SIDES = [['L', 1], ['R', -1]];
export const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d)), lerp = (a, b, k) => a + (b - a) * k;
const _q = new THREE.Quaternion(), _u = new THREE.Vector3(), _l = new THREE.Vector3(), _p = new THREE.Vector3();
// thrown somewhere and settling there: 0 before t0, a little past 1, then 1 (how quick: w; how much it's held back: z, 1 none past)
export const spring = (t, t0, w = 17, z = 0.62) => { const x = t - t0; if (x <= 0) return 0; const d = w * Math.sqrt(1 - z * z); return 1 - exp(-z * w * x) * (cos(d * x) + (z * w / d) * sin(d * x)); };
// turned from how he already is: forward, about his own spine (to his left), over to his left, degrees
export const turnBy = (q, fwd, yaw, side) => q.multiply(_q.setFromAxisAngle(Y, yaw * DEG)).multiply(_q.setFromAxisAngle(X, fwd * DEG)).multiply(_q.setFromAxisAngle(Z, -side * DEG));
// ---- AN ARM: the upper arm f forward of hanging and o out from his side, the elbow bent e (degrees), the forearm folding up to the front, `inn` in across him.
// Aims both halves; returns which way the forearm points (read it before the next arm)
export function armAt(em, S, sx, f, o, e, inn) {
  f *= DEG; o *= DEG; e = max(4, e) * DEG; _u.set(sx * sin(o), -cos(o) * cos(f), cos(o) * sin(f)); _p.set(-sx * inn, 0.25, 1); _p.addScaledVector(_u, -_p.dot(_u)).normalize(); _l.copy(_u).multiplyScalar(cos(e)).addScaledVector(_p, sin(e));
  const r = em.c.rag; r.aim('uArm' + S, _u.x, _u.y, _u.z); r.aim('lArm' + S, _l.x, _l.y, _l.z); return _l;
}
// ---- HANDS: each finger's curl (0 straight, 1 in the palm), and part way from one shape to another
export const REST = { thumb: 0.3, index: 0.26, middle: 0.32, ring: 0.36, pinky: 0.4 }, HOOK = { thumb: 0.35, index: 0.5, middle: 0.52, ring: 0.54, pinky: 0.56 }, SPLAY = { thumb: 0.1, index: 0.1, middle: 0.09, ring: 0.12, pinky: 0.16 }, FIST = { thumb: 1, index: 1, middle: 1, ring: 1, pinky: 1 }, SCOOP = { thumb: 0.12, index: 0.14, middle: 0.2, ring: 0.26, pinky: 0.3 }, POINT = { thumb: 0.8, index: 0, middle: 1, ring: 1, pinky: 1 };
export function shape(o, a, b, k) { k = max(0, min(1, k)); for (const d in REST) o[d] = a[d] + (b[d] - a[d]) * k; return o; }
export const put3 = (a, x, y, z) => { a[0] = x; a[1] = y; a[2] = z; return a; };
// what an emote hands back, made once each file and filled every picture: { hand, along (which way the fingers point), back (which way the back of the hand faces) }
export const hands = () => ({ hand: { L: {}, R: {} }, along: { L: [0, 0, 0], R: [0, 0, 0] }, back: { L: [0, 0, 0], R: [0, 0, 0] } });
// ---- FEET, for moves.js plant: metres from where he's stood. `still` puts them back before each picture's told
export const feet = () => ({ L: { x: 0, z: 0, up: 0, th: 0, yaw: null, air: 0, knee: null }, R: { x: 0, z: 0, up: 0, th: 0, yaw: null, air: 0, knee: null }, sway: 0, bob: 0, shift: 0 });
export function still(o) { for (const S of ['L', 'R']) { const F = o[S]; F.x = F.z = F.up = F.th = F.air = 0; F.yaw = F.knee = null; } o.sway = o.bob = o.shift = 0; return o; }
// a step: foot F goes (dx, dz) from wherever the steps before left it, between t0 and t1: heel up first, lifted `up`, down again. Call them in time order after still()
export function step(F, t, t0, t1, dx, dz, up = 0.05) { if (t <= t0) return F; const u = min(1, (t - t0) / (t1 - t0)), k = ss(u); F.x += dx * k; F.z += dz * k; if (u < 1) { F.up += up * sin(Math.PI * min(1, max(0, (u - 0.08) / 0.92))); F.th += 0.45 * bump(u, 0, 0.18, 0.3, 0.62); } return F; }
