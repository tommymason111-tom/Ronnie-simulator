// THE GROUND BY THE CAFE, LIVED ON, for KICK ABOUT's opening (docs/kickabout-opening.md): the first few seconds go low over it, and it was plain grass and plain paths with a hard edge.
// Two draws, there with the people outside (outfolk.js) and gone with them:
//   worn   a tint laid over the land (js/levels/cage.js 'ground'), never a colour of its own: it's multiplied into what's drawn there already, so it's in the same sun, shade, lamps and
//          wet as the ground is, whatever the sky. Tracks where everybody cuts across, bare earth and tufts along the paths' edges, mud by the hatch, the dark under things
//   bits   bins, a bike rack, the board with the opening hours (one small picture, drawn here), leaves
// Where: (a, b) as outplay.js has it: a along the cafe's front towards the huts, b out to the car park. The paths are the plan's (docs/kickabout/astro-plan.json, tools/cage/place.mjs)
import * as THREE from 'three';
import { CAFE } from './outplay.js';
import { cage } from './cage.js';
const { min, max, abs, sin, cos, hypot, PI } = Math, mix = (a, b, t) => a + (b - a) * t;
const back = (x, z) => { const o = CAFE(0, 0), i = CAFE(1, 0), j = CAFE(0, 1), dx = x - o[0], dz = z - o[1]; return [dx * (i[0] - o[0]) + dz * (i[1] - o[1]), dx * (j[0] - o[0]) + dz * (j[1] - o[1])]; }, W = (...P) => P.map(p => back(...p));
const bend = (l) => { const n = l.length, g = (i) => l[max(0, min(n - 1, i))], o = []; for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], k = max(1, Math.ceil(hypot(c[0] - b[0], c[1] - b[1]) / 3)); for (let j = 0; j < k; j++) { const t = j / k; o.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } } o.push(l[n - 1]); return o; };      // (tools/cage/heap.mjs curve)
// [its middle, how wide]: the paths as they're laid
const PATHS = [[W([16.8, 52.2], [35.2, 50.7], [48.3, 46.6], [69.2, 40.2], [89.1, 36.5]), 2.3], [W([47.6, 48.1], [56.7, 57.4], [73.6, 73.5]), 1.7], [W([66.5, 37], [71.6, 43.1]), 1.5], [W([57, 72.2], [60.8, 67.6], [66, 64], [69, 66]), 1.5],
  ...[0.32, 0.68].map(s => { const a = mix(-9.2, 9.2, s); return [[[a, 0], [a, 6]], 1.3]; })].map(([l, w]) => [bend(l), w]);
// what's laid hard, and has no grass to wear: [corners]. The skatepark, the yard, the huts' floors, the cafe
const HARD = [W([46.3, 44.2], [67.4, 36.8], [81.4, 26.9], [65.2, 6.7], [36.6, 0], [37.1, 43.7]), W([63.1, 50.3], [72.5, 42.5], [78.9, 50.2], [69.5, 58]), W([51.9, 69.1], [54.8, 68], [56.1, 70.8], [53.1, 71.9]), W([58.1, 68], [61.7, 65.1], [63.4, 67.2], [59.9, 70.2]), [[-9.5, -8], [9.2, -8], [9.2, 0], [-9.5, 0]], [[-60, 13.6], [70, 13.6], [70, 60], [-60, 60]]];
const EDGE = 13.62, GAPS = [[2.6, 1.1], [6, 0.9], [20.2, 1.5]];      // (the car park's, and where it's trodden flat)
const inside = (q, a, b) => { let n = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > b) !== (q[j][1] > b) && a < (q[j][0] - q[i][0]) * (b - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) n = !n; return n; };
const off = (L, a, b) => { let d = 1e9; for (let i = 0; i + 1 < L.length; i++) { const [x, y] = L[i], u = L[i + 1][0] - x, v = L[i + 1][1] - y, t = max(0, min(1, ((a - x) * u + (b - y) * v) / (u * u + v * v))); d = min(d, hypot(a - x - u * t, b - y - v * t)); } return d; };
const hard = (a, b, but) => HARD.some(q => inside(q, a, b)) || PATHS.some(([L, w], i) => i !== but && off(L, a, b) < w / 2 + 0.22);
// a line cut into short pieces: [a, b, which way it goes, how far along]
const walk = (L, every) => { const o = []; let s = 0; for (let i = 0; i + 1 < L.length; i++) { const u = L[i + 1][0] - L[i][0], v = L[i + 1][1] - L[i][1], l = hypot(u, v), n = max(1, Math.round(l / every)); for (let k = 0; k < n + (i + 2 === L.length ? 1 : 0); k++) o.push([L[i][0] + u * k / n, L[i][1] + v * k / n, u / l, v / l, s + l * k / n]); s += l; } for (let i = 1; i + 1 < o.length; i++) { const u = o[i - 1][2] + o[i][2], v = o[i - 1][3] + o[i][3], l = hypot(u, v) || 1; if (abs(o[i - 1][2] - o[i][2]) + abs(o[i - 1][3] - o[i][3]) > 1e-3) { o[i] = [o[i][0], o[i][1], u / l, v / l, o[i][4]]; } } return o; };

