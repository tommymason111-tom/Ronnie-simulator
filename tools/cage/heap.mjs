// THE ASTRO's build tools: a heap of pieces, each with what it's made of (MADE: the shaders in js/levels/cage.js know them by number), a colour, and metres along
// and up it, so a wall of bricks needs no picture. Node only. (The rays through it all, and where things are stood: shapes.mjs.)
import { Pile, hex, sub, add, cross, norm, len, mix } from './shapes.mjs';
const { sin, cos, PI, max, ceil, abs, min, hypot, floor } = Math;
// what a thing can be made of. `pic`: a picture in the atlas
export const MADE = { pic: 0, plain: 1, brick: 2, ribs: 3, panel: 4, ply: 5, glass: 6, slate: 7, car: 8, solar: 9, wood: 10, leaf: 11, render: 12, bands: 20, boards: 21, sheet: 22, oldpaint: 23, oldbrick: 24, oldwall: 25 };      // (bands on: the leisure centre's, tools/cage/centre.mjs. sheet: a picture on its own sheet, `pic: name`)
// what a bit of ground can be
export const LAND = { meadow: 0, rough: 1, path: 2, park: 3, road: 4, slab: 5, pad: 6, earth: 7, paint: 8, dark: 9, paving: 10, track: 11, shade: 12, mown: 13, concrete: 14, joint: 15, lawn: 16, cast: 17, brick: 20, soldier: 21 };
export class Heap extends Pile {
  constructor(atlas, sheet = null) { super(atlas); this.B = sheet; }
  put(p, n, uv, o) { const k = this.v.length; this.v.push({ p, n, uv, mt: o.mt, c: o.col, em: o.em || 0, gl: o.gl || 0, tw: o.tw, noshade: o.ns, sway: o.sway || 0 }); return k; }
  // four corners, anticlockwise as you look at it. o: of (what it's made of) or uv (a picture, fitted once), c, ct (the colour at the top), cell (how big its squares are, for the light), n (one normal, or four), off ([u, v]: where its pattern starts), flip
  quad(a, b, c, d, o = {}) {
    o = { ...this.d, ...o }; const Q = [a, b, c, d].map(p => this.P(p)), [A, B, C, D] = Q, N = o.n ? null : norm(cross(sub(C, A), sub(D, B))), ns = o.n ? (typeof o.n[0] === 'number' ? [o.n, o.n, o.n, o.n] : o.n).map(v => norm(this.R(v))) : [N, N, N, N], W = max(len(sub(B, A)), len(sub(C, D))), H = max(len(sub(D, A)), len(sub(C, B))), cell = o.cell || 3, nu = o.one ? 1 : max(1, ceil(W / cell - 0.01)), nv = o.one ? 1 : max(1, ceil(H / cell - 0.01)), lo = hex(o.c ?? 0xffffff), hi = o.ct ? hex(o.ct) : lo, R = o.pic ? this.B[o.pic] : o.uv ? this.A[o.uv] : null, mt = o.pic ? MADE.sheet : R ? 0 : MADE[o.of || 'plain'], [u0, v0] = o.off || [0, 0], e = 0.6;
    if ((o.uv || o.pic) && !R) throw new Error('no picture called ' + (o.pic || o.uv)); const k = this.v.length, at = (l, s, t) => mix(mix(l[0], l[1], s), mix(l[3], l[2], s), t);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const s = i / nu, t = j / nv, q = o.flip ? 1 - s : s; this.put(at(Q, s, t), N || norm(at(ns, s, t)), R ? [R[0] + e + (R[2] - 2 * e) * q, R[1] + e + (R[3] - 2 * e) * (1 - t)] : [u0 + s * W, v0 + t * H], { ...o, mt, col: mix(lo, hi, t) }); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = k + j * (nu + 1) + i, r = q + nu + 1; this.i.push(q, q + 1, r + 1, q, r + 1, r); }
  }
  R(v) { return this.M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]); }
  tri(a, b, c, o = {}) { o = { ...this.d, ...o }; const Q = [a, b, c].map(p => this.P(p)), n = norm(cross(sub(Q[1], Q[0]), sub(Q[2], Q[0]))), col = hex(o.c ?? 0xffffff), u = norm(sub(Q[1], Q[0])), v = cross(n, u), dt = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; const [u0, v0] = o.off || [0, 0]; for (const p of Q) { const e = sub(p, Q[0]); this.i.push(this.put(p, n, [u0 + abs(dt(e, u)), v0 + abs(dt(e, v))], { ...o, mt: MADE[o.of || 'plain'], col })); } }
  pole(a, b, r0, r1 = r0, seg = 6, o = {}) {
    o = { ...this.d, ...o }; const ax = norm(sub(b, a)), up = abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = norm(cross(up, ax)), y = cross(ax, x), L = len(sub(b, a)), n = o.one ? 1 : max(1, ceil(L / (o.cell || 3))), col = hex(o.c ?? 0xffffff), mt = MADE[o.of || 'plain'], k0 = this.v.length;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= seg; i++) { const t = (i + 0.5) / seg * 2 * PI, r = r0 + (r1 - r0) * j / n, d = add([x[0] * cos(t), x[1] * cos(t), x[2] * cos(t)], y, sin(t)); this.put(this.P(add(add(a, ax, L * j / n), d, r)), norm(this.R(d)), [t * r0, L * j / n], { ...o, mt, col }); }
    for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const q = k0 + j * (seg + 1) + i; this.i.push(q, q + 1, q + seg + 2, q, q + seg + 2, q + seg + 1); }
    if (o.cap) { const nn = norm(this.R(ax)), c = this.put(this.P(b), nn, [0, 0], { ...o, mt, col }); let f = -1; for (let i = 0; i <= seg; i++) { const q = this.put(this.v[k0 + n * (seg + 1) + i].p, nn, [0, 0], { ...o, mt, col }); if (i) this.i.push(c, q - 1, q); else f = q; } void f; }
  }
  // a wall between two places on the ground [x, z], seen from the left of going a to b with up up (anticlockwise round a building: out of it)
  wall(a, b, y0, y1, o = {}) { this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], o); }
}
// a flat shape cut into triangles, whichever way round it's given: -> [[i, j, k]], anticlockwise seen from above (x right, z down)
export function cut(q) {
  const n = q.length; let A = 0; for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const ix = Array.from({ length: n }, (_, i) => (A > 0 ? n - 1 - i : i)), T = [], area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  let guard = 0; while (ix.length > 2 && guard++ < 4000) { let did = false; for (let i = 0; i < ix.length; i++) { const a = q[ix[(i + ix.length - 1) % ix.length]], b = q[ix[i]], c = q[ix[(i + 1) % ix.length]]; if (area(a, b, c) >= 0) continue; let clear = true; for (const k of ix) { const p = q[k]; if (p === a || p === b || p === c) continue; if (area(a, b, p) <= 0 && area(b, c, p) <= 0 && area(c, a, p) <= 0) { clear = false; break; } } if (!clear) continue; T.push([ix[(i + ix.length - 1) % ix.length], ix[i], ix[(i + 1) % ix.length]]); ix.splice(i, 1); did = true; break; } if (!did) break; }
  if (ix.length > 2 && guard >= 4000) throw new Error('a shape that crosses itself'); return T;
}
// THE LAND: flat shapes laid on each other, last on top; each fades out over `soft` metres at its edge. way: which way its own pattern runs (radians)
export class Land {
  constructor() { this.v = []; this.i = []; this.list = []; }
  lay(q, of, c, { soft = 0, way = 0, ct = null, a = 1, mid = null } = {}) {
    this.list.push({ q, of, c }); const col = hex(c), s = sin(way), o = cos(way), m = mid || q[0], k0 = this.v.length, add = (p, e) => { const x = p[0] - m[0], z = p[1] - m[1]; this.v.push({ p: [p[0], 0, p[1]], uv: [x * o - z * s, x * s + z * o], c: col, e: e * a, mt: LAND[of] }); }, n = q.length; if (LAND[of] === undefined) throw new Error('no land called ' + of); void ct;
    const inn = soft ? grow(q, -soft / 2) : q; for (const p of inn) add(p, 1); for (const [a1, b, c1] of cut(inn)) this.i.push(k0 + a1, k0 + b, k0 + c1); if (!soft) return;
    const out = grow(q, soft / 2); for (const p of out) add(p, 0); let A = 0; for (let i = 0; i < n; i++) { const a1 = q[i], b = q[(i + 1) % n]; A += a1[0] * b[1] - b[0] * a1[1]; } for (let i = 0; i < n; i++) { const j = (i + 1) % n, a1 = k0 + i, b = k0 + j, c1 = k0 + n + j, d = k0 + n + i; if (A > 0) this.i.push(a1, b, c1, a1, c1, d); else this.i.push(a1, c1, b, a1, d, c1); }
  }
  // a path: a strip w wide along a line, its edges soft; round at its corners
  path(l, w, of, c, { soft = 0.5, a = 1, close = false } = {}) {
    this.list.push({ q: l, of, c, w }); const P = curve(l, close), col = hex(c), k0 = this.v.length, W = w / 2; let far = 0; P.forEach((p, i) => { const a1 = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], L = hypot(b[0] - a1[0], b[1] - a1[1]) || 1, nx = -(b[1] - a1[1]) / L, nz = (b[0] - a1[0]) / L; if (i) far += hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); for (const [o, e] of [[-W - soft / 2, 0], [-W + soft / 2, 1], [W - soft / 2, 1], [W + soft / 2, 0]]) this.v.push({ p: [p[0] + nx * o, 0, p[1] + nz * o], uv: [o, far], c: col, e: e * a, mt: LAND[of] }); });
    for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < 3; j++) { const q = k0 + i * 4 + j; this.i.push(q, q + 4, q + 5, q, q + 5, q + 1); }
  }
}
const grow = (q, d) => { const n = q.length; let A = 0; for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const s = A > 0 ? 1 : -1, un = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }; return q.map((p, i) => { const a = un(q[(i + n - 1) % n], p), b = un(p, q[(i + 1) % n]), k = max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + s * d * (a[1] + b[1]) / k, p[1] - s * d * (a[0] + b[0]) / k]; }); };
// a line bent smoothly through its points
export const curve = (l, close = false, step = 3) => { const n = l.length, g = (i) => (close ? l[(i + n) % n] : l[max(0, min(n - 1, i))]), out = []; for (let i = 0; i < (close ? n : n - 1); i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], k = max(1, ceil(hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } out.push(close ? l[0] : l[n - 1]); return out; };
void floor;
