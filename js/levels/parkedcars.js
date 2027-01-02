// PARKED CARS (the Oysterfleet's car park; any map can use them): seven kinds of car, each worked out from a few dozen
// numbers (KINDS) and made once, then stood wherever they're wanted.
//   const C = await buildParkedCars(k, scene, [{ x, z, ry, kind, col, plate, smashed, y }])      (the nose along +z at ry 0, as carpark.js car())
//     -> { meshes, sizes, tick(camera), n }      tick every frame, before the draw: near ones drawn in full, the rest in a simpler shape
//   carBox(c)            { x0, x1, z0, z1, h } for the blockers and colliders (nothing here adds any)
//   SIZES                { kind: { l, w, h } }
//   await mobilityScooter(k, x, z, ry, col)      a four-wheeled scooter, into k.parts
// HOW A CAR'S MADE. Four skins, each a smooth sum: the TUB (bumpers, wings, doors: the car's outline from above, pushed in and
// out by how high up it is; at(s, y): s metres round it from the middle of the nose), the LIDS (bonnet, boot, roof: stretched between
// their four edges), and the CABIN (screens, pillars, side glass: two loops, the waist's and the roof's, and what's between;
// at(q, v): q metres round it, v how far up). Everything else (lamps, grille, gaps, handles) is laid on those, so it follows the curve.
// DRAWS: two a kind (near, far), one for all the glass and one for all the plates: 16 at most, and one for the note on a smashed one.
// One material for the bodies (carMat: the paint by instanceColor, only where the shape says it's paint; what it reflects is the sky
// and the hedges, worked out from the weather's own light), one for the glass.
// (Real shapes, never stand-ins: nothing here goes through levels/three.js but the scooter, so a place that's saved ready made makes these as it's put up)
import * as THREE from 'three';
import * as L3 from './three.js';
import { sp, bev, turned, METAL as MTL, PAINT, LEATHER, GLAZE } from './surface.js';
import { breath, late } from '../breath.js';

const V3 = (x, y, z) => [x, y, z], { abs, min, max, sqrt, hypot, PI, sin, cos, sign, ceil, floor } = Math;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sst = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], add = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// a smooth line through points [[t, v], ...] that never swings past any of them
function curve(pts) {
  const n = pts.length, X = pts.map(p => p[0]), Y = pts.map(p => p[1]), D = [], M = []; for (let i = 0; i < n - 1; i++) D.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  for (let i = 0; i < n; i++) { if (i === 0) M.push(D[0]); else if (i === n - 1) M.push(D[n - 2]); else if (D[i - 1] * D[i] <= 0) M.push(0); else { const a = X[i + 1] - X[i], b = X[i] - X[i - 1], w1 = 2 * a + b, w2 = a + 2 * b; M.push((w1 + w2) / (w1 / D[i - 1] + w2 / D[i])); } }
  return (x) => { if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1]; let i = 0; while (x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * M[i] + (3 * t2 - 2 * t3) * Y[i + 1] + (t3 - t2) * h * M[i + 1]; };
}

// ---------------------------------------------------------------- what things are made of: colour (linear), kind, gloss, paint
const PLAST = 0, METAL = 1, DULL = 2, LENS = 4, SHADE = 5, GAP = 8;      // (between two corners it's whatever's between their numbers: nothing's laid from metal to dull through a gap)
const C = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, mat = (hex, k, g, p = 0) => ({ c: C(hex), k, g, p });
const M = {
  paint: mat(0xffffff, PLAST, 1, 1), black: mat(0x0c0d0e, PLAST, 0.95), trim: mat(0x1b1c1e, PLAST, 0.3), rubber: mat(0x101112, PLAST, 0.35), gap: mat(0x050506, GAP, 0.1), tyre: mat(0x191a1b, PLAST, 0.16),
  alloy: mat(0xaeb3b9, METAL, 0.8), dark: mat(0x3a3d42, METAL, 0.7), chrome: mat(0xe2e6ea, METAL, 1), disc: mat(0x777a7e, METAL, 0.65), liner: mat(0x0a0a0b, DULL, 0), inside: mat(0x16171a, DULL, 0), seat: mat(0x2c2e33, DULL, 0), dash: mat(0x1d1e22, DULL, 0),
  far: mat(0x4a4e53, METAL, 0.6),
  red: mat(0xa30a10, PLAST, 1), redlit: mat(0xe0222a, PLAST, 1), amber: mat(0xd9760a, PLAST, 1), press: mat(0xb4b4b4, GAP, 0.1, 1), clear: mat(0xd9dee2, PLAST, 1), bowl: mat(0x5d636a, METAL, 0.9), drl: mat(0xf4f8fb, PLAST, 1), steel: mat(0x8d9196, METAL, 0.6), white: mat(0xeeeeea, PLAST, 1), bulb: mat(0x9fb0bd, METAL, 1),
};

// ---------------------------------------------------------------- a shape being put together. half: made once, and again the other way round
class Shape {
  constructor() { this.half = this.lot(); this.whole = this.lot(); this.L = this.half; }
  lot() { return { P: [], N: [], C: [], S: [], I: [] }; }
  both(f) { const w = this.L; this.L = this.whole; f(); this.L = w; }
  v(p, n, m, ao = 1, a = 1) { const L = this.L; L.P.push(p[0], p[1], p[2]); L.N.push(n[0], n[1], n[2]); L.C.push(m.c[0], m.c[1], m.c[2], a); L.S.push(m.k, m.g * 255, m.p * 255, clamp(ao) * 255); return L.P.length / 3 - 1; }
  // three corners, the right way round for the way they face
  tri(a, b, c) { const { P, N, I } = this.L, A = a * 3, B = b * 3, D = c * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[D] - P[A], vy = P[D + 1] - P[A + 1], vz = P[D + 2] - P[A + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * x + y * y + z * z < 1e-14) return;
    if (x * (N[A] + N[B] + N[D]) + y * (N[A + 1] + N[B + 1] + N[D + 1]) + z * (N[A + 2] + N[B + 2] + N[D + 2]) >= 0) I.push(a, b, c); else I.push(a, c, b); }
  // rows of corners: f(i, j) -> [place, facing, made of?, shade?, see-through?]
  grid(nu, nv, f, m, skip = null) { const id = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const r = f(i, j); id.push(r ? this.v(r[0], r[1], r[2] || m, r[3] === undefined ? shadeAt(r[0]) : r[3], r[4] === undefined ? 1 : r[4]) : -1); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (skip && skip(i, j)) continue; const a = id[j * (nu + 1) + i], b = a + 1, c = a + nu + 1, d = c + 1; this.tri(a, b, d); this.tri(a, d, c); } }
  // a box with its edges taken off (c), turned by T
  box(w, h, d, c, T, m, ao) { const X = w / 2, Y = h / 2, Z = d / 2, F = [[0, 1, 2, X, Y, Z], [1, 2, 0, Y, Z, X], [2, 0, 1, Z, X, Y]], put = (p) => T ? T(p) : p, o = put([0, 0, 0]), face = (n) => { const e = put(n); return unit(sub(e, o)); };
    const corner = {}; for (const [a, b, e, A, B, E] of F) for (const s of [1, -1]) { const n = [0, 0, 0]; n[a] = s; const q = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[a] = s * A; p[b] = i * (B - c); p[e] = j * (E - c); const P = put(p); q.push(this.v(P, face(n), m, ao === undefined ? shadeAt(P) : ao)); const w = [0, 0, 0]; w[a] = s; w[b] = i; w[e] = j; const key = w.join(); (corner[key] = corner[key] || [])[a] = q[q.length - 1]; }
      this.tri(q[0], q[1], q[2]); this.tri(q[0], q[2], q[3]); }
    if (c < 1e-5) return; for (const key in corner) this.tri(...corner[key]);
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3; for (const i of [1, -1]) for (const j of [1, -1]) { const k0 = [0, 0, 0], k1 = [0, 0, 0]; k0[a] = -1; k1[a] = 1; k0[b] = k1[b] = i; k0[e] = k1[e] = j; const c0 = corner[k0.join()], c1 = corner[k1.join()]; this.tri(c0[b], c0[e], c1[e]); this.tri(c0[b], c1[e], c1[b]); } } }
  // a profile [[r, x], ...] spun round the line through c along x
  spin(prof, seg, c, m, sx = 1, ao) { const pr = prof.map((p, i) => { const a = prof[max(0, i - 1)], b = prof[min(prof.length - 1, i + 1)], t = unit([b[0] - a[0], b[1] - a[1], 0]); return [p[0], p[1], t[1], -t[0]]; });      // (facing: to the left of the way it runs)
    this.grid(seg, prof.length - 1, (i, j) => { const a = i / seg * PI * 2, [r, x, nr, nx] = pr[j]; return [[c[0] + x * sx, c[1] - cos(a) * r, c[2] + sin(a) * r], [nx * sx, -cos(a) * nr, sin(a) * nr], prof[j][2] || m, ao]; }, m); }
  // a tube along points
  tube(pts, r, seg, m, ao) { const n = pts.length; let up = null; const rings = pts.map((p, i) => { const t = unit(sub(pts[min(n - 1, i + 1)], pts[max(0, i - 1)])); if (!up) up = abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]; const a = unit(cross(up, t)), b = cross(t, a); return [p, a, b]; });
    this.grid(seg, n - 1, (i, j) => { const [p, a, b] = rings[j], w = i / seg * PI * 2, N = [a[0] * cos(w) + b[0] * sin(w), a[1] * cos(w) + b[1] * sin(w), a[2] * cos(w) + b[2] * sin(w)], R = typeof r === 'function' ? r(j / (n - 1)) : r; return [add(p, N, R), N, m, ao]; }, m);
    for (const e of [0, n - 1]) { const [p] = rings[e], t = unit(sub(p, pts[e ? n - 2 : 1])), c = this.v(p, t, m, ao === undefined ? shadeAt(p) : ao), R = typeof r === 'function' ? r(e ? 1 : 0) : r, ids = range(0, seg - 1, seg - 1).map(i => { const w = i / seg * PI * 2, [, a, b] = rings[e]; return this.v(add(p, [a[0] * cos(w) + b[0] * sin(w), a[1] * cos(w) + b[1] * sin(w), a[2] * cos(w) + b[2] * sin(w)], R), t, m, ao === undefined ? shadeAt(p) : ao); }); ids.forEach((id, i) => this.tri(c, id, ids[(i + 1) % seg])); } }
  get tris() { return (this.half.I.length * 2 + this.whole.I.length) / 3; }
  // all of it in one: { P, N, C, S, I }
  done() { const H = this.half, W = this.whole, nh = H.P.length / 3, nw = W.P.length / 3, n = nh * 2 + nw, P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cc = new Float32Array(n * 4), S = new Uint8Array(n * 4), I = new Uint32Array(H.I.length * 2 + W.I.length);
    P.set(H.P); P.set(H.P, nh * 3); P.set(W.P, nh * 6); N.set(H.N); N.set(H.N, nh * 3); N.set(W.N, nh * 6); for (let i = nh * 3; i < nh * 6; i += 3) { P[i] = -P[i]; N[i] = -N[i]; }
    Cc.set(H.C); Cc.set(H.C, nh * 4); Cc.set(W.C, nh * 8); S.set(H.S); S.set(H.S, nh * 4); S.set(W.S, nh * 8);
    I.set(H.I); const h = H.I.length; for (let i = 0; i < h; i += 3) { I[h + i] = H.I[i] + nh; I[h + i + 1] = H.I[i + 2] + nh; I[h + i + 2] = H.I[i + 1] + nh; } for (let i = 0; i < W.I.length; i++) I[h * 2 + i] = W.I[i] + nh * 2;
    return { P, N, C: Cc, S, I }; }
}
const shadeAt = (p) => 0.5 + 0.5 * sst(0.08, 0.62, p[1]);      // (low down there's less sky)

