// THE GRIDDY, made again from the dance itself (Tommy's from 2.31.440; everybody's since
// 31 Dec 2026, each on his own leg and arm lengths). Studied frame by frame from a 30 fps reference of the dance (what it found is
// below; docs/WHERE.md "THE GRIDDY"; tests/griddy.test.mjs), then keyed for our own rig: nothing of the reference is
// in the game.
//
// THE DANCE. 16 beats, 0.379 s each on average (11.4 frames at 30 fps, ~158 beats a minute): one loop of 6.07 s. He's
// no metronome: the beats land where the dancer's do (LANDS, up to 3 frames off an even beat), and his arms run ahead
// of his feet or behind them beat by beat as the dancer's do (LEAD). Every beat is a hop:
//   IN beats (even): he lands on both feet, together, knees bent, hips turned well round to his right (40 degrees and
//     more); leant forward, both arms hung down and in, all but straight, the fists coming together low in front of
//     his hips. Then a big two-footed hop (hips ~12 cm up).
//   OUT beats (odd): he lands on his left foot, standing tall, the right heel tapped out in front of him (toes up; his
//     feet stay about hip width: the reach is forward, not out), hips squared up and over the left foot; both arms flung back and wide, some 40 degrees below
//     level and not a pair (the left the higher and wider, the right further back). Then a small skip off the ball of
//     the left foot while the right foot whips back under him.
//   beat 7: the hunch. The arms go out as elbows, forearms hanging, shoulders up, head tucked down; he tips to his
//     right, that arm dropped lower.
//   beat 8: fists to his chest; beats 8.4 to 9.7: the goggles. Upright, a flat hand held up either side of his eyes,
//     fingers up, PALMS OUT, lifting a little as he holds them; the feet keep hopping.
//   beats 11 to 16: the shuffle again (the widest fling on 11), and round.
//   All the while the way he faces drifts (up to 28 degrees to his right and back).
//
// HOW IT'S BUILT. All of it is a function of the emote's clock alone (the same on every screen: emote sync sends the
// id and the start). The feet are KEYED ON THE FLOOR and the legs worked back from them (two-bone IK from the hips as
// they'll be drawn this frame): a planted foot's pivot (the ball of the foot, or the heel on the tap) doesn't move
// while it's planted, so nothing slides; it rolls about that pivot (heel up before a hop, toes up on the tap). The
// hips' height is a curve through the lows and the tops of the hops, held under what the planted legs can reach.
// Arms: the swing is a pendulum through three shapes (in front of him, down by his sides, out behind), the forearm a
// little behind the upper arm. IN, his wrists go by IK to a point low in front of him, hung off his leant-over
// shoulders, which is what carries them past the front of his belly (his arms are short: his fingertips reach the top
// of his thighs, a fist apart). Past his sides the arms are held as far out as his own trunk needs (tommyanim.js
// clearArms would push them there otherwise, and then what's drawn isn't what was aimed). An arm flung back 45 degrees
// below level presses into the side of his chest (he's 44 to 47 cm across there, and the trunk's profile is right about
// it): for this dance the arms may sit that much nearer his trunk (ARM_ROOM, rag.armRoom: tommyanim.js clearArms and
// bodyrules.js bodyCheck allow it for the frames it's set, no other emote or pose). The fists to his chest and the goggles are IK
// too, to points measured off his own chest and face (his eyes: common.js nose), the wrist carried there along a path;
// there the arm's a real one (the elbow a hinge, the forearm rolled to turn the palm out, the wrist left straight: what
// bodyrules.js asks of Tommy in layers). He hops into it and out of it, so his feet never slide as it's blended.
// Every size is the body's own (leg and arm lengths, hip and shoulder widths, the foot's ankle, heel and ball: rig.js
// footAxes; the front of his belly and chest: common.js surface).
import * as THREE from 'three';
import * as K from './common.js';
import { anatomy } from '../anatomy.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, ramp = (x, a, b) => ss((x - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
// the clock: a beat (s), the beats in a loop, and when beat 0 (an IN landing) falls after the emote starts
export const GRIDDY = { beat: 91 / 240, beats: 16, t0: 0.2 };

