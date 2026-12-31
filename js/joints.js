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
const DEG = Math.PI / 180, TAU = Math.PI * 2, { abs, sqrt, sin, cos, atan2, acos, asin, min, max, exp, PI } = Math;
export const LIM = { out: 170, ahead: 170, across: 40, behind: 50, rollIn: 90, rollOut: 70, rollOutUp: 100, elbow: 150, forearm: 80, back: 70, fwd: 75, little: 20, thumb: 30 };
const QUARTER = [LIM.out * DEG, LIM.ahead * DEG, LIM.across * DEG, LIM.behind * DEG];
const FORE = LIM.forearm * DEG, R_IN = LIM.rollIn * DEG, R_OUT = LIM.rollOut * DEG, R_UP = LIM.rollOutUp * DEG, FLEX = LIM.elbow * DEG;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = (a) => (a > PI ? a - TAU : a < -PI ? a + TAU : a), sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// up to `hi`, never past it: as it was till `m` short of it, then slower and slower
const soft = (x, hi, m) => (x <= hi - m ? x : hi - m * exp((hi - m - x) / m));
const softly = (x, lo, hi, m) => (x > 0 ? soft(x, hi, m) : -soft(-x, -lo, m));

// ---------------------------------------------------------------- quaternions as four numbers in a row of a list
function mul(o, i, a, j, b, k) { const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3];
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; }
function mulInv(o, i, a, j, b, k) { const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = -b[k], by = -b[k + 1], bz = -b[k + 2], bw = b[k + 3];      // (a x b's inverse)
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; }
function invMul(o, i, a, j, b, k) { const ax = -a[j], ay = -a[j + 1], az = -a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3];
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; }
const flip = (o, i) => { o[i + 1] = -o[i + 1]; o[i + 2] = -o[i + 2]; };      // (the right arm seen in a mirror, as a left one)
// three columns (a frame) to a quaternion
function fromCols(o, i, xx, xy, xz, yx, yy, yz, zx, zy, zz) { const t = xx + yy + zz; let s;
  if (t > 0) { s = 0.5 / sqrt(t + 1); o[i + 3] = 0.25 / s; o[i] = (yz - zy) * s; o[i + 1] = (zx - xz) * s; o[i + 2] = (xy - yx) * s; }
  else if (xx > yy && xx > zz) { s = 2 * sqrt(1 + xx - yy - zz); o[i + 3] = (yz - zy) / s; o[i] = 0.25 * s; o[i + 1] = (yx + xy) / s; o[i + 2] = (zx + xz) / s; }
  else if (yy > zz) { s = 2 * sqrt(1 + yy - xx - zz); o[i + 3] = (zx - xz) / s; o[i] = (yx + xy) / s; o[i + 1] = 0.25 * s; o[i + 2] = (zy + yz) / s; }
  else { s = 2 * sqrt(1 + zz - xx - yy); o[i + 3] = (xy - yx) / s; o[i] = (zx + xz) / s; o[i + 1] = (zy + yz) / s; o[i + 2] = 0.25 * s; } }

// ---------------------------------------------------------------- an arm: what never changes about it, and where it is
// Everything's worked out as if it were a left arm hanging down: x out from the body, y up, z ahead, the elbow bending
// ahead, the palm to the thigh. `zu`, `zf`: how far the line between the joints is ahead of the middle of the skin there.
export function makeArm(o) { return { side: o.side, L1: o.L1, L2: o.L2, cu: cos(o.zu), su: sin(o.zu), cf: cos(o.zf), sf: sin(o.zf), fore: FORE - min(10 * DEG, abs(o.zf)), b0: o.zf - o.zu, KU: Float64Array.from(o.KU), KF: Float64Array.from(o.KF), KN: Float64Array.from(o.KN), P: Float64Array.from(o.P), Sx: o.Sx, Sy: o.Sy, Sz: o.Sz, size: o.size || 1,
  q: new Float64Array(16), e: new Float64Array(3), w: new Float64Array(3), dE: new Float64Array(3), dW: new Float64Array(3),      // q: upper arm, forearm, hand (in the chest's frame), and one spare; e, w: from the shoulder to the elbow and the wrist
  fl: 0, bb: 0, ss: 0, H: new Float64Array(4), goC: 0, goP: 0, n: 0, act: false, fresh: true, X: new Float64Array(3), W: new Float64Array(3), U: new Float64Array(3), O: new Float64Array(3), S: new Float64Array(3), V: new Float64Array(3),      // (the last picture's: the forearm's roll and the wrist, which way its elbow would face straight, and did, the upper arm, and as posed, the line to the wrist, the elbow's side of it)
  gw: 0, G: new Float64Array(3), Po: Float64Array.from(o.P), fx: -1, fa: new Float64Array(3), way: false, rd: new Float64Array(3), hold: false }; }

// (where the arm is with its elbow swung `ph` round: numbers shared by the functions below)
let sx = 0, sy = 0, sz = 0, px = 0, py = 0, pz = 0, bx = 0, by = 0, bz = 0, ca = 1, sa = 0, D = 0, wx = 0, wy = 0, wz = 0;      // the line to the wrist, the elbow's side of it
let ux = 0, uy = -1, uz = 0, fx = 0, fy = -1, fz = 0, cx = 0, cy = 0, cz = 1, cb = 1, sb = 0;      // the upper arm, the forearm, the inside of the elbow (the way it bends), the bend
let eDir = 0, eRoll = 0, roll = 0, dy = -1, eUp = 0, gUp = 0;
let nx = 0, ny = 0, nz = 0, mx = 0, my = 0, mz = 0, ox = 0, oy = 0, oz = 0;      // the hand's own x, y, z
let ro = 0, bd = 0, sd = 0;
function swing(A, ph) { const c = cos(ph), s = sin(ph), qx = c * px + s * bx, qy = c * py + s * by, qz = c * pz + s * bz;
  ux = ca * sx + sa * qx; uy = ca * sy + sa * qy; uz = ca * sz + sa * qz; fx = (wx - A.L1 * ux) / A.L2; fy = (wy - A.L1 * uy) / A.L2; fz = (wz - A.L1 * uz) / A.L2;
  cb = ux * fx + uy * fy + uz * fz; cx = fx - cb * ux; cy = fy - cb * uy; cz = fz - cb * uz; sb = sqrt(cx * cx + cy * cy + cz * cz);
  if (sb > 1e-4) { cx /= sb; cy /= sb; cz /= sb; } else { cx = -qx; cy = -qy; cz = -qz; } }
// how far the upper arm's lifted past what a shoulder does that way (eDir), and rolled past what it does (eRoll): radians, none under 0
function shoulder(A) {
  const dx = A.cu * ux - A.su * cx, dz = A.cu * uz - A.su * cz; dy = A.cu * uy - A.su * cy;      // (the way the arm's skin runs)
  const up = acos(clamp(-dy, -1, 1)); let t = atan2(dz, dx) / (PI / 2); if (t < 0) t += 4; const i = min(3, t | 0), f = t - i, a = QUARTER[i], b = QUARTER[(i + 1) & 3], sl = (b - a) / (PI / 2), g = sl / max(0.12, sqrt(dx * dx + dz * dz));
  eUp = up - a - (b - a) * f; gUp = g; eDir = eUp / sqrt(1 + g * g);
  roll = rolled(A, dx, dz); eRoll = rollOver(roll, up); return up; }