// ---------------------------------------------------------------- the kinds
// Lengths in metres, z forwards from the middle. ax: front and back axle; r, rr: tyre's and rim's radius; belt: how high the tub's top edge is along the car; bot: how
// high its bottom edge; F, R, S: how far in the nose, the tail and the sides are, bottom (0) to top (1); ends: how square the outline's two ends are; cab: the cabin's two
// loops (cz, cs: the screen's foot and how much it curves back; hz, hs: its head; bz: the middle pillar; rz, rs: the back's foot; tz, ts: its head; xb, xr: half widths);
// roof: how high its edge is along the car; win: the side windows' ends; gaps: where the doors end
const KINDS = {
  hatch: { l: 4.22, w: 1.79, h: 1.45, ax: [1.27, -1.35], r: 0.33, rr: 0.236, tw: 0.2, ends: [3.7, 4.2], nose: [0.34, 0.3], barrel: 0.03,
    belt: [[-2.11, 0.97], [-1.7, 1.01], [-0.9, 0.99], [0.1, 0.955], [0.9, 0.935], [1.4, 0.912], [1.8, 0.872], [2.11, 0.815]], bot: [[-2.11, 0.27], [-1.6, 0.2], [1.5, 0.19], [2.11, 0.19]],
    F: [[0, -0.075], [0.08, -0.03], [0.2, 0], [0.46, 0.0], [0.55, -0.008], [0.64, -0.02], [0.85, -0.034], [1, -0.06]], R: [[0, -0.07], [0.1, -0.015], [0.2, 0], [0.43, 0], [0.49, -0.03], [0.6, -0.042], [0.72, -0.04], [0.85, -0.05], [1, -0.08]],
    S: [[0, -0.05], [0.07, -0.02], [0.16, -0.012], [0.3, -0.032], [0.5, -0.026], [0.7, -0.012], [0.765, 0], [0.8, -0.012], [1, -0.024]],
    cab: { cz: 1.06, cs: 0.34, hz: 0.36, hs: 0.2, bz: -0.3, rz: -1.97, rs: 0.17, tz: -1.56, ts: 0.13, xb: 0.805, xr: 0.6 }, roof: [[-1.75, 1.345], [-1.0, 1.392], [-0.2, 1.405], [0.4, 1.37]], crown: 0.045, cowl: 0.05,
    win: [[0.68, -0.27], [-0.36, -1.1], [-1.16, -1.46, 0.36]], gaps: [0.79, -0.31, -1.17], grille: 'slim', lamp: 'swept', tail: 'wide', rear: 'hatch', spokes: [5, 2, 'alloy'], plateR: 0.72, wing: 1 },
  mini: { l: 3.84, w: 1.73, h: 1.41, ax: [1.21, -1.29], r: 0.312, rr: 0.222, tw: 0.19, ends: [4.2, 4.2], nose: [0.32, 0.3], barrel: 0.03,
    belt: [[-1.92, 0.92], [-1.5, 0.935], [0, 0.925], [0.8, 0.91], [1.3, 0.87], [1.65, 0.8], [1.92, 0.735]], bot: [[-1.92, 0.25], [-1.5, 0.19], [1.4, 0.18], [1.92, 0.19]],
    F: [[0, -0.07], [0.1, -0.02], [0.2, 0], [0.42, 0], [0.5, -0.016], [0.62, -0.026], [0.85, -0.04], [1, -0.075]], R: [[0, -0.07], [0.1, -0.012], [0.2, 0], [0.42, 0], [0.48, -0.026], [0.65, -0.03], [0.85, -0.04], [1, -0.07]],
    S: [[0, -0.045], [0.08, -0.02], [0.2, -0.014], [0.38, -0.016], [0.6, -0.002], [0.72, 0], [0.84, -0.01], [1, -0.03]],
    cab: { cz: 0.86, cs: 0.3, hz: 0.36, hs: 0.16, bz: -0.42, rz: -1.8, rs: 0.18, tz: -1.58, ts: 0.15, xb: 0.765, xr: 0.61 }, roof: [[-1.72, 1.318], [-1.0, 1.35], [-0.2, 1.366], [0.4, 1.35]], crown: 0.042, cowl: 0.045,
    win: [[0.52, -0.4], [-0.5, -1.4]], gaps: [0.66, -0.52], grille: 'oval', lamp: 'round', tail: 'upright', rear: 'hatch', spokes: [8, 1, 'alloy'], plateR: 0.6, topCol: 'black', stripes: true, chromeBelt: true, clad: 0.035 },
  suv: { l: 4.44, w: 1.87, h: 1.71, ax: [1.34, -1.32], r: 0.38, rr: 0.262, tw: 0.235, ends: [4.6, 5], nose: [0.28, 0.24], barrel: 0.024,
    belt: [[-2.22, 1.13], [-1.7, 1.155], [-0.8, 1.13], [0.2, 1.105], [0.95, 1.09], [1.5, 1.06], [1.95, 1.015], [2.22, 0.96]], bot: [[-2.22, 0.4], [-1.7, 0.31], [1.6, 0.3], [2.22, 0.34]],
    F: [[0, -0.09], [0.1, -0.02], [0.2, 0], [0.42, 0], [0.5, -0.008], [0.6, -0.012], [0.88, -0.02], [1, -0.045]], R: [[0, -0.07], [0.1, -0.01], [0.2, 0], [0.38, 0], [0.43, -0.03], [0.6, -0.04], [0.8, -0.04], [1, -0.07]],
    S: [[0, -0.045], [0.08, -0.018], [0.2, -0.02], [0.36, -0.03], [0.55, -0.016], [0.74, 0], [0.8, -0.003], [0.86, -0.016], [1, -0.026]],
    cab: { cz: 1.06, cs: 0.32, hz: 0.46, hs: 0.17, bz: -0.28, rz: -2.08, rs: 0.16, tz: -1.86, ts: 0.14, xb: 0.845, xr: 0.68 }, roof: [[-2.0, 1.6], [-1.1, 1.64], [-0.2, 1.65], [0.45, 1.625]], crown: 0.045, cowl: 0.045,
    win: [[0.7, -0.25], [-0.34, -1.1], [-1.16, -1.72, 0.2]], gaps: [0.81, -0.29, -1.2], grille: 'tall', lamp: 'narrow', tail: 'wide', rear: 'hatch', spokes: [5, 2, 'alloy'], plateR: 0.8, clad: 0.085, rails: true, skid: true },
  saloon: { l: 4.66, w: 1.81, h: 1.43, ax: [1.43, -1.38], r: 0.335, rr: 0.242, tw: 0.21, ends: [3.7, 4], nose: [0.36, 0.34], barrel: 0.03,
    belt: [[-2.33, 0.97], [-1.9, 1.0], [-1.1, 0.98], [0, 0.945], [0.95, 0.925], [1.5, 0.9], [2.0, 0.855], [2.33, 0.795]], bot: [[-2.33, 0.27], [-1.7, 0.19], [1.6, 0.18], [2.33, 0.19]],
    F: [[0, -0.075], [0.08, -0.03], [0.2, 0], [0.46, 0], [0.55, -0.01], [0.64, -0.026], [0.85, -0.045], [1, -0.08]], R: [[0, -0.07], [0.1, -0.012], [0.2, 0], [0.42, 0], [0.48, -0.03], [0.62, -0.045], [0.8, -0.035], [0.92, -0.022], [1, -0.03]],
    S: [[0, -0.05], [0.07, -0.02], [0.16, -0.012], [0.3, -0.032], [0.5, -0.026], [0.7, -0.012], [0.765, 0], [0.8, -0.012], [1, -0.024]],
    cab: { cz: 1.08, cs: 0.36, hz: 0.33, hs: 0.2, bz: -0.34, rz: -1.72, rs: 0.3, tz: -1.02, ts: 0.17, xb: 0.805, xr: 0.585 }, roof: [[-1.3, 1.335], [-0.8, 1.372], [-0.2, 1.386], [0.35, 1.355]], crown: 0.044, cowl: 0.05,
    win: [[0.68, -0.31], [-0.4, -1.13], [-1.18, -1.38, 0.16]], gaps: [0.8, -0.35, -1.2], grille: 'wide', lamp: 'swept', tail: 'wide', rear: 'boot', spokes: [10, 1, 'alloy'], plateR: 0.71, chromeBelt: true },
  estate: { l: 4.7, w: 1.81, h: 1.47, ax: [1.43, -1.36], r: 0.332, rr: 0.238, tw: 0.21, ends: [3.7, 4.4], nose: [0.36, 0.3], barrel: 0.03,
    belt: [[-2.35, 0.97], [-1.9, 1.0], [-1.1, 0.985], [0, 0.95], [0.95, 0.93], [1.5, 0.905], [2.0, 0.86], [2.35, 0.8]], bot: [[-2.35, 0.27], [-1.7, 0.19], [1.6, 0.18], [2.35, 0.19]],
    F: [[0, -0.075], [0.08, -0.03], [0.2, 0], [0.46, 0], [0.55, -0.01], [0.64, -0.028], [0.85, -0.05], [1, -0.08]], R: [[0, -0.07], [0.1, -0.012], [0.2, 0], [0.42, 0], [0.48, -0.03], [0.62, -0.045], [0.85, -0.05], [1, -0.08]],
    S: [[0, -0.05], [0.07, -0.02], [0.16, -0.012], [0.3, -0.032], [0.5, -0.026], [0.7, -0.012], [0.765, 0], [0.8, -0.012], [1, -0.024]],
    cab: { cz: 1.1, cs: 0.36, hz: 0.36, hs: 0.2, bz: -0.32, rz: -2.22, rs: 0.17, tz: -1.82, ts: 0.15, xb: 0.805, xr: 0.6 }, roof: [[-1.95, 1.35], [-1.2, 1.395], [-0.2, 1.412], [0.4, 1.375]], crown: 0.044, cowl: 0.05,
    win: [[0.7, -0.29], [-0.38, -1.14], [-1.2, -1.92, 0.1]], gaps: [0.82, -0.33, -1.2], grille: 'wide', lamp: 'swept', tail: 'tall', rear: 'hatch', spokes: [5, 2, 'alloy'], plateR: 0.72, rails: true, chromeBelt: true },
  van: { l: 4.97, w: 1.98, h: 1.97, ax: [1.5, -1.43], r: 0.335, rr: 0.212, tw: 0.215, ends: [3.4, 9], nose: [0.55, 0.3], barrel: 0.014,
    belt: [[-2.485, 1.14], [-1, 1.14], [0.6, 1.13], [1.2, 1.11], [1.75, 1.04], [2.2, 0.94], [2.485, 0.86]], bot: [[-2.485, 0.33], [-1.7, 0.26], [1.6, 0.24], [2.485, 0.24]],
    F: [[0, -0.07], [0.08, -0.015], [0.18, 0], [0.4, 0], [0.48, -0.02], [0.62, -0.035], [0.88, -0.06], [1, -0.1]], R: [[0, -0.02], [0.08, 0], [0.24, 0], [0.28, -0.04], [0.6, -0.042], [1, -0.046]],
    S: [[0, -0.04], [0.08, -0.014], [0.2, -0.012], [0.36, -0.016], [0.42, -0.004], [0.7, 0], [0.78, -0.006], [0.86, -0.018], [1, -0.03]],
    cab: { cz: 1.72, cs: 0.4, hz: 0.98, hs: 0.2, bz: 0.0, rz: -2.42, rs: 0.07, tz: -2.38, ts: 0.07, xb: 0.91, xr: 0.765 }, roof: [[-2.4, 1.865], [-1, 1.885], [0.3, 1.89], [1.0, 1.85]], crown: 0.06, cowl: 0.06, bow: 0.02,
    win: [[1.2, 0.34]], gaps: [1.36, 0.28, -0.85], grille: 'slats', lamp: 'big', tail: 'post', rear: 'doors', spokes: [6, 1, 'steel'], plateR: 0.62, van: true, blackBumper: true },
  city: { l: 3.56, w: 1.6, h: 1.42, ax: [1.13, -1.2], r: 0.28, rr: 0.18, tw: 0.165, ends: [3.8, 4.6], nose: [0.45, 0.35], barrel: 0.02,
    belt: [[-1.78, 0.915], [-1.3, 0.925], [0, 0.905], [0.8, 0.89], [1.3, 0.85], [1.6, 0.8], [1.78, 0.755]], bot: [[-1.78, 0.28], [-1.4, 0.21], [1.3, 0.2], [1.78, 0.22]],
    F: [[0, -0.05], [0.08, -0.012], [0.16, 0], [0.38, 0], [0.43, -0.03], [0.6, -0.04], [0.88, -0.055], [1, -0.08]], R: [[0, -0.05], [0.08, -0.01], [0.16, 0], [0.38, 0], [0.43, -0.034], [0.7, -0.036], [1, -0.06]],
    S: [[0, -0.04], [0.08, -0.018], [0.2, -0.012], [0.4, -0.01], [0.56, -0.002], [0.66, 0], [0.8, -0.008], [1, -0.022]],
    cab: { cz: 0.86, cs: 0.25, hz: 0.38, hs: 0.14, bz: -0.3, rz: -1.67, rs: 0.13, tz: -1.47, ts: 0.12, xb: 0.725, xr: 0.58 }, roof: [[-1.6, 1.33], [-1.0, 1.362], [-0.2, 1.375], [0.4, 1.358]], crown: 0.042, cowl: 0.035,
    win: [[0.58, -0.27], [-0.35, -1.02], [-1.07, -1.36]], gaps: [0.68, -0.31, -1.06], grille: 'plain', lamp: 'square', tail: 'stack', rear: 'hatch', spokes: [7, 1, 'steel'], plateR: 0.56, blackBumper: true, strip: true },
};
export const SIZES = Object.fromEntries(Object.entries(KINDS).map(([k, c]) => [k, { l: c.l, w: c.w, h: c.h }]));

// ---------------------------------------------------------------- the skins of one kind
function skins(K) {
  const hl = K.l / 2, hw = K.w / 2, [zf, zr] = K.ax, belt = curve(K.belt), bot = curve(K.bot), F = curve(K.F), R = curve(K.R), S = curve(K.S), RA = K.r + (K.van ? 0.045 : 0.032);
  // the outline from above, half of it: the nose (a squared-off oval), the side, the tail. T: [s, x, z, nx, nz]
  const fa = hl - K.nose[0] - 0.28, ra = -hl + K.nose[1] + 0.25, pts = [], sup = (a, n) => [sin(a) ** (2 / n), cos(a) ** (2 / n)], wide = (z) => hw * (1 - K.barrel * (abs(z) / hl) ** 2.2);
  for (let i = 0; i <= 120; i++) { const [x, z] = sup(i / 120 * PI / 2, K.ends[0]); const zz = fa + z * (hl - fa); pts.push([x * wide(zz), zz]); } for (let i = 1; i < 100; i++) { const z = lerp(fa, ra, i / 100); pts.push([wide(z), z]); }
  for (let i = 120; i >= 0; i--) { const [x, z] = sup(i / 120 * PI / 2, K.ends[1]); const zz = ra + z * (-hl - ra); pts.push([x * wide(zz), zz]); }
  const T = []; let len = 0; for (let i = 0; i < pts.length; i++) { if (i) { const d = hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (d < 1e-6) continue; len += d; } const a = pts[max(0, i - 2)], b = pts[min(pts.length - 1, i + 2)], tx = b[0] - a[0], tz = b[1] - a[1], l = hypot(tx, tz) || 1; T.push([len, pts[i][0], pts[i][1], -tz / l, tx / l]); }
  T[0][3] = 0; T[0][4] = 1; T[T.length - 1][3] = 0; T[T.length - 1][4] = -1; const sMax = len;
  const o = [0, 0, 0, 0], out = (s) => { s = clamp(s, 0, sMax); let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[m][0] <= s) a = m; else b = m; } const A = T[a], B = T[b], t = (s - A[0]) / (B[0] - A[0] || 1); const h = B[0] - A[0], t2 = t * t, t3 = t2 * t, a0 = 2 * t3 - 3 * t2 + 1, a1 = (t3 - 2 * t2 + t) * h, a2 = 3 * t2 - 2 * t3, a3 = (t3 - t2) * h; o[0] = a0 * A[1] + a1 * A[4] + a2 * B[1] + a3 * B[4]; o[1] = a0 * A[2] - a1 * A[3] + a2 * B[2] - a3 * B[3]; o[2] = lerp(A[3], B[3], t); o[3] = lerp(A[4], B[4], t); return o; };
  const find = (test) => { let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (test(T[m])) a = m; else b = m; } const A = T[a], B = T[b]; return [A, B]; };
  const atZ = (z) => { const [A, B] = find(q => q[2] > z); return lerp(A[0], B[0], clamp((A[2] - z) / (A[2] - B[2] || 1))); };
  const noseX = (x) => { const [A, B] = find(q => q[2] > 0 && q[1] < x); return lerp(A[0], B[0], clamp((x - A[1]) / (B[1] - A[1] || 1))); }, tailX = (x) => { const [A, B] = find(q => q[2] > 0 || q[1] > x); return lerp(A[0], B[0], clamp((A[1] - x) / (A[1] - B[1] || 1))); };
  // the tub
  const top = (s) => belt(out(s)[2 - 1]), low = (s) => bot(out(s)[1]), roll = (s) => { const n = out(s)[3], f = max(0, n) ** 1.5, r = K.rear === 'boot' ? max(0, -n) ** 1.5 : 0; return [0.036 + 0.03 * f + 0.01 * r, 0.026 + 0.02 * f]; };
  const at = (s, y) => { const [x, z, nx, nz] = out(s), yt = belt(z), yb = bot(z), t = clamp((y - yb) / (yt - yb)), f = nz > 0 ? nz ** 1.6 : 0, r = nz < 0 ? (-nz) ** 1.6 : 0; let d = (f ? f * F(t) : 0) + (r ? r * R(t) : 0) + (1 - f - r) * S(t);
    const [rx, ry] = [0.036 + 0.03 * f + (K.rear === 'boot' ? 0.01 * r : 0), 0.026 + 0.02 * f], q = (y - yt + ry) / ry; if (q > 0) d -= rx * (1 - sqrt(max(0, 1 - q * q)));
    if (nx > 0.5) for (const a of [zf, zr]) { const e = hypot(z - a, y - K.r) - RA; if (e < 0.25) d += 0.016 * Math.exp(-(e * e) / 0.0045) * (nx - 0.5) * 2 * (1 - clamp(q)); }
    return [max(0, x + nx * d), y, z + nz * d]; };
  const face = (f, hint, e = 0.004) => (a, b) => { const A = f(a + e, b), B = f(a - e, b), D = f(a, b + e), E = f(a, b - e); let n = unit(cross(sub(A, B), sub(D, E))); const h = hint(a, b); if (dot(n, h) < 0) n = [-n[0], -n[1], -n[2]]; return n; };
  const tubN0 = face(at, (s) => { const q = out(s); return [q[2], 0.05, q[3]]; }, 0.005), tubN = (s, y) => { const q = out(s); let n = tubN0(clamp(s, 0.006, sMax - 0.006), min(y, belt(q[1]) - 0.0055)); if (s < 0.01 || s > sMax - 0.01) n = unit([0, n[1], n[2]]); return n; };
  const edge = (s) => at(s, top(s));
  // the cabin: two loops with the same places round them
  const c = K.cab, zA = c.cz - c.cs, zC = c.rz + c.rs, mid = lerp(c.bz, zC, 0.5), base = [[0, c.cz], [c.xb * 0.5, c.cz - c.cs * 0.16], [c.xb * 0.82, c.cz - c.cs * 0.5], [c.xb * 0.965, zA], [c.xb * 0.992, zA - 0.25], [c.xb, c.bz], [c.xb * 0.985, mid], [c.xb * 0.95, zC], [c.xb * 0.8, c.rz + c.rs * 0.4], [c.xb * 0.45, c.rz + c.rs * 0.09], [0, c.rz]];
  const hA = c.hz - c.hs, tC = c.tz + c.ts, head = [[0, c.hz], [c.xr * 0.5, c.hz - c.hs * 0.16], [c.xr * 0.82, c.hz - c.hs * 0.5], [c.xr * 0.965, hA], [c.xr * 0.99, hA - 0.16], [c.xr, c.bz - 0.05], [c.xr * 0.985, lerp(c.bz - 0.05, tC, 0.5)], [c.xr * 0.95, tC], [c.xr * 0.8, c.tz + c.ts * 0.4], [c.xr * 0.45, c.tz + c.ts * 0.09], [0, c.tz]];
  const Q = [0]; for (let i = 1; i < 11; i++) Q.push(Q[i - 1] + hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1])); const qMax = Q[10], qi = (i) => lerp(Q[floor(i)], Q[min(10, floor(i) + 1)], i - floor(i));
  const over = (L, k, e) => curve([[-Q[1], e * L[1][k]], ...L.map((p, i) => [Q[i], p[k]]), [2 * qMax - Q[9], e * L[9][k]]]), bx = over(base, 0, -1), bz = over(base, 1, 1), hx = over(head, 0, -1), hz = over(head, 1, 1), roof = curve(K.roof);
  const rise = (q) => K.cowl * (1 - (bx(q) / c.xb) ** 2), ground = (q) => belt(bz(q)) + 0.004 + (q < Q[4] ? rise(q) : rise(q) * (K.rear === 'boot' ? 0.75 : 0.3)), crown = (q) => K.crown * (1 - (hx(q) / c.xr) ** 2) * 0.55, RR = 0.055;
  const turnOut = (q) => { const e = 0.01, dx = bx(q + e) - bx(q - e), dz = bz(q + e) - bz(q - e), l = hypot(dx, dz) || 1; return [-dz / l, dx / l]; }, bow = K.bow || 0.022;
  const cab = (q, v) => { q = clamp(q, 0, qMax); const [nx, nz] = turnOut(q), a = [bx(q), ground(q), bz(q)], b = [hx(q), roof(hz(q)) + crown(q), hz(q)], p = mix3(a, b, v), d = bow * (1 + 0.6 * abs(nz)) * 4 * v * (1 - v) * 0.8 + (v > 0.5 ? RR * 0.45 : RR * 0.45 * sst(0, 0.5, v)), w = (v - 0.9) / 0.1; let e = d; if (w > 0) e -= RR * (1 - sqrt(max(0, 1 - w * w))) ; return [q < 1e-4 || q > qMax - 1e-4 ? 0 : max(0, p[0] + nx * e), p[1], p[2] + nz * e]; };
  const cabN0 = face(cab, (q) => { const n = turnOut(clamp(q, 0.011, qMax - 0.011)); return [n[0], 0.3, n[1]]; }, 0.006), cabN = (q, v) => { const n = cabN0(clamp(q, 0.012, qMax - 0.012), clamp(v, 0.008, 0.9905)); return q < 0.01 || q > qMax - 0.01 ? unit([0, n[1], n[2]]) : n; };
  const qAtZ = (z) => { let a = Q[3], b = Q[7]; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (bz(m) > z) a = m; else b = m; } return (a + b) / 2; };
  // the lids: between four edges. f: front (u 0 the middle, 1 the side), b: back, m: down the middle, e: down the side
  const lid = (f, b, m, e, extra = null) => { const f0 = f(0), f1 = f(1), b0 = b(0), b1 = b(1); const P = (u, v) => { const A = f(u), B = b(u), D = m(v), E = e(v), p = [0, 1, 2].map(i => lerp(A[i], B[i], v) + lerp(D[i], E[i], u) - lerp(lerp(f0[i], f1[i], u), lerp(b0[i], b1[i], u), v)); if (extra) p[1] += extra(u, v); return p; };
    const n0 = face(P, () => [0, 1, 0], 0.004); return { at: P, n: (u, v) => { const n = n0(clamp(u, 0.005, 0.995), clamp(v, 0.005, 0.995)); return u < 0.006 ? unit([0, n[1], n[2]]) : n; } }; };
  const cowlS = atZ(zA + 0.04), noseS = noseX(hw * 0.86), cowlP = edge(cowlS), cowl = (u) => { const q = u * Q[3], z = bz(q) + 0.034 * (1 - min(1, u / 0.86) ** 2) - 0.004, x = lerp(bx(q), cowlP[0], u ** 12); return [x, lerp(belt(c.cz) + K.cowl + 0.004, cowlP[1], u * u), lerp(z, cowlP[2], u ** 12)]; };
  const f0 = edge(0), c0 = cowl(0), bonnet = lid((u) => edge(u * noseS), cowl, (v) => [0, lerp(f0[1], c0[1], v) + (K.van ? 0.05 : 0.046) * sin(PI * v ** 0.72) * (1 - 0.35 * v), lerp(f0[2], c0[2], v)], (v) => edge(lerp(noseS, cowlS, v)), (u, v) => 0.011 * Math.exp(-(((u - 0.66 + 0.1 * v) / 0.1) ** 2)) * sin(PI * clamp(v * 0.94 + 0.06)) );
  const tailS = tailX(hw * 0.86), deckS = atZ(zC - 0.005), dq = Q[7], foot = (u) => cab(lerp(qMax, dq, u), 0), d1 = edge(deckS), g0 = foot(0), g1 = edge(sMax), deckF = (u) => { const p = foot(u); return mix3(p, d1, u ** 8); };
  const deck = lid(deckF, (u) => edge(lerp(sMax, tailS, u)), (v) => [0, lerp(g0[1], g1[1], v) + (K.rear === 'boot' ? 0.018 : 0.0) * sin(PI * v), lerp(g0[2], g1[2], v)], (v) => edge(lerp(deckS, tailS, v)));
  const r0 = cab(0, 1), r1 = cab(qMax, 1), rq0 = Q[3] * 0.98, rq1 = Q[7] + 0.02, roofTop = K.h - (K.rails ? 0.012 : 0) - 0.002, roofL = lid((u) => cab(u * rq0, 1), (u) => cab(lerp(qMax, rq1, u), 1), (v) => { const a = lerp(r0[1], r1[1], v); return [0, a + (roofTop - max(r0[1], r1[1]) - 0) * sin(PI * clamp(v)) ** 0.7, lerp(r0[2], r1[2], v)]; }, (v) => cab(lerp(rq0, rq1, v), 1));
  return { K, hl, hw, zf, zr, RA, at, tubN, edge, out, atZ, noseX, tailX, sMax, top, low, cab, cabN, Q, qi, qMax, qAtZ, bonnet, deck, roofL, cowlS, noseS, tailS, deckS, zA, zC, cowl, foot, bz, rq0, rq1, belt };
}