// ---- a looping curve through keys ([[x, value], ...], x in [0, period)): Catmull-Rom, so it carries on through each key
function mkLoop(keys, period) { const n = keys.length, E = []; for (let j = -1; j <= n + 1; j++) { const k = keys[((j % n) + n) % n]; E.push([k[0] + Math.floor(j / n) * period, k[1]]); } return { E, period, x0: keys[0][0] }; }
function evLoop(L, x) {
  const E = L.E; x = L.x0 + ((((x - L.x0) % L.period) + L.period) % L.period); let i = 1; while (i < E.length - 3 && x >= E[i + 1][0]) i++;
  const ta = E[i - 1][0], a = E[i - 1][1], tb = E[i][0], b = E[i][1], tc = E[i + 1][0], c = E[i + 1][1], td = E[i + 2][0], d = E[i + 2][1];
  const h = tc - tb, u = (x - tb) / h, m1 = (c - a) / (tc - ta) * h, m2 = (d - b) / (td - tb) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c + (u3 - u2) * m2;
}
// THE DANCER'S OWN BEATS: the frame (30 a second, from beat 0) each of the 16 lands on. He's no metronome: beat 3 comes
// two frames early, he stays about that far ahead, and takes a long last beat. The clock runs through them smoothly
// (how many beats he is ahead of an even clock, a looping curve), so every beat lands where his does, in the same loop
const LANDS = [0, 11, 23, 32, 43, 54, 66, 77, 89, 100, 111, 123, 134, 145, 156, 168], LOOP_F = 182;
const AHEAD = mkLoop(LANDS.map((f, i) => [f / 30, i - f / 30 / GRIDDY.beat]), LOOP_F / 30);
const beatAt = (s) => s / GRIDDY.beat + evLoop(AHEAD, s);      // (the beat, s seconds after beat 0)
const landAt = (m) => (Math.floor(m / 16) * LOOP_F + LANDS[((Math.floor(m) % 16) + 16) % 16]) / 30;      // (and when beat m lands)
// the hips' height over the two beats of a cycle (metres for a 1.68 m body, from standing): the IN low, the big hop,
// the OUT low (as low as the leg out in front of him lets his hips stand: the heel's a long way ahead), the small skip
const HIP = mkLoop([[0, -0.038], [0.1, -0.032], [0.42, 0.07], [0.88, -0.028], [1, -0.04], [1.14, -0.034], [1.48, 0.045], [1.88, -0.03]], 2);
// the way he faces over the loop (degrees to his right)
const FACING = mkLoop([[0, 22], [2, 20], [4, 5], [6, 0], [8, 20], [10, 28], [11.5, 28], [13.5, 10], [15, 18]], 16);
// ---- the feet, keyed on the floor over a cycle. [beat in the cycle, x (to his left), z (ahead), toes turned (degrees to
// his right), pitch (degrees: + toes up, on the heel; - heel up, on the ball), flight]. x, z: the point of the floor
// under the ankle with the foot flat (metres for a 1.68 m body). A key with a flight is where the foot comes down, the
// flight how it gets there from the key before ({ h: how high, via: [x, z] a bulge in its path, pm: extra pitch midway });
// keys without are the same planted foot, rolling.
const FEET = {
  L: [[0, 0.049, 0.041, 40, 0], [0.12, 0.049, 0.041, 40, -5], [0.27, 0.049, 0.041, 40, -34],
    [0.87, 0.1, -0.04, 4, -15, { h: 0.12, pm: -10 }], [1, 0.1, -0.04, 4, 0], [1.13, 0.1, -0.04, 4, -5], [1.3, 0.1, -0.04, 4, -30],
    [1.86, 0.049, 0.041, 40, -13, { h: 0.035, pm: -5 }]],
  R: [[0, -0.049, -0.041, 40, 0], [0.12, -0.049, -0.041, 40, -5], [0.27, -0.049, -0.041, 40, -34],
    [0.85, -0.13, 0.27, 24, 24, { h: 0.11, pm: 6 }], [1, -0.13, 0.27, 24, 14], [1.16, -0.13, 0.27, 24, 10],
    [1.86, -0.049, -0.041, 40, -13, { h: 0.1, via: [0.015, -0.125], pm: -46 }]],
};
const groupOf = (c) => (c < 0.5 ? 0 : c < 1.5 ? 1 : 2);      // (which landing a key belongs to: this cycle's IN, its OUT, the next IN)
// one foot at beat b: F { x, y, z: the ankle (his own frame, metres), yaw (to his right), th (the foot's turn about its
// own side-to-side line: + toes down), down: on the floor }
function footAt(S, b, k, geo, F) {
  const keys = FEET[S], n = keys.length, j = Math.floor(b / 2), c = b - 2 * j;
  let i = 0; for (let q = 1; q < n; q++) if (keys[q][0] <= c) i = q;
  const A = keys[i], B = keys[(i + 1) % n], cB = i + 1 < n ? B[0] : 2, u = (c - A[0]) / (cB - A[0]);
  const dA = evLoop(FACING, 2 * j + groupOf(A[0])) * DEG, dB = evLoop(FACING, 2 * j + groupOf(cB)) * DEG;
  const ax = A[1] * Math.cos(dA) - A[2] * Math.sin(dA), az = A[1] * Math.sin(dA) + A[2] * Math.cos(dA), ay = A[3] * DEG + dA;
  let fx, fz, lift = 0, yaw, pitch;
  if (!B[5]) { fx = ax; fz = az; yaw = ay; pitch = lerp(A[4], B[4], ss(u)); F.down = true; }
  else {
    const fl = B[5], e = ss(u), arc = Math.sin(Math.PI * u), bx = B[1] * Math.cos(dB) - B[2] * Math.sin(dB), bz = B[1] * Math.sin(dB) + B[2] * Math.cos(dB);
    fx = lerp(ax, bx, e); fz = lerp(az, bz, e); yaw = lerp(ay, B[3] * DEG + dB, e); pitch = lerp(A[4], B[4], e) + (fl.pm || 0) * arc; lift = fl.h * 4 * u * (1 - u); F.down = false;
    if (fl.via) { const d = lerp(dA, dB, e); fx += (fl.via[0] * Math.cos(d) - fl.via[1] * Math.sin(d)) * arc; fz += (fl.via[0] * Math.sin(d) + fl.via[1] * Math.cos(d)) * arc; }
  }
  // the ankle, from the foot rolled about its pivot: the ball of the foot (heel up) or the heel (toes up)
  const th = -pitch * DEG, oz = pitch < 0 ? geo.ball : geo.heel, y1 = geo.A0 * Math.cos(th) + oz * Math.sin(th), z1 = oz + geo.A0 * Math.sin(th) - oz * Math.cos(th);
  F.x = fx * k - z1 * Math.sin(yaw); F.y = lift * k + y1; F.z = fz * k + z1 * Math.cos(yaw); F.yaw = yaw; F.th = th; F.lift = lift;
  return F;
}
// ---- the body's own measures (kept on it)
export function measure(r) {
  let G = r._griddy; if (G && G.fa === r.footAxes) return G;
  const D = r.parts, k = r.height / 1.68; G = { fa: r.footAxes, leg: {}, arm: {} };
  for (const S of ['L', 'R']) {
    const u = D['uLeg' + S].def, l = D['lLeg' + S].def, fa = r.footAxes && r.footAxes['lLeg' + S], ank = fa ? fa.ankle : l.b;
    const sole = fa ? fa.sole : Math.min(0, l.b.y - 0.04 * k);
    G.leg[S] = { hip: u.a, L1: u.a.distanceTo(u.b), L2: l.a.distanceTo(ank), vT: u.b.clone().sub(u.a).normalize(), vS: ank.clone().sub(l.a).normalize(),
      foot: { A0: ank.y - sole, ball: (fa ? fa.ball : ank.z + 0.12 * k) - ank.z, heel: (fa ? fa.heel : ank.z - 0.055 * k) - ank.z }, sole, rest: ank };
    const ua = D['uArm' + S].def, la = D['lArm' + S].def;
    G.arm[S] = { sh: ua.a, L1: ua.a.distanceTo(ua.b), L2: Math.max(0.1, la.a.distanceTo(la.b) - (r.handLen || 0.165 * k)) }; G.arm[S].reach = G.arm[S].L1 + G.arm[S].L2;
  }
  // his eyes, off his own face (the tip of his nose: common.js), in the head's rest frame from its centre
  const nose = K.nose(r).p, hc = D.head.def.center; G.eye = new THREE.Vector3(0.031 * k, nose.y - hc.y + 0.04 * k, nose.z - hc.z - 0.026 * k);
  // (and where his fists come to his chest before the goggles: half way up it, his knuckles all but on it)
  { const cd = D.chest.def, x = 0.135 * k, y = cd.a.y + 0.44 * (cd.b.y - cd.a.y); G.ch = new THREE.Vector3(x, y, K.surface(r, x, y, 0.03 * k).p.z + 0.05 * k); }
  try { r._griddy = G; } catch (e) { /* (a read-only stand-in) */ }
  return G;
}
// q: turn the bind direction `from` onto `to`, then twist about `to` so the bind's forward (the front of the knee)
// faces `fwd` as nearly as it can (as the walking does: gait.js limbQuat)
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
export function limbQuat(q, from, to, fwd) {
  q.setFromUnitVectors(from, to);
  _v.copy(Z).applyQuaternion(q); _v.addScaledVector(to, -_v.dot(to)); _v2.copy(fwd).addScaledVector(to, -fwd.dot(to));
  if (_v.lengthSq() < 1e-8 || _v2.lengthSq() < 1e-8) return q;
  _v.normalize(); _v2.normalize();
  return q.premultiply(_q3.setFromAxisAngle(to, Math.atan2(_v3.crossVectors(_v, _v2).dot(to), _v.dot(_v2))));
}
// two bones from `root` to `end` (lengths L1, L2), the joint between them bent towards `pole`: the first bone's
// direction in `d1`, the second's in `d2`
const _n = new THREE.Vector3(), _p = new THREE.Vector3(), _j = new THREE.Vector3();
export function twoBone(root, end, pole, L1, L2, d1, d2) {
  _n.copy(end).sub(root); let d = _n.length(); if (d < 1e-6) { _n.set(0, -1, 0); d = 1e-6; } else _n.multiplyScalar(1 / d);
  d = clamp(d, Math.abs(L1 - L2) + 1e-3, (L1 + L2) * 0.9995);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  _p.copy(pole).addScaledVector(_n, -pole.dot(_n)); if (_p.lengthSq() < 1e-8) _p.set(0, 0, 1).addScaledVector(_n, -_n.z); _p.normalize();
  _j.copy(root).addScaledVector(_n, a).addScaledVector(_p, h);
  d1.copy(_j).sub(root).normalize(); d2.copy(root).addScaledVector(_n, d).sub(_j).normalize();
}