// the whole arm brought back about its shoulder to what a shoulder does (when no swing of the elbow gets it there: then it's
// the hand that gives way), and its forearm brought round the upper arm to where that can be rolled
function within(A) { let any = false;
  for (let i = 0; i < 4 && eUp > -1.5 * DEG; i++) { const dx = A.cu * ux - A.su * cx, dz = A.cu * uz - A.su * cz, h = sqrt(dx * dx + dz * dz), up = acos(clamp(-dy, -1, 1)), F = (eUp + 2 * DEG) / (1 + gUp * gUp), u2 = max(0, up - F), t = atan2(dz, dx) + F * gUp / max(0.12, h), s2 = sin(u2), n0 = s2 * cos(t), n1 = -cos(u2), n2 = s2 * sin(t);
    whole(dx, dy, dz, n0, n1, n2); shoulder(A); any = true; }
  if (eRoll > 0 && sb > 0.02) { const a = roll > 0 ? -eRoll : eRoll; turn(a); cx = c0; cy = c1; cz = c2; fx = cb * ux + sb * cx; fy = cb * uy + sb * cy; fz = cb * uz + sb * cz; shoulder(A); any = true; }
  return any; }
// (upper arm, its elbow's inside and forearm turned as one, by the shortest turn from a to b)
function whole(a0, a1, a2, b0, b1, b2) { shortest(a0, a1, a2, b0, b1, b2);
  spun(ux, uy, uz); ux = c0; uy = c1; uz = c2; spun(cx, cy, cz); cx = c0; cy = c1; cz = c2; spun(fx, fy, fz); fx = c0; fy = c1; fz = c2; }
// a turn about a line (the module's own numbers, so nothing's made), and a way turned by it: c0, c1, c2
let k0_ = 0, k1_ = 0, k2_ = 1, kc = 1, ks = 0;
function about(x, y, z, a) { k0_ = x; k1_ = y; k2_ = z; kc = cos(a); ks = sin(a); }
function shortest(a0, a1, a2, b0, b1, b2) { k0_ = a1 * b2 - a2 * b1; k1_ = a2 * b0 - a0 * b2; k2_ = a0 * b1 - a1 * b0; ks = sqrt(k0_ * k0_ + k1_ * k1_ + k2_ * k2_); kc = a0 * b0 + a1 * b1 + a2 * b2; if (ks > 1e-7) { k0_ /= ks; k1_ /= ks; k2_ /= ks; } else { ks = 0; kc = 1; } }
function spun(v0, v1, v2) { const d = (k0_ * v0 + k1_ * v1 + k2_ * v2) * (1 - kc); c0 = kc * v0 + ks * (k1_ * v2 - k2_ * v1) + d * k0_; c1 = kc * v1 + ks * (k2_ * v0 - k0_ * v2) + d * k1_; c2 = kc * v2 + ks * (k0_ * v1 - k1_ * v0) + d * k2_; }
// the upper arm's roll for the inside of its elbow facing c: from straight ahead with the arm hanging, taken where the arm is by the shortest turn; inwards is +
function rolled(A, dx, dz) { const zx = A.cu * cx + A.su * ux, zy = A.cu * cy + A.su * uy, zz = A.cu * cz + A.su * uz, k = 1 / max(1e-3, 1 - dy), h = zx * dx + zy * (dy - 1) + zz * dz;
  return atan2(-(zx - dx * k * h), zz - dz * k * h); }
const outLim = (up) => R_OUT + (R_UP - R_OUT) * min(1, up / (PI / 2));
// (straight up it has no meaning: the shortest turn from hanging could go any way round)
function rollOver(r, up) { const k = 1 - sst(149 * DEG, 153 * DEG, up); return k <= 0 ? -9 : r > 0 ? (r - R_IN) * k - (1 - k) : (-r - outLim(up)) * k - (1 - k); }
// the hand against that forearm: the forearm's roll, the wrist's bend (to the palm +) and lean (to the thumb +)
function hand(A) { let hx = cy * uz - cz * uy, hy = cz * ux - cx * uz, hz = cx * uy - cy * ux; return handOn(A, hx, hy, hz); }
function handOn(A, hx, hy, hz) {      // (h: the upper arm's own x, out sideways from the elbow's bend)
  const k = hx * fx + hy * fy + hz * fz; hx -= k * fx; hy -= k * fy; hz -= k * fz; const l = 1 / max(1e-6, sqrt(hx * hx + hy * hy + hz * hz)); X[0] = hx * l; X[1] = hy * l; X[2] = hz * l;
  X[3] = fy * X[2] - fz * X[1]; X[4] = fz * X[0] - fx * X[2]; X[5] = fx * X[1] - fy * X[0];      // (the forearm's own front, not rolled, square to it)
  ro = 0; for (let i = 0; i < 2; i++) { rollFore(A, ro);
    const ex = nx * V[3] + ny * V[4] + nz * V[5], ey = mx * V[3] + my * V[4] + mz * V[5], ez = ox * V[3] + oy * V[4] + oz * V[5], t = acos(clamp(-ey, -1, 1)), r = sqrt(ex * ex + ez * ez); if (r > 1e-6) { bd = t * ex / r; sd = t * ez / r; } else bd = sd = 0;
    // (its roll: what's left of the hand's turn once the wrist's bend is taken off)
    const kk = ez / max(1e-3, 1 - ey), zx = ox - kk * (V[3] - mx), zy = oy - kk * (V[4] - my), zz = oz - kk * (V[5] - mz);
    ro = wrap(ro + atan2(-(zx * V[0] + zy * V[1] + zz * V[2]), zx * V[6] + zy * V[7] + zz * V[8])); }
  return ro; }
const X = new Float64Array(6), V = new Float64Array(9);
// the forearm's skin with it rolled r: its x, down it, and its front (it rolls about the line from the elbow to the wrist, which its skin can be a few degrees off)
function rollFore(A, r) { const c = cos(r), s = sin(r), k0 = c * X[3] - s * X[0], k1 = c * X[4] - s * X[1], k2 = c * X[5] - s * X[2];
  V[0] = c * X[0] + s * X[3]; V[1] = c * X[1] + s * X[4]; V[2] = c * X[2] + s * X[5]; V[3] = A.cf * fx - A.sf * k0; V[4] = A.cf * fy - A.sf * k1; V[5] = A.cf * fz - A.sf * k2; V[6] = A.cf * k0 + A.sf * fx; V[7] = A.cf * k1 + A.sf * fy; V[8] = A.cf * k2 + A.sf * fz; }
// the hand turned so its forearm's rolled r and its wrist bent b and s: into the hand's own x, y, z
function turnHand(A, r, b, s) { rollFore(A, r); const t = sqrt(b * b + s * s), k = t > 1e-6 ? sin(t) / t : 1, vx = k * b, vy = -cos(t), vz = k * s;
  // (the shortest turn that takes `v` onto straight down, column by column)
  const q = 1 / max(1e-3, 1 - vy), a00 = 1 - vx * vx * q, a02 = -vx * vz * q, a22 = 1 - vz * vz * q;
  nx = a00 * V[0] + vx * V[3] + a02 * V[6]; ny = a00 * V[1] + vx * V[4] + a02 * V[7]; nz = a00 * V[2] + vx * V[5] + a02 * V[8];
  mx = vx * V[0] + vy * V[3] + vz * V[6]; my = vx * V[1] + vy * V[4] + vz * V[7]; mz = vx * V[2] + vy * V[5] + vz * V[8];
  ox = a02 * V[0] + vz * V[3] + a22 * V[6]; oy = a02 * V[1] + vz * V[4] + a22 * V[7]; oz = a02 * V[2] + vz * V[5] + a22 * V[8]; }