// ---------------------------------------------------------------- the shape of one kind. fine: near to, or from across the car park. G: the glass (near and far are the same)
function make(kind, fine, G = null) {
  const K = KINDS[kind], s = skins(K), B = new Shape(), { at, tubN, edge, cab, cabN } = s, hw = s.hw, roofMat = K.topCol ? M[K.topCol] : M.paint, bump = K.blackBumper ? M.trim : M.paint;
  const tubP = (a, y, o = 0) => { const p = at(a, y), n = tubN(a, y); return [o ? add(p, n, o) : p, n]; }, cabP = (q, v, o = 0) => { const p = cab(q, v), n = cabN(q, v); return [o ? add(p, n, o) : p, n]; };
  // ---- the tub: columns round it (closer together where it turns, and round the wheels), rows up it
  const cols = [], put = (a, lo = null) => cols.push([a, lo]), arch = (z, a) => s.K.r + sqrt(max(0, s.RA ** 2 - (z - a) ** 2)), nA = fine ? 12 : 6;
  const turnTo = (a, b, step, ang) => { let last = a, n0 = s.out(a).slice(); for (let t = a + 0.01; t < b - 0.012; t += 0.01) { const n = s.out(t), d = Math.acos(clamp(n[2] * n0[2] + n[3] * n0[3], -1, 1)); if (t - last > step || d > ang) { put(t); last = t; n0 = n.slice(); } } };
  const sf0 = s.atZ(s.zf + s.RA), sf1 = s.atZ(s.zf - s.RA), sr0 = s.atZ(s.zr + s.RA), sr1 = s.atZ(s.zr - s.RA), st = fine ? 0.16 : 0.5, an = fine ? (K.skid ? 0.25 : 0.165) : 0.42;
  put(0); turnTo(0, sf0, st, an); put(sf0); for (let i = 0; i <= nA; i++) put(s.atZ(s.zf + s.RA * cos(i / nA * PI)), K.r + s.RA * sin(i / nA * PI)); put(sf1); turnTo(sf1, sr0, fine ? 0.3 : 0.9, an); put(sr0); for (let i = 0; i <= nA; i++) put(s.atZ(s.zr + s.RA * cos(i / nA * PI)), K.r + s.RA * sin(i / nA * PI)); put(sr1); turnTo(sr1, s.sMax, st, an); put(s.sMax);
  const rows = fine ? [0, K.skid ? 0.15 : 0.07, K.skid ? 0.24 : 0.19, 0.4, 0.5, 0.6, 0.72, 0.79, 0.85, 1] : [0, K.skid ? 0.15 : 0.07, K.blackBumper ? 0.4 : 0.22, 0.5, 0.77, 1], rolls = fine ? 2 : 1, yAt = (i, j) => { const [a, lo] = cols[i], yt = s.top(a), nz = s.out(a)[3], ry = 0.026 + 0.02 * max(0, nz) ** 1.6, yb = lo === null ? s.low(a) : lo; return j < rows.length ? (lo === null ? lerp(yb, yt - ry, rows[j]) : max(lo, lerp(s.low(a), yt - ry, rows[j]))) : yt - ry + ry * sin((j - rows.length + 1) / rolls * PI / 2); };
  const tub = (i, j) => { const a = cols[i][0], y = yAt(i, j), [p, n] = tubP(a, y); let e = 1; for (const w of [s.zf, s.zr]) e = min(e, 0.72 + 0.28 * sst(0, 0.12, hypot(p[2] - w, y - K.r) - s.RA)); return [p, n, null, shadeAt(p) * e]; };
  const flat = cols.map((c, i) => range(0, rows.length - 1 + rolls, rows.length - 1 + rolls).map(j => at(c[0], yAt(i, j))));
  const onCol = (i, y) => { const L = flat[i]; let j = 0; while (j < L.length - 2 && L[j + 1][1] < y) j++; const A = L[j], B2 = L[j + 1], t = B2[1] - A[1] > 1e-5 ? clamp((y - A[1]) / (B2[1] - A[1])) : 0; return [lerp(A[0], B2[0], t), lerp(A[2], B2[2], t)]; };
  const tubF = (a, y, o = 0) => { a = clamp(a, 0, s.sMax); let i = 0, e = cols.length - 1; while (e - i > 1) { const m = (i + e) >> 1; if (cols[m][0] <= a) i = m; else e = m; } const A = onCol(i, y), B2 = onCol(e, y), t = clamp((a - cols[i][0]) / (cols[e][0] - cols[i][0] || 1)), n = tubN(a, y), p = [lerp(A[0], B2[0], t), min(y, s.top(a)), lerp(A[1], B2[1], t)]; return [o ? add(p, n, o) : p, n]; };
  const nr = rows.length - 1 + rolls, nc = cols.length - 1, lowRow = 1, bumpRow = K.blackBumper ? (fine ? 3 : 2) : 0;
  const isEnd = (i) => { const a = cols[i][0], b = cols[i + 1][0]; return b <= sf0 + 1e-6 || a >= sr1 - 1e-6; };
  if (lowRow) B.grid(nc, lowRow, tub, M.trim); B.grid(nc, nr - lowRow, (i, j) => tub(i, j + lowRow), M.paint, bumpRow ? (i, j) => j + lowRow < bumpRow && isEnd(i) : null);
  if (bumpRow) B.grid(nc, bumpRow - lowRow, (i, j) => tub(i, j + lowRow), M.trim, (i) => !isEnd(i));
  // ---- the lids: bonnet, tail, roof; and the ledge under the side glass
  const along = (a, b) => [a, ...cols.map(c => c[0]).filter((v, i, L) => v > a + 0.01 && v < b - 0.01 && (!i || v - L[i - 1] > 0.004)), b];
  const lidG = (L, nu, nv, m) => B.grid(nu, nv, (i, j) => { const u = i / nu, v = j / nv; return [L.at(u, v), L.n(u, v)]; }, m);
  lidG(s.bonnet, fine ? 10 : 4, fine ? 7 : 3, M.paint); if (K.rear === 'boot') lidG(s.deck, fine ? 7 : 3, fine ? 6 : 2, M.paint); else { const A = along(s.deckS, s.sMax), n = A.length - 1; B.grid(n, 1, (i, j) => { const u = (s.sMax - A[i]) / (s.sMax - s.deckS), e = edge(A[i]), q = lerp(s.qMax, s.Q[7], u), N = s.out(A[i]).slice(); return [j ? add(cab(q, 0.03), [-N[2], 0, -N[3]], 0.012) : e, unit([N[2] * 0.6, 1, N[3] * 0.6])]; }, M.paint); } lidG(s.roofL, fine ? 5 : 2, fine ? 7 : 3, roofMat);
  const ledge = along(s.cowlS, s.deckS); B.grid(ledge.length - 1, 1, (i, j) => { const e = edge(ledge[i]), q = clamp(s.qAtZ(e[2]), s.Q[3], s.Q[7]), p = j ? add(cab(q, 0.03), [1, 0, 0], -0.012) : e; return [p, unit([0.35, 1, 0]), null, 0.8]; }, M.paint);
  // (the black plastic at the foot of the windscreen)
  for (const [u0, u1, n, m] of [[0, 0.9, fine ? 7 : 2, M.trim], [0.9, 1, 1, M.paint]]) B.grid(n, 1, (i, j) => { const u = lerp(u0, u1, i / n); return [j ? add(cab(u * s.Q[3], 0.05), [0, 0, 1], 0.004) : add(s.cowl(u), [0, -0.012, u1 < 1 ? 0.026 * (1 - (u / u1) ** 6) : 0], 1), [0, 1, 0.1], null, 0.7]; }, m);
  // ---- the cabin: pillars and the roof's edge, with holes for the glass
  const q = s.qi, scr = q(2.72), bk = K.van ? null : q(7.45), V0 = 0.05, V1 = 0.865, cells = [{ id: 'screen', a: 0, b: scr, half: 1 }];
  for (const [i, [a, b, kick]] of K.win.entries()) cells.push({ id: 'w' + i, a: s.qAtZ(a), b: s.qAtZ(b), kick: kick || 0, side: 1, i, last: i === K.win.length - 1 }); if (bk) cells.push({ id: 'back', a: bk, b: s.qMax, half: -1 }); else cells.push({ id: 'back', a: q(8.15), b: q(9.75), van: 1 });
  const cq = new Set([0, s.qMax]); const sq = [0, ...cells.flatMap(c => [c.a, c.b]), s.qMax].sort((a, b) => a - b); for (let i = 0; i < sq.length - 1; i++) { const L = sq[i + 1] - sq[i]; if (L < 1e-4) continue; const n = max(1, ceil(L / (fine ? 0.22 : 0.55))); for (const t of range(sq[i], sq[i + 1], n)) cq.add(t); }
  if (fine) for (const t of range(q(2.72), q(4), 4)) cq.add(t); const C0 = [...cq].sort((a, b) => a - b).filter((v, i, A) => !i || v - A[i - 1] > 1e-3), vs = fine ? [0, V0, 0.3, 0.6, V1, 0.9, 0.935, 0.97, 0.992, 1] : [0, V0, V1, 0.94, 1];
  const hole = (i, j) => { const m = (C0[i] + C0[i + 1]) / 2; return vs[j] > V0 - 1e-6 && vs[j + 1] < V1 + 1e-6 && cells.find(c => m > c.a && m < c.b); }, frontW = cells[1], lastW = cells.filter(c => c.side).pop();
  const post = (i, j) => { const m = (C0[i] + C0[i + 1]) / 2; return vs[j] > V0 - 1e-6 && vs[j + 1] < V1 + 1e-6 && m > frontW.b && m < lastW.a && !hole(i, j); };      // (the middle pillars: black, as the glass is)
  const ring = (i, j) => cabP(C0[i], vs[j]), jt = fine ? 5 : 2;
  B.grid(C0.length - 1, jt, ring, M.paint, (i, j) => hole(i, j) || post(i, j)); B.grid(C0.length - 1, vs.length - 1 - jt, (i, j) => ring(i, j + jt), roofMat); if (cells.filter(c => c.side).length > 1) B.grid(C0.length - 1, jt, ring, M.black, (i, j) => !post(i, j));
  // ---- the glass. Each window's outline has its corners rounded; what's between that and the square hole is filled with paint, and there's a black band round the glass
  const windows = [];
  for (const c of cells) { const [r, band, cv] = c.side ? [0.045, 0.014, 0.5] : [0.07, 0.035, 0.55], hgt = hypot(...sub(cab((c.a + c.b) / 2, V1), cab((c.a + c.b) / 2, V0))) / (V1 - V0), m = (x, y) => [x, y / hgt], va = V0 * hgt + 0.004, vb = V1 * hgt - 0.004; let poly;
    const a = c.a + 0.004, b = c.b - 0.004; if (c.half === 1) poly = [[0, va], [b, va], [b, vb], [0, vb]]; else if (c.half === -1) poly = [[s.qMax, va], [a, va], [a, vb], [s.qMax, vb]]; else if (c.van) poly = [[a, va + 0.06], [b, va + 0.06], [b, vb - 0.02], [a, vb - 0.02]];
    else { const k = c.kick * (vb - va); poly = [[a, va], [b, va + k], [b - (c.last ? 0.03 : 0), vb], [a, vb]]; if (c.last && K.win.length > 2) poly[0][1] = va; }
    const line = rounded(poly, r, c.half ? [1, 2] : [0, 1, 2, 3], !c.half, 0.3), ctr = c.half ? [c.half === 1 ? 0 : s.qMax, (va + vb) / 2] : [(a + b) / 2, lerp(va, vb, cv)];
    windows.push({ c, line, ctr, m, band, poly }); if (!fine) continue;
    const box = [c.half === -1 ? c.a : c.a, V0 * hgt, c.b, V1 * hgt], onBox = (p) => { const dx = p[0] - ctr[0], dy = p[1] - ctr[1]; let t = 1e9, e = 0; if (dx > 1e-6 && (box[2] - ctr[0]) / dx < t && c.half !== -1) { t = (box[2] - ctr[0]) / dx; e = 1; } if (dx < -1e-6 && (box[0] - ctr[0]) / dx < t && c.half !== 1) { t = (box[0] - ctr[0]) / dx; e = 3; } if (dy > 1e-6 && (box[3] - ctr[1]) / dy < t) { t = (box[3] - ctr[1]) / dy; e = 2; } if (dy < -1e-6 && (box[1] - ctr[1]) / dy < t) { t = (box[1] - ctr[1]) / dy; e = 0; } return [[ctr[0] + dx * t, ctr[1] + dy * t], e]; };
    const fill = M.paint, of = (e) => c.side && ((e === 1 && !c.last) || (e === 3 && c.i)) ? M.black : fill, V = (p, mm, o = 0) => { const [P, N] = cabP(...m(...p), o); return B.v(P, N, mm); }, n = line.length, N = c.half ? n - 1 : n; let prev = null;
    for (let i = 0; i <= N; i++) { const p = line[i % n], [e, side] = onBox(p), now = [V(p, of(side)), V(e, of(side)), side, e]; if (prev) { B.tri(prev[0], prev[1], now[1]); B.tri(prev[0], now[1], now[0]); if (prev[2] !== side) { const cs = [[box[2], box[1]], [box[2], box[3]], [box[0], box[3]], [box[0], box[1]]], k = [prev[2], side].sort().join(''), ci = { '01': 0, 12: 1, 23: 2, '03': 3 }[k]; if (ci !== undefined) { const q = V(cs[ci], fill); B.tri(prev[1], q, now[1]); } } } prev = now; }
    // (the band: rubber round a door's window, black glass round a screen; bright round the doors' on the smarter ones)
    const inn = (i) => { const a = line[c.half ? max(0, i - 1) : (i + n - 1) % n], b = line[c.half ? min(n - 1, i + 1) : (i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = hypot(tx, ty) || 1; let nx = -ty / l, ny = tx / l; if (nx * (ctr[0] - line[i][0]) + ny * (ctr[1] - line[i][1]) < 0) { nx = -nx; ny = -ny; } if (c.half && (i === 0 || i === n - 1)) { nx = 0; ny = sign(ctr[1] - line[i][1]); } return [line[i][0] + nx * band, line[i][1] + ny * band]; };
    B.grid(N, 1, (i, j) => cabP(...m(...(j ? inn(i % n) : line[i % n])), j ? -0.003 : 0.0015), c.side ? M.rubber : M.black);
  }
  if (G) glassOf(s, windows, cells, G, [V0, V1]);
  // (the dash follows the foot of the windscreen round)
  { const n = fine ? 6 : 1; B.grid(n, 2, (i, j) => { const u = i / n, a = cab(u * s.Q[3] * 0.985, 0.03), x = min(a[0] * 0.95, hw - 0.14); return [j ? [x, a[1] + (j === 1 ? 0.0 : -0.22), min(s.zA - 0.16, a[2] - 0.1)] : [x, a[1] - 0.012, a[2] - 0.045], j === 2 ? [0, 0, -1] : unit([0, 1, -0.3]), null, 0.8]; }, M.dash); }
  // ---- inside: dark walls, seats, a dash and a wheel (on the right: this is Essex)
  B.both(() => { const x = hw - 0.13, zb = K.van ? s.K.cab.bz - 0.1 : s.zC + 0.05, za = s.zA + 0.12, yt = s.belt(0) - 0.02, yf = 0.42, zc = s.K.cab.cz - 0.1, W = (p, n) => B.v(p, n, M.inside, 0.5), quad = (a, b, c, d, n) => { const i = [a, b, c, d].map(p => W(p, n)); B.tri(i[0], i[1], i[2]); B.tri(i[0], i[2], i[3]); };
    quad([-x, yf, za], [x, yf, za], [x, yf, zb], [-x, yf, zb], [0, 1, 0]); for (const e of [1, -1]) quad([e * x, yf, za], [e * x, yt - 0.1, za], [e * x, yt, zb], [e * x, yf, zb], [-e, 0, 0]); quad([-x, yf, zb], [x, yf, zb], [x, yt, zb], [-x, yt, zb], [0, 0, 1]); if (K.van) quad([-x, yt, zb], [x, yt, zb], [x * 0.76, K.roof[1][1] - 0.03, zb], [-x * 0.76, K.roof[1][1] - 0.03, zb], [0, 0, 1]); quad([-x, yf, zc], [x, yf, zc], [x, yt - 0.15, zc], [-x, yt - 0.15, zc], [0, 0, -1]);      // (the front one stops short of the bonnet)
    const seat = (x, z, w, y0) => { const c = fine ? 0.035 : 0; const T = (y, a, zz) => (p) => { const Y = p[1] * cos(a) - p[2] * sin(a), Z = p[1] * sin(a) + p[2] * cos(a); return [x + p[0], y + Y, z + zz + Z]; }; B.box(w, 0.62, 0.13, c, T(y0 + 0.33, -0.3, -0.18), M.seat, 0.9); if (fine) { B.box(w, 0.13, 0.48, c, T(y0, -0.1, 0.12), M.seat, 0.7); if (w < 0.6) B.box(0.25, 0.17, 0.08, 0.02, T(y0 + 0.74, -0.24, -0.31), M.seat, 1); else for (const e of [-1, 1]) B.box(0.24, 0.13, 0.07, 0, ((t) => (p) => { const r = t(p); r[0] += e * w * 0.28; return r; })(T(y0 + 0.7, -0.24, -0.3)), M.seat, 1); } };
    const sy = s.belt(0) - 0.4, sz = s.K.cab.bz + 0.3; seat(-hw * 0.42, sz, 0.48, sy); seat(hw * 0.42, sz, 0.48, sy); if (!K.van) seat(0, sz - (K.rear === 'boot' ? 0.74 : 0.86), hw * 1.42, K.rear === 'boot' ? sy - 0.11 : sy);
    if (fine) { const cx = -hw * 0.42, cy = yt + 0.03, cz = s.zA - 0.2, a = 0.45; const P = (w, r, d = 0) => { const X = cos(w) * r, Y = sin(w) * r; return [cx + X, cy + Y * cos(a) + d * sin(a), cz + Y * sin(a) - d * cos(a)]; }; B.tube(range(0, PI * 2, 14).map(w => P(w, 0.18)), 0.014, 4, M.dash, 1); B.box(0.16, 0.08, 0.04, 0.01, (p) => { const q = P(0, 0); return [q[0] + p[0], q[1] + p[1], q[2] + p[2]]; }, M.dash, 1); B.box(0.32, 0.03, 0.02, 0, (p) => { const q = P(0, 0); return [q[0] + p[0], q[1] + p[1], q[2] + p[2]]; }, M.dash, 1);
      B.box(0.2, 0.055, 0.02, 0.01, (p) => { const c = cab(0, 0.8); return [p[0], c[1] - 0.02 + p[1], c[2] - 0.12 + p[2]]; }, M.dash, 1); }
    // (underneath: dark, and the walls the wheels sit against)
    B.box(K.w - 0.62, 0.36, K.l - 0.9, 0, (p) => [p[0], 0.37 + p[1], p[2]], M.liner, 0.4); B.box(K.w - 0.2, 0.14, s.zf - s.zr - s.RA * 2 - 0.02, 0, (p) => [p[0], 0.29 + p[1], (s.zf + s.zr) / 2 + p[2]], M.liner, 0.4); });
  // ---- the wheels and what they sit in
  for (const a of [s.zf, s.zr]) { const xo = at(s.atZ(a), K.r + s.RA + 0.01)[0] - 0.014, n = fine ? 12 : 6;
    const last = fine ? 3 : 1; B.grid(n, last, (i, j) => { const w = i / n * PI, e = fine && j === last ? 0 : 1, z = a + s.RA * cos(w) * e, y = K.r + s.RA * sin(w) * e, p = at(s.atZ(a + s.RA * cos(w)), K.r + s.RA * sin(w)), x = j === 0 ? p[0] : j === 1 && fine ? p[0] - 0.028 : hw - 0.34; return [[x, y, z], [0, -sin(w), -cos(w)], j === 0 && fine ? null : M.liner, j === 0 ? 0.35 : 0.3]; }, K.clad ? M.trim : fine ? M.paint : M.liner);
    if (K.clad) { const nn = fine ? 12 : 6, wd = K.clad, f = (i, j) => { const w = i / nn * PI, R = s.RA - 0.004 + (j === 0 ? 0 : j === 1 ? 0.006 : wd), z = a + R * cos(w), y = max(K.r + R * sin(w), 0.2), [p, N] = tubF(s.atZ(z), y, (j === 0 ? 0 : j === 1 ? 0.012 : 0.007) + (fine ? 0 : 0.006)); return [p, N]; }; B.grid(nn, 2, f, M.trim); }
    wheel(B, K, [xo, K.r, a], fine, a === s.zf); }
  if (K.clad) { const z0 = s.zf - s.RA, z1 = s.zr + s.RA; const n = fine ? 8 : 2; B.grid(n, 2, (i, j) => { const a = s.atZ(lerp(z0, z1, i / n)), y = s.low(a) + [0.0, K.skid ? 0.15 : 0.075, K.skid ? 0.163 : 0.085][j]; return tubF(a, y, j === 2 ? 0 : fine ? 0.008 : 0.012); }, M.trim); }
  // ---- laid on the skins
  // a patch of the tub from a to b, between two heights (curves of 0 to 1 along it), stood off it by o
  const patch = (a, b, lo, hi, nu, nv, o, m, rim = true, sq = 0) => { const L = typeof lo === 'function' ? lo : () => lo, H = typeof hi === 'function' ? hi : () => hi, mid = a < 0.001, end = b > s.sMax - 0.001, E = [0, 0.012, 0.045, 0.1], us = rim ? [...(mid ? [0] : E), ...range(0, 1, nu).filter(u => (mid || u > 0.13) && (end || u < 0.87) && u > 0 && u < 1), ...(end ? [1] : E.map(e => 1 - e).reverse())] : range(0, 1, nu), vr = rim ? [0, ...range(0, 1, nv), 1] : range(0, 1, nv);
      if (!fine) { const A = [a, ...cols.map(c => c[0]).filter((v, i, L) => v > a + 0.02 && v < b - 0.02 && (!i || v - L[i - 1] > 1e-3)), b]; if (rim) { const e = (b - a) * 0.09; if (a > 0.001) A.splice(1, 0, a + e); if (b < s.sMax - 0.001) A.splice(-1, 0, b - e); A.sort((p, q) => p - q); } B.grid(A.length - 1, nv, (i, j) => { const u = (A[i] - a) / (b - a), k = rim && ((i === 0 && a > 0.001) || (i === A.length - 1 && b < s.sMax - 0.001)) ? 0.2 : 0; return tubF(A[i], lerp(L(u), H(u), lerp(k, 1 - k, j / nv)), typeof o === 'function' ? 0.006 : o); }, m); return; }
      B.grid(us.length - 1, vr.length - 1, (i, j) => { const u = us[i], w = mid ? u : end ? 1 - u : abs(u * 2 - 1), k = rim ? (1 - w ** (sq || 9)) ** (1 / (sq ? 2.4 : 2.6)) : 1, y0 = L(u), y1 = H(u), c = (y0 + y1) / 2, O = typeof o === 'function' ? o(u, vr[j]) : o; return tubF(lerp(a, b, u), c + (lerp(y0, y1, vr[j]) - c) * k, rim && (j === 0 || j === vr.length - 1) ? -0.003 : O); }, m); };
  const ribbon = (pts, f, w, m, o = 0.0042) => { const n = pts.length - 1, R = pts.map(p => f(p[0], p[1], o)); B.grid(1, n, (i, j) => { const t = unit(sub(R[min(n, j + 1)][0], R[max(0, j - 1)][0])), d = unit(cross(R[j][1], t)); return [add(R[j][0], d, (i - 0.5) * w), R[j][1], null, 1]; }, m); };
  const lidR = (L) => (u, v, o = 0) => { const n = L.n(u, v); return [add(L.at(u, v), n, o), n]; }, seg = (a, b, n) => range(0, 1, n).map(t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]), zy = (L) => L.map(([z, y]) => [s.atZ(z), y]);
  if (!fine) { const z = s.zA - 0.17, e = edge(s.atZ(z)), x = e[0] + 0.1 * (K.van ? 1.1 : 1), y = e[1] + 0.085 * (K.van ? 1.6 : 1); B.box(0.2, K.van ? 0.19 : 0.13, 0.085, 0.028, (p) => [x + p[0], y + p[1], z + 0.035 + p[2] - p[0] * 0.35], K.topCol ? M[K.topCol] : K.blackBumper ? M.trim : M.paint, 1);
    const c = lastW; if (c.kick) { const a = lerp(c.a, c.b, 0.0), b = c.b; for (const o of [0.002]) { const A = cabP(a, V0, o), D = cabP(b, V0, o), E = cabP(b, V0 + (V1 - V0) * c.kick, o), F = cabP(b, V1, o), G1 = cabP(b - 0.05, V1, o), ids = [A, D, E, F, G1].map(q => B.v(q[0], q[1], M.paint)); B.tri(ids[0], ids[1], ids[2]); B.tri(ids[2], ids[3], ids[4]); } } }
  if (!fine) { const sd = (a, b, n, w, m) => ribbon(zy(seg(a, b, n)), tubF, w, m, 0.008); if (K.strip) sd([s.zf - s.RA - 0.03, 0.56], [s.zr + s.RA + 0.03, 0.565], 3, 0.066, M.trim); if (K.van) sd([K.gaps[2] + 0.02, 1.02], [s.zr - 0.72, 1.02], 2, 0.034, M.trim); ribbon(range(s.Q[3] + 0.02, lastW.b - 0.01, 4).map(q => [q, 0.032]), cabP, 0.022, K.chromeBelt ? M.chrome : M.rubber, 0.008);
    if (K.chromeBelt || K.blackBumper) for (const i of K.van || K.gaps.length < 3 ? [1] : [1, 2]) { const z = K.gaps[i] + 0.15; sd([z + 0.09, s.belt(z) - (K.van ? 0.16 : 0.107)], [z - 0.09, s.belt(z) - (K.van ? 0.16 : 0.107)], 1, 0.026, K.blackBumper ? M.trim : K.stripes ? M.paint : M.chrome); } }
  lamps(B, K, s, fine, { patch, ribbon, tubP: tubF, lidR, M, G });
  // ---- the gaps round everything that opens
  if (fine) { const g = 0.0065, tb = (z) => s.belt(z) - 0.004, lo = s.low(s.atZ(0)) + (K.skid ? 0.165 : K.clad ? 0.09 : 0.055), D = K.gaps, clear = (z) => abs(z - s.zf) < s.RA + 0.01 ? K.r + sqrt((s.RA + 0.012) ** 2 - (z - s.zf) ** 2) : lo, down = (z, k = 0) => { const y0 = clear(z), y1 = tb(z), l = s.low(s.atZ(z)); return [y1, ...rows.map(t => lerp(l, y1 - 0.022, t)).reverse().filter(y => y > y0 + 0.01 && y < y1 - 0.01), y0].map(y => [z + k * sin(PI * (y - y0) / (y1 - y0)) * 0.02, y]); };
    ribbon(zy(down(D[0], 1)), tubF, g, M.gap); ribbon(zy(down(D[1])), tubF, g, M.gap); ribbon(zy(seg([min(D[0], s.zf - s.RA - 0.02), lo], [K.van ? D[1] : D.length > 2 ? max(D[2], s.zr + s.RA + 0.07) : D[1], lo], 14)), tubF, g, M.gap);
    if (D.length > 2 && !K.van) { const z0 = s.zr + s.RA + 0.07, zT = D[2], P = [[zT, tb(zT)]]; for (const t of range(0, 1, 10)) { const w = lerp(1.15, 0, t), R = s.RA + 0.07; const z = s.zr + R * cos(w), y = K.r + R * sin(w); P.push([max(z, min(zT, z0)), y]); } P.push([z0, lo]); ribbon(zy(P.filter((p, i) => !i || hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.01)), tubF, g, M.gap); }
    // (the bonnet, and the join between each bumper and its wing)
    ribbon([...cols.map(c => c[0]).filter((a, i, A) => a < s.cowlS - 0.02 && (!i || a - A[i - 1] > 0.004)), s.cowlS].map(a => [a, s.top(a)]), (a, y) => { const p = edge(a); return [add(p, [0, 1, 0], 0.0035), unit([0, 1, 0])]; }, g, M.gap);
    const jn = (z0, arc, top) => { const w = arc > 0 ? 0.55 : PI - 0.55, R = s.RA + 0.004, a = arc > 0 ? s.zf : s.zr, y = K.r + R * sin(w), z = a + R * cos(w); ribbon(zy(seg([z, y], [z0, top], 6)), tubF, g, M.gap); }; if (!K.blackBumper) { jn(s.hl - 0.44, 1, lerp(s.low(0), s.top(s.noseS), 0.6)); jn(-s.hl + 0.36, -1, lerp(s.low(s.sMax), s.belt(-s.hl), 0.5)); }
    // (the back: its door or its lid)
    const bx = hw * 0.66, by = s.belt(-s.hl), bl = lerp(s.low(s.sMax), by, 0.475), tx = (x, y) => [s.tailX(x), y];
    if (K.rear === 'hatch') { ribbon([...seg([s.sMax, bl], tx(bx * 0.96, bl), 7)].concat(seg(tx(bx, bl + 0.03), tx(bx * 1.06, by - 0.003), 6)), tubF, g, M.gap); } else if (K.rear === 'boot') { ribbon([...seg([s.sMax, bl], tx(bx * 0.94, bl), 7)].concat(seg(tx(bx, bl + 0.04), tx(bx * 1.12, by - 0.003), 6)), tubF, g, M.gap); }
    else { const y1 = lerp(s.low(s.sMax), by, 0.3); B.both(() => { const P = range(y1, by, 6).map(y => tubF(s.sMax, y, 0.001)).concat(range(0.02, 0.97, 8).map(v => cabP(s.qMax, v, 0.001))); B.grid(1, P.length - 1, (i, j) => [add(P[j][0], [1, 0, 0], (i - 0.5) * 0.009), P[j][1], null, 1], M.gap); }); ribbon(seg([s.sMax, y1], tx(hw * 0.9, y1), 6), tubF, g, M.gap);
      // the sliding door: its back edge and the rail it runs on; hinges; a handle
      ribbon(zy(range(0, 1, 8).map(t => [D[2], lerp(tb(0), lo, t)])), tubF, g, M.gap); ribbon(zy(seg([D[1], lo], [D[2], lo], 8)), tubF, g, M.gap); ribbon(zy(seg([D[2] + 0.02, 1.02], [s.zr - 0.72, 1.02], 9)), tubF, 0.03, M.trim, 0.002); for (const z of [D[1] + 0.0, D[2]]) ribbon(range(0.02, 0.93, 8).map(v => [s.qAtZ(z), v]), cabP, g, M.gap); ribbon(seg([s.qAtZ(D[1]), 0.93], [s.qAtZ(D[2]), 0.93], 6), cabP, g, M.gap); ribbon(seg([s.qAtZ(D[2] - 0.12), 0.1], [s.qAtZ(D[2] - 0.12), 0.86], 5), cabP, 0.012, M.press); for (const v of [0.1, 0.86]) { ribbon(seg([s.qAtZ(D[1] - 0.12), v], [s.qAtZ(D[2] + 0.12), v], 5), cabP, 0.012, M.press); ribbon(seg([s.qAtZ(D[2] - 0.12), v], [s.qAtZ(s.zC + 0.18), v], 7), cabP, 0.012, M.press); } }
    ribbon(range(s.Q[3] + 0.02, lastW.b - 0.01, 10).map(q => [q, 0.032]), cabP, K.chromeBelt ? 0.014 : 0.02, K.chromeBelt ? M.chrome : M.rubber, 0.006);
    // (handles: a dished bit of door, and a bar across it)
    const hd = (z, y) => { const n = 5; B.grid(n, 2, (i, j) => { const u = i / n * 2 - 1, w = j / 2 * 2 - 1, p = tubF(s.atZ(z + u * 0.075), y + w * 0.021 * sqrt(max(0.1, 1 - u ** 4)), 0.0012); return [p[0], unit([p[1][0], p[1][1] - w * 0.9, p[1][2]]), null, 0.35 + 0.25 * abs(w)]; }, M.paint);
      const P = range(-1, 1, 6).map(t => add(...tubF(s.atZ(z + t * 0.092), y + 0.008), 0.008 + 0.018 * (1 - t ** 4))); B.grid(6, 3, (i, j) => { const w = j / 3 * PI * 1.1 - 0.15, p = P[i], n = [sin(w), cos(w), 0], e = i === 0 || i === 6 ? 0.55 : 1; return [[p[0] + n[0] * 0.014 * e - 0.004, p[1] + n[1] * 0.017 * e, p[2]], unit(n), null, 1]; }, K.blackBumper ? M.trim : K.chromeBelt && !K.stripes ? M.chrome : M.paint); };
    const hy = (z) => s.belt(z) - (K.van ? 0.16 : 0.115); hd(D[1] + 0.15, hy(D[1])); if (D.length > 2) hd(K.van ? D[1] - 0.16 : D[2] + 0.16, hy(D[2]));
    // (the filler flap, on one side)
    B.both(() => { const z = s.zr + 0.02, y = K.van ? 0.92 : s.belt(z) - 0.155, P = range(0, PI * 2, 20).map(w => { const c = abs(cos(w)) ** 0.5 * sign(cos(w)), d = abs(sin(w)) ** 0.5 * sign(sin(w)); return [s.atZ(z + c * 0.082), y + d * 0.08]; }), R = P.map(p => tubF(p[0], p[1], 0.001)); B.grid(1, 20, (i, j) => { const g = 0.0045, t = unit(sub(R[min(20, j + 1)][0], R[max(0, j - 1)][0])), d = unit(cross(R[j][1], t)); return [add(R[j][0], d, (i - 0.5) * g), R[j][1], null, 1]; }, M.gap); });
    if (K.strip) { ribbon(zy(seg([s.zf - s.RA - 0.03, 0.55], [s.zr + s.RA + 0.03, 0.56], 10)), tubF, 0.055, M.trim, 0.006); ribbon(zy(seg([s.zf - s.RA - 0.03, 0.579], [s.zr + s.RA + 0.03, 0.589], 10)), tubF, 0.012, M.trim, 0.003); }
    // (mirrors: a shell, its glass, its arm)
    { const big = K.van ? 1.45 : K.wing ? 1 : 1, z = s.zA - 0.17, e = edge(s.atZ(z)), c = [e[0] + 0.1 * (K.van ? 1.1 : 1), e[1] + 0.085 * big + (K.van ? 0.05 : 0), z], a = 0.118, b = 0.075 * big, d = 0.085, shell = K.topCol ? M[K.topCol] : K.blackBumper ? M.trim : M.paint;
      const f = (i, j) => { const w = i / 14 * PI * 2, t = j / 4 * PI / 2, r = cos(t), cw = cos(w), sw = sin(w), X = sign(cw) * abs(cw) ** 0.72 * a * r ** 0.55, Y = sign(sw) * abs(sw) ** 0.72 * b * r ** 0.55, Z = sin(t) * d; return [[c[0] + X - Z * 0.35, c[1] + Y, c[2] + Z], unit([X / (a * a) + 1e-6, Y / (b * b), Z / (d * d) + 0.8 * (1 - r)]), null, 1]; }; B.grid(14, 4, f, shell);
      B.grid(14, 1, (i, j) => { const w = i / 14 * PI * 2, cw = cos(w), sw = sin(w), k = j ? 0.9 : 1; return [[c[0] + sign(cw) * abs(cw) ** 0.72 * a * k, c[1] + sign(sw) * abs(sw) ** 0.72 * b * k, c[2] - (j ? 0.002 : 0)], [0, 0, -1], null, 1]; }, M.rubber);
      const o = B.v([c[0], c[1], c[2] + 0.004], [0, 0.05, -1], M.chrome, 1), ids = range(0, 13, 13).map(i => { const w = i / 14 * PI * 2, cw = cos(w), sw = sin(w); return B.v([c[0] + sign(cw) * abs(cw) ** 0.72 * a * 0.9, c[1] + sign(sw) * abs(sw) ** 0.72 * b * 0.9, c[2] - 0.002], unit([cw * 0.1, sw * 0.1 + 0.05, -1]), M.chrome, 1); }); ids.forEach((id, i) => B.tri(o, id, ids[(i + 1) % 14]));
      B.box(0.1, 0.045, 0.07, 0.012, (p) => [e[0] - 0.005 + p[0], e[1] + 0.03 + p[1] + p[0] * 0.3, z + 0.03 + p[2]], M.trim, 1); }
    // (wipers, resting at the foot of the screen; one at the back)
    B.both(() => { const arm = (q0, q1, v0, v1, k) => { const P = range(0, 1, 5).map(t => cabP(k < 0 ? q1 : lerp(q0, q1, t), lerp(v0, v1, t))), wp = (q, v, o) => { const m = abs(q), [p, n] = cabP(k < 0 ? s.qMax - m : m, v, o); return [[p[0] * (q < 0 ? -1 : 1), p[1], p[2]], [n[0] * (q < 0 ? -1 : 1), n[1], n[2]]]; }; const line = (a, b, va, vb, r, o, n = 6) => B.tube(range(0, 1, n).map(t => wp(lerp(a, b, t), lerp(va, vb, t), o)[0]), r, 4, M.rubber, 1); line(q0, lerp(q0, q1, 0.6), v0 - 0.03, lerp(v0, v1, 0.5) + 0.01, 0.007, 0.022, 3); line(lerp(q0, q1, 0.08), q1, v0 + 0.03, v1 + 0.01, 0.006, 0.009); return P; };
      arm(0.16, -0.5, 0.05, 0.075, 1); arm(-0.5, -1.02 * min(1, hw / 0.9), 0.05, 0.1, 1); if (K.rear === 'hatch' && !K.van) arm(0.0, 0.42, 0.09, 0.12, -1); });
    // (aerial, exhaust)
    B.both(() => { const L = s.roofL, p = L.at(0, K.van ? 0.06 : 0.93); if (K.stripes || K.strip || K.van) { const q = L.at(0, K.stripes ? 0.93 : 0.04); B.tube([q, add(q, [0, 0.03, -0.01], 1), [0, q[1] + 0.3, q[2] - 0.2]], (t) => lerp(0.007, 0.0022, sqrt(t)), 5, M.rubber, 1); B.box(0.035, 0.016, 0.06, 0.006, (v) => [v[0], q[1] + 0.008 + v[1], q[2] + v[2]], M.rubber, 1); }
      else B.grid(6, 5, (i, j) => { const u = i / 6 * 2 - 1, v = j / 5, h = 0.052 * sin(PI * min(1, v * 0.62 + 0.38)) * (v < 0.001 ? 0.1 : 1) * v ** 0.8, x = u * 0.024 * (1 - 0.3 * v); return [[x * (v < 0.02 ? 0.1 : 1), p[1] - 0.004 + h * (1 - abs(u) ** 1.7), p[2] + 0.07 - v * 0.16], unit([u * 1.5, 0.6, 0.3]), null, 1]; }, K.topCol ? M.black : M.paint);
      const ex = (x) => { const y = 0.27 * (K.r / 0.318), z = -s.hl + 0.16; B.spin([[0.02, -0.06, M.liner], [0.024, 0, M.liner], [0.029, 0, M.chrome], [0.03, 0.1, M.steel]].map(p => [p[0], p[1], p[2]]), 10, [0, 0, 0], M.steel); const L = B.L, n = 11 * 4; for (let i = L.P.length / 3 - n; i < L.P.length / 3; i++) for (const A of [L.P, L.N]) { const a = A[i * 3], b = A[i * 3 + 1], c = A[i * 3 + 2]; if (A === L.P) { A[i * 3] = x - c; A[i * 3 + 1] = y + b; A[i * 3 + 2] = z - 0.16 + a; } else { A[i * 3] = -c; A[i * 3 + 2] = a; } } for (let i = L.S.length - n * 4 + 3; i < L.S.length; i += 4) L.S[i] = 190; }; if (kind !== 'hatch' && kind !== 'suv') ex(K.van ? 0.5 : hw * 0.5); });
    if (K.rails) { const a = s.qAtZ(s.zA - 0.35), b = s.Q[7] - 0.02, P = range(0, 1, 6).map(t => { const p = cab(lerp(a, b, t), 1); return [p[0] - 0.035, p[1] + 0.022 + (t < 0.01 || t > 0.99 ? -0.03 : 0.006 * sin(PI * t)), p[2]]; }); B.tube(P, 0.013, 4, K.chromeBelt ? M.alloy : M.trim, 1); }
  }
  B.skin = s; B.windows = windows; return B;
}
// corners of a shape rounded off, and its long sides given points to bend at. which: the corners that are
function rounded(poly, r, which, closed, step) { const n = poly.length, out = [], go = (p) => { const l = out[out.length - 1]; if (l) { const d = hypot(p[0] - l[0], p[1] - l[1]), k = ceil(d / step); for (let i = 1; i < k; i++) out.push([lerp(l[0], p[0], i / k), lerp(l[1], p[1], i / k)]); if (d < 1e-5) return; } out.push(p); };
  for (let i = 0; i < n; i++) { const p = poly[i]; if (!which.includes(i)) { go(p); continue; } const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], la = hypot(a[0] - p[0], a[1] - p[1]), lb = hypot(b[0] - p[0], b[1] - p[1]), ra = min(r, la * 0.45), rb = min(r, lb * 0.45), A = [lerp(p[0], a[0], ra / la), lerp(p[1], a[1], ra / la)], D = [lerp(p[0], b[0], rb / lb), lerp(p[1], b[1], rb / lb)];
    for (const t of range(0, 1, 3)) { const u = (1 - t) ** 2, v = 2 * t * (1 - t), w = t * t; go([A[0] * u + p[0] * v + D[0] * w, A[1] * u + p[1] * v + D[1] * w]); } }
  if (closed) { const p = out[0]; go([p[0], p[1]]); out.pop(); } return out; }

