// HOW AN ARM GETS FROM ONE PLACE TO ANOTHER (the owner, 1 January 2027, of Ronnie's pint: "his arm flails around, this should not
// happen as we set the limits for moving and bending"). js/joints.js keeps every arm inside what an arm does at any ONE moment; it
// can't say how it got there. So a hand took the straight line from a hip to a mouth, through its own stomach; an elbow jumped from one
// good place to another; a pint went over on the way. This is the last thing done to an arm (js/joints.js armsWithin, ARMS.path), for
// everybody, whoever posed it:
//   1. TO THE MOUTH (a bite, a sip: js/rig.js ClipLayer's 'eat'): where the hand's to be is worked out once, for this person and what
//      they're holding, as anybody would have it: the elbow on its own side and below the shoulder, the wrist easy, the rim at their
//      lips. Then the arm turns from how it was to that at its joints, elbow and shoulder together, which takes the hand out in front
//      and up, never through anything. What's held stays upright till it's there, and is tipped about their lip
//   2. ANYTHING ELSE that puts an arm somewhere else faster than an arm goes (an emote cut short, a gun drawn, a throw): from where it was
//      drawn it catches up, slow at both ends, no joint faster than FAST. One that isn't late is left exactly as it was
//   3. NEVER IN THEIR OWN BODY: whatever the first two, a movement, a gun or another player's phone ask for, an arm and what's held are
//      brought out of their own chest, stomach, hips and head by as little as it takes. This is the last word
// Numbers in lists, nothing made each picture, as in js/joints.js. tests/armpath.test.mjs.
import { ARMS, KIT } from './joints.js';
import { biteOf, heldEnds } from './grips.js';
import { NOD } from './rig.js';      // (how far a head goes down to a glass, and as it's tipped)
const { N, M9, Q, V, mul, invMul, fromCols, swing, shoulder, hand, rollFore, clear, turnBy, LIM } = KIT, DEG = Math.PI / 180, { abs, sqrt, sin, cos, acos, atan2, min, max, PI } = Math, F64 = (n) => new Float64Array(n), up2 = (x) => (x > 0 ? x * x : 0), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// ---------------------------------------------------------------- three numbers and four numbers in lists
const T3 = F64(3), T4 = F64(4), U4 = F64(4), W4 = F64(4), C4 = F64(4), U3 = F64(3);
function rot(q, i, v, o) { const x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3], a = v[0], b = v[1], c = v[2], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; }
function norm(o) { const l = 1 / (sqrt(o[0] * o[0] + o[1] * o[1] + o[2] * o[2]) || 1); o[0] *= l; o[1] *= l; o[2] *= l; }
// the shortest turn from way a to way b, k of it
function arc(a, b, k, o) { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0], s = sqrt(x * x + y * y + z * z); if (s < 1e-7) { o[0] = o[1] = o[2] = 0; o[3] = 1; return; } const t = atan2(s, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * k / 2, g = sin(t) / s; o[0] = x * g; o[1] = y * g; o[2] = z * g; o[3] = cos(t); }
function slerp(a, i, b, j, k, o, n) { let d = a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2] + a[i + 3] * b[j + 3], g = 1; if (d < 0) { d = -d; g = -1; } let p = 1 - k, q = k; if (d < 0.9999) { const t = acos(d), s = sin(t); p = sin(p * t) / s; q = sin(k * t) / s; } q *= g;
  const x = a[i] * p + b[j] * q, y = a[i + 1] * p + b[j + 1] * q, z = a[i + 2] * p + b[j + 2] * q, w = a[i + 3] * p + b[j + 3] * q, l = 1 / sqrt(x * x + y * y + z * z + w * w); o[n] = x * l; o[n + 1] = y * l; o[n + 2] = z * l; o[n + 3] = w * l; }

// ---------------------------------------------------------------- an arm as its joints have it: J, 12 numbers, a way and how far for each joint: the
// shoulder's (0), the elbow's bend (3), the forearm's own roll (6), the hand's on the forearm (9). Halfway between two of these is halfway at every
// joint: the elbow stays a hinge. The shoulder's is how far the upper arm points from OUT, in front and out to its own side, and how far it's
// rolled: the middle of everywhere a shoulder goes, so the straight line from any of it to any other (hanging to over their head) goes up the
// front on its own side, never behind their neck or across to the other arm
const DOWN = F64(3), OUT = F64(3); DOWN[1] = -1; OUT[0] = 0.6; OUT[2] = 0.8;
const fore = (A, o) => { o[0] = 0; o[1] = -A.cf; o[2] = A.sf; }, upper = (A, o) => { o[0] = 0; o[1] = -A.cu; o[2] = A.su; };
function log(q, i, o, n) { const g = q[i + 3] < 0 ? -1 : 1, x = q[i], y = q[i + 1], z = q[i + 2], s = sqrt(x * x + y * y + z * z), k = s < 1e-8 ? 2 * g : g * 2 * atan2(s, q[i + 3] * g) / s; o[n] = x * k; o[n + 1] = y * k; o[n + 2] = z * k; }
function exp(x, y, z, o) { const t = sqrt(x * x + y * y + z * z), g = t < 1e-8 ? 0.5 : sin(t / 2) / t; o[0] = x * g; o[1] = y * g; o[2] = z * g; o[3] = cos(t / 2); }
// (the middle of it: pointing OUT, the forearm up and in across the chest: as far as there is from how a shoulder never rolls, wherever it points)
function middle(A) { upper(A, U3); arc(U3, OUT, 1, U4); const h = sin(PI / 8); W4[0] = 0; W4[1] = U3[1] * h; W4[2] = U3[2] * h; W4[3] = cos(PI / 8); mul(C4, 0, U4, 0, W4, 0); }
function toJoints(A, q, J) { middle(A); rot(q, 0, U3, T3); arc(OUT, T3, 1, W4); log(W4, 0, J, 0); mul(U4, 0, W4, 0, C4, 0); invMul(W4, 0, U4, 0, q, 0); const g = W4[3] < 0 ? -1 : 1, t = 2 * atan2(g * (W4[1] * U3[1] + W4[2] * U3[2]), g * W4[3]); J[0] += OUT[0] * t; J[1] += OUT[1] * t; J[2] += OUT[2] * t;
  invMul(U4, 0, q, 0, q, 4); fore(A, T3); rot(U4, 0, T3, T3); arc(DOWN, T3, 1, W4); log(W4, 0, J, 3); invMul(C4, 0, W4, 0, U4, 0); log(C4, 0, J, 6); invMul(W4, 0, q, 4, q, 8); log(W4, 0, J, 9); }
function fromJoints(A, J, q) { middle(A); const t = J[0] * OUT[0] + J[1] * OUT[1] + J[2] * OUT[2]; exp(J[0] - OUT[0] * t, J[1] - OUT[1] * t, J[2] - OUT[2] * t, W4); mul(U4, 0, W4, 0, C4, 0); exp(0, U3[1] * t, U3[2] * t, W4); mul(q, 0, U4, 0, W4, 0);
  exp(J[3], J[4], J[5], W4); mul(U4, 0, q, 0, W4, 0); exp(J[6], J[7], J[8], W4); mul(q, 4, U4, 0, W4, 0); exp(J[9], J[10], J[11], W4); mul(q, 8, q, 4, W4, 0); }
function between(a, b, k, o) { for (let i = 0; i < 12; i++) o[i] = a[i] + (b[i] - a[i]) * k; }
// (where its elbow and its wrist are from the shoulder)
function ends(A, q, e, w) { upper(A, T3); rot(q, 0, T3, e); fore(A, T3); rot(q, 4, T3, w); for (let i = 0; i < 3; i++) { e[i] *= A.L1; w[i] = e[i] + w[i] * A.L2; } }

