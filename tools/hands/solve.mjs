// HOW A HAND HOLDS A GUN, SOLVED: the whole hand and every finger joint moved together until the skin lies on the gun, nothing's through anything,
// the fingers lie side by side and every joint's inside a real hand's limits (js/fingerrules.js). The game's own fitter (js/grips.js) sets the palm
// down and shuts each finger till it first touches something, which can't make a grip anyone would recognise round a pistol or under a handguard.
// Never run in the game: what it works out is kept, a file a person (tools/hands/fpfits.mjs puts it in assets/squad/fpfits).
//   node tools/hands/dump.mjs <dir>   then   node tools/hands/solve.mjs <dir> <who,who> <gun,gun> [out.json]
// What each hold should look like is at the bottom of tools/hands/goals.mjs, in the gun's own space: metres, -z the barrel's way, +x its right, +y up.
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url'; import { fingerRules } from '../../js/fingerrules.js';
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const qAx = (a, t) => { const s = Math.sin(t / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(t / 2)]; }, qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const DEG = Math.PI / 180, FN = ['index', 'middle', 'ring', 'little'], V3 = a => ({ x: a[0], y: a[1], z: a[2] });
// (maps: nine of turn, rows, then where the origin goes)
const mRot = (q, p) => { const [x, y, z, w] = q, r = [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y), 0, 0, 0]; const t = mDir(r, p); r[9] = p[0] - t[0]; r[10] = p[1] - t[1]; r[11] = p[2] - t[2]; return r; };
export const mDir = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]], mPt = (m, v) => { const r = mDir(m, v); return [r[0] + m[9], r[1] + m[10], r[2] + m[11]]; };
const mMul = (A, B) => { const r = new Array(12); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) r[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; r[9 + i] = A[i * 3] * B[9] + A[i * 3 + 1] * B[10] + A[i * 3 + 2] * B[11] + A[9 + i]; } return r; };

