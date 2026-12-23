// THE ICE CREAM CONE'S RAW MODEL, made here (the owner sent its reference picture, `image_1 (3).png`, but no Tripo model):
//   cd tools && node items/icecream.mjs <RAW folder>/"ice cream cone (made).glb"      then build.mjs ice_cream_cone as any other.
// Everything is measured off the picture, in its pixels (y up from the cone's tip, the front at +z): a waffle sheet rolled
// one and a third times round, its flap's edge running down across the front; a vanilla scoop sat in it, a strawberry one
// on top, a flake stuck in at a slant. Each piece is closed all round (a bite needs that: foods.js).
import { Document, NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';

const TX = 2048, P = [], UV = [], I = [], px = Buffer.alloc(TX * TX * 3, 128);
const mix = (a, b, t) => a + (b - a) * t, sat = (x) => Math.max(0, Math.min(1, x)), smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = [x - X, y - Y, z - Z].map(t => t * t * (3 - 2 * t)); let s = 0;
  for (let k = 0; k < 8; k++) s += hash(X + (k & 1), Y + (k >> 1 & 1), Z + (k >> 2)) * (k & 1 ? f[0] : 1 - f[0]) * (k & 2 ? f[1] : 1 - f[1]) * (k & 4 ? f[2] : 1 - f[2]); return s * 2 - 1; };
const fbm = (x, y, z) => noise(x, y, z) * 0.6 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.12;
// a grid of points, (nu + 1) x (nv + 1): at(u, v) the place, uv(u, v) in the picture; flip turns it inside out
function grid(nu, nv, at, uv, flip = false) { const o = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...at(i / nu, j / nv)); UV.push(...uv(i / nu, j / nv)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); } }
// a patch of the picture painted: f(u, v) -> [r, g, b] (0..255), u and v 0..1 across it
function paint([x0, y0, x1, y1], f) { for (let y = Math.floor(y0 * TX); y < y1 * TX; y++) for (let x = Math.floor(x0 * TX); x < x1 * TX; x++) { const c = f(sat((x / TX - x0) / (x1 - x0)), sat((y / TX - y0) / (y1 - y0))); for (let e = 0; e < 3; e++) px[(y * TX + x) * 3 + e] = Math.round(Math.max(0, Math.min(255, c[e]))); } }
const inRect = ([x0, y0, x1, y1]) => (u, v) => { const m = 0.004; return [mix(x0 + m, x1 - m, u), mix(y0 + m, y1 - m, v)]; };

// ---- the wafer: s goes round from under the flap at the front, by the left, the back and the right, over the front again
const S0 = -0.3, S1 = Math.PI * 2 + 1.9, TILT = 0.28, THICK = 8, PI = Math.PI;
const RIM = [[S0, 325], [0, 352], [PI / 2, 488], [PI, 532], [PI * 1.5, 488], [PI * 2, 354], [PI * 2 + 1.2, 298], [S1, 205]];
const rim = (s) => { let k = 0; while (k < RIM.length - 2 && s > RIM[k + 1][0]) k++; const [a, b] = [RIM[k], RIM[k + 1]], t = (s - a[0]) / (b[0] - a[0]);
  const m = (i) => { const p = RIM[Math.max(0, i - 1)], q = RIM[Math.min(RIM.length - 1, i + 1)]; return (q[1] - p[1]) / (q[0] - p[0]); }, h = b[0] - a[0], t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m(k) + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * m(k + 1) + noise(s * 5, 3, 1) * 3; };