// ================================================================ 1. TO THE MOUTH
// Everything here is in the chest's own frame, from the shoulder, a right arm seen in a mirror (js/joints.js armOf): x out to its own side, y up, z ahead
const OVER = 1 / (6 * DEG * DEG), MOUTH = { side: [-0.4, 0, 0.3], top: 42, sip: 0.45, met: 0.55, in: [0.55, 0, 1.3, -0.5], low: 14 };      // (side: how much of a glass's bottom goes out to the hand's own side as it's tipped, to so much ahead: whichever has the elbow lower; low: what an elbow up level with the shoulder costs, next to one hanging well under it; top: degrees a kebab's tipped; sip: how much of what a drink tips at most (grips.js) a sip takes; met: how much of that as it gets to their lips; in: how much from their own side food comes in: the first if it's easy enough)
const S2 = F64(2), Up = F64(3), Fw = F64(3), Lip = F64(3), Lip0 = F64(3), Neck = F64(3), Ax = F64(3), At = F64(3), Hq = F64(4), Pq = F64(12), Je = F64(12), E0 = F64(3), W0 = F64(3), B3 = F64(3), D3 = F64(3);
const NONE = { kind: 4, rim: 0, R: 0, most: 0, up: null, bite: null, end: null };
const KQ = F64(12);
const fresh = () => ({ J: F64(12), M: F64(12), T: F64(12), T0: F64(12), D: F64(12), x: F64(12), v: F64(12), R: F64(12), dR: F64(12), rv: F64(8), sp: F64(4), o: F64(12), wp: 0, jt: 0, out: 0, hk: 0, gap: 99, met: 0, stuck: 0, round: 0, bad: 0, as: false, E: F64(3), W: F64(3), tried: false, ease: 1, lean: 0, anew: 0, kept: false, keep: null, keep1: null, late: false, seen: -9, going: false, B: null, ax: F64(3), mp: F64(3), bd: F64(3), A: F64(3), H: F64(4), p0: 0, p1: 0, kind: 4, rim: 0, tip: 0, side: 0, lip: null, hands: null, palm: F64(3), knee: F64(3), heldB: null, three: F64(9) });
// (a way or a point from the hand's own frame, as it was made, to the one these sums use; and from the world to the chest's)
function inHand(A, v, o) { const K = A.KN, m = A.right ? -1 : 1; N.g0 = -K[0]; N.g1 = -m * K[1]; N.g2 = -m * K[2]; N.g3 = K[3]; N.g4 = v.x; N.g5 = v.y; N.g6 = v.z; turnBy(o); o[0] *= m; }
function inChest(A, c, o) { N.g0 = -c.x; N.g1 = -c.y; N.g2 = -c.z; N.g3 = c.w; turnBy(o); if (A.right) o[0] = -o[0]; }
// where their lips are: where they meet, on the front of the face (every rigged face's lips have bones of their own, as they were made), carried by the head
function lipsOf(rag) { const nm = rag.rig.names, f = rag.rig.skin, h = rag.parts.head, k = rag.height / 1.68, L = { x: 0, y: -0.09 * k, z: 0.12 * k, i: rag.list.indexOf(h) }, c = rag.rig.centre[L.i]; if (!f) return L; let n = 0, y = 0, z = -9; nm.forEach((b, i) => { if (i >= f.ND && /^lip_(upper|lower)_01/.test(b)) { const j = (i - f.ND) * 3; n++; y += f.head[j + 1]; z = max(z, f.head[j + 2]); } }); if (n) { L.y = y / n - c.y; L.z = z - c.z; } return L; }
// (their lips once the head's nodded `a` further forward than it is now)
function nodded(a) { const c = cos(a), n = sin(a), u = -(Neck[0] * Up[0] + Neck[1] * Up[1] + Neck[2] * Up[2]), f = -(Neck[0] * Fw[0] + Neck[1] * Fw[1] + Neck[2] * Fw[2]), du = u * c - f * n - u, df = f * c + u * n - f; for (let i = 0; i < 3; i++) Lip[i] = Lip0[i] + Up[i] * du + Fw[i] * df; }
function places(rag, A, P) { const ch = rag.bones[rag.list.indexOf(rag.parts.chest)].quaternion, L = P.lip || (P.lip = lipsOf(rag)), hb = rag.bones[L.i], bu = rag.bones[A.iu], k = rag.rig.centre[A.iu], yaw = rag.yaw + (rag.frameNo - rag.spunF < 2 ? rag.spun : 0);
  N.g4 = 0; N.g5 = 1; N.g6 = 0; inChest(A, ch, Up); N.g4 = sin(yaw); N.g5 = 0; N.g6 = cos(yaw); inChest(A, ch, Fw);
  const h = hb.quaternion, b = bu.quaternion; N.g0 = h.x; N.g1 = h.y; N.g2 = h.z; N.g3 = h.w; N.g4 = L.x; N.g5 = L.y; N.g6 = L.z; turnBy(B3); N.g0 = b.x; N.g1 = b.y; N.g2 = b.z; N.g3 = b.w; N.g4 = A.up.a.x - k.x; N.g5 = A.up.a.y - k.y; N.g6 = A.up.a.z - k.z; turnBy(D3);
  N.g4 = hb.position.x + B3[0] - bu.position.x - D3[0]; N.g5 = hb.position.y + B3[1] - bu.position.y - D3[1]; N.g6 = hb.position.z + B3[2] - bu.position.z - D3[2]; inChest(A, ch, Lip);
  const p = h && rag.parts.head.def.a, g = rag.rig.centre[L.i]; N.g0 = h.x; N.g1 = h.y; N.g2 = h.z; N.g3 = h.w; N.g4 = p.x - g.x - L.x; N.g5 = p.y - g.y - L.y; N.g6 = p.z - g.z - L.z; turnBy(B3); N.g4 = B3[0]; N.g5 = B3[1]; N.g6 = B3[2]; inChest(A, ch, Neck); }      // (Neck: what the head nods about, from the lips)
// for what's held tipped `t` of the way: the way its own line (P.ax) is to point (Ax), and where its rim's middle or its bitten end goes (At)
function goal(P, t) { const o0 = Up[1] * Fw[2] - Up[2] * Fw[1], o1 = Up[2] * Fw[0] - Up[0] * Fw[2], o2 = Up[0] * Fw[1] - Up[1] * Fw[0], s = o0 < 0 ? -1 : 1, K = P.kind;      // (o: out to its own side)
  const ahead = (k, v) => { const l = 1 / sqrt(1 + k * k); for (let i = 0; i < 3; i++) v[i] = (Fw[i] + s * k * (i === 0 ? o0 : i === 1 ? o1 : o2)) * l; };
  if (K < 2) { ahead(P.side, B3); const a = P.tip * (MOUTH.met + (1 - MOUTH.met) * t), c = cos(a), n = sin(a); for (let i = 0; i < 3; i++) { Ax[i] = Up[i] * c - B3[i] * n; At[i] = Lip[i] + P.rim * (B3[i] * c + Up[i] * n); } }
  else if (K === 2) { ahead(0.9, B3); for (let i = 0; i < 3; i++) { Ax[i] = Up[i]; At[i] = Lip[i] + P.rim * B3[i]; } }
  else { ahead(P.side, B3); const u = K === 4 ? 0.45 : 0.2; for (let i = 0; i < 3; i++) { Ax[i] = Up[i] * u - B3[i]; At[i] = Lip[i]; } norm(Ax); } }
// the hand with what it holds the way `goal` last had it pointing, turned `chi` about that, and leaned to one side for level food a wrist would have to go
// too far for (P.lean): kept (P.H, P.A). `taken`: that hand with it pointing another way now (the shortest turn from there), into Hq
function based(P, chi) { arc(P.ax, Ax, 1, Hq); const s = sin(chi / 2), l = P.lean / 2; T4[0] = Ax[0] * s; T4[1] = Ax[1] * s; T4[2] = Ax[2] * s; T4[3] = cos(chi / 2); mul(Hq, 0, T4, 0, Hq, 0); T4[0] = sin(l); T4[1] = T4[2] = 0; T4[3] = cos(l); mul(P.H, 0, Hq, 0, T4, 0); P.A[0] = Ax[0]; P.A[1] = Ax[1]; P.A[2] = Ax[2]; }
function taken(P) { arc(P.A, Ax, 1, T4); mul(Hq, 0, T4, 0, P.H, 0); }
function handAxes() { const q = Hq, a = q[0], b = q[1], c = q[2], w = q[3]; N.nx = 1 - 2 * (b * b + c * c); N.ny = 2 * (a * b + w * c); N.nz = 2 * (a * c - w * b); N.mx = 2 * (a * b - w * c); N.my = 1 - 2 * (a * a + c * c); N.mz = 2 * (b * c + w * a); N.ox = 2 * (a * c + w * b); N.oy = 2 * (b * c - w * a); N.oz = 1 - 2 * (a * a + b * b); }
// that hand with its end at At, the elbow `ph` round from straight down: the arm into N, as js/joints.js has it. How wrong that is, into N.c
function reach(A, P, ph) { rot(Hq, 0, P.mp, B3); let x = At[0] - B3[0], y = At[1] - B3[1], z = At[2] - B3[2]; const D = sqrt(x * x + y * y + z * z), lo = A.dn, hi = A.L1 + A.L2 - 0.01, d = clamp(D, lo, hi), L1 = A.L1, L2 = A.L2; x /= D; y /= D; z /= D;
  N.sx = x; N.sy = y; N.sz = z; N.D = d; N.wx = x * d; N.wy = y * d; N.wz = z * d; N.ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1); N.sa = sqrt(1 - N.ca * N.ca);
  let p0 = 0.35, p1 = -1, p2 = -0.15; const g = p0 * x + p1 * y + p2 * z; p0 -= g * x; p1 -= g * y; p2 -= g * z; const l = 1 / max(1e-5, sqrt(p0 * p0 + p1 * p1 + p2 * p2)); N.px = p0 * l; N.py = p1 * l; N.pz = p2 * l; N.bx = y * N.pz - z * N.py; N.by = z * N.px - x * N.pz; N.bz = x * N.py - y * N.px;
  N.at = ph; swing(A); shoulder(A); handAxes(); hand(A, 2);
  // (a sixth of a point for a degree past a limit, squared; the elbow under the shoulder, as low as the rest of the arm lets it go, and on its own side; then what's easy on a wrist)
  const ex = L1 * N.ux, ey = L1 * N.uy, ez = L1 * N.uz, k = A.size; let r = 4000 * up2(D - hi) + 4000 * up2(lo - D) + OVER * (up2(N.eDir + 3 * DEG) + up2(N.eRoll + 4 * DEG) + up2(abs(N.ro) - A.fore + 4 * DEG) + up2(N.bd - (LIM.fwd - 6) * DEG) + up2(-N.bd - (LIM.back - 6) * DEG) + up2(N.sd - (LIM.thumb - P.ease) * DEG) + up2(-N.sd - (LIM.little - P.ease) * DEG));
  r += 3000 * (up2(ey / k + 0.02) + up2(-0.03 - ex / k)) + MOUTH.low * up2(N.uy + 0.7) + 20 * up2(ex / k - 0.12) + 8 * up2(-ez / k) + 0.8 * up2(abs(N.ro) - 40 * DEG) + 0.9 * up2(abs(N.bd) - 20 * DEG) + 1.5 * up2(abs(N.sd) - 12 * DEG);
  N.g0 = 0.55 * (ex + N.wx); N.g1 = 0.55 * (ey + N.wy); N.g2 = 0.55 * (ez + N.wz); clear(A); r += 3 * up2(1.35 - N.r); N.g0 = ex; N.g1 = ey; N.g2 = ez; clear(A); r += 3 * up2(1.1 - N.r);      // (and out of their own body)
  { const u = N.wx - Lip[0], v = N.wy - Lip[1], t = N.wz - Lip[2]; r += 160 * up2(0.07 * k - sqrt(u * u + v * v + t * t)) + 30 * up2(0.02 * k - (u * Fw[0] + v * Fw[1] + t * Fw[2])); }      // (nor a wrist across their face)
  N.c = r; }