// ---------------------------------------------------------------- lamps, grille, plates, badges
function lamps(B, K, s, fine, { patch, ribbon, tubP, lidR, G }) {
  const hw = s.hw, nz = (x) => s.noseX(x), tx = (x) => s.tailX(x), yF = (t) => lerp(s.low(0), s.top(0), t), yR = (t) => lerp(s.low(s.sMax), s.belt(-s.hl), t), f = (a, b) => fine ? a : b, cu = (...p) => curve(p);
  // a clear cover over a lamp (the glass's)
  const cover = (a, b, lo, hi, nu, nv, o, tint = [0.75, 0.8, 0.84], al = 0.1) => { if (!G) return; G.grid(nu, nv, (i, j) => { const u = i / nu, v = j / nv, e = 4 * v * (1 - v), q = min(1, 6 * u) * min(1, 6 * (1 - u)); const [p, n] = tubP(lerp(a, b, u), lerp(lo(u), hi(u), v), 0.011 + o * sqrt(e * q)); return [p, unit([n[0], n[1] + (v - 0.5) * 0.5, n[2]]), null, 1, al]; }, { c: tint, k: LENS, g: 1, p: 0 }); };
  // a round eye in a lamp: a bright ring, a dark bowl, a glass ball in it
  const eye = (a, y, r, o = 0.008, lit = true) => { const [p0, n] = tubP(a, y), d = unit([n[0] * 0.8, n[1] * 0.5, max(0.4, n[2])]), p = add(p0, n, o), R = unit(cross([0, 1, 0], d)), U = cross(d, R), sg = f(12, 8), ring = (L) => B.grid(sg, L.length - 1, (i, j) => { const w = i / sg * PI * 2, [rr, x, nr, nx, m] = L[j], e = add([0, 0, 0], R, cos(w)), g = add(e, U, sin(w)); return [add(add(p, g, rr * r), d, x), unit(add([d[0] * nx, d[1] * nx, d[2] * nx], g, nr)), m, 1]; }, M.chrome);
    if (fine) ring([[1.05, -0.006, 0.9, 0.5, M.chrome], [0.98, 0.006, 0, 1, M.chrome], [0.76, -0.003, -0.7, 0.7, M.bowl]]); ring(fine ? [[0.76, -0.003, 0.9, 0.5, M.bulb], [0.5, 0.01, 0.55, 0.83, M.bulb], [0.001, 0.015, 0, 1, M.bulb]] : [[1, 0.002, 0.2, 1, M.bulb], [0.001, 0.004, 0, 1, M.bulb]]); };
  const slats = (b, lo, hi, n, m, w = 0.008, o = 0.008) => { if (fine) for (let i = 1; i <= n; i++) { const t = i / (n + 1), xs = range(0, b * 0.985, 7); ribbon(xs.map(a => [a, lerp(lo(a / b), hi(a / b), t)]), (a, y, e) => { const r = tubP(a, y, e); return [r[0], unit([r[1][0], r[1][1] + 0.5, r[1][2]])]; }, w, m, o); } };
  const surround = (b, lo, hi, w, m, n = 10) => { const U = [0, 0.25, 0.5, 0.7, 0.82, 0.9, 0.955, 0.988, 1], P = [...U.map(u => [u * b, lo(u)]), ...U.slice().reverse().map(u => [u * b, hi(u)])].filter((p, i, A) => !i || hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > 0.004); ribbon(P, tubP, w, m, 0.009); };
  const tl = s.top(0), fy = { slim: [0.69, 0.8], wide: [0.6, 0.86], tall: [0.5, 0.9], oval: [0.5, 0.82], slats: [0.58, 0.86], plain: [0.62, 0.84] }[K.grille], GW = { slim: 0.47, wide: 0.47, tall: 0.52, oval: 0.46, slats: 0.6, plain: 0.52 }[K.grille] * hw, g1 = nz(GW), lo = cu([0, yF(fy[0])], [0.6, yF(fy[0])], [1, yF(fy[0] + (fy[1] - fy[0]) * 0.2)]), hi = cu([0, yF(fy[1])], [1, yF(fy[1])]), kn = (u) => (1 - min(1, u) ** 9) ** (1 / 2.6), g0 = (u) => (lo(u) + hi(u)) / 2 - (hi(u) - lo(u)) / 2 * kn(u), gh = (u) => (lo(u) + hi(u)) / 2 + (hi(u) - lo(u)) / 2 * kn(u);
  // the grille
  patch(0, g1, lo, hi, f(7, 2), f(K.van ? 4 : 3, 1), 0.006, K.grille === 'plain' ? M.trim : M.black, fine); slats(g1, g0, gh, { slim: 2, wide: 5, tall: 5, oval: 4, slats: 4, plain: 3 }[K.grille], K.grille === 'plain' || K.grille === 'slats' ? M.trim : K.grille === 'slim' ? M.chrome : M.dark, K.grille === 'slats' ? 0.022 : 0.009, 0.0095);
  if (!fine && ['wide', 'oval', 'tall'].includes(K.grille)) for (const [a, b] of [[lo, (u) => lo(u) + 0.016], [(u) => hi(u) - 0.016, hi]]) patch(0, g1, a, b, 1, 1, 0.006, M.chrome, false);
  if (fine && (K.grille === 'wide' || K.grille === 'oval' || K.grille === 'tall')) surround(g1, g0, gh, 0.014, M.chrome);
  // the badge: a plain round one
  if (fine) B.both(() => { for (const [y, a] of [[K.grille === 'oval' ? yF(0.93) : yF((fy[0] + fy[1]) / 2), 0], [K.rear === 'doors' ? 0 : yR(K.rear === 'boot' ? 0.84 : 0.86), s.sMax]]) { if (!y) continue; const [p0, n] = tubP(a, y, 0.019), U = unit(cross(n, [1, 0, 0])), P = (r, w, o) => add(add(add(p0, [1, 0, 0], cos(w) * r), U, sin(w) * r), n, o); B.grid(12, 2, (i, j) => { const w = i / 12 * PI * 2, r = [0.041, 0.034, 0.0005][j], e = unit(add(n, sub(P(1, w, 0), p0), j === 0 ? 1.5 : 0)); return [P(r, w, [-0.01, 0.005, 0.004][j]), e, j === 2 ? M.dark : M.chrome, 1]; }, M.chrome); } });
  // the lower intake, and a fog lamp each side
  const il = yF(0.1), ih = yF(K.blackBumper ? 0.24 : K.grille === 'slim' ? 0.34 : 0.27), ib = nz(hw * 0.62), iL = cu([0, il], [1, il]), iH = cu([0, ih], [1, ih]); patch(0, ib, iL, iH, f(6, 2), f(3, 1), 0.01, M.black, fine); slats(ib, iL, iH, 2, M.trim, 0.012, 0.014);
  if (fine && K.lamp !== 'square') { const a = nz(hw * 0.7), b = nz(hw * 0.89), m = cu([0, yF(0.2)], [0.5, yF(0.14)], [1, yF(0.17)]), h = cu([0, yF(0.28)], [1, yF(0.4)]); patch(a, b, m, h, 5, 2, 0.008, M.black); eye(nz(hw * 0.78), yF(0.235), 0.032, 0.012); }
  if (K.skid && fine) patch(0, nz(hw * 0.5), yF(0.015), yF(0.08), 3, 1, 0.009, M.alloy);
  // headlamps
  const L = K.lamp;
  if (L === 'round') { const a = nz(hw * 0.7), y = yF(0.7), r = 0.098, sg = f(24, 8), ring = (S0, l, al) => S0.grid(sg, l.length - 1, (i, j) => { const w = i / sg * PI * 2, c = cos(w), e = sin(w), [rr, x, nr, nd, m] = l[j], [p, n] = tubP(a + c * r * rr, y + e * r * rr), [, n0] = tubP(a, y), R = unit(cross([0, 1, 0], n0)), U = cross(n0, R); return [add(p, n0, x), unit(add(add([n0[0] * nd, n0[1] * nd, n0[2] * nd], R, c * nr), U, e * nr)), m, 1, al]; }, M.chrome), gl = { c: [0.8, 0.85, 0.88], k: LENS, g: 1, p: 0 };
    if (!fine) ring(B, [[1.1, 0.01, 0.5, 0.8, M.chrome], [0.9, 0.012, 0, 1, M.bowl], [0.001, 0.02, 0, 1, M.bulb]]); else {ring(B, [[1.12, -0.004, 1, 0.1, M.chrome], [1.1, 0.012, 0.8, 0.5, M.chrome], [1.02, 0.018, 0, 1, M.chrome], [0.95, 0.01, -0.8, 0.6, M.chrome], [0.92, 0.006, -0.5, 0.85, M.bowl], [0.5, 0.006, -0.3, 0.95, M.dark]]); ring(B, [[0.52, 0.006, 0.9, 0.4, M.bulb], [0.4, 0.016, 0.6, 0.7, M.bulb], [0.001, 0.022, 0, 1, M.bulb]]); } if (G) ring(G, [[0.98, 0.012, 0.6, 0.8, gl], [0.7, 0.032, 0.35, 0.95, gl], [0.001, 0.042, 0, 1, gl]], 0.1);
    if (fine) eye(nz(hw * 0.6), yF(0.5), 0.034, 0.008); { const a2 = nz(hw * 0.86), e = s.atZ(s.hl - 0.3); patch(a2, e, yF(0.5), yF(0.55), 3, 1, 0.006, M.amber); } }
  else { const Z = { swept: [0.5, 0.48, [0.6, 0.66, 0.84], [0.84, 0.94, 0.97]], narrow: [0.55, 0.42, [0.72, 0.73, 0.82], [0.9, 0.94, 0.95]], big: [0.63, 0.52, [0.56, 0.58, 0.86], [0.86, 0.97, 1.02]], square: [0.57, 0.16, [0.6, 0.6, 0.62], [0.9, 0.91, 0.9]] }[L];
    const a = nz(hw * Z[0]), b = L === 'square' ? s.atZ(s.hl - Z[1]) : s.atZ(s.hl - Z[1]), yy = (t) => (u) => lerp(yF(t), yF(t), u), l0 = cu([0, yF(Z[2][0])], [0.5, yF(Z[2][1])], [1, yF(Z[2][2])]), h0 = cu([0, yF(Z[3][0])], [0.55, yF(Z[3][1])], [1, yF(Z[3][2])]), kn = (u) => (1 - min(1, abs(u * 2 - 1)) ** 9) ** (1 / 2.6), lo = (u) => (l0(u) + h0(u)) / 2 - (h0(u) - l0(u)) / 2 * kn(u), hi = (u) => (l0(u) + h0(u)) / 2 + (h0(u) - l0(u)) / 2 * kn(u);
    patch(a, b, l0, h0, f(8, 4), f(L === 'big' ? 5 : 3, 1), 0.006, L === 'square' || L === 'big' ? M.bowl : M.black, fine); const w = b - a;
    if (L === 'square') { eye(a + w * 0.36, yF(0.755), 0.062, 0.004); patch(a + w * 0.72, b - 0.01, (u) => yF(0.63), (u) => yF(0.88), f(3, 1), 1, 0.007, M.amber, false); } else if (L === 'big') { eye(a + w * 0.24, yF(0.72), 0.06, 0.004); eye(a + w * 0.5, yF(0.77), 0.056, 0.004); if (fine) patch(a + w * 0.7, a + w * 0.9, (u) => yF(0.76 + 0.03 * u), (u) => yF(0.92), 3, 1, 0.009, M.amber, false); }
    else { const c = (u) => (lo(u) + hi(u)) / 2, rr = (hi(0.3) - lo(0.3)) * 0.37; eye(a + w * 0.24, c(0.24), rr, 0.005); eye(a + w * 0.5, c(0.5) + 0.004, rr, 0.005); if (fine) { ribbon(range(0.03, 0.94, 11).map(u => [a + w * u, lo(u) + 0.01]), tubP, 0.011, M.drl, 0.009); patch(a + w * 0.68, a + w * 0.88, (u) => lerp(lo(0.68 + 0.2 * u), hi(0.68 + 0.2 * u), 0.4), (u) => lerp(lo(0.68 + 0.2 * u), hi(0.68 + 0.2 * u), 0.72), 3, 1, 0.009, M.amber, false); } }
    cover(a, b, lo, hi, 6, 2, 0.02); }
  // tail lamps
  const T = K.tail, tp = { wide: [0.52, 0.3, [0.69, 0.7], [0.88, 0.93]], tall: [0.78, 0.26, [0.6, 0.62], [0.99, 0.98]], upright: [0.66, 0.1, [0.55, 0.56], [0.92, 0.91]], post: [0.88, 0.1, [0.4, 0.4], [0.97, 0.97]], stack: [0.78, 0.13, [0.5, 0.5], [0.94, 0.94]] }[T];
  { const b = tx(hw * tp[0]), a = s.atZ(-s.hl + tp[1]), lo = cu([0, yR(tp[2][1])], [1, yR(tp[2][0])]), hi = cu([0, yR(tp[3][1])], [1, yR(tp[3][0])]), y = (u, t) => lerp(lo(u), hi(u), t), bit = (u0, u1, t0, t1, m, o = 0.0155) => patch(lerp(a, b, u0), lerp(a, b, u1), (u) => y(lerp(u0, u1, u), t0), (u) => y(lerp(u0, u1, u), t1), f(3, 1), 1, o, m, false);
    if (T === 'upright') { patch(a, b, lo, hi, f(7, 3), 1, 0.007, M.chrome, fine); } patch(lerp(a, b, T === 'upright' ? 0.07 : 0), lerp(a, b, T === 'upright' ? 0.94 : 1), (u) => y(u, T === 'upright' ? 0.05 : 0), (u) => y(u, T === 'upright' ? 0.95 : 1), f(7, 3), f(3, 1), T === 'upright' ? 0.012 : 0.0105, M.red, fine);
    if (T === 'wide') { if (fine) { bit(0.06, 0.95, 0.66, 0.78, M.redlit); bit(0.06, 0.95, 0.2, 0.28, M.redlit); } bit(0.6, 0.92, 0.36, 0.58, M.clear); if (fine) bit(0.3, 0.57, 0.36, 0.58, M.amber); }
    else if (T === 'upright') { bit(0.1, 0.92, 0.38, 0.5, M.clear, 0.015); if (fine) bit(0.1, 0.92, 0.52, 0.66, M.amber, 0.015); } else { bit(0.08, 0.93, 0.3, 0.46, M.clear); bit(0.08, 0.93, 0.5, 0.68, M.amber); if (fine) bit(0.15, 0.86, 0.78, 0.9, M.redlit); }
    if (K.rear === 'boot' && fine) { const c = yR(0.9); ribbon(range(0, 1, 6).map(t => [lerp(s.sMax, b, t), c - 0.01]), tubP, 0.014, M.chrome, 0.006); }
    // (the lid's share of a wide lamp is split from the wing's)
    if (fine && T === 'wide') { const ss = tx(hw * 0.685); ribbon(range(0, 1, 4).map(t => [ss, lerp(lo(0.8), hi(0.8), t)]), tubP, 0.007, M.gap, 0.018); } }
  // where the plates go: a dished black bit behind each. (Front, back: { p, n })
  const pf = yF(K.blackBumper ? 0.33 : K.grille === 'tall' ? 0.36 : K.grille === 'slim' ? 0.47 : 0.4), pr = K.plateR < 1 ? lerp(s.low(s.sMax), s.belt(-s.hl), K.rear === 'boot' ? 0.66 : K.plateR * 0.82) : K.plateR; B.plates = [[0, pf], [s.sMax, pr]].map(([a, y], i) => { const k = (x, yy) => s.at(i ? tx(x) : nz(x), yy), z = [[0, 0], [0.26, 0], [0, 0.055], [0.26, 0.055], [0, -0.055], [0.26, -0.055]].map(([x, d]) => abs(k(x, y + d)[2])), zz = max(...z) + 0.006, m = i ? -1 : 1; B.both(() => B.box(0.545, 0.135, 0.02, fine ? 0.005 : 0, (p) => [p[0], y + p[1], m * (zz - 0.012) + p[2]], M.trim, 1)); return [y, m * (zz + 0.0005), i]; });
  if (fine) { const y = pr + 0.088, a = tx(0.3); ribbon(range(0, 1, 5).map(t => [lerp(s.sMax, a, t), y]), (p, q, o) => { const r = tubP(p, q, o + 0.01); return [r[0], unit([0, 1, -0.6])]; }, 0.022, K.rear === 'doors' ? M.trim : K.chromeBelt ? M.chrome : M.paint, 0.008);
    for (const [a, b] of [[s.atZ(-s.hl + 0.2), tx(hw * 0.7)]]) patch(lerp(a, b, 0.5), b, yR(0.16), yR(0.2), 4, 1, 0.005, M.red); if (!K.blackBumper) patch(tx(hw * 0.56), s.sMax, yR(0.035), yR(0.15), 7, 1, 0.006, M.trim); }
  if (K.stripes) { const P = lidR(s.bonnet), nv = f(9, 3), nu = f(3, 1); B.grid(nu, nv, (i, j) => { const v = lerp(0.012, 0.985, j / nv); return P(lerp(0.14, 0.31, i / nu) / s.bonnet.at(1, v)[0], v, 0.0035); }, M.white); }
}

