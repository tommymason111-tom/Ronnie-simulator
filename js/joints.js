// EVERYBODY'S ARMS, WITHIN WHAT A REAL ARM DOES (the owner, 30 December 2026: joints "should only be able to move certain
// ways... calculated for body parts as a normal thing across all of the people in the game"). The limits are the table's,
// tools/rig/limits.json (tests/joints.test.mjs holds the two together); what's what: docs/modes/joints.md.
//
// One pass over each arm, after everything has posed it (js/ragdoll.js sync), whoever posed it. The shoulder, the elbow
// and the wrist are mostly in the right place: it's which way they FACE that isn't, because an arm is pointed (rag.aim)
// by the shortest turn from the T-pose, which knows nothing of elbows. So:
//   1. the ELBOW'S A HINGE: the upper arm's rolled about its own length till the elbow's bend is in its plane
//   2. what a shoulder can't do (lifted too far across or behind, rolled too far): the elbow swings round the line from
//      the shoulder to the wrist, no further than it must, the hand where it was
//   3. an elbow shut past 150 or bent back past straight: the hand moves along that line, no further than it must
//   4. the hand's turn, forearm first and then the wrist, inside what each does. A hand somebody asked to face a way
//      (an emote, a gun, something held) keeps it wherever an arm can; one that only came out that way goes back to rest
// An arm that was fine is left exactly as it was. Limits are eased into over their last degrees, and everything's carried
// on from the last picture, so nothing pops. Plain numbers all through: nothing's made each frame.
import { NEW_BODIES } from './bodies.js';
const DEG = Math.PI / 180, TAU = Math.PI * 2, { abs, sqrt, sin, cos, atan2, acos, asin, min, max, exp, PI } = Math;
// The numbers the functions below share, all in one place: a `let` each would make a new number every time one's written
// (a number handed to a function, or handed back by one, makes a new one too, unless the browser folds that function into
// its caller, which it stops doing in anything this big: so they go in by N.g0, g1.. and come out by N.r. It was 1.6 to
// 3.5 KB an arm each picture, and is nothing. A row like `(N.g0 = a, wrap(), N.r)` is just wrap(a))
const N = { fold: 0, sx: .5, sy: .5, sz: .5, D: .5, wx: .5, wy: .5, wz: .5,      // the line from shoulder to wrist, how long it is, and the wrist
  px: .5, py: .5, pz: .5, bx: .5, by: .5, bz: .5, ca: .5, sa: .5,      // which side of that line the elbow's on (p), and square to both (b); how far along it and off it
  ux: .5, uy: .5, uz: .5, fx: .5, fy: .5, fz: .5, cx: .5, cy: .5, cz: .5, cb: .5, sb: .5,      // the upper arm, the forearm, the inside of the elbow (the way it bends), the bend
  eDir: .5, eRoll: .5, roll: .5, dy: .5, eUp: .5, gUp: .5,      // how far past a shoulder's limits that is
  nx: .5, ny: .5, nz: .5, mx: .5, my: .5, mz: .5, ox: .5, oy: .5, oz: .5, ro: .5, bd: .5, sd: .5,      // the hand's own x, y, z; the forearm's roll and the wrist's bend and lean that takes
  h0: .5, h1: .5, h2_: .5, i0: .5, i1: .5, i2: .5, j0: .5, j1: .5, j2: .5,      // the hand as it's asked for
  e0: .5, e1: .5, e2: .5, l0: .5, l1: .5, l2: .5, p0: .5, p1: .5, p2: .5, B0: .5,      // the elbow as posed, the way a straight one faces, where the palm's to be, the bend as posed
  k0_: .5, k1_: .5, k2_: .5, kc: .5, ks: .5, c0: .5, c1: .5, c2: .5,      // a turn about a line, and what it made
  h2: .5, gb: .5, ask: .5, upMax: .5, easy: .5, best: .5, goC: .5, goP: .5, chi0: .5, ph: .5, at: .5, c: .5,
  g0: .5, g1: .5, g2: .5, g3: .5, g4: .5, g5: .5, g6: .5, r: .5,  t0: .5, t1: .5, up: .5, x: .5, y: .5, a: .5, q0: .5, q1: .5, q2: .5, m: .5 };      // what the looking round goes by, and what it found
for (const k in N) N[k] = 0;
const P3 = new Float64Array(3), U0 = new Float64Array(3), Ln = new Float64Array(3);      // (three numbers at a time: a point or a way, the upper arm's way as posed, a straight arm's elbow's)
export const LIM = { out: 170, ahead: 170, across: 40, behind: 50, rollIn: 90, rollOut: 70, rollOutUp: 100, elbow: 150, forearm: 80, back: 70, fwd: 75, little: 20, thumb: 30 };
const QUARTER = [LIM.out * DEG, LIM.ahead * DEG, LIM.across * DEG, LIM.behind * DEG];
const FORE = LIM.forearm * DEG, R_IN = LIM.rollIn * DEG, R_OUT = LIM.rollOut * DEG, R_UP = LIM.rollOutUp * DEG, FLEX = LIM.elbow * DEG;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
function sst() { const a = N.g0, b = N.g1, x = clamp((N.g2 - a) / (b - a), 0, 1); N.r = x * x * (3 - 2 * x); }
function wrap() { const a = N.g0; N.r = (a > PI ? a - TAU : a < -PI ? a + TAU : a); }
// atan2 to a thousandth of a degree, several times quicker than the real one, for the looks round: N.y and N.x to N.a
function at2() { const x = N.x, y = N.y, a = abs(x), b = abs(y), m = a > b ? a : b; if (m < 1e-12) { N.a = 0; return; } const t = (a > b ? b : a) / m, s = t * t; let r = t * (0.999866 + s * (-0.3302995 + s * (0.180141 + s * (-0.085133 + s * 0.0208351)))); if (b > a) r = PI / 2 - r; if (x < 0) r = PI - r; N.a = y < 0 ? -r : r; }
// up to `hi`, never past it: as it was till `m` short of it, then slower and slower
function soft() { const x = N.g0, hi = N.g1, m = N.g2; N.r = (x <= hi - m ? x : hi - m * exp((hi - m - x) / m)); }
function softly() { const x = N.g0, lo = N.g1, hi = N.g2, m = N.g3; N.r = (x > 0 ? (N.g0 = x, N.g1 = hi, N.g2 = m, soft(), N.r) : -(N.g0 = -x, N.g1 = -lo, N.g2 = m, soft(), N.r)); }

// ---------------------------------------------------------------- quaternions as four numbers in a row of a list
function mul(o, i, a, j, b, k) { const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3];
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; }
function mulInv(o, i, a, j, b, k) { const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = -b[k], by = -b[k + 1], bz = -b[k + 2], bw = b[k + 3];      // (a x b's inverse)
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; }
function invMul(o, i, a, j, b, k) { const ax = -a[j], ay = -a[j + 1], az = -a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3];
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; }
const flip = (o, i) => { o[i + 1] = -o[i + 1]; o[i + 2] = -o[i + 2]; };      // (the right arm seen in a mirror, as a left one)
// three columns (a frame), put in M9, to a quaternion
const M9 = new Float64Array(9);
function fromCols(o, i) { const xx = M9[0], xy = M9[1], xz = M9[2], yx = M9[3], yy = M9[4], yz = M9[5], zx = M9[6], zy = M9[7], zz = M9[8], t = xx + yy + zz; let s;
  if (t > 0) { s = 0.5 / sqrt(t + 1); o[i + 3] = 0.25 / s; o[i] = (yz - zy) * s; o[i + 1] = (zx - xz) * s; o[i + 2] = (xy - yx) * s; }
  else if (xx > yy && xx > zz) { s = 2 * sqrt(1 + xx - yy - zz); o[i + 3] = (yz - zy) / s; o[i] = 0.25 * s; o[i + 1] = (yx + xy) / s; o[i + 2] = (zx + xz) / s; }
  else if (yy > zz) { s = 2 * sqrt(1 + yy - xx - zz); o[i + 3] = (zx - xz) / s; o[i] = (yx + xy) / s; o[i + 1] = 0.25 * s; o[i + 2] = (zy + yz) / s; }
  else { s = 2 * sqrt(1 + zz - xx - yy); o[i + 3] = (xy - yx) / s; o[i] = (zx + xz) / s; o[i + 1] = (zy + yz) / s; o[i + 2] = 0.25 * s; } }

// ---------------------------------------------------------------- an arm: what never changes about it, and where it is
// Everything's worked out as if it were a left arm hanging down: x out from the body, y up, z ahead, the elbow bending
// ahead, the palm to the thigh. `zu`, `zf`: how far the line between the joints is ahead of the middle of the skin there.
export function makeArm(o) { invMul(Q, 12, o.KF, 0, o.KN, 0); const made = (N.g0 = 2 * atan2(-Q[13], Q[15]), wrap(), N.r); return {      // (made: how far round its forearm the hand was made)
  side: o.side, L1: o.L1, L2: o.L2, cu: cos(o.zu), su: sin(o.zu), cf: cos(o.zf), sf: sin(o.zf), fore: FORE - min(10 * DEG, abs(o.zf)), b0: o.zf - o.zu, tilt: DEG + 0.8 * abs(o.zf), KU: Float64Array.from(o.KU), KF: Float64Array.from(o.KF), KN: Float64Array.from(o.KN), P: Float64Array.from(o.P), Sx: o.Sx, Sy: o.Sy, Sz: o.Sz, size: o.size || 1, midX: o.midX || 0.24, midZ: o.midZ || 0.19, ox: 1 / (0.86 * (o.midX || 0.24)), oz: 1 / (o.midZ || 0.19), ob: 1 / (0.75 * (o.midZ || 0.19)),
  q: new Float64Array(16), e: new Float64Array(3), w: new Float64Array(3), dE: new Float64Array(3), dW: new Float64Array(3),      // q: upper arm, forearm, hand (in the chest's frame), and one spare; e, w: from the shoulder to the elbow and the wrist
  fl: 0, dr: 0, bb: 0, ss: 0, H: new Float64Array(4), R: new Float64Array(12), goC: 0, goP: 0, wn: 0, had: false, len: 0, sh: new Float64Array(3), odd: false, sp: 0.4, sc: 0.3, wb: 0, wc: 0, wp: 0, off: new Float64Array(3), act: false, fresh: true, GS: new Float64Array(3), GV: new Float64Array(3), X: new Float64Array(3), W: new Float64Array(3), U: new Float64Array(3), O: new Float64Array(3), Of: new Float64Array(3), F: new Float64Array(3), T: new Float64Array(3), S: new Float64Array(3), V: new Float64Array(3),      // (the last picture's: the forearm's roll and the wrist, which way its elbow would face straight, and did, the upper arm, and as posed, the line to the wrist, the elbow's side of it)
  em: false, gw: 0, G: new Float64Array(3), Po: Float64Array.from(o.P), fx: -1, fa: new Float64Array(3), way: false, flat: false, rd: new Float64Array(3), hold: false, bit: false, least: 0, dn: sqrt(o.L1 * o.L1 + o.L2 * o.L2 + 2 * o.L1 * o.L2 * cos(FLEX + o.zf - o.zu - 4 * DEG)), bt: 0, got: 0, bad: 0, age: 0, made, cm: cos(made), sm: sin(made), gb: 0, vp: 0, vq: 0, rel: new Float64Array(3) }; }

// (where the arm is with its elbow swung `ph` round: numbers shared by the functions below)

function swing(A) { const c = cos(N.at), s = sin(N.at), qx = c * N.px + s * N.bx, qy = c * N.py + s * N.by, qz = c * N.pz + s * N.bz;
  N.ux = N.ca * N.sx + N.sa * qx; N.uy = N.ca * N.sy + N.sa * qy; N.uz = N.ca * N.sz + N.sa * qz; N.fx = (N.wx - A.L1 * N.ux) / A.L2; N.fy = (N.wy - A.L1 * N.uy) / A.L2; N.fz = (N.wz - A.L1 * N.uz) / A.L2;
  N.cb = N.ux * N.fx + N.uy * N.fy + N.uz * N.fz; N.cx = N.fx - N.cb * N.ux; N.cy = N.fy - N.cb * N.uy; N.cz = N.fz - N.cb * N.uz; N.sb = sqrt(N.cx * N.cx + N.cy * N.cy + N.cz * N.cz);
  if (N.sb > 1e-4) { N.cx /= N.sb; N.cy /= N.sb; N.cz /= N.sb; } else { N.cx = -qx; N.cy = -qy; N.cz = -qz; } }
// how far the upper arm's lifted past what a shoulder does that way (eDir), and rolled past what it does (eRoll): radians, none under 0
function shoulder(A) {
  const dx = A.cu * N.ux - A.su * N.cx, dz = A.cu * N.uz - A.su * N.cz; N.dy = A.cu * N.uy - A.su * N.cy;      // (the way the arm's skin runs)
  N.y = sqrt(max(0, 1 - N.dy * N.dy)); N.x = -N.dy; at2(); const up = N.up = N.a; N.y = dz; N.x = dx; at2(); let t = N.a / (PI / 2); if (t < 0) t += 4; const i = min(3, t | 0), f = t - i, a = QUARTER[i], b = QUARTER[(i + 1) & 3], sl = (b - a) / (PI / 2), g = sl / max(0.12, sqrt(dx * dx + dz * dz));
  N.eUp = up - a - (b - a) * f; if (N.eUp > 0 && up > 140 * DEG) { N.g0 = 140 * DEG; N.g1 = 156 * DEG; N.g2 = up; sst(); N.eUp *= 1 - N.r; }      // (straight up, or nearly, there's no across or behind: a hair off it the wrong way was 120 degrees past, and the arm was thrown round behind their neck)
  N.gUp = g; N.eDir = N.eUp / sqrt(1 + g * g);
  rolled(A); N.roll = N.a; rollOver(); }