// the arm in N written down as its three turns
function write(A, q) { const ux = N.ux, uy = N.uy, uz = N.uz, cx = N.cx, cy = N.cy, cz = N.cz; M9[0] = cy * uz - cz * uy; M9[1] = cz * ux - cx * uz; M9[2] = cx * uy - cy * ux; M9[3] = A.su * cx - A.cu * ux; M9[4] = A.su * cy - A.cu * uy; M9[5] = A.su * cz - A.cu * uz; M9[6] = A.cu * cx + A.su * ux; M9[7] = A.cu * cy + A.su * uy; M9[8] = A.cu * cz + A.su * uz; fromCols(q, 0);
  N.g0 = N.ro - A.made; rollFore(A); M9[0] = V[0]; M9[1] = V[1]; M9[2] = V[2]; M9[3] = -V[3]; M9[4] = -V[4]; M9[5] = -V[5]; M9[6] = V[6]; M9[7] = V[7]; M9[8] = V[8]; fromCols(q, 4); q[8] = Hq[0]; q[9] = Hq[1]; q[10] = Hq[2]; q[11] = Hq[3]; }
// (what it's as if it's turned about its own line: the bitten end to them, for what's bitten at one end and level; nothing for a glass)
function faces(P) { if (P.kind !== 2 || P.rim > 0) return 0; rot(Hq, 0, P.bd, B3); const t = -(B3[0] * Fw[0] + B3[1] * Fw[1] + B3[2] * Fw[2]); return 1.2 * up2(0.8 - t); }
// how best to have it there, looked for once as it starts: every way round for what's held, every place for the elbow, upright at their lips and
// tipped, and the shoulder not having to go a long way round to it. Somebody whose mouth is a long way over their shoulder, for the arm they have, goes down to the glass more and tips it less
const a0 = F64(2), a1 = F64(2), got = F64(2), MORE = [[1.3, 1], [1.55, 1], [1.55, 0.7], [1.55, 0.45]];
function seek(A, P, now) { Lip0.set(Lip); P.lean = 0; const two = P.kind < 2 ? 2 : 1, tip = P.tip; let best = 1e9, chi = 0, p0 = 0, p1 = 0, nk = 1, tk = 1, ln = 0, sd = P.side = (two > 1 ? MOUTH.side : MOUTH.in)[0]; const look = (c, n, k) => { let sum = 2.5 * (n - 1) + 5 * (1 - k) + 45 * P.lean * P.lean; P.tip = tip * k; goal(P, 1); based(P, c); for (let t = 0; t < two; t++) { nodded(NOD[t] * n - now); goal(P, two === 1 ? 1 : t); taken(P); const f = faces(P); let b = 1e9; for (let a = a0[t]; a <= a1[t]; a += 8 * DEG) { reach(A, P, a); const v = N.c + f; if (v < b) { b = v; got[t] = a; } } sum += b * (t ? 1.2 : 1); if (sum >= best) return; if (!t) { reach(A, P, got[0]); write(A, Pq); toJoints(A, Pq, P.M); rolledAs(P.J, rollIn(P.M)); let d = 0; for (let i = 0; i < 3; i++) d += (P.M[i] - P.J[i]) * (P.M[i] - P.J[i]); sum += 2 * up2(sqrt(d) - 80 * DEG); if (sum >= best) return; } } best = sum; chi = c; p0 = got[0]; p1 = two > 1 ? got[1] : got[0]; nk = n; tk = k; ln = P.lean; sd = P.side; };
  a0.fill(-56 * DEG); a1.fill(72 * DEG); for (let i = 0; i < 24; i++) look(i * PI / 12 - PI, 1, 1); if (P.kind === 2 && best > 1.5) { for (let l = -30; l <= 30; l += 15) if (l) { P.lean = l * DEG; for (let i = 0; i < 24; i++) look(i * PI / 12 - PI, 1, 1); } P.lean = ln; } if (P.kind > 2 && best > 4) { for (let k = 1; k < 4; k++) { P.side = MOUTH.in[k]; for (let i = 0; i < 24; i++) look(i * PI / 12 - PI, 1, 1); } P.side = sd; } if (two > 1) { let c = chi; for (const m of MORE) for (let i = -2; i <= 2; i++) look(c + i * 12 * DEG, m[0], m[1]); for (let k = 1; k < 3; k++) { P.side = MOUTH.side[k]; c = chi; for (let i = -2; i <= 2; i++) look(c + i * 12 * DEG, nk, tk); } P.side = sd; }
  const c = chi; a0[0] = p0 - 8 * DEG; a1[0] = p0 + 9 * DEG; a0[1] = p1 - 8 * DEG; a1[1] = p1 + 9 * DEG; for (let i = -3; i <= 3; i++) if (i) look(c + i * 2.5 * DEG, nk, tk); P.lean = ln;
  P.side = sd; P.p0 = p0; P.p1 = p1; P.cost = best; P.tip = tip * tk; P.nk = nk; Lip.set(Lip0); goal(P, 1); based(P, chi); }