// ---- the arms' shapes (the chest's own frame: x out to that side, y up, z ahead; [upper arm, forearm])
const HANG = [[0.5, -0.86, 0.02], [0.44, -0.87, 0.22]];      // (past his sides: as near them as his own trunk lets an arm hang with ARM_ROOM, tommyanim.js clearArms, so nothing has to push them out)
const OUT = { L: [[0.7, -0.64, -0.32], [0.78, -0.58, -0.24]], R: [[0.52, -0.71, -0.48], [0.6, -0.67, -0.38]] };      // (flung back and wide, 40 and 45 degrees below level; the left the higher and wider, the right further back)
// (the hunch: elbows up and out, forearms hanging. His right arm goes into it dropped out and down, nearly straight,
// and its elbow comes up after)
const HUNCH = { L: [[0.93, 0.05, 0.1], [0.1, -0.97, 0.22]], R: [[0.86, -0.3, 0.12], [0.16, -0.95, 0.24]], R0: [[0.72, -0.66, 0.1], [0.56, -0.8, 0.14]] };
const AMP_OUT = [1, 1, 0.95, 1, 1, 1.2, 0.92, 1], AMP_IN = [0.35, 1, 0.7, 1, 1, 0.25, 1, 0.9];      // (how far each beat's swing goes: OUT beats 1, 3 ... 15; IN beats 0, 2 ... 14)
const LOOSE = { thumb: 0.42, index: 0.5, middle: 0.56, ring: 0.6, pinky: 0.64 }, FIST = { thumb: 1, index: 0.9, middle: 0.93, ring: 0.94, pinky: 0.95 }, BEE = { thumb: 0.86, index: 0.05, middle: 0.04, ring: 0.06, pinky: 0.09 };      // (BEE: the flat hand of the goggles, fingers up and together)
const DIG = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const _F = { L: {}, R: {} }, _hip = new THREE.Vector3(), _ank = new THREE.Vector3(), _pole = new THREE.Vector3(), _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3();
const _pc = new THREE.Vector3(), _cc = new THREE.Vector3(), _hc = new THREE.Vector3(), _sh = new THREE.Vector3(), _w = new THREE.Vector3();
const _sb = new THREE.Quaternion(), _fb = new THREE.Quaternion(), _qy = new THREE.Quaternion(), _m = new THREE.Vector3(), _qu = new THREE.Quaternion(), _qf = new THREE.Quaternion(), _p2 = new THREE.Vector3(), _p3 = new THREE.Vector3(), _qa = new THREE.Quaternion(), _iu = new THREE.Vector3(), _il = new THREE.Vector3(), _hu = new THREE.Vector3(), _hl = new THREE.Vector3(), _ou = new THREE.Vector3(), _ol = new THREE.Vector3();
const armDir = (v, sx, out) => out.set(sx * v[0], v[1], v[2]).normalize().applyQuaternion(_qa);
// (how far his upper arms and forearms may press into his sides in this dance, metres: tommyanim.js clearArms and
// bodyrules.js bodyCheck take it off the arm's thickness. An arm 45 degrees below level sits 3.5 cm inside the trunk's
// profile 15 cm out from the shoulder, as a real arm presses into the side of a chest: seen clear of his body and both
// shirts, live and in layers)
const ARM_ROOM = [0.05, 0.02];
// how far ahead of his feet his arms run (beats), between each pair of beats: he snaps them in early after most OUT
// beats and holds them there, and throws them out late (beats 5, 7, 11 and 13 above all); the forearm behind the upper arm
const LEAD = mkLoop([[0.5, 0.22], [1.5, 0.25], [2.5, 0.09], [3.5, 0.12], [4.5, -0.2], [5.5, -0.01], [6.5, -0.12], [7.5, 0.05], [9.5, 0.09], [10.5, -0.2], [11.5, 0.25], [12.5, -0.12], [13.5, 0.25], [14.5, -0.01], [15.5, 0.22]], 16);
const FORE_LAG = 0.07;
// a turned towards b by t of the angle between them (in place; either may be any length, a comes out a unit long)
const _tq = new THREE.Quaternion(), _tb = new THREE.Vector3(), _ti = new THREE.Quaternion();
function turnTo(a, b, t) { if (a.lengthSq() < 1e-10) return a.copy(b).normalize(); a.normalize(); if (b.lengthSq() < 1e-10) return a;
  return a.applyQuaternion(_ti.identity().slerp(_tq.setFromUnitVectors(a, _tb.copy(b).normalize()), t)); }