// ...and how far round its skin's then rolled from the upper arm's, elbow and all: the same, but for the few degrees each is off its own line
function skinRoll(A, r) { rollFore(A, r); const hx = cy * uz - cz * uy, hy = cz * ux - cx * uz, hz = cx * uy - cy * ux, d0 = A.cu * ux - A.su * cx, d1 = A.cu * uy - A.su * cy, d2 = A.cu * uz - A.su * cz, k0 = A.cu * cx + A.su * ux, k1 = A.cu * cy + A.su * uy, k2 = A.cu * cz + A.su * uz;
  const vx = V[3] * hx + V[4] * hy + V[5] * hz, vy = -(V[3] * d0 + V[4] * d1 + V[5] * d2), vz = V[3] * k0 + V[4] * k1 + V[5] * k2, zx = V[6] * hx + V[7] * hy + V[8] * hz, zy = -(V[6] * d0 + V[7] * d1 + V[8] * d2), zz = V[6] * k0 + V[7] * k1 + V[8] * k2, k = (zx * vx + zy * (vy - 1) + zz * vz) / max(1e-3, 1 - vy);
  return atan2(-(zx - vx * k), zz - vz * k); }

// how wrong the arm is with its elbow swung ph round (0: nothing past a limit, the elbow where it was). `ask`: how much of
// that is for the hand's turn (a hand nobody asked to face a way doesn't move an elbow)
const NEAR = 5 * DEG, up2 = (x) => (x > 0 ? x * x : 0);
let h2 = 0, ask = 0, upMax = 9, easy = 0;
function cost(A, ph) { swing(A, ph); const up = shoulder(A); let c = 6 * up2(eDir + NEAR) + 4 * up2(eRoll + NEAR) + h2 * ph * ph + 4 * up2(up - upMax);
  // (the elbow kept out of the body: its trunk's an oval from hip to shoulder)
  const ex = (A.Sx + A.L1 * ux) / (0.2 * A.size), ez = (A.Sz + A.L1 * uz) / (0.16 * A.size), in2 = ex * ex + ez * ez; if (in2 < 1 && uy < 0.1) c += 1.5 * (1 - sqrt(in2)) * (1 - sqrt(in2));
  if (ask > 0) { hand(A); c += ask * (1.5 * up2(abs(ro) - A.fore + NEAR) + 1.5 * (up2(sd - LIM.thumb * DEG) + up2(-sd - LIM.little * DEG)) + up2(bd - LIM.fwd * DEG + NEAR) + up2(-bd - LIM.back * DEG + NEAR) + easy * (up2(abs(ro) - 45 * DEG) + up2(abs(bd) - 35 * DEG) + 2 * up2(abs(sd) - 8 * DEG))); }
  return c; }
// the way round that's least wrong, from where the elbow was swung to in the last picture (a new arm looks all the way round first)
function search(A, from) { let b = from, cb0 = cost(A, b);
  for (let st = 0.4; st > 0.012; st *= 0.5) for (let n = 0; n < 4; n++) { const c1 = cost(A, b + st), c2 = cost(A, b - st); if (c1 < cb0 && c1 <= c2) { cb0 = c1; b += st; } else if (c2 < cb0) { cb0 = c2; b -= st; } else break; }
  best = cb0; return b; }
let best = 0;