// (the shoulder's roll in J, whole turns added till it's the nearest to `t`: what's there and back is then never the long way round)
const rollIn = (J) => J[0] * OUT[0] + J[1] * OUT[1] + J[2] * OUT[2];
function rolledAs(J, t) { const r = rollIn(J), n = Math.round((t - r) / (2 * PI)) * 2 * PI; if (n) { J[0] += OUT[0] * n; J[1] += OUT[1] * n; J[2] += OUT[2] * n; } return r + n; }
// what js/joints.js remembers of an arm from one picture to the next, kept while the hand's at rest (js/main.js restF)
const MEMO = ['H', 'R', 'sh', 'off', 'GS', 'GV', 'X', 'W', 'U', 'O', 'Of', 'F', 'T', 'S', 'V', 'rd', 'rel'], MEMO1 = ['fl', 'dr', 'bb', 'ss', 'goC', 'goP', 'wn', 'had', 'odd', 'sp', 'sc', 'wb', 'wc', 'wp', 'act', 'bit', 'least', 'bt', 'got', 'bad', 'age', 'gb', 'vp', 'vq'];
function keep(A, P) { const K = P.keep || (P.keep = F64(96)), L = P.keep1 || (P.keep1 = MEMO1.map(() => 0)); let n = 0; for (const k of MEMO) { const a = A[k]; for (let i = 0; i < a.length; i++) K[n++] = a[i]; } for (let i = 0; i < MEMO1.length; i++) L[i] = A[MEMO1[i]]; P.kept = true; }
function recall(A, P) { let n = 0; for (const k of MEMO) { const a = A[k]; for (let i = 0; i < a.length; i++) a[i] = P.keep[n++]; } for (let i = 0; i < MEMO1.length; i++) A[MEMO1[i]] = P.keep1[i]; }
function toMouth(rag, A, P, s, t) { const B = biteOf(rag, A.n), first = !P.going; places(rag, A, P);
  if (!P.going || (B || NONE) !== P.B && s < 0.05) { P.B = B || NONE; P.kind = P.B.kind; P.ease = P.kind === 0 ? 1 : 5; P.rim = B ? (B.kind === 0 ? B.rim || 0 : B.kind === 2 ? B.R : 0) : 0; P.tip = P.kind === 0 ? B.most * MOUTH.sip : MOUTH.top * DEG;
    if (B) { inHand(A, P.kind < 3 ? B.up : B.bite, P.ax); inHand(A, B.bite, P.bd); inHand(A, B.end, P.mp); } else { const f = rag.digits[A.n].h.frame, c = rag.handC[A.n], n = 0.6 * f.HL; const v = { x: f.along[0], y: f.along[1], z: f.along[2] }; inHand(A, v, P.ax); inHand(A, { x: c.x - A.wr.x + v.x * n + f.palm[0] * 0.02, y: c.y - A.wr.y + v.y * n + f.palm[1] * 0.02, z: c.z - A.wr.z + v.z * n + f.palm[2] * 0.02 }, P.mp); }
    norm(P.ax); toJoints(A, A.q, P.J); seek(A, P, rag.clips.nod()); rag.clips.nodK = P.nk; rag.clips.nodB = P.kind < 2; P.going = true; P.anew = 0; }
  // (while it's at their mouth how it's carried goes back to what it was before: their head and chest going down to it can turn the elbow over to another way of holding it)
  const back = P.anew === 1; if (s > 0.9999 && !P.anew && P.kept) { recall(A, P); P.anew = 1; } else if (back) P.anew = 2;
  // the arm with it at their lips, as they are this moment
  goal(P, P.kind < 2 ? t : 1); taken(P); const ph = P.p0 + (P.p1 - P.p0) * t; reach(A, P, ph); write(A, Pq); toJoints(A, Pq, P.M);
  toJoints(A, A.q, P.J); P.jt = rolledAs(P.J, first || back ? rollIn(P.M) : P.jt); between(P.J, P.M, s, Je); fromJoints(A, Je, A.q);
  // (a drink or a plate of something is level all the way there, and only then tipped: the forearm rolls and the wrist gives for it, as they do where it's going)
  if ((P.kind === 0 || P.kind === 2) && s < 1) { const u = s * s * s * s; for (let i = 0; i < 3; i++) Ax[i] = Up[i] + (Ax[i] - Up[i]) * u; norm(Ax); rot(A.q, 8, P.ax, B3); const off = acos(clamp(B3[0] * Ax[0] + B3[1] * Ax[1] + B3[2] * Ax[2], -1, 1));
    upper(A, T3); rot(A.q, 0, T3, D3); N.ux = D3[0]; N.uy = D3[1]; N.uz = D3[2]; fore(A, T3); rot(A.q, 4, T3, D3); N.fx = D3[0]; N.fy = D3[1]; N.fz = D3[2]; N.cb = N.ux * N.fx + N.uy * N.fy + N.uz * N.fz; const x = N.fx - N.cb * N.ux, y = N.fy - N.cb * N.uy, z = N.fz - N.cb * N.uz, l = sqrt(x * x + y * y + z * z); N.sb = l;
    if (l > 0.05) { N.cx = x / l; N.cy = y / l; N.cz = z / l; for (let n = 0, k = 1; n < (P.kind ? 6 : 2); n++) { arc(B3, Ax, k, T4); mul(Hq, 0, T4, 0, A.q, 8); handAxes(); hand(A, 2); const e = max(N.sd - LIM.thumb * DEG, -N.sd - LIM.little * DEG, N.bd - LIM.fwd * DEG, -N.bd - LIM.back * DEG); if (e <= 0 || off < 0.02) break; k = P.kind ? max(0, k - e * 0.8 / off) : 1 - min(e * 1.3, 12 * DEG, off) / off; }      // (a wrist that'd have to go past what it does leans it instead: a glass only a little)
      write(A, Pq); toJoints(A, Pq, P.J); rolledAs(P.J, rollIn(Je)); between(Je, P.J, min(1, s * (5 - 3.5 * clamp((off - 0.3) / 0.7, 0, 1))), Je); fromJoints(A, Je, A.q); } } }

// ================================================================ 2. ANYTHING ELSE
// FAST: as fast as each joint's turned here, degrees a second (shoulder, elbow, the forearm's roll, wrist; a throw's or a punch's that much faster). EASE: as
// long as it takes to get to that, s. SPRING: how soon what's late has caught up (most of it in a third of a second). CALM: an arm that's
// posed still turns no faster than this for its limits' sake, and so much more for what it's being moved and how far off it is: two ways of holding a
// glass that cost the same had an elbow hopping between them four times a second
const FAST = [800 * DEG, 1000 * DEG, 1000 * DEG, 900 * DEG], HARD = 1.6, EASE = 0.05, CALM = 50 * DEG, SPRING = 13, O3 = F64(3), X3 = F64(3);
// (an arm with two places as good as each other goes back and forth between them every picture: it's kept in the middle of them. True if it has been)
function steadied(P) { const { T, R, dR, rv } = P; let any = false; for (let j = 0; j < 4; j++) { const n = j * 3; let a = 0, b = 0, c = 0; for (let i = n; i < n + 3; i++) { const d = T[i] - R[i]; a += d * d; b += dR[i] * dR[i]; c += d * dR[i]; } const turned = a > 1e-7 && a < 9 && c < -0.5 * sqrt(a * b); rv[4 + j] = turned ? rv[4 + j] + 1 : 0; rv[j] = rv[4 + j] > 1 ? min(1, rv[j] + 0.5) : max(0, rv[j] - 0.1);
    for (let i = n; i < n + 3; i++) { const d = T[i] - R[i]; dR[i] = d; R[i] = T[i]; if (a < 9) T[i] -= d * 0.5 * rv[j]; } if (rv[j] > 0) any = true; } return any; }
// (an elbow, a forearm and a wrist on the way are never past what they do, only as far past as where they're going)
function within(c, lo, hi, D, P) { const t = P.T[c], a = clamp(D[c], min(lo, t), max(hi, t)); if (a !== D[c]) { D[c] = a; P.x[c] = a - t; P.v[c] = 0; } }
// (how far past what an arm does it is, its shoulder, elbow and forearm; nearly straight up it's nothing: js/joints.js)
function wrong(A) { if (!lies(A)) return 0; shoulder(A); if (N.up > 2.58) return 0; const d = N.eDir, r = N.eRoll; handAxesOf(A); hand(A, 2); return max(d, r, acos(clamp(N.cb, -1, 1)) - LIM.elbow * DEG, abs(N.ro) - A.fore); }
// (it's gone on for a tenth of a second, and how it was posed was all right: that, then, till the two come to the same place. Not for a hand that's been told where to be)
function asPosed(A, P, T, bad) { const q = A.q, o = P.o; P.as = false; if (A.gw > 0 || A.tw > 0 || (!bad && abs(q[0] * o[0] + q[1] * o[1] + q[2] * o[2] + q[3] * o[3]) > 0.985 && abs(q[4] * o[4] + q[5] * o[5] + q[6] * o[6] + q[7] * o[7]) > 0.985)) return false; for (let i = 0; i < 12; i++) { KQ[i] = A.q[i]; A.q[i] = P.o[i]; } if (wrong(A) > 15 * DEG) { for (let i = 0; i < 12; i++) A.q[i] = KQ[i]; return false; } hinged(A); toJoints(A, A.q, T); T[7] = clamp(T[7], -A.fore, A.fore); T[9] = clamp(T[9], -LIM.little * DEG, LIM.thumb * DEG); T[11] = clamp(T[11], -LIM.back * DEG, LIM.fwd * DEG); fromJoints(A, T, A.q); P.bad = 0.15; return P.as = true; }
function handAxesOf(A) { for (let i = 0; i < 4; i++) Hq[i] = A.q[8 + i]; handAxes(); }
// (an elbow's a hinge: an upper arm that hasn't rolled as far as its forearm's gone round - the limits turn it no faster than an arm rolls - is rolled there, and
// gets there as anything else does; the forearm's own roll then no more than it does. How much of it it had to be)
function hinged(A) { const q = A.q; fore(A, T3); rot(q, 4, T3, D3); lying(A, T3); upper(A, U3); const k = clamp((Math.asin(min(1, abs(T3[0]))) - 14 * DEG) / (6 * DEG), 0, 1); if (!k) return 0;
  const t = -k * atan2(T3[0], T3[1] * U3[2] - T3[2] * U3[1]), h = sin(t / 2); W4[0] = 0; W4[1] = U3[1] * h; W4[2] = U3[2] * h; W4[3] = cos(t / 2); mul(U4, 0, q, 0, W4, 0); q[0] = U4[0]; q[1] = U4[1]; q[2] = U4[2]; q[3] = U4[3]; return k; }