// ---- worn: aW x which (0 bare earth, 1 a path's edge, 2 the dark under something), y how far across (metres out from the edge, for 1; 0 the middle to 1 the side, for the others), z how much
function worn() {
  const P = [], A = [], I = []; const v = (a, b, k, d, s) => { const [x, z] = CAFE(a, b); if (!k && hard(a, b, -1)) s = 0; P.push(x, 0.012, z); A.push(k, d, s); return P.length / 3 - 1; };
  const strip = (L, d0, d1, k, a0, a1, s, ok) => { let was = null; for (const [a, b, u, w, t] of L) { const q = s(t), m = [a - w * (d0 + d1) / 2, b + u * (d0 + d1) / 2], now = ok && !ok(...m) ? null : [v(a - w * d0, b + u * d0, k, a0, q), v(a - w * (d0 + d1) / 2, b + u * (d0 + d1) / 2, k, (a0 + a1) / 2, q), v(a - w * d1, b + u * d1, k, a1, q)]; if (was && now) for (const i of [0, 1]) I.push(was[i], was[i + 1], now[i + 1], was[i], now[i + 1], now[i]); was = now; } };
  const track = (pts, w, s = 1, ends = 0.5) => { const L = walk(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))).getPoints(14).map(p => [p.x, p.z]), 0.5), T = L[L.length - 1][4], f = t => s * min(1, (t + 0.05) / ends, (T - t + 0.05) / ends); strip(L, 0, w, 0, 0, 1, f); strip(L, 0, -w, 0, 0, 1, f); };
  const blob = (a, b, ra, rb, k, s, turn = 0) => { const m = v(a, b, k, 0, s), n = 14, r = []; for (let i = 0; i < n; i++) { const t = i / n * 2 * PI, x = cos(t) * ra, y = sin(t) * rb; r.push(v(a + x * cos(turn) - y * sin(turn), b + x * sin(turn) + y * cos(turn), k, 1, s)); } for (let i = 0; i < n; i++) I.push(m, r[i], r[(i + 1) % n]); };
  // where they cut across: off the end of each path to the car park, from the cars to the hatch, from the queue to the huts, the corner by the skatepark, along the wall to the door
  track([[3.3, 5.6], [3.1, 8.5], [2.5, 11.5], [2.6, 13.7]], 0.95); track([[-3.3, 5.6], [-2.6, 8], [0.4, 11.2], [2.3, 13.6]], 0.6, 0.75); track([[6, 13.7], [7.4, 10.8], [8.2, 7.6], [7.2, 4.4], [5.6, 2.6]], 0.8, 0.9); track([[15.5, 6.2], [16.6, 8.6], [18.6, 11.4], [20.2, 13.7]], 1.35, 1, 0.3); track([[6.6, 2.4], [9.6, 2.9], [12.8, 3.4], [15.2, 2.4]], 0.7, 0.85); track([[15.9, -0.5], [14.4, -3.4], [11.9, -4.2], [9.9, -6.5], [9.6, -9]], 0.5, 0.7);
  track([[18.6, -19.5], [19.6, -24.5], [23.6, -30.5]], 1, 1, 1.5); track([[18, -18.5], [16.6, -24], [12.5, -27.6]], 0.9, 0.95, 1.5); track([[18.8, -9], [20.4, -8.2], [22, -8.6]], 0.8, 0.9);
  blob(4.9, 1.3, 2.6, 1.5, 0, 1); blob(1.2, 1.4, 3, 1, 0, 0.85); blob(-4.4, 0.8, 1.2, 1.1, 0, 0.9); blob(13.5, 1.4, 0.8, 0.7, 0, 0.9); blob(11.5, -2.1, 1.9, 1.5, 0, 0.7); for (const [a] of GAPS) blob(a, 13.3, 1.5, 0.7, 0, 0.9);
  // every path's two edges: bare and trodden outside, tufts coming in over it
  PATHS.forEach(([L, w], i) => { const K = walk(L, 0.6), one = () => 1, clear = (a, b) => a > -14 && !hard(a, b, i); const e = w / 2 + (i > 3 ? 0.06 : 0.14); strip(K, e - 0.5, e + 0.85, 1, -0.5, 0.85, one, clear); strip(K, -e + 0.5, -e - 0.85, 1, -0.5, 0.85, one, clear); });
  // the car park's: grit and mud along the kerb, both sides
  { const L = walk([[-9, EDGE], [34, EDGE]], 0.8); strip(L, -0.1, -0.7, 0, 0, 1, () => 0.9); strip(L, 0, 0.5, 2, 0, 1, () => 0.6); }
  // the dark under things, and along the foot of the wall
  strip(walk([[-9.2, 0.02], [9.2, 0.02]], 2), 0, 0.5, 2, 0, 1, () => 0.8); for (const [a, b] of BINS) blob(a, b, 0.5, 0.5, 2, 1.25); blob(BOARD[0], BOARD[1], 0.55, 0.45, 2, 1.1, BOARD[2]); for (const k of [0, 1, 2]) blob(RACK[0] + k * 0.8, RACK[1], 0.22, 1.05, 2, 0.8);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); return g;
}
const BINS = [[13.7, 1.5], [16.3, -14.2]], BOARD = [6.5, 3.5, 0.35], RACK = [10.6, -2.1];