// ---- a hand, ready to be posed
export function makeHand(h) {
  const D = { h: { thumb: h.thumb, fingers: h.fingers, frame: h.frame }, along: V3(h.along), palm: V3(h.palm), across: V3(h.across), piv: h.piv.map(V3), half: h.half, HL: h.HL }, H = { ...h, D };
  H.J0 = [0, 1, 2, 3, 4].map(d => [h.piv[d * 3], h.piv[d * 3 + 1], h.piv[d * 3 + 2], d ? h.fingers[FN[d - 1]].tip : h.thumb.tip]);
  H.main = new Uint8Array(h.n); for (let q = 0; q < h.n; q++) { const s = new Map(); for (let c = 0; c < 4; c++) { const w = h.xw[q * 4 + c], p = h.xi[q * 4 + c]; if (!(w > 0)) continue; if (p < 16) s.set(p, (s.get(p) || 0) + w); else { const k = p - 16, a = k % 3 ? k : 0; s.set(a, (s.get(a) || 0) + w / 2); s.set(k + 1, (s.get(k + 1) || 0) + w / 2); } } let bw = 0; for (const [p, w] of s) if (w > bw) { bw = w; H.main[q] = p; } }      // (the bone each moves with most: a half-turn bone, 16 on, is half each of the two it joins)
  // the points asked about: every corner, and the middle of every edge (a hand's corners are 4 to 6mm apart: a gun's edge went in between them)
  const E = new Map(); for (let t = 0; t < h.tri.length; t += 3) for (let k = 0; k < 3; k++) { const a = h.tri[t + k], b = h.tri[t + (k + 1) % 3]; if (a !== b) E.set(a < b ? a * 65536 + b : b * 65536 + a, 1); }
  H.edges = [...E.keys()].map(k => [Math.floor(k / 65536), k % 65536]); H.N = h.n + H.edges.length; H.part = new Uint8Array(H.N); H.part.set(H.main); H.edges.forEach(([a, b], i) => { H.part[h.n + i] = Math.max(H.main[a], H.main[b]); });
  const rest = i => i < h.n ? h.P.slice(i * 3, i * 3 + 3) : add(rest(H.edges[i - h.n][0]).map(x => x / 2), rest(H.edges[i - h.n][1]), 0.5); H.rest = Array.from({ length: H.N }, (_, i) => rest(i));
  // each bone's pad side (what it's bent towards), its thickness, and its points on that side
  H.pad = []; H.rad = []; H.side = []; for (let d = 0; d < 5; d++) for (let k = 0; k < 3; k++) { const a = H.J0[d][k], b = H.J0[d][k + 1], u = unit(sub(b, a)), fx = h.ax[d * 3 + k], n = unit(cross(fx, u)), w = unit(cross(u, n)), R = [], L = [];
    for (let i = 0; i < H.N; i++) if (H.part[i] === 1 + d * 3 + k) { const v = sub(H.rest[i], a), t = dot(v, u) / len(sub(b, a)), pn = dot(v, n), pw = dot(v, w); if (t > 0.15 && t < 0.9) R.push(Math.hypot(pn, pw)); if (pn > 0.35 * Math.hypot(pn, pw) && t > (k ? 0.05 : 0.3) && t < 0.97) L.push(i); }
    R.sort((x, y) => x - y); H.rad.push(R.length ? R[R.length >> 1] : 0.008); H.pad.push(n); H.side.push(L); }
  // the palm: the hand's own skin on the palm side; the heel (by the wrist, both balls), the web (between the thumb's knuckle and the first finger's)
  const W = h.frame.wrist, al = h.along, pa = h.palm, ac = h.across, wb = add(H.J0[0][1].map(x => x / 2), H.J0[1][0], 0.5); H.palmPts = []; H.ball = []; H.heel = []; H.out = []; const web = [];
  for (let i = 0; i < H.N; i++) { const v = sub(H.rest[i], W), x = dot(v, al) / h.HL, y = dot(v, pa), z = dot(sub(H.rest[i], add(W, al, dot(v, al))), ac) / h.HL; if (H.part[i] > 1) continue; web.push([len(sub(H.rest[i], wb)), i]); if (y > 0.002 && x > 0.08) { if (H.part[i] === 1) H.ball.push(i); else H.palmPts.push(i); if (x < 0.3 && H.part[i] === 0) H.heel.push(i); } if (H.part[i] === 0 && z < -0.14 && x > 0.12) H.out.push(i); }
  web.sort((a, b) => a[0] - b[0]); H.web = web.slice(0, 14).map(w => w[1]); return H;
}
// the numbers it's posed by: 0-2 turn, 3-5 place, then thumb (out, across, roll, knuckle, end), then each finger (side, knuckle, middle, end). One unit: a centimetre, or 0.15 radians
export const NX = 27, A1 = 0.15, held = new Float32Array(5).fill(1);
export function pose(H, base, x, out) {
  const h = H, q = new Float64Array(60), set = (k, v) => { q[k * 4] = v[0]; q[k * 4 + 1] = v[1]; q[k * 4 + 2] = v[2]; q[k * 4 + 3] = v[3]; }, td = unit(sub(H.J0[0][3], H.J0[0][0])), sg = h.frame.thumbSign, roll = x[8] * A1;
  set(0, qMul(qAx(h.palm, x[6] * A1 * sg), qMul(qAx(h.across, -x[7] * A1 * sg), qAx(td, roll * 0.35)))); set(1, qMul(qAx(td, roll * 0.65), qAx(h.ax[1], x[9] * A1))); set(2, qAx(h.ax[2], x[10] * A1));
  for (let d = 1; d < 5; d++) { const o = 7 + d * 4; set(d * 3, qMul(qAx(h.palm, x[o] * A1 * sg), qAx(h.ax[d * 3], x[o + 1] * A1))); set(d * 3 + 1, qAx(h.ax[d * 3 + 1], x[o + 2] * A1)); set(d * 3 + 2, qAx(h.ax[d * 3 + 2], x[o + 3] * A1)); }
  const raw = q.slice(); fingerRules(H.D, q, held); let over = 0; for (let k = 0; k < 15; k++) { const c = Math.abs(q[k * 4] * raw[k * 4] + q[k * 4 + 1] * raw[k * 4 + 1] + q[k * 4 + 2] * raw[k * 4 + 2] + q[k * 4 + 3] * raw[k * 4 + 3]); over += 2 * (1 - Math.min(1, c)) * 4; }
  const th = Math.hypot(x[0], x[1], x[2]) * A1, tq = th > 1e-9 ? qAx([x[0] * A1 / th, x[1] * A1 / th, x[2] * A1 / th], th) : [0, 0, 0, 1], RT = mRot(tq, [0, 0, 0]), B = mMul(RT, base.R), c = h.hc, bc = mDir(B, c); B[9] = base.at[0] + x[3] * 0.01 - bc[0]; B[10] = base.at[1] + x[4] * 0.01 - bc[1]; B[11] = base.at[2] + x[5] * 0.01 - bc[2];      // (the palm's middle goes to base.at)
  const M = new Array(31); M[0] = B; for (let d = 0; d < 5; d++) { let m = B; for (let s = 0; s < 3; s++) { const k = d * 3 + s, Q = [q[k * 4], q[k * 4 + 1], q[k * 4 + 2], q[k * 4 + 3]], sn = Q[3] < 0 ? -1 : 1, hq = [Q[0] * sn, Q[1] * sn, Q[2] * sn, Q[3] * sn + 1], l = Math.hypot(...hq); M[16 + k] = mMul(m, mRot(hq.map(v => v / l), h.piv[k])); m = mMul(m, mRot(Q, h.piv[k])); M[1 + k] = m; } }
  const P = out.P || (out.P = new Float64Array(H.N * 3)), PI = h.xi, PW = h.xw;
  for (let i = 0; i < h.n; i++) { const X = h.P[i * 3], Y = h.P[i * 3 + 1], Z = h.P[i * 3 + 2]; let a = 0, b = 0, c2 = 0; for (let c = 0; c < 4; c++) { const w = PW[i * 4 + c]; if (!(w > 0)) continue; const m = M[PI[i * 4 + c]]; a += w * (m[0] * X + m[1] * Y + m[2] * Z + m[9]); b += w * (m[3] * X + m[4] * Y + m[5] * Z + m[10]); c2 += w * (m[6] * X + m[7] * Y + m[8] * Z + m[11]); } P[i * 3] = a; P[i * 3 + 1] = b; P[i * 3 + 2] = c2; }
  for (let i = 0; i < H.edges.length; i++) { const a = H.edges[i][0] * 3, b = H.edges[i][1] * 3, o = (h.n + i) * 3; for (let k = 0; k < 3; k++) P[o + k] = (P[a + k] + P[b + k]) / 2; }
  out.q = q; out.B = B; out.M = M; out.over = over; out.J = H.J0.map((J, d) => J.map((p, k) => mPt(k ? M[d * 3 + k] : M[1 + d * 3], p))); out.pad = H.pad.map((n, i) => mDir(M[1 + i], n)); out.along = mDir(B, h.along); out.palm = mDir(B, h.palm); out.across = mDir(B, h.across); return out;
}