// the whole arm brought back about its shoulder to what a shoulder does (when no swing of the elbow gets it there: then it's
// the hand that gives way), and its forearm brought round the upper arm to where that can be rolled
// (never by more than so much: a hand on somebody's head that ends up out in the air is a worse picture than a shoulder a bit past its limit)
function within(A) { let any = false, left = 0.9;
  for (let i = 0; i < 8 && N.eUp > -1.5 * DEG && left > 0.001; i++) { const dx = A.cu * N.ux - A.su * N.cx, dz = A.cu * N.uz - A.su * N.cz, h = sqrt(dx * dx + dz * dz), up = acos(clamp(-N.dy, -1, 1)), F = min(left, 20 * DEG, (N.eUp + 2 * DEG) / (1 + N.gUp * N.gUp)), u2 = max(0, up - F), t = atan2(dz, dx) + clamp(F * N.gUp / max(0.12, h), -0.5, 0.5), s2 = sin(u2), n0 = s2 * cos(t), n1 = -cos(u2), n2 = s2 * sin(t);
    P3[0] = dx; P3[1] = N.dy; P3[2] = dz; N.q0 = n0; N.q1 = n1; N.q2 = n2; whole(P3); shoulder(A); left -= F; any = true; }
  const o = N.eRoll + A.tilt / max(0.35, N.sb); if (o > 0 && N.sb > 0.02) { const a = clamp(N.roll > 0 ? -o : o, -1.2, 1.2);      // (a little inside: the forearm's own skin runs a few degrees off its bones, and shows a nearly straight elbow bent further round than it is)
     (N.g0 = a, turn()); N.cx = N.c0; N.cy = N.c1; N.cz = N.c2; N.fx = N.cb * N.ux + N.sb * N.cx; N.fy = N.cb * N.uy + N.sb * N.cy; N.fz = N.cb * N.uz + N.sb * N.cz; shoulder(A); any = true; }
  return any; }
// (upper arm, its elbow's inside and forearm turned as one, by the shortest turn from P to q)
function whole(P) { shortest(P);
  N.g0 = N.ux; N.g1 = N.uy; N.g2 = N.uz; spun(); N.ux = N.c0; N.uy = N.c1; N.uz = N.c2; N.g0 = N.cx; N.g1 = N.cy; N.g2 = N.cz; spun(); N.cx = N.c0; N.cy = N.c1; N.cz = N.c2; N.g0 = N.fx; N.g1 = N.fy; N.g2 = N.fz; spun(); N.fx = N.c0; N.fy = N.c1; N.fz = N.c2; }
// a turn about a line (the module's own numbers, so nothing's made), and a way turned by it: c0, c1, c2
function shortest(P) { const a0 = P[0], a1 = P[1], a2 = P[2], b0 = N.q0, b1 = N.q1, b2 = N.q2, x = a1 * b2 - a2 * b1, y = a2 * b0 - a0 * b2, z = a0 * b1 - a1 * b0, l = sqrt(x * x + y * y + z * z); if (l > 1e-7) { N.k0_ = x / l; N.k1_ = y / l; N.k2_ = z / l; N.ks = l; N.kc = a0 * b0 + a1 * b1 + a2 * b2; } else { N.ks = 0; N.kc = 1; } }      // (from P to q)
function spun() { const v0 = N.g0, v1 = N.g1, v2 = N.g2; const d = (N.k0_ * v0 + N.k1_ * v1 + N.k2_ * v2) * (1 - N.kc); N.c0 = N.kc * v0 + N.ks * (N.k1_ * v2 - N.k2_ * v1) + d * N.k0_; N.c1 = N.kc * v1 + N.ks * (N.k2_ * v0 - N.k0_ * v2) + d * N.k1_; N.c2 = N.kc * v2 + N.ks * (N.k0_ * v1 - N.k1_ * v0) + d * N.k2_; }
// the upper arm's roll for the inside of its elbow facing c: from straight ahead with the arm hanging, taken where the arm is by the shortest turn; inwards is +. Into N.a
function rolled(A) { const dx = A.cu * N.ux - A.su * N.cx, dz = A.cu * N.uz - A.su * N.cz, zx = A.cu * N.cx + A.su * N.ux, zy = A.cu * N.cy + A.su * N.uy, zz = A.cu * N.cz + A.su * N.uz, k = 1 / max(1e-3, 1 - N.dy), h = zx * dx + zy * (N.dy - 1) + zz * dz;
  N.y = -(zx - dx * k * h); N.x = zz - dz * k * h; at2(); }
function rolledTo(A) { rolled(A); N.r = N.a; }
function outLim() { const up = N.g0; N.r = R_OUT + (R_UP - R_OUT) * min(1, up / (PI / 2)); }
// (straight up it has no meaning: the shortest turn from hanging could go any way round)
function rollOver() { const r = N.roll, up = N.up, k = 1 - (N.g0 = 149 * DEG, N.g1 = 153 * DEG, N.g2 = up, sst(), N.r); N.eRoll = k <= 0 ? -9 : r > 0 ? (r - R_IN) * k - (1 - k) : (-r - (N.g0 = up, outLim(), N.r)) * k - (1 - k); }
// the hand against that forearm: the forearm's roll, the wrist's bend (to the palm +) and lean (to the thumb +)
// n: how many goes at it: 2 from nothing, 1 from a roll that's close (the last look's)
function hand(A, n) { let hx = N.cy * N.uz - N.cz * N.uy, hy = N.cz * N.ux - N.cx * N.uz, hz = N.cx * N.uy - N.cy * N.ux;      // (the upper arm's own x, out sideways from the elbow's bend)
  const k = hx * N.fx + hy * N.fy + hz * N.fz; hx -= k * N.fx; hy -= k * N.fy; hz -= k * N.fz; const l = 1 / max(1e-6, sqrt(hx * hx + hy * hy + hz * hz)); X[0] = hx * l; X[1] = hy * l; X[2] = hz * l;
  X[3] = N.fy * X[2] - N.fz * X[1]; X[4] = N.fz * X[0] - N.fx * X[2]; X[5] = N.fx * X[1] - N.fy * X[0];      // (the forearm's own front, not rolled, square to it)
  if (n > 1) N.ro = 0; for (let i = 0; i < n; i++) { N.g0 = N.ro; foreAs(A);
    const ex = N.nx * V[3] + N.ny * V[4] + N.nz * V[5], ey = max(-1, min(1, N.mx * V[3] + N.my * V[4] + N.mz * V[5])), ez = N.ox * V[3] + N.oy * V[4] + N.oz * V[5], r = sqrt(ex * ex + ez * ez); N.y = sqrt(1 - ey * ey); N.x = -ey; at2(); if (r > 1e-6) { N.bd = N.a * ex / r; N.sd = N.a * ez / r; } else N.bd = N.sd = 0;
    // (its roll: what's left of the hand's turn once the wrist's bend is taken off)
    const kk = ez / max(1e-3, 1 - ey), zx = N.ox - kk * (V[3] - N.mx), zy = N.oy - kk * (V[4] - N.my), zz = N.oz - kk * (V[5] - N.mz);
    N.y = -(zx * V[0] + zy * V[1] + zz * V[2]); N.x = zx * V[6] + zy * V[7] + zz * V[8]; at2(); const o = N.ro + N.a; N.ro = o > PI ? o - TAU : o < -PI ? o + TAU : o; } }
const X = new Float64Array(6), V = new Float64Array(9);
// the forearm's skin with it rolled r: its x, down it, and its front (it rolls about the line from the elbow to the wrist, which its skin can be a few degrees off)
function rollFore(A) { const r = N.g0; const c = cos(r), s = sin(r), k0 = c * X[3] - s * X[0], k1 = c * X[4] - s * X[1], k2 = c * X[5] - s * X[2];
  V[0] = c * X[0] + s * X[3]; V[1] = c * X[1] + s * X[4]; V[2] = c * X[2] + s * X[5]; V[3] = A.cf * N.fx - A.sf * k0; V[4] = A.cf * N.fy - A.sf * k1; V[5] = A.cf * N.fz - A.sf * k2; V[6] = A.cf * k0 + A.sf * N.fx; V[7] = A.cf * k1 + A.sf * N.fy; V[8] = A.cf * k2 + A.sf * N.fz; }
// ...and that forearm as its hand has it, the hand rolled r: the forearm rolled that far less how far round it the hand was made (Ronnie's palms are 66 degrees round from everyone else's on theirs)
function foreAs(A) { const r = N.g0; N.g0 = r - A.made; rollFore(A); const c = A.cm, s = A.sm, x = V[0], y = V[1], z = V[2]; V[0] = c * x + s * V[6]; V[1] = c * y + s * V[7]; V[2] = c * z + s * V[8]; V[6] = c * V[6] - s * x; V[7] = c * V[7] - s * y; V[8] = c * V[8] - s * z; }
// the hand turned so its forearm's rolled r and its wrist bent b and s: into the hand's own x, y, z
function turnHand(A) { const r = N.g0, b = N.g1, s = N.g2; N.g0 = r; foreAs(A); const t = sqrt(b * b + s * s), k = t > 1e-6 ? sin(t) / t : 1, vx = k * b, vy = -cos(t), vz = k * s;
  // (the shortest turn that takes `v` onto straight down, column by column)
  const q = 1 / max(1e-3, 1 - vy), a00 = 1 - vx * vx * q, a02 = -vx * vz * q, a22 = 1 - vz * vz * q;
  N.nx = a00 * V[0] + vx * V[3] + a02 * V[6]; N.ny = a00 * V[1] + vx * V[4] + a02 * V[7]; N.nz = a00 * V[2] + vx * V[5] + a02 * V[8];
  N.mx = vx * V[0] + vy * V[3] + vz * V[6]; N.my = vx * V[1] + vy * V[4] + vz * V[7]; N.mz = vx * V[2] + vy * V[5] + vz * V[8];
  N.ox = a02 * V[0] + vz * V[3] + a22 * V[6]; N.oy = a02 * V[1] + vz * V[4] + a22 * V[7]; N.oz = a02 * V[2] + vz * V[5] + a22 * V[8]; }

// ...and how far round its skin's then rolled from the upper arm's, elbow and all: the same, but for the few degrees each is off its own line
function skinRoll(A) { const r = N.g0; N.g0 = r; foreAs(A); const hx = N.cy * N.uz - N.cz * N.uy, hy = N.cz * N.ux - N.cx * N.uz, hz = N.cx * N.uy - N.cy * N.ux, d0 = A.cu * N.ux - A.su * N.cx, d1 = A.cu * N.uy - A.su * N.cy, d2 = A.cu * N.uz - A.su * N.cz, k0 = A.cu * N.cx + A.su * N.ux, k1 = A.cu * N.cy + A.su * N.uy, k2 = A.cu * N.cz + A.su * N.uz;
  const vx = V[3] * hx + V[4] * hy + V[5] * hz, vy = -(V[3] * d0 + V[4] * d1 + V[5] * d2), vz = V[3] * k0 + V[4] * k1 + V[5] * k2, zx = V[6] * hx + V[7] * hy + V[8] * hz, zy = -(V[6] * d0 + V[7] * d1 + V[8] * d2), zz = V[6] * k0 + V[7] * k1 + V[8] * k2, k = (zx * vx + zy * (vy - 1) + zz * vz) / max(1e-3, 1 - vy);
  { N.r = atan2(-(zx - vx * k), zz - vz * k); return; } }

// how wrong the arm is with its elbow swung ph round (0: nothing past a limit, the elbow where it was). `ask`: how much of
// that is for the hand's turn (a hand nobody asked to face a way doesn't move an elbow)
const NEAR = 5 * DEG, up2 = (x) => (x > 0 ? x * x : 0);

