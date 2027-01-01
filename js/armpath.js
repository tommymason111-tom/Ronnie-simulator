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
// Numbers in lists, nothing made each picture, as in js/joints.js. tests/armpath.test.mjs.
import { ARMS, KIT } from './joints.js';
import { biteOf } from './grips.js';
import { NOD } from './rig.js';      // (how far a head goes down to a glass, and as it's tipped)
const { N, M9, Q, V, mul, invMul, fromCols, swing, shoulder, hand, rollFore, clear, turnBy, LIM } = KIT, DEG = Math.PI / 180, { abs, sqrt, sin, cos, acos, atan2, min, max, PI } = Math, F64 = (n) => new Float64Array(n), up2 = (x) => (x > 0 ? x * x : 0), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// ---------------------------------------------------------------- three numbers and four numbers in lists
const T3 = F64(3), T4 = F64(4), U4 = F64(4), W4 = F64(4);
function rot(q, i, v, o) { const x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3], a = v[0], b = v[1], c = v[2], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; }
function unrot(q, i, v, o) { T4[0] = -q[i]; T4[1] = -q[i + 1]; T4[2] = -q[i + 2]; T4[3] = q[i + 3]; rot(T4, 0, v, o); }
function norm(o) { const l = 1 / (sqrt(o[0] * o[0] + o[1] * o[1] + o[2] * o[2]) || 1); o[0] *= l; o[1] *= l; o[2] *= l; }
// the shortest turn from way a to way b, k of it
function arc(a, b, k, o) { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0], s = sqrt(x * x + y * y + z * z); if (s < 1e-7) { o[0] = o[1] = o[2] = 0; o[3] = 1; return; } const t = atan2(s, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * k / 2, g = sin(t) / s; o[0] = x * g; o[1] = y * g; o[2] = z * g; o[3] = cos(t); }
function slerp(a, i, b, j, k, o, n) { let d = a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2] + a[i + 3] * b[j + 3], g = 1; if (d < 0) { d = -d; g = -1; } let p = 1 - k, q = k; if (d < 0.9999) { const t = acos(d), s = sin(t); p = sin(p * t) / s; q = sin(k * t) / s; } q *= g;
  const x = a[i] * p + b[j] * q, y = a[i + 1] * p + b[j + 1] * q, z = a[i + 2] * p + b[j + 2] * q, w = a[i + 3] * p + b[j + 3] * q, l = 1 / sqrt(x * x + y * y + z * z + w * w); o[n] = x * l; o[n + 1] = y * l; o[n + 2] = z * l; o[n + 3] = w * l; }

// ---------------------------------------------------------------- an arm as its joints have it: J, 15 numbers: the upper arm's turn (0), the way the
// forearm goes from it (4: three), the forearm's own roll on that (7), the hand's turn on the forearm (11). Halfway between two of these
// is halfway at every joint: the elbow stays a hinge
const DOWN = F64(3); DOWN[1] = -1;
const fore = (A, o) => { o[0] = 0; o[1] = -A.cf; o[2] = A.sf; }, upper = (A, o) => { o[0] = 0; o[1] = -A.cu; o[2] = A.su; };
function toJoints(A, q, J) { for (let i = 0; i < 4; i++) J[i] = q[i]; invMul(U4, 0, q, 0, q, 4); fore(A, T3); rot(U4, 0, T3, T3); J[4] = T3[0]; J[5] = T3[1]; J[6] = T3[2]; arc(DOWN, T3, 1, W4); invMul(J, 7, W4, 0, U4, 0); invMul(J, 11, q, 4, q, 8); }
function fromJoints(J, q) { for (let i = 0; i < 4; i++) q[i] = J[i]; T3[0] = J[4]; T3[1] = J[5]; T3[2] = J[6]; arc(DOWN, T3, 1, W4); mul(U4, 0, W4, 0, J, 7); mul(q, 4, J, 0, U4, 0); mul(q, 8, q, 4, J, 11); }
function between(a, b, k, o) { slerp(a, 0, b, 0, k, o, 0); const d = clamp(a[4] * b[4] + a[5] * b[5] + a[6] * b[6], -1, 1), t = acos(d), s = sin(t), p = s > 1e-4 ? sin((1 - k) * t) / s : 1 - k, q = s > 1e-4 ? sin(k * t) / s : k; for (let i = 4; i < 7; i++) o[i] = a[i] * p + b[i] * q; slerp(a, 7, b, 7, k, o, 7); slerp(a, 11, b, 11, k, o, 11); }
// (where its elbow and its wrist are from the shoulder)
function ends(A, q, e, w) { upper(A, T3); rot(q, 0, T3, e); fore(A, T3); rot(q, 4, T3, w); for (let i = 0; i < 3; i++) { e[i] *= A.L1; w[i] = e[i] + w[i] * A.L2; } }

