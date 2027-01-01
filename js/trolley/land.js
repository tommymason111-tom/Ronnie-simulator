// RACE A MATE: THE COUNTRY ROUND THE TRACK (docs/modes/trolley.md). No three.js in here. How high the ground is anywhere (as the race has it near the track: track.js groundY), where the water is, a picture of
// what's where that the ground's own shader reads (road, verge, ruts), and where everything stands. look.js draws it. The same on every phone: it's all worked out from the one track and a fixed seed
import { MAIN, N, LAP, SIDE, PARTS, LAND, FORD, groundY } from './track.js';
const { min, max, floor, ceil, sqrt, hypot, abs, sin, cos, PI } = Math, P = MAIN.pts;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7.3, y * 2.1 + 1.7) * 0.28 + noise(x * 4.3 + 3.1, y * 4.3 + 9.2) * 0.17;
// the car park and the shop: theirs, not ours
export const LOT = [-33.4, -18.8, 38.4, 48.6]; const inLot = (x, z, m = 0) => x > LOT[0] - m && x < LOT[2] + m && z > LOT[1] - m && z < LOT[3] + m;
export const WATER = -8.95;
// the edge of the estuary: how far south the land goes
const COAST = []; { for (let i = 0; i < N; i += 6) { const p = P[i], q = PARTS[p.part]; if (q && q.id === 'shore' && p.x < 88 && p.x > -58) COAST.push([p.x, p.z + 5.4]); } COAST.sort((a, b) => a[0] - b[0]); COAST.unshift([-600, 330], [-260, 246], [-150, 216], [-96, 208], [-72, 206]); COAST.push([98, 193], [118, 201], [170, 190], [280, 236], [620, 300]); }
export const shoreZ = (x) => { let i = 1; while (i < COAST.length - 1 && COAST[i][0] < x) i++; const a = COAST[i - 1], b = COAST[i]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };

// how far the nearest bit of the lap is, which bit, and how high the country is there: worked out at every fourth metre, and in between from those
const S = 4, X0 = -148, Z0 = -84, NX = 77, NZ = 91, ND = new Float32Array(NX * NZ), NH = new Float32Array(NX * NZ);
const lines = [P, ...SIDE.filter(w => w.k).map(w => w.pts)];
export function nearest(x, z) { let d = 1e9, b = 0, L = P; for (const Q of lines) for (let i = 0; i < Q.length; i += 2) { const p = Q[i], e = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (e < d) { d = e; b = i; L = Q; } } return { d: sqrt(d), i: b, L, p: L[b] }; }
{ const K = []; for (let i = 0; i < N; i += 8) K.push(P[i]); for (const [x, z, y] of [[0, -60, 1.5], [60, -40, 3], [-90, -30, 2], [120, 40, 4], [-130, 60, 1.5], [0, 90, -0.4], [10, 120, -2.6], [0, 150, -5.2], [40, 110, -1.8], [-20, 70, 0.2], [130, 110, 1.5], [128, 160, -4], [-130, 130, -2], [-125, 180, -6]]) K.push({ x, z, y });
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * S, z = Z0 + j * S; let w = 0, h = 0, d = 1e9; for (const p of K) { const e = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) + 4, q = 1 / (e * e); w += q; h += p.y * q; } for (const L of lines) for (let k = 0; k < L.length; k += 3) { const e = (L[k].x - x) * (L[k].x - x) + (L[k].z - z) * (L[k].z - z); if (e < d) d = e; } ND[j * NX + i] = sqrt(d); NH[j * NX + i] = h / w; } }
const grid = (A, x, z) => { const u = clamp((x - X0) / S, 0, NX - 1.001), v = clamp((z - Z0) / S, 0, NZ - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, o = j * NX + i; return mix(mix(A[o], A[o + 1], a), mix(A[o + NX], A[o + NX + 1], a), b); };
export const off = (x, z) => grid(ND, x, z);

// ---------------------------------------------------------------- the picture of what's where (js/trolley/look.js reads it as a texture). One dot every half metre, four things in each: how far inside the road's edge you are (0.5: at it), how far off
// the middle, how much of a proper road it is (or a track), how far inside one of the short cuts
export const MAP = { ...LAND, h: null, k: null, d: null, px: null, py: null, dm: null, wall: null, bank: null };      // (px: that; py: how far off what's down the side of it is, how much of a wood it is, how high the bank is)
const soft = (f) => { const a = P.map(f), b = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0; for (let j = -14; j <= 14; j++) s += a[(i + j + N) % N]; b[i] = s / 29; } return b; }, isPart = (...L) => (p) => (p.part >= 0 && L.includes(PARTS[p.part].id) ? 1 : 0), WOOD = soft(isPart('wood')), SHORE = soft(isPart('shore'));
{ const { x0, z0, nx, nz, step: G } = LAND, n = nx * nz, D = new Float32Array(n).fill(1e4), B = new Uint16Array(n), W = new Float32Array(n).fill(1e4), R = 14, put = (Q, A, from, to, I) => { for (let i = from; i <= to; i++) { const p = Q[i], a = max(0, ceil((p.x - R - x0) / G)), b = min(nx - 1, floor((p.x + R - x0) / G)), c = max(0, ceil((p.z - R - z0) / G)), e = min(nz - 1, floor((p.z + R - z0) / G)); for (let j = c; j <= e; j++) for (let q = a; q <= b; q++) { const X = x0 + q * G - p.x, Z = z0 + j * G - p.z, d = X * X + Z * Z, o = j * nx + q; if (d < A[o]) { A[o] = d; if (I) I[o] = i; } } } };
  let a = 0, b = N - 1; while (P[a].part < 0) a++; while (PARTS[P[b].part].id === 'park') b--; put(P, D, max(0, a - 30), min(N - 1, b + 24), B); for (const w of SIDE) if (w.k) put(w.pts, W, 0, w.pts.length - 1, null);
  const px = MAP.px = new Uint8Array(n * 4), dm = MAP.dm = new Float32Array(n), wl = MAP.wall = new Float32Array(n), py = MAP.py = new Uint8Array(n * 4), bk = MAP.bank = new Float32Array(n); for (let o = 0; o < n; o++) { const i = B[o], p = P[i], d = dm[o] = sqrt(D[o]), w = sqrt(W[o]), road = min(5.4, p.road); wl[o] = min(p.wall, 5.2); px[o * 4] = clamp((road - d) / 12 + 0.5) * 255; px[o * 4 + 1] = clamp(d / 10) * 255; px[o * 4 + 2] = p.k === 2 ? 0 : 255; px[o * 4 + 3] = clamp((1.35 - w) / 6 + 0.5) * 255; const X = x0 + (o % nx) * G - p.x, Z = z0 + floor(o / nx) * G - p.z, right = X * -p.tz + Z * p.tx > 0, k = max(WOOD[i], right ? SHORE[i] * 0.8 : 0); bk[o] = d > 40 ? 0 : k * smooth(p.wall - 0.7, p.wall + 1.1, d) * (1 - 0.6 * smooth(p.wall + 2.5, p.wall + 7, d)) * smooth(1.2, 3, w); py[o * 4] = clamp((wl[o] - d) / 6 + 0.5) * 255; py[o * 4 + 1] = WOOD[i] * 255; py[o * 4 + 2] = bk[o] * 255; py[o * 4 + 3] = 255; } }
