// WHAT STANDS OFF A GUN IN A MATE'S CAMO (js/camos.js puts it on, with the camo): Ben's hairline, Oliver's glasses, Aidan W's
// webs, Tommy's one ball... One small shape a gun (under 1,500 triangles, one draw), in the guns' own material with no picture
// (js/weapons/mat.js: the same shader as every gun, so nothing new to build), its colours on its corners.
//   addonMesh(id, gun, m)   the shape for that camo on that gun (made once and shared; m: the gun's model), or null for the metals
//   addonOff(mesh)          that gun's taken it off; the last one to do it lets go of the shape
//   addonSweep()            any left on guns that have gone (nobody has to say so: it's done whenever a new one's made, and as the
//                           match or the locker's left)
// WHERE THINGS GO is worked out once a gun (AT, below, in the gun's own metres: -z the muzzle, +y up, held at the origin), so
// everything's drawn once and fits all thirteen: T the top, S the side, L where a charm hangs, B round the barrel, N the corner
// in front of the sight. Nothing's ever in front of the sights (see lid()), in either hand's way or the magazine's:
// tests/camoaddons.test.mjs holds every one of them to that
import * as THREE from 'three';
import { SURF, T as TEX, packSurf } from './weapons/mat.js';
import { BIRD } from './camoart.js';

// T: [front z, back z, y, half its width, half the width a step down, that step's y]; S: [z, y, x, long, high], the left (R: the
// right, where that's somewhere else: your firing hand's on it); L: [x, y, z]; B: [y, z, half width, half height] (half: only
// over the top of it, there's a hand or the bolt under it); arm: shorter
// arms on his glasses; N: [z, y, how high]
export const AT = {
  ketchup:  { on: 'act', T: [-0.118, 0.02, 0.0712, 0.0095, 0.0125, 0.0675], S: [-0.098, 0.056, 0.0126, 0.066, 0.023], L: [-0.0128, 0.048, -0.128], B: [0.057, -0.139, 0.0135, 0.0165] },
  brown:    { on: 'act', T: [-0.076, 0.03, 0.0712, 0.0095, 0.0125, 0.0675], S: [-0.034, 0.056, 0.0126, 0.066, 0.023], R: [-0.053, 0.056, 0.0126, 0.05, 0.023], L: [-0.0128, 0.049, -0.158], B: [0.0575, -0.1, 0.0135, 0.0165], half: 1 },
  mustard:  { T: [-0.3, -0.075, 0.0742, 0.0042, 0.0098, 0.064], S: [-0.19, 0.051, 0.01, 0.16, 0.028], L: [0, 0.0345, -0.29], B: [0.054, -0.335, 0.0115, 0.0215] },
  cheese:   { T: [-0.146, -0.064, 0.0928, 0.0095, 0.0168, 0.087], S: [0.012, 0.061, 0.018, 0.09, 0.034], R: [-0.137, 0.066, 0.0168, 0.05, 0.028], L: [0, 0.0475, -0.34], B: [0.059, -0.334, 0.0125, 0.0125], N: [-0.06, 0.0935, 0.028] },
  beans:    { T: [-0.175, -0.014, 0.0812, 0.012, 0.0168, 0.076], S: [0.2, 0.002, 0.0202, 0.14, 0.048], L: [0, 0.0125, -0.47], B: [0.04, -0.603, 0.0155, 0.032] },
  monstor:  { T: [-0.203, -0.097, 0.0985, 0.0095, 0.0215, 0.087], S: [0.03, 0.066, 0.0176, 0.085, 0.036], R: [-0.312, 0.068, 0.0229, 0.07, 0.036], L: [0, 0.0362, -0.43], B: [0.07, -0.455, 0.0115, 0.0115], N: [-0.072, 0.0985, 0.032] },
  flamer:   { T: [-0.2, -0.062, 0.0975, 0.0095, 0.027, 0.081], S: [0.05, 0.062, 0.0285, 0.085, 0.03], R: [-0.15, 0.066, 0.0335, 0.08, 0.03], L: [0, 0.0345, -0.44], B: [0.062, -0.497, 0.0195, 0.0195] },
  sausage:  { T: [-0.278, -0.198, 0.1502, 0.0115, 0.0225, 0.14], S: [-0.115, 0.062, 0.0202, 0.11, 0.034], L: [0, 0.027, -0.545], B: [0.07, -0.62, 0.0125, 0.0125] },
  xbow:     { T: [-0.112, 0.0, 0.1395, 0.009, 0.017, 0.129], S: [-0.015, 0.068, 0.0224, 0.09, 0.03], R: [0.17, 0.083, 0.0215, 0.08, 0.02], L: [0, 0.0125, -0.4], B: [0.121, -0.112, 0.0215, 0.0215], half: 1 },
  gravy:    { T: [-0.162, -0.09, 0.1503, 0.044, 0.0535, 0.142], S: [-0.185, 0.095, 0.0522, 0.066, 0.042], L: [0, 0.044, -0.207], B: [0.095, -0.238, 0.0445, 0.0445], arm: 0.8 },
  scotch:   { T: [-0.4, -0.245, 0.1152, 0.03, 0.0352, 0.109], S: [-0.035, 0.088, 0.0255, 0.07, 0.036], R: [-0.325, 0.078, 0.0358, 0.13, 0.05], L: [0, 0.0475, -0.45], B: [0.0745, -0.45, 0.0275, 0.0275], N: [-0.075, 0.1225, 0.032] },
  rpg:      { T: [-0.2365, -0.12, 0.1162, 0.014, 0.0275, 0.105], S: [0.175, 0.08, 0.036, 0.09, 0.036], R: [-0.25, 0.08, 0.035, 0.14, 0.036], L: [0, 0.0535, -0.42], B: [0.08, -0.405, 0.0265, 0.0265], N: [-0.115, 0.1175, 0.032] },
  baguette: { T: [-0.205, -0.09, 0.0985, 0.0095, 0.0215, 0.087], S: [0.03, 0.066, 0.0176, 0.085, 0.036], R: [-0.318, 0.068, 0.0232, 0.075, 0.036], L: [0, 0.0362, -0.475], B: [0.07, -0.52, 0.0115, 0.0115], N: [-0.115, 0.0985, 0.028] },
};