// how far a point of the arm (from the shoulder) is out from the middle of the body, squared: 1 is its own trunk's surface there (an oval, their own width and depth: LINES), more is clear of it
function clear(A) { const x = N.g0, y = N.g1, z = N.g2; const a = (A.Sx + x) * A.ox, d = A.Sz + z, b = d * (d > 0 ? A.oz : A.ob), r = a * a + b * b; const h = A.flat ? FL.u : -0.08; { N.r = y > h ? r + 40 * (y - h) : r; return; } }
const CLEAR = 1.25;
// (the same for a wrist or a hand up by the collar, where a trunk's less deep than at the belly)
function chest(A) { const x = N.g0, y = N.g1, z = N.g2; if (y > 0.06) { N.r = 9; return; } const a = (A.Sx + x) * A.ox, b = (A.Sz + z) * A.oz / (1 - FL.c * (N.g0 = -0.3, N.g1 = 0, N.g2 = y, sst(), N.r)); { N.r = a * a + b * b; return; } }
// (level food, by what it costs. w: a degree past a wrist's limits: that's what tips it. e: an awkward wrist. h: the elbow
// swung round. y, m: it turned about straight up as it's carried, and at the mouth, where past `a` degrees it isn't its
// bitten end that's bitten. d: the elbow past where a shoulder has it. k: how much worse than the best there is it's left.
// o, g: how much of what's found is taken up each picture. t: how long it's looked for once it's in their mouth, s.
// i, u: the upper arm in their own body, and how far under the shoulder that counts from. v, b, c: the same for the hand, the
// chest going in towards the neck. f: the elbow folded tighter than it goes. s: as good as the best, so it stops there)
const FL = { w: 40, e: 1.4, h: 0.045, y: 0.05, m: 0.04, a: 75, k: 1.25, d: 38, o: 0.4, g: 0.5, t: 0.17, b: 1.1, c: 0.3, f: 10, s: 1.13, v: 1.2, i: 14.5, u: -0.06 };
function cost(A) { swing(A); shoulder(A); const ph = N.at, up = N.up; let c = (A.flat ? FL.d : 6) * up2(N.eDir + NEAR) + (A.flat ? FL.d : 4) * up2(N.eRoll + max(NEAR, A.tilt + 3 * DEG)) + N.h2 * ph * ph + 4 * up2(up - N.upMax);
  // (the elbow kept out of the body: its trunk's an oval from hip to shoulder)
  const ex = (A.Sx + A.L1 * N.ux) / (0.2 * A.size), ez = (A.Sz + A.L1 * N.uz) / (0.16 * A.size), in2 = ex * ex + ez * ez; if (in2 < 1 && N.uy < 0.1) c += 1.5 * (1 - sqrt(in2)) * (1 - sqrt(in2));
  // (...and the upper arm no further into their own body than it was posed)
  { const a = A.L1, k = 0.7 * a; c += (A.flat ? FL.i : A.gw > 0 && !A.way ? 0.6 : 1.4) * (up2(N.t0 - (N.g0 = k * N.ux, N.g1 = k * N.uy, N.g2 = k * N.uz, clear(A), N.r)) + up2(N.t1 - (N.g0 = a * N.ux, N.g1 = a * N.uy, N.g2 = a * N.uz, clear(A), N.r))); }
  if (N.ask > 0 && A.flat) { hand(A, 1); const M = 10 * DEG;      // (from where a limit starts to be eased into: any nearer and the hand isn't where it's asked to be, and the arm goes after it)
    c += FL.w * (up2(max(abs(N.ro) - A.fore, abs(N.ro + A.dr) - FORE + 2 * DEG) + M) + up2(N.sd - LIM.thumb * DEG + M) + up2(-N.sd - LIM.little * DEG + M) + up2(N.bd - LIM.fwd * DEG + M) + up2(-N.bd - LIM.back * DEG + M)) + N.easy * FL.e * (up2(abs(N.ro) - 45 * DEG) + up2(abs(N.bd) - 35 * DEG) + 2 * up2(abs(N.sd) - 8 * DEG)) + FL.f * N.fold + FL.b * (up2(FL.v - (N.g0 = N.wx, N.g1 = N.wy, N.g2 = N.wz, chest(A), N.r)) + up2(FL.v - (N.g0 = N.wx - 0.09 * N.mx, N.g1 = N.wy - 0.09 * N.my, N.g2 = N.wz - 0.09 * N.mz, chest(A), N.r))); }
  else if (N.ask > 0) { hand(A, 1); c += N.ask * ((A.way ? 3 : 1.5) * up2(abs(N.ro) - A.fore + NEAR) + 1.5 * (up2(N.sd - LIM.thumb * DEG) + up2(-N.sd - LIM.little * DEG)) + up2(N.bd - LIM.fwd * DEG + NEAR) + up2(-N.bd - LIM.back * DEG + NEAR) + (A.way ? 0.2 * up2(N.bd - 18 * DEG) : 0) + N.easy * (up2(abs(N.ro) - 45 * DEG) + up2(abs(N.bd) - 35 * DEG) + 2 * up2(abs(N.sd) - 8 * DEG))); }
  N.c = c; }
// the way round that's least wrong, from where it was (a new arm looks all the way round first): a look either side, and on to the
// bottom of the dip the three make. How far apart they are is kept from picture to picture: wide while it's on the move,
// close once it's settled. `free`: it's the hand's turn that's looked for, the elbow at N.ph
// (`same`: the elbow's place judged by all that `wide` judges it by. By less, it slid off where `wide` had just sent it and was sent back, four times a second: a can held still twitched 3 cm, tests/sippath.mjs)
let same = false;
function look(A, free) { const x = N.g0; if (free) (N.g0 = N.ph, N.g1 = x, turned(A)); else { N.at = x; if (same) N.easy = 0.1; cost(A); if (same) { N.easy = 0; N.c += (N.g0 = N.chi0, stray(A), N.r); } } }
function dip(A, free) { const from = N.g0; let b = from, k = ((N.g0 = b, look(A, free)), N.c), st = free ? A.sc : A.sp;
  for (let n = 0; n < 3; n++) { N.g0 = b - st; look(A, free); const lo = N.c; N.g0 = b + st; look(A, free); const hi = N.c;
    if (lo >= k && hi >= k) { const d = lo + hi - 2 * k; if (d > 1e-9) { const to = b + st * (lo - hi) / (2 * d); if (d < 0.5) b = to; else { N.g0 = to; look(A, free); if (N.c <= k) { b = to; k = N.c; } } } st *= 0.5; break; }      // (near a cliff the bottom's looked at before it's gone to)
    if (lo < hi) { b -= st; k = lo; } else { b += st; k = hi; } st *= 1.5; }
  st = clamp(st, 0.03, 0.4); if (free) A.sc = st; else A.sp = st; N.best = k; { N.r = b; return; } }

// ---------------------------------------------------------------- one arm, one picture
// A.q: the upper arm's, forearm's and hand's turns in the chest's frame (as posed; changed in place). wants: 0 to 1, how
// much somebody's asked for the hand to face as it does. grip: the hand's got hold of something: the point A.Po of it (its
// palm, or the end of what's being bitten) stays where it is as the hand turns, or, `A.gw` of it, goes to A.G (from the
// shoulder). A.fx: what it costs to turn the hand about A.fa, the line it's free to turn about (a pint's own up and down);
// under 0, it isn't free. True if anything changed: A.dE and A.dW are then how far the elbow and the wrist moved
const Q = new Float64Array(16);
      // (the hand as it's asked for)