// A.q is where the arm's to be: caught up with from where it was last drawn. True if it's still on its way
function follow(rag, A, P, dt) { const { T, T0, D, x, v, sp, R, dR, rv } = P, fr = rag.frameNo || 0, cl = rag.clips, emo = fr - (rag.emoF ?? -9) < 2 && rag.emoW > 0.995, free = emo && !(P.out > 0) && !(P.bad > 0), hinge = hinged(A); let put = hinge > 0; toJoints(A, A.q, T);
  if (hinge) { T[7] += hinge * (clamp(T[7], -A.fore, A.fore) - T[7]); fromJoints(A, T, A.q); }
  // (somewhere no arm goes, for a moment - the limits' search passing behind a head on its way from one good place to another: it's left out, and the arm goes straight to what comes after)
  if (dt > 0 && fr - P.seen <= 3) { const bad = wrong(A) > 15 * DEG; if ((bad ? P.bad > 0.1 : P.as) && asPosed(A, P, T, bad)) put = true; else if (bad) { if (P.bad < 0.3) { P.bad += dt; T.set(T0); fromJoints(A, T, A.q); put = true; } } else if (P.bad > 0) P.bad = max(0, P.bad - dt); }
  if (fr - P.seen > 3 || fr < P.seen || rag.mode === 'ragdoll') { x.fill(0); v.fill(0); sp.fill(0); P.late = false; D.set(T); T0.set(T); R.set(T); dR.fill(0); rv.fill(0); P.as = false; P.seen = fr; return put; }      // (a body thrown about is where it's been thrown)
  P.seen = fr; let calm = false; if (dt > 0) { rolledAs(T, rollIn(T0)); if (!emo) calm = steadied(P); else { R.set(T); rv.fill(0); } { const a = rollIn(D), b = rolledAs(D, rollIn(T)) - a; for (let c = 0; c < 3; c++) x[c] += OUT[c] * b; } const k = A.gw > 0.3 ? 2 * SPRING : SPRING, e = Math.exp(-k * dt), most = cl && (cl.cur === 'throw' || cl.cur === 'punch') || emo ? HARD : 1, still = !P.going && !(A.gw > 0) && !emo; P.late = false;
    for (let j = 0; j < 4; j++) { const n = j * 3, h = n + 3; let left = 0, far = 0, flip = 0; for (let c = n; c < h; c++) { left += x[c] * x[c]; flip += (T[c] - T0[c]) * (T[c] - T0[c]); } if (j && flip > 27) for (let c = n; c < h; c++) D[c] += T[c] - T0[c];      // (the same place the other way round)
      if (left > 0) { left = 0; for (let c = n; c < h; c++) { const g = v[c] + k * x[c]; v[c] = (v[c] - k * g * dt) * e; x[c] = (x[c] + g * dt) * e; left += x[c] * x[c]; } if (left < 1e-5) { left = 0; for (let c = n; c < h; c++) x[c] = v[c] = 0; } }
      for (let c = n; c < h; c++) { Je[c] = T[c] + x[c]; far += (Je[c] - D[c]) * (Je[c] - D[c]); } far = sqrt(far); let top = most * FAST[j]; if (still) { let g = 0; for (let c = n; c < h; c++) g += (T[c] - D[c]) * (T[c] - D[c]); top = min(top, CALM + 2.5 * P.wp + 6 * sqrt(g)); } const can = min(top, sp[j] + most * FAST[j] * dt / EASE) * dt;
      if (far > can && !free) { let b = 0, q = 0; for (let c = n; c < h; c++) { const g = (Je[c] - D[c]) * can / far; D[c] += g; x[c] = D[c] - T[c]; v[c] = g / dt; b += x[c] * x[c]; q += v[c] * v[c]; } sp[j] = can / dt; left = b; const r = sqrt(b) * k; q = sqrt(q); if (q > r) for (let c = n; c < h; c++) v[c] *= r / q; }      // (never so fast it'd go past: what's left of it comes in on the spring)
      else { for (let c = n; c < h; c++) D[c] = Je[c]; sp[j] = far / dt; }
      if (left > 0) P.late = true; } if (P.late) { within(3, -LIM.elbow * DEG, -3 * DEG, D, P); within(7, -A.fore, A.fore, D, P); within(9, -LIM.little * DEG, LIM.thumb * DEG, D, P); within(11, -LIM.back * DEG, LIM.fwd * DEG, D, P); } T0.set(T); }
  else if (rolledAs(T, rollIn(T0)), P.late) for (let c = 0; c < 12; c++) D[c] = T[c] + x[c];      // (the same picture again)
  // (and its shoulder's never rolled past what it does wherever it is on the way, which is different from one way up to another)
  if (P.late) { fromJoints(A, D, A.q); if (lies(A)) { shoulder(A); const o = N.eRoll; if (o > 0.5 * DEG && N.up < 2.4) { const a = clamp(N.roll > 0 ? -o : o, -1.2, 1.2); for (let c = 0; c < 3; c++) { D[c] += OUT[c] * a; x[c] = D[c] - T[c]; } fromJoints(A, D, A.q); } } } else if (calm) fromJoints(A, T, A.q); return P.late || calm || put; }

// ================================================================ 3. NEVER IN THEIR OWN BODY (the owner: "should not happen when drinking or at all")
// Whatever a movement asks for, the last word on where an arm's drawn: an elbow, a forearm, a wrist, a palm, the knuckles and what's held that are inside
// their own chest, stomach, hips or head are brought out of it, by as little as it takes: the deepest first, till none is (keepOut). An elbow goes round the
// line from the shoulder to the wrist, which leaves the hand where it is; where that doesn't take it out, the whole arm turns at the shoulder; anything nearer the
// hand takes the wrist with it. Two hands on a gun: the gun's held that much further out from the next picture on (gunBy). An arm their own body's in the way of comes
// back round its own side (stuck, round)
// How each of them's shaped is measured off their own skin, clothes and all, the first time they're seen, a slice at a time (half a millisecond a picture at most, between everybody): how far out the trunk goes at every height (ROWS
// 3 cm apart), 24 ways round, and the head 24 by 12 ways
const STEP = 0.03, CAP = 0.04, SKIN = 0.008, SLICE = 6000, BODIES = new WeakMap(), TAU24 = 12 / PI, G3 = F64(3), PC = F64(3), SH = F64(3), HR = F64(12), HD = F64(12), PT = F64(27), TWO = F64(4); let sliceAt = 0, spent = 0;
function bodyOf(rag) { const g = rag.mesh && rag.mesh.geometry, si = g && g.attributes.skinIndex; if (!si || !rag.rig.coarse) return null; if (rag.bodyK === si) return rag.bodyB && rag.bodyB.left < 0 ? rag.bodyB : measure(rag.bodyB); rag.bodyK = si; rag.bodyB = null; const pos = g.attributes.position; if (!pos.array || !si.array || pos.isInterleavedBufferAttribute) return null;
  let B = BODIES.get(si.array); if (!B) { const D = rag.parts, k = rag.height / 1.68, y0 = D.pelvis.def.a.y - 0.1 * k, N2 = Math.ceil((D.uArmL.def.a.y + 0.04 * k - y0) / STEP), what = Uint8Array.from(rag.rig.coarse, (c) => { const n = rag.rig.names[c] || ''; return /^(hips|pelvis|spine|chest)/.test(n) ? 1 : /^thigh/.test(n) ? 2 : /^head/.test(n) ? 3 : /^clavicle/.test(n) ? 4 : 0; });
    B = { left: 0, pass: 0, y0, N: N2, zc: D.uArmL.def.a.z, low: D.pelvis.def.a.y - 0.06 * k, hip: (D.pelvis.def.b ? D.pelvis.def.b.y : D.pelvis.def.a.y) + 0.1 * k, tr: new Float32Array(N2 * 24), hd: new Float32Array(288), far: 0, hr: 0, hc: F64(3), lo: 9, hi: -9, zs: 0, zn: 0, out: 0.9 * D.uArmL.def.a.x, pos, si, ix: g.index, what }; BODIES.set(si.array, B); } rag.bodyB = B; return measure(B); }