// ---- bits: every one in (a, up, b). aC its colour; aT where on the picture, or -1
function bits() {
  const P = [], N = [], C = [], T = [], I = [], col = new THREE.Color(); let M = (a, y, b) => [a, y, b];
  const at = (a, b, turn, f) => { const was = M, c = cos(turn), s = sin(turn); M = (x, y, z) => was(a + x * c - z * s, y, b + x * s + z * c); f(); M = was; };
  const put = (p, n, c, t) => { const q = M(...p), o = M(0, 0, 0), m = M(...n), [x, z] = CAFE(q[0], q[2]), O = CAFE(0, 0), D = CAFE(m[0] - o[0], m[2] - o[2]); P.push(x, q[1], z); N.push(D[0] - O[0], m[1] - o[1], D[1] - O[1]); C.push(c.r, c.g, c.b); T.push(...(t || [-1, -1])); return P.length / 3 - 1; };
  const quad = (p, n, c, uv) => { const k = col.set(c), q = p.map((v, i) => put(v, n, k, uv && uv[i])); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); };
  const box = (x, y, z, w, h, d, c, top = c) => { const [l, r, f, k, t] = [x - w / 2, x + w / 2, z + d / 2, z - d / 2, y + h]; quad([[l, t, k], [r, t, k], [r, t, f], [l, t, f]], [0, 1, 0], top); quad([[l, y, f], [r, y, f], [r, t, f], [l, t, f]], [0, 0, 1], c); quad([[l, y, k], [r, y, k], [r, t, k], [l, t, k]], [0, 0, -1], c); quad([[r, y, k], [r, y, f], [r, t, f], [r, t, k]], [1, 0, 0], c); quad([[l, y, k], [l, y, f], [l, t, f], [l, t, k]], [-1, 0, 0], c); };
  const ring = (c, e, f, r0, r1, n, k) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI, d = e.map((x, j) => x * cos(t) + f[j] * sin(t)); o.push([put(c[0].map((x, j) => x + d[j] * r0), d, k), put(c[1].map((x, j) => x + d[j] * r1), d, k)]); } for (let i = 0; i < n; i++) I.push(o[i][0], o[i + 1][0], o[i + 1][1], o[i][0], o[i + 1][1], o[i][1]); };
  const rod = (p, q, r, c, n = 5, r1 = r) => { const d = q.map((x, i) => x - p[i]), l = hypot(...d), u = d.map(x => x / l), h = abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], e = x(u, h), m = hypot(...e), E = e.map(v => v / m); ring([p, q], E, x(u, E), r, r1, n, col.set(c).clone()); };
  const wheel = (y, z, R, c) => { const k = 18, p = (t, r, x) => [x, y + sin(t) * r, z + cos(t) * r]; for (let i = 0; i < k; i++) { const t = i / k * 2 * PI, s = (i + 1) / k * 2 * PI, m = (t + s) / 2; quad([p(t, R, -0.02), p(s, R, -0.02), p(s, R, 0.02), p(t, R, 0.02)], [0, sin(m), cos(m)], c); for (const x of [-0.02, 0.02]) quad([p(t, R, x), p(s, R, x), p(s, R - 0.045, x), p(t, R - 0.045, x)], [Math.sign(x), 0, 0], c); if (i % 3 === 0) { const a = p(t, R - 0.04, 0), w = [0, -cos(t) * 0.004, sin(t) * 0.004]; quad([[0, y + w[1], z + w[2]], [0, y - w[1], z - w[2]], [0, a[1] - w[1], a[2] - w[2]], [0, a[1] + w[1], a[2] + w[2]]], [1, 0, 0], 0x8a8f94); } } };
  const bike = (x, z, lean, c, way = 1) => at(x, z, way > 0 ? 0 : PI, () => { const was = M; M = (a, y, b) => was(a + y * lean, y, b); const R = 0.34, B = [0, 0.3, 0.02], S = [0, 0.86, -0.2], H = [0, 0.84, 0.42], r = 0.017; wheel(R, -0.5, R, 0x17181a); wheel(R, 0.56, R, 0x17181a);
    for (const [p, q] of [[B, S], [B, [0, 0.72, 0.43]], [[0, 0.74, -0.14], [0, 0.78, 0.4]], [[0, 0.72, -0.13], [0, R, -0.5]], [B, [0, R, -0.5]], [H, [0, R, 0.56]]]) rod(p, q, r, c); rod(H, [0, 0.98, 0.44], 0.014, 0x202224); rod([-0.3, 1, 0.47], [0.3, 1, 0.47], 0.014, 0x202224); rod([0, 0.86, -0.2], [0, 0.95, -0.22], 0.012, 0x9a9ea2); box(0, 0.94, -0.22, 0.13, 0.05, 0.25, 0x141414); rod([-0.01, 0.3, 0.02], [0.03, 0.3, 0.02], 0.085, 0x3a3d40, 9); M = was; });
  // (the kerb and the bin by the hatch are the ground's own: js/levels/outside.js)
  // bins: two green, round, with a band and a dark mouth
  for (const [a, b] of BINS) at(a, b, 0.2, () => { const G = 0x1f3b2b; rod([0, 0, 0], [0, 0.8, 0], 0.27, G, 14, 0.29); rod([0, 0.74, 0], [0, 0.79, 0], 0.298, 0xb89b3c, 14); rod([0, 0.8, 0], [0, 0.92, 0], 0.24, 0x0d0f0e, 14); rod([0, 0.92, 0], [0, 1.02, 0], 0.31, G, 14, 0.2); rod([0, 1.02, 0], [0, 1.04, 0], 0.2, G, 14, 0.001); });
  // the rack: three hoops on a slab, two bikes left in it
  box(RACK[0] + 0.8, 0, RACK[1], 2.7, 0.03, 1.7, 0x6c6b68); for (let k = 0; k < 3; k++) { const x = RACK[0] + k * 0.8, c = 0x7f858a, p = (z, y) => [x, y, RACK[1] + z]; rod(p(-0.36, 0), p(-0.36, 0.66), 0.025, c, 6); rod(p(0.36, 0), p(0.36, 0.66), 0.025, c, 6); rod(p(-0.36, 0.66), p(-0.26, 0.77), 0.025, c, 6); rod(p(0.36, 0.66), p(0.26, 0.77), 0.025, c, 6); rod(p(-0.27, 0.77), p(0.27, 0.77), 0.025, c, 6); }
  bike(RACK[0] + 0.1, RACK[1] + 0.05, 0.05, 0x1d5f9c); bike(RACK[0] + 1.7, RACK[1] - 0.1, -0.04, 0xa8261f, -1);
  // the board on the grass, the hours on it; the same on the wall by the hatch, smaller. (You read it from b's far side, and a goes to your left there)
  const face = (w, y0, y1, z0, z1, u0, u1) => quad([[w, y0, z0], [-w, y0, z0], [-w, y1, z1], [w, y1, z1]], [0, 0.2, 0.98], 0xffffff, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]);
  at(BOARD[0], BOARD[1], BOARD[2], () => { face(0.31, 0.1, 1.02, 0.262, 0.03, 0, 0.5); quad([[0.31, 0.1, -0.26], [-0.31, 0.1, -0.26], [-0.31, 1.02, -0.03], [0.31, 1.02, -0.03]], [0, 0.2, -0.98], 0x1a1c1e); for (const s of [-1, 1]) for (const z of [-1, 1]) rod([s * 0.33, 0, z * 0.285], [s * 0.33, 1.06, z * 0.02], 0.02, 0x6d4a2c, 4); rod([-0.34, 1.04, 0], [0.34, 1.04, 0], 0.024, 0x6d4a2c, 4); });
  at(6.3, 0.07, 0, () => { box(0, 1.33, -0.02, 0.56, 0.84, 0.04, 0x23272b); face(0.25, 1.36, 2.14, 0.006, 0.006, 0.5, 1); });
  // leaves: down off the trees by the car park, blown up against the kerb and the foot of the wall
  const L = [0x6a3c18, 0x80541e, 0x54321a, 0x8a6a2a, 0x463020, 0x704620]; for (let i = 0; i < 620; i++) { const q = R1(i * 3.1), r = R1(i * 7.7 + 1), s = R1(i * 1.3 + 2), k = i % 10, a = k < 4 ? mix(4, 15, q) : k < 7 ? mix(-9, 30, q) : k < 8 ? mix(-9, 9, q) : mix(8, 20, q), b = k < 4 ? mix(6.5, 13.2, r) : k < 7 ? EDGE - 0.12 - r * r * 0.7 : k < 8 ? 0.08 + r * r * 0.5 : mix(-4, 7, r), z = 0.032 + 0.03 * s, t = s * 40, u = [cos(t) * z, sin(t) * z], y = 0.016 + 0.014 * R1(i + 9); if (a > -9.3 && a < 9.3 && b < 0.05) continue;
    quad([[a - u[0] * 1.5, y, b - u[1] * 1.5], [a + u[1] * 0.8, y + 0.02 * s, b - u[0] * 0.8], [a + u[0] * 1.5, y, b + u[1] * 1.5], [a - u[1] * 0.8, y + 0.012, b + u[0] * 0.8]], [0, 1, 0], L[(s * 6) | 0]); }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['aN', N, 3], ['aC', C, 3], ['aT', T, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(I); return g;
}
const R1 = (i) => { const x = sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
// the one picture: what's chalked on the board, and the sign by the hatch
function sheet() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const g = c.getContext('2d'); if (!g) return null; const t = (s, x, y, f, k, al = 'center') => { g.font = f; g.fillStyle = k; g.textAlign = al; g.fillText(s, x, y); }, F = '"Arial Narrow", Arial, sans-serif';
  g.fillStyle = '#20262a'; g.fillRect(0, 0, 256, 384); g.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 9; i++) g.fillRect(8 + R1(i) * 120, 20 + i * 40, 110, 14); t('CAFE', 128, 62, 'bold 58px ' + F, '#f3ecd8'); t('OPEN', 128, 112, 'bold 42px ' + F, '#ffcf4a'); [['TEA', '1.00'], ['BACON BAP', '2.50'], ['CHIPS', '1.80'], ['PIE', '2.20']].forEach(([a, b], i) => { t(a, 16, 172 + i * 46, 'bold 27px ' + F, '#f3ecd8', 'left'); t(b, 242, 172 + i * 46, 'bold 27px ' + F, '#ffcf4a', 'right'); }); t('CASH OR CARD', 128, 366, 'bold 24px ' + F, '#c9d6c6');
  g.fillStyle = '#eef0ea'; g.fillRect(256, 0, 256, 384); g.fillStyle = '#1e4d38'; g.fillRect(256, 0, 256, 92); t('OPENING', 384, 42, 'bold 36px ' + F, '#ffffff'); t('HOURS', 384, 80, 'bold 36px ' + F, '#ffffff'); [['MON-FRI', '4 - 10'], ['SAT', '8 - 10'], ['SUN', '8 - 9']].forEach(([a, b], i) => { t(a, 272, 150 + i * 56, 'bold 32px ' + F, '#1c2420', 'left'); t(b, 498, 150 + i * 56, 'bold 32px ' + F, '#1c2420', 'right'); }); t('NO STUDS', 384, 330, 'bold 32px ' + F, '#a3261f'); t('INSIDE', 384, 364, 'bold 32px ' + F, '#a3261f');
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
}