// ---- how far a point is from a shape (+ outside): a grid of it, h apart
export class Field {
  constructor(lo, hi, h) { this.lo = lo; this.h = h; this.n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / h) + 1); this.d = new Float32Array(this.n[0] * this.n[1] * this.n[2]).fill(1); }
  at(x, y, z) { const h = this.h, n = this.n, a = Math.max(0, Math.min(n[0] - 1.001, (x - this.lo[0]) / h)), b = Math.max(0, Math.min(n[1] - 1.001, (y - this.lo[1]) / h)), c = Math.max(0, Math.min(n[2] - 1.001, (z - this.lo[2]) / h)), i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, X = n[1] * n[2], Y = n[2], o = i * X + j * Y + k, d = this.d;
    return ((d[o] * (1 - w) + d[o + 1] * w) * (1 - v) + (d[o + Y] * (1 - w) + d[o + Y + 1] * w) * v) * (1 - u) + ((d[o + X] * (1 - w) + d[o + X + 1] * w) * (1 - v) + (d[o + X + Y] * (1 - w) + d[o + X + Y + 1] * w) * v) * u; }
  clone() { const f = new Field(this.lo, this.lo, this.h); f.n = this.n; f.d = this.d.slice(); return f; }
  join(o) { for (let i = 0; i < this.d.length; i++) if (o.d[i] < this.d[i]) this.d[i] = o.d[i]; return this; }
}
function triDist(T, t, p, o) { const ax = T[t], ay = T[t + 1], az = T[t + 2], e = [T[t + 3] - ax, T[t + 4] - ay, T[t + 5] - az], f = [T[t + 6] - ax, T[t + 7] - ay, T[t + 8] - az], v = [p[0] - ax, p[1] - ay, p[2] - az], a = dot(e, e), b = dot(e, f), c = dot(f, f), d = dot(e, v), g = dot(f, v), det = a * c - b * b; let s = (c * d - b * g) / (det || 1e-20), u = (a * g - b * d) / (det || 1e-20);
  if (s < 0 || u < 0 || s + u > 1 || det < 1e-18) { let best = 1e9; const edge = (s0, u0, s1, u1) => { const px = e[0] * s0 + f[0] * u0, py = e[1] * s0 + f[1] * u0, pz = e[2] * s0 + f[2] * u0, dx = e[0] * (s1 - s0) + f[0] * (u1 - u0), dy = e[1] * (s1 - s0) + f[1] * (u1 - u0), dz = e[2] * (s1 - s0) + f[2] * (u1 - u0), k = Math.max(0, Math.min(1, ((v[0] - px) * dx + (v[1] - py) * dy + (v[2] - pz) * dz) / (dx * dx + dy * dy + dz * dz || 1e-20))), X = px + dx * k - v[0], Y = py + dy * k - v[1], Z = pz + dz * k - v[2], q = X * X + Y * Y + Z * Z; if (q < best) { best = q; s = s0 + (s1 - s0) * k; u = u0 + (u1 - u0) * k; } }; edge(0, 0, 1, 0); edge(0, 0, 0, 1); edge(1, 0, 0, 1); }
  o[0] = v[0] - e[0] * s - f[0] * u; o[1] = v[1] - e[1] * s - f[1] * u; o[2] = v[2] - e[2] * s - f[2] * u; return o[0] * o[0] + o[1] * o[1] + o[2] * o[2]; }