const TAU = Math.PI * 2, _c = new THREE.Color(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), lerp = (a, b, t) => a + (b - a) * t;
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hex = (c) => { _c.set(c); return [_c.r, _c.g, _c.b]; }, mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---- a pile of small shapes, all one geometry: put(), then draw at the origin
class Pile {
  constructor() { this.P = []; this.N = []; this.C = []; this.F = []; this.U = []; this.I = []; this.M = new THREE.Matrix4(); this.of(0xffffff); }
  of(c, rough = 0.6, metal = 0, ao = 1) { this.c = typeof c === 'number' ? hex(c) : c; this.f = packSurf(rough, metal, ao, metal > 0.9 ? TEX.BRUSH : TEX.SMOOTH, 0); return this; }
  put(x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { this.M.compose(_v.set(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)); return this; }
  frame(x, y, z, X, Y, Z, s = 1) { this.M.makeBasis(new THREE.Vector3(...X), new THREE.Vector3(...Y), new THREE.Vector3(...Z)); this.M.scale(new THREE.Vector3(s, s, s)); this.M.setPosition(x, y, z); return this; }
  // (d: 1 the gun's right, -1 its left. x runs along it so words read, y up, z out)
  side(d, x, y, z, s = 1) { return this.frame(d * x, y, z, [0, 0, -d], [0, 1, 0], [d, 0, 0], s); }
  v(x, y, z, nx, ny, nz, c = this.c) { _v.set(x, y, z).applyMatrix4(this.M); _n.set(nx, ny, nz).transformDirection(this.M); this.P.push(_v.x, _v.y, _v.z); this.N.push(_n.x, _n.y, _n.z); this.C.push(Math.round(c[0] * 255), Math.round(c[1] * 255), Math.round(c[2] * 255)); this.F.push(...this.f); this.U.push(_v.z + _v.x, _v.y); return this.P.length / 3 - 1; }
  tri(a, b, c) { this.I.push(a, b, c); }
  grid(rows, cols, f, wrap) { const at = []; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) at.push(f(i, j)); for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = at[i * (cols + 1) + j], b = at[i * (cols + 1) + j + 1], c = at[(i + 1) * (cols + 1) + j], d = at[(i + 1) * (cols + 1) + j + 1]; if (!(wrap & 1 && i === 0)) this.tri(a, b, d); if (!(wrap & 2 && i === rows - 1)) this.tri(a, d, c); } }
  // a ball, squashed as you like (col: a colour for each spot on it)
  ball(x, y, z, rx, ry = rx, rz = rx, n = 8, col) { const m = Math.max(2, n >> 1); this.grid(m, n, (i, j) => { const a = i / m * Math.PI, b = j / n * TAU, sx = Math.sin(a) * Math.cos(b), sy = Math.cos(a), sz = -Math.sin(a) * Math.sin(b), l = Math.hypot(sx / rx, sy / ry, sz / rz); return this.v(x + sx * rx, y + sy * ry, z + sz * rz, sx / rx / l, sy / ry / l, sz / rz / l, col && col(sx, sy, sz)); }, 3); return this; }
  // a bent rod: r a number, or how thick it is along it (0 at its end: a point); c1: the colour its far end fades to
  rod(pts, r, n = 4, c1) { const L = pts.length - 1, c0 = this.c, t = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Vector3(), R = typeof r === 'function' ? r : () => r, ring = []; const D = (i) => t.set(pts[Math.min(L, i + 1)][0] - pts[Math.max(0, i - 1)][0], pts[Math.min(L, i + 1)][1] - pts[Math.max(0, i - 1)][1], pts[Math.min(L, i + 1)][2] - pts[Math.max(0, i - 1)][2]).normalize();
    D(0); u.set(Math.abs(t.x) > 0.8 ? 0 : 1, 0, Math.abs(t.x) > 0.8 ? 1 : 0).cross(t).normalize();
    for (let i = 0; i <= L; i++) { D(i); u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u); const k = R(i / L), p = pts[i], c = c1 ? mixc(c0, c1, i / L) : c0, row = []; if (k <= 1e-6) { const a = this.v(...p, t.x, t.y, t.z, c); for (let j = 0; j < n; j++) row.push(a); } else for (let j = 0; j < n; j++) { const a = j / n * TAU; q.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); row.push(this.v(p[0] + q.x * k, p[1] + q.y * k, p[2] + q.z * k, q.x, q.y, q.z, c)); } ring.push(row);
      if (i) for (let j = 0; j < n; j++) { const a = ring[i - 1][j], b = ring[i - 1][(j + 1) % n], d = row[j], e = row[(j + 1) % n]; if (a !== b) this.tri(a, b, e); if (d !== e) this.tri(a, e, d); } } return this; }
  // turned on a lathe, round y: [[radius, y, colour (from here up)], ...] from the bottom
  turn(prof, n = 12) { for (let k = 0; k + 1 < prof.length; k++) { const [r0, y0, c] = prof[k], [r1, y1] = prof[k + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = -(r1 - r0) / l; if (c != null) this.c = typeof c === 'number' ? hex(c) : c; if (l < 1e-7) continue; this.grid(1, n, (i, j) => { const a = j / n * TAU, r = i ? r0 : r1, y = i ? y0 : y1; return this.v(Math.cos(a) * r, y, -Math.sin(a) * r, Math.cos(a) * nr, ny, -Math.sin(a) * nr); }, (r1 < 1e-6 ? 1 : 0) | (r0 < 1e-6 ? 2 : 0)); } return this; }
  // a flat shape stood off a surface, t thick, its edge sloped (b); both: its back's finished too (it hangs)
  plate(pts, t, b = 0.0006, both) { let p = pts.map(q => new THREE.Vector2(q[0], q[1])); if (THREE.ShapeUtils.area(p) < 0) p = p.reverse(); const n = p.length, e = p.map((q, i) => { const r = p[(i + 1) % n], l = Math.hypot(r.x - q.x, r.y - q.y) || 1; return [(r.y - q.y) / l, -(r.x - q.x) / l]; });
    const ins = p.map((q, i) => { const a = e[(i + n - 1) % n], c = e[i], k = Math.max(0.5, 1 + a[0] * c[0] + a[1] * c[1]); return new THREE.Vector2(q.x - (a[0] + c[0]) / k * b, q.y - (a[1] + c[1]) / k * b); }), F = THREE.ShapeUtils.triangulateShape(ins, []);
    for (const s of both ? [1, -1] : [1]) { const h = both ? t / 2 : t, base = this.P.length / 3; for (const q of ins) this.v(q.x, q.y, s * h, 0, 0, s); for (const f of F) s > 0 ? this.tri(base + f[0], base + f[1], base + f[2]) : this.tri(base + f[0], base + f[2], base + f[1]);
      const lo = both ? 0 : 0, k = Math.SQRT1_2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, [nx, ny] = e[i], A = this.v(ins[i].x, ins[i].y, s * h, nx * k, ny * k, s * k), B = this.v(ins[j].x, ins[j].y, s * h, nx * k, ny * k, s * k), C = this.v(p[i].x, p[i].y, s * (h - b), nx, ny, 0), D = this.v(p[j].x, p[j].y, s * (h - b), nx, ny, 0), G = this.v(p[i].x, p[i].y, lo, nx, ny, 0), H = this.v(p[j].x, p[j].y, lo, nx, ny, 0); const Q = s > 0 ? (a, c, d, f) => { this.tri(a, c, f); this.tri(a, f, d); } : (a, c, d, f) => { this.tri(a, f, c); this.tri(a, d, f); }; Q(C, D, A, B); Q(G, H, C, D); } } return this; }
  // a bent sheet, smooth: f(i / rows, j / cols) -> [x, y, z, colour]
  skin(rows, cols, f) { const G = []; for (let i = 0; i <= rows; i++) G.push(Array.from({ length: cols + 1 }, (_, j) => f(i / rows, j / cols))); const d = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    this.grid(rows, cols, (i, j) => { const p = G[i][j], u = d(G[Math.max(0, i - 1)][j], G[Math.min(rows, i + 1)][j]), v = d(G[i][Math.max(0, j - 1)], G[i][Math.min(cols, j + 1)]), n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = Math.hypot(...n) || 1; return this.v(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, p[3]); }); return this; }
  // a flat round facing out (z), for a colour on something
  spot(x, y, z, r, n = 10) { const c = this.v(x, y, z, 0, 0, 1), e = []; for (let i = 0; i < n; i++) e.push(this.v(x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r, z, 0, 0, 1)); for (let i = 0; i < n; i++) this.tri(c, e[i], e[(i + 1) % n]); return this; }
  // (each triangle turned to face the way its corners do, whichever way round it was drawn)
  done() { const { P, N, I } = this; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; if ((uy * vz - uz * vy) * (N[a] + N[b] + N[c]) + (uz * vx - ux * vz) * (N[a + 1] + N[b + 1] + N[c + 1]) + (ux * vy - uy * vx) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
    const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.C), 3, true)); g.setAttribute('surf', new THREE.BufferAttribute(new Uint8Array(this.F), 4, true)); g.setAttribute('wuv', new THREE.BufferAttribute(new Float32Array(this.U), 2)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.tris = this.I.length / 3; return g; }
}

