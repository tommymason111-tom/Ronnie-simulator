// ROCKET LEAGUE's build tools (tools/salad/cars.mjs, bowl.mjs): things said as sums ("how far is this spot from it"), melted together, cut and rounded, then
// made into triangles, thinned out, shaded by rays and packed small. Node only, nothing the game loads.
//   MESHOPT=<folder of the meshoptimizer package> if it isn't in tools/node_modules
import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
import { Rays, hemi, frame } from '../cage/shapes.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); export const ROOT = path.resolve(HERE, '../..');
const at = process.env.MESHOPT || path.join(ROOT, 'tools/node_modules/meshoptimizer');
export const { MeshoptEncoder: ENC, MeshoptSimplifier: SIM, MeshoptDecoder: DEC } = await import(pathToFileURL(path.join(at, 'index.module.js')).href); await ENC.ready; await SIM.ready; await DEC.ready; SIM.useExperimentalFeatures = true;
const { sin, cos, PI, hypot, max, min, abs, floor, ceil, sqrt, round, atan2, sign } = Math;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// a colour as light: '#ff8800' or 0xff8800 or already [r, g, b]
export const col = (c) => { if (Array.isArray(c)) return c; const v = typeof c === 'string' ? parseInt(c.slice(1), 16) : c, f = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return [f(v >> 16 & 255), f(v >> 8 & 255), f(v & 255)]; };

// ---------------------------------------------------------------- the sums: each takes a spot (x, y, z) and says how far off it is, less than nothing inside
export const sphere = (x0, y0, z0, r) => (x, y, z) => hypot(x - x0, y - y0, z - z0) - r;
export const egg = (x0, y0, z0, a, b, c) => (x, y, z) => { const X = (x - x0) / a, Y = (y - y0) / b, Z = (z - z0) / c, k = hypot(X, Y, Z); if (k < 1e-6) return -min(a, b, c); return k * (k - 1) / hypot(X / a, Y / b, Z / c); };
export const box = (x0, y0, z0, w, h, d, r = 0.02) => { const a = w / 2 - r, b = h / 2 - r, c = d / 2 - r; return (x, y, z) => { const X = abs(x - x0) - a, Y = abs(y - y0) - b, Z = abs(z - z0) - c; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r; }; };
export const rod = (a, b, r0, r1 = r0) => { const d = sub(b, a), l = dot(d, d) || 1; return (x, y, z) => { const p = [x - a[0], y - a[1], z - a[2]], t = clamp(dot(p, d) / l); return hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - lerp(r0, r1, t); }; };
// (a drum: along axis 0, 1 or 2, half its length h, its edge rounded by e)
export const drum = (x0, y0, z0, ax, r, h, e = 0.01) => (x, y, z) => { const p = [x - x0, y - y0, z - z0], l = abs(p[ax]) - h + e, q = hypot(p[(ax + 1) % 3], p[(ax + 2) % 3]) - r + e; return min(max(l, q), 0) + hypot(max(l, 0), max(q, 0)) - e; };
export const ring = (x0, y0, z0, ax, R, r) => (x, y, z) => { const p = [x - x0, y - y0, z - z0]; return hypot(hypot(p[(ax + 1) % 3], p[(ax + 2) % 3]) - R, p[ax]) - r; };
// a flat outline ([[a, b], ...]), and how far from it
export const outline = (P) => (x, y) => { let d = 1e9, s = 1; for (let i = 0, j = P.length - 1, n = P.length; i < n; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1)), dx = wx - ex * t, dy = wy - ey * t; d = min(d, dx * dx + dy * dy); const a = y >= ay, b = y < by, c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * sqrt(d); };
// the same with its corners drawn as a curve through the points (closed, or open)
export const curve = (P, n = 6, open = false) => { const o = [], N = P.length, g = (i) => open ? P[clamp(i, 0, N - 1)] : P[(i + N) % N]; for (let i = 0; i < (open ? N - 1 : N); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } if (open) o.push(P[N - 1].slice()); return o; };
// a car's shape as three drawings: from the side (z, y), from above (z, how wide), and from the front (how wide, y); r: how soft the edges between them are
export const drawn = (side, top, front, r = 0.05) => { const s = side && outline(side), t = top && outline([...top, ...top.slice().reverse().map(([z, x]) => [z, -x])]), f = front && outline([...front, ...front.slice().reverse().map(([x, y]) => [-x, y])]); return (x, y, z) => { let d = s ? s(z, y) : -1e9; if (t) d = smax(d, t(z, x), r); if (f) d = smax(d, f(x, y), r); return d; }; };
export const lathe = (P, x0, y0, z0, ax) => { const f = outline([...P, ...P.slice().reverse().map(([r, h]) => [-r, h])]); return (x, y, z) => { const p = [x - x0, y - y0, z - z0]; return f(hypot(p[(ax + 1) % 3], p[(ax + 2) % 3]), p[ax]); }; };
export const smin = (a, b, k) => { if (!k) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * h * k / 6; }, smax = (a, b, k) => -smin(-a, -b, k);
export const join = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k); return d; };
export const cut = (k, a, ...f) => (x, y, z) => { let d = a(x, y, z); for (const q of f) d = smax(d, -q(x, y, z), k); return d; };
export const both = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smax(d, f[i](x, y, z), k); return d; };
export const mirror = (f) => (x, y, z) => f(abs(x), y, z), grow = (f, r) => (x, y, z) => f(x, y, z) - r, skin = (f, t) => (x, y, z) => abs(f(x, y, z)) - t;
export const moved = (f, x0, y0, z0, rx = 0, ry = 0, rz = 0) => { const M = turn(rx, ry, rz); return (x, y, z) => { x -= x0; y -= y0; z -= z0; return f(M[0] * x + M[3] * y + M[6] * z, M[1] * x + M[4] * y + M[7] * z, M[2] * x + M[5] * y + M[8] * z); }; };
// a turn: round x, then y, then z, as nine numbers (rows)
export const turn = (rx, ry, rz) => { const a = cos(rx), b = sin(rx), c = cos(ry), d = sin(ry), e = cos(rz), f = sin(rz); return [c * e, b * d * e - a * f, a * d * e + b * f, c * f, b * d * f + a * e, a * d * f - b * e, -d, b * c, a * c]; };
export const by = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]];