const THIRD = F64(30); for (let u = 0, n = 0; u < 4; u++) for (let v = 0; v < 4 - u; v++, n++) { THIRD[n * 3] = u / 3; THIRD[n * 3 + 1] = v / 3; THIRD[n * 3 + 2] = (3 - u - v) / 3; }
const way = (x, z) => min(23, Math.floor((atan2(z, x) + PI) * TAU24));
// (the head off the corners of their skin, in two goes: where its middle is, then how far out it goes; the trunk off every triangle of it, since the corners alone leave
// gaps a forearm goes through. What's round the sides at the armpits, where the arm comes off, is filled in from either side of it)
const trunkAt = (B, I, P, i) => { const k = B.what[I[i * 4]]; return k === 1 || k === 2 && P[i * 3 + 1] >= B.low || k === 4 && abs(P[i * 3]) < B.out; };
function outTo(B, x, y, z) { const s = Math.floor((y - B.y0) / STEP); if (s < 0 || s >= B.N) return; z -= B.zc; const r = sqrt(x * x + z * z), at = s * 24 + way(x, z); if (r > B.tr[at]) B.tr[at] = r; if (r > B.far) B.far = r; }
function measure(B) { if (!B || B.left < 0) return B; const t = performance.now(); if (t - sliceAt > 8) { sliceAt = t; spent = 0; } if (spent > 0.4) return null; const P = B.pos.array, I = B.si.array, X = B.ix && B.ix.array, n = B.pass < 2 ? B.pos.count : X ? B.ix.count / 3 : B.pos.count, end = min(n, B.left + SLICE); if (!P || !I) return null;
  if (B.pass < 2) for (let i = B.left; i < end; i++) { if (B.what[I[i * 4]] !== 3) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (!B.pass) { B.lo = min(B.lo, y); B.hi = max(B.hi, y); B.zs += z; B.zn++; } else { const c = B.hc, b = y - c[1], d = z - c[2], r = sqrt(x * x + b * b + d * d), at = min(11, Math.floor((Math.asin(b / r) / PI + 0.5) * 12)) * 24 + way(x, d); if (r > B.hd[at]) B.hd[at] = r; if (r > B.hr) B.hr = r; } }
  else for (let i = B.left; i < end; i++) { const a = X ? X[i * 3] : i, b = X ? X[i * 3 + 1] : i, c = X ? X[i * 3 + 2] : i; if (!trunkAt(B, I, P, a) || !trunkAt(B, I, P, b) || !trunkAt(B, I, P, c)) continue; for (let n = 0; n < 10; n++) { const u = THIRD[n * 3], v = THIRD[n * 3 + 1], w = THIRD[n * 3 + 2]; outTo(B, P[a * 3] * u + P[b * 3] * v + P[c * 3] * w, P[a * 3 + 1] * u + P[b * 3 + 1] * v + P[c * 3 + 1] * w, P[a * 3 + 2] * u + P[b * 3 + 2] * v + P[c * 3 + 2] * w); } }
  spent += performance.now() - t; B.left = end; if (end < n) return null; if (B.pass < 2) { if (!B.pass) { B.hc[1] = (B.lo + B.hi) / 2; B.hc[2] = B.zs / max(1, B.zn); } B.pass++; B.left = 0; return null; }
  for (let s = 0; s < B.N; s++) { const T = B.tr.subarray(s * 24, s * 24 + 24); let n = 0; for (let a = 0; a < 24; a++) if (T[a]) n++; if (n < 12 || n === 24) continue; const W = T.slice(); for (let a = 0; a < 24; a++) { if (W[a]) continue; let l = 1, h = 1; while (!W[(a + 24 - l) % 24]) l++; while (!W[(a + h) % 24]) h++; T[a] = (W[(a + 24 - l) % 24] * h + W[(a + h) % 24] * l) / (l + h); } }
  B.left = -1; B.pos = B.si = B.ix = B.what = null; return B; }
// how far inside a point's (x, y, z: as they were made) and, into G3, the way out: the trunk, and the head. Over a collar and under the hips it's gone within CAP
function inTrunk(B, x, y, z) { z -= B.zc; const r = sqrt(x * x + z * z); if (r > B.far) return -9; let s = (y - B.y0) / STEP - 0.5, k = 1; const top = B.N - 1.01; if (s > top) { k = 1 - (s - top) * STEP / CAP; s = top; } else if (s < 0) { k = 1 + s * STEP / CAP; s = 0; } if (k <= 0) return -9;
  const i = Math.floor(s), f = s - i, a = (atan2(z, x) + PI) * TAU24 - 0.5, j = Math.floor(a), g = a - j, p = i * 24 + (j + 24) % 24, q = i * 24 + (j + 1) % 24, T = B.tr, l = r > 1e-4 ? 1 / r : 0; G3[0] = x * l; G3[1] = 0; G3[2] = z * l; return ((T[p] * (1 - g) + T[q] * g) * (1 - f) + (T[p + 24] * (1 - g) + T[q + 24] * g) * f) * k - r; }
function inHead(B, x, y, z) { y -= B.hc[1]; z -= B.hc[2]; const r = sqrt(x * x + y * y + z * z); if (r > B.hr || r < 1e-4) return -9; const e = clamp((Math.asin(y / r) / PI + 0.5) * 12 - 0.5, 0, 10.999), i = Math.floor(e), f = e - i, a = (atan2(z, x) + PI) * TAU24 - 0.5, j = Math.floor(a), g = a - j, p = i * 24 + (j + 24) % 24, q = i * 24 + (j + 1) % 24, T = B.hd; G3[0] = x / r; G3[1] = y / r; G3[2] = z / r; return (T[p] * (1 - g) + T[q] * g) * (1 - f) + (T[p + 24] * (1 - g) + T[q + 24] * g) * f - r; }
// another bone's frame from the chest's (a turn, then where the point (0, 0, 0) of the chest's goes), both as they were made: into o
function from(rag, ci, bi, o) { const c = rag.bones[ci], b = rag.bones[bi], cc = rag.rig.centre[ci], bc = rag.rig.centre[bi], q = b.quaternion; TWO[0] = c.quaternion.x; TWO[1] = c.quaternion.y; TWO[2] = c.quaternion.z; TWO[3] = c.quaternion.w; T4[0] = q.x; T4[1] = q.y; T4[2] = q.z; T4[3] = q.w; invMul(o, 0, T4, 0, TWO, 0);
  N.g0 = o[0]; N.g1 = o[1]; N.g2 = o[2]; N.g3 = o[3]; N.g4 = -cc.x; N.g5 = -cc.y; N.g6 = -cc.z; turnBy(U3); N.g0 = -q.x; N.g1 = -q.y; N.g2 = -q.z; N.g3 = q.w; N.g4 = c.position.x - b.position.x; N.g5 = c.position.y - b.position.y; N.g6 = c.position.z - b.position.z; turnBy(D3); o[4] = U3[0] + D3[0] + bc.x; o[5] = U3[1] + D3[1] + bc.y; o[6] = U3[2] + D3[2] + bc.z; }
const to = (o, x, y, z) => { N.g0 = o[0]; N.g1 = o[1]; N.g2 = o[2]; N.g3 = o[3]; N.g4 = x; N.g5 = y; N.g6 = z; turnBy(PC); PC[0] += o[4]; PC[1] += o[5]; PC[2] += o[6]; }, home = (o) => { N.g0 = -o[0]; N.g1 = -o[1]; N.g2 = -o[2]; N.g3 = o[3]; N.g4 = G3[0]; N.g5 = G3[1]; N.g6 = G3[2]; turnBy(G3); };
// the arm's points from the shoulder (the chest's frame, as if it's a left arm), into PT: its elbow, twice along the forearm, its wrist, palm and knuckles, and what's held: how many there are
function points(rag, A, P) { const q = A.q, H = heldEnds(rag, A.n); ends(A, q, O3, X3); for (let i = 0; i < 3; i++) { PT[i] = O3[i]; PT[3 + i] = O3[i] + (X3[i] - O3[i]) * 0.35; PT[6 + i] = O3[i] + (X3[i] - O3[i]) * 0.7; PT[9 + i] = X3[i]; }
  if (P.hands !== rag.handC[A.n]) { const c = P.hands = rag.handC[A.n], k = rag.handAxes[A.n].knuckle || c; inHand(A, { x: c.x - A.wr.x, y: c.y - A.wr.y, z: c.z - A.wr.z }, P.palm); inHand(A, { x: k.x - A.wr.x, y: k.y - A.wr.y, z: k.z - A.wr.z }, P.knee); } rot(q, 8, P.palm, D3); for (let i = 0; i < 3; i++) PT[12 + i] = X3[i] + D3[i]; rot(q, 8, P.knee, D3); for (let i = 0; i < 3; i++) PT[15 + i] = X3[i] + D3[i];
  if (!H) return 6; if (P.heldB !== H) { P.heldB = H; for (let n = 0; n < 3; n++) { inHand(A, { x: H[n * 3], y: H[n * 3 + 1], z: H[n * 3 + 2] }, D3); P.three.set(D3, n * 3); } } for (let n = 0; n < 3; n++) { D3[0] = P.three[n * 3]; D3[1] = P.three[n * 3 + 1]; D3[2] = P.three[n * 3 + 2]; rot(q, 8, D3, D3); for (let i = 0; i < 3; i++) PT[18 + n * 3 + i] = X3[i] + D3[i]; } return 9; }