// how many times the shape goes round a place: 1 inside, 0 outside
function winding(T, p) { let w = 0; for (let i = 0; i < T.length; i += 9) { const a = [T[i] - p[0], T[i + 1] - p[1], T[i + 2] - p[2]], b = [T[i + 3] - p[0], T[i + 4] - p[1], T[i + 5] - p[2]], c = [T[i + 6] - p[0], T[i + 7] - p[1], T[i + 8] - p[2]], la = len(a), lb = len(b), lc = len(c); w += 2 * Math.atan2(dot(a, cross(b, c)), la * lb * lc + dot(a, b) * lc + dot(b, c) * la + dot(c, a) * lb); } return w / 4 / Math.PI; }
export function fieldOf(T, lo, hi, h, open = false) {      // T: triangles, nine numbers each. open: not a closed shape (a hand ends at the wrist): which side by the facing alone
  const F = new Field(lo, hi, h), n = F.n, X = n[1] * n[2], Y = n[2], NT = T.length / 9, nr = [], R = 4 * h; for (let t = 0; t < NT; t++) { const o = t * 9; nr.push(unit(cross([T[o + 3] - T[o], T[o + 4] - T[o + 1], T[o + 5] - T[o + 2]], [T[o + 6] - T[o], T[o + 7] - T[o + 1], T[o + 8] - T[o + 2]]))); }
  const run = (use) => { const best = new Float32Array(F.d.length).fill(1e9), side = new Float32Array(F.d.length), o3 = [0, 0, 0]; for (let t = 0; t < NT; t++) { if (!use(t)) continue; const o = t * 9, a = [0, 1, 2].map(k => Math.max(0, Math.floor((Math.min(T[o + k], T[o + 3 + k], T[o + 6 + k]) - R - lo[k]) / h))), b = [0, 1, 2].map(k => Math.min(n[k] - 1, Math.ceil((Math.max(T[o + k], T[o + 3 + k], T[o + 6 + k]) + R - lo[k]) / h)));
      for (let i = a[0]; i <= b[0]; i++) for (let j = a[1]; j <= b[1]; j++) for (let k = a[2]; k <= b[2]; k++) { const p = [lo[0] + i * h, lo[1] + j * h, lo[2] + k * h], nn = nr[t], pl = (p[0] - T[o]) * nn[0] + (p[1] - T[o + 1]) * nn[1] + (p[2] - T[o + 2]) * nn[2]; if (pl > R || pl < -R) continue; const g = i * X + j * Y + k; if (pl * pl > best[g] + 1e-9) continue; const d = triDist(T, o, p, o3); if (d < best[g] - 1e-10 || (d < best[g] + 1e-10 && Math.abs(pl) > Math.abs(side[g]))) { best[g] = Math.min(d, best[g]); side[g] = pl; } } } return [best, side]; };
  let [best, side] = run(() => true); const L = F.d.length, out = new Uint8Array(L);
  if (!open) { const st = [], within = new Uint8Array(L); const wall = (0.9 * h) ** 2, go = g => { if (!out[g] && !within[g] && best[g] > wall) { out[g] = 1; st.push(g); } };
    for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) if (!i || !j || !k || i === n[0] - 1 || j === n[1] - 1 || k === n[2] - 1) { const g = i * X + j * Y + k; if (best[g] < 1e8 || out[g] || within[g]) continue;
      // (the box can cut through the gun: a place on its edge that's deep inside isn't open air, nor is anything joined to it)
      const solid = winding(T, [lo[0] + i * h, lo[1] + j * h, lo[2] + k * h]) > 0.5; go(g); const from = []; while (st.length) { const g = st.pop(); from.push(g); const k = g % Y, j = ((g - k) / Y) % n[1], i = (g - k - j * Y) / X; if (i) go(g - X); if (i < n[0] - 1) go(g + X); if (j) go(g - Y); if (j < n[1] - 1) go(g + Y); if (k) go(g - 1); if (k < n[2] - 1) go(g + 1); } if (solid) for (const q of from) { out[q] = 0; within[q] = 1; } }
    // (only the outside of it: what's inside (a magazine up its well) isn't a surface anybody's hand meets)
    const seen = t => { const o = t * 9; for (const [a, b] of [[1 / 3, 1 / 3], [0.1, 0.1], [0.8, 0.1], [0.1, 0.8]]) for (const e of [1.6, 2.6]) { const p = [0, 1, 2].map(k => Math.round((T[o + k] * (1 - a - b) + T[o + 3 + k] * a + T[o + 6 + k] * b + nr[t][k] * e * h - lo[k]) / h)); if (p.some((v, k) => v < 0 || v >= n[k])) return true; if (out[p[0] * X + p[1] * Y + p[2]]) return true; } return false; };
    [best, side] = run(seen); }
  for (let g = 0; g < L; g++) { const d = best[g] > 1e8 ? 9 : Math.sqrt(best[g]); F.d[g] = open ? (side[g] < 0 ? -d : d) : out[g] ? d : d > 8 ? -9 : side[g] < 0 ? -d : d < 1.5 * h ? d : -d; }
  // (further off: from the next ones along)
  const N26 = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) if (a || b || c) N26.push([a, b, c, h * Math.hypot(a, b, c)]);
  for (const dir of [1, -1]) for (let q = 0; q < L; q++) { const g = dir > 0 ? q : L - 1 - q; if (Math.abs(F.d[g]) < R * 0.9) continue; const k = g % Y, j = ((g - k) / Y) % n[1], i = (g - k - j * Y) / X, sg = F.d[g] < 0 ? -1 : 1; let m = Math.abs(F.d[g]); for (const [a, b, c, w] of N26) { if ((a * X + b * Y + c) * dir > 0) continue; const ii = i + a, jj = j + b, kk = k + c; if (ii < 0 || jj < 0 || kk < 0 || ii >= n[0] || jj >= n[1] || kk >= n[2]) continue; const v = Math.abs(F.d[ii * X + jj * Y + kk]) + w; if (v < m) m = v; } F.d[g] = sg * m; }
  for (let g = 0; g < L; g++) if (Math.abs(F.d[g]) > 1) F.d[g] = Math.sign(F.d[g]) * 0.3;
  return F;
}
// ---- two bones' nearest distance (segments)
export function segDist(p1, q1, p2, q2) { const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b, cl = v => Math.max(0, Math.min(1, v)); let s = den > 1e-12 ? cl((b * f - c * e) / den) : 0, t = (b * s + f) / e; if (t < 0) { t = 0; s = cl(-c / a); } else if (t > 1) { t = 1; s = cl((b - c) / a); } return len(sub(add(p1, d1, s), add(p2, d2, t))); }