// ---------------------------------------------------------------- one arm, one picture
// A.q: the upper arm's, forearm's and hand's turns in the chest's frame (as posed; changed in place). wants: 0 to 1, how
// much somebody's asked for the hand to face as it does. grip: the hand's got hold of something: the point A.Po of it (its
// palm, or the end of what's being bitten) stays where it is as the hand turns, or, `A.gw` of it, goes to A.G (from the
// shoulder). A.fx: what it costs to turn the hand about A.fa, the line it's free to turn about (a pint's own up and down);
// under 0, it isn't free. True if anything changed: A.dE and A.dW are then how far the elbow and the wrist moved
const Q = new Float64Array(16);
let h0 = 0, h1 = 0, h2_ = 0, i0 = 0, i1 = 0, i2 = 0, j0 = 0, j1 = 0, j2 = 0;      // (the hand as it's asked for)
let e0 = 0, e1 = 0, e2 = 0, l0 = 0, l1 = 0, l2 = 0, p0 = 0, p1 = 0, p2 = 0, B0 = 0, held = false;      // (the elbow as posed, the way a straight one faces, where the palm's to be)
const asked = () => { nx = h0; ny = h1; nz = h2_; mx = i0; my = i1; mz = i2; ox = j0; oy = j1; oz = j2; };
// the wrist where it has to be for the palm to be where it's to be, the hand turned as it is
function place(A) { const P = A.Po; wx = p0 - nx * P[0] - mx * P[1] - ox * P[2]; wy = p1 - ny * P[0] - my * P[1] - oy * P[2]; wz = p2 - nz * P[0] - mz * P[1] - oz * P[2]; }
// the elbow's bend and which side it's on for that wrist: its own as posed, straightened if it's bent a little the wrong way, never past what it does
function reach(A) {
  const L1 = A.L1, L2 = A.L2, lo = max(A.b0, 0); D = max(1e-3, sqrt(wx * wx + wy * wy + wz * wz)); sx = wx / D; sy = wy / D; sz = wz / D;
  let B = held ? acos(clamp((D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1)) : B0;
  side(0.03 * (1 - sst(8 * DEG, 22 * DEG, B))); span(A, B); swing(A, 0); upMax = max(75 * DEG, shoulder(A));
  if (B < 32 * DEG && eRoll > 0) { const t = sst(0, 25 * DEG, eRoll) * (1 - sst(20 * DEG, 32 * DEG, B)); B += (lo - B) * t; side(0.03 + 0.2 * t); }
  if (B < lo + 4 * DEG) B = lo + 4 * DEG * exp((B - lo - 4 * DEG) / (4 * DEG)); B = soft(B, FLEX + A.b0, 8 * DEG); span(A, B);
  h2 = L1 * sa / 0.25; h2 = 0.12 * h2 * h2 + 0.004; }
export function solveArm(A, wants, grip, dt) {
  const q = A.q, L1 = A.L1, L2 = A.L2, st = min(dt, 0.05), fresh = A.fresh;
  // the frames as posed: the upper arm's way u and the inside of its elbow r; the forearm's way f; the hand's own three
  let x = q[0], y = q[1], z = q[2], w = q[3]; const Uy0 = 2 * (x * y - w * z), Uy1 = 1 - 2 * (x * x + z * z), Uy2 = 2 * (y * z + w * x), Uz0 = 2 * (x * z + w * y), Uz1 = 2 * (y * z - w * x), Uz2 = 1 - 2 * (x * x + y * y);
  const u0 = -A.cu * Uy0 + A.su * Uz0, u1 = -A.cu * Uy1 + A.su * Uz1, u2 = -A.cu * Uy2 + A.su * Uz2, r0 = A.cu * Uz0 + A.su * Uy0, r1 = A.cu * Uz1 + A.su * Uy1, r2 = A.cu * Uz2 + A.su * Uy2;
  x = q[4]; y = q[5]; z = q[6]; w = q[7]; const Fy0 = 2 * (x * y - w * z), Fy1 = 1 - 2 * (x * x + z * z), Fy2 = 2 * (y * z + w * x), Fz0 = 2 * (x * z + w * y), Fz1 = 2 * (y * z - w * x), Fz2 = 1 - 2 * (x * x + y * y), f0 = -A.cf * Fy0 + A.sf * Fz0, f1 = -A.cf * Fy1 + A.sf * Fz1, f2 = -A.cf * Fy2 + A.sf * Fz2;
  x = q[8]; y = q[9]; z = q[10]; w = q[11]; nx = h0 = 1 - 2 * (y * y + z * z); ny = h1 = 2 * (x * y + w * z); nz = h2_ = 2 * (x * z - w * y); mx = i0 = 2 * (x * y - w * z); my = i1 = 1 - 2 * (x * x + z * z); mz = i2 = 2 * (y * z + w * x); ox = j0 = 2 * (x * z + w * y); oy = j1 = 2 * (y * z - w * x); oz = j2 = 1 - 2 * (x * x + y * y);
  { const P = A.Po; p0 = h0 * P[0] + i0 * P[1] + j0 * P[2]; p1 = h1 * P[0] + i1 * P[1] + j1 * P[2]; p2 = h2_ * P[0] + i2 * P[1] + j2 * P[2]; }      // (where its palm is from its wrist, as posed)
  // the hand as it's asked for: one that's free to turn is taken up where the last picture had it, and none is asked to go
  // round faster than a hand can (what's asked can flip over in one picture as it reaches the mouth)
  let chi = 0; const free = wants > 0 && A.fx >= 0;
  if (wants > 0 && !fresh) { const H = A.H; if (free) { chi = nearest(A, H); if (chi) { spin(A, chi); h0 = nx; h1 = ny; h2_ = nz; i0 = mx; i1 = my; i2 = mz; j0 = ox; j1 = oy; j2 = oz; } }
    fromCols(Q, 0, h0, h1, h2_, i0, i1, i2, j0, j1, j2); let d = Q[0] * H[0] + Q[1] * H[1] + Q[2] * H[2] + Q[3] * H[3]; const g = d < 0 ? -1 : 1, t = 2 * acos(min(1, d * g)), m = 16 * st;
    if (t > m) { const k = sin(t / 2), ka = sin((t - m) / 2) / k, kb = g * sin(m / 2) / k; x = ka * H[0] + kb * Q[0]; y = ka * H[1] + kb * Q[1]; z = ka * H[2] + kb * Q[2]; w = ka * H[3] + kb * Q[3];
      h0 = 1 - 2 * (y * y + z * z); h1 = 2 * (x * y + w * z); h2_ = 2 * (x * z - w * y); i0 = 2 * (x * y - w * z); i1 = 1 - 2 * (x * x + z * z); i2 = 2 * (y * z + w * x); j0 = 2 * (x * z + w * y); j1 = 2 * (y * z - w * x); j2 = 1 - 2 * (x * x + y * y); }
    asked(); }
  const chi0 = chi; chi = 0;      // (from here on, how much further round than that)
  // the way a straight arm's elbow faces, that it can't say itself: as it was posed, inside what the shoulder does and
  // sharing the palm's turn with the forearm; come round to from the last picture, never in a flick
  ux = u0; uy = u1; uz = u2; fx = f0; fy = f1; fz = f2; cx = r0; cy = r1; cz = r2; handOn(A, r1 * u2 - r2 * u1, r2 * u0 - r0 * u2, r0 * u1 - r1 * u0);
  { const dx = A.cu * ux - A.su * cx, dz = A.cu * uz - A.su * cz; dy = A.cu * uy - A.su * cy; const up = acos(clamp(-dy, -1, 1)), r = rolled(A, dx, dz), free = 9 * sst(140 * DEG, 152 * DEG, up), over = abs(ro) - 55 * DEG, want = clamp(r + (wants > 0 && over > 0 ? (ro > 0 ? over : -over) * wants : 0), -(outLim(up) - 8 * DEG) - free, R_IN - 8 * DEG + free); if (want !== r) { turn(want - r); cx = c0; cy = c1; cz = c2; } }
  if (!fresh) { carry(A.O[0], A.O[1], A.O[2], u0, u1, u2, A.X[0], A.X[1], A.X[2]); const d = atan2((c1 * cz - c2 * cy) * ux + (c2 * cx - c0 * cz) * uy + (c0 * cy - c1 * cx) * uz, cx * c0 + cy * c1 + cz * c2), m = 9 * st; if (abs(d) > m) { cx = c0; cy = c1; cz = c2; turn(d > 0 ? m : -m); cx = c0; cy = c1; cz = c2; } }
  l0 = cx; l1 = cy; l2 = cz; e0 = L1 * u0; e1 = L1 * u1; e2 = L1 * u2; B0 = acos(clamp(u0 * f0 + u1 * f1 + u2 * f2, -1, 1)); held = grip;
  const w0 = e0 + L2 * f0, w1 = e1 + L2 * f1, w2 = e2 + L2 * f2; let ph = 0, r = 0, b = 0, s = 0, k0 = 0, k1 = 0, k2 = 1, act = false, moved = false, going = false; ask = wants * (A.way ? 0.8 : 1);      // (something held can tip a little before the whole arm goes round for it)
  // (where the palm is, to stay, or where it's to go)
  { const g = A.gw; p0 += w0; p1 += w1; p2 += w2; if (g > 0) { p0 += (A.G[0] - p0) * g; p1 += (A.G[1] - p1) * g; p2 += (A.G[2] - p2) * g; } }
  for (let it = 0; it < 5; it++) {
    // (the hand's come out turned otherwise than it was asked to be: the wrist again for the palm to stay)
    if (it) { const a = wx, c = wy, d = wz; wx = L1 * ux + L2 * fx; wy = L1 * uy + L2 * fy; wz = L1 * uz + L2 * fz; const k0 = wx, k1 = wy, k2 = wz; place(A); if (abs(wx - k0) + abs(wy - k1) + abs(wz - k2) < 0.003 || abs(wx - a) + abs(wy - c) + abs(wz - d) < 0.0015) { wx = k0; wy = k1; wz = k2; break; } }
    asked(); if (chi) spin(A, chi); if (!it) { if (grip) place(A); else { wx = w0; wy = w1; wz = w2; } }
    // 3. the elbow's bend, and 2. the elbow swung round, if that's what it takes, from where it was in the last picture. `from`: that, round from where it's posed now
    reach(A); let from = 0; if (!fresh) { carry(A.S[0], A.S[1], A.S[2], sx, sy, sz, A.V[0], A.V[1], A.V[2]); from = atan2(c0 * bx + c1 * by + c2 * bz, c0 * px + c1 * py + c2 * pz); }
    let to = 0; if (cost(A, 0) > 0.0004 || free) {
      if (!it && fresh) { wide(A, chi0, free); chi = goC; ph = goP; aim(A, chi, free); to = search(A, ph); if (free) { chi = round(A, to, chi0, 9, chi); to = search(A, to); } }
      else { to = it && going ? ph : search(A, it ? ph : from); if (free && !it) { chi = round(A, to, chi0, 8 * st, 0); to = search(A, to); }
        // (stuck somewhere poor: looked right round now and then, and headed for anywhere much better, all the way there)
        if (!it) { if (best > 0.12 && !A.goP && !A.goC && (A.n = (A.n + 1) % 4) === 0) { const was = best, c = chi; wide(A, chi0, free); if (best < was * 0.6) { A.goC = goC; A.goP = wrap(goP - from) || 1e-9; } chi = c; aim(A, chi, free); best = was; }
          if (A.goP || A.goC) { const m = 8 * st, c = clamp(A.goC, -m, m), p = clamp(A.goP, -m, m); A.goC -= c; A.goP -= p; if (abs(A.goC) + abs(A.goP) < 0.02) A.goC = A.goP = 0; chi = c; aim(A, chi, free); to = from + p; going = true; } } } }
    { const d = wrap(to - from), m = fresh ? 9 : 13 * st; ph = abs(d) <= m ? to : from + (d > 0 ? m : -m); }
    swing(A, ph); shoulder(A); if (eUp > -1.5 * DEG || eRoll > 0) within(A);
    // 1. the upper arm rolled to its elbow's bend: only as far as it's out by more than a few degrees
    const g0 = cx, g1 = cy, g2 = cz; carry(u0, u1, u2, ux, uy, uz, l0, l1, l2); { const th = atan2((cy * c2 - cz * c1) * ux + (cz * c0 - cx * c2) * uy + (cx * c1 - cy * c0) * uz, cx * c0 + cy * c1 + cz * c2);      // (from where its bend is to where it was rolled)
      const keep = 1 - sst(10 * DEG, 18 * DEG, asin(min(1, abs(th) < PI / 2 ? sb * sin(abs(th)) : sb))); turn(th * keep); cx = c0; cy = c1; cz = c2; moved = keep < 1 || abs(ph) > 1e-3;
      // (the arm's roll carried on from the last picture too: a nearly straight one's bend can go round it in one)
      if (!fresh && (moved || A.act)) { carry(A.U[0], A.U[1], A.U[2], ux, uy, uz, A.W[0], A.W[1], A.W[2]); const d = atan2((c1 * cz - c2 * cy) * ux + (c2 * cx - c0 * cz) * uy + (c0 * cy - c1 * cx) * uz, cx * c0 + cy * c1 + cz * c2), m = 14 * st; if (abs(d) > m) { cx = c0; cy = c1; cz = c2; turn(d > 0 ? m : -m); cx = c0; cy = c1; cz = c2; moved = true; } } }
    k0 = cx; k1 = cy; k2 = cz; { const k = sst(10 * DEG, 25 * DEG, asin(min(1, sb)) + (cb < 0 ? 9 : 0)); if (k > 0) { turn(k * atan2((cy * g2 - cz * g1) * ux + (cz * g0 - cx * g2) * uy + (cx * g1 - cy * g0) * uz, cx * g0 + cy * g1 + cz * g2)); cx = c0; cy = c1; cz = c2; } }      // (k0: the upper arm's; c: the forearm's roll's counted from there, the elbow's own bend once it's bent)
    // 4. the hand: forearm, then wrist. One nobody asked anything of goes with its forearm, and one that's come out back to front goes back to rest
    if (wants < 1) follow(f0, f1, f2, wants); handOn(A, cy * uz - cz * uy, cz * ux - cx * uz, cx * uy - cy * ux); r = ro; const F = A.fore;
    if (wants > 0) { if (!fresh && abs(r) > 130 * DEG && abs(r - A.fl) > PI) r += r < 0 ? TAU : -TAU; r = softly(r, -F, F, 10 * DEG); { const d = skinRoll(A, r) - r; if (abs(r + d) > FORE - 8 * DEG) r = softly(r + d, -FORE + 2 * DEG, FORE - 2 * DEG, 8 * DEG) - d; } }
    if (wants < 1) { const a = abs(ro), t = a <= 70 * DEG ? ro : (ro > 0 ? 1 : -1) * (PI - a) * (70 / 110); r = wants > 0 ? r * wants + t * (1 - wants) : t; }
    b = softly(bd, -LIM.back * DEG, LIM.fwd * DEG, 8 * DEG); s = softly(sd, -LIM.little * DEG, LIM.thumb * DEG, 5 * DEG);
    // (and never in a flick: from where it was held in the last picture)
    act = moved || abs(r - ro) + abs(b - bd) + abs(s - sd) > 1e-3; if (!fresh && (act || A.act)) { let m = 13 * st, d = r - A.fl; if (abs(d) > m) { r = A.fl + (d > 0 ? m : -m); act = true; } m = (wants > 0 ? 20 : 10) * st; d = b - A.bb; if (abs(d) > m) { b = A.bb + (d > 0 ? m : -m); act = true; } d = s - A.ss; if (abs(d) > m) { s = A.ss + (d > 0 ? m : -m); act = true; } }
    if (act) turnHand(A, r, b, s); if (!grip) break;
  }
  cx = k0; cy = k1; cz = k2;
  // the turns that makes: the upper arm's from its x and the inside of its elbow; the forearm's rolled with the hand (what
  // little the hand was turned on it is left alone)
  const hx = cy * uz - cz * uy, hy = cz * ux - cx * uz, hz = cx * uy - cy * ux, zx = A.cu * cx + A.su * ux, zy = A.cu * cy + A.su * uy, zz = A.cu * cz + A.su * uz, yx = A.su * cx - A.cu * ux, yy = A.su * cy - A.cu * uy, yz = A.su * cz - A.cu * uz;
  A.X[0] = l0; A.X[1] = l1; A.X[2] = l2; A.W[0] = cx; A.W[1] = cy; A.W[2] = cz; A.U[0] = ux; A.U[1] = uy; A.U[2] = uz; A.fl = r; A.bb = b; A.ss = s; A.O[0] = u0; A.O[1] = u1; A.O[2] = u2; A.act = act; A.fresh = false;
  { const a = L1 * ux + L2 * fx, c = L1 * uy + L2 * fy, d = L1 * uz + L2 * fz, l = 1 / sqrt(a * a + c * c + d * d), k = l * (ux * a + uy * c + uz * d); A.S[0] = a * l; A.S[1] = c * l; A.S[2] = d * l; let v0 = ux - k * A.S[0], v1 = uy - k * A.S[1], v2 = uz - k * A.S[2], g = sqrt(v0 * v0 + v1 * v1 + v2 * v2); if (g < 1e-4) { v0 = px; v1 = py; v2 = pz; g = 1; } A.V[0] = v0 / g; A.V[1] = v1 / g; A.V[2] = v2 / g; }
  fromCols(Q, 0, hx, hy, hz, yx, yy, yz, zx, zy, zz);
  { invMul(Q, 12, q, 4, q, 8); const tw = wrap(2 * atan2(-Q[13], Q[15])), a = abs(tw); rollFore(A, r - (a <= 12 * DEG ? tw : tw * (1 - sst(12 * DEG, 30 * DEG, a))));
    fromCols(Q, 4, V[0], V[1], V[2], -V[3], -V[4], -V[5], V[6], V[7], V[8]); }
  fromCols(Q, 8, nx, ny, nz, mx, my, mz, ox, oy, oz); { const H = A.H; if (wants > 0) { asked(); if (chi) spin(A, chi); fromCols(H, 0, nx, ny, nz, mx, my, mz, ox, oy, oz); } else { H[0] = Q[8]; H[1] = Q[9]; H[2] = Q[10]; H[3] = Q[11]; } }
  A.dE[0] = L1 * ux - e0; A.dE[1] = L1 * uy - e1; A.dE[2] = L1 * uz - e2; A.dW[0] = L1 * ux + L2 * fx - w0; A.dW[1] = L1 * uy + L2 * fy - w1; A.dW[2] = L1 * uz + L2 * fz - w2;
  const near = (i) => abs(Q[i] * q[i] + Q[i + 1] * q[i + 1] + Q[i + 2] * q[i + 2] + Q[i + 3] * q[i + 3]) > 0.9999985;      // (within a fifth of a degree)
  if (near(0) && near(4) && near(8) && abs(A.dE[0]) + abs(A.dE[1]) + abs(A.dE[2]) < 4e-4) return false;
  for (let i = 0; i < 12; i++) q[i] = Q[i]; return true;
}
// the hand as it's asked for, turned a about the line it's free to turn about
function spin(A, a) { about(A.fa[0], A.fa[1], A.fa[2], a); spun(h0, h1, h2_); nx = c0; ny = c1; nz = c2; spun(i0, i1, i2); mx = c0; my = c1; mz = c2; spun(j0, j1, j2); ox = c0; oy = c1; oz = c2; }
// ...how far round brings it nearest to where it was (H)
function nearest(A, H) { const x = H[0], y = H[1], z = H[2], w = H[3], a = A.fa[0], b = A.fa[1], c = A.fa[2], g0 = 1 - 2 * (y * y + z * z), g1 = 2 * (x * y + w * z), g2 = 2 * (x * z - w * y), k0 = 2 * (x * y - w * z), k1 = 1 - 2 * (x * x + z * z), k2 = 2 * (y * z + w * x), t0 = 2 * (x * z + w * y), t1 = 2 * (y * z - w * x), t2 = 1 - 2 * (x * x + y * y);
  const n0 = a * h0 + b * h1 + c * h2_, n1 = a * i0 + b * i1 + c * i2, n2 = a * j0 + b * j1 + c * j2, m0 = a * g0 + b * g1 + c * g2, m1 = a * k0 + b * k1 + c * k2, m2 = a * t0 + b * t1 + c * t2, tr = h0 * g0 + h1 * g1 + h2_ * g2 + i0 * k0 + i1 * k1 + i2 * k2 + j0 * t0 + j1 * t1 + j2 * t2;
  const v = a * (h1 * g2 - h2_ * g1 + i1 * k2 - i2 * k1 + j1 * t2 - j2 * t1) + b * (h2_ * g0 - h0 * g2 + i2 * k0 - i0 * k2 + j2 * t0 - j0 * t2) + c * (h0 * g1 - h1 * g0 + i0 * k1 - i1 * k0 + j0 * t1 - j1 * t0), d = tr - (n0 * m0 + n1 * m1 + n2 * m2); return abs(v) + abs(d) < 1e-4 ? 0 : atan2(v, d); }
// ...and how much further that's best turned, with the elbow at ph: no more than m. `c0_`: how far round it is already
// (what that costs: from how it was asked for; or, held things (A.way), from the fingers pointing ahead, or up at the mouth, if that's nearer)
function stray(A, a) { a = wrap(a); const k = a * a; if (!A.way) return A.fx * k;
  // (and what's held kept out of their belly: it's that far past the palm, the fingers' way)
  const x = (A.Sx + p0 - mx * 0.13) / (0.25 * A.size), z = (A.Sz + p2 - mz * 0.13) / (0.26 * A.size), d = p1 - my * 0.13 < 0 ? max(0, 1 - sqrt(x * x + z * z)) : 0;
  return A.fx * (min(k, 0.15 + 1.2 * (1 + mx * A.rd[0] + my * A.rd[1] + mz * A.rd[2])) + 6 * d); }
function turned(A, ph, a, c0_) { spin(A, a); if (held) { place(A); reach(A); } easy = 0.1; const c = cost(A, ph) + stray(A, c0_ + a); easy = 0; return c; }
function aim(A, a, free) { if (!free) return; spin(A, a); if (held) { place(A); reach(A); } }
function round(A, ph, c0_, m, from) { let b = from, k = turned(A, ph, b, c0_);
  for (let t = min(m, 0.3); t > 0.02; t *= 0.5) { const c1 = turned(A, ph, b + t, c0_), c2 = turned(A, ph, b - t, c0_); if (c1 < k && c1 <= c2) { k = c1; b += t; } else if (c2 < k) { k = c2; b -= t; } }
  b = clamp(b, -m, m); aim(A, b, true); return b; }
// looked for right round, the hand's turn and the elbow's together: into goC and goP (and best, how wrong it still is there)
let goC = 0, goP = 0;
function wide(A, c0_, free) { let b = 1e9; for (let i = 0; i < (free ? 12 : 1); i++) { const a = wrap(i * TAU / 12); aim(A, a, free); const away = free ? stray(A, c0_ + a) : 0; for (let j = 0; j < 14; j++) { const p = wrap(j * TAU / 14), c = cost(A, p) + away; if (c < b) { b = c; goC = a; goP = p; } } } best = b; }
// the hand turned with its forearm, from the way that ran (a) to the way it does now: all of it, less what's been asked of the hand
function follow(a0, a1, a2, k) { let x = a1 * fz - a2 * fy, y = a2 * fx - a0 * fz, z = a0 * fy - a1 * fx; const l = sqrt(x * x + y * y + z * z); if (l < 1e-5) return; about(x / l, y / l, z / l, atan2(l, a0 * fx + a1 * fy + a2 * fz) * (1 - k));
  spun(nx, ny, nz); nx = c0; ny = c1; nz = c2; spun(mx, my, mz); mx = c0; my = c1; mz = c2; spun(ox, oy, oz); ox = c0; oy = c1; oz = c2; }
// (the line from shoulder to wrist for an elbow bent B: how long, and how far off it the elbow is)
function span(A, B) { D = sqrt(max(1e-6, A.L1 * A.L1 + A.L2 * A.L2 + 2 * A.L1 * A.L2 * cos(B))); ca = clamp((A.L1 * A.L1 + D * D - A.L2 * A.L2) / (2 * A.L1 * D), -1, 1); sa = sqrt(1 - ca * ca); wx = sx * D; wy = sy * D; wz = sz * D; }
// which side of the line from shoulder to wrist the elbow's on: where it is (e), or, for a straight arm, away from the way it faces (l), g of it
function side(g) { let k = e0 * sx + e1 * sy + e2 * sz; px = e0 - k * sx; py = e1 - k * sy; pz = e2 - k * sz; k = l0 * sx + l1 * sy + l2 * sz; px -= g * (l0 - k * sx); py -= g * (l1 - k * sy); pz -= g * (l2 - k * sz);
  k = sqrt(px * px + py * py + pz * pz); if (k < 1e-5) { k = l0 * sx + l1 * sy + l2 * sz; px = k * sx - l0; py = k * sy - l1; pz = k * sz - l2; k = max(1e-6, sqrt(px * px + py * py + pz * pz)); } px /= k; py /= k; pz /= k; bx = sy * pz - sz * py; by = sz * px - sx * pz; bz = sx * py - sy * px; }
// v brought round by the shortest turn from a to b, square to b: c0, c1, c2
let c0 = 0, c1 = 0, c2 = 0;
function carry(a0, a1, a2, b0, b1, b2, v0, v1, v2) { const d = a0 * b0 + a1 * b1 + a2 * b2, k = (v0 * b0 + v1 * b1 + v2 * b2) / max(1e-3, 1 + d); c0 = v0 - k * (a0 + b0); c1 = v1 - k * (a1 + b1); c2 = v2 - k * (a2 + b2);
  const g = c0 * b0 + c1 * b1 + c2 * b2; c0 -= g * b0; c1 -= g * b1; c2 -= g * b2; const l = 1 / max(1e-6, sqrt(c0 * c0 + c1 * c1 + c2 * c2)); c0 *= l; c1 *= l; c2 *= l; }
// (cx, cy, cz) turned a about the upper arm: into c0, c1, c2
function turn(a) { const c = cos(a), s = sin(a); c0 = c * cx + s * (uy * cz - uz * cy); c1 = c * cy + s * (uz * cx - ux * cz); c2 = c * cz + s * (ux * cy - uy * cx); }
export const MATHS = { mul, mulInv, invMul, flip };

// ================================================================ ON A BODY (js/ragdoll.js sync: after everything's posed it)
// How each person was made: which way the middle of their upper arm and forearm runs in their model, degrees ahead of
// straight out (their own skin cut across from joint to joint: tools/studio/everybody.py skinline). Some people's elbow
// joints are 3 or 4 cm off it, so the joints alone would call a straight arm bent. `python3 tools/studio/armlines.py`
export const LINES = { aidan: [-0.5, 3.4], aidanw: [2.2, 15.3], alfie: [7.3, 20.8], ben: [-3.1, 4.8], chloe: [-0.7, 6.7], connor: [-5.4, -2.2], dylan: [2.5, 12.2], ethan: [-4.5, 13.2], harry: [-8.9, 2.5], ian: [-2.8, -5.5], joe: [-0.9, 10.7], lewis: [1, 10.1], noah: [-5.5, -2.5], oliver: [-2.7, -0.5], ronnie: [-7, -12.5], tommy: [3.8, 1.8] };
export const ARMS = { on: true };      // (off: the tests' "before")
const quat = (o, i, a) => { o[i] = a.x; o[i + 1] = a.y; o[i + 2] = a.z; o[i + 3] = a.w; };
const T = new Float64Array(16), P3 = new Float64Array(3);
// (made once a body, when its hands are known)
function armOf(rag, S) {
  const n = 'lArm' + S, D = rag.digits && rag.digits[n], F = D && D.h && D.h.frame, ax = rag.handAxes && rag.handAxes[n]; if (!F || !ax) return null;
  const q = S === 'L' ? 1 : -1, U = rag.parts['uArm' + S].def, L = rag.parts[n].def, C = rag.parts.chest.def, ln = LINES[rag.modelKey] || [0, 0], ju = [L.a.x - U.a.x, L.a.y - U.a.y, L.a.z - U.a.z], jf = [ax.wrist.x - L.a.x, ax.wrist.y - L.a.y, ax.wrist.z - L.a.z], own = LINES[rag.modelKey];
  const to = (v, d) => { const y = v[1], z = own ? abs(v[0]) * Math.tan(d * DEG) : v[2], x = q * abs(v[0]), l = Math.hypot(x, y, z), w = 1 + q * x / l, o = [0, -q * z / l, q * y / l, w], k = Math.hypot(...o); return o.map(c => c / k); };      // (from straight out to `v`, the shortest turn)
  const h = [0, 0, q * Math.SQRT1_2, Math.SQRT1_2], al = Math.hypot(...F.along), a = F.along.map(c => c / al), pd = F.palm[0] * a[0] + F.palm[1] * a[1] + F.palm[2] * a[2]; let pm = F.palm.map((c, i) => c - pd * a[i]); const pl = Math.hypot(...pm); pm = pm.map(c => c / pl);
  const x = a.map(c => c * q), y = pm.map(c => -c), z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], KU = [0, 0, 0, 0], KF = [0, 0, 0, 0], KN = [0, 0, 0, 0], CN = [0, 0, 0, 0];
  fromCols(CN, 0, ...x, ...y, ...z); mul(KU, 0, to(ju, ln[0]), 0, h, 0); mul(KF, 0, to(jf, ln[1]), 0, h, 0); mul(KN, 0, CN, 0, h, 0);
  const back = (K, v) => { const o = [0, 0, 0]; turnBy(o, -K[0], -K[1], -K[2], K[3], v[0], v[1], v[2]); return q > 0 ? o : [-o[0], o[1], o[2]]; }, u = back(KU, ju), f = back(KF, jf), hc = rag.handC[n];
  if (q < 0) { flip(KU, 0); flip(KF, 0); flip(KN, 0); }
  const A = makeArm({ side: S, L1: Math.hypot(...ju), L2: Math.hypot(...jf), zu: atan2(u[2], -u[1]), zf: atan2(f[2], -f[1]), KU, KF, KN, P: back(q < 0 ? [KN[0], -KN[1], -KN[2], KN[3]] : KN, [hc.x - ax.wrist.x, hc.y - ax.wrist.y, hc.z - ax.wrist.z]), Sx: q * U.a.x, Sy: U.a.y, Sz: U.a.z - C.center.z, size: rag.height / 1.68 });
  // (where it's put: u, f the bones' own places in the body's lists; the hand's turn and its wrist's place, in the world)
  return Object.assign(A, { n, iu: rag.list.indexOf(rag.parts['uArm' + S]), il: rag.list.indexOf(rag.parts[n]), U, L, wr: ax.wrist, D, right: q < 0, live: false, at: -9, qh: new Float64Array(4), q0: new Float64Array(4), pw: new Float64Array(3), p0: new Float64Array(3) }); }