const coneR = (y) => 17 + TILT * y, tip = (y) => y >= 16 ? 1 : Math.sqrt(Math.max(0, 1 - ((16 - y) / 16) ** 2));
// (the waffle's pressed squares, on the sheet laid flat, so they run round the cone as a real one's do)
const flat = (s, y) => { const rho = (y + 17 / TILT) * Math.hypot(1, TILT), a = (s - PI * 2) * TILT / Math.hypot(1, TILT) + PI / 4; return [rho * Math.cos(a), rho * Math.sin(a)]; };
const CELL = 45, ridge = (s, y) => { const [a, b] = flat(s, y), d = (t) => { const q = t / CELL; return Math.abs(q - Math.round(q)) * CELL; }; return Math.max(Math.exp(-((d(a) / 6.5) ** 2)), Math.exp(-((d(b) / 6.5) ** 2))); };
const wafer = (s, y, out) => { const r = Math.max(0, (coneR(y) + 9.5 * s / (2 * PI) + (out ? THICK + ridge(s, y) * 3.2 : 0)) * tip(y)); return [-Math.sin(s) * r, y, Math.cos(s) * r]; };
const CONE = [0, 0, 1, 0.5], cuv = inRect(CONE), sAt = (u) => mix(S0, S1, u), NU = 88, NO = 26;
grid(NU, NO, (u, v) => wafer(sAt(u), v * rim(sAt(u)), true), (u, v) => cuv(u, 1 - v), true);
grid(NU, NO, (u, v) => wafer(sAt(u), v * rim(sAt(u)), false), (u, v) => cuv(u, 1 - v));
grid(NU, 1, (u, v) => wafer(sAt(u), rim(sAt(u)), v < 0.5), (u, v) => cuv(u, 0.01 + v * 0.01), true);
for (const e of [0, 1]) grid(1, NO, (u, v) => wafer(sAt(e), v * rim(sAt(e)), u > 0.5), (u, v) => cuv(e ? 1 - u * 0.004 : u * 0.004, 1 - v), !!e);
paint(CONE, (u, v0) => { const s = sAt(u), R = rim(s), y = (1 - v0) * R, g = ridge(s, y), e = 3, r = Math.max(20, coneR(y));
  const lx = (ridge(s + e / r, y) - ridge(s - e / r, y)), ly = (ridge(s, y + e) - ridge(s, y - e));      // (its relief, lit from above)
  const n = fbm(s * 9, y * 0.045, 7), fine = noise(s * r * 0.35, y * 0.35, 2);
  let k = 0.9 + g * 0.17 - ly * 0.17 - lx * 0.05 + n * 0.09 + fine * 0.025; k *= mix(0.8, 1, smooth(0, 90, y)); k *= mix(1.07, 1, smooth(0, 16, R - y));
  const toast = sat(0.35 + n * 0.5 - g * 0.25); return [mix(222, 196, toast) * k, mix(164, 128, toast) * k, mix(84, 52, toast) * k]; });

// ---- the scoops
const blob = (cy, r, ry, seed, fit) => (u, v) => { const a = u * 2 * PI, t = v * PI, n = [Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a)], k = 1 + fbm(n[0] * 1.8 + seed, n[1] * 1.8, n[2] * 1.8) * 0.03;
  const y = cy + n[1] * ry * k; let h = Math.sin(t) * r * k; if (fit) h = Math.max(h, mix(h, coneR(y) - 2, smooth(cy - 20, cy - 95, y) * smooth(cy - ry, cy - ry * 0.9, y))); return [Math.sin(a) * (v === 0 || v === 1 ? 0 : h), y, Math.cos(a) * (v === 0 || v === 1 ? 0 : h)]; };
const pits = (u, v, seed) => { const a = u * 2 * PI, t = v * PI, n = [Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a)], h = (d) => fbm(n[0] * 13 + seed, n[1] * 13 + d, n[2] * 13), where = smooth(-0.1, 0.45, noise(n[0] * 2.3 + seed, n[1] * 2.3, n[2] * 2.3));
  return { lit: (h(0.12) - h(-0.12)) * mix(0.03, 0.2, where), soft: fbm(n[0] * 3, n[1] * 3 + seed, n[2] * 3), y: n[1] }; };
const VAN = [0, 0.5, 0.5, 0.92], PNK = [0.5, 0.5, 1, 0.92];
grid(40, 26, blob(500, 143, 135, 3, true), inRect(VAN), true); grid(44, 28, blob(638, 143, 127, 8, false), inRect(PNK), true);
paint(VAN, (u, v) => { const q = pits(u, v, 3), k = (1 - q.lit + q.soft * 0.03) * mix(0.8, 1, smooth(-0.95, -0.25, q.y)) * mix(1, 0.86, smooth(0.22, 0.42, q.y)); return [243 * k, 233 * k, 210 * mix(k, k * k, 0.5)]; });
paint(PNK, (u, v) => { const q = pits(u, v, 8), k = (1 - q.lit + q.soft * 0.045) * mix(0.8, 1.02, smooth(-1, 0.1, q.y)); return [228 * k, 138 * mix(k, k * k, 0.6), 176 * k]; });