const G = 4e-4; export const slope = (f, x, y, z, e = G) => norm([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);

// ---------------------------------------------------------------- a sum made into triangles: cells of a grid it goes through, each one's corner put where the
// flat bits either side of it meet (so an edge stays an edge). -> { P: [[x, y, z]], T: [a, b, c, ...] }
export function net(f, lo, hi, cell) {
  const n = [0, 1, 2].map(k => ceil((hi[k] - lo[k]) / cell)), [nx, ny, nz] = n, sx = nx + 1, sy = ny + 1, V = new Float32Array(sx * sy * (nz + 1)), id = (i, j, k) => i + sx * (j + sy * k);
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) V[id(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const P = [], C = new Int32Array(sx * sy * (nz + 1)).fill(-1), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v = [0, 1, 2, 3, 4, 5, 6, 7].map(q => V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]); let m = 0; for (const q of v) if (q < 0) m++; if (!m || m === 8) continue;
    const pts = [], o = [lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell]; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]), A = [a & 1, a >> 1 & 1, a >> 2], B = [b & 1, b >> 1 & 1, b >> 2]; pts.push([0, 1, 2].map(q => o[q] + cell * lerp(A[q], B[q], t))); }
    const c = [0, 1, 2].map(q => pts.reduce((s, p) => s + p[q], 0) / pts.length), L = 0.06; let a00 = L, a01 = 0, a02 = 0, a11 = L, a12 = 0, a22 = L, b0 = 0, b1 = 0, b2 = 0;      // (least squares: the spot nearest all their flat bits, held to the middle of them)
    for (const p of pts) { const g = slope(f, p[0], p[1], p[2]), d = dot(g, sub(p, c)); a00 += g[0] * g[0]; a01 += g[0] * g[1]; a02 += g[0] * g[2]; a11 += g[1] * g[1]; a12 += g[1] * g[2]; a22 += g[2] * g[2]; b0 += g[0] * d; b1 += g[1] * d; b2 += g[2] * d; }
    const D = a00 * (a11 * a22 - a12 * a12) - a01 * (a01 * a22 - a12 * a02) + a02 * (a01 * a12 - a11 * a02), x = (b0 * (a11 * a22 - a12 * a12) - a01 * (b1 * a22 - a12 * b2) + a02 * (b1 * a12 - a11 * b2)) / D, y = (a00 * (b1 * a22 - a12 * b2) - b0 * (a01 * a22 - a12 * a02) + a02 * (a01 * b2 - b1 * a02)) / D, z = (a00 * (a11 * b2 - b1 * a12) - a01 * (a01 * b2 - b1 * a02) + b0 * (a01 * a12 - a11 * a02)) / D;
    const p = [c[0] + x, c[1] + y, c[2] + z].map((q, w) => clamp(q, o[w] - cell * 0.1, o[w] + cell * 1.1)); C[id(i, j, k)] = P.length; P.push(p); }
  const T = [], quad = (a, b, c, d, w) => { if (min(a, b, c, d) < 0) return; if (w) [b, d] = [d, b]; const l = (p, q) => hypot(...sub(P[p], P[q])); if (l(a, c) <= l(b, d)) T.push(a, b, c, a, c, d); else T.push(b, c, d, b, d, a); };
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = V[id(i, j, k)] < 0;
    if (i < nx && j && k && v !== V[id(i + 1, j, k)] < 0) quad(C[id(i, j - 1, k - 1)], C[id(i, j, k - 1)], C[id(i, j, k)], C[id(i, j - 1, k)], !v);
    if (j < ny && i && k && v !== V[id(i, j + 1, k)] < 0) quad(C[id(i - 1, j, k - 1)], C[id(i - 1, j, k)], C[id(i, j, k)], C[id(i, j, k - 1)], !v);
    if (k < nz && i && j && v !== V[id(i, j, k + 1)] < 0) quad(C[id(i - 1, j - 1, k)], C[id(i, j - 1, k)], C[id(i, j, k)], C[id(i - 1, j, k)], !v); }
  return { P, T };
}
// cut along where a sum's nothing, so a colour stops on a line
export function split(m, g) {
  const { P } = m, S = P.map(p => g(p[0], p[1], p[2])), T = [], M = new Map(), mid = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let i = M.get(k); if (i === undefined) { const t = clamp(S[a] / (S[a] - S[b]), 0.02, 0.98); i = P.length; P.push(mix(P[a], P[b], t)); S.push(0); M.set(k, i); } return i; };
  for (let i = 0; i < m.T.length; i += 3) { const t = [m.T[i], m.T[i + 1], m.T[i + 2]], s = t.map(q => abs(S[q]) < 2e-4 ? 0 : sign(S[q])); if (!(s.includes(1) && s.includes(-1))) { T.push(...t); continue; }
    if (s.includes(0)) { const k = s.indexOf(0), [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], q = mid(b, c); T.push(a, b, q, a, q, c); continue; }
    const k = s[0] === s[1] ? 2 : s[1] === s[2] ? 0 : 1, [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], q = mid(a, b), r = mid(a, c); T.push(a, q, r, q, b, c, q, c, r); }
  m.T = T; return m;
}