// ---------------------------------------------------------------- a wheel: tyre, rim, spokes, the brake behind them. c: the middle of its face
function wheel(B, K, c, fine, front) {
  const { r, rr, tw } = K, [n, twin, m0] = K.spokes, m = M[m0], sg = fine ? 21 : 12, t = r - rr;
  if (!fine) { B.spin([[r - 0.004, -tw], [r, -0.03], [r - 0.012, -0.002], [rr, -0.002]], sg, c, M.tyre, 1, 0.85);
    // (the far wheel: a bright ring and dark between the spokes)
    B.grid(sg, 2, (i, j) => { const a = i / sg * PI * 2, R = [rr + 0.002, rr - 0.018, 0.03][j], y = cos(a), z = sin(a), w = i % 2 ? M.far : m; return [[c[0] - [0.001, 0.004, 0.02][j], c[1] - y * R, c[2] + z * R], unit([1, -y * 0.12 + 0.05, z * 0.12]), j ? w : m, 0.9]; }, m); return; }
  B.spin([[r - 0.012, -tw], [r, -0.034], [r - 0.012, -0.006], [rr + t * 0.42, 0.005], [rr + 0.014, 0.0], [rr + 0.009, 0.005], [rr - 0.001, -0.01]], sg, c, M.tyre, 1, 0.85);
  B.spin([[rr + 0.001, -0.01], [rr - 0.01, -0.007], [rr - 0.018, -0.022], [rr - 0.022, -0.1, M.dark], [0.06, -0.12, M.liner]], sg, c, m, 1, 0.9);
  if (m0 !== 'steel') { B.spin([[0.15, -0.066], [0.085, -0.066], [0.08, -0.05]].map(p => [p[0] * (front ? 1 : 0.92), p[1]]), 14, c, M.disc, 1, 0.7); const a = front ? 2.5 : 0.6; B.box(0.05, 0.075, 0.13, 0, (p) => { const y = 0.128 + p[1], z = p[2]; return [c[0] - 0.075 + p[0], c[1] + y * cos(a) - z * sin(a), c[2] + y * sin(a) + z * cos(a)]; }, M.trim, 0.7); }
  // the spokes: tapered, dished, their edges turned down
  const steel = m0 === 'steel', R1 = rr - 0.012, face = (q) => steel ? -0.012 + 0.012 * sin(PI * q) : -0.03 - 0.008 * sin(PI * q) + 0.02 * q ** 3;
  for (let i = 0; i < n; i++) for (let k = 0; k < twin; k++) { const a = (i + (twin > 1 ? (k - 0.5) * 0.36 : 0)) / n * PI * 2, lean = twin > 1 ? (k - 0.5) * 0.16 : 0, w0 = (twin > 1 ? 0.012 : n > 7 ? 0.011 : steel ? 0.045 : 0.024), w1 = twin > 1 ? 0.0105 : n > 7 ? 0.01 : steel ? 0.062 : 0.02, prof = [[-1, -0.03, -1, 0], [-1, 0, -0.55, 0.8], [1, 0, 0.55, 0.8], [1, -0.03, 1, 0]];
    B.grid(3, 2, (x, y) => { const q = y / 2, R = lerp(0.045, R1, q), w = lerp(w0, w1, q), [e, d, nt, nx] = prof[x], T = e * w + lean * R * 0.55, ct = cos(a), st = sin(a), Y = R * ct - T * st, Z = R * st + T * ct; return [[c[0] + face(q) + d, c[1] + Y, c[2] + Z], unit([nx, -nt * st, nt * ct]), x === 0 || x === 3 ? M.dark : m, x === 0 || x === 3 ? 0.55 : 1]; }, m); }
  B.spin([[0.062, -0.04], [0.056, -0.022], [0.03, -0.021], [0.028, -0.014, M.dark], [0.0005, -0.011, M.dark]], 9, c, m, 1, 1);
  for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * PI * 2, y = c[1] + cos(a) * 0.045, z = c[2] + sin(a) * 0.045, o = B.v([c[0] - 0.013, y, z], [1, 0, 0], M.dark, 0.6), id = range(0, 4, 4).map(j => { const w = j / 5 * PI * 2; return B.v([c[0] - 0.017, y + cos(w) * 0.008, z + sin(w) * 0.008], unit([0.5, cos(w), sin(w)]), M.dark, 0.6); }); id.forEach((v, j) => B.tri(o, v, id[(j + 1) % 5])); }
}