// ---- things more than one of them has
// how high something can stand at x across the gun: under the line of the sights in the middle, a touch over it out at the sides
// (scoped guns: the gun's put away as you look through the scope)
const lid = (A, x = 0) => A.scope ? A.T[2] + 0.034 : A.sight + (Math.abs(x) < 0.0125 ? (A.N ? -0.008 : -0.002) : 0.004);
const sideOf = (A, d) => (d > 0 && A.R) || A.S;
// a spot on the top, u along it (0 the front, 1 the back, no more than `long` of it), v across it (-1..1, over the step and down): [x, y, z, how far it leans out]
const onTop = (A, u, v, long = 1) => { const [z0, z1, y, w, w2, y2] = A.T, a = Math.abs(v), s = Math.sign(v), z = z0 + u * Math.min(long, z1 - z0); return a < 0.55 ? [s * w * a / 0.55, y, z, a * 0.5] : [s * lerp(w, w2, (a - 0.55) / 0.45), lerp(y, y2, (a - 0.55) / 0.45), z, 0.28 + (a - 0.55) * 1.6]; };
// a lock of hair at p, leaning out by `lean`, swept back by `back`
const lock = (P, A, p, len, r, lean, back, c0, c1, curl = 0) => { const s = Math.sign(p[0]) || 1, ux = Math.sin(lean) * s, uy = Math.cos(lean); let k = 1; const top = p[1] + uy * len * 0.62; if (top > lid(A, p[0] + ux * len * 0.5)) k = Math.max(0.12, (lid(A, p[0]) - p[1]) / (uy * len * 0.62)); const Y = uy * k, B = back + (1 - k) * 0.55; P.c = c0; P.rod([[p[0] - ux * 0.001, p[1] - 0.0012, p[2]], [p[0] + ux * len * 0.5, p[1] + Y * len * 0.55, p[2] + B * len * 0.35], [p[0] + ux * len * 0.85 + curl * len, p[1] + Y * len * 0.62 - uy * 0, p[2] + B * len]], (t) => r * (1 - t) * (1 + t), 3, c1); };
// a little ball chain down from L, and what's on the end of it (its top at 0, 0, 0, facing out to the left and back a bit)
const charm = (P, A, len, f, yaw = -Math.PI / 2 + 0.5) => { const [x, y, z] = A.L, n = Math.max(3, Math.round(len / 0.0042)), X = x < 0 ? x - 0.004 : x; P.put(0, 0, 0).of(0xd9dde3, 0.22, 1); P.ball(x, y, z, 0.0032, 0.0024, 0.0032, 6); for (let i = 0; i < n; i++) P.ball(lerp(x, X, Math.min(1, i / 3)), y - 0.002 - (i + 0.5) * len / n, z, 0.0016, 0.0016, 0.0016, 4); P.put(X, y - 0.002 - len, z, 0, yaw); f(P); };
const HEART = [[0, -15], [6, -8.5], [12.5, -2], [15, 4.5], [13, 11], [7.5, 13.5], [3, 11.5], [0, 7.5], [-3, 11.5], [-7.5, 13.5], [-13, 11], [-15, 4.5], [-12.5, -2], [-6, -8.5]], ZIG = [[0, 7.5], [-3.4, 3], [3, -0.8], [-2.4, -6.5], [0, -15]];
const half = (d, k, o) => { const R = HEART.slice(0, 8), L = [HEART[0], ...HEART.slice(7).reverse()].reverse(), q = d > 0 ? [...R, ...ZIG.slice(1, 4)] : [HEART[7], ...HEART.slice(8), HEART[0], ...ZIG.slice(1, 4).reverse()]; return q.map(([x, y]) => [(x + d * o) * k, y * k]); };
const clover = (n, r) => { const out = [], m = n === 4 ? 9 : 11; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const t = j / (m - 1) * 2 - 1, a = (n === 4 ? (i + 0.5) / 4 : i / 3 + 0.25) * TAU + t * (n === 4 ? 0.72 : 0.96), k = 0.34 + 0.66 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.5) - 0.15 * Math.exp(-t * t * 26); out.push([Math.cos(a) * r * k, Math.sin(a) * r * k]); } return out; };
// something thick run along the top and down the sides (sauce, froth)
const run = (P, A, R, { c, lt, rough = 0.18, long = 0.19, lump = 0.35 }) => {
  const [z0, z1, y, w, w2, y2] = A.T, l = Math.min(long, z1 - z0), H = Math.min(0.0085, lid(A) - y), C = hex(c), L = hex(lt), n = Math.max(5, Math.round(l / 0.021)), D = [0, 1].map(() => Array.from({ length: n }, () => [0.007 + R() * R() * 0.021, 0.3 + R() * 0.4])), p1 = R() * 6, p2 = R() * 6;
  // (each side its own drips, one every couple of centimetres, no two the same length; shut at both ends)
  const down = (k, u) => { const q = Math.min(n - 1, Math.floor(u * n)), [d, m] = D[k][q], t = Math.abs(u * n - q - m) / 0.24; return 0.0035 + d * Math.exp(-Math.pow(t, 2.4)); };
  P.put(0, 0, 0).of(C, rough).skin(44, 8, (u, v) => { const e = Math.min(1, Math.min(u, 1 - u) * 16), q = Math.sqrt(1 - (1 - e) * (1 - e)), X = v * 2 - 1, a = Math.abs(X), s = Math.sign(X), z = z0 + u * l, h = H * q * (0.62 + lump * (0.55 * Math.sin(u * 23 + p1) * Math.cos(X * 2 + p2) + 0.45 * Math.sin(u * 41 + p2 + X * 3)));
    if (a < 0.51) return [s * w * 0.95 * a * 2, y + Math.max(0.0006, h), z, mixc(C, L, 0.5 + 0.5 * Math.sin(u * 31 + X * 4))]; if (a < 0.76) return [s * (w2 + 0.0022 * q), lerp(y2, y, 0.25) + h * 0.25, z, C];
    return [s * (w2 + (a < 0.99 ? 0.003 : -0.0006) * Math.max(0.2, q)), y2 - (0.0006 + down(s > 0 ? 1 : 0, u) * q) * (a < 0.99 ? 0.62 : 1), z, C]; }); };

// ---- RONNIE'S: a bit of whatever that gun used to be, run over the top, and the thing itself on the chain
const tin = (r, h, bands) => [[0, -h, 0xc9ced4], [r * 0.9, -h, 0xc9ced4], [r, -h + 0.0008, 0xc9ced4], ...bands.map(([t, c]) => [r, -h + 0.0012 + (h - 0.0024) * t, c]), [r, -0.0012, 0xc9ced4], [r * 0.92, -0.0002, 0xc9ced4], [r * 0.84, -0.001, 0xaeb4bb], [0, -0.001]];
const squeezy = (body, cap, lab, ink) => [[0, -0.029, body], [0.0072, -0.029, body], [0.0078, -0.026, body], [0.0076, -0.0225, lab], [0.0074, -0.0185, ink], [0.0072, -0.0165, lab], [0.007, -0.0125, body], [0.0056, -0.0085, cap], [0.0044, -0.0068, cap], [0.0018, -0.0005, cap], [0, 0]];
const FOODS = {
  ketchup: { c: 0xc41414, lt: 0xe8453a, t: squeezy(0xd32020, 0xf4f4f0, 0xffffff, 0x2f8a35) }, brown: { c: 0x3a180a, lt: 0x6b3518, t: squeezy(0x3e1c0c, 0xb3261e, 0xe8d9a8, 0x1f3f8c) }, mustard: { c: 0xf0ae08, lt: 0xffd640, t: squeezy(0xffc400, 0xd32f2f, 0xd32f2f, 0xffe27a) },
  cheese: { c: 0xffb300, lt: 0xffd75a, t: tin(0.0066, 0.03, [[0, 0xff9800], [0.3, 0x1565c0], [0.62, 0xffc107]]) }, beans: { c: 0xb93c0c, lt: 0xd2551a, bean: 1, t: tin(0.009, 0.022, [[0, 0x1b8a92], [0.24, 0xff7a1a], [0.62, 0x1b8a92]]) }, monstor: { c: 0x55e01a, lt: 0xc8ff9a, t: tin(0.0072, 0.03, [[0, 0x0c0d0e], [0.3, 0x7cff3a], [0.46, 0x0c0d0e], [0.58, 0x7cff3a], [0.7, 0x0c0d0e]]) },
  baguette: { flour: 1, loaf: 1 }, sausage: { c: 0xf2b705, lt: 0xffdf50, zig: 1, dog: 1 }, gravy: { c: 0x57290f, lt: 0x8a4f28, t: tin(0.009, 0.026, [[0, 0xb3261e], [0.42, 0xffffff], [0.6, 0xb3261e]]) }, scotch: { crumb: 1, egg: 1 },
  rpg: { c: 0x57290f, lt: 0x8a4f28, t: tin(0.009, 0.026, [[0, 0x5d6130], [0.42, 0xefe9d4], [0.6, 0x5d6130]]) }, flamer: { c: 0xd01808, lt: 0xff7a1a, t: squeezy(0xe03010, 0x2e7d32, 0xffd75a, 0xb71c1c) }, xbow: { chips: 1, fork: 1 },
};
function food(P, A, R, gun) {
  const F = FOODS[gun], [z0, z1, y, w, w2, y2] = A.T, l = Math.min(0.15, z1 - z0), room = Math.min(0.012, lid(A) - y); P.put(0, 0, 0);
  if (F.zig) { P.of(F.c, 0.2); const q = []; for (let i = 0; i <= 26; i++) q.push([(i & 1 ? 1 : -1) * w * 0.85, y + 0.0022, z0 + i / 26 * l]); P.rod(q, 0.0036, 6); }
  else if (F.crumb || F.flour) { for (let i = 0; i < 50; i++) { const p = onTop(A, R(), R() * 2 - 1, l), r = F.flour ? 0.0016 + R() * 0.0016 : 0.0018 + R() * 0.0026; P.of([0xd98a3a, 0x9c5218, 0xe8a650, 0xb8651f][i & 3], 0.8); if (F.flour) P.of(i & 1 ? 0xf7ecd2 : 0xe2b670, 0.9); P.ball(p[0], p[1], p[2], r * 1.3, r, r, 4); } if (F.flour) for (let i = 0; i < 4; i++) { P.of(0xf3dfb2, 0.85).ball(0, y, z0 + (i + 0.5) / 4 * l, w * 1.2, Math.min(room, 0.005), l / 11, 8); } }
  else if (F.chips) { for (let i = 0; i < 11; i++) { const p = onTop(A, (i + 0.5) / 11, R() * 1.4 - 0.7, l), a = R() * 3, h = 0.011 + R() * 0.007, k = 0.0031; P.frame(p[0], p[1] + k * 0.8 + (i & 1) * k, p[2], [Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]).of(i % 3 ? 0xffc83c : 0xe8a61e, 0.55); P.frame(p[0], p[1] + k * 0.4 + (i & 1) * k * 1.4, p[2], [Math.cos(a), 0, Math.sin(a)], [Math.sin(a), 0, -Math.cos(a)], [0, 1, 0]); P.plate([[-h, -k], [h, -k], [h, k], [-h, k]], k * 1.8, 0.0007); } }
  else { run(P, A, R, F); if (F.bean) for (let i = 0; i < 11; i++) { const p = onTop(A, R(), R() * 1.7 - 0.85, l); P.of(i & 1 ? 0xe88a4a : 0xd9702c, 0.3).ball(p[0], Math.min(p[1] + 0.003, lid(A) - 0.0038), p[2], 0.0042, 0.0036, 0.0062, 6); } }
  charm(P, A, 0.018, () => {
    if (F.t) { P.of(0xffffff, 0.28).turn(F.t, 14); return; } const M = P.M.clone();
    if (F.loaf) { P.of(0xc98a3a, 0.75).ball(0, -0.022, 0, 0.0068, 0.022, 0.0068, 10); P.of(0xf6e3b6, 0.85); for (let i = 0; i < 4; i++) P.ball(0, -0.008 - i * 0.0092, 0.0052, 0.0052, 0.0017, 0.0026, 6); }
    if (F.dog) { P.of(0x9c4d26, 0.3).rod([[0, 0, 0], [0.0015, -0.007, 0], [0.0042, -0.016, 0], [0.0025, -0.027, 0], [-0.0015, -0.034, 0]], (t) => 0.0062 * Math.sqrt(Math.max(0.05, Math.sin(Math.PI * (0.06 + t * 0.88)))), 9); P.of(0xffd21a, 0.2); const q = []; for (let i = 0; i <= 9; i++) q.push([(i & 1 ? 0.003 : -0.003) + 0.0024, -0.005 - i * 0.0026, 0.0062]); P.rod(q, 0.0012, 4); }
    if (F.egg) { P.of(0xa85a1c, 0.85).ball(0, -0.0125, -0.001, 0.0125, 0.0125, 0.0115, 12); for (const [r, z, c] of [[0.0112, 0.0095, 0xcf8a72], [0.0082, 0.0108, 0xfffdf4], [0.0046, 0.0122, 0xffb81c]]) P.of(c, 0.45).ball(0, -0.0125, z - 0.003, r, r, 0.0035, 12); }
    if (F.fork) { P.of(0xd2a468, 0.7); P.plate([[-0.004, 0], [0.004, 0], [0.0042, -0.022], [0.0062, -0.038], [0.003, -0.037], [0.0008, -0.0235], [-0.0008, -0.0235], [-0.003, -0.037], [-0.0062, -0.038], [-0.0042, -0.022]], 0.0018, 0.0004, 1); P.M.copy(M); P.of(0xffc83c, 0.5); P.M.multiply(new THREE.Matrix4().makeTranslation(0, -0.034, 0)); P.plate([[-0.013, -0.0034], [0.012, -0.004], [0.0125, 0.003], [-0.0125, 0.0034]], 0.0062, 0.0008, 1); }
  });
}