// out = the curve from p0 (s 0) to p2 (s 1) that passes through p1 half way
function swing(out, p0, p1, p2, s) { const u = 1 - s, b0 = u * u - u * s, b1 = 4 * u * s, b2 = s * s - u * s;
  return out.set(p0.x * b0 + p1.x * b1 + p2.x * b2, p0.y * b0 + p1.y * b1 + p2.y * b2, p0.z * b0 + p1.z * b1 + p2.z * b2); }
const _shape = { L: {}, R: {} }, _along = { L: [0, 0, 0], R: [0, 0, 0] }, _back = { L: [0, 0, 0], R: [0, 0, 0] }, _hand = { L: null, R: null }, _oa = { L: null, R: null }, _ob = { L: null, R: null }, _out = { hand: _hand, along: _oa, back: _ob, bob: 0 };

export function griddy2(em, t) {
  const r = em.c.rag, P = r.pose, D = r.parts, k = em.kH, w = em.w == null ? 1 : em.w, G = measure(r);
  // (coming into it he goes straight to the first IN beat, by the player's own blend and the hop below: not half a
  // beat of the dance on top of the blend, which threw his elbow round at 5 m/s)
  const b = beatAt(Math.max(0, t - GRIDDY.t0)), c = ((b % 2) + 2) % 2;
  // (the hunch, the fists and the goggles are timed off the reference's frames, so by an even clock: n, 16 to a loop)
  const n = (Math.max(0, t - GRIDDY.t0) / GRIDDY.beat) % 16;
  const a = 0.5 - 0.5 * Math.cos(Math.PI * c);      // (0 on an IN beat, 1 on an OUT beat)
  const hun = ramp(n, 6.3, 6.9) * (1 - ramp(n, 7.15, 7.75)), gog = ramp(n, 7.8, 8.36) * (1 - ramp(n, 9.66, 10.14));
  const dn = ramp(n, 9.6, 10.02), carry = ramp(n, 7.35, 7.85) * (1 - ramp(n, 9.86, 10.33)), up = ramp(n, 7.9, 8.38) * (1 - dn);      // (his fists brought to his chest, then up to his eyes)
  const cyc = Math.floor(b / 2), ampO = AMP_OUT[((cyc % 8) + 8) % 8], ampI = AMP_IN[((Math.round(b / 2) % 8) + 8) % 8] * (b < 1 ? 0.8 : 1), deep = 0.55 + 0.45 * ampI;      // (the very first IN beat a little less, coming into it; deep: he folds less into an IN beat his arms make less of)
  // ---- the trunk: which way he faces (the slow drift, the hips turning into each IN beat), the lean, the head
  const face = evLoop(FACING, b), land = Math.exp(-((((((c % 1) + 0.5) % 1) - 0.57) / 0.13) ** 2));      // (land: just after each landing, the weight coming down through him)
  const yawP = (face + lerp(28 * deep, -4, a)) * DEG, yawC = (face + lerp(20 * deep, 0, a) + 5 * gog) * DEG;
  let lean = lerp(20 * deep, 0, a) + 3 * land; lean = lerp(lean, 27, hun); lean = lerp(lean, 3 + 2 * land, gog);
  let nod = lerp(15, 3, a) + 4 * land; nod = lerp(nod, 40, hun); nod = lerp(nod, -5 + 3 * land, gog);
  P.pelvis.setFromAxisAngle(Y, -yawP).multiply(_q.setFromAxisAngle(X, (lerp(13, 3, a) + 4 * hun) * DEG)).multiply(_q.setFromAxisAngle(Z, 4 * a * DEG));
  P.chest.setFromAxisAngle(Y, -yawC).multiply(_q.setFromAxisAngle(X, lean * DEG)).multiply(_q.setFromAxisAngle(Z, (-6 * a * (1 - gog) + (10 - 5 * ramp(n, 6.78, 7.22)) * hun) * DEG));
  P.head.setFromAxisAngle(Y, -yawC * lerp(0.45, 0.9, gog)).multiply(_q.setFromAxisAngle(X, nod * DEG)).multiply(_q.setFromAxisAngle(Z, 3 * a * (1 - gog) * DEG));
  // ---- the hips: their height (the hops), over the left foot on an OUT beat and back from the heel that's out in front
  let bob = (evLoop(HIP, c) - 0.008 * hun) * k; const sway = lerp(-0.015, 0.05, a) * k * w, shift = lerp(0.008, -0.03, a) * k * w;
  // ---- the feet on the floor, the hips held under what the planted legs reach, the legs worked back from the feet
  const pd = D.pelvis.def, base = r.bob || 0;
  // (coming into it and going out of it he's off the floor: a small hop carries his feet between where they stood and
  // where they dance, so they never slide along the floor as it's blended in or out)
  const hop = 4 * w * (1 - w);
  for (const S of ['L', 'R']) { footAt(S, b, k, G.leg[S].foot, _F[S]); if (hop > 0) { _F[S].y += 0.09 * k * hop; _F[S].down = false; } }
  for (const S of ['L', 'R']) { const L = G.leg[S], F = _F[S]; if (!F.down) continue;
    _hip.copy(L.hip).sub(pd.a).applyQuaternion(P.pelvis).add(pd.a); const hx = _hip.x + sway - F.x, hz = _hip.z + shift - F.z, R = (L.L1 + L.L2) * 0.994, top = L.sole + F.y + Math.sqrt(Math.max(0, R * R - hx * hx - hz * hz));
    if (_hip.y + base + bob > top) bob = top - _hip.y - base; }
  for (const S of ['L', 'R']) { const L = G.leg[S], F = _F[S];
    _hip.copy(L.hip).sub(pd.a).applyQuaternion(P.pelvis).add(pd.a); _hip.x += sway; _hip.y += base + bob; _hip.z += shift;
    _ank.set(F.x, L.sole + F.y, F.z);
    const ky = (F.yaw + yawP) / 2 + (S === 'L' ? -7 : 7) * DEG; _pole.set(-Math.sin(ky), 0, Math.cos(ky));      // (the knee: between where the foot and the hips point, out a little)
    twoBone(_hip, _ank, _pole, L.L1, L.L2, _d1, _d2);
    _sb.copy(P['lLeg' + S]); limbQuat(P['uLeg' + S], L.vT, _d1, _pole); limbQuat(P['lLeg' + S], L.vS, _d2, _pole);
    // the foot: turned and rolled as keyed whatever the shin's doing. Blended in and out as the player blends the
    // shin (from how he stood to the dance, by the emote's weight) from the foot he stood on: flat on the floor as
    // the walking left it this frame (gait.js), not straight on the end of a shin that leans as he stands, which dipped
    // his toes into the floor as the emote ended. (The walking eases a posed foot a fifth of the way back each frame
    // before it's drawn, gait.js relax: turned that much further here, as kitb.js flatFoot does)
    const fp = r.footPose && r.footPose['lLeg' + S];
    if (fp && !em.warm) { const gt = r.legIK;
      if (gt && gt.written && gt.frame === r.frameNo) _fb.copy(_sb).multiply(fp.q); else { _v.set(0, 0, 1).applyQuaternion(_sb); _fb.setFromAxisAngle(Y, Math.atan2(_v.x, _v.z)); }
      _fb.slerp(_q.setFromAxisAngle(Y, -F.yaw).multiply(_q2.setFromAxisAngle(X, F.th)), w); _sb.slerp(P['lLeg' + S], w);
      _q2.copy(_sb).invert().multiply(_fb); if (_q2.w < 0) { _q2.x = -_q2.x; _q2.y = -_q2.y; _q2.z = -_q2.z; _q2.w = -_q2.w; }
      const ang = 2 * Math.acos(Math.min(1, _q2.w)); if (ang < 1e-5) fp.q.identity(); else { const sn = Math.sin(ang / 2); fp.q.setFromAxisAngle(_v.set(_q2.x / sn, _q2.y / sn, _q2.z / sn), Math.min(1.05, ang) * (w > 0 && gt ? 1.25 : 1)); } }
  }
  if (!em.warm) { r.swayX = sway * (r.legIK ? 1.25 : 1); r.shiftZ = shift;
    em.at(t, 0, 'g_end', () => em.onStop(() => { r.shiftZ = 0; })); }      // (his feet are left as they are: the walking has them from the next frame)
  // ---- the arms. Where the chest, the shoulders and the head are this frame (his own frame, from the hips up)
  const cd = D.chest.def, hd = D.head.def;
  _pc.copy(pd.center).sub(pd.a).applyQuaternion(P.pelvis).add(pd.a); _pc.x += sway; _pc.y += base + bob; _pc.z += shift;
  _cc.copy(cd.a).sub(pd.center).applyQuaternion(P.pelvis).add(_pc).add(_v.copy(cd.center).sub(cd.a).applyQuaternion(P.chest));
  _hc.copy(hd.a).sub(cd.center).applyQuaternion(P.chest).add(_cc).add(_v.copy(hd.center).sub(hd.a).applyQuaternion(P.head));
  // (the arms' own frame: the way the chest faces, and a third of its lean: they hang from the shoulders, not off the spine)
  _qa.setFromAxisAngle(Y, -yawC).multiply(_q.setFromAxisAngle(X, 0.35 * lean * DEG));
  const hx = Math.max(0, (r.handLen || 0) - 0.165 * k);      // (a big hand's extra length (Ronnie's is 20 cm): his fists that much further apart where they pass in front of him)
  const lead = evLoop(LEAD, b), aU = 0.5 - 0.5 * Math.cos(Math.PI * (c + lead)), aL = 0.5 - 0.5 * Math.cos(Math.PI * (c + lead - FORE_LAG));      // (the arms a little ahead of the feet, the forearm a little behind the upper arm)
  const A = em.warm ? null : anatomy(r);
  if (!em.warm) { const ar = r.armRoom || (r.armRoom = { f: 0, u: 0, l: 0 }); ar.f = r.frameNo || 0; ar.u = ARM_ROOM[0] * w; ar.l = ARM_ROOM[1] * w; }
  _qy.setFromAxisAngle(Y, -yawC); _m.set(0, G.arm.L.sh.y, G.arm.L.sh.z).sub(cd.center).applyQuaternion(P.chest).add(_cc);      // (the way his chest faces; the middle of his shoulders)
  for (const S of ['L', 'R']) { const sx = S === 'L' ? 1 : -1, AR = G.arm[S];
    r.shoulderA(D['uArm' + S].def, P.chest, null, _sh).sub(cd.center).applyQuaternion(P.chest).add(_cc);
    // IN: the arms hung down in front of him off his leant-over shoulders, all but straight, the hands coming in low in
    // front of his hips: the wrist four fifths of the arm's reach below the shoulders and nearly half of it ahead of them (the
    // way his chest faces), which carries it past the front of his own belly; the elbows a little out and forward
    _w.set(sx * (0.1 * k + 0.9 * hx), -0.84 * AR.reach, 0.36 * AR.reach).applyQuaternion(_qy).add(_m); _pole.set(sx * 0.8, 0.2, 0.5).applyQuaternion(_qy);
    twoBone(_sh, _w, _pole, AR.L1, AR.L2, _iu, _il);
    armDir(HANG[0], sx, _hu); armDir(HANG[1], sx, _hl); armDir(OUT[S][0], sx, _ou); armDir(OUT[S][1], sx, _ol);
    // (a pendulum: from in front of him, down past his sides, to out behind: a curve through all three)
    swing(_d1, _iu.lerp(_hu, 1 - ampI), _hu, _ou.lerp(_hu, 1 - ampO), aU); swing(_d2, _il.lerp(_hl, 1 - ampI), _hl, _ol.lerp(_hl, 1 - ampO), aL);
    if (hun > 0) { armDir(HUNCH[S][0], sx, _p2); armDir(HUNCH[S][1], sx, _p3);
      if (S === 'R') { const h2 = ramp(n, 6.78, 7.22); _p2.lerp(armDir(HUNCH.R0[0], sx, _v), 1 - h2).normalize(); _p3.lerp(armDir(HUNCH.R0[1], sx, _v), 1 - h2).normalize(); }
      _p3.x += sx * hx / AR.L2; _d1.lerp(_p2, hun); _d2.lerp(_p3, hun); }
    _d1.normalize(); _d2.normalize();
    if (carry > 0) {
      // the goggles: a flat hand held up either side of his eyes, palm out, fingers up (his own face and hand: its
      // inner edge at the outer corner of that eye, its middle level with it, a little in front of his face; lifted a
      // touch through the hold); the elbow under the wrist, so the forearm carries straight on into the hand
      const hl = r.handLen || 0.165 * k, hs = Math.min(hl, 0.165 * k);      // (hs: a big hand's held no further out than anyone's)
      _w.set(sx * (G.eye.x + (S === 'L' ? 0.24 * hl : Math.min(0.74 * hl, 0.098 * k))), G.eye.y - (0.56 - (S === 'L' ? 0 : 0.12)) * hl + 0.22 * ramp(n, 8.35, 9.4) * hs, G.eye.z + (S === 'L' ? 0.07 : 0.035) * k).applyQuaternion(P.head).add(_hc);
      _p3.set(sx * 0.1, 1, 0.04).normalize().applyQuaternion(P.head).multiplyScalar(-AR.L2).add(_w).addScaledVector(_sh, -0.5).addScaledVector(_w, -0.5);      // (from the middle of shoulder to wrist to where the elbow would be)
      // (his wrist carried there, by his chest, from wherever the swing has it, and the elbow round with it: a path
      // through the air in front of him, not one arm shape faded into another)
      _v.copy(_sh).addScaledVector(_d1, AR.L1); _v2.copy(_v).addScaledVector(_d2, AR.L2); _v3.copy(_sh).add(_v2).multiplyScalar(-0.5).add(_v);
      // (the elbow under his fist at his chest, turned round to under his wrist at his eyes)
      turnTo(_pole.set(sx * 0.45, -1, 0.05).applyQuaternion(P.chest), _p3, up); _pole.multiplyScalar(0.5 * AR.L1).lerp(_v3, 1 - carry);
      // (and down again the way the dancer drops them: his fists to in front of his chest, a little wider and further
      // out than they came up, then let fall into the swing)
      const ex = n < 9 ? 0 : 1;
      _w.lerp(_p2.set(sx * (G.ch.x + (0.03 * k + 0.8 * hx) * ex), G.ch.y + 0.02 * k * ex, G.ch.z + 0.09 * k * ex).sub(cd.center).applyQuaternion(P.chest).add(_cc), 1 - up).lerp(_v2, 1 - carry);
      twoBone(_sh, _w, _pole, AR.L1, AR.L2, _d1, _d2);
    }
    r.aim('uArm' + S, _d1.x, _d1.y, _d1.z); r.aim('lArm' + S, _d2.x, _d2.y, _d2.z);
    // his hands: loose fists (tighter on the IN beats and in the hunch), opened flat for the goggles: fingers up, the
    // back of the hand to his face
    const sh = _shape[S], tight = clamp((1 - a) * 0.95 + hun, 0, 1), gh = ramp(n, 7.95, 8.36) * (1 - ramp(n, 9.68, 10.06));
    for (const dname of DIG) sh[dname] = lerp(lerp(LOOSE[dname], FIST[dname], tight), BEE[dname], gh);
    _hand[S] = sh;
    const H = A && A.hands && A.hands[S]; let rest = 0;
    if (carry > 0.001) { const du = D['uArm' + S].def.dir, df = D['lArm' + S].def.dir;
      // As his fists come up the arm's a real one, not two limbs aimed: the upper arm rolled about its own line so the
      // elbow bends to its front (a hinge: bodyrules.js), the forearm swung on from it with no roll of its own; then
      // the forearm rolled to bring the back of the hand round to his face (a wrist doesn't roll, the forearm does: a
      // quarter turn at most), and only what's left of it given to the wrist
      limbQuat(_qu, du, _d1, _d2); _n.copy(df).applyQuaternion(_qu); _qf.setFromUnitVectors(_n, _d2).multiply(_qu);
      if (H && gog > 0.001) {
        _v2.set(sx * 0.1, 0, -1).normalize().applyQuaternion(P.head); _v3.copy(H.palm).negate().applyQuaternion(_qf);
        _p2.copy(_v3).addScaledVector(_d2, -_v3.dot(_d2)); _p3.copy(_v2).addScaledVector(_d2, -_v2.dot(_d2));
        if (_p2.lengthSq() > 1e-6 && _p3.lengthSq() > 1e-6) { _p2.normalize(); _p3.normalize();
          const turn = Math.atan2(_n.crossVectors(_p2, _p3).dot(_d2), _p2.dot(_p3)), roll = clamp(turn, -1.57, 1.57); rest = turn - roll;
          _qf.premultiply(_q.setFromAxisAngle(_d2, roll * gog)); } }
      P['uArm' + S].slerp(_qu, carry); P['lArm' + S].slerp(_qf, carry);
    }
    // (the wrist: straight on from the forearm but for the goggles, the fingers turned up and what's left of the turn)
    _oa[S] = _ob[S] = null;
    // (his hands otherwise: the back of each out to its own side as the arm hangs, up as it's flung out, so nobody dances with his palms turned out: Ronnie's hands are made further round than anyone's)
    const lay = Math.min(1, Math.abs(_d2.x) * 1.15) ** 2; _p3.set(sx * (1 - lay), 0.15 + lay, 0.12).normalize().applyQuaternion(_qa);
    if (H && !(gog > 0.001)) { _back[S][0] = _p3.x; _back[S][1] = _p3.y; _back[S][2] = _p3.z; _ob[S] = _back[S]; }
    if (H && gog > 0.001) {
      _v.set(sx * 0.1, 1, 0.04).normalize().applyQuaternion(P.head).lerp(_d2, 1 - gog).normalize();      // (the fingers: from the forearm's line to up)
      _v2.copy(H.palm).negate().applyQuaternion(P['lArm' + S]).applyQuaternion(_q.setFromAxisAngle(_d2, rest * gog)).lerp(_p3, 1 - ramp(gog, 0, 0.5)).normalize();      // (the back of the hand)
      _along[S][0] = _v.x; _along[S][1] = _v.y; _along[S][2] = _v.z; _back[S][0] = _v2.x; _back[S][1] = _v2.y; _back[S][2] = _v2.z; _oa[S] = _along[S]; _ob[S] = _back[S];
    }
  }
  // (the hips' height: the player gives it by the emote's weight, and a leg half bent is only a quarter of the way down, so
  // the crouch comes in by the weight again: his feet stay on the floor through the blend; and the hop that carries it)
  _out.bob = (bob < 0 ? bob * w : bob) + (w > 0.02 ? 0.045 * k * hop / w : 0);
  // ---- his face, the words and the sounds: a grin, his eyebrows up behind the goggles; a thud on every landing
  K.face(em, { smile: 0.45 + 0.2 * gog, brow: 0.2 + 0.4 * gog, jaw: 0.06 + 0.16 * gog });
  em.at(t, 0.15, 'g_a', () => em.say('\uE07A THE GRIDDY', null, 'drum')); em.at(t, GRIDDY.t0 + landAt(8) + 0.17, 'g_b', () => em.say('\uE07B \uE07B', null, 'clap'));
  for (let m = 0; m <= 16; m++) em.at(t, GRIDDY.t0 + landAt(m) - 0.02, 'g_s' + m, () => em.say('', null, 'sd_step'));
  return _out;
}