// the two of them, to go in with outfolk.js's own list (which gives them the ground's light, shows them, and lets go of them)
export function makeBits() {
  const pic = sheet(), END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';
  // (2 x what's there x this: a half leaves it as it was. What's there is the picture as it's seen, so the numbers are too)
  const tint = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    vertexShader: `attribute vec3 aW; varying vec3 vW; varying vec2 vP; void main() { vW = aW; vP = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vW; varying vec2 vP; float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
      void main() { float px = max(fwidth(vP.x), fwidth(vP.y)), near = 1.0 - smoothstep(0.03, 0.12, px), big = vn(vP * 0.55), mid = vn(vP * 2.1 + 7.0), fin = mix(0.5, vn(vP * 9.0), near), n = 0.4 * big + 0.35 * mid + 0.25 * fin; vec3 c = vec3(0.5), EARTH = vec3(0.455, 0.424, 0.395) * (0.86 + 0.28 * mix(0.5, vn(vP * 17.0), near)), TUFT = vec3(0.26, 0.30, 0.17) * (0.7 + 0.7 * mix(0.5, vn(vP * 31.0), near));
        if (vW.x > 1.5) c *= 1.0 - 0.55 * min(1.0, vW.z * pow(1.0 - clamp(vW.y, 0.0, 1.0), 1.4));
        else if (vW.x < 0.5) { float s = vW.z * (1.0 - vW.y * vW.y), k = smoothstep(0.34, 0.80, s * 1.12 - (n - 0.5) * 1.1); c = mix(c, EARTH, k * 0.92); }
        else if (vW.y > 0.0) { float k = smoothstep(0.30, 0.75, (1.0 - vW.y / 0.85) * 1.1 - (n - 0.42) * 1.5) * smoothstep(0.02, 0.24, vW.y); c = mix(c, EARTH, k * 0.85); }
        else { float k = smoothstep(0.42, 0.62, (1.0 + vW.y / 0.5) * 0.60 + (0.3 * mid + 0.3 * fin + 0.4 * mix(0.5, vn(vP * 22.0), near) - 0.5) * 1.5) * smoothstep(0.02, -0.06, vW.y); c = mix(c, TUFT, k * 0.85 * smoothstep(-0.5, -0.36, vW.y)); }
        gl_FragColor = vec4(c, 1.0); }` });
  const U = {}; for (const k of ['uAmb', 'uGlow', 'uSun', 'uSunC', 'uBnc']) U[k] = { value: new THREE.Vector3(0.3, 0.3, 0.3) }; U.uPic = { value: pic }; if (cage.street) Object.assign(U, cage.street.uniforms); else U.uStr = { value: new THREE.Vector3() };      // (the lamp posts' light: the ground's own)
  const solid = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec3 aN, aC; attribute vec2 aT; varying vec3 vN, vC, vW; varying vec2 vT; void main() { vW = position; vN = aN; vC = aC; vT = aT; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uAmb, uGlow, uSun, uSunC, uBnc, uStr; uniform sampler2D uPic; varying vec3 vN, vC, vW; ${cage.street ? cage.street.glsl : 'float lamped(vec3 p, vec3 n) { return 0.0; } vec4 haze(vec3 p) { return vec4(0.0); }'} varying vec2 vT; void main() { vec3 n = normalize(vN), c = vC; float s = dot(n, uSun); vec3 p = texture2D(uPic, vT).rgb; if (vT.x > -0.5) c = p * 0.8; c *= uAmb * (0.68 + 0.32 * n.y) + uGlow * (0.5 + 0.5 * s) + uBnc * (0.5 - 0.5 * n.y) + uSunC * max(0.0, 0.2 + 0.8 * s) + uStr * lamped(vW, n); vec4 z = haze(vW); gl_FragColor = vec4(mix(c, z.rgb, z.a), 1.0);
      ${END}
    }` });      // (outfolk.js LIGHT)
  solid.addEventListener('dispose', () => { if (pic) { pic.dispose(); pic.image.width = pic.image.height = 0; } });
  return [['worn', worn(), tint, -1], ['bits', bits(), solid, 0]].map(([k, g, m, o]) => { m.name = 'out ' + k; const q = new THREE.Mesh(g, m); q.name = 'out ' + k; q.renderOrder = o; q.matrixAutoUpdate = false; q.raycast = () => {}; g.computeBoundingSphere(); return q; });
}