// ================================================================ 1. TO THE MOUTH
// Everything here is in the chest's own frame, from the shoulder, a right arm seen in a mirror (js/joints.js armOf): x out to its own side, y up, z ahead
const OVER = 1 / (16 * DEG * DEG), MOUTH = { side: 0.3, top: 42, sip: 0.45, met: 0.35, in: 0.55 };      // (side: how much of a glass's bottom goes out to the hand's own side as it's tipped, to so much ahead; top: degrees a kebab's tipped; sip: how much of what a drink tips at most (grips.js) a sip takes; met: how much of that as it gets to their lips; in: how much from their own side food comes in)
const S2 = F64(2), Up = F64(3), Fw = F64(3), Lip = F64(3), Lip0 = F64(3), Neck = F64(3), Ax = F64(3), At = F64(3), Hq = F64(4), Hc = F64(4), Pq = F64(12), Je = F64(15), E0 = F64(3), W0 = F64(3), E1 = F64(3), W1 = F64(3), B3 = F64(3), D3 = F64(3);
const NONE = { kind: 4, rim: 0, R: 0, most: 0, up: null, bite: null, end: null };
const fresh = () => ({ J: F64(15), M: F64(15), going: false, at: -9, B: null, key: null, ax: F64(3), mp: F64(3), bd: F64(3), chi: 0, p0: 0, p1: 0, kind: 4, rim: 0, tip: 0, lip: null });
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
  if (K < 2) { ahead(MOUTH.side, B3); const a = P.tip * (MOUTH.met + (1 - MOUTH.met) * t), c = cos(a), n = sin(a); for (let i = 0; i < 3; i++) { Ax[i] = Up[i] * c - B3[i] * n; At[i] = Lip[i] + P.rim * (B3[i] * c + Up[i] * n); } }
  else if (K === 2) { ahead(0.9, B3); for (let i = 0; i < 3; i++) { Ax[i] = Up[i]; At[i] = Lip[i] + P.rim * B3[i]; } }
  else { ahead(MOUTH.in, B3); const u = K === 4 ? 0.45 : 0.2; for (let i = 0; i < 3; i++) { Ax[i] = Up[i] * u - B3[i]; At[i] = Lip[i]; } norm(Ax); } }
