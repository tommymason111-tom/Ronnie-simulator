// HOW FAR FINGERS AND THUMBS BEND (the owner, 30 Dec 2026: "the hands mainly... they shouldn't be able to bend backwards
// in unnatural ways... calculated for body parts as a normal thing across all of the people in the game"). The numbers
// are tools/rig/limits.json's (docs/modes/joints.md), one table for all sixteen pairs of hands; the rest of the body's
// are in js/jointrules.js.
//
// Every hand's fifteen joint turns come through here last (rig.js digitPose: a curl, a fist, an emote's own hand, a hold,
// first person too), and a hold is fitted through it (grips.js jointQs), so what's fitted round a glass is what's shown.
// Angles are the joints' own, from a straight finger, not from however that person's hand was made: the same number is the
// same bend on everybody.
//   - A FINGER'S middle and end joints are hinges: straight to a right angle and a bit, never back past straight.
//   - ITS KNUCKLE bends back a little and forward to a right angle, and swings side to side only while it's near straight:
//     bent over in a fist, the fingers lie side by side.
//   - THE THUMB'S base swings out from the first finger and forward across the palm so far and no further; its two joints bend.
// Eased into over the last few degrees (e), so nothing stops dead; a digit that's holding something has none of that (it
// was fitted inside the limits to begin with, and a nudge would take it off the thing). Your own hands, from your own eyes,
// hold things as they did before this (D.own). Nothing is made here each picture.
const R = Math.PI / 180, { exp, sin, cos, atan2, sqrt } = Math, asin = (x) => Math.asin(x > 1 ? 1 : x < -1 ? -1 : x), acos = (x) => Math.acos(x > 1 ? 1 : x < -1 ? -1 : x);
// (degrees: finger knuckle, middle, end [least, most]; side to side when straight and when it's bent right over; the
// thumb's base out from the first finger's own bone, across in front of the palm (+), its knuckle, its end)
export const FINGERS = { knuckle: [-20, 90], middle: [0, 105], end: [-5, 80], side: 20, sideBent: 5, out: [0, 60], across: [-20, 45], thumbKnuckle: [-10, 60], thumbEnd: [-15, 80] };
const IN8 = [cos(8 * R), sin(8 * R)];      // (the first finger's hand bone: 8 degrees towards the thumb from the hand's middle line)
// The numbers what's below shares. One handed to a function or handed back by it is a new object each time, unless the browser
// folds that function into its caller (it was 1.6 KB a person each picture): so they go in by G.g0, g1.. and come out by G.r
const G = { g0: .5, g1: .5, g2: .5, g3: .5, r: .5, x: .5, y: .5, z: .5, u: .5, n: .5 };
function ease() { const x = G.g0, lo = G.g1, hi = G.g2, e = G.g3; G.r = (e < 1e-6 ? (x < lo ? lo : x > hi ? hi : x) : x > hi - e ? hi - e * exp((hi - e - x) / e) : x < lo + e ? lo + e * exp((x - lo - e) / e) : x); }
const dot = (a, i, b, j) => a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2];
const unit = (a, i) => { const l = 1 / (sqrt(dot(a, i, a, i)) || 1); a[i] *= l; a[i + 1] *= l; a[i + 2] *= l; };