const mapAt = (A, x, z, none) => { const i = Math.round((x - MAP.x0) / MAP.step), j = Math.round((z - MAP.z0) / MAP.step); return i < 0 || j < 0 || i >= MAP.nx || j >= MAP.nz ? none : A[j * MAP.nx + i]; };

// how high the ground is, anywhere. By the track it's what the trolleys ride on; past what's down the side of it it's got bumps, and banks where there are banks; then the fields, and down under the water
export function landY(x, z) {
  const d = off(x, z), dt = z > 40 ? min(d, mapAt(MAP.dm, x, z, 99)) : d; let y = grid(NH, x, z); const f = smooth(3, 18, d); y += (fbm(x * 0.045, z * 0.045) - 0.5) * 3.4 * f + (fbm(x * 0.35 + 9, z * 0.35) - 0.5) * 0.7 * smooth(5, 9, d);
  if (z > 44 && dt < 9.5) { const t = smooth(5.6, 9.5, dt); if (t < 1) y = mix(groundY(x, z, true) + (fbm(x * 0.9, z * 0.9) - 0.5) * 0.16 * smooth(3, 4.6, dt), y, t); }
  if (z > 44 && dt < 12) y += mapAt(MAP.bank, x, z, 0) * (0.75 + fbm(x * 0.5, z * 0.5) * 0.5) * smooth(12, 9, dt);
  const zs = shoreZ(x); y = mix(y, WATER - 2.2, smooth(-1.4, 7, z - zs)); if (z < zs) y = max(y, mix(WATER + 0.5, y, smooth(2, -3, z - zs)));
  if (inLot(x, z, 9)) { const q = max(LOT[0] - x, x - LOT[2], LOT[1] - z, z - LOT[3], 0); y = mix(-0.03, y, smooth(0.4, 9, q)); if (z > 46 && dt < 7) y = min(y, 0.0); }
  if (abs(x) > 140 || z < -76 || z > 270) { const r = max(abs(x) - 140, -76 - z, 0); if (z < zs) y += min(26, r * 0.11) * (0.5 + fbm(x * 0.011, z * 0.011)); } return y;
}
void LAP; void FORD; void hypot; void sin; void cos; void PI;