// ---- EVERYBODY'S (P: the pile; A: where things go on this gun; R: the same dice every time)
const DO = {
  cheese: food,
  // TOMMY, ONE BALL SKIN: hairs standing off it, and the one ball
  greens(P, A, R) {
    const hair = (p, nx, ny, len) => { const a0 = R() * TAU, q = [], n = 5, cr = 0.0022 + R() * 0.0018; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + t * (4.2 + R()), k = cr * Math.sqrt(t); q.push([p[0] + nx * len * t + Math.cos(a) * k * (1 - Math.abs(nx) * 0.7), p[1] + ny * len * t + Math.sin(a) * k * (1 - ny * 0.7), p[2] + Math.sin(a + 0.7) * k * 1.5 + t * 0.003]); } P.of(0x2c1812, 0.7).rod(q, (t) => 0.00062 * (1.05 - t), 3); };
    P.put(0, 0, 0); for (let i = 0; i < 15; i++) { const v = R() * 2 - 1, p = onTop(A, (i + R()) / 15, v, 0.2), h = Math.min(0.015, (lid(A, p[0]) - p[1]) * 0.8); hair(p, Math.sin(p[3]) * Math.sign(v), Math.cos(p[3]), Math.max(0.004, h) * (0.7 + R() * 0.3)); }
    for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const [sz, sy, sx, sl, sh] = sideOf(A, d); hair([d * (sx - 0.001), sy + (R() - 0.5) * sh * 0.8, sz + (R() - 0.5) * sl * 0.9], d * 0.95, 0.25, 0.008 + R() * 0.005); }
    charm(P, A, 0.022, () => { const skin = hex(0xe79a86), dk = hex(0xd07a68), y = -0.0115; P.of(0xe79a86, 0.62).ball(0, y, 0, 0.0115, 0.0118, 0.0115, 14, (x, yy, z) => mixc(skin, dk, 0.5 + 0.5 * Math.sin(x * 9 + z * 7) * Math.cos(yy * 8))); const M = P.M; for (let i = 0; i < 26; i++) { const u = 1 - 2 * (i + 0.5) / 26, a = i * 2.4, s = Math.sqrt(1 - u * u), n = [s * Math.cos(a), u, s * Math.sin(a)], q = [0.0108, 0.0145, 0.0168].map((r, k) => [n[0] * r + k * 0.0008 * Math.sin(a * 3), y + n[1] * r - k * 0.0009, n[2] * r + k * 0.0009 * Math.cos(a * 5)]); P.of(0x4a2a20, 0.75).rod(q, (t) => 0.0006 * (1.02 - t), 3); } });
  },
  // CHLOE, CHESTER: tufts of him, and his tag
  chester(P, A, R) {
    const C = [0xc4853f, 0xe0b377, 0xa5662c, 0xd59c57].map(hex), D = [0x6e411a, 0x9a6a34, 0x5c3414, 0x80511f].map(hex); P.of(0xc4853f, 0.88); P.put(0, 0, 0);
    const q = Math.min(1.6, Math.max(1, (A.T[1] - A.T[0]) / 0.14)); for (let i = 0; i < 104; i++) { const v = ((i * 0.618) % 1) * 2 - 1, p = onTop(A, (i + R()) / 104, v, 0.22), k = i & 3; lock(P, A, p, (0.013 + R() * 0.008) * q, 0.0031 * q, p[3] + (R() - 0.5) * 0.7, 0.25 + R() * 0.6, D[k], C[k], (R() - 0.5) * 0.5); }
    charm(P, A, 0.02, () => { P.of(0xff4f9a, 0.3); const k = 0.00092, b = []; for (const [cx, cy, a0] of [[11, -9, -2.2], [11, -15, -0.9], [-11, -15, 0.95], [-11, -9, 2.2]]) for (let i = 0; i < 6; i++) { const a = -(a0 + 1.57) - i * 0.62 + 1.57; b.push([cx + Math.cos(a) * 4.6, cy + Math.sin(a) * 4.6]); }
      const bone = [[-9, -9], [-11, -5], [-15, -5], [-17, -8.5], [-15.5, -12], [-17, -15.5], [-15, -19], [-11, -19], [-9, -15], [9, -15], [11, -19], [15, -19], [17, -15.5], [15.5, -12], [17, -8.5], [15, -5], [11, -5], [9, -9]]; P.plate(bone.map(q => [q[0] * k, (q[1] + 5) * k]), 0.0022, 0.0005, 1);
      P.of(0xffffff, 0.35); const M = P.M.clone(); for (const s of [1, -1]) { P.M.copy(M); P.M.multiply(new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI)); P.ball(0, -0.0074, 0.0008, 0.0024, 0.002, 0.0009, 8); for (const [x, y] of [[-0.0031, -0.0046], [-0.0011, -0.0034], [0.0011, -0.0034], [0.0031, -0.0046]]) P.ball(x, y, 0.0008, 0.0009, 0.0012, 0.0008, 6); } }, -Math.PI / 2 + 0.3);
  },
  // LEWIS, CR7: his number, in gold, and the ball
  tall(P, A, R) {
    const seven = [[-10, 15], [11, 15], [11, 9], [1, -15], [-7, -15], [2, 7.5], [-10, 7.5]]; for (const d of [-1, 1]) { const [sz, sy, sx, sl, sh] = sideOf(A, d), k = Math.min(0.036, sh * 1.1) / 30; P.side(d, sx - 0.001, sy, sz, 1).of(0xf0b429, 0.24, 1); P.plate(seven.map(q => [(q[0] + q[1] * 0.16) * k, q[1] * k]), 0.0042, 0.001); }
    charm(P, A, 0.022, () => { const Q = []; for (let i = 0; i < 12; i++) { const g = (1 + Math.sqrt(5)) / 2, v = [[0, 1, g], [0, 1, -g], [0, -1, g], [0, -1, -g], [1, g, 0], [1, -g, 0], [-1, g, 0], [-1, -g, 0], [g, 0, 1], [g, 0, -1], [-g, 0, 1], [-g, 0, -1]][i], l = Math.hypot(...v); Q.push(v.map(x => x / l)); } const au = hex(0xffc53a), dk = hex(0x6b3d05); P.of(0xffc53a, 0.22, 0.85).ball(0, -0.0125, 0, 0.0125, 0.0125, 0.0125, 22, (x, y, z) => { const m = Math.max(...Q.map(q => q[0] * x + q[1] * y + q[2] * z)); return m > 0.945 ? dk : au; }); });
  },
  // HARRY, ELEVEN DAYS: it was going so well
  eleven(P, A, R) {
    for (const d of [-1, 1]) for (const q of [-1, 1]) { const [sz, sy, sx, sl, sh] = sideOf(A, d), k = Math.min(0.036, sh * 1.12) / 30; P.side(d, sx - 0.001, sy, sz, 1).of(q > 0 ? 0xff3f72 : 0xe0214f, 0.26); P.M.multiply(new THREE.Matrix4().makeRotationZ(-q * 0.13)); P.plate(half(q, k, 1.7), 0.0038 + (q > 0 ? 0.0012 : 0), 0.0011); }
    charm(P, A, 0.02, () => { const M = P.M.clone(); for (const q of [-1, 1]) { P.M.copy(M); P.M.multiply(new THREE.Matrix4().makeRotationZ(-q * 0.2)); P.M.multiply(new THREE.Matrix4().makeTranslation(0, -0.0135 - (q < 0 ? 0.0012 : 0), 0)); P.of(q > 0 ? 0xff5f8c : 0xd81b48, 0.2).plate(half(q, 0.00095, 1.5), 0.005, 0.0012, 1); } });
    const [z0, z1, y, w, w2, y2] = A.T; P.put(0, 0, 0); for (let i = 0; i < 11; i++) { const z = z0 + 0.012 + i * 0.0068, x = i === 4 || i === 9 ? 1 : 0; if (z > z1) break; P.of(0xfff1f5, 0.4); if (x) continue; P.rod([[-w * 0.8, y + 0.0006, z], [w * 0.8, y + 0.0006, z]], 0.0011, 4); }
    for (const i of [0, 5]) P.rod([[-w * 0.95, y + 0.0012, z0 + 0.0085 + i * 0.0068], [w * 0.95, y + 0.0012, z0 + 0.0355 + i * 0.0068]], 0.0011, 4);
  },
  // AIDAN O, JUST THE ONE: a proper head on it
  stout(P, A, R) {
    run(P, A, R, { c: 0xf0dfb8, lt: 0xfff6df, rough: 0.5, long: 0.22, lump: 0.42 }); for (let i = 0; i < 16; i++) { const p = onTop(A, R(), R() * 1.9 - 0.95, 0.22), r = Math.min(0.0024 + R() * 0.0026, Math.max(0.0015, lid(A, p[0]) - p[1] - 0.001)); P.of(R() < 0.5 ? 0xfff6df : 0xe6d0a2, 0.42).ball(p[0], p[1] + r * 0.25, p[2], r, r * 0.7, r, 6); }
    charm(P, A, 0.018, () => { P.of(0xffffff, 0.12).turn([[0, -0.034, 0x2a120a], [0.0066, -0.034, 0x2a120a], [0.0068, -0.032, 0x120705], [0.0074, -0.022, 0x120705], [0.0094, -0.0125, 0x120705], [0.0096, -0.0085, 0xc9a77a], [0.0096, -0.0075, 0xf6e8c8], [0.0094, -0.0012, 0xfff6df], [0.0074, 0.0004, 0xfff6df], [0, 0.0012]], 12); });
  },
  // NOAH, RED DEVIL: horns, and a tail
  scrum(P, A, R) {
    const [z0, z1, y, w, w2, y2] = A.T, z = z0 + Math.min(0.045, (z1 - z0) * 0.35), h = Math.min(0.036, (lid(A, 1) - y2) * 0.92); P.put(0, 0, 0); for (const d of [-1, 1]) { const x = d * Math.min(w2 * 0.86, 0.034), q = []; for (let i = 0; i <= 7; i++) { const t = i / 7; q.push([x + d * (Math.sin(t * 2.6) * h * 0.34), y2 - 0.002 + h * t, z - Math.sin(t * 1.9) * h * 0.42 + t * t * h * 0.3]); } P.of(0x7c0408, 0.25).rod(q, (t) => Math.min(0.0082, h * 0.3) * Math.pow(1 - t, 0.75), 8, hex(0xff3a2a)); P.of(0x1a0506, 0.5).ball(x, y2 - 0.0004, z, Math.min(0.0098, h * 0.36), 0.0022, Math.min(0.0098, h * 0.36), 9); }
    const [lx, ly, lz] = A.L, X = lx < 0 ? lx - 0.003 : 0, q = []; for (let i = 0; i <= 16; i++) { const t = i / 16; q.push([X - Math.sin(t * 3.1) * 0.007, ly - 0.001 - t * 0.047 + Math.sin(t * 5.2) * 0.004, lz - Math.sin(t * 5.6) * 0.0115 * t]); } P.put(0, 0, 0).of(0xc4080f, 0.3).rod(q, (t) => 0.003 - t * 0.0012, 6); const e = q[16];
    P.frame(e[0], e[1] + 0.002, e[2], [0, 0, 1], [0, 1, 0], [-1, 0, 0]).of(0xe8141c, 0.28).plate([[-0.0014, 0.001], [-0.0085, 0.0035], [0, -0.0165], [0.0085, 0.0035], [0.0014, 0.001]], 0.0034, 0.0009, 1);
  },
  // OLIVER, MY HONEST REACTION: his glasses, pushed up on top
  unbox(P, A, R) {
    const [z0, z1, y, w, w2, y2] = A.T, low = lid(A) - y < 0.014, wide = low ? Math.max(0.033, w2 + 0.012) : Math.max(0.04, w2 + 0.013), lw = wide - 0.0075, lh = low ? 0.0235 : 0.027, tilt = low ? 1.15 : Math.acos(Math.min(0.94, (lid(A) - y - 0.006) / lh)), z = z0 + Math.min(low ? 0.055 : 0.08, (z1 - z0) * 0.42), y0 = y + (low ? 0.0016 : 0.001);
    // (lens: x across, y up the lens; tipped back so its top's behind)
    const M = P.put(0, y0, z, tilt, 0, 0).M.multiply(new THREE.Matrix4().makeTranslation(0, low ? 0 : lh / 2, 0)); for (const d of [-1, 1]) { const cx = d * (0.0065 + lw / 2), q = [], r = 0.0056, a = lw / 2, b = lh / 2; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i < 4; i++) { const t = (a0 + i / 3) * Math.PI / 2; q.push([cx + sx * (a - r) + Math.cos(t) * r, 0.002 + sy * (b - r) + Math.sin(t) * r, 0]); }
      P.of(0x6d7c88, 0.06).plate(q.map(p => [p[0], p[1]]), 0.0008, 0.0002, 1); q.push(q[0], q[1]); P.of(0x0b0b0d, 0.3).rod(q, 0.0025, 6); P.ball(d * (0.0065 + lw), 0.0075, 0.0015, 0.0026, 0.0026, 0.0034, 6); P.of(0xd9dde3, 0.25, 1).ball(d * (0.0065 + lw) - d * 0.0012, 0.0076, -0.0022, 0.0009, 0.0009, 0.0009, 4); }
    P.of(0x0b0b0d, 0.2).rod([[-0.0082, 0.0055, 0], [-0.0035, 0.0072, -0.0004], [0.0035, 0.0072, -0.0004], [0.0082, 0.0055, 0]], 0.0017, 6);
    // the arms, back along both sides of it and hooked down at the ends
    const s = A.arm || 1, h = new THREE.Vector3(0, 0.0075, 0.0015).applyMatrix4(M); P.put(0, 0, 0).of(0x0b0b0d, 0.24); for (const d of [-1, 1]) { const x = d * (0.0065 + lw), b = d * (w2 + 0.004); P.rod([[x, h.y, h.z], [lerp(x, b, 0.15), h.y - 0.001, h.z + 0.014 * s], [lerp(x, b, 0.6), h.y - 0.004, h.z + 0.034 * s], [b, h.y - 0.008, h.z + 0.05 * s], [b, h.y - 0.017, h.z + 0.062 * s]], 0.0021, 5); }
  },
  // DYLAN, BLOWING BUBBLES
  bubbles(P, A, R) {
    const c = hex(0x8fd0f2), e = hex(0x2f86c8), k = hex(0xe66fb4), y0 = hex(0xf6e6a0), bub = (x, y, z, r) => { const f = R() * 6; P.of(0xffffff, 0.02).ball(x, y, z, r, r, r, r > 0.0075 ? 12 : r > 0.0045 ? 10 : 8, (a, b, q) => mixc(mixc(mixc(c, e, 0.5 - b * 0.5), k, 0.6 * Math.max(0, Math.sin(b * 4 + a * 2 + f))), y0, 0.5 * Math.max(0, Math.sin(q * 4 + b * 3 + f * 2) - 0.3))); };
    P.put(0, 0, 0); for (let i = 0; i < 7; i++) { const d = i & 1 ? 1 : -1, p = onTop(A, (i + 0.5) / 7, d * (0.5 + R() * 0.45), 0.2), hi = lid(A, p[0] + d * 0.006) - p[1], r = Math.max(0.0022, Math.min(0.0095, 0.003 + R() * 0.008, hi * 0.52)); bub(p[0] + d * r * 0.55, p[1] + r * 0.7, p[2], r); if (i % 3 === 0) bub(p[0] + d * r * 1.7, p[1] + r * 0.9, p[2] + r * 1.1, r * 0.5); }
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const [sz, sy, sx, sl, sh] = sideOf(A, d), r = 0.003 + R() * 0.0035; bub(d * (sx + r * 0.5), sy + (R() - 0.5) * sh * 0.7, sz + (i - 1) * sl * 0.3, r); }
    charm(P, A, 0.014, () => { P.of(0x7a1b38, 0.3); P.rod([[0, 0, 0], [0, -0.018, 0]], 0.0017, 6); const q = []; for (let i = 0; i <= 13; i++) { const a = i / 13 * TAU; q.push([Math.sin(a) * 0.0088, -0.0268 + Math.cos(a) * 0.0088, 0]); } P.of(0x4fb3e8, 0.3).rod(q, 0.0016, 5); bub(0.0005, -0.0268, 0, 0.0066); bub(0.008, -0.039, 0.002, 0.0036); });
  },
  // CONNOR, LUCKY CLOVER
  jig(P, A, R) {
    for (const d of [-1, 1]) for (const i of [0, 1]) { const [sz, sy, sx, sl, sh] = sideOf(A, d), r = Math.min(0.021, sh * 0.6), [dz, dy, k, a] = i ? [sl * 0.36, -sh * 0.16, 0.6, 0.5] : [0, 0, 1, 0.1]; P.side(d, sx - 0.0012, sy + dy, sz + dz, 1).of(k === 1 ? 0x27ad58 : 0x178a42, 0.4); P.M.multiply(new THREE.Matrix4().makeRotationZ(a)); P.plate(clover(3, r * k), 0.0036, 0.0011); P.of(0x0f6a30, 0.45).rod([[0, 0, 0.0028], [r * k * 0.15, -r * k * 0.6, 0.0026], [r * k * 0.42, -r * k * 1.02, 0.0016]], 0.0011 * k + 0.0003, 4); }
    charm(P, A, 0.022, () => { P.M.multiply(new THREE.Matrix4().makeTranslation(0, -0.0125, 0)); P.of(0xf2bd38, 0.22, 1).plate(clover(4, 0.0135), 0.0036, 0.001, 1); P.rod([[0, -0.002, 0], [0.0018, -0.012, 0], [0.0055, -0.0185, 0]], 0.0011, 5); });
  },
  // ETHAN, PEPSI MAX: cold, and there's another one
  rage(P, A, R) {
    P.put(0, 0, 0); for (const d of [-1, 1]) for (let i = 0; i < 13; i++) { const [sz, sy, sx, sl, sh] = sideOf(A, d), r = 0.0013 + R() * R() * 0.0028; P.of(0x9fd2f5, 0.04).ball(d * sx, sy + (R() - 0.5) * sh, sz + (R() - 0.5) * sl * 1.1, r * 0.75, r * 1.35, r, 5); } for (let i = 0; i < 14; i++) { const p = onTop(A, R(), R() * 1.9 - 0.95, 0.2), r = 0.0012 + R() * 0.0016; P.of(0xbfe2fa, 0.04).ball(p[0], p[1], p[2], r, r * 0.9, r * 1.2, 6); }
    charm(P, A, 0.018, () => { P.of(0xffffff, 0.2, 0.35).turn([[0, -0.036, 0xb9c0c8], [0.0064, -0.036, 0xb9c0c8], [0.0088, -0.0335, 0x07080c], [0.0088, -0.026, 0x0a2f8c], [0.0088, -0.0215, 0x07080c], [0.0088, -0.004, 0x1c6cf0], [0.0088, -0.0032, 0x07080c], [0.0072, -0.001, 0xd4d9df], [0.0074, 0, 0xd4d9df], [0.0064, -0.0008, 0xaeb5bd], [0, -0.0008]], 14);
      const M = P.M.clone(); for (const s of [0, 1]) { P.M.copy(M); P.M.multiply(new THREE.Matrix4().makeRotationY(s * Math.PI)); const cy = -0.0128, r = 0.0062, arc = (a0, a1, c, wav) => { const q = []; for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; q.push([Math.cos(a) * r, cy + Math.sin(a) * r]); } for (const w of wav) q.push([w[0] * r, cy + w[1] * r]); P.of(c, 0.25).M.copy(M).multiply(new THREE.Matrix4().makeRotationY(s * Math.PI)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0062)); P.plate(q, 0.0032, 0.0002); };
        arc(0.42, Math.PI - 0.06, 0xe0142f, [[-0.5, 0.26], [0.1, 0.1]]); arc(Math.PI + 0.42, TAU - 0.06, 0x0b4fd0, [[0.5, -0.26], [-0.1, -0.1]]); P.of(0xffffff, 0.3).plate([[-r, cy], [-r * 0.9, cy - r * 0.4], [-r * 0.1, cy - r * 0.1], [r * 0.5, cy - r * 0.26], [r, cy], [r * 0.9, cy + r * 0.4], [r * 0.1, cy + r * 0.1], [-r * 0.5, cy + r * 0.26]], 0.0031, 0.0002); } });
  },
  // IAN, CANVEY LAKE: his line, his float, and what's on the end of it
  lake(P, A, R) {
    const [lx, ly, lz] = A.L, X = lx < 0 ? lx - 0.003 : -0.006, t = Math.abs(A.T[0] - lz) < 0.05, [by, bz, bw, bh] = A.B, [z0, , y, w, w2, y2] = t ? A.T : [bz - 0.005, 0, by + bh, bw * 0.45, bw, by + bh * 0.5], zt = z0 + 0.01; P.put(0, 0, 0).of(0xc9b27a, 0.4); // (wound round the barrel, or a pistol's top, then down the side)
    for (let i = 0; i < 5; i++) { const z = zt + i * 0.0026; P.rod([[-w2 - 0.0008, y2 - 0.004, z], [-w2 * 0.98, y2 + 0.0012, z], [-w * 0.9, y + 0.0012, z], [w * 0.9, y + 0.0012, z], [w2 * 0.98, y2 + 0.0012, z], [w2 + 0.0008, y2 - 0.004, z]], 0.0008, 3); }
    if (Math.abs(zt - lz) > 0.16) P.rod([[X, ly + 0.001, lz], [X, ly - 0.05, lz]], 0.00065, 3); else P.rod([[-w2 - 0.0008, y2 - 0.004, zt], [-w2 - 0.0035, lerp(y2, ly, 0.45), lerp(zt, lz, 0.4)], [lerp(-w2, X, 0.6) - 0.002, lerp(y2, ly, 0.85), lerp(zt, lz, 0.8)], [X, ly - 0.012, lz], [X, ly - 0.05, lz]], 0.00065, 3);
    P.put(X, ly - 0.0125, lz).of(0xffffff, 0.22).turn([[0, -0.0215, 0x15181c], [0.0012, -0.021, 0x15181c], [0.0014, -0.017, 0xffffff], [0.0055, -0.0125, 0xffffff], [0.0072, -0.0085, 0xe11d1d], [0.0055, -0.0035, 0xe11d1d], [0.0014, -0.0002, 0xff7a1a], [0.0011, 0.0085, 0xff7a1a], [0, 0.0095]], 12);
    // (a small one. He'll say it was bigger)
    P.frame(X, ly - 0.05, lz, [0, 0.96, 0.28], [0, -0.28, 0.96], [1, 0, 0]).of(0x7d8a4a, 0.3).ball(-0.0125, 0, 0, 0.0128, 0.0056, 0.0036, 10, (a, b) => b > 0.1 ? hex(0x4a5a2a) : b < -0.45 ? hex(0xe3c98a) : hex(0x8c9a52)); P.of(0x5a6a30, 0.4).plate([[-0.0225, 0.001], [-0.031, 0.0078], [-0.0282, 0], [-0.031, -0.0078], [-0.0225, -0.001]], 0.0018, 0.0004, 1); P.plate([[-0.006, 0.0045], [-0.0125, 0.0092], [-0.0165, 0.004]], 0.0016, 0.0003, 1); for (const s of [-1, 1]) P.of(0xffffff, 0.2).ball(-0.0042, 0.0014, s * 0.0028, 0.0012, 0.0012, 0.0008, 6, (a, b, q) => Math.abs(q) > 0.75 ? hex(0x101010) : hex(0xffffff));
  },
  // ALFIE, BLUE LION: a mane round the barrel, and his ears
  tail(P, A, R) {
    const [y, z, rx, ry] = A.B, big = Math.min(0.03, 0.012 + ry * 0.75), C = [0xd9861a, 0xa85a0c, 0xf0ac30].map(hex), D = [0x6e3804, 0x532803, 0x8a4c08].map(hex); P.put(0, 0, 0).of(0xf2b52c, 0.75);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 17; i++) { const a = A.half ? ((i + k * 0.5) / 17.5 * 1.3 - 0.15) * Math.PI : (i + k * 0.5) / 17 * TAU, cx = Math.cos(a), cy = Math.sin(a), px = cx * rx * 0.96, py = y + cy * ry * 0.96, top = lid(A, px + cx * big * 0.6); let len = big * (1.05 - k * 0.1) * (0.85 + R() * 0.3); if (!A.scope && cy > 0.2) len = Math.min(len, Math.max(0.0035, (top - py) / cy * 0.98)); const c = (i + k) % 3; P.c = D[c]; P.rod([[px, py, z + k * 0.0055], [px + cx * len * 0.5, py + cy * len * 0.5, z + k * 0.0055 + 0.001], [px + cx * len * 0.95, py + cy * len * 0.95, z + k * 0.0055 + 0.007 + len * 0.25]], (t) => Math.min(0.0055, big * 0.24) * (1 - t * t), 4, C[c]); }
    for (const d of [-1, 1]) { const e = Math.min(0.0085, big * 0.36), ex = d * Math.max(0.0135 + e * 0.6, (rx + big * 0.55) * 0.72), ey = Math.min(y + (ry + big * 0.5) * 0.74, lid(A, ex) - e); P.of(0xe6a11e, 0.7).ball(ex, ey, z + 0.002, e, e, e * 0.5, 9); P.of(0x5c2c08, 0.8).ball(ex, ey, z + 0.002 - e * 0.32, e * 0.6, e * 0.6, e * 0.3, 7); }
    charm(P, A, 0.018, () => { P.of(0x0a4aa6, 0.25).plate([[-0.0105, 0], [0.0105, 0], [0.0105, -0.012], [0.007, -0.0195], [0, -0.0245], [-0.007, -0.0195], [-0.0105, -0.012]], 0.0036, 0.0009, 1); const M = P.M.clone(); for (const s of [0, 1]) { P.M.copy(M); P.M.multiply(new THREE.Matrix4().makeRotationY(s * Math.PI)); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; P.of(0xf2c541, 0.3).ball(Math.cos(a) * 0.0049, -0.0105 + Math.sin(a) * 0.0049, 0.0014, 0.0021, 0.0021, 0.0012, 5); } P.of(0xffe08a, 0.35).ball(0, -0.0105, 0.0014, 0.0044, 0.0044, 0.0021, 8); for (const d of [-1, 1]) P.of(0x201000, 0.3).ball(d * 0.0015, -0.0094, 0.0032, 0.0006, 0.0007, 0.0005, 5); P.ball(0, -0.0115, 0.0034, 0.0009, 0.0006, 0.0005, 5); } });
  },
  // AIDAN W, TROPHY CABINET: webs off every corner of it, and who lives there
  cabinet(P, A, R) {
    const W = 0.00058, line = (a, b, sag = 0) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2]; P.of(0xeef3ff, 0.5).rod(sag ? [a, m, b] : [a, b], W, 3); };
    const spider = (k) => { P.of(0x0a0a0e, 0.35).ball(0, 0, 0.0034 * k, 0.0036 * k, 0.0032 * k, 0.0044 * k, 8); P.ball(0, 0, -0.0022 * k, 0.0022 * k, 0.002 * k, 0.0024 * k, 6); for (const d of [-1, 1]) { for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.62; P.rod([[d * 0.0015 * k, 0, -0.0018 * k], [d * 0.0062 * k * Math.cos(a * 0.7), 0.0034 * k, (-0.0018 + Math.sin(a) * 0.0062) * k], [d * 0.0098 * k * Math.cos(a * 0.7), -0.0026 * k, (-0.0018 + Math.sin(a) * 0.0105) * k]], (t) => 0.0006 * k * (1.1 - t), 3); } P.of(0xff4030, 0.2).ball(d * 0.0009 * k, 0.0008 * k, -0.0042 * k, 0.0006 * k, 0.0006 * k, 0.0006 * k, 4); P.of(0x0a0a0e, 0.35); } };
    // a wheel of it over each side
    for (const d of [-1, 1]) { const [sz, sy, sx, sl, sh] = sideOf(A, d), rx = Math.min(sl * 0.5, 0.044), ry = Math.min(sh * 0.62, 0.028); P.side(d, sx, sy, sz, 1); const n = 8, E = [], c = [d * 0.004, 0.001, 0.0052]; for (let i = 0; i < n; i++) { const a = (i + 0.35 + (R() - 0.5) * 0.4) / n * TAU; E.push([Math.cos(a) * rx * (0.85 + R() * 0.3), Math.sin(a) * ry * (0.85 + R() * 0.25), 0.0002]); line(c, E[i]); } for (const t of [0.34, 0.62, 0.88]) for (let i = 0; i < n; i++) { const a = E[i], b = E[(i + 1) % n], f = (q) => [lerp(c[0], q[0], t), lerp(c[1], q[1], t), lerp(c[2], q[2], t)]; line(f(a), f(b)); } }
    // a fan in a corner: x0 the corner, u and v its two edges
    const fan = (o, u, v, n = 4, m = 3) => { const at = (i, t) => { const a = i / (n - 1) * Math.PI / 2, k = t * (1 - 0.16 * Math.sin(a * 2)); return o.map((q, j) => q + (u[j] * Math.cos(a) + v[j] * Math.sin(a)) * k); }; for (let i = 0; i < n; i++) line(o, at(i, 1)); for (let r = 1; r <= m; r++) for (let i = 0; i + 1 < n; i++) line(at(i, r / m * 0.9), at(i + 1, r / m * 0.9)); };
    P.put(0, 0, 0); if (A.N) { const [nz, ny, h] = A.N, k = Math.min(h, lid(A) - ny - 0.001); fan([0, ny, nz], [0, 0, -0.048], [0, k, 0], 5, 4); }
    const [lx, ly, lz] = A.L, X = lx < 0 ? lx - 0.002 : 0; fan([X, ly, lz], [0, -0.002, -Math.min(0.036, Math.abs(A.muzzle - lz) * 0.9 + 0.012)], [0, -0.036, 0], 4, 3); line([X, ly - 0.036, lz], [X, ly - 0.05, lz]); P.put(X, ly - 0.0535, lz, -1.35, 0.5, 0); spider(1.25); { const [sz, sy, sx, sl, sh] = A.S; P.put(-sx - 0.0065, sy + Math.min(sh * 0.62, 0.028) * 0.35, sz + Math.min(sl * 0.5, 0.044) * 0.4, 0, 0, Math.PI / 2); spider(0.62); }
  },
  // BEN, NEW HAIRLINE: ruler-straight, and it stops there
  turkey(P, A, R) {
    const [z0, z1, y, w, w2, y2] = A.T, l = Math.min(0.2, z1 - z0), F = Math.min(0.03, l * 0.17), sk = 0xeab08e, k = Math.min(1.7, Math.max(1, (lid(A) - y) / 0.013)); P.put(0, 0, 0).of(sk, 0.5);
    // his forehead, dotted where they put them in
    const s = [[-w2 - 0.0006, y2 - 0.002], [-w2 * 0.98, y2 + 0.0016], [-w * 0.95, y + 0.0014], [w * 0.95, y + 0.0014], [w2 * 0.98, y2 + 0.0016], [w2 + 0.0006, y2 - 0.002]]; for (let i = 0; i < 5; i++) { const [x0, a] = s[i], [x1, b] = s[i + 1], k = Math.hypot(x1 - x0, b - a), nx = -(b - a) / k, ny = (x1 - x0) / k; P.grid(1, 1, (r, c) => P.v(c ? x1 : x0, c ? b : a, r ? z0 : z0 + F + 0.004, nx, ny, 0), 0); P.grid(1, 1, (r, c) => P.v(c ? x1 : x0, (c ? b : a) - (r ? 0.004 : 0), z0, 0, 0, -1), 0); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const p = onTop(A, 0, (i + 0.5 + j * 0.5) / 6.5 * 1.8 - 0.9, l); P.of(0xb8402e, 0.6).ball(p[0], p[1] + 0.0014, z0 + F * (0.45 + j * 0.27), 0.0009, 0.0006, 0.0009, 4); }
    const D = hex(0x0d0907), C = hex(0x3a281c), N = 112, row = 8; P.of(0x0d0907, 0.42); for (let i = 0; i < N; i++) { const r = Math.floor(i / row), v = ((i % row) + 0.5 + (r & 1) * 0.0) / row * 1.96 - 0.98, p = onTop(A, 0, v, l); p[2] = z0 + F + r / (N / row - 0.4) * (l - F - 0.006) + (r ? (R() - 0.5) * 0.004 : 0); lock(P, A, p, (0.0175 + R() * 0.006) * k, Math.max(0.0036, w2 / row * 1.55, l / 14 * 0.36), p[3], 0.7, D, C); }
    // (and a present from the airport)
    charm(P, A, 0.02, () => { const M = P.M.clone(); P.of(0x12339c, 0.08); for (const s2 of [0, 1]) { P.M.copy(M); P.M.multiply(new THREE.Matrix4().makeTranslation(0, -0.0115, 0)); P.M.multiply(new THREE.Matrix4().makeRotationY(s2 * Math.PI)); if (!s2) P.of(0x12339c, 0.08).ball(0, 0, 0, 0.0115, 0.0115, 0.0028, 14); for (const [r, z, c] of [[0.0076, 0.0028, 0xffffff], [0.0054, 0.0031, 0x55b7ea], [0.0027, 0.0034, 0x06070c]]) P.of(c, 0.08).spot(0, 0, z, r, 14); } });
  },
  // JOE, LIVER BIRD: him, in gold, and the scarf
  worm(P, A, R) {
    for (const d of [-1, 1]) { const [sz, sy, sx, sl, sh] = sideOf(A, d), k = Math.min(0.042, sh * 1.3) / 54; P.side(d, sx - 0.001, sy, sz, 1).of(0xf0b429, 0.25, 1); P.plate(BIRD.map(q => [(d > 0 ? -1 : 1) * (q[0] - 2) * k, -(q[1] + 1.5) * k]), 0.0034, 0.0007); P.of(0x4a0710, 0.4).ball((d > 0 ? 1 : -1) * 13.5 * k, 22 * k, 0.0034, 0.001, 0.001, 0.0006, 5); }
    const [lx, ly, lz] = A.L, X = lx < 0 ? lx - 0.004 : 0, red = 0xd01230, wh = 0xf4efe6; P.put(0, 0, 0).of(red, 0.85).ball(X, ly - 0.004, lz, 0.0062, 0.0054, 0.0076, 9); for (const [q, len, dz] of [[-1, 0.056, -0.0072], [1, 0.046, 0.0072]]) { const n = Math.round(len / 0.0074), w = 0.0066; for (let i = 0; i < n; i++) { const f = (t) => [X + q * 0.0016 + Math.sin(t * 2.6 + q) * 0.0022 * q, ly - 0.005 - t * len, lz + dz * (0.35 + 0.65 * t) + Math.sin(t * 5) * 0.001], a = f(i / n), b = f((i + 1) / n); for (const s of [1, -1]) { P.of(i & 1 ? wh : red, 0.9); P.grid(1, 1, (r, c) => { const p = r ? b : a, z = (c ? 1 : -1) * w * s; return P.v(p[0] - s * 0.0011, p[1], p[2] + z, -s, 0, 0); }, 0); } for (const e of [-1, 1]) P.grid(1, 1, (r, c) => { const p = r ? b : a; return P.v(p[0] + (c ? -1 : 1) * 0.0011 * -e, p[1], p[2] + e * w, 0, 0, e); }, 0); if (i === n - 1) for (let j = 0; j < 5; j++) { const z = b[2] + (j / 4 - 0.5) * w * 1.8; P.of(j & 1 ? wh : red, 0.9).rod([[b[0], b[1] + 0.001, z], [b[0], b[1] - 0.0062, z + 0.0006]], 0.0009, 3); } } }
  },
};