// ---------------------------------------------------------------- a pile of finished corners: v: { p, n, c, m: [gloss, metal, light], t: which picture, uv, part, w, a }
export class Pile {
  constructor() { this.v = []; this.i = []; }
  get tris() { return this.i.length / 3; }
  // a sum, as triangles in this pile. o: cell (how fine), tris (how many to end up with), cuts ([sums to split along]), mat: a material, or (p, n) => one; err: how far out thinning may go, m; crease: how sharp a corner stays one, degrees
  solid(f, lo, hi, o) {
    const m = net(f, lo, hi, o.cell || 0.015); for (const g of o.cuts || []) split(m, g); return this.take(m, (p, q) => { const e = 0.3; return slope(f, lerp(p[0], q[0], e), lerp(p[1], q[1], e), lerp(p[2], q[2], e)); }, o);
  }
  // triangles from anywhere: way(p, middle of the triangle) says which way out is there
  take(m, way, o) {
    const { P, T } = m, V = [], I = [], seen = new Map(), cr = cos((o.crease || 32) * PI / 180), pick = typeof o.mat === 'function' ? o.mat : () => o.mat;
    for (let i = 0; i < T.length; i += 3) { const t = [T[i], T[i + 1], T[i + 2]], q = [0, 1, 2].map(k => (P[t[0]][k] + P[t[1]][k] + P[t[2]][k]) / 3), fn = cross(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]])); if (hypot(...fn) < 1e-12) continue; const mt = pick(q, norm(fn));
      for (const k of t) { const n = way ? way(P[k], q) : norm(fn); let l = seen.get(k); if (!l) seen.set(k, l = []); let g = l.find(e => e.mt === mt && dot(norm(e.s), n) > cr); if (!g) { g = { mt, s: [0, 0, 0], i: V.length }; l.push(g); V.push({ p: P[k], g }); } g.s = add(g.s, n); I.push(g.i); } }
    for (const v of V) { v.n = norm(v.g.s); v.mt = v.g.mt; delete v.g; } const [A, B] = thin(V, I, o.tris || 0, o.err ?? 0.004, o.keep), k0 = this.v.length; for (const v of A) this.v.push(finish(v, o)); for (const i of B) this.i.push(k0 + i); return this;
  }
  // a surface that's a sum of two numbers, (u, v) => a spot, both 0 to 1; anticlockwise seen from outside
  sheet(f, nu, nv, o = {}) {
    const k0 = this.v.length, e = 1e-3, R = o.uv || [0, 0, 1, 1]; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v); let n = o.n ? o.n(u, v, p) : norm(cross(sub(f(min(1, u + e), v), f(max(0, u - e), v)), sub(f(u, min(1, v + e)), f(u, max(0, v - e))))); if (o.flip) n = n.map(x => -x); this.v.push(finish({ p, n, mt: typeof o.mat === 'function' ? o.mat(p, n, u, v) : o.mat, uv: o.t || o.uv ? [lerp(R[0], R[2], u), lerp(R[3], R[1], v)] : undefined }, o)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k0 + j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1; if (o.flip) this.i.push(a, c, b, a, d, c); else this.i.push(a, b, c, a, c, d); } return this;
  }
  // a tube along a line of spots; r: a number, or (t) => one
  tube(L, r, seg, o = {}) {
    const n = L.length, R = typeof r === 'function' ? r : () => r; let x = null; const F = L.map((p, i) => { const d = norm(sub(L[min(n - 1, i + 1)], L[max(0, i - 1)])); x = x ? norm(sub(x, d.map(v => v * dot(x, d)))) : norm(cross(abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)); return [x, cross(d, x), d]; });
    this.sheet((u, v) => { const q = v * (n - 1), i = min(n - 2, floor(q)), t = q - i, a = u * 2 * PI, [X, Y] = [0, 1].map(k => mix(F[i][k], F[i + 1][k], t)), c = mix(L[i], L[i + 1], t), k = R(v); return add(add(c, X, cos(a) * k), Y, sin(a) * k); }, seg, n - 1, { ...o, n: (u, v) => { const i = round(v * (n - 1)), a = u * 2 * PI; return norm(add(F[i][0].map(q => q * cos(a)), F[i][1], sin(a))); } });
    if (o.caps !== false) for (const e of [0, n - 1]) { const k0 = this.v.length, d = F[e][2].map(v => e ? v : -v), k = R(e ? 1 : 0); if (k < 1e-4) continue; this.v.push(finish({ p: L[e], n: d, mt: o.mat }, o)); for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * PI; this.v.push(finish({ p: add(add(L[e], F[e][0], cos(a) * k), F[e][1], sin(a) * k), n: d, mt: o.mat }, o)); } for (let i = 0; i < seg; i++) e ? this.i.push(k0, k0 + 1 + i, k0 + 2 + i) : this.i.push(k0, k0 + 2 + i, k0 + 1 + i); } return this;
  }
  // a shape turned on a lathe: P: [[r, h], ...] going up its outside; ax: the way it stands (0, 1 or 2); a corner sharper than 35 degrees stays one
  turned(P, x0, y0, z0, ax, seg, o = {}) {
    const put = (r, a, h) => { const p = [0, 0, 0]; p[ax] = h; p[(ax + 1) % 3] = r * cos(a); p[(ax + 2) % 3] = r * sin(a); return [p[0] + x0, p[1] + y0, p[2] + z0]; };
    const D = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[i + 1][0] - P[i][0], b = P[i + 1][1] - P[i][1], l = hypot(a, b) || 1; D.push([b / l, -a / l]); } const at = (i, j) => { const a = D[clamp(i, 0, D.length - 1)], b = D[clamp(j, 0, D.length - 1)]; if (a[0] * b[0] + a[1] * b[1] < 0.82) return null; const l = hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    for (let i = 0; i + 1 < P.length; i++) { const na = at(i - 1, i) || D[i], nb = at(i, i + 1) || D[i], mt = o.mats ? o.mats[i] : o.mat, k0 = this.v.length; if (hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) < 1e-6) continue;
      for (const [q, n, t] of [[P[i], na, 0], [P[i + 1], nb, 1]]) for (let s = 0; s <= seg; s++) { const a = s / seg * 2 * PI, N = put(n[0], a, n[1]); this.v.push(finish({ p: put(q[0], a, q[1]), n: norm([N[0] - x0, N[1] - y0, N[2] - z0]), mt, uv: o.wrap ? [lerp(o.wrap[0], o.wrap[2], s / seg), lerp(o.wrap[3], o.wrap[1], clamp((q[1] - o.span[0]) / (o.span[1] - o.span[0])))] : undefined }, { ...o, t: o.wrap && (!o.only || o.only.includes(i)) ? o.t : 0 })); }
      for (let s = 0; s < seg; s++) { const a = k0 + s, b = a + 1, c = a + seg + 1, d = c + 1; if (P[i][0] > 1e-6) this.i.push(a, b, d); if (P[i + 1][0] > 1e-6) this.i.push(a, d, c); } } return this;
  }
  // a picture laid on a sum: from o0 + u * du + v * dv, going `dir` till it's there, and lifted a hair off it. R: where the picture is on the sheet, 0 to 1
  decal(f, o0, du, dv, dir, nu, nv, R, o = {}) {
    dir = norm(dir); const lift = o.lift ?? 0.0022, at = (u, v) => { let p = add(add(o0, du, u - 0.5), dv, v - 0.5); for (let i = 0; i < 80; i++) { const d = f(p[0], p[1], p[2]); if (d < 2e-4) break; p = add(p, dir, d * 0.8); } const n = slope(f, p[0], p[1], p[2]); return [add(p, n, lift), n]; };
    const flip = dot(cross(du, dv), dir) > 0, k0 = this.v.length; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, n] = at(i / nu, j / nv); this.v.push(finish({ p, n, mt: o.mat, uv: [lerp(R[0], R[2], i / nu), lerp(R[3], R[1], j / nv)] }, { ...o, t: 1 })); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k0 + j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1; if (flip) this.i.push(a, c, b, a, d, c); else this.i.push(a, b, c, a, c, d); } return this;
  }
  // everything put in by f moved, turned (radians, round x then y then z) and sized
  put(x, y, z, rx, ry, rz, k, f) { const a = this.v.length; f(); const M = turn(rx, ry, rz); for (let i = a; i < this.v.length; i++) { const v = this.v[i], p = by(M, v.p.map((q, j) => q * (Array.isArray(k) ? k[j] : k))); v.p = [p[0] + x, p[1] + y, p[2] + z]; v.n = norm(by(M, Array.isArray(k) ? v.n.map((q, j) => q / k[j]) : v.n)); } return this; }
  // and the same again the other way round
  twice(f) { const a = this.v.length, b = this.i.length; f(1); const n = this.v.length, m = this.i.length; for (let i = a; i < n; i++) { const v = this.v[i]; this.v.push({ ...v, p: [-v.p[0], v.p[1], v.p[2]], n: [-v.n[0], v.n[1], v.n[2]] }); } for (let i = b; i < m; i += 3) this.i.push(this.i[i] + n - a, this.i[i + 2] + n - a, this.i[i + 1] + n - a); return this; }
  with(d, f) { const a = this.v.length; f(); for (let i = a; i < this.v.length; i++) Object.assign(this.v[i], typeof d === 'function' ? d(this.v[i]) : d); return this; }
  // (ghost: a small thing that throws no shade on anything else)
  // how much of the sky each corner sees, by rays through all of it (o.floor: there's ground at this height). dirs: how many
  shade({ n = 48, far = 0.8, floor: F = null, lift = 0.003, solid = null, under = 0.35 } = {}) {
    const src = solid || this, R = new Rays([src.v.some(v => v.ghost) ? { v: src.v, i: src.i.filter((_, k, l) => !src.v[l[k - k % 3]].ghost) } : src]), D = hemi(n), seen = new Map(); let k = 0; for (const v of this.v) { if (v.a !== undefined && v.a !== null) continue; const key = v.p.map(x => round(x * 2000)).join() + v.n.map(x => round(x * 12)).join(); let a = seen.get(key); if (a === undefined) { const [x, y] = frame(v.n), o = add(v.p, v.n, lift); let s = 0;
      for (const h of D) { const d = [0, 1, 2].map(q => x[q] * h[0] + y[q] * h[1] + v.n[q] * h[2]); let t = R.hit(o, d, far), g = 1; if (F !== null && d[1] < -1e-3) { const q = (F - o[1]) / d[1]; if (q < far * 3 && (!t || q < t)) { g = lerp(under, 1, clamp(q / (far * 3))); t = 0; } } s += t ? 0.75 * (t / far) ** 1.5 : g; } a = s / n; seen.set(key, a); k++; } v.a = a; }
    // (a corner buried in something else sees nothing, and would drag its dark right across a long triangle: it takes after the corners it's joined to)
    for (let q = 0; q < 2; q++) { const S = new Map(); for (let i = 0; i < this.i.length; i += 3) for (let j = 0; j < 3; j++) { const v = this.v[this.i[i + j]]; if (v.a >= 0.07) continue; for (const h of [1, 2]) { const w = this.v[this.i[i + (j + h) % 3]].a; if (w < 0.07) continue; const e = S.get(v) || [0, 0]; e[0] += w; e[1]++; S.set(v, e); } } for (const [v, [a, b]] of S) v.a = a / b * 0.85; }
    return this;
  }
}
const finish = (v, o) => { const mt = v.mt || PLAIN; return { p: v.p, n: v.n, c: mt.c, m: [mt.gloss ?? 0.4, mt.metal ?? 0, mt.em ?? 0], t: o.t || mt.t || 0, s: o.t ? 0 : mt.s || 0, uv: v.uv || mt.uv || [0, 0], part: o.part || 0, w: typeof o.w === 'function' ? o.w(v.p) : o.w ?? 1, a: mt.em > 0.9 ? 1 : v.a }; }, PLAIN = { c: [0.5, 0.5, 0.5] };
// fewer triangles over the same corners: edges, colours and which way things face are kept as near as they can be
export function thin(V, I, tris, err, keep, flags = ['Prune']) {
  if (!tris || I.length <= tris * 3) { const u = new Map(), A = [], B = I.map(i => { let k = u.get(i); if (k === undefined) { u.set(i, k = A.length); A.push(V[i]); } return k; }); return [A, B]; }
  const n = V.length, P = new Float32Array(n * 3), K = 6, A = new Float32Array(n * K), ids = new Map(); V.forEach((v, i) => { P.set(v.p, i * 3); const k = keep ? keep(v.p) : 1; A.set([v.n[0] * k, v.n[1] * k, v.n[2] * k, ...(v.mt && v.mt.c || [0, 0, 0])], i * K); }); void ids;
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const v of V) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], v.p[k]); hi[k] = max(hi[k], v.p[k]); } const size = max(...sub(hi, lo)) || 1;
  const [L] = SIM.simplifyWithAttributes(new Uint32Array(I), P, 3, A, K, [0.12, 0.12, 0.12, 0.1, 0.1, 0.1], null, tris * 3, err / size, flags); return thin(V, [...L], 0);
}