let held = false;      // (it's got hold of something: where the palm's to be)
const asked = () => { N.nx = N.h0; N.ny = N.h1; N.nz = N.h2_; N.mx = N.i0; N.my = N.i1; N.mz = N.i2; N.ox = N.j0; N.oy = N.j1; N.oz = N.j2; };
// the wrist where it has to be for the palm to be where it's to be, the hand turned as it is
function put(A) { place(A); if (A.flat) N.fold = up2((A.dn - sqrt(N.wx * N.wx + N.wy * N.wy + N.wz * N.wz)) * 10); N.wx += A.off[0]; N.wy += A.off[1]; N.wz += A.off[2]; }      // (...and what the last picture's came to, for a hand that couldn't be turned as asked)
function place(A) { const P = A.Po; N.wx = N.p0 - N.nx * P[0] - N.mx * P[1] - N.ox * P[2]; N.wy = N.p1 - N.ny * P[0] - N.my * P[1] - N.oy * P[2]; N.wz = N.p2 - N.nz * P[0] - N.mz * P[1] - N.oz * P[2]; }
// the elbow's bend and which side it's on for that wrist: its own as posed, straightened if it's bent a little the wrong way, never past what it does
function reach(A) {
  const L1 = A.L1, L2 = A.L2, lo = max(A.b0, 0) + 1.5 * DEG; N.D = max(1e-3, sqrt(N.wx * N.wx + N.wy * N.wy + N.wz * N.wz)); N.sx = N.wx / N.D; N.sy = N.wy / N.D; N.sz = N.wz / N.D;
  let B = held ? acos(clamp((N.D * N.D - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1)) : N.B0;
  N.g0 = 0.03 * (1 - (N.g0 = 8 * DEG, N.g1 = 22 * DEG, N.g2 = B, sst(), N.r)); side(); N.g0 = B; span(A); N.at = 0; swing(A); N.upMax = max(75 * DEG, acos(clamp(A.su * N.cy - A.cu * N.uy, -1, 1)));
  if (B < 32 * DEG && (shoulder(A), N.eRoll > 0)) { const t = (N.g0 = 0, N.g1 = 25 * DEG, N.g2 = N.eRoll, sst(), N.r) * (1 - (N.g0 = 20 * DEG, N.g1 = 32 * DEG, N.g2 = B, sst(), N.r)); B += (lo - B) * t; N.g0 = 0.03 + 0.2 * t; side(); }
  if (B < lo + 4 * DEG) B = lo + 4 * DEG * exp((B - lo - 4 * DEG) / (4 * DEG)); B = (N.g0 = B, N.g1 = FLEX + A.b0, N.g2 = 8 * DEG, soft(), N.r); N.g0 = B; span(A);
  N.h2 = L1 * N.sa / 0.25; N.h2 = (A.flat ? FL.h : 0.12) * N.h2 * N.h2 + 0.004; }
const near = (q, i) => abs(Q[i] * q[i] + Q[i + 1] * q[i + 1] + Q[i + 2] * q[i + 2] + Q[i + 3] * q[i + 3]) > 0.9999985;      // (within a fifth of a degree of what it was)
export function solveArm(A, wants, grip, dt) {
  const q = A.q, L1 = A.L1, L2 = A.L2, st = min(dt, 0.05), fresh = A.fresh; if (A.way && A.gw > 0.3) { if (!A.bit) { A.bit = true; A.had = false; A.least = 0; } } else if (!(A.gw > 0.02)) A.bit = false;      // (on its way to the mouth: looked right round again for how best to have it there)
  if (A.flat && A.gw > 0.97) { if (!A.bt && A.bad > A.least * FL.k + 0.1) A.had = false; A.bt += dt; if (A.bt > FL.t && A.bad > 3) A.bt = 1e-6;      // (slid off somewhere bad while it was at rest: awake again)
    } else A.bt = 0; const calm = FL.g * clamp(1 - (A.bt - FL.t) / 0.25, 0, 1);      // (it's in their mouth: the arm comes to rest there)
  // the frames as posed: the upper arm's way u and the inside of its elbow r; the forearm's way f; the hand's own three
  let own = 0, ownH = 0, ownU = 0; { const R = A.R, c = abs(R[0] * q[4] + R[1] * q[5] + R[2] * q[6] + R[3] * q[7]); if (!fresh && c < 0.9999) own = 2 * acos(min(1, c)); R[0] = q[4]; R[1] = q[5]; R[2] = q[6]; R[3] = q[7]; const h = abs(R[4] * q[8] + R[5] * q[9] + R[6] * q[10] + R[7] * q[11]); if (!fresh && h < 0.9999) ownH = 2 * acos(min(1, h)); R[4] = q[8]; R[5] = q[9]; R[6] = q[10]; R[7] = q[11]; const u = abs(R[8] * q[0] + R[9] * q[1] + R[10] * q[2] + R[11] * q[3]); if (!fresh && u < 0.9999) ownU = 2 * acos(min(1, u)); R[8] = q[0]; R[9] = q[1]; R[10] = q[2]; R[11] = q[3]; }      // (how far each of its bones was turned in this picture anyway)
  { const most = (A.gw > 0 && !A.way ? 40 : 15) * st; own = min(own, most); ownH = min(ownH, most); ownU = min(ownU, most); }      // (a pose that flips over in one picture isn't an arm moving that fast; one following a gun round can be nearer it)
  let x = q[0], y = q[1], z = q[2], w = q[3]; const Uy0 = 2 * (x * y - w * z), Uy1 = 1 - 2 * (x * x + z * z), Uy2 = 2 * (y * z + w * x), Uz0 = 2 * (x * z + w * y), Uz1 = 2 * (y * z - w * x), Uz2 = 1 - 2 * (x * x + y * y);
  const u0 = -A.cu * Uy0 + A.su * Uz0, u1 = -A.cu * Uy1 + A.su * Uz1, u2 = -A.cu * Uy2 + A.su * Uz2, r0 = A.cu * Uz0 + A.su * Uy0, r1 = A.cu * Uz1 + A.su * Uy1, r2 = A.cu * Uz2 + A.su * Uy2;
  x = q[4]; y = q[5]; z = q[6]; w = q[7]; const Fy0 = 2 * (x * y - w * z), Fy1 = 1 - 2 * (x * x + z * z), Fy2 = 2 * (y * z + w * x), Fz0 = 2 * (x * z + w * y), Fz1 = 2 * (y * z - w * x), Fz2 = 1 - 2 * (x * x + y * y), f0 = -A.cf * Fy0 + A.sf * Fz0, f1 = -A.cf * Fy1 + A.sf * Fz1, f2 = -A.cf * Fy2 + A.sf * Fz2;
  x = q[8]; y = q[9]; z = q[10]; w = q[11]; N.nx = N.h0 = 1 - 2 * (y * y + z * z); N.ny = N.h1 = 2 * (x * y + w * z); N.nz = N.h2_ = 2 * (x * z - w * y); N.mx = N.i0 = 2 * (x * y - w * z); N.my = N.i1 = 1 - 2 * (x * x + z * z); N.mz = N.i2 = 2 * (y * z + w * x); N.ox = N.j0 = 2 * (x * z + w * y); N.oy = N.j1 = 2 * (y * z - w * x); N.oz = N.j2 = 1 - 2 * (x * x + y * y);
  { const P = A.Po; N.p0 = N.h0 * P[0] + N.i0 * P[1] + N.j0 * P[2]; N.p1 = N.h1 * P[0] + N.i1 * P[1] + N.j1 * P[2]; N.p2 = N.h2_ * P[0] + N.i2 * P[1] + N.j2 * P[2]; }      // (where its palm is from its wrist, as posed)
  // the hand as it's asked for: one that's free to turn is taken up where the last picture had it, and none is asked to go
  // round faster than a hand can (what's asked can flip over in one picture as it reaches the mouth)
  let chi = 0; const free = wants > 0 && A.fx >= 0; if (!free || !A.way) A.got = 0; else if (wants > (A.got ? 0.97 : 0.4) && A.got < 2) { if (!A.got || A.bad > 0.05) A.had = false; A.got++; }      // looked right round for how best to have it as the hand closes, and once more when it has it if that wasn't good: which way it's to be held is only certain then
  if (wants > 0 && !fresh) { const H = A.H; if (free) { chi = (nearest(A, H), N.r); if (chi) { N.g0 = chi; spin(A); N.h0 = N.nx; N.h1 = N.ny; N.h2_ = N.nz; N.i0 = N.mx; N.i1 = N.my; N.i2 = N.mz; N.j0 = N.ox; N.j1 = N.oy; N.j2 = N.oz; } }
    M9[0] = N.h0; M9[1] = N.h1; M9[2] = N.h2_; M9[3] = N.i0; M9[4] = N.i1; M9[5] = N.i2; M9[6] = N.j0; M9[7] = N.j1; M9[8] = N.j2; fromCols(Q, 0); let d = Q[0] * H[0] + Q[1] * H[1] + Q[2] * H[2] + Q[3] * H[3]; const g = d < 0 ? -1 : 1, t = 2 * acos(min(1, d * g)), m = 12 * st;
    if (t > m) { const k = sin(t / 2), ka = sin((t - m) / 2) / k, kb = g * sin(m / 2) / k; x = ka * H[0] + kb * Q[0]; y = ka * H[1] + kb * Q[1]; z = ka * H[2] + kb * Q[2]; w = ka * H[3] + kb * Q[3];
      N.h0 = 1 - 2 * (y * y + z * z); N.h1 = 2 * (x * y + w * z); N.h2_ = 2 * (x * z - w * y); N.i0 = 2 * (x * y - w * z); N.i1 = 1 - 2 * (x * x + z * z); N.i2 = 2 * (y * z + w * x); N.j0 = 2 * (x * z + w * y); N.j1 = 2 * (y * z - w * x); N.j2 = 1 - 2 * (x * x + y * y); }
    asked(); }
  N.chi0 = chi; chi = 0;      // (from here on, how much further round than that)
  // the way a straight arm's elbow faces, that it can't say itself: as it was posed, inside what the shoulder does and
  // sharing the palm's turn with the forearm; come round to from the last picture, never in a flick
  N.ux = u0; N.uy = u1; N.uz = u2; N.fx = f0; N.fy = f1; N.fz = f2; N.cx = r0; N.cy = r1; N.cz = r2; hand(A, 2);
  { N.dy = A.cu * N.uy - A.su * N.cy; const up = acos(clamp(-N.dy, -1, 1)), r = (rolledTo(A), N.r), free = 9 * (N.g0 = 140 * DEG, N.g1 = 152 * DEG, N.g2 = up, sst(), N.r), over = abs(N.ro) - 55 * DEG, want = clamp(r + (wants > 0 && over > 0 ? (N.ro > 0 ? over : -over) * wants : 0), -((N.g0 = up, outLim(), N.r) - 8 * DEG) - free, R_IN - 8 * DEG + free); if (want !== r) { N.g0 = want - r; turn(); N.cx = N.c0; N.cy = N.c1; N.cz = N.c2; } }
  if (!fresh) { N.q0 = u0; N.q1 = u1; N.q2 = u2; carry(A.O, A.X); const d = atan2((N.c1 * N.cz - N.c2 * N.cy) * N.ux + (N.c2 * N.cx - N.c0 * N.cz) * N.uy + (N.c0 * N.cy - N.c1 * N.cx) * N.uz, N.cx * N.c0 + N.cy * N.c1 + N.cz * N.c2), m = 9 * st; if (abs(d) > m) { N.cx = N.c0; N.cy = N.c1; N.cz = N.c2; N.g0 = d > 0 ? m : -m; turn(); N.cx = N.c0; N.cy = N.c1; N.cz = N.c2; } }
  N.l0 = Ln[0] = N.cx; N.l1 = Ln[1] = N.cy; N.l2 = Ln[2] = N.cz; U0[0] = u0; U0[1] = u1; U0[2] = u2; N.e0 = L1 * u0; N.e1 = L1 * u1; N.e2 = L1 * u2; N.B0 = acos(clamp(u0 * f0 + u1 * f1 + u2 * f2, -1, 1));
  { const k = 0.7 * L1; N.t0 = min(CLEAR, (N.g0 = k * u0, N.g1 = k * u1, N.g2 = k * u2, clear(A), N.r)); N.t1 = min(CLEAR, (N.g0 = L1 * u0, N.g1 = L1 * u1, N.g2 = L1 * u2, clear(A), N.r)); }      // (how clear of the body it was posed)
  // (what it had hold of let go of: the wrist goes back to where it's posed, never in one picture)
  A.gb = fresh ? (grip ? 1 : 0) : grip ? 1 : max(0, A.gb - dt * 8); N.gb = A.gb; held = grip || A.gb > 0;
  const w0 = N.e0 + L2 * f0, w1 = N.e1 + L2 * f1, w2 = N.e2 + L2 * f2; let gone = 9, ph = 0, r = 0, b = 0, s = 0, k0 = 0, k1 = 0, k2 = 1, act = false, moved = false, good = false; N.ask = wants * (A.way ? 0.8 : 1);      // (something held can tip a little before the whole arm goes round for it)
  if (!grip || !A.act || fresh) A.off[0] = A.off[1] = A.off[2] = 0;
  // (where the palm is, to stay, or where it's to go)
  { const g = A.gw; N.p0 += w0; N.p1 += w1; N.p2 += w2; if (g > 0) { N.p0 += (A.G[0] - N.p0) * g; N.p1 += (A.G[1] - N.p1) * g; N.p2 += (A.G[2] - N.p2) * g; } }
  if (fresh || !free) A.sh[0] = A.sh[1] = A.sh[2] = 0; else { N.p0 += A.sh[0]; N.p1 += A.sh[1]; N.p2 += A.sh[2]; }      // (at the mouth it's the bitten end that has to be there: the palm goes over by as much as that came out off it)
  for (let it = 0; it < 4; it++) {
    // (the hand's come out turned otherwise than it was asked to be: the wrist again for the palm to stay)
    if (it) { const a = N.wx, c = N.wy, d = N.wz; N.wx = L1 * N.ux + L2 * N.fx; N.wy = L1 * N.uy + L2 * N.fy; N.wz = L1 * N.uz + L2 * N.fz; const k0 = N.wx, k1 = N.wy, k2 = N.wz; place(A); const by = abs(N.wx - k0) + abs(N.wy - k1) + abs(N.wz - k2), worse = A.flat && it > 1 && by > gone * 0.6; gone = by; if (by < 0.003 || worse || abs(N.wx - a) + abs(N.wy - c) + abs(N.wz - d) < 0.0015) { N.wx = k0; N.wy = k1; N.wz = k2; break; } }
    asked(); if (chi) (N.g0 = chi, spin(A)); if (!it) { if (grip) put(A); else { const g = N.gb; N.wx = w0 + A.rel[0] * g; N.wy = w1 + A.rel[1] * g; N.wz = w2 + A.rel[2] * g; } }
    // 3. the elbow's bend, and 2. the elbow swung round, if that's what it takes, from where it was in the last picture. `from`: that, round from where it's posed now
    reach(A); let from = 0; if (!fresh) { N.q0 = N.sx; N.q1 = N.sy; N.q2 = N.sz; carry(A.S, A.V); from = atan2(N.c0 * N.bx + N.c1 * N.by + N.c2 * N.bz, N.c0 * N.px + N.c1 * N.py + N.c2 * N.pz); }
    let to = 0; if (it) to = ph;
    else if (fresh) { if (free || (N.at = 0, cost(A), N.c > 0.0004)) { A.wn = 0; wide(A, free, 99); chi = (N.g0 = N.goC - N.chi0, wrap(), N.r); ph = N.goP; N.g0 = chi; aim(A, free); to = (N.g0 = ph, dip(A, false), N.r); if (free) { N.ph = to; chi = (N.g0 = chi, dip(A, true), N.r); N.g0 = chi; aim(A, true); to = (N.g0 = to, dip(A, false), N.r); } } }
    // (just taken hold of something: looked right round at once for how best to have it, and off there as the hand closes)
    else if (free && !A.had) { const ask = N.ask; N.ask = 0.8; A.wn = 0; wide(A, true, 99); N.ask = ask; A.goC = (N.g0 = N.goC - N.chi0, wrap(), N.r); A.goP = (N.g0 = N.goP - from, wrap(), N.r) || 1e-9; if (A.flat) (N.g0 = from, N.g1 = 0, route(A)); to = from; N.g0 = 0; aim(A, true); }
    else if ((A.goP || A.goC) && !(A.flat && (N.g0 = from, here(A), N.r) < A.least * FL.s)) { if (A.flat && abs(A.goP) > 1e-6) { N.q0 = N.sx; N.q1 = N.sy; N.q2 = N.sz; carry(A.GS, A.GV); let g = (N.g0 = atan2(N.c0 * N.bx + N.c1 * N.by + N.c2 * N.bz, N.c0 * N.px + N.c1 * N.py + N.c2 * N.pz) - from, wrap(), N.r); if (g * A.goP < 0 && abs(g) > 60 * DEG) g += g > 0 ? -TAU : TAU; A.goP = g || 1e-9; }      // (the place it's off to is a place: how far round that is changes as the hand moves)
      const m = (A.bit ? 10 : 6) * st, c = clamp(A.goC, -m, m), p = clamp(A.goP, -m, m); A.goC -= c; A.goP -= p; if (abs(A.goC) + abs(A.goP) < 0.02) A.goC = A.goP = 0; chi = c; N.g0 = chi; aim(A, free); to = from + p; if (!free && wide(A, false, 6)) { const g = (N.g0 = N.goP - to, wrap(), N.r); A.goP = abs(g) > 150 * DEG && g * p < 0 ? g + (p > 0 ? TAU : -TAU) : g || 1e-9; } }      // (looked round again on the way: a pose that's moving moves where it's best)
    else if (free || (N.at = 0, cost(A), N.c > 0.0004)) { A.goC = A.goP = 0;
      // (one that's free to turn: the hand's turn looked for in one picture, the elbow's place in the next)
      if (free && (A.odd = !A.odd)) { N.ph = to = from; chi = clamp((N.g0 = 0, dip(A, true), N.r) * (A.flat ? calm : 1), -8 * st, 8 * st); N.g0 = chi; aim(A, true); } else { same = free && !A.flat; to = (N.g0 = from, dip(A, false), N.r); same = false; if (A.flat) to = from + (to - from) * calm; }
      // (stuck somewhere poor, or only just taken hold of (the arm was still on its way when it was first looked at): looked right round, a bit each picture, and headed for anywhere much better, all the way there)
      if (free) { N.at = to; N.easy = 0.1; cost(A); N.easy = 0; N.best = N.c + (N.g0 = N.chi0 + chi, stray(A), N.r); }
      // (carried along, somewhere a bit better at one point of a stride is no reason to have hold of a glass some other way: it went off there in the middle of a step, came
      // straight back, and tipped 14 degrees. Only for somewhere twice as good. Not in an emote: A.em, those stay as they were made)
      const young = free && A.age < 0.9, much = free && !young && !A.gw && !A.em ? 0.5 : 0.8; if (N.best > (young ? 0.05 : 0.15) && !(A.flat && (calm < FL.g || N.best < A.least * FL.k + 0.1))) { const was = N.best; if (wide(A, free, young ? 12 : free ? 8 : 6)) { if (N.best < was * much) { A.goC = free ? (N.g0 = N.goC - N.chi0 - chi, wrap(), N.r) : 0; A.goP = (N.g0 = N.goP - to, wrap(), N.r) || 1e-9; if (A.flat) (N.g0 = to, N.g1 = chi, route(A)); } } N.g0 = chi; aim(A, free); } else A.wn = 0; }
    { const d = (N.g0 = to - from, wrap(), N.r), m = fresh ? 9 : min(8, A.vp + 240 * st) * st; good = own + ownU < 1.5 * DEG && (abs(d) > 2 * m || A.goP !== 0 || A.goC !== 0); ph = abs(d) <= m ? to : from + (d > 0 ? m : -m); if (it) A.vq = max(A.vq, min(abs(d), m)); else { A.vq = min(abs(d), m); } if (A.goP) A.goP = (A.flat ? A.goP + (N.g0 = to - ph, wrap(), N.r) : (N.g0 = A.goP + to - ph, wrap(), N.r)) || 1e-9; }
    N.at = ph; swing(A); shoulder(A); good = good || (N.best < 0.3 && N.eUp < 6 * DEG && N.eRoll < 0 && !free); if (good) { const c = cos(ph), z = sin(ph); A.S[0] = N.sx; A.S[1] = N.sy; A.S[2] = N.sz; A.V[0] = c * N.px + z * N.bx; A.V[1] = c * N.py + z * N.by; A.V[2] = c * N.pz + z * N.bz; }      // (a good place chosen is what's kept for next time, not where the margins below leave it: that crept, a bit each picture, off the good place and over the edge)
    const back = clamp(N.eUp / (15 * DEG), 0, 1); if (N.eUp > -1.5 * DEG || N.eRoll > -A.tilt / max(0.35, N.sb)) moved = within(A) || moved;
    // (and the upper arm and the forearm each turned no faster than an arm goes, past what they were posed to do: what's in reach can change in one picture; one coming back from past its limit faster, the further out the more, or that put it out again)
    if (!fresh && (moved || A.act || abs(ph) > 1e-3)) { N.q0 = u0; N.q1 = u1; N.q2 = u2; N.m = (10 + 14 * back) * st; if (late(A.O, A.U, UX)) { P3[0] = N.ux; P3[1] = N.uy; P3[2] = N.uz; N.q0 = N.c0; N.q1 = N.c1; N.q2 = N.c2; whole(P3); moved = true; }
      N.q0 = f0; N.q1 = f1; N.q2 = f2; N.m = 14 * st; if (late(A.Of, A.F, FX)) { N.fx = N.c0; N.fy = N.c1; N.fz = N.c2; const g = N.ux * N.fx + N.uy * N.fy + N.uz * N.fz, x = N.fx - g * N.ux, y = N.fy - g * N.uy, z = N.fz - g * N.uz, l = sqrt(x * x + y * y + z * z); N.cb = g; N.sb = l; if (l > 0.02) { N.cx = x / l; N.cy = y / l; N.cz = z / l; } moved = true; } }
    // 1. the upper arm rolled to its elbow's bend: only as far as it's out by more than a few degrees
    const g0 = N.cx, g1 = N.cy, g2 = N.cz; N.q0 = N.ux; N.q1 = N.uy; N.q2 = N.uz; carry(U0, Ln); if (ph) { N.cx = N.c0; N.cy = N.c1; N.cz = N.c2; N.g0 = ph * N.ca; turn(); N.cx = g0; N.cy = g1; N.cz = g2; } { const th = atan2((N.cy * N.c2 - N.cz * N.c1) * N.ux + (N.cz * N.c0 - N.cx * N.c2) * N.uy + (N.cx * N.c1 - N.cy * N.c0) * N.uz, N.cx * N.c0 + N.cy * N.c1 + N.cz * N.c2);      // (from where its bend is to where it was rolled)
      const keep = 1 - max((N.g0 = 10 * DEG, N.g1 = 18 * DEG, N.g2 = asin(min(1, abs(th) < PI / 2 ? N.sb * sin(abs(th)) : N.sb)), sst(), N.r), (N.g0 = 20 * DEG, N.g1 = 50 * DEG, N.g2 = abs(th), sst(), N.r) * (N.g0 = 5 * DEG, N.g1 = 11 * DEG, N.g2 = asin(min(1, N.sb)), sst(), N.r)); N.g0 = th * keep; turn(); N.cx = N.c0; N.cy = N.c1; N.cz = N.c2; moved = moved || keep < 1 || abs(ph) > 1e-3;
      if (keep > 0) { shoulder(A); if (N.eRoll > 0) { N.g0 = N.roll > 0 ? -N.eRoll : N.eRoll; turn(); N.cx = N.c0; N.cy = N.c1; N.cz = N.c2; moved = true; } }
      // (the arm's roll carried on from the last picture too: a nearly straight one's bend can go round it in one)
      if (!fresh && (moved || A.act)) { N.q0 = N.ux; N.q1 = N.uy; N.q2 = N.uz; carry(A.U, A.W); const d = atan2((N.c1 * N.cz - N.c2 * N.cy) * N.ux + (N.c2 * N.cx - N.c0 * N.cz) * N.uy + (N.c0 * N.cy - N.c1 * N.cx) * N.uz, N.cx * N.c0 + N.cy * N.c1 + N.cz * N.c2), m = 9 * st + ownU; if (abs(d) > m) { N.cx = N.c0; N.cy = N.c1; N.cz = N.c2; N.g0 = d > 0 ? m : -m; turn(); N.cx = N.c0; N.cy = N.c1; N.cz = N.c2; moved = true; } } }
    k0 = N.cx; k1 = N.cy; k2 = N.cz; { const k = (N.g0 = 10 * DEG, N.g1 = 25 * DEG, N.g2 = asin(min(1, N.sb)) + (N.cb < 0 ? 9 : 0), sst(), N.r); if (k > 0) { N.g0 = k * atan2((N.cy * g2 - N.cz * g1) * N.ux + (N.cz * g0 - N.cx * g2) * N.uy + (N.cx * g1 - N.cy * g0) * N.uz, N.cx * g0 + N.cy * g1 + N.cz * g2); turn(); N.cx = N.c0; N.cy = N.c1; N.cz = N.c2; } }      // (k0: the upper arm's; c: the forearm's roll's counted from there, the elbow's own bend once it's bent)
    // 4. the hand: forearm, then wrist. One nobody asked anything of goes with its forearm, and one that's come out back to front goes back to rest
    if (wants < 1) { P3[0] = f0; P3[1] = f1; P3[2] = f2; N.q0 = N.fx; N.q1 = N.fy; N.q2 = N.fz; N.g0 = wants; follow(P3); } hand(A, 2); r = N.ro; const F = A.fore;
    if (wants > 0) { if (!fresh && abs(r) > 130 * DEG && abs(r - A.fl) > PI) r += r < 0 ? TAU : -TAU; r = (N.g0 = r, N.g1 = -F, N.g2 = F, N.g3 = 10 * DEG, softly(), N.r); }
    if (wants < 1) { const a = abs(N.ro), most = (70 - 10 * (1 - (N.g0 = 14 * DEG, N.g1 = 30 * DEG, N.g2 = asin(min(1, N.sb)) + (N.cb < 0 ? 9 : 0), sst(), N.r))) * DEG, t = a <= most ? N.ro : (N.ro > 0 ? 1 : -1) * (PI - a) * most / (PI - most);      // (a bit less with the elbow nearly straight: how much of it's the upper arm's isn't certain there)
      r = wants > 0 ? r * wants + t * (1 - wants) : t; }
    if (abs(r) > 50 * DEG || (A.flat && A.gw > 0)) { const d = (N.g0 = r, skinRoll(A), N.r) - r; A.dr = abs(d) < 1 ? d : 0;      // (dr: for the next picture's looks)
      if (abs(r) > 50 * DEG && abs(r + d) > FORE - 8 * DEG) r = (N.g0 = r + d, N.g1 = -FORE + 2 * DEG, N.g2 = FORE - 2 * DEG, N.g3 = 8 * DEG, softly(), N.r) - d; }
    b = (N.g0 = N.bd, N.g1 = -LIM.back * DEG, N.g2 = LIM.fwd * DEG, N.g3 = 8 * DEG, softly(), N.r); s = (N.g0 = N.sd, N.g1 = -LIM.little * DEG, N.g2 = LIM.thumb * DEG, N.g3 = 5 * DEG, softly(), N.r);
    // (and never in a flick: from where it was held in the last picture)
    act = moved || abs(r - N.ro) + abs(b - N.bd) + abs(s - N.sd) > 1e-3; if (!fresh && (act || A.act)) { let m = 8 * st + own, d = 0; { const c = cos(r), z = sin(r), x0 = c * X[3] - z * X[0], x1 = c * X[4] - z * X[1], x2 = c * X[5] - z * X[2]; N.q0 = N.fx; N.q1 = N.fy; N.q2 = N.fz; carry(A.F, A.T); d = atan2((N.c1 * x2 - N.c2 * x1) * N.fx + (N.c2 * x0 - N.c0 * x2) * N.fy + (N.c0 * x1 - N.c1 * x0) * N.fz, N.c0 * x0 + N.c1 * x1 + N.c2 * x2); } if (abs(d) > m) { r = (N.g0 = r - d + (d > 0 ? m : -m), wrap(), N.r); act = true; } m = 6.5 * st + ownH; d = b - A.bb; if (abs(d) > m) { b = A.bb + (d > 0 ? m : -m); act = true; } d = s - A.ss; if (abs(d) > m) { s = A.ss + (d > 0 ? m : -m); act = true; } }
    if (act) (N.g0 = r, N.g1 = b, N.g2 = s, turnHand(A)); if (!grip) break;
  }
  if (free) { const f0 = A.fa[0], f1 = A.fa[1], f2 = A.fa[2], x = N.h0 * f0 + N.h1 * f1 + N.h2_ * f2, y = N.i0 * f0 + N.i1 * f1 + N.i2 * f2, z = N.j0 * f0 + N.j1 * f1 + N.j2 * f2, S = A.sh;
    const gx = x * N.nx + y * N.mx + z * N.ox, gy = x * N.ny + y * N.my + z * N.oy, gz = x * N.nz + y * N.mz + z * N.oz, n = A.len * up2((f0 * gx + f1 * gy + f2 * gz - 0.5) * 2.5 < 1 ? (f0 * gx + f1 * gy + f2 * gz - 0.5) * 2.5 : 1);      // (tipped right over, going across after it would only put the arm round the back of the head)
    const a = n * (f0 - gx) - S[0], c = n * (f1 - gy) - S[1], d = n * (f2 - gz) - S[2], l = sqrt(a * a + c * c + d * d), k = l > st ? st / l : 1; S[0] += a * k; S[1] += c * k; S[2] += d * k; }
  if (grip) { const a = N.nx, c = N.ny, d = N.nz, e = N.mx, g = N.my, h = N.mz, i = N.ox, j = N.oy, k = N.oz; asked(); if (chi) (N.g0 = chi, spin(A)); place(A); const ez = A.flat ? FL.o : 1; A.off[0] += (L1 * N.ux + L2 * N.fx - N.wx - A.off[0]) * ez; A.off[1] += (L1 * N.uy + L2 * N.fy - N.wy - A.off[1]) * ez; A.off[2] += (L1 * N.uz + L2 * N.fz - N.wz - A.off[2]) * ez; const o = A.off, P = A.Po, l = sqrt((o[0] * o[0] + o[1] * o[1] + o[2] * o[2]) / (P[0] * P[0] + P[1] * P[1] + P[2] * P[2] + 1e-9)); const most = A.flat ? 0.08 : 1.2;      // (going further after a hand that can't get there turned it further, and so on: Ian's pizza went right over)
    if (l > most) { o[0] *= most / l; o[1] *= most / l; o[2] *= most / l; } N.nx = a; N.ny = c; N.nz = d; N.mx = e; N.my = g; N.mz = h; N.ox = i; N.oy = j; N.oz = k; }
  { const c = cos(r), z = sin(r); A.F[0] = N.fx; A.F[1] = N.fy; A.F[2] = N.fz; A.T[0] = c * X[3] - z * X[0]; A.T[1] = c * X[4] - z * X[1]; A.T[2] = c * X[5] - z * X[2]; }
  N.cx = k0; N.cy = k1; N.cz = k2;
  // the turns that makes: the upper arm's from its x and the inside of its elbow; the forearm's rolled with the hand (what
  // little the hand was turned on it is left alone)
  const hx = N.cy * N.uz - N.cz * N.uy, hy = N.cz * N.ux - N.cx * N.uz, hz = N.cx * N.uy - N.cy * N.ux, zx = A.cu * N.cx + A.su * N.ux, zy = A.cu * N.cy + A.su * N.uy, zz = A.cu * N.cz + A.su * N.uz, yx = A.su * N.cx - A.cu * N.ux, yy = A.su * N.cy - A.cu * N.uy, yz = A.su * N.cz - A.cu * N.uz;
  A.X[0] = N.l0; A.X[1] = N.l1; A.X[2] = N.l2; A.W[0] = N.cx; A.W[1] = N.cy; A.W[2] = N.cz; A.U[0] = N.ux; A.U[1] = N.uy; A.U[2] = N.uz; A.fl = r; A.bb = b; A.ss = s; A.O[0] = u0; A.O[1] = u1; A.O[2] = u2; A.Of[0] = f0; A.Of[1] = f1; A.Of[2] = f2; A.act = act; A.fresh = false;
  if (!good) { const a = L1 * N.ux + L2 * N.fx, c = L1 * N.uy + L2 * N.fy, d = L1 * N.uz + L2 * N.fz, l = 1 / sqrt(a * a + c * c + d * d), k = l * (N.ux * a + N.uy * c + N.uz * d); A.S[0] = a * l; A.S[1] = c * l; A.S[2] = d * l; let v0 = N.ux - k * A.S[0], v1 = N.uy - k * A.S[1], v2 = N.uz - k * A.S[2], g = sqrt(v0 * v0 + v1 * v1 + v2 * v2); if (g < 1e-4) { v0 = N.px; v1 = N.py; v2 = N.pz; g = 1; } A.V[0] = v0 / g; A.V[1] = v1 / g; A.V[2] = v2 / g; }
  M9[0] = hx; M9[1] = hy; M9[2] = hz; M9[3] = yx; M9[4] = yy; M9[5] = yz; M9[6] = zx; M9[7] = zy; M9[8] = zz; fromCols(Q, 0);
  { invMul(Q, 12, q, 4, q, 8); const tw = (N.g0 = 2 * atan2(-Q[13], Q[15]) - A.made, wrap(), N.r), a = abs(tw); N.g0 = r - A.made - (a <= 12 * DEG ? tw : tw * (1 - (N.g0 = 12 * DEG, N.g1 = 30 * DEG, N.g2 = a, sst(), N.r))); rollFore(A);
    M9[0] = V[0]; M9[1] = V[1]; M9[2] = V[2]; M9[3] = -V[3]; M9[4] = -V[4]; M9[5] = -V[5]; M9[6] = V[6]; M9[7] = V[7]; M9[8] = V[8]; fromCols(Q, 4); }
  M9[0] = N.nx; M9[1] = N.ny; M9[2] = N.nz; M9[3] = N.mx; M9[4] = N.my; M9[5] = N.mz; M9[6] = N.ox; M9[7] = N.oy; M9[8] = N.oz; fromCols(Q, 8); { const H = A.H; if (wants > 0) { asked(); if (chi) (N.g0 = chi, spin(A)); M9[0] = N.nx; M9[1] = N.ny; M9[2] = N.nz; M9[3] = N.mx; M9[4] = N.my; M9[5] = N.mz; M9[6] = N.ox; M9[7] = N.oy; M9[8] = N.oz; fromCols(H, 0); } else { H[0] = Q[8]; H[1] = Q[9]; H[2] = Q[10]; H[3] = Q[11]; } }
  A.dE[0] = L1 * N.ux - N.e0; A.dE[1] = L1 * N.uy - N.e1; A.dE[2] = L1 * N.uz - N.e2; A.dW[0] = L1 * N.ux + L2 * N.fx - w0; A.dW[1] = L1 * N.uy + L2 * N.fy - w1; A.dW[2] = L1 * N.uz + L2 * N.fz - w2;
  A.bad = free ? N.best : 0; if (!free || !A.had) A.age = 0; else A.age += dt; A.had = free; A.vp = st > 0 && !fresh ? A.vq / st : 0; if (grip) { const D = A.dW, g = min(1, 0.06 / sqrt(D[0] * D[0] + D[1] * D[1] + D[2] * D[2] + 1e-9)); A.rel[0] = D[0] * g; A.rel[1] = D[1] * g; A.rel[2] = D[2] * g; } else if (!(A.gb > 0)) A.rel[0] = A.rel[1] = A.rel[2] = 0;
  if (near(q, 0) && near(q, 4) && near(q, 8) && abs(A.dE[0]) + abs(A.dE[1]) + abs(A.dE[2]) < 4e-4) return false;
  for (let i = 0; i < 12; i++) q[i] = Q[i]; return true;
}
// the hand as it's asked for, turned a about the line it's free to turn about
function spin(A) { const a = N.g0; const x = A.fa[0], y = A.fa[1], z = A.fa[2], c = cos(a), s = sin(a), d = 1 - c, xx = c + d * x * x, xy = d * x * y, xz = d * x * z, yy = c + d * y * y, yz = d * y * z, zz = c + d * z * z, p = s * x, q = s * y, r = s * z;
  N.nx = xx * N.h0 + (xy - r) * N.h1 + (xz + q) * N.h2_; N.ny = (xy + r) * N.h0 + yy * N.h1 + (yz - p) * N.h2_; N.nz = (xz - q) * N.h0 + (yz + p) * N.h1 + zz * N.h2_;
  N.mx = xx * N.i0 + (xy - r) * N.i1 + (xz + q) * N.i2; N.my = (xy + r) * N.i0 + yy * N.i1 + (yz - p) * N.i2; N.mz = (xz - q) * N.i0 + (yz + p) * N.i1 + zz * N.i2;
  N.ox = xx * N.j0 + (xy - r) * N.j1 + (xz + q) * N.j2; N.oy = (xy + r) * N.j0 + yy * N.j1 + (yz - p) * N.j2; N.oz = (xz - q) * N.j0 + (yz + p) * N.j1 + zz * N.j2; }
// ...how far round brings it nearest to where it was (H)
function nearest(A, H) { const x = H[0], y = H[1], z = H[2], w = H[3], a = A.fa[0], b = A.fa[1], c = A.fa[2], g0 = 1 - 2 * (y * y + z * z), g1 = 2 * (x * y + w * z), g2 = 2 * (x * z - w * y), k0 = 2 * (x * y - w * z), k1 = 1 - 2 * (x * x + z * z), k2 = 2 * (y * z + w * x), t0 = 2 * (x * z + w * y), t1 = 2 * (y * z - w * x), t2 = 1 - 2 * (x * x + y * y);
  const n0 = a * N.h0 + b * N.h1 + c * N.h2_, n1 = a * N.i0 + b * N.i1 + c * N.i2, n2 = a * N.j0 + b * N.j1 + c * N.j2, m0 = a * g0 + b * g1 + c * g2, m1 = a * k0 + b * k1 + c * k2, m2 = a * t0 + b * t1 + c * t2, tr = N.h0 * g0 + N.h1 * g1 + N.h2_ * g2 + N.i0 * k0 + N.i1 * k1 + N.i2 * k2 + N.j0 * t0 + N.j1 * t1 + N.j2 * t2;
  const v = a * (N.h1 * g2 - N.h2_ * g1 + N.i1 * k2 - N.i2 * k1 + N.j1 * t2 - N.j2 * t1) + b * (N.h2_ * g0 - N.h0 * g2 + N.i2 * k0 - N.i0 * k2 + N.j2 * t0 - N.j0 * t2) + c * (N.h0 * g1 - N.h1 * g0 + N.i0 * k1 - N.i1 * k0 + N.j0 * t1 - N.j1 * t0), d = tr - (n0 * m0 + n1 * m1 + n2 * m2); { N.r = abs(v) + abs(d) < 1e-4 ? 0 : atan2(v, d); return; } }
// ...and how much further that's best turned, with the elbow at ph: no more than m. `c0_`: how far round it is already
// (what that costs: from how it was asked for; or, held things (A.way), from the fingers pointing ahead, or up at the mouth, if that's nearer)
function stray(A) { wrap(); const a = N.r; const k = a * a; if (!A.way) { N.r = A.fx * k; return; }
  // (and what's held kept out of their belly: it's that far past the palm, the fingers' way)
  const x = (A.Sx + N.p0 - N.mx * 0.17) / (A.midX + 0.02), z = (A.Sz + N.p2 - N.mz * 0.17) / (A.midZ + 0.06), d = N.p1 - N.my * 0.17 < 0 ? max(0, 1 - sqrt(x * x + z * z)) : 0;
  // (nor carried with the elbow stuck out: that's for the last of the way up to the mouth)
  const turn = A.flat ? FL.y * k * (1 - A.gw) + A.gw * (FL.m * k + up2(abs(a) - FL.a * DEG)) : A.fx * min(k, 0.15 + 1.2 * (1 + N.mx * A.rd[0] + N.my * A.rd[1] + N.mz * A.rd[2]));
  { N.r = turn + A.fx * 9 * d + 2 * (1 - A.rd[1]) * up2(N.up - 45 * DEG); return; } }
function turned(A) { const ph = N.g0, a = N.g1; N.g0 = a; aim(A, true); N.easy = 0.1; N.at = ph; cost(A); N.c += (N.g0 = N.chi0 + a, stray(A), N.r); N.easy = 0; }
function aim(A, free) { const a = N.g0; if (!free) return; N.g0 = a; spin(A); if (held) { put(A); reach(A); } }
// looked for right round, the hand's turn and the elbow's together, `n` places at a time: true once it's been all the way
// round, with N.goC, N.goP the best (from how the hand was asked for, and the elbow was posed), and N.best how wrong it is there
function wide(A, free, n) { const P = A.Po, g = A.gw, there = A.flat && g > 0.02 && g < 0.999, p0 = N.p0, p1 = N.p1, p2 = N.p2, o0 = P[0], o1 = P[1], o2 = P[2]; if (there) { N.p0 = A.G[0]; N.p1 = A.G[1]; N.p2 = A.G[2]; P[0] = A.P[0] + (o0 - A.P[0]) / g; P[1] = A.P[1] + (o1 - A.P[1]) / g; P[2] = A.P[2] + (o2 - A.P[2]) / g; }      // (on its way to their mouth: how best to have it once it's there)
  const all = free ? 96 : 12; if (A.wn === 0) A.wb = 1e9;
  while (n-- > 0 && A.wn < all) { const i = (A.wn / 12) | 0, a = (N.g0 = i * TAU / 8 - N.chi0, wrap(), N.r), p = (N.g0 = (A.wn % 12) * TAU / 12, wrap(), N.r); if (free) { N.g0 = a; aim(A, true); N.easy = 0.1; } N.at = p; cost(A); N.easy = 0; const c = N.c + (free ? (N.g0 = N.chi0 + a, stray(A), N.r) : 0); if (c < A.wb) { A.wb = c; A.wc = a + N.chi0; A.wp = p; const k = cos(p), z = sin(p); A.GS[0] = N.sx; A.GS[1] = N.sy; A.GS[2] = N.sz; A.GV[0] = k * N.px + z * N.bx; A.GV[1] = k * N.py + z * N.by; A.GV[2] = k * N.pz + z * N.bz; } A.wn++; }
  if (there) { N.p0 = p0; N.p1 = p1; N.p2 = p2; P[0] = o0; P[1] = o1; P[2] = o2; }
  if (A.wn < all) return false; A.wn = 0; N.goC = A.wc; N.goP = A.wp; N.best = A.least = A.wb; return true; }
// (what it comes to where it is, in case that's as good already as where it's off to)
function here(A) { const at = N.g0; N.g0 = 0; aim(A, true); N.easy = 0.1; N.at = at; cost(A); N.easy = 0; { N.r = N.c + (N.g0 = N.chi0, stray(A), N.r); return; } }
// level food's on its way somewhere better: the hand to turn by A.goC, the elbow to go round by A.goP from `at`. Each of
// them the other way round, if that's where it tips less on the way there
function route(A) { const at = N.g0, chi = N.g1; const c = A.goC, p = A.goP; let least = 1e9; for (let w = 0; w < 4; w++) { const c1 = w & 1 ? (c > 0 ? c - TAU : c + TAU) : c, p1 = w & 2 ? (p > 0 ? p - TAU : p + TAU) : p; if ((w & 1 && abs(c) < PI / 3) || (w & 2 && abs(p) < PI / 3)) continue;
    let most = 0; for (let i = 1; i < 6; i++) { N.g0 = chi + c1 * i / 6; aim(A, true); N.at = at + p1 * i / 6; cost(A); most = max(most, N.c); } most = most + 0.3 * (abs(c1) + abs(p1)); if (most < least) { least = most; A.goC = c1; A.goP = p1; } } }
// the hand turned with its forearm, from the way that ran (a) to the way it does now: all of it, less what's been asked of the hand
function follow(P) { const k = N.g0; shortest(P); if (N.ks < 1e-5) return; const a = atan2(N.ks, N.kc) * (1 - k); N.kc = cos(a); N.ks = sin(a);
  N.g0 = N.nx; N.g1 = N.ny; N.g2 = N.nz; spun(); N.nx = N.c0; N.ny = N.c1; N.nz = N.c2; N.g0 = N.mx; N.g1 = N.my; N.g2 = N.mz; spun(); N.mx = N.c0; N.my = N.c1; N.mz = N.c2; N.g0 = N.ox; N.g1 = N.oy; N.g2 = N.oz; spun(); N.ox = N.c0; N.oy = N.c1; N.oz = N.c2; }
// (the line from shoulder to wrist for an elbow bent B: how long, and how far off it the elbow is)
function span(A) { const B = N.g0; N.D = sqrt(max(1e-6, A.L1 * A.L1 + A.L2 * A.L2 + 2 * A.L1 * A.L2 * cos(B))); N.ca = clamp((A.L1 * A.L1 + N.D * N.D - A.L2 * A.L2) / (2 * A.L1 * N.D), -1, 1); N.sa = sqrt(1 - N.ca * N.ca); N.wx = N.sx * N.D; N.wy = N.sy * N.D; N.wz = N.sz * N.D; }
// which side of the line from shoulder to wrist the elbow's on: where it is (e), or, for a straight arm, away from the way it faces (l), g of it
function side() { const g = N.g0; let k = N.e0 * N.sx + N.e1 * N.sy + N.e2 * N.sz; N.px = N.e0 - k * N.sx; N.py = N.e1 - k * N.sy; N.pz = N.e2 - k * N.sz; k = N.l0 * N.sx + N.l1 * N.sy + N.l2 * N.sz; N.px -= g * (N.l0 - k * N.sx); N.py -= g * (N.l1 - k * N.sy); N.pz -= g * (N.l2 - k * N.sz);
  k = sqrt(N.px * N.px + N.py * N.py + N.pz * N.pz); if (k < 1e-5) { k = N.l0 * N.sx + N.l1 * N.sy + N.l2 * N.sz; N.px = k * N.sx - N.l0; N.py = k * N.sy - N.l1; N.pz = k * N.sz - N.l2; k = max(1e-6, sqrt(N.px * N.px + N.py * N.py + N.pz * N.pz)); } N.px /= k; N.py /= k; N.pz /= k; N.bx = N.sy * N.pz - N.sz * N.py; N.by = N.sz * N.px - N.sx * N.pz; N.bz = N.sx * N.py - N.sy * N.px; }
// L as it was, carried on with what it was posed by (P then, q now): is what it's come to more than N.m round from there?
// Then where it's got to on the way is c0, c1, c2. (UX, FX: the upper arm's way, the forearm's)
const UX = 1, FX = 2;
function late(P, L, which) { shortest(P); N.g0 = L[0]; N.g1 = L[1]; N.g2 = L[2]; spun(); const x = which === UX ? N.ux : N.fx, y = which === UX ? N.uy : N.fy, z = which === UX ? N.uz : N.fz, m = N.m, c = N.c0 * x + N.c1 * y + N.c2 * z; if (c > 0.9998) return false; const a = acos(max(-1, min(1, c))); if (a <= m) return false;
  const s = sin(a), p = s > 1e-3 ? sin(a - m) / s : 1, q = s > 1e-3 ? sin(m) / s : 0, v0 = p * N.c0 + q * x, v1 = p * N.c1 + q * y, v2 = p * N.c2 + q * z, l = 1 / max(1e-6, sqrt(v0 * v0 + v1 * v1 + v2 * v2)); N.c0 = v0 * l; N.c1 = v1 * l; N.c2 = v2 * l; return true; }
// W brought round by the shortest turn from P to q (N.q0, q1, q2), square to q: c0, c1, c2

function carry(P, W) { const a0 = P[0], a1 = P[1], a2 = P[2], b0 = N.q0, b1 = N.q1, b2 = N.q2, v0 = W[0], v1 = W[1], v2 = W[2], d = a0 * b0 + a1 * b1 + a2 * b2, k = (v0 * b0 + v1 * b1 + v2 * b2) / max(1e-3, 1 + d); let x = v0 - k * (a0 + b0), y = v1 - k * (a1 + b1), z = v2 - k * (a2 + b2);
  const g = x * b0 + y * b1 + z * b2; x -= g * b0; y -= g * b1; z -= g * b2; const l = 1 / max(1e-6, sqrt(x * x + y * y + z * z)); N.c0 = x * l; N.c1 = y * l; N.c2 = z * l; }
// (cx, cy, cz) turned a about the upper arm: into c0, c1, c2
function turn() { const a = N.g0; const c = cos(a), s = sin(a); N.c0 = c * N.cx + s * (N.uy * N.cz - N.uz * N.cy); N.c1 = c * N.cy + s * (N.uz * N.cx - N.ux * N.cz); N.c2 = c * N.cz + s * (N.ux * N.cy - N.uy * N.cx); }
export const MATHS = { mul, mulInv, invMul, flip };

// ================================================================ ON A BODY (js/ragdoll.js sync: after everything's posed it)
// How each person was made: which way the middle of their upper arm and forearm runs in their model, degrees ahead of
// straight out (their own skin cut across from joint to joint: tools/studio/everybody.py skinline). Some people's elbow
// joints are 3 or 4 cm off it, so the joints alone would call a straight arm bent. Then how wide and how deep their
// middle is, metres, for what they carry to keep clear of. `python3 tools/studio/armlines.py`
export const LINES = { aidan: [-0.5, 3.4, 0.28, 0.18], aidanw: [2.2, 15.3, 0.22, 0.17], alfie: [7.3, 20.8, 0.22, 0.17], ben: [-3.1, 4.8, 0.3, 0.17], chloe: [-0.7, 6.7, 0.21, 0.19], connor: [-5.4, -2.2, 0.27, 0.21], dylan: [2.5, 12.2, 0.2, 0.15], ethan: [-4.5, 13.2, 0.22, 0.19], harry: [-8.9, 2.5, 0.23, 0.2], ian: [-2.8, -5.5, 0.27, 0.23], joe: [-0.9, 10.7, 0.26, 0.2], lewis: [1, 10.1, 0.23, 0.18], noah: [-5.5, -2.5, 0.31, 0.22], oliver: [-2.7, -0.5, 0.26, 0.18], ronnie: [-7, -12.5, 0.26, 0.19], tommy: [3.8, 1.8, 0.26, 0.17] };
for (const k in NEW_BODIES) if (NEW_BODIES[k].line) LINES[k + '_body'] = NEW_BODIES[k].line;
export const ARMS = { on: true };      // (off: the tests' "before")
const quat = (o, i, a) => { o[i] = a.x; o[i + 1] = a.y; o[i + 2] = a.z; o[i + 3] = a.w; };
const T = new Float64Array(16);
// (made once a body, when its hands are known)
const F64 = (a) => new Float64Array(a);      // (always the same sort of list: the sums below run far quicker when that's all they ever see)
function armOf(rag, S) {
  const n = 'lArm' + S, D = rag.digits && rag.digits[n], F = D && D.h && D.h.frame, ax = rag.handAxes && rag.handAxes[n]; if (!F || !ax) return null;
  const q = S === 'L' ? 1 : -1, U = rag.parts['uArm' + S].def, L = rag.parts[n].def, C = rag.parts.chest.def, ln = LINES[rag.modelKey] || [0, 0], ju = [L.a.x - U.a.x, L.a.y - U.a.y, L.a.z - U.a.z], jf = [ax.wrist.x - L.a.x, ax.wrist.y - L.a.y, ax.wrist.z - L.a.z], own = LINES[rag.modelKey];
  const to = (v, d) => { const y = v[1], z = own ? abs(v[0]) * Math.tan(d * DEG) : v[2], x = q * abs(v[0]), l = Math.hypot(x, y, z), w = 1 + q * x / l, o = [0, -q * z / l, q * y / l, w], k = Math.hypot(...o); return F64(o.map(c => c / k)); };      // (from straight out to `v`, the shortest turn)
  const h = F64([0, 0, q * Math.SQRT1_2, Math.SQRT1_2]), al = Math.hypot(...F.along), a = F.along.map(c => c / al), pd = F.palm[0] * a[0] + F.palm[1] * a[1] + F.palm[2] * a[2]; let pm = F.palm.map((c, i) => c - pd * a[i]); const pl = Math.hypot(...pm); pm = pm.map(c => c / pl);
  const x = a.map(c => c * q), y = pm.map(c => -c), z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], KU = F64(4), KF = F64(4), KN = F64(4), CN = F64(4);
  M9.set([...x, ...y, ...z]); fromCols(CN, 0); mul(KU, 0, to(ju, ln[0]), 0, h, 0); mul(KF, 0, to(jf, ln[1]), 0, h, 0); mul(KN, 0, CN, 0, h, 0);
  const back = (K, v) => { const o = F64(3); N.g0 = -K[0]; N.g1 = -K[1]; N.g2 = -K[2]; N.g3 = K[3]; N.g4 = v[0]; N.g5 = v[1]; N.g6 = v[2]; turnBy(o); return q > 0 ? o : [-o[0], o[1], o[2]]; }, u = back(KU, ju), f = back(KF, jf), hc = rag.handC[n];
  if (q < 0) { flip(KU, 0); flip(KF, 0); flip(KN, 0); }
  const A = makeArm({ side: S, L1: Math.hypot(...ju), L2: Math.hypot(...jf), zu: atan2(u[2], -u[1]), zf: atan2(f[2], -f[1]), KU, KF, KN, P: back(q < 0 ? [KN[0], -KN[1], -KN[2], KN[3]] : KN, [hc.x - ax.wrist.x, hc.y - ax.wrist.y, hc.z - ax.wrist.z]), Sx: q * U.a.x, Sy: U.a.y, Sz: U.a.z - C.center.z, size: rag.height / 1.68, midX: ln[2], midZ: ln[3] });
  // (where it's put: u, f the bones' own places in the body's lists; the hand's turn and its wrist's place, in the world)
  return Object.assign(A, { n, iu: rag.list.indexOf(rag.parts['uArm' + S]), il: rag.list.indexOf(rag.parts[n]), up: U, low: L, wr: ax.wrist, D, right: q < 0, live: false, at: -9, qh: new Float64Array(4), q0: new Float64Array(4), pw: new Float64Array(3), p0: new Float64Array(3), tw: 0, tq: new Float64Array(4), tg: new Float64Array(3), tl: new Float64Array(4) }); }