// ---------------------------------------------------------------- the ground as shapes: squares of 32 m, a dot every metre by the track and every four away from it, and one big coarse one round the lot, out to the hills
const FINE = 15, up = [0, 1, 0]; void up;
export function ground() {
  const out = [], cell = (i, j) => { const x = X0 + i * S, z = Z0 + j * S; if (x >= LOT[0] && x + S <= LOT[2] + 0.1 && z >= LOT[1] && z + S <= LOT[3]) return 0; if (i < 0 || j < 0 || i >= NX - 1 || j >= NZ - 1) return 1; if (z > shoreZ(x + 2) + 22) return 0; return min(ND[j * NX + i], ND[j * NX + i + 1], ND[(j + 1) * NX + i], ND[(j + 1) * NX + i + 1]) < FINE || inLot(x + 2, z + 2, 3) ? 2 : 1; };
  const C = new Map(), Y = (x, z) => { const k = (x + 600) * 2048 + z + 600; let y = C.get(k); if (y === undefined) C.set(k, y = landY(x, z)); return y; };
  // (a metre's dot on the edge of a square that hasn't any: along that square's edge, so there's never a crack)
  const edge = (x, z) => { const a = (x - X0) % S, b = (z - Z0) % S, i = floor((x - X0) / S), j = floor((z - Z0) / S); if (!a && !b) return Y(x, z); if (!a && (cell(i - 1, j) === 1 || cell(i, j) === 1)) return mix(Y(x, z - b), Y(x, z - b + S), b / S); if (!b && (cell(i, j - 1) === 1 || cell(i, j) === 1)) return mix(Y(x - a, z), Y(x - a + S, z), a / S); return Y(x, z); };
  const Q = 8; for (let J = 0; J < NZ - 1; J += Q) for (let I = 0; I < NX - 1; I += Q) { const ps = [], ix = [], at = new Map(), v = (x, z) => { const k = x * 4096 + z; let n = at.get(k); if (n === undefined) { at.set(k, n = ps.length / 3); ps.push(x, edge(x, z), z); } return n; }, quad = (x, z, s) => { const a = v(x, z), b = v(x, z + s), c = v(x + s, z + s), d = v(x + s, z); (x + z) / s % 2 ? ix.push(a, b, c, a, c, d) : ix.push(a, b, d, b, c, d); };
    for (let j = J; j < min(NZ - 1, J + Q); j++) for (let i = I; i < min(NX - 1, I + Q); i++) { const k = cell(i, j), x = X0 + i * S, z = Z0 + j * S; if (k === 1) quad(x, z, S); else if (k === 2) for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) quad(x + a, z + b, 1); } if (ix.length) out.push(finish(ps, ix, 0.6)); }
  { const ps = [], ix = [], at = new Map(), s = 24, x0 = X0 - s * 13, z0 = Z0 - s * 11, v = (x, z) => { const cx = clamp(x, X0, X0 + (NX - 1) * S), cz = clamp(z, Z0, Z0 + (NZ - 1) * S), q = max(abs(x - cx), abs(z - cz)) < s && (x !== cx || z !== cz) && false ? [cx, cz] : [x, z], k = q[0] * 4096 + q[1]; let n = at.get(k); if (n === undefined) { at.set(k, n = ps.length / 3); ps.push(q[0], landY(q[0], q[1]) - (q[0] > X0 && q[0] < X0 + (NX - 1) * S && q[1] > Z0 && q[1] < Z0 + (NZ - 1) * S ? 3 : 0), q[1]); } return n; };
    for (let j = 0; j < 38; j++) for (let i = 0; i < 39; i++) { const x = x0 + i * s, z = z0 + j * s; if (x > X0 && x + s < X0 + (NX - 1) * S && z > Z0 && z + s < Z0 + (NZ - 1) * S) continue; if (z > shoreZ(x + s / 2) + 60) continue; const a = v(x, z), b = v(x, z + s), c = v(x + s, z + s), d = v(x + s, z); ix.push(a, b, c, a, c, d); } out.push(finish(ps, ix, 8)); }
  return out;
}
function finish(ps, ix, e) { const n = ps.length / 3, nor = new Int8Array(n * 4); for (let i = 0; i < n; i++) { const x = ps[i * 3], z = ps[i * 3 + 2], a = landY(x - e, z) - landY(x + e, z), b = landY(x, z - e) - landY(x, z + e), l = sqrt(a * a + b * b + 4 * e * e); nor[i * 4] = a / l * 127; nor[i * 4 + 1] = 2 * e / l * 127; nor[i * 4 + 2] = b / l * 127; } return { pos: new Float32Array(ps), nor, ix: n > 65535 ? new Uint32Array(ix) : new Uint16Array(ix) }; }