// the hand with P.ax along Ax, turned `chi` about it: into Hq. Hc is that with chi at nothing
function held(P, chi) { const s = sin(chi / 2); T4[0] = Ax[0] * s; T4[1] = Ax[1] * s; T4[2] = Ax[2] * s; T4[3] = cos(chi / 2); mul(Hq, 0, T4, 0, Hc, 0); }
// that hand with its end at At, the elbow `ph` round from straight down: the arm into N, as js/joints.js has it. How wrong that is, into N.c
function reach(A, P, ph) { rot(Hq, 0, P.mp, B3); let x = At[0] - B3[0], y = At[1] - B3[1], z = At[2] - B3[2]; const D = sqrt(x * x + y * y + z * z), lo = A.dn, hi = A.L1 + A.L2 - 0.01, d = clamp(D, lo, hi), L1 = A.L1, L2 = A.L2; x /= D; y /= D; z /= D;
  N.sx = x; N.sy = y; N.sz = z; N.D = d; N.wx = x * d; N.wy = y * d; N.wz = z * d; N.ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1); N.sa = sqrt(1 - N.ca * N.ca);
  let p0 = 0.35, p1 = -1, p2 = -0.15; const g = p0 * x + p1 * y + p2 * z; p0 -= g * x; p1 -= g * y; p2 -= g * z; const l = 1 / max(1e-5, sqrt(p0 * p0 + p1 * p1 + p2 * p2)); N.px = p0 * l; N.py = p1 * l; N.pz = p2 * l; N.bx = y * N.pz - z * N.py; N.by = z * N.px - x * N.pz; N.bz = x * N.py - y * N.px;
  N.at = ph; swing(A); shoulder(A); const q = Hq, a = q[0], b = q[1], c = q[2], w = q[3]; N.nx = 1 - 2 * (b * b + c * c); N.ny = 2 * (a * b + w * c); N.nz = 2 * (a * c - w * b); N.mx = 2 * (a * b - w * c); N.my = 1 - 2 * (a * a + c * c); N.mz = 2 * (b * c + w * a); N.ox = 2 * (a * c + w * b); N.oy = 2 * (b * c - w * a); N.oz = 1 - 2 * (a * a + b * b); hand(A, 2);
  // (a sixteenth of a point for a degree past a limit, squared; the elbow under the shoulder and on its own side, as much for an inch; then what's easy on a wrist)
  const ex = L1 * N.ux, ey = L1 * N.uy, ez = L1 * N.uz, k = A.size; let r = 4000 * up2(D - hi) + 4000 * up2(lo - D) + OVER * (up2(N.eDir + 3 * DEG) + up2(N.eRoll + 4 * DEG) + up2(abs(N.ro) - A.fore + DEG) + up2(N.bd - (LIM.fwd - 6) * DEG) + up2(-N.bd - (LIM.back - 6) * DEG) + up2(N.sd - (LIM.thumb - 1) * DEG) + up2(-N.sd - (LIM.little - 1) * DEG));
  r += 1600 * (up2(ey / k + 0.015) + up2(0.02 - ex / k)) + 30 * up2(ey / k + 0.12) + 20 * up2(ex / k - 0.12) + 8 * up2(-ez / k) + 0.8 * up2(abs(N.ro) - 40 * DEG) + 0.9 * up2(abs(N.bd) - 20 * DEG) + 1.5 * up2(abs(N.sd) - 12 * DEG);
  N.g0 = 0.55 * (ex + N.wx); N.g1 = 0.55 * (ey + N.wy); N.g2 = 0.55 * (ez + N.wz); clear(A); r += 3 * up2(1.35 - N.r); N.g0 = ex; N.g1 = ey; N.g2 = ez; clear(A); r += 3 * up2(1.1 - N.r);      // (and out of their own body)
  { const u = N.wx - Lip[0], v = N.wy - Lip[1], t = N.wz - Lip[2]; r += 160 * up2(0.07 * k - sqrt(u * u + v * v + t * t)) + 30 * up2(0.02 * k - (u * Fw[0] + v * Fw[1] + t * Fw[2])); }      // (nor a wrist across their face)
  N.c = r; }
// the arm in N written down as its three turns
function write(A, q) { const ux = N.ux, uy = N.uy, uz = N.uz, cx = N.cx, cy = N.cy, cz = N.cz; M9[0] = cy * uz - cz * uy; M9[1] = cz * ux - cx * uz; M9[2] = cx * uy - cy * ux; M9[3] = A.su * cx - A.cu * ux; M9[4] = A.su * cy - A.cu * uy; M9[5] = A.su * cz - A.cu * uz; M9[6] = A.cu * cx + A.su * ux; M9[7] = A.cu * cy + A.su * uy; M9[8] = A.cu * cz + A.su * uz; fromCols(q, 0);
  N.g0 = N.ro - A.made; rollFore(A); M9[0] = V[0]; M9[1] = V[1]; M9[2] = V[2]; M9[3] = -V[3]; M9[4] = -V[4]; M9[5] = -V[5]; M9[6] = V[6]; M9[7] = V[7]; M9[8] = V[8]; fromCols(q, 4); q[8] = Hq[0]; q[9] = Hq[1]; q[10] = Hq[2]; q[11] = Hq[3]; }