// ---- the solving: least squares, every number nudged in turn (Levenberg-Marquardt)
export function solve(H, F, goal, o = {}) {
  let PW = 2.5; const S = {}, base = goal.base(H), D = new Float64Array(H.N), R = [];
  const low = (L, n = 4) => { const a = []; for (const i of L) { const d = D[i]; if (a.length < n) { a.push(d); a.sort((x, y) => x - y); } else if (d < a[n - 1]) { a[n - 1] = d; a.sort((x, y) => x - y); } } return a.length ? a.reduce((s, v) => s + v, 0) / a.length * 1000 : 0; };
  const K = { S, H, D, low, r: (w, v) => R.push(w * v), pt: (w, p, t) => { for (let k = 0; k < 3; k++) R.push(w * (p[k] - t[k]) * 1000); }, seg: (d, k) => H.side[d * 3 + k], rad: (d, k) => H.rad[d * 3 + k] * 1000, mid: (d, k, t = 0.5) => add(S.J[d][k].map(v => v * (1 - t)), S.J[d][k + 1], t), skin: (d, k, t = 0.6) => add(add(S.J[d][k].map(v => v * (1 - t)), S.J[d][k + 1], t), S.pad[d * 3 + k], H.rad[d * 3 + k]),
    gap: (d, k, e, j) => segDist(S.J[d][k], S.J[d][k + 1], S.J[e][j], S.J[e][j + 1]) * 1000 - (H.rad[d * 3 + k] + H.rad[e * 3 + j]) * 1000 };
  const f = (x) => { R.length = 0; pose(H, base, x, S); const P = S.P, pen = new Float64Array(16), N = H.N; for (let i = 0; i < N; i++) { const d = D[i] = F.at(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), v = 0.0003 - d; if (v > 0) pen[H.part[i]] += v * v * 1e6; }
    for (let p = 0; p < 16; p++) R.push(PW * Math.sqrt(pen[p] + 1e-6)); R.push(6 * S.over);
    for (let d = 1; d < 5; d++) for (let e = d + 1; e < 5; e++) for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { if (e === d + 1 && k === 0 && j === 0) continue; const g = K.gap(d, k, e, j) + 1; if (g < 0) R.push(2 * g); else R.push(0); }
    for (let k = 1; k < 3; k++) for (let d = 1; d < 5; d++) for (let j = 0; j < 3; j++) { const g = K.gap(0, k, d, j) + 0.8; R.push(g < 0 && !(k === 1 && d === 1 && j === 0) ? 2 * g : 0); }
    for (let d = 0; d < 5; d++) { const q = d ? 7 + d * 4 : 6, n = d ? 4 : 5; for (let k = 0; k < n; k++) R.push(0.04 * x[q + k]); if (d) R.push(0.35 * Math.max(0, x[q + 3] - x[q + 2] * 1.05 - 1) + 0.12 * (x[q + 3] - 0.6 * x[q + 2])); }
    for (let i = 6; i < NX; i++) { const [a, b] = i < 11 ? [[-5, 5], [-5, 6], [-6, 6], [-1, 6.5], [-1, 8.5]][i - 6] : [[-2, 2], [-2, 10.3], [0, 12], [-0.3, 8.5]][(i - 11) % 4]; R.push(3 * (x[i] < a ? x[i] - a : x[i] > b ? x[i] - b : 0)); }
    goal.want(K, x); let c = 0; for (const v of R) c += v * v; return c; };
  // (soft at first, a finger able to pass through to the side it belongs on, then harder; then nudged and settled again a few times, the best kept)
  const run = (x, iters) => { let c = f(x), lam = 1, r0 = Float64Array.from(R);
    for (let it = 0; it < iters; it++) { const m = r0.length, J = []; for (let j = 0; j < NX; j++) { const xx = x.slice(), e = 0.02; xx[j] += e; f(xx); const r = new Float64Array(m); for (let i = 0; i < m; i++) r[i] = (R[i] - r0[i]) / e; J.push(r); }
      const A = [], g = []; for (let a = 0; a < NX; a++) { A.push(new Float64Array(NX)); let s = 0; for (let i = 0; i < m; i++) s += J[a][i] * r0[i]; g.push(s); for (let b = 0; b <= a; b++) { let t = 0; for (let i = 0; i < m; i++) t += J[a][i] * J[b][i]; A[a][b] = t; A[b][a] = t; } }
      let ok = false; const c0 = c; for (let tr = 0; tr < 9; tr++) { const dx = chol(A, g, lam); if (!dx) { lam *= 4; continue; } const l = Math.max(...dx.map(Math.abs)), k = l > 1.2 ? 1.2 / l : 1, xn = x.map((v, i) => v - dx[i] * k), cn = f(xn); if (cn < c) { x.set(xn); c = cn; r0 = Float64Array.from(R); lam = Math.max(1e-4, lam * 0.4); ok = true; break; } lam *= 3; }
      if (!ok || (c0 - c < 3e-4 * c0 && it > 6)) break; } return c; };
  let best = null, seed = o.seed || 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1, hard = o.pen || 4;
  for (const s0 of goal.starts) { const x = Float64Array.from({ length: NX }, (_, i) => s0[i] || 0); for (const w of [0.15, 0.5, 1.5, hard, hard * 2.5]) { PW = w; run(x, 25); } const c = f(x); if (!best || c < best.c) best = { c, x: x.slice() }; }
  for (let k = 0; k < (o.tries ?? 14); k++) { const a = k % 2 ? 0.5 : 1, x = best.x.map((v, i) => v + rnd() * a * (i < 6 ? 0.5 : 1)); for (const w of [k % 3 ? 1 : 0.3, hard, hard * 2.5]) { PW = w; run(x, 25); } const c = f(x); if (c < best.c) best = { c, x: x.slice() }; }
  PW = hard * 2.5; best.c = run(best.x, 60);
  f(best.x); let pen = 0, pp = -1; for (let i = 0; i < H.N; i++) if (-D[i] > pen) { pen = -D[i]; pp = H.part[i]; }
  const seg = []; for (let d = 0; d < 5; d++) seg.push([0, 1, 2].map(k => +low(K.seg(d, k), 3).toFixed(1)));
  return { c: best.c, x: best.x, S, D, pen: pen * 1000, penAt: pp, seg, palm: low(H.palmPts), ball: low(H.ball), K };
}
// the first finger alone moved on to the trigger (at), the rest of the hand as it is (r, from solve): its three joints' turns, and how far off it is (mm)
export function pull(H, F, goal, r, at) {
  const S = {}, base = goal.base(H), x = Float64Array.from(r.x), T = [...H.side[3], ...H.side[4], ...H.side[5]], sk = (d, k, t) => add(add(S.J[d][k].map(v => v * (1 - t)), S.J[d][k + 1], t), S.pad[d * 3 + k], H.rad[d * 3 + k]); let off = 0;
  let W = 6; const f = (x) => { pose(H, base, x, S); let c = 36 * S.over * S.over; for (let i = 0; i < H.N; i++) if (H.part[i] >= 4 && H.part[i] <= 6) { const d = 0.0003 - F.at(S.P[i * 3], S.P[i * 3 + 1], S.P[i * 3 + 2]); if (d > 0) c += W * d * d * 1e6; }
    for (const e of [0, 2]) for (let k = 0; k < 3; k++) for (let j = 1; j < 3; j++) { const g = segDist(S.J[1][k], S.J[1][k + 1], S.J[e][j], S.J[e][j + 1]) * 1000 - (H.rad[3 + k] + H.rad[e * 3 + j]) * 1000 + 1; if (g < 0) c += 2 * g * g; }
    const p = sk(1, 2, 0.55), v = sub(p, at), u = unit(sub(S.J[1][3], S.J[1][2])); v[0] = Math.sign(v[0]) * Math.max(0, Math.abs(v[0]) - 0.005); off = Math.hypot(...v) * 1000; c += off * off + (u[1] * 6) ** 2; return c + 3 * (Math.max(0, x[13] - 10.3, -x[13]) ** 2 + Math.max(0, x[12] - 10.3, -2 - x[12]) ** 2 + Math.max(0, x[14] - 8.5, -0.3 - x[14]) ** 2 + Math.max(0, Math.abs(x[11]) - 2) ** 2); };
  // (looked for all over first, lightly, then the likeliest settled: the trigger guard's in the way from where the finger lies)
  W = 0.5; const all = []; for (const a of [-1.5, 0, 1.5]) for (const b of [-1.5, 0, 1.5, 3, 4.5, 6]) for (const c of [0, 2, 4, 6, 8]) for (const d of [0, 2, 4]) { const y = x.slice(); [a, b, c, d].forEach((v, k) => y[11 + k] = v); all.push([f(y), y]); }
  let best = null; for (const [, y] of all.sort((a, b) => a[0] - b[0]).filter((_, i) => i % 4 === 0).slice(0, 8)) { let c; for (W of [0.5, 6]) { c = f(y); let h = 1; while (h > 0.01) { let ok = false; for (let k = 11; k < 15; k++) for (const g of [h, -h]) { y[k] += g; const n = f(y); if (n < c) { c = n; ok = true; } else y[k] -= g; } if (!ok) h /= 2; } } if (!best || c < best.c) best = { c, y }; }
  f(best.y); return { off, q: Array.from(S.q.slice(12, 24), v => Math.round(v * 1e5) / 1e5), S };
}
function chol(A, g, lam) { const n = NX, L = Array.from({ length: n }, () => new Float64Array(n)), y = new Float64Array(n), x = new Array(n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j] + (i === j ? lam * (A[i][i] * 0.1 + 0.05) : 0); for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (s <= 0) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j]; } for (let i = 0; i < n; i++) { let s = g[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; } for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; } return x; }
// a hand's skin as it's posed, as triangles; and the turn and place that bring its own space's three ways onto three in the gun's
export const skinTris = (H, S) => { const T = new Float64Array(H.tri.length * 3); H.tri.forEach((v, i) => { for (let k = 0; k < 3; k++) T[i * 3 + k] = S.P[v * 3 + k]; }); return T; };
export function baseFrom(H, along, palm, at) { const a = unit(along), p = unit(add(palm, a, -dot(palm, a))), w = cross(a, p), a0 = H.along, p0 = unit(add(H.palm, a0, -dot(H.palm, a0))), w0 = cross(a0, p0), R = new Array(12).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i * 3 + j] = a[i] * a0[j] + p[i] * p0[j] + w[i] * w0[j]; return { R, at }; }
// as the game keeps it: how deep, the gun (in its grip's own frame, Fm, sixteen numbers) as the hand has it, the fifteen joints
export function kept(H, r, Fm) { const B = r.S.B, I = [B[0], B[3], B[6], B[1], B[4], B[7], B[2], B[5], B[8]], t = mDir([...I, 0, 0, 0], [B[9], B[10], B[11]]), F = [Fm[0], Fm[4], Fm[8], Fm[1], Fm[5], Fm[9], Fm[2], Fm[6], Fm[10], Fm[12], Fm[13], Fm[14]], m = mMul([...I, -t[0], -t[1], -t[2]], F), r5 = v => Math.round(v * 1e5) / 1e5;
  return [r.pen / 1000, m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, m[9], m[10], m[11], 1, ...r.S.q].map(r5); }