// ---- the flake: folded chocolate, rough along its length
const A = [592, 680 - 28, 12], B = [697, 935 - 122, -6], L = B.map((b, e) => b - A[e]), len = Math.hypot(...L), D = L.map(x => x / len), X = [D[1], -D[0], 0].map(x => x / Math.hypot(D[0], D[1])), Z = [X[1] * D[2] - X[2] * D[1], X[2] * D[0] - X[0] * D[2], X[0] * D[1] - X[1] * D[0]];
const MID = 513, FLK = [0, 0.92, 1, 1], fr = (a, t) => 31 * (0.86 + 0.16 * Math.sin(a * 5 + 1 + t * 0.7) * (0.6 + 0.4 * Math.sin(a * 2)) + 0.05 * noise(Math.cos(a) * 4, Math.sin(a) * 4, t * 5));
const flake = (u, v) => { const a = u * 2 * PI, t = sat((v - 0.12) / 0.76), r = (v <= 0 || v >= 1 ? 0 : v < 0.12 || v > 0.88 ? 0.93 : 1) * fr(a, t); return [0, 1, 2].map(e => A[e] - (e === 0 ? MID : 0) + D[e] * len * t + X[e] * Math.cos(a) * r + Z[e] * Math.sin(a) * r); };
grid(40, 12, (u, v) => flake(u, [0, 0.06, 0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.88, 0.94, 1][Math.round(v * 12)]), inRect(FLK), true);
paint(FLK, (u, v) => { const a = u * 2 * PI, crease = Math.sin(a * 5 + 1 + v * 0.7), n = noise(Math.cos(a) * 14, Math.sin(a) * 14, v * 5), k = 0.92 + crease * 0.2 + n * 0.17; return [116 * k, 70 * k, 52 * k]; });

// smooth normals (points at the same place share one, but not across the wafer's two sides), and out
const n = P.length / 3, F = new Float32Array(n * 3), key = new Map(), part = (i) => i < (NU + 1) * (NO + 1) ? 0 : i < 2 * (NU + 1) * (NO + 1) ? 1 : 2, id = [...Array(n).keys()].map(i => { const k = part(i) + ':' + [0, 1, 2].map(e => Math.round(P[i * 3 + e] * 50)).join(); if (!key.has(k)) key.set(k, []); key.get(k).push(i); return k; });
const T = []; for (let t = 0; t < I.length; t += 3) { const [a, b, c] = I.slice(t, t + 3), at = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], p = at(a), q = at(b), r = at(c), u = q.map((x, e) => x - p[e]), w = r.map((x, e) => x - p[e]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  if (Math.hypot(...m) < 1e-3) continue; T.push(a, b, c); for (const i of [a, b, c]) for (let e = 0; e < 3; e++) F[i * 3 + e] += m[e]; }
for (const l of key.values()) { const m = [0, 0, 0]; for (const i of l) for (let e = 0; e < 3; e++) m[e] += F[i * 3 + e]; const h = Math.hypot(...m) || 1; for (const i of l) for (let e = 0; e < 3; e++) F[i * 3 + e] = m[e] / h; }
const doc = new Document(), buf = doc.createBuffer(), acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
const tex = doc.createTexture('ice cream').setImage(await sharp(px, { raw: { width: TX, height: TX, channels: 3 } }).png().toBuffer()).setMimeType('image/png');
const prim = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', new Float32Array(P.map(x => x / 825)))).setAttribute('NORMAL', acc('VEC3', F)).setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(UV))).setIndices(acc('SCALAR', new Uint32Array(T))).setMaterial(doc.createMaterial('ice cream').setBaseColorTexture(tex).setRoughnessFactor(0.6).setMetallicFactor(0));
doc.createScene().addChild(doc.createNode('ice cream').setMesh(doc.createMesh('ice cream').addPrimitive(prim)));
await new NodeIO().write(process.argv[2], doc); console.log(T.length / 3, 'triangles', process.argv[2]);