function keepOut(rag, A, P, dt) { const B = bodyOf(rag); if (!B) return false; const ci = rag.list.indexOf(rag.parts.chest), ch = rag.bones[ci], cc = rag.rig.centre[ci], bu = rag.bones[A.iu], k = rag.rig.centre[A.iu], b = bu.quaternion, m = A.right ? -1 : 1, gun = A.gw > 0.3 && dt > 0, H = P.hk; let moved = false, hips = false, head = false;
  N.g0 = b.x; N.g1 = b.y; N.g2 = b.z; N.g3 = b.w; N.g4 = A.up.a.x - k.x; N.g5 = A.up.a.y - k.y; N.g6 = A.up.a.z - k.z; turnBy(D3); N.g0 = -ch.quaternion.x; N.g1 = -ch.quaternion.y; N.g2 = -ch.quaternion.z; N.g3 = ch.quaternion.w; N.g4 = bu.position.x + D3[0] - ch.position.x; N.g5 = bu.position.y + D3[1] - ch.position.y; N.g6 = bu.position.z + D3[2] - ch.position.z; turnBy(SH); SH[0] += cc.x; SH[1] += cc.y; SH[2] += cc.z;
  asCame(A);
  for (let go = 0; go < 32; go++) { const n = points(rag, A, P); if (go === 0) for (let i = 0; i < 3; i++) P0[i] = PT[12 + i]; let most = 0, at = 0, n0 = 0, n1 = 0, n2 = 0;
    for (let i = 0; i < n; i++) { const x = SH[0] + m * PT[i * 3], y = SH[1] + PT[i * 3 + 1], z = SH[2] + PT[i * 3 + 2]; let d;
      // (the chest's shape turns with the chest and the hips' with the hips: each gone within a few centimetres of where the other starts, so there's no jump between them)
      const u = (y - B.hip) * 3; if (u > -0.2) { d = inTrunk(B, x, y, z) + min(0, u); if (d + SKIN > most) { most = d + SKIN; at = i; n0 = G3[0]; n1 = G3[1]; n2 = G3[2]; } }
      if (u < 0.2) { if (!hips) { from(rag, ci, rag.list.indexOf(rag.parts.pelvis), HR); hips = true; } to(HR, x, y, z); d = inTrunk(B, PC[0], PC[1], PC[2]) - max(0, u); if (d + SKIN > most) { home(HR); most = d + SKIN; at = i; n0 = G3[0]; n1 = G3[1]; n2 = G3[2]; } }
      if (y > SH[1] - 0.1) { if (!head) { from(rag, ci, rag.list.indexOf(rag.parts.head), HD); head = true; } if (i === 8) continue; to(HD, x, y, z); d = inHead(B, PC[0], PC[1], PC[2]); if (d + SKIN > most) { home(HD); most = d + SKIN; at = i; n0 = G3[0]; n1 = G3[1]; n2 = G3[2]; } } }
    if (most < 0.0005) break; moved = true; n0 *= m; most += 0.001; const e = at < 3 ? (at === 0 ? 1 : at === 1 ? 0.65 : 0.3) : 0, x = PT[at * 3], y = PT[at * 3 + 1], z = PT[at * 3 + 2]; let swung = false;
    // (an elbow, or the forearm near it: the elbow goes round the line from the shoulder to the wrist, and the less that takes it out the more the whole arm turns at the shoulder)
    if (e > 0.5) { const l = 1 / (sqrt(X3[0] * X3[0] + X3[1] * X3[1] + X3[2] * X3[2]) || 1), a0 = X3[0] * l, a1 = X3[1] * l, a2 = X3[2] * l, v0 = a1 * z - a2 * y, v1 = a2 * x - a0 * z, v2 = a0 * y - a1 * x, v = v0 * n0 + v1 * n1 + v2 * n2; const c = 0.0025 / (v * v + 0.0025); about(O3, a0, a1, a2, clamp(most * v / (v * v + 0.0025), -0.35, 0.35));
      { const c0 = y * n2 - z * n1, c1 = z * n0 - x * n2, c2 = x * n1 - y * n0, m2 = sqrt(c0 * c0 + c1 * c1 + c2 * c2), t = clamp(c * most / max(m2, 0.08), 0, 0.35); if (m2 > 1e-4) { about(O3, c0 / m2, c1 / m2, c2 / m2, t); about(X3, c0 / m2, c1 / m2, c2 / m2, t); } } swung = true; }
    // (anything else: the wrist goes that way, and the elbow where it's nearest to where it was)
    if (!swung) { const g = most / (1 - e); X3[0] += n0 * g; X3[1] += n1 * g; X3[2] += n2 * g; let D = sqrt(X3[0] * X3[0] + X3[1] * X3[1] + X3[2] * X3[2]); const d = clamp(D, A.dn, A.L1 + A.L2 - 0.002); for (let i = 0; i < 3; i++) X3[i] *= d / D; D = d;
      const ca = (A.L1 * A.L1 + D * D - A.L2 * A.L2) / (2 * A.L1 * D), sa = sqrt(max(0, 1 - ca * ca)), o = (O3[0] * X3[0] + O3[1] * X3[1] + O3[2] * X3[2]) / D; let l = 0; for (let i = 0; i < 3; i++) { O3[i] -= o * X3[i] / D; l += O3[i] * O3[i]; } l = sqrt(l); if (l < 1e-4) return moved; for (let i = 0; i < 3; i++) O3[i] = A.L1 * (ca * X3[i] / D + sa * O3[i] / l); }
    reset(A, H); } if (gun) gunBy(rag, A, m, dt); return moved; }
// The gun's held further out by as much as its hands had to come off it to keep the arms on it clear of them, and no further than both hands reach (rag.gunOut, in the chest's
// frame: js/tphold.js holdPlace); it comes back in at 5 cm a second. The left only while it's on the front of the gun (rag.gunFore: a hand reloading goes where it likes)
const P0 = F64(3);
function gunBy(rag, A, m, dt) { let G = rag.gunOut; const d0 = PT[12] - P0[0], d1 = PT[13] - P0[1], d2 = PT[14] - P0[2], d = sqrt(d0 * d0 + d1 * d1 + d2 * d2); if (!G && d < 0.001) return; if (!G) G = rag.gunOut = F64(3); let l = sqrt(G[0] * G[0] + G[1] * G[1] + G[2] * G[2]);
  if (A.gw > 0.97 && l > 0.003) { const e = min(0, ((P0[0] - A.G[0]) * m * G[0] + (P0[1] - A.G[1]) * G[1] + (P0[2] - A.G[2]) * G[2]) / l), k = max(0, 1 + max(-0.03, 0.3 * e) / l); G[0] *= k; G[1] *= k; G[2] *= k; }
  if (d > 0.001 && (A.right || rag.gunFore)) { const g = 0.3 * min(1, 0.05 / d); G[0] += m * d0 * g; G[1] += d1 * g; G[2] += d2 * g; } }
// a point turned about a line through the shoulder
function about(o, a, b, c, t) { const k = cos(t), h = sin(t), x = o[0], y = o[1], z = o[2], d = (x * a + y * b + z * c) * (1 - k); o[0] = x * k + (b * z - c * y) * h + a * d; o[1] = y * k + (c * x - a * z) * h + b * d; o[2] = z * k + (a * y - b * x) * h + c * d; }
// (the way its upper arm, its forearm and the inside of its elbow lie, in N: js/joints.js)
function lies(A) { upper(A, T3); rot(A.q, 0, T3, D3); N.ux = D3[0]; N.uy = D3[1]; N.uz = D3[2]; fore(A, T3); rot(A.q, 4, T3, D3); N.fx = D3[0]; N.fy = D3[1]; N.fz = D3[2]; N.cb = N.ux * N.fx + N.uy * N.fy + N.uz * N.fz; const x = N.fx - N.cb * N.ux, y = N.fy - N.cb * N.uy, z = N.fz - N.cb * N.uz, l = sqrt(x * x + y * y + z * z); N.sb = l; if (l < 0.05) return false;
  N.cx = x / l; N.cy = y / l; N.cz = z / l; return true; }