// ---- made once for each gun and camo, and gone when the last gun wearing it is
const GOT = new Map(), num = (s) => [...s].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 11);
export const addonStats = { made: 0, ms: 0, worst: 0 };
export const hasAddon = (id) => !!DO[id];
export function addonGeo(id, gun, m) {
  const at = AT[gun]; if (!DO[id] || !at) return null; const t = performance.now(), P = new Pile(), A = { ...at, sight: m.sight.y, scope: !!SCOPED[gun], muzzle: m.muzzle.z };
  DO[id](P, A, rng(num(id)), gun); if (!A.scope) for (let i = 0; i < P.P.length; i += 3) P.P[i + 1] = Math.min(P.P[i + 1], lid(A, P.P[i]));      // (anything still over the line of the sights is pressed down to it)
  const g = P.done(); g.name = 'camo add-on ' + id + ' ' + gun; g.userData.keep = true; const d = performance.now() - t; addonStats.made++; addonStats.ms += d; addonStats.worst = Math.max(addonStats.worst, d); return g;
}
const SCOPED = { sausage: 1, xbow: 1 };
export const addonHere = (id, gun) => !DO[id] || GOT.has(id + ':' + gun);      // (made already?)
export const addonOn = (gun) => (AT[gun] && AT[gun].on) || 'body';      // (which part of the gun it's on: a pistol's slide takes it along)
export function addonMesh(id, gun, m, mat) {
  if (!DO[id] || !AT[gun]) return null; const k = id + ':' + gun; let e = GOT.get(k); if (!e) { addonSweep(); GOT.set(k, e = { k, geo: addonGeo(id, gun, m), on: new Set() }); }
  const o = new THREE.Mesh(e.geo, mat); o.name = 'addon'; o.raycast = () => {}; o.userData.e = e; o.userData.t = performance.now(); e.on.add(o); return o;
}
const letGo = (e) => { e.geo.dispose(); if (GOT.get(e.k) === e) GOT.delete(e.k); };
export function addonOff(o) { if (!o) return; const e = o.userData.e; o.removeFromParent(); e.on.delete(o); if (!e.on.size) letGo(e); }
// (on no gun that's in a scene any more, and none only just made: it's gone. A gun kept for later still has it: it's only sent
// to the graphics chip again)
export function addonSweep(now = 0) { const t = performance.now(), live = (o) => { let r = o; while (r.parent) r = r.parent; return r.isScene || (!now && t - o.userData.t < 3000); }; for (const e of [...GOT.values()]) if (![...e.on].some(live)) letGo(e); }
export const addonGeos = () => [...GOT.values()].map(e => e.geo);
export const addonsOn = () => [...GOT.values()].map(e => [e.k, e.on.size, e.geo.userData.tris]);      // (tests)