// (what it's as if it's turned about its own line: the bitten end to them, for what's bitten at one end and level; nothing for a glass)
function faces(P) { if (P.kind !== 2 || P.rim > 0) return 0; rot(Hq, 0, P.bd, B3); const t = -(B3[0] * Fw[0] + B3[1] * Fw[1] + B3[2] * Fw[2]); return 1.2 * up2(0.8 - t); }
// how best to have it there, looked for once: every way round for what's held, every place for the elbow, upright at their lips and tipped
function seek(A, P, now) { Lip0.set(Lip); const two = P.kind < 2 ? 2 : 1; let best = 1e9, chi = 0, p0 = 0, p1 = 0; const look = (c, a0, a1) => { let sum = 0; const at = [0, 0]; for (let t = 0; t < two; t++) { nodded(NOD[t] - now); goal(P, two === 1 ? 1 : t); arc(P.ax, Ax, 1, Hc); held(P, c); const f = faces(P); let b = 1e9; for (let a = a0[t]; a <= a1[t]; a += 8 * DEG) { reach(A, P, a); const v = N.c + f; if (v < b) { b = v; at[t] = a; } } sum += b * (t ? 1.2 : 1); } if (sum < best) { best = sum; chi = c; p0 = at[0]; p1 = two > 1 ? at[1] : at[0]; } };
  for (let i = 0; i < 24; i++) look(i * PI / 12 - PI, [-56 * DEG, -56 * DEG], [72 * DEG, 72 * DEG]); const c = chi, a = [p0, p1]; for (let i = -3; i <= 3; i++) if (i) look(c + i * 2.5 * DEG, a.map(v => v - 8 * DEG), a.map(v => v + 9 * DEG)); P.chi = chi; P.p0 = p0; P.p1 = p1; P.cost = best; Lip.set(Lip0); }
function toMouth(rag, A, P, s, t) { const B = biteOf(rag, A.n); places(rag, A, P);
  if (!P.going || (B || NONE) !== P.B && s < 0.05) { P.B = B || NONE; P.kind = P.B.kind; P.rim = B ? (B.kind === 0 ? B.rim || 0 : B.kind === 2 ? B.R : 0) : 0; P.tip = P.kind === 0 ? B.most * MOUTH.sip : MOUTH.top * DEG;
    if (B) { inHand(A, P.kind < 3 ? B.up : B.bite, P.ax); inHand(A, B.bite, P.bd); inHand(A, B.end, P.mp); } else { const f = rag.digits[A.n].h.frame, c = rag.handC[A.n], n = 0.6 * f.HL; const v = { x: f.along[0], y: f.along[1], z: f.along[2] }; inHand(A, v, P.ax); inHand(A, { x: c.x - A.wr.x + v.x * n + f.palm[0] * 0.02, y: c.y - A.wr.y + v.y * n + f.palm[1] * 0.02, z: c.z - A.wr.z + v.z * n + f.palm[2] * 0.02 }, P.mp); }
    norm(P.ax); seek(A, P, rag.clips ? rag.clips.nod() : 0); P.going = true; }
  // the arm with it at their lips, as they are this moment
  goal(P, P.kind < 2 ? t : 1); arc(P.ax, Ax, 1, Hc); held(P, P.chi); reach(A, P, P.p0 + (P.p1 - P.p0) * t); write(A, Pq); toJoints(A, Pq, P.M);
  toJoints(A, A.q, P.J); between(P.J, P.M, s, Je); fromJoints(Je, A.q);
  // (upright all the way there, and only then tipped)
  if (P.kind < 3 && s < 1) { const u = s * s * s * s; for (let i = 0; i < 3; i++) Ax[i] = Up[i] + (Ax[i] - Up[i]) * u; norm(Ax); rot(A.q, 8, P.ax, B3); arc(B3, Ax, min(1, 4 * s), T4); mul(Hq, 0, T4, 0, A.q, 8); for (let i = 0; i < 4; i++) A.q[8 + i] = Hq[i]; } }

// ================================================================ every arm, every picture (js/joints.js armsWithin): true if it's been moved
function armPath(rag, A, fr, dt) { const P = A.path || (A.path = fresh()); let moved = false;
  const cl = A.right ? rag.clips : null; if (cl && cl.cur === 'eat') { cl.reach(S2); if (S2[0] > 1e-5) { ends(A, A.q, E0, W0); toMouth(rag, A, P, S2[0], S2[1]); moved = true; } else P.going = false; } else P.going = false;
  if (moved) { ends(A, A.q, E1, W1); for (let i = 0; i < 3; i++) { A.dE[i] += E1[i] - E0[i]; A.dW[i] += W1[i] - W0[i]; } }
  return moved; }
ARMS.path = armPath;
export const LAB = { places, goal, held, reach, seek, arc, Hc, Hq, Up, Fw, Lip, Ax, At, faces, MOUTH };