// how far past what a wrist or a forearm does that arm is, with the hand turned as Hq has it
function strain(A) { if (!lies(A)) return -9; handAxes(); hand(A, 2); return max(N.sd - LIM.thumb * DEG, -N.sd - LIM.little * DEG, N.bd - LIM.fwd * DEG, -N.bd - LIM.back * DEG, abs(N.ro) - A.fore); }
// the upper arm turned by the least it takes to have its elbow at O3, and rolled so the elbow's still a hinge with the wrist at X3; the forearm with it, as it lay on the upper
// arm, only bent more or less. An empty hand goes with its forearm; one with something in it (`held` of it) stays as it's turned, or as near as its wrist lets it.
// (as the arm came: F0 the way the forearm pointed and R0 how it was turned, on the upper arm; H0 the hand on the forearm; H1 the hand in the chest's frame)
const H0 = F64(4), H1 = F64(4), R0 = F64(4), Hq2 = F64(4), F0 = F64(3), F1 = F64(3);
function lying(A, o) { T4[0] = -A.q[0]; T4[1] = -A.q[1]; T4[2] = -A.q[2]; T4[3] = A.q[3]; rot(T4, 0, D3, o); }      // (D3, in the upper arm's own frame)
function asCame(A) { fore(A, T3); rot(A.q, 4, T3, D3); lying(A, F0); invMul(R0, 0, A.q, 0, A.q, 4); invMul(H0, 0, A.q, 4, A.q, 8); for (let i = 0; i < 4; i++) H1[i] = A.q[8 + i]; }
function reset(A, held) { upper(A, U3); rot(A.q, 0, U3, D3); for (let i = 0; i < 3; i++) B3[i] = O3[i] / A.L1; norm(B3); arc(D3, B3, 1, W4); mul(U4, 0, W4, 0, A.q, 0); A.q[0] = U4[0]; A.q[1] = U4[1]; A.q[2] = U4[2]; A.q[3] = U4[3];
  for (let i = 0; i < 3; i++) D3[i] = X3[i] - O3[i]; norm(D3); lying(A, F1); const d0 = F0[0] * U3[0] + F0[1] * U3[1] + F0[2] * U3[2], d1 = F1[0] * U3[0] + F1[1] * U3[1] + F1[2] * U3[2], l = sqrt(max(0, 1 - d0 * d0) * max(0, 1 - d1 * d1));
  if (l > 1e-4) { const c = F0[0] * F1[0] + F0[1] * F1[1] + F0[2] * F1[2] - d0 * d1, n = (F0[1] * F1[2] - F0[2] * F1[1]) * U3[0] + (F0[2] * F1[0] - F0[0] * F1[2]) * U3[1] + (F0[0] * F1[1] - F0[1] * F1[0]) * U3[2], t = atan2(n, c) * min(1, l * 20), h = sin(t / 2); W4[0] = U3[0] * h; W4[1] = U3[1] * h; W4[2] = U3[2] * h; W4[3] = cos(t / 2); mul(U4, 0, A.q, 0, W4, 0); A.q[0] = U4[0]; A.q[1] = U4[1]; A.q[2] = U4[2]; A.q[3] = U4[3]; lying(A, F1); }
  arc(F0, F1, 1, W4); mul(U4, 0, W4, 0, R0, 0); mul(W4, 0, A.q, 0, U4, 0); A.q[4] = W4[0]; A.q[5] = W4[1]; A.q[6] = W4[2]; A.q[7] = W4[3];
  mul(Hq2, 0, A.q, 4, H0, 0); if (held > 0) { Hq.set(Hq2); const most = max(0, strain(A)); Hq.set(H1); if (strain(A) > most) { let a = 0, b = 1; for (let n = 0; n < 5; n++) { const c = (a + b) / 2; slerp(H1, 0, Hq2, 0, c, Hq, 0); if (strain(A) > most) a = c; else b = c; } slerp(H1, 0, Hq2, 0, b, Hq, 0); } slerp(Hq2, 0, Hq, 0, held, A.q, 8); } else A.q.set(Hq2, 8); }

// (an arm that's the wrong side of them from where it's to be - a hand sent right round their back - is held there by their own body: after a fifth of a second of getting no
// nearer it comes back round its own shoulder till the elbow's out on its own side, and goes on from there; and if that's no good either it's put where it's to be)
const ROUND = 500 * DEG;
function stuck(A, P, met, dt) { let g = 0; for (let c = 0; c < 6; c++) g += P.x[c] * P.x[c]; P.met = met ? 0.1 : max(0, P.met - dt); if (g < 0.97 * P.gap || g < 0.1) { P.gap = g; P.stuck = max(0, P.stuck - 2 * dt); } else { P.gap *= 1 + dt; if (P.met > 0) P.stuck += dt; }
  if (P.stuck > 0.2) { P.stuck = 0; P.gap = 99; if (!P.tried) { P.tried = true; P.round = 0.8; } else { P.x.fill(0); P.v.fill(0); P.D.set(P.T); P.late = P.tried = false; P.round = 0; fromJoints(A, P.T, A.q); } } }

function round(rag, A, P, dt) { toJoints(A, A.q, P.T); rolledAs(P.T, rollIn(P.T0)); P.T0.set(P.T); fromJoints(A, P.D, A.q); asCame(A); ends(A, A.q, O3, X3); const a = atan2(O3[2], O3[0]), t = clamp(a, -ROUND * dt, ROUND * dt); about(O3, 0, 1, 0, t); about(X3, 0, 1, 0, t); reset(A, 0); keepOut(rag, A, P, 0); toJoints(A, A.q, Je); rolledAs(Je, rollIn(P.D));
  for (let i = 0; i < 12; i++) { P.D[i] = Je[i]; P.x[i] = Je[i] - P.T[i]; P.v[i] = 0; } P.late = true; P.seen = rag.frameNo || 0; P.round = abs(a) < 0.35 ? 0 : P.round - dt; }

// ================================================================ every arm, every picture (js/joints.js armsWithin): true if it's been moved
const Q0 = F64(12);
function armPath(rag, A, fr, dt) { const P = A.path || (A.path = fresh()); let moved = false; for (let i = 0; i < 12; i++) Q0[i] = A.q[i]; ends(A, A.q, E0, W0);
  const cl = A.right ? rag.clips : null; if (cl && cl.cur === 'eat') { cl.reach(S2); if (S2[0] > 1e-5) { toMouth(rag, A, P, S2[0], S2[1]); moved = true; } else P.going = false; } else { P.going = false; if (A.right && dt > 0 && fr - (rag.restF ?? -9) < 2) keep(A, P); }
  // (where it's to be is brought out of their body first; then it's taken there; and if it's still on its way, that's brought out too, and is where it goes on from)
  if (dt > 0) P.hk = A.hold && !(A.gw > 0) ? min(1, P.hk + dt * 5) : max(0, P.hk - dt * 5);      // (something in the hand, not a gun)
  const out = ARMS.out !== false; if (out && keepOut(rag, A, P, dt)) { moved = true; P.out = 0.3; } else if (dt > 0) P.out = max(0, P.out - dt);
  if (dt > 0 && P.round > 0 && rag.mode !== 'ragdoll') { moved = true; round(rag, A, P, dt); } else if (follow(rag, A, P, dt)) { moved = true; const met = out && keepOut(rag, A, P, 0); if (met) { toJoints(A, A.q, Je); rolledAs(Je, rollIn(P.D)); for (let i = 0; i < 12; i++) { P.D[i] = Je[i]; P.x[i] = Je[i] - P.T[i]; } } if (dt > 0) stuck(A, P, met, dt); } else { P.stuck = 0; P.gap = 99; if (!(P.round > 0)) P.tried = false; }
  if (A.right && rag.gunOut && dt > 0) { const G = rag.gunOut, l = sqrt(G[0] * G[0] + G[1] * G[1] + G[2] * G[2]), k = clamp(A.gw > 0 ? l - 0.05 * dt : l * Math.exp(-8 * dt), 0, 0.15) / (l + 1e-6); G[0] *= k; G[1] *= k; G[2] *= k; }
  if (rag.mode === 'ragdoll') moved = true;      // (thrown about, its joints come apart by a centimetre or so: drawn joined up, from the shoulder, js/joints.js)
  if (moved) { let all = 0; for (let i = 0; i < 12; i++) all += A.q[i]; if (!(abs(all) < 99)) { A.q.set(Q0); A.path = null; if (rag.gunOut) rag.gunOut.fill(0); return false; }      // (a number that isn't one, from a hand sent nowhere: as it was posed)
    ends(A, A.q, P.E, P.W); const E1 = P.E, W1 = P.W; for (let i = 0; i < 3; i++) { A.dE[i] += E1[i] - E0[i]; A.dW[i] += W1[i] - W0[i]; } }
  return moved; }
ARMS.path = armPath; ARMS.bite = (rag, n) => { const A = rag.arms2 && rag.arms2[n === 'lArmR' ? 'R' : 'L'], P = A && A.path; if (!P || !P.going || !P.lip || !rag.clips) return null; rag.clips.reach(S2); return { at: S2[0], lip: P.lip, end: P.B.end, kind: P.B.kind, r: P.kind === 2 ? P.rim : 0 }; };      // (for the tests: how far there it is, the lips on the head as it was made, and what of what's held goes to them, from the wrist, or the edge of it r away)
// (how the arm's been posed this picture, before its limits: true if that's a long way from the last one. The limits' own search goes round from where it was,
// which for a pose it's never been near is a shoulder rolled right round on the way)
ARMS.leapt = (A, dt) => { const P = A.path || (A.path = fresh()), q = A.q, o = P.o; let far = false, most = 0; for (let j = 0; j < 12; j += 4) { let d = 0; for (let i = j; i < j + 4; i++) { d += q[i] * o[i]; o[i] = q[i]; } d = abs(d); if (d < 0.976 && j < 8) far = true; if (d < 1) most = max(most, 2 * acos(d)); } P.wp = max(most / dt, P.wp * 0.8); return far; };