// v turned by a quaternion, into o
function turnBy(o) { const x = N.g0, y = N.g1, z = N.g2, w = N.g3, a = N.g4, b = N.g5, c = N.g6; const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; }
// A hand told where to be and which way to face, in the world (a gun's grip: js/tphold.js), for this picture: its fingers'
// way (a), its palm's facing (p), where the middle of its palm goes (at), and the line it may turn about (n) if that suits
// the arm better, at what cost (fx; under 0: it may not). w: how much, 0 to 1
export function askHand(rag, name, w, a, p, at, n, fx) { const hp = rag.handPose && rag.handPose[name]; if (!hp) return; const o = hp.to || (hp.to = new Float64Array(14)); hp.toF = rag.frameNo || 0;
  o[0] = a.x; o[1] = a.y; o[2] = a.z; o[3] = p.x; o[4] = p.y; o[5] = p.z; o[6] = at.x; o[7] = at.y; o[8] = at.z; o[9] = n.x; o[10] = n.y; o[11] = n.z; o[12] = fx; o[13] = w; }
// an arm as it's been posed, read off its bones: into A (T starts with the chest's turn). How much its hand's asked to face as it does; A.hold: it's got hold of something
function readArm(rag, A, hp, fr, dt) {
  const bu = rag.bones[A.iu], bl = rag.bones[A.il], b = rag.parts[A.n].body, q = A.q, m = A.right ? -1 : 1, P = A.P, Po = A.Po;
  // (each bone's turn in the chest's frame, the hand's from the forearm it was posed on: a right arm's seen in a mirror)
  quat(T, 4, bu.quaternion); invMul(T, 8, T, 0, T, 4); if (A.right) flip(T, 8); mul(q, 0, T, 8, A.KU, 0);
  quat(T, 4, bl.quaternion); invMul(T, 8, T, 0, T, 4); if (A.right) flip(T, 8); mul(q, 4, T, 8, A.KF, 0);
  quat(T, 4, b.quaternion); quat(T, 12, hp.q); mul(A.q0, 0, T, 4, T, 12);
  if (hp.freeF === fr && hp.free[9] > 0) { const k = hp.free[9]; quat(Q, 12, hp.full); const g = Q[12] * T[12] + Q[13] * T[13] + Q[14] * T[14] + Q[15] * T[15] < 0 ? -k : k; let l = 0; for (let i = 12; i < 16; i++) { T[i] = T[i] * (1 - k) + Q[i] * g; l += T[i] * T[i]; } l = 1 / sqrt(l); for (let i = 12; i < 16; i++) T[i] *= l; }      // (going to the mouth: all of the turn that takes, not what its pose's own wrist stopped at)
  mul(T, 12, T, 4, T, 12); invMul(T, 8, T, 0, T, 12); if (A.right) flip(T, 8); mul(q, 8, T, 8, A.KN, 0);
  if (dt > 0 && ARMS.leapt && ARMS.leapt(A, dt)) A.fresh = true;      // (posed somewhere else altogether: looked for from nothing, and js/armpath.js takes it there)
  A.fx = -1; A.gw = 0; A.way = false; A.flat = false; A.len = 0; Po[0] = P[0]; Po[1] = P[1]; Po[2] = P[2];
  // (told where to be: it comes on over an eighth of a second and lets go over a fifth, kept in the chest's frame, so a hand going to a gun or leaving it for an emote never gets there in one picture)
  const told = fr - hp.toF <= 1 ? hp.to[13] : 0; if (told > 0 && !(A.tw > 0) && ARMS.path) A.fresh = true;      // (js/armpath.js takes it there)
  const tw = A.tw = A.fresh ? told : A.tw < told ? min(told, A.tw + dt * 8) : max(told, A.tw - dt * 5), K8 = A.tq, KG = A.tg, KL = A.tl;
  if (told > 0) { const o = hp.to, c0 = -T[0], c1 = -T[1], c2 = -T[2], c3 = T[3], f = A.fa, k = rag.rig.centre[A.iu];
    N.g0 = c0; N.g1 = c1; N.g2 = c2; N.g3 = c3; N.g4 = o[0]; N.g5 = o[1]; N.g6 = o[2]; turnBy(f); const a0 = m * f[0], a1 = f[1], a2 = f[2]; N.g0 = c0; N.g1 = c1; N.g2 = c2; N.g3 = c3; N.g4 = o[3]; N.g5 = o[4]; N.g6 = o[5]; turnBy(f); const n0 = m * f[0], n1 = f[1], n2 = f[2];
    M9[0] = -n0; M9[1] = -n1; M9[2] = -n2; M9[3] = -a0; M9[4] = -a1; M9[5] = -a2; M9[6] = n1 * a2 - n2 * a1; M9[7] = n2 * a0 - n0 * a2; M9[8] = n0 * a1 - n1 * a0; fromCols(K8, 0);
    N.g0 = bu.quaternion.x; N.g1 = bu.quaternion.y; N.g2 = bu.quaternion.z; N.g3 = bu.quaternion.w; N.g4 = A.up.a.x - k.x; N.g5 = A.up.a.y - k.y; N.g6 = A.up.a.z - k.z; turnBy(P3); N.g0 = c0; N.g1 = c1; N.g2 = c2; N.g3 = c3; N.g4 = o[6] - bu.position.x - P3[0]; N.g5 = o[7] - bu.position.y - P3[1]; N.g6 = o[8] - bu.position.z - P3[2]; turnBy(KG); KG[0] *= m;
    N.g0 = c0; N.g1 = c1; N.g2 = c2; N.g3 = c3; N.g4 = o[9]; N.g5 = o[10]; N.g6 = o[11]; turnBy(KL); KL[0] *= m; KL[3] = o[12]; }
  if (tw > 0) { const w = tw < 1 ? tw * tw * (3 - 2 * tw) : tw, s = q[8] * K8[0] + q[9] * K8[1] + q[10] * K8[2] + q[11] * K8[3] < 0 ? -w : w; let l = 0; for (let i = 8; i < 12; i++) { q[i] = q[i] * (1 - w) + K8[i - 8] * s; l += q[i] * q[i]; } l = 1 / sqrt(l); for (let i = 8; i < 12; i++) q[i] *= l;
    for (let i = 0; i < 3; i++) { A.G[i] = KG[i]; A.fa[i] = KL[i]; } A.fx = w > 0.5 ? KL[3] : -1; A.gw = w; A.hold = true; return w; }      // (which way round suits it best is only looked for once it's mostly there)
  const w = hp.askF === fr ? hp.askW : 0, h = rag.holds && rag.holds[A.n]; A.hold = w > 0 || !!(h && !h.out);
  if (w > 0 && hp.freeF === fr) { const o = hp.free, K = A.KN; N.g0 = -K[0]; N.g1 = -m * K[1]; N.g2 = -m * K[2]; N.g3 = K[3]; N.g4 = o[0]; N.g5 = o[1]; N.g6 = o[2]; turnBy(P3); N.g0 = q[8]; N.g1 = q[9]; N.g2 = q[10]; N.g3 = q[11]; N.g4 = m * P3[0]; N.g5 = P3[1]; N.g6 = P3[2]; turnBy(A.fa); A.len = o[5]; A.way = o[4] >= 0; A.fx = A.way && w < 0.4 && !A.had ? -1 : o[3]; const t = max(0, o[4]), g = 1 / sqrt((1 - t) * (1 - t) + t * t); A.rd[0] = 0; A.rd[1] = t * g; A.rd[2] = (1 - t) * g;
    // (its bitten end to their mouth, not the palm: the palm goes that far short of it)
    A.flat = o[14] > 0;
    if (A.flat && o[9] > 0) { const c0 = -T[0], c1 = -T[1], c2 = -T[2], c3 = T[3], k = rag.rig.centre[A.iu], G = A.G, g = A.gw = o[9];      // (something level all the way in: the end that's bitten is the point that stays, whichever way it's turned)
      (N.g0 = bu.quaternion.x, N.g1 = bu.quaternion.y, N.g2 = bu.quaternion.z, N.g3 = bu.quaternion.w, N.g4 = A.up.a.x - k.x, N.g5 = A.up.a.y - k.y, N.g6 = A.up.a.z - k.z, turnBy(P3)); N.g0 = c0; N.g1 = c1; N.g2 = c2; N.g3 = c3; N.g4 = o[6] - bu.position.x - P3[0]; N.g5 = o[7] - bu.position.y - P3[1]; N.g6 = o[8] - bu.position.z - P3[2]; turnBy(G); G[0] *= m;
      N.g0 = -K[0]; N.g1 = -m * K[1]; N.g2 = -m * K[2]; N.g3 = K[3]; N.g4 = o[11]; N.g5 = o[12]; N.g6 = o[13]; turnBy(P3); Po[0] += (m * P3[0] - Po[0]) * g; Po[1] += (P3[1] - Po[1]) * g; Po[2] += (P3[2] - Po[2]) * g; }
    else if (o[9] > 0) { const c0 = -T[0], c1 = -T[1], c2 = -T[2], c3 = T[3], k = rag.rig.centre[A.iu], G = A.G, f = A.fa, L = o[10]; N.g0 = bu.quaternion.x; N.g1 = bu.quaternion.y; N.g2 = bu.quaternion.z; N.g3 = bu.quaternion.w; N.g4 = A.up.a.x - k.x; N.g5 = A.up.a.y - k.y; N.g6 = A.up.a.z - k.z; turnBy(P3);
      N.g0 = c0; N.g1 = c1; N.g2 = c2; N.g3 = c3; N.g4 = o[6] - bu.position.x - P3[0]; N.g5 = o[7] - bu.position.y - P3[1]; N.g6 = o[8] - bu.position.z - P3[2]; turnBy(G); G[0] = G[0] * m - f[0] * L; G[1] -= f[1] * L; G[2] -= f[2] * L; A.gw = o[9]; } }
  return w; }