// ---------------------------------------------------------------- the glass, and the dark under the car (the same draw)
const tint = { screen: [0.02, 0.03, 0.032], side: [0.012, 0.018, 0.02] }, GM = (c) => ({ c, k: PLAST, g: 1, p: 0 });
function glassOf(s, windows, cells, G, [V0, V1]) {
  const K = s.K; G.panes = { from: [G.half.I.length, G.half.P.length] };
  for (const { c } of windows) { const nu = max(2, ceil((c.b - c.a) / 0.3)), nv = 2, scr = !c.side, m = GM(scr ? tint.screen : tint.side), al = c.id === 'screen' ? 0.6 : c.side && c.i === 0 ? 0.68 : 0.84;
    G.grid(nu, nv, (i, j) => { const q = lerp(c.a, c.b, i / nu), v = lerp(V0, V1, j / nv), n = s.cabN(q, v); return [add(s.cab(q, v), n, -0.006), n, null, 1, al]; }, m); }
  G.panes.to = [G.half.I.length, G.half.P.length];
  // the dark under it: thickest in the middle, gone a hand's width outside it
  const n = 16, m = { c: [0, 0, 0], k: SHADE, g: 0, p: 0 }, R = [[0, 0.82, 1], [-0.1, 0.74], [0.03, 0.4], [0.2, 0]]; G.grid(n, R.length - 1, (i, j) => { const [x, z, nx, nz] = s.out(i / n * s.sMax), d = R[j][0]; return [[R[j][2] ? 0 : max(0, x + nx * d), 0.016, z + nz * (R[j][2] ? -0.1 : d)], [0, 1, 0], null, 1, R[j][1]]; }, m);
}