// v turned by a quaternion, into o
function turnBy(o, x, y, z, w, a, b, c) { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; }
// A hand told where to be and which way to face, in the world (a gun's grip: js/tphold.js), for this picture: its fingers'
// way (a), its palm's facing (p), where the middle of its palm goes (at), and the line it may turn about (n) if that suits
// the arm better, at what cost (fx; under 0: it may not). w: how much, 0 to 1
export function askHand(rag, name, w, a, p, at, n, fx) { const hp = rag.handPose && rag.handPose[name]; if (!hp) return; const o = hp.to || (hp.to = new Float64Array(14)); hp.toF = rag.frameNo || 0;
  o[0] = a.x; o[1] = a.y; o[2] = a.z; o[3] = p.x; o[4] = p.y; o[5] = p.z; o[6] = at.x; o[7] = at.y; o[8] = at.z; o[9] = n.x; o[10] = n.y; o[11] = n.z; o[12] = fx; o[13] = w; }
// an arm as it's been posed, read off its bones: into A (T starts with the chest's turn). How much its hand's asked to face as it does; A.hold: it's got hold of something
function readArm(rag, A, hp, fr) {
  const bu = rag.bones[A.iu], bl = rag.bones[A.il], b = rag.parts[A.n].body, q = A.q, m = A.right ? -1 : 1, P = A.P, Po = A.Po;
  // (each bone's turn in the chest's frame, the hand's from the forearm it was posed on: a right arm's seen in a mirror)
  quat(T, 4, bu.quaternion); invMul(T, 8, T, 0, T, 4); if (A.right) flip(T, 8); mul(q, 0, T, 8, A.KU, 0);
  quat(T, 4, bl.quaternion); invMul(T, 8, T, 0, T, 4); if (A.right) flip(T, 8); mul(q, 4, T, 8, A.KF, 0);
  quat(T, 4, b.quaternion); quat(T, 12, hp.q); mul(A.q0, 0, T, 4, T, 12); invMul(T, 8, T, 0, A.q0, 0); if (A.right) flip(T, 8); mul(q, 8, T, 8, A.KN, 0);
  A.fx = -1; A.gw = 0; A.way = false; Po[0] = P[0]; Po[1] = P[1]; Po[2] = P[2];
  if (fr - hp.toF <= 1) { const o = hp.to, w = o[13], c0 = -T[0], c1 = -T[1], c2 = -T[2], c3 = T[3], f = A.fa, g = A.G, k = rag.rig.centre[A.iu]; if (!(w > 0)) return 0;
    turnBy(f, c0, c1, c2, c3, o[0], o[1], o[2]); const a0 = m * f[0], a1 = f[1], a2 = f[2]; turnBy(f, c0, c1, c2, c3, o[3], o[4], o[5]); const n0 = m * f[0], n1 = f[1], n2 = f[2];
    fromCols(T, 8, -n0, -n1, -n2, -a0, -a1, -a2, n1 * a2 - n2 * a1, n2 * a0 - n0 * a2, n0 * a1 - n1 * a0);
    { const s = q[8] * T[8] + q[9] * T[9] + q[10] * T[10] + q[11] * T[11] < 0 ? -w : w; let l = 0; for (let i = 8; i < 12; i++) { q[i] = q[i] * (1 - w) + T[i] * s; l += q[i] * q[i]; } l = 1 / sqrt(l); for (let i = 8; i < 12; i++) q[i] *= l; }
    turnBy(P3, bu.quaternion.x, bu.quaternion.y, bu.quaternion.z, bu.quaternion.w, A.U.a.x - k.x, A.U.a.y - k.y, A.U.a.z - k.z); turnBy(g, c0, c1, c2, c3, o[6] - bu.position.x - P3[0], o[7] - bu.position.y - P3[1], o[8] - bu.position.z - P3[2]); g[0] *= m;
    turnBy(f, c0, c1, c2, c3, o[9], o[10], o[11]); f[0] *= m; A.fx = o[12]; A.way = false; A.gw = w; A.hold = true; return w; }
  const w = hp.askF === fr ? hp.askW : 0, h = rag.holds && rag.holds[A.n]; A.hold = w > 0 || !!(h && !h.out);
  if (w > 0 && hp.freeF === fr) { const o = hp.free, K = A.KN; turnBy(P3, -K[0], -m * K[1], -m * K[2], K[3], o[0], o[1], o[2]); turnBy(A.fa, q[8], q[9], q[10], q[11], m * P3[0], P3[1], P3[2]); A.fx = o[3]; A.way = o[4] >= 0; const t = max(0, o[4]), g = 1 / sqrt((1 - t) * (1 - t) + t * t); A.rd[0] = 0; A.rd[1] = t * g; A.rd[2] = (1 - t) * g; }
  return w; }