export function armInput(rag, S) { const J = rag.arms2 || (rag.arms2 = { L: null, R: null }); let A = J[S]; if (!A || A.D !== rag.digits[A.n]) A = J[S] = armOf(rag, S); quat(T, 0, rag.bones[rag.list.indexOf(rag.parts.chest)].quaternion); return { A, w: readArm(rag, A, rag.handPose[A.n], rag.frameNo || 0, 1) }; }      // (for tools/studio)
// both arms of a body, the parts' bones placed and the hands about to go on them. The bodies (the physics, what's hit) stay as they were posed
export function armsWithin(rag) {
  if (!ARMS.on || rag.fp || !rag.digits || !rag.handPose || !rag.rig) return; const J = rag.arms2 || (rag.arms2 = { L: null, R: null }), fr = rag.frameNo || 0, dt = max(0, rag.lastDt || 0);
  const ch = rag.bones[rag.list.indexOf(rag.parts.chest)].quaternion, ctr = rag.rig.centre; quat(T, 0, ch);
  for (let k = 0; k < 2; k++) { const S = k ? 'R' : 'L'; let A = J[S]; if (!A || A.D !== rag.digits[A.n]) A = J[S] = armOf(rag, S); if (!A) continue;
    const hp = rag.handPose[A.n]; A.live = false; if (rag.partHide && (rag.partHide[A.n] || rag.partHide[k ? 'uArmR' : 'uArmL'])) continue;
    if (fr - A.at > 3 || fr < A.at) A.fresh = true; A.em = fr - (rag.emoF ?? -9) < 2; const again = fr === A.at; A.at = fr;
    const bu = rag.bones[A.iu], bl = rag.bones[A.il], b = rag.parts[A.n].body, bq = b.quaternion, q = A.q, w = readArm(rag, A, hp, fr, again ? 0 : dt);
    const put = solveArm(A, w, A.hold, again ? 0 : dt), gone = ARMS.path ? ARMS.path(rag, A, fr, again ? 0 : dt) : false; if (!put && !gone) continue;      // (gone: on its way from one place to another, js/armpath.js)
    // back onto the bones: the shoulder where it was, the elbow and wrist moved by dE and dW
    const m = A.right ? -1 : 1, c1 = ctr[A.iu], c2 = ctr[A.il];
    N.g0 = bu.quaternion.x; N.g1 = bu.quaternion.y; N.g2 = bu.quaternion.z; N.g3 = bu.quaternion.w; N.g4 = A.up.a.x - c1.x; N.g5 = A.up.a.y - c1.y; N.g6 = A.up.a.z - c1.z; turnBy(P3); let s0 = bu.position.x + P3[0], s1 = bu.position.y + P3[1], s2 = bu.position.z + P3[2];
    N.g0 = bl.quaternion.x; N.g1 = bl.quaternion.y; N.g2 = bl.quaternion.z; N.g3 = bl.quaternion.w; N.g4 = A.low.a.x - c2.x; N.g5 = A.low.a.y - c2.y; N.g6 = A.low.a.z - c2.z; turnBy(P3); let e0 = bl.position.x + P3[0], e1 = bl.position.y + P3[1], e2 = bl.position.z + P3[2];
    N.g0 = bq.x; N.g1 = bq.y; N.g2 = bq.z; N.g3 = bq.w; N.g4 = A.wr.x - A.low.center.x; N.g5 = A.wr.y - A.low.center.y; N.g6 = A.wr.z - A.low.center.z; turnBy(P3); const w0 = A.p0[0] = b.position.x + P3[0], w1 = A.p0[1] = b.position.y + P3[1], w2 = A.p0[2] = b.position.z + P3[2];
    N.g0 = ch.x; N.g1 = ch.y; N.g2 = ch.z; N.g3 = ch.w; N.g4 = m * A.dE[0]; N.g5 = A.dE[1]; N.g6 = A.dE[2]; turnBy(P3); e0 += P3[0]; e1 += P3[1]; e2 += P3[2]; N.g0 = ch.x; N.g1 = ch.y; N.g2 = ch.z; N.g3 = ch.w; N.g4 = m * A.dW[0]; N.g5 = A.dW[1]; N.g6 = A.dW[2]; turnBy(P3); A.pw[0] = w0 + P3[0]; A.pw[1] = w1 + P3[1]; A.pw[2] = w2 + P3[2];
    if (gone) { const o = A.path && A.path.so; if (o && o[1]) { N.g0 = ch.x; N.g1 = ch.y; N.g2 = ch.z; N.g3 = ch.w; N.g4 = o[0]; N.g5 = o[1]; N.g6 = o[2]; turnBy(P3); s0 += P3[0]; s1 += P3[1]; s2 += P3[2]; e0 += P3[0]; e1 += P3[1]; e2 += P3[2]; A.pw[0] += P3[0]; A.pw[1] += P3[1]; A.pw[2] += P3[2]; } }      // (its shoulder's on its way too)
    if (gone && rag.mode === 'ragdoll') { const E = A.path.E, W = A.path.W; N.g0 = ch.x; N.g1 = ch.y; N.g2 = ch.z; N.g3 = ch.w; N.g4 = m * E[0]; N.g5 = E[1]; N.g6 = E[2]; turnBy(P3); e0 = s0 + P3[0]; e1 = s1 + P3[1]; e2 = s2 + P3[2]; N.g4 = m * W[0]; N.g5 = W[1]; N.g6 = W[2]; turnBy(P3); A.pw[0] = s0 + P3[0]; A.pw[1] = s1 + P3[1]; A.pw[2] = s2 + P3[2]; }      // (thrown about: js/armpath.js)
    mulInv(T, 8, q, 0, A.KU, 0); if (A.right) flip(T, 8); mul(T, 4, T, 0, T, 8); bu.quaternion.fromArray(T, 4); N.g0 = T[4]; N.g1 = T[5]; N.g2 = T[6]; N.g3 = T[7]; N.g4 = A.up.a.x - c1.x; N.g5 = A.up.a.y - c1.y; N.g6 = A.up.a.z - c1.z; turnBy(P3); bu.position.x = s0 - P3[0]; bu.position.y = s1 - P3[1]; bu.position.z = s2 - P3[2];
    mulInv(T, 8, q, 4, A.KF, 0); if (A.right) flip(T, 8); mul(T, 4, T, 0, T, 8); bl.quaternion.fromArray(T, 4); N.g0 = T[4]; N.g1 = T[5]; N.g2 = T[6]; N.g3 = T[7]; N.g4 = A.low.a.x - c2.x; N.g5 = A.low.a.y - c2.y; N.g6 = A.low.a.z - c2.z; turnBy(P3); bl.position.x = e0 - P3[0]; bl.position.y = e1 - P3[1]; bl.position.z = e2 - P3[2];
    mulInv(T, 8, q, 8, A.KN, 0); if (A.right) flip(T, 8); mul(A.qh, 0, T, 0, T, 8); A.live = true; } }
// where a hand really is, for anything put in it or by it (js/anatomy.js handPoint, handQuat; js/ragdoll.js grip, sync): the
// arm whose hand this pass moved, or null when it's where it was posed
export function armLive(rag, name) { const J = rag.arms2, A = J && (name === 'lArmL' ? J.L : name === 'lArmR' ? J.R : null); return A && A.live ? A : null; }
export function armsPosing(rag) { const J = rag.arms2; if (J) { if (J.L) J.L.live = false; if (J.R) J.R.live = false; } }      // (being posed again: where it was drawn's no longer where it is)
// (this page's own sums, for js/armpath.js: how an arm gets from one place to another)
export const KIT = { N, M9, Q, V, mul, mulInv, invMul, fromCols, swing, shoulder, hand, rollFore, clear, turnBy, LIM };