// How a hand was made, once a hand: its axes (along it, to the thumb, out of the palm), each digit's first bone's way and
// its hinge, and how far each of its joints was already bent
function made(D) {
  const m = D.made = { ax: new Float64Array(9), s: new Float64Array(15), fx: new Float64Array(15), b: new Float64Array(15), share: 0.3, loose: false }, A = m.ax, a = D.along, p = D.palm, w = D.across, th = D.h.thumb, F = D.h.fingers;
  A[0] = a.x; A[1] = a.y; A[2] = a.z; unit(A, 0); const pa = p.x * A[0] + p.y * A[1] + p.z * A[2]; A[6] = p.x - pa * A[0]; A[7] = p.y - pa * A[1]; A[8] = p.z - pa * A[2]; unit(A, 6);
  A[3] = A[7] * A[2] - A[8] * A[1]; A[4] = A[8] * A[0] - A[6] * A[2]; A[5] = A[6] * A[1] - A[7] * A[0]; if (A[3] * w.x + A[4] * w.y + A[5] * w.z < 0) { A[3] = -A[3]; A[4] = -A[4]; A[5] = -A[5]; }
  const T = new Float64Array(9), bent = (i, j, f) => atan2((T[i + 1] * T[j + 2] - T[i + 2] * T[j + 1]) * m.fx[f] + (T[i + 2] * T[j] - T[i] * T[j + 2]) * m.fx[f + 1] + (T[i] * T[j + 1] - T[i + 1] * T[j]) * m.fx[f + 2], dot(T, i, T, j));
  for (let d = 0; d < 5; d++) { const f = d ? F[['index', 'middle', 'ring', 'little'][d - 1]] : th, P = d ? [f.mcp, f.pip, f.dip, f.tip] : [f.cmc, f.mcp, f.ip, f.tip], o = d * 3;
    for (let k = 0; k < 3; k++) { m.fx[o + k] = f.fx[k]; for (let i = 0; i < 3; i++) T[i * 3 + k] = P[i + 1][k] - P[i][k]; } unit(m.fx, o); for (let i = 0; i < 9; i += 3) unit(T, i);
    m.b[o + 1] = bent(0, 3, o); m.b[o + 2] = bent(3, 6, o);
    // (nine of the hands have a thumb's knuckle in the wrong place, bent a long way in a flat hand where a real one's
    // about straight: that thumb's way is taken from its root to its tip instead. share: how much of the turn that brings a resting thumb in is at its root,
    // the rest at its knuckle, where the round part goes into the hand: all at the root left the skin round it behind, standing out as a stump.
    // Aidan's right has its knuckle out past its end: it turns at the root, and has no limits there to measure, only the rest of it)
    if (!d && Math.abs(m.b[1]) > 15 * R) { if (dot(T, 0, T, 3) < 0) { m.share = 1; m.loose = true; } for (let k = 0; k < 3; k++) T[k] = P[3][k] - P[0][k]; unit(T, 0); m.b[1] = 5 * R; }
    m.s[o] = T[0]; m.s[o + 1] = T[1]; m.s[o + 2] = T[2]; }
  return m;
}
// a hinge's turn (out, four numbers from o) about its own line held between lo and hi: what it had besides is left as it was
function hinge(out, o, m, f) { const made = G.g0, lo = G.g1, hi = G.g2, e = G.g3;
  const x = out[o], y = out[o + 1], z = out[o + 2], w = out[o + 3], fx = m[f], fy = m[f + 1], fz = m[f + 2]; let a = 2 * atan2(x * fx + y * fy + z * fz, w); if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI;
  const b = a + made, t = (G.g0 = b, G.g1 = lo, G.g2 = hi, G.g3 = e, ease(), G.r) - b; if (t < 1e-6 && t > -1e-6) return;
  const s = sin(t / 2), c = cos(t / 2), px = fx * s, py = fy * s, pz = fz * s;
  out[o] = c * x + px * w + py * z - pz * y; out[o + 1] = c * y - px * z + py * w + pz * x; out[o + 2] = c * z + px * y - py * x + pz * w; out[o + 3] = c * w - px * x - py * y - pz * z;
}
// a digit's first bone, turned by its first joint (into G.x, G.y, G.z)
function way(out, o, s, i) {
  const x = out[o], y = out[o + 1], z = out[o + 2], w = out[o + 3], a = s[i], b = s[i + 1], c = s[i + 2], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a);
  G.x = a + w * tx + y * tz - z * ty; G.y = b + w * ty + z * tx - x * tz; G.z = c + w * tz + x * ty - y * tx;
}
// and brought from there to (x, y, z) by the shortest turn, on top of the one it has. share: how much of that at this joint, the rest at
// the next one along
function bring(out, o) { const x = G.g0, y = G.g1, z = G.g2, share = G.g3;
  const vx = G.x, vy = G.y, vz = G.z; let px = vy * z - vz * y, py = vz * x - vx * z, pz = vx * y - vy * x, pw = 1 + vx * x + vy * y + vz * z; if (pw < 1e-6) return; const l = 1 / sqrt(px * px + py * py + pz * pz + pw * pw); px *= l; py *= l; pz *= l; pw *= l;
  if (share < 1) { const t = acos(pw) * 2, n = sin(t / 2); if (n < 1e-6) return; const r = sin(t * (1 - share) / 2) / n, rw = cos(t * (1 - share) / 2), s = sin(t * share / 2) / n, X = out[o], Y = out[o + 1], Z = out[o + 2], W = out[o + 3];
    // (the next joint's part: about the same line, as this joint has it before its own part)
    const ax = px * r, ay = py * r, az = pz * r, tx = 2 * (Z * ay - Y * az), ty = 2 * (X * az - Z * ax), tz = 2 * (Y * ax - X * ay), hx = ax + W * tx + Z * ty - Y * tz, hy = ay + W * ty + X * tz - Z * tx, hz = az + W * tz + Y * tx - X * ty;
    const i = o + 4, a = out[i], b = out[i + 1], c = out[i + 2], w = out[i + 3]; out[i] = rw * a + hx * w + hy * c - hz * b; out[i + 1] = rw * b - hx * c + hy * w + hz * a; out[i + 2] = rw * c + hx * b - hy * a + hz * w; out[i + 3] = rw * w - hx * a - hy * b - hz * c;
    px *= s; py *= s; pz *= s; pw = cos(t * share / 2); }
  const a = out[o], b = out[o + 1], c = out[o + 2], w = out[o + 3];
  out[o] = pw * a + px * w + py * c - pz * b; out[o + 1] = pw * b - px * c + py * w + pz * a; out[o + 2] = pw * c + px * b - py * a + pz * w; out[o + 3] = pw * w - px * a - py * b - pz * c;
}
// the thumb's base: how far out from the first finger's bone, and across in front of the palm (G.u, G.n), from its way in the hand
function aim(A) { const al = G.g0, sd = G.g1, pm = G.g2; const y = sd * IN8[0] - al * IN8[1], h = sqrt(y * y + pm * pm), t = h > 1e-6 ? acos(al * IN8[0] + sd * IN8[1]) / h : 1; G.u = t * y; G.n = t * pm; }
function turnTo(out, A) { const u = G.g0, n = G.g1, share = G.g2; const a = sqrt(u * u + n * n), k = a > 1e-6 ? sin(a) / a : 1, c = cos(a), y = u * k, l = c * IN8[0] - y * IN8[1], w = c * IN8[1] + y * IN8[0], p = n * k; G.g0 = l * A[0] + w * A[3] + p * A[6]; G.g1 = l * A[1] + w * A[4] + p * A[7]; G.g2 = l * A[2] + w * A[5] + p * A[8]; G.g3 = share; bring(out, 0); }
const K = FINGERS;
function st() { const a = G.g0, b = G.g1, x = G.g2; const t = x < a ? 0 : x > b ? 1 : (x - a) / (b - a); G.r = t * t * (3 - 2 * t); }
// how far a knuckle swings to the side (radians) with the finger bent b at it: less and less as it's bent over
export const sideMost = (b) => (G.g0 = b, most(), G.r);
function most() { const b = G.g0; G.r = (K.side + (K.sideBent - K.side) * (G.g0 = 35 * R, G.g1 = 70 * R, G.g2 = b, st(), G.r)) * R; }