export function armInput(rag, S) { const J = rag.arms2 || (rag.arms2 = { L: null, R: null }); let A = J[S]; if (!A || A.D !== rag.digits[A.n]) A = J[S] = armOf(rag, S); quat(T, 0, rag.bones[rag.list.indexOf(rag.parts.chest)].quaternion); return { A, w: readArm(rag, A, rag.handPose[A.n], rag.frameNo || 0) }; }      // (for tools/studio)
// both arms of a body, the parts' bones placed and the hands about to go on them. The bodies (the physics, what's hit) stay as they were posed
export function armsWithin(rag) {
  if (!ARMS.on || rag.fp || !rag.digits || !rag.handPose || !rag.rig) return; const J = rag.arms2 || (rag.arms2 = { L: null, R: null }), fr = rag.frameNo || 0, dt = max(0, rag.lastDt || 0);
  const ch = rag.bones[rag.list.indexOf(rag.parts.chest)].quaternion, ctr = rag.rig.centre; quat(T, 0, ch);
  for (let k = 0; k < 2; k++) { const S = k ? 'R' : 'L'; let A = J[S]; if (!A || A.D !== rag.digits[A.n]) A = J[S] = armOf(rag, S); if (!A) continue;
    const hp = rag.handPose[A.n]; A.live = false; if (rag.partHide && (rag.partHide[A.n] || rag.partHide[k ? 'uArmR' : 'uArmL'])) continue;
    if (fr - A.at > 3 || fr < A.at) A.fresh = true; const again = fr === A.at; A.at = fr;
    const bu = rag.bones[A.iu], bl = rag.bones[A.il], b = rag.parts[A.n].body, bq = b.quaternion, q = A.q, w = readArm(rag, A, hp, fr);
    if (!solveArm(A, w, A.hold, again ? 0 : dt)) continue;
    // back onto the bones: the shoulder where it was, the elbow and wrist moved by dE and dW
    const m = A.right ? -1 : 1, c1 = ctr[A.iu], c2 = ctr[A.il];
    turnBy(P3, bu.quaternion.x, bu.quaternion.y, bu.quaternion.z, bu.quaternion.w, A.U.a.x - c1.x, A.U.a.y - c1.y, A.U.a.z - c1.z); const s0 = bu.position.x + P3[0], s1 = bu.position.y + P3[1], s2 = bu.position.z + P3[2];
    turnBy(P3, bl.quaternion.x, bl.quaternion.y, bl.quaternion.z, bl.quaternion.w, A.L.a.x - c2.x, A.L.a.y - c2.y, A.L.a.z - c2.z); let e0 = bl.position.x + P3[0], e1 = bl.position.y + P3[1], e2 = bl.position.z + P3[2];
    turnBy(P3, bq.x, bq.y, bq.z, bq.w, A.wr.x - A.L.center.x, A.wr.y - A.L.center.y, A.wr.z - A.L.center.z); const w0 = A.p0[0] = b.position.x + P3[0], w1 = A.p0[1] = b.position.y + P3[1], w2 = A.p0[2] = b.position.z + P3[2];
    turnBy(P3, ch.x, ch.y, ch.z, ch.w, m * A.dE[0], A.dE[1], A.dE[2]); e0 += P3[0]; e1 += P3[1]; e2 += P3[2]; turnBy(P3, ch.x, ch.y, ch.z, ch.w, m * A.dW[0], A.dW[1], A.dW[2]); A.pw[0] = w0 + P3[0]; A.pw[1] = w1 + P3[1]; A.pw[2] = w2 + P3[2];
    mulInv(T, 8, q, 0, A.KU, 0); if (A.right) flip(T, 8); mul(T, 4, T, 0, T, 8); bu.quaternion.set(T[4], T[5], T[6], T[7]); turnBy(P3, T[4], T[5], T[6], T[7], A.U.a.x - c1.x, A.U.a.y - c1.y, A.U.a.z - c1.z); bu.position.set(s0 - P3[0], s1 - P3[1], s2 - P3[2]);
    mulInv(T, 8, q, 4, A.KF, 0); if (A.right) flip(T, 8); mul(T, 4, T, 0, T, 8); bl.quaternion.set(T[4], T[5], T[6], T[7]); turnBy(P3, T[4], T[5], T[6], T[7], A.L.a.x - c2.x, A.L.a.y - c2.y, A.L.a.z - c2.z); bl.position.set(e0 - P3[0], e1 - P3[1], e2 - P3[2]);
    mulInv(T, 8, q, 8, A.KN, 0); if (A.right) flip(T, 8); mul(A.qh, 0, T, 0, T, 8); A.live = true; } }
// where a hand really is, for anything put in it or by it (js/anatomy.js handPoint, handQuat; js/ragdoll.js grip, sync): the
// arm whose hand this pass moved, or null when it's where it was posed
export function armLive(rag, name) { const J = rag.arms2, A = J && (name === 'lArmL' ? J.L : name === 'lArmR' ? J.R : null); return A && A.live ? A : null; }
export function armsPosing(rag) { const J = rag.arms2; if (J) { if (J.L) J.L.live = false; if (J.R) J.R.live = false; } }      // (being posed again: where it was drawn's no longer where it is)