// ---------------------------------------------------------------- the two materials
// (the surf list's four: what it is, its gloss, is it paint, its shade. The paint's colour is the instance's)
const PARS = `varying vec4 vSurf; varying vec3 vTint; varying vec3 vSP;
float pcH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); }
float pcN(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(pcH(vec2(i, 1.0)), pcH(vec2(i + 1.0, 1.0)), f); }`;
const SETUP = `
  float pcK = floor(vSurf.x * 255.0 + 0.5), pcG = vSurf.y, pcAO = vSurf.w, pcMet = pcK > 0.5 && pcK < 1.5 ? 1.0 : 0.0;
#ifndef PC_GLASS
  if (pcK > 7.5) { float w = clamp(0.0065 / max(1e-5, length(fwidth(vSP)) * 0.8), 0.0, 1.0); diffuseColor.rgb = mix(vTint, diffuseColor.rgb, w); pcG = mix(1.0, 0.0, w); }      // (a gap narrower than a pixel is only a bit of one)
  if (!gl_FrontFacing) { diffuseColor.rgb = vec3(0.012); pcG = 0.0; pcMet = 0.0; }      // (the inside of a panel)
  diffuseColor.rgb *= mix(0.35, 1.0, pcAO);
#endif
`;
const SPEC = `
  material.specularShininess = mix(8.0, 420.0, pcG * pcG); material.specularStrength = pcG * mix(0.35, 1.0, pcAO); material.specularColor = mix(vec3(0.05), diffuseColor.rgb, pcMet); material.diffuseColor *= 1.0 - 0.75 * pcMet;
`;
const ENV = `
  float pcA = 0.0;
  { vec3 v = normalize(vViewPosition), r = inverseTransformDirection(reflect(-v, normal), viewMatrix); float nv = clamp(dot(normal, v), 0.0, 1.0), fr = pow(1.0 - nv, 5.0);
    vec3 up = ambientLightColor, gd = ambientLightColor; float ao = 1.0;
  #if NUM_HEMI_LIGHTS > 0
    up += hemisphereLights[0].skyColor; gd += hemisphereLights[0].groundColor;
  #endif
  #ifdef WX_LIT
    if (wxqReal) { up = mix(up, wxSkyL.rgb, wxqOut); gd = mix(gd, wxGnd.rgb, wxqOut); ao = mix(1.0, 0.45 + 0.55 * wxqAO, wxqOut); }
  #endif
    // (what's round it: open sky, brighter and paler low down; a line of hedges and roofs; the tarmac)
    vec2 az = r.xz / max(1e-4, length(r.xz)); float l = dot(up, vec3(0.3, 0.5, 0.2)), h = 0.1 + 0.065 * (pcN(az.x * 4.0 + 20.0) + pcN(az.y * 4.0 + 40.0)), soft = 0.055 + 0.5 * (1.0 - pcG);
    vec3 sky = mix(mix(up, vec3(l), 0.6) * 0.62, up * 0.3, smoothstep(0.05, 0.75, r.y)), far = mix(gd, up, 0.3) * vec3(0.075, 0.085, 0.07), e = mix(mix(gd * 0.17, far, smoothstep(-0.28, -0.02, r.y)), sky, smoothstep(h - soft, h + soft, r.y)) * ao * mix(0.3, 1.0, pcAO);
    float k = pcG * pcG; vec3 f = mix(vec3(0.07 + 0.95 * fr), diffuseColor.rgb * (0.9 + 0.5 * fr), pcMet); if (pcK > 1.5 && pcK < 2.5) f = vec3(0.0);
  #ifdef PC_GLASS
    f = vec3(0.075 + 0.9 * fr) * (pcK > 4.5 ? 0.0 : 1.0); pcA = f.x;
  #endif
    reflectedLight.indirectSpecular += e * f * k; }
`;
function bodyMat(glass) {
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: 60, side: glass ? THREE.FrontSide : THREE.DoubleSide, transparent: glass, depthWrite: !glass }); m.name = glass ? 'parked cars: glass' : 'parked cars';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 surf; varying vec4 vSurf; varying vec3 vTint; varying vec3 vSP;')
      .replace('#include <color_vertex>', glass ? '#include <color_vertex>\n  vSurf = surf; vTint = vec3(1.0); vSP = position;' : `vSurf = surf; vSP = position; vTint = vec3(1.0);
#ifdef USE_INSTANCING_COLOR
  vTint = instanceColor;
#endif
  vColor = color; vColor.rgb *= mix(vec3(1.0), vTint, surf.z);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', (glass ? '#define PC_GLASS\n' : '') + '#include <common>\n' + PARS).replace('#include <color_fragment>', '#include <color_fragment>\n' + SETUP)
      .replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\n' + SPEC).replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + ENV);
    if (glass) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'if (pcK > 4.5) outgoingLight = vec3(0.0); else { float a = diffuseColor.a + (1.0 - diffuseColor.a) * pcA; outgoingLight = (outgoingLight - reflectedLight.indirectSpecular - reflectedLight.directSpecular) * diffuseColor.a / max(a, 0.01) + (reflectedLight.indirectSpecular + reflectedLight.directSpecular) / max(a, 0.01); diffuseColor.a = a; }\n#include <opaque_fragment>');
  };
  m.onBeforeCompile.noValues = true; m.customProgramCacheKey = () => 'rs-parked-' + (glass ? 'g' : 'b'); return m;
}
let MATS = null; const mats = () => (MATS = MATS /* (kept: paint and glass, no pictures of their own) */ || { body: bodyMat(false), glass: bodyMat(true) });

const geoOf = ({ P, N, C: Cc, S, I }, rgba) => { const g = new THREE.BufferGeometry(), n = P.length / 3, q = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) q[i * 4 + k] = Math.round(clamp(N[i * 3 + k], -1, 1) * 127); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true));
  let c; if (rgba) { c = new THREE.BufferAttribute(Cc, 4); } else { const a = new Uint16Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Cc[i] * 65535; c = new THREE.BufferAttribute(a, 4, true); } g.setAttribute('color', c); g.setAttribute('surf', new THREE.BufferAttribute(S, 4, true)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(I) : I, 1)); return g; };

// (worked out as it's wanted and let go of once the cars are up: 400 KB a kind, and the next game's are 20 ms each. memory.js empties the lists the chip's been given)
const MADE = new Map();
function kindOf(kind) { let m = MADE.get(kind); if (!m) { const g = new Shape(), near = make(kind, true, g), far = make(kind, false); m = { near: near.done(), far: far.done(), glass: g.done(), plates: near.plates, skin: near.skin, windows: near.windows, panes: g.panes, half: g.half.I.length, halfV: g.half.P.length / 3 }; MADE.set(kind, m); } return m; }
export const shapesOf = (kind) => kindOf(kind);      // (tests/parkedcars.test.mjs)

export function carBox(c) { const K = SIZES[c.kind] || SIZES.hatch, s = abs(sin(c.ry || 0)), k = abs(cos(c.ry || 0)), hx = (k * K.w + s * K.l) / 2, hz = (s * K.w + k * K.l) / 2; return { x0: c.x - hx, x1: c.x + hx, z0: c.z - hz, z1: c.z + hz, h: K.h }; }

// ---------------------------------------------------------------- number plates: every car's on one picture (white; the back one's yellow by its corners' colour)
function platesOf(cars) {
  const n = cars.length, cols = n <= 9 ? 1 : n <= 32 ? 2 : 3, rows = max(4, ceil(n / cols)), W = 512, H = min(512, 2 ** ceil(Math.log2(rows * (W / cols) / 4.7))), cw = W / cols, ch = H / rows, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#0b0b0c'; g.textAlign = 'center'; g.textBaseline = 'middle';
  cars.forEach((q, i) => { const x = (i % cols + 0.5) * cw, y = (floor(i / cols) + 0.53) * ch, t = String(q.plate || 'RON 1E').toUpperCase().slice(0, 8); g.save(); g.translate(x, y); const fs = cw / 4.7 * 0.86; g.font = `700 ${fs}px "Arial Narrow", Arial, sans-serif`; const w = g.measureText(t).width; g.scale(min(1.06, cw * 0.9 / w), ch / (cw / 4.7)); g.fillText(t, 0, 0); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const P = [], N = [], U = [], Cc = [], I = [], m = new THREE.Matrix4(), v = new THREE.Vector3(), col = [[0.86, 0.86, 0.84], C(0xf2c40c)];
  cars.forEach((q, i) => { const K = MADE.get(q.kind); m.makeRotationY(q.ry || 0).setPosition(q.x, q.y, q.z); K.plates.forEach(([y, z], b) => { const o = P.length / 3, s = b ? -1 : 1, x0 = (i % cols) * cw, y0 = floor(i / cols) * ch; for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(a * s * 0.26, y + e * 0.0555, z).applyMatrix4(m); P.push(v.x, v.y, v.z); v.set(0, 0, s).transformDirection(m); N.push(v.x, v.y, v.z); U.push((x0 + cw * (0.5 + a * 0.485)) / W, 1 - (y0 + ch * (0.5 - e * 0.47)) / H); Cc.push(...col[b]); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }); });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); G.setIndex(I); return new THREE.Mesh(G, new THREE.MeshLambertMaterial({ map: t, vertexColors: true }));
}

// a smashed one: teeth of glass left in every frame, the rest of it on the seats and all over the tarmac (into the glass's own lists)
function smash(K, rnd) {
  const B = new Shape(), s = K.skin, m = { c: [0.5, 0.62, 0.64], k: PLAST, g: 1, p: 0 }, w = { c: [0.75, 0.86, 0.88], k: PLAST, g: 1, p: 0 };
  for (const sx of [1, -1]) { B.L = B.lot(); for (const { c, line, ctr, m: uv } of K.windows) { const n = line.length, e = c.half ? n - 1 : n;
      for (let i = 0; i < e; i++) { const a = line[i], b = line[(i + 1) % n], L = hypot(b[0] - a[0], b[1] - a[1]), k = max(1, Math.round(L / 0.05)); for (let j = 0; j < k; j++) { if (rnd() < 0.16) continue; const p = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], p0 = p(j / k), p1 = p((j + 1) / k), q = p((j + 0.2 + 0.6 * rnd()) / k), d = (0.1 + 0.3 * rnd() ** 2.5), tip = [lerp(q[0], ctr[0], d * (c.side ? 0.9 : 0.5)), lerp(q[1], ctr[1], d)];
          const v = (r, al) => { const [Q, V] = uv(...r), N = s.cabN(Q, V); return B.v(add(s.cab(Q, V), N, -0.004), N, m, 1, al); }; B.tri(v(p0, 0.75), v(p1, 0.75), v(tip, 0.45)); } } }
    const L = B.L, W = B.whole, o = W.P.length / 3; for (let i = 0; i < L.P.length; i += 3) { W.P.push(L.P[i] * sx, L.P[i + 1], L.P[i + 2]); W.N.push(L.N[i] * sx, L.N[i + 1], L.N[i + 2]); } W.C.push(...L.C); W.S.push(...L.S); for (let i = 0; i < L.I.length; i += 3) W.I.push(o + L.I[i], o + L.I[i + (sx > 0 ? 1 : 2)], o + L.I[i + (sx > 0 ? 2 : 1)]); }
  B.L = B.whole; const bit = (x, y, z, r) => { const a = rnd() * 6.3, t = rnd() * 0.5; B.box(r, r * 0.55, r * (0.7 + rnd() * 0.6), 0, (p) => [x + p[0] * cos(a) + p[2] * sin(a), y + r * 0.3 + p[1] + p[0] * t * 0.4, z - p[0] * sin(a) + p[2] * cos(a)], rnd() < 0.4 ? w : m, 1); const C0 = B.L.C; for (let i = C0.length - 24 * 4 + 3; i < C0.length; i += 4) C0[i] = 0.82; };
  for (let i = 0; i < 230; i++) { const a = rnd() * s.sMax, e = rnd() < 0.5 ? -1 : 1, [x, z, nx, nz] = s.out(a), side = abs(nx) > 0.6 && z < s.zA + 0.2 && z > s.zC - 0.3, d = (side ? 0.02 : 0.05) + rnd() ** 2.2 * 0.75; if (!side && rnd() < 0.45) continue; bit(e * (x + nx * d), 0.012, z + nz * d, 0.008 + rnd() * 0.014); }
  for (let i = 0; i < 50; i++) bit((rnd() - 0.5) * s.hw * 1.3, s.belt(0) - 0.33, s.K.cab.bz + 0.28 + (rnd() - 0.5) * 0.4 - (rnd() < 0.4 ? 0.86 : 0), 0.008 + rnd() * 0.01); for (let i = 0; i < 26; i++) { const u = rnd() * 0.85, v = 0.72 + rnd() * 0.25, p = s.bonnet.at(u, v); bit(p[0] * (rnd() < 0.5 ? -1 : 1), p[1], p[2], 0.007 + rnd() * 0.009); }
  return B.done();
}
// the note on it (Lewis's: carpark.js had it first)
function noteTex() { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'), w = 400, h = 300; g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9d3ee'; g.lineWidth = 2; for (let y = 50; y < h; y += 34) { g.beginPath(); g.moveTo(10, y); g.lineTo(w - 10, y); g.stroke(); } g.strokeStyle = '#e2a0a0'; g.beginPath(); g.moveTo(44, 0); g.lineTo(44, h); g.stroke();
  g.fillStyle = '#1a2a7a'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = 'italic 700 34px "Comic Sans MS", "Segoe Print", cursive'; ['Sorry,', 'some drunk guy', 'smashed and', 'broke this.'].forEach((s, i) => g.fillText(s, 56, 78 + i * 52)); g.font = 'italic 22px "Comic Sans MS", cursive'; g.fillText('(it wasn\'t me) — the Oysterfleet', 56, h - 18); g.fillStyle = 'rgba(230,230,200,0.75)'; for (const [x, y] of [[0, 0], [w - 70, 0], [0, h - 26], [w - 70, h - 26]]) g.fillRect(x, y, 70, 26);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------------------------------------------------------------- all of them
const NEAR = 14, AGAIN = 15.5, TRIS = 146000, DRAWS = 16;      // (metres: in full from this near, and till it's this far off again; and the most triangles and draws for all of them together)
export async function buildParkedCars(k, scene, list) {
  const cars = list.map(c => ({ ...c, kind: KINDS[c.kind] ? c.kind : 'hatch', ry: c.ry || 0, y: c.y || 0 })), kinds = [...new Set(cars.map(c => c.kind))], { body, glass } = mats(), meshes = [], t0 = performance.now(); let ms = 0, t = t0;
  const turn = async () => { ms += performance.now() - t; if (late()) await breath(); t = performance.now(); };
  for (const kd of kinds) { kindOf(kd); await turn(); }
  const all = new THREE.Sphere(); { const b = new THREE.Box3(); for (const c of cars) { b.expandByPoint(new THREE.Vector3(c.x, 0, c.z)); b.expandByPoint(new THREE.Vector3(c.x, 2, c.z)); } b.getBoundingSphere(all); all.radius += 3; }
  const put = (m, name) => { m.name = name; m.userData.cell = 'X'; m.updateMatrixWorld(true); meshes.push(m); scene.add(m); return m; };      // (out of doors, all of it: sightlines.js)
  const pool = {}, col = new THREE.Color(), mtx = new THREE.Matrix4();
  for (const kd of kinds) { const mine = cars.filter(c => c.kind === kd), K = kindOf(kd), mk = (G, nm) => { const im = new THREE.InstancedMesh(geoOf(G), body, mine.length); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mine.forEach((c, i) => { im.setMatrixAt(i, mtx.makeRotationY(c.ry).setPosition(c.x, c.y, c.z)); im.setColorAt(i, col.set(c.col ?? 0x8a9098)); }); im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.boundingSphere = all.clone(); im.boundingBox = new THREE.Box3().setFromCenterAndSize(all.center, new THREE.Vector3(all.radius * 2, 6, all.radius * 2)); return put(im, `parked ${kd}, ${nm}`); };
    pool[kd] = { near: mk(K.near, 'near'), far: mk(K.far, 'far'), mine, M: null, C: null, on: new Uint8Array(mine.length), first: true }; pool[kd].M = pool[kd].near.instanceMatrix.array.slice(); pool[kd].C = pool[kd].near.instanceColor.array.slice(); }
  await turn();
  // the glass: every car's, where it stands
  { let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647), parts = cars.map(c => { const K = MADE.get(c.kind), g = K.glass; return { c, g, skip: c.smashed ? K : null, more: c.smashed ? smash(K, rnd) : null }; }), list = parts.flatMap(p => [{ c: p.c, g: p.g, skip: p.skip }, ...(p.more ? [{ c: p.c, g: p.more }] : [])]); let nv = 0, ni = 0; for (const { g } of list) { nv += g.P.length / 3; ni += g.I.length; }
    const O = { P: new Float32Array(nv * 3), N: new Float32Array(nv * 3), C: new Float32Array(nv * 4), S: new Uint8Array(nv * 4), I: new Uint32Array(ni) }; let v = 0, w = 0;
    for (const { c, g, skip } of list) { const a = cos(c.ry), b = sin(c.ry), n = g.P.length; for (let i = 0; i < n; i += 3) { const j = v * 3 + i; O.P[j] = g.P[i] * a + g.P[i + 2] * b + c.x; O.P[j + 1] = g.P[i + 1] + c.y; O.P[j + 2] = -g.P[i] * b + g.P[i + 2] * a + c.z; O.N[j] = g.N[i] * a + g.N[i + 2] * b; O.N[j + 1] = g.N[i + 1]; O.N[j + 2] = -g.N[i] * b + g.N[i + 2] * a; } O.C.set(g.C, v * 4); O.S.set(g.S, v * 4);
      for (let i = 0; i < g.I.length; i++) { if (skip) { const h = i % skip.half; if (i < skip.half * 2 && h >= skip.panes.from[0] && h < skip.panes.to[0]) continue; } O.I[w++] = g.I[i] + v; } v += n / 3; }
    O.I = O.I.slice(0, w); const m = put(new THREE.Mesh(geoOf(O, true), glass), 'parked cars: glass'); m.geometry.boundingSphere = all.clone(); m.renderOrder = 1; await turn(); }
  { const m = put(platesOf(cars), 'parked cars: plates'); m.geometry.boundingSphere = all.clone(); }
  for (const c of cars) if (c.smashed) { const K = MADE.get(c.kind), s = K.skin, g = new THREE.BufferGeometry(), P = [], U = [], N = [], I = [], note = (p, x, y, w, h) => { const o = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(p[0] + x[0] * a * w / 2 + y[0] * b * h / 2, p[1] + x[1] * a * w / 2 + y[1] * b * h / 2, p[2] + x[2] * a * w / 2 + y[2] * b * h / 2); N.push(...cross(x, y)); U.push((a + 1) / 2, (b + 1) / 2); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      // (taped over the passenger's window, on the pavement side as it always was (-x), and a copy under the wiper)
      { const q = (K.windows[1].c.a + K.windows[1].c.b) / 2, p = s.cab(q, 0.42), n = s.cabN(q, 0.42), X = unit([0, sin(-0.06), cos(0.06)]), M1 = [-n[0], n[1], n[2]], Y = unit(cross(M1, X)); note(add([-p[0], p[1], p[2]], M1, 0.012), X, Y, 0.42, 0.31); const p2 = s.cab(0.3, 0.22), n2 = s.cabN(0.3, 0.22), X2 = unit(cross([0, 1, 0], n2)); note(add(p2, n2, 0.016), X2, cross(n2, X2), 0.21, 0.15); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.applyMatrix4(mtx.makeRotationY(c.ry).setPosition(c.x, c.y, c.z)); put(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: noteTex(), side: THREE.DoubleSide })), 'parked cars: the note'); }
  // WHICH ARE DRAWN IN FULL: the nearest of those in view, as many as the budget holds (TRIS, DRAWS: all the cars together, glass
  // and all). Out of view they're not drawn, except for a camera that isn't the one asked about (the sun's, for its shadows), which
  // gets the lot. So each kind's list is the ones in view and then the rest, and it's only written again when that changes
  const R2 = (kd) => SIZES[kd].l / 2 + 1.2, nt = (g) => g.index.count / 3, fixed = meshes.reduce((a, m) => a + (m.isInstancedMesh ? 0 : nt(m.geometry)), 0), notes = cars.filter(c => c.smashed).length, tris = {}; for (const kd of kinds) tris[kd] = [nt(pool[kd].near.geometry), nt(pool[kd].far.geometry)];
  const who = kinds.flatMap(kd => pool[kd].mine.map((c, i) => ({ c, i, p: pool[kd], kd, d: 0, was: 0 }))), fr = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(); let asked = null;
  for (const kd of kinds) for (const im of [pool[kd].near, pool[kd].far]) im.onBeforeRender = (r, s, cam) => { im.count = cam === asked ? im.userData.view : im.userData.all; };
  const sort = (cam) => { asked = cam; let T = fixed, D = 2 + notes; const near = []; for (const p of Object.values(pool)) p.seen = p.full = 0;
    if (cam) { const e = cam.matrixWorld.elements; fr.setFromProjectionMatrix(pv.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix)); for (const w of who) { const { c, p } = w; ball.center.set(c.x, c.y + 0.8, c.z); ball.radius = R2(w.kd); w.was = p.on[w.i]; w.d = hypot(c.x - e[12], c.z - e[14]); w.on = fr.intersectsSphere(ball) && !(R.unseen && R.unseen(c.x, c.z, ball.radius, 2.2)) ? 1 : 0; if (!w.on) continue; T += tris[w.kd][1]; if (!p.seen++) D++; if (w.d < (w.was === 2 ? AGAIN : NEAR)) near.push(w); } } else for (const w of who) { w.was = w.p.on[w.i]; w.on = 1; }
    near.sort((a, b) => a.d * (a.was === 2 ? 0.9 : 1) - b.d * (b.was === 2 ? 0.9 : 1)); for (const w of near) { const more = tris[w.kd][0] - tris[w.kd][1], d = w.p.full ? 0 : 1; if (T + more > TRIS) break; if (D + d > DRAWS) continue; T += more; D += d; w.p.full++; w.on = 2; }
    for (const w of who) if (w.on !== w.was) { w.p.on[w.i] = w.on; w.p.first = true; }
    for (const kd of kinds) { const p = pool[kd]; if (!p.first) continue; p.first = false; let a = 0, b = 0, v = 0; const lay = (im, j, i) => { const M = im.instanceMatrix.array, Q = im.instanceColor.array; for (let e = 0; e < 16; e++) M[j * 16 + e] = p.M[i * 16 + e]; for (let e = 0; e < 3; e++) Q[j * 3 + e] = p.C[i * 3 + e]; };
      for (let i = 0; i < p.mine.length; i++) if (p.on[i] === 2) lay(p.near, a++, i); else if (p.on[i]) lay(p.far, b++, i); v = b; for (let i = 0; i < p.mine.length; i++) if (!p.on[i]) lay(p.far, b++, i);
      p.near.count = p.near.userData.view = p.near.userData.all = a; p.far.count = p.far.userData.view = v; p.far.userData.all = b;      // (none to draw costs nothing, and they stay showing so that sunlight.js knows both as things that cast a shadow)
      for (const im of [p.near, p.far]) im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; } };
  // (till it's first asked, they're all the simple ones: no car's ever drawn twice)
  const R = { meshes, sizes: SIZES, ms, n: cars.length, tick: sort, unseen: null }; sort(null); MADE.clear(); R.ms += performance.now() - t;      // (unseen(x, z, r, height): the level knows something's in the way of one)
  return R;
}

// ---------------------------------------------------------------- a mobility scooter, four wheels: into k.parts, so it's drawn with the rest of the furniture. Its front along +z at ry 0
export function mobilityScooter(k, x, z, ry = 0, col = 0x9a1c22) {
  const at = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), i0 = k.parts.length, BK = 0x17181a, GR = 0x3a3d41, CH = 0xc6cacf, SE = 0x24262a;
  const S = (g, c, kd, gl, p = [0, 0, 0], r = [0, 0, 0]) => { const q = sp(g, c, kd, p, r, { gloss: gl }); q.applyMatrix4(at); k.parts.push(q); }, rod = (a, b, r, c = BK, gl = 0.5, seg = 7) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), g = new L3.CylinderGeometry(r, r, l, seg, 1, true), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q), m = A.addScaledVector(d, 0.5); S(g, c, MTL, gl, [m.x, m.y, m.z], [e.x, e.y, e.z]); };
  const tube = (pts, r, c, kd = MTL, gl = 0.6, seg = 12) => S(new L3.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 5), c, kd, gl);
  // the wheels: a fat grey-black tyre, a five-hole rim in silver, a hub
  for (const sx of [-1, 1]) for (const [wz, R] of [[0.43, 0.13], [-0.36, 0.14]]) { const c = [sx * 0.245, R, wz], rz = -sx * Math.PI / 2; S(turned([[R * 0.6, -0.045], [R * 0.9, -0.05], [R, -0.03], [R, 0.03], [R * 0.9, 0.05], [R * 0.6, 0.045]], 16), 0x1c1d1e, LEATHER, 0.15, c, [0, 0, rz]); S(turned([[0.022, 0.05], [0.03, 0.03], [R * 0.52, 0.022], [R * 0.6, 0.044], [R * 0.64, 0.046]], 14), CH, MTL, 0.8, c, [0, 0, rz]); S(turned([[0, 0.056], [0.02, 0.054], [0.024, 0.044]], 10), BK, PAINT, 0.5, c, [0, 0, rz]);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; S(new L3.CircleGeometry(0.014, 7).rotateX(-Math.PI / 2), BK, PAINT, 0.2, [c[0] + sx * 0.0285, c[1] + Math.cos(a) * 0.052, wz + Math.sin(a) * 0.052], [0, 0, rz]); }
    S(new L3.CylinderGeometry(R + 0.035, R + 0.035, 0.13, 12, 1, true, 0.42 + (wz > 0 ? 0 : 0.1), 2.3).rotateZ(Math.PI / 2), col, PAINT, 0.9, c); }      // (a mudguard over each)
  // the floor: a low pan with a rubber mat, the painted nose up to the tiller, the cover over the motor and batteries
  S(bev(0.42, 0.07, 0.56, 0.025), BK, PAINT, 0.3, [0, 0.145, 0.06]); S(bev(0.37, 0.012, 0.44, 0.005), 0x2e3033, LEATHER, 0.1, [0, 0.185, 0.07]); for (let i = 0; i < 7; i++) S(new L3.BoxGeometry(0.35, 0.005, 0.012), 0x3e4145, LEATHER, 0.1, [0, 0.193, -0.1 + i * 0.056]);
  S(bev(0.4, 0.19, 0.27, 0.07, 2), col, PAINT, 0.9, [0, 0.26, 0.43]); S(bev(0.3, 0.3, 0.1, 0.045, 2), col, PAINT, 0.9, [0, 0.42, 0.36], [-0.3, 0, 0]); S(bev(0.44, 0.06, 0.05, 0.022), BK, PAINT, 0.35, [0, 0.17, 0.6]);
  S(bev(0.42, 0.24, 0.44, 0.075, 2), col, PAINT, 0.9, [0, 0.3, -0.36]); S(bev(0.36, 0.03, 0.34, 0.012), GR, PAINT, 0.3, [0, 0.43, -0.35]); S(bev(0.44, 0.06, 0.05, 0.022), BK, PAINT, 0.35, [0, 0.2, -0.61]); for (const sx of [-1, 1]) { S(bev(0.07, 0.05, 0.02, 0.008), 0xb0141a, GLAZE, 0.9, [sx * 0.15, 0.33, -0.582]); S(bev(0.035, 0.05, 0.02, 0.008), 0xe08a10, GLAZE, 0.9, [sx * 0.095, 0.33, -0.582]); }
  // the seat on its post: squab, back, piping, headrest, arms
  rod([0, 0.42, -0.3], [0, 0.58, -0.3], 0.035, GR, 0.6, 12); S(bev(0.47, 0.09, 0.44, 0.035, 2), SE, LEATHER, 0.4, [0, 0.62, -0.26]); S(bev(0.44, 0.52, 0.09, 0.038, 2), SE, LEATHER, 0.4, [0, 0.9, -0.49], [-0.16, 0, 0]); S(bev(0.3, 0.36, 0.02, 0.01), 0x33363b, LEATHER, 0.35, [0, 0.9, -0.442], [-0.16, 0, 0]); S(bev(0.25, 0.15, 0.07, 0.03, 2), SE, LEATHER, 0.4, [0, 1.24, -0.55], [-0.14, 0, 0]); for (const sx of [-0.06, 0.06]) rod([sx, 1.1, -0.53], [sx, 1.22, -0.55], 0.008, CH, 0.9);
  for (const sx of [-1, 1]) { tube([[sx * 0.23, 0.72, -0.5], [sx * 0.275, 0.79, -0.47], [sx * 0.275, 0.81, -0.3], [sx * 0.275, 0.81, -0.12]], 0.012, GR, MTL, 0.5, 8); S(bev(0.06, 0.035, 0.27, 0.015), BK, LEATHER, 0.3, [sx * 0.275, 0.835, -0.22]); }
  // the tiller: its column, the console with a dial and a key, looped handlebars, a headlamp, mirrors
  rod([0, 0.42, 0.4], [0, 0.93, 0.25], 0.028, GR, 0.5, 10); S(turned([[0.045, 0], [0.04, 0.03], [0.045, 0.06], [0.04, 0.09], [0.034, 0.12]], 12), BK, LEATHER, 0.2, [0, 0.5, 0.376], [-0.29, 0, 0]); S(bev(0.24, 0.07, 0.15, 0.03, 2), BK, PAINT, 0.45, [0, 0.96, 0.24], [0.45, 0, 0]); S(turned([[0, 0.012], [0.022, 0.012], [0.026, 0]], 14), 0xe8e8e4, GLAZE, 0.8, [0, 0.994, 0.222], [0.45, 0, 0]); S(bev(0.05, 0.014, 0.03, 0.005), 0x2f7a4a, GLAZE, 0.8, [0.07, 0.993, 0.226], [0.45, 0, 0]); S(bev(0.012, 0.03, 0.006, 0.002), CH, MTL, 0.8, [-0.07, 1.0, 0.222], [0.45, 0, 0]);
  for (const sx of [-1, 1]) { tube([[sx * 0.08, 0.955, 0.25], [sx * 0.2, 0.97, 0.25], [sx * 0.285, 0.965, 0.2], [sx * 0.29, 0.95, 0.11], [sx * 0.22, 0.94, 0.08]], 0.013, BK, LEATHER, 0.25, 12); rod([sx * 0.17, 0.968, 0.25], [sx * 0.235, 1.2, 0.27], 0.005, BK, 0.5, 5); S(bev(0.11, 0.075, 0.022, 0.01), BK, PAINT, 0.5, [sx * 0.25, 1.23, 0.272], [0, sx * 0.12, 0]); S(bev(0.095, 0.06, 0.004, 0.0015), 0x9fb6c6, GLAZE, 1, [sx * 0.25, 1.23, 0.26], [0, sx * 0.12, 0]); }
  S(turned([[0.03, -0.03], [0.045, 0], [0.047, 0.02], [0.043, 0.024]], 16), BK, PAINT, 0.5, [0, 0.72, 0.36], [Math.PI / 2 - 0.1, 0, 0]); S(turned([[0, 0.03], [0.03, 0.027], [0.043, 0.02]], 16), 0xdfe6ea, GLAZE, 1, [0, 0.72, 0.36], [Math.PI / 2 - 0.1, 0, 0]);
  // the bag hung on the back of the seat: a soft grey-mauve rucksack, its lid with a buckled strap, a pocket each side and one on the back, the two straps over the seat
  { const C = 0x6d6070, C2 = 0x564b59, t = [-0.16, 0, 0], y = 0.86, z = -0.63; S(bev(0.37, 0.47, 0.19, 0.075, 3), C, LEATHER, 0.1, [0, y, z], t); S(bev(0.35, 0.13, 0.23, 0.055, 3), C2, LEATHER, 0.12, [0, y + 0.2, z - 0.045], [-0.3, 0, 0]); S(bev(0.26, 0.2, 0.09, 0.04, 2), C2, LEATHER, 0.1, [0, y - 0.1, z - 0.1], t); for (const sx of [-1, 1]) { S(bev(0.07, 0.2, 0.13, 0.03, 2), C2, LEATHER, 0.1, [sx * 0.2, y - 0.1, z], t); S(bev(0.022, 0.24, 0.008, 0.003), BK, LEATHER, 0.2, [sx * 0.08, y + 0.12, z - 0.165], [-0.2, 0, 0]); S(bev(0.034, 0.03, 0.012, 0.004), GR, MTL, 0.5, [sx * 0.08, y + 0.05, z - 0.17], [-0.16, 0, 0]); tube([[sx * 0.1, y + 0.2, z + 0.06], [sx * 0.1, 1.19, -0.57], [sx * 0.1, 1.17, -0.48], [sx * 0.1, 1.0, -0.43]], 0.012, BK, LEATHER, 0.2, 8); } tube([[-0.05, y + 0.25, z - 0.02], [0, y + 0.31, z - 0.02], [0.05, y + 0.25, z - 0.02]], 0.01, BK, LEATHER, 0.2, 6); }
  return { parts: k.parts.slice(i0), box: { hw: 0.31, hl: 0.66, h: 1.3 } };
}