// The ways a thumb's base can point, for a hold to try (js/grips.js searchThumb): from how it was made, its line (from) and each way inside its limits
export function thumbWays(D) {
  const m = D.made || made(D), A = m.ax, L = [];
  for (const u of [2, 14, 26, 38, 50, 60]) for (const n of [-20, -6, 8, 22, 34, 45]) { const h = Math.hypot(u, n) * R, k = sin(h) / h, y = u * R * k, c = cos(h), l = c * IN8[0] - y * IN8[1], w = c * IN8[1] + y * IN8[0], p = n * R * k; L.push([0, 1, 2].map(i => l * A[i] + w * A[3 + i] + p * A[6 + i])); }
  return { from: [m.s[0], m.s[1], m.s[2]], to: L };
}
// A hand's fifteen turns (out: x y z w each, thumb first), held inside a real hand's. held: how much each digit has hold of
// something (0..1), or null; rest: how much the hand is hanging empty (its thumb then lies in by the first finger)
export function fingerRules(D, out, held, rest = 0) {
  const m = D.made || made(D), A = m.ax, S = m.s, B = m.b;
  for (let d = 0; d < 5; d++) {
    const h = held ? held[d] : 0, o = d * 12, i = d * 3, e = (1 - h) * 10 * R, e2 = e * 0.4, z = D.own ? h * 3 : 0; way(out, o, S, i);      // (z: your own hand's hold, as it was fitted: the limits out of its way as it takes it)
    const al = G.x * A[0] + G.y * A[1] + G.z * A[2], sd = G.x * A[3] + G.y * A[4] + G.z * A[5], pm = G.x * A[6] + G.y * A[7] + G.z * A[8];
    if (d) {
      const b0 = atan2(pm, al), s0 = asin(sd), b = (G.g0 = b0, G.g1 = K.knuckle[0] * R - z, G.g2 = K.knuckle[1] * R + z, G.g3 = e, ease(), G.r), sm = sideMost(b) + z, s = (G.g0 = s0, G.g1 = -sm, G.g2 = sm, G.g3 = e < 0.5 * sm ? e : 0.5 * sm, ease(), G.r);
      if (b !== b0 || s !== s0) { const c = cos(s), l = c * cos(b), u = sin(s), n = c * sin(b); G.g0 = l * A[0] + u * A[3] + n * A[6]; G.g1 = l * A[1] + u * A[4] + n * A[7]; G.g2 = l * A[2] + u * A[5] + n * A[8]; G.g3 = 1; bring(out, o); }
      G.g0 = B[i + 1]; G.g1 = K.middle[0] * R - z; G.g2 = K.middle[1] * R + z; G.g3 = e2; hinge(out, o + 4, m.fx, i); G.g0 = B[i + 2]; G.g1 = K.end[0] * R - z; G.g2 = K.end[1] * R + z; G.g3 = e2; hinge(out, o + 8, m.fx, i);
    } else {
      if (rest > 0) { G.g0 = al; G.g1 = sd; G.g2 = pm; aim(A); const U = G.u, N = G.n, u = U + ((G.g0 = U, G.g1 = 0, G.g2 = 36 * R, G.g3 = 14 * R, ease(), G.r) - U) * rest, n = N + ((G.g0 = N, G.g1 = -4 * R, G.g2 = 25 * R, G.g3 = 8 * R, ease(), G.r) - N) * rest; if (u !== U || n !== N) { G.g0 = u; G.g1 = n; G.g2 = m.share; turnTo(out, A); way(out, 0, S, 0); } }
      if (!m.loose) { G.g0 = G.x * A[0] + G.y * A[1] + G.z * A[2]; G.g1 = G.x * A[3] + G.y * A[4] + G.z * A[5]; G.g2 = G.x * A[6] + G.y * A[7] + G.z * A[8]; aim(A); const U = G.u, N = G.n, u = (G.g0 = U, G.g1 = K.out[0] * R - z, G.g2 = K.out[1] * R + z, G.g3 = e2, ease(), G.r), n = (G.g0 = N, G.g1 = K.across[0] * R - z, G.g2 = K.across[1] * R + z, G.g3 = e, ease(), G.r); if (u !== U || n !== N) (G.g0 = u, G.g1 = n, G.g2 = 1, turnTo(out, A)); }
      G.g0 = B[1]; G.g1 = K.thumbKnuckle[0] * R - z; G.g2 = K.thumbKnuckle[1] * R + z; G.g3 = e2; hinge(out, o + 4, m.fx, 0); G.g0 = B[2]; G.g1 = K.thumbEnd[0] * R - z; G.g2 = K.thumbEnd[1] * R + z; G.g3 = e2; hinge(out, o + 8, m.fx, 0);
    }
  }
  return out;
}