// ---------------------------------------------------------------- packed: corners in the order a chip likes, squeezed by meshopt
export class File {
  constructor() { this.chunks = []; this.off = 0; this.head = {}; }
  put(b) { const o = this.off, B = Buffer.from(b.buffer || b, b.byteOffset || 0, b.byteLength ?? b.length), p = (4 - B.length % 4) % 4; this.chunks.push(B, Buffer.alloc(p)); this.off += B.length + p; return [o, B.length]; }
  // a pile as a mesh. A: { name: [type, how many, (v) => values] }, each one a stretch of 4 or 8 bytes; S: steps to a metre
  mesh(name, V, I, A, S) {
    const T = { u8: [Uint8Array, 1], i8: [Int8Array, 1], u16: [Uint16Array, 2], i16: [Int16Array, 2] }, idx = new Uint32Array(I), [map, n] = ENC.reorderMesh(idx, true, true), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; if (n > 65535) throw new Error(name + ': too many corners ' + n);
    const at = {}, M = { n, s: S, i: [idx.length, ...this.put(ENC.encodeIndexBuffer(new Uint8Array(new Uint16Array(idx).buffer), idx.length, 2))], a: at }; V.forEach((v, i) => { if (map[i] !== 0xffffffff && map[i] !== undefined) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], v.p[k]); hi[k] = max(hi[k], v.p[k]); } });
    for (const [k, [t, c, f, raw]] of Object.entries(A)) { const [C, b] = T[t], st = b * c, a = new C(n * c), top = { u8: [0, 255], i8: [-127, 127], u16: [0, 65535], i16: [-32767, 32767] }[t]; if (st % 4) throw new Error(k + ': not a stretch of four'); V.forEach((v, i) => { const o = map[i]; if (o === undefined || o === 0xffffffff) return; const x = f(v); for (let q = 0; q < c; q++) { const y = round(x[q] || 0); if (t === 'i16' && abs(y) > 32767) throw new Error(name + '.' + k + ': too far out ' + v.p); a[o * c + q] = clamp(y, ...top); } });
      at[k] = [t, c, raw ? 0 : 1, ...this.put(ENC.encodeVertexBuffer(new Uint8Array(a.buffer), n, st))]; }
    M.lo = lo.map(v => +v.toFixed(4)); M.hi = hi.map(v => +v.toFixed(4)); (this.head.meshes ||= {})[name] = M; return { tris: idx.length / 3, n };
  }
  done(magic) { const h = Buffer.from(JSON.stringify(this.head)), p = (4 - h.length % 4) % 4; return Buffer.concat([Buffer.from(Uint32Array.of(magic, h.length + p).buffer), h, Buffer.alloc(p, 32), ...this.chunks]); }
}
// corners that come out exactly the same, once
export const weld = (P, key) => { const M = new Map(), V = [], R = P.v.map(v => { const k = key(v); let i = M.get(k); if (i === undefined) { M.set(k, i = V.length); V.push(v); } return i; }), I = []; for (let i = 0; i < P.i.length; i += 3) { const a = R[P.i[i]], b = R[P.i[i + 1]], c = R[P.i[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); } return [V, I]; };
void atan2;
