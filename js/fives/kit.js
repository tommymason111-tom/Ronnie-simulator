// KICK ABOUT: THE SHIRTS, and everybody's body for across the pitch. Ten of the squad as they are is ~770,000 triangles: too many for a phone. Each
// person has ready-made lists of fewer triangles over the same points of their own model (assets/fives/<id>.lod, tools/fives/lods.mjs): a body is
// switched to one by pointing its shape at another list, so nothing's made, copied or built. The shirt's the first part of one: what's round their
// trunk and the tops of their arms, drawn a few millimetres out from whatever they're wearing by the same bones, cut to a shirt's outline (neck, sleeves, hem).
// Its colours, pattern, badge, name and number are the team's kit (js/fives/teamkit.js). One little program for all ten whatever they've got on, and
// one small picture between them (the badges, everybody's name and number): look() changes what they're wearing, and nothing's made for it.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { COLS, BIBS, ink, drawBadge, keepers } from './teamkit.js';
import { SIDE } from './data.js';
import { farKey } from '../bodies.js';

let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}
export const NUM = [1, 3, 2, 11, 7, 9];
const FILES = new Map();
// a model's own mark: how many points, and a sum over a few of them and of its triangles (a list made for another shape is never used)
export function signOf(g) { const P = g.attributes.position, I = g.index; let h = (P.count * 31 + I.count) >>> 0; for (let i = 0; i < 97; i++) { const v = Math.floor((i + 0.5) * P.count / 97), t = Math.floor((i + 0.5) * I.count / 97); h = (Math.imul(h, 16777619) ^ Math.round(P.getX(v) * 2000) ^ (Math.round(P.getY(v) * 2000) << 8) ^ (Math.round(P.getZ(v) * 2000) << 16) ^ I.getX(t)) >>> 0; } return h; }
// by person. LONG: whose own sleeves are longer than a football shirt's (theirs come down over them); LOW: the same for the bottom of it. OPEN: who's in an open shirt over another (pushed out along the skin a bit too, so its
// edges are covered). NECK: whose own collar is higher than where their neck starts.
// FOLDS: whose top folds over at the shoulder as the arm comes down, where the lighter list's a good way off the real thing (PULL, below)
const LONG = { ronnie: 0.075, tommy: 0.05, noah: 0.07, connor: 0.065 }, LOW = { ronnie: 0.055, noah: 0.045, connor: 0.04, alfie: 0.05 }, OPEN = { tommy: 0.3, ben: 0.3 }, NECK = { ethan: 0.045, connor: 0.012 }, FOLDS = { chloe: 0.032, tommy: 0.032 };
// THE NEW BODIES (js/bodies.js), measured on each as it was made, its arms straight out (tools/fives/kits.mjs FLAT=1 draws them with a ruler). Metres: how far out their own sleeves go, and how low their own top comes, a
// centimetre past each so nothing of theirs is left: whoever's in long sleeves has a long-sleeved shirt. Then how much higher than usual their collar is, and OPEN as above.
// Then where the top edge of what's round their neck is, seen from the side: from the back (how far forward, how high from where their head starts) to the front, in a straight line, level past both ends. With a third point it drops away there, and the front's the round neck everybody else has. Below it's all shirt.
// HOODS: see unhood(). Their shirt's neck: half as wide and half as deep as the hole is, how far forward its middle is, how high it is at the back and the front from where their head starts. skin: where their own neck's skin is, for what was under it (neckOf). tuck: how far up under the hem their own things are still drawn (a waistband, when they bend). wide: a bodywarmer's sides held in to this many shoulders
const FIT = { ronnie: [0.405, 0.83, 0, 0, -0.043, 0.01, 0.087, -0.048], tommy: [0.362, 0.815, 0.02, 0.3, -0.052, 0.029, 0.062, -0.032], chloe: [0.322, 0.875, 0, 0, -0.075, 0.006, 0, -0.045, 0.03, -0.15], lewis: [0.396, 0.957, 0, 0, -0.046, -0.033, 0.075, -0.09], harry: [0.7, 0.87, 0.03, 0.01, -0.045, 0.063, 0.106, 0], aidan: [0.72, 0.855, 0.03, 0.3, -0.04, 0.026, 0.056, -0.036], noah: [0.438, 0.775, 0, 0, -0.063, 0.013, 0.03, -0.035, 0.05, -0.15], oliver: [0.738, 0.858, 0.03, 0.01, -0.079, 0.06, 0.102, -0.035], dylan: [0.344, 0.813, 0, 0, -0.04, -0.008, 0.073, -0.06], connor: [0.45, 0.827, 0.012, 0, -0.065, 0.039, 0.067, -0.023], ethan: [0.403, 0.85, 0.055, 0, -0.063, 0.082, 0.063, 0.024], ian: [0.742, 0.782, 0.03, 0.01], alfie: [0.384, 0.84, 0.01, 0, -0.047, 0.021, 0.034, -0.035, 0.05, -0.15], aidanw: [0.371, 0.833, 0, 0, -0.08, -0.006, 0.053, -0.028, 0.07, -0.15], ben: [0.583, 0.842, 0.02, 0.3, -0.043, 0.045, 0.067, -0.04], joe: [0.7, 0.823, 0.03, 0.3] }, HOODS = { joe: { rx: 0.068, rz: 0.06, z: 0.01, b: 0.004, f: -0.05, skin: [0.045, 0.02, 0.045], cap: true, wide: 1.08, tuck: 0.004 }, ian: { rx: 0.076, rz: 0.07, z: 0.005, b: 0.01, f: -0.062, skin: [0.07, 0.05, 0.005], tuck: 0.05 } };
const edge = (F, y) => { const go = (i) => { const b = (F[i + 3] - F[i + 1]) / (F[i + 2] - F[i]); return [y + F[i + 1] - b * F[i], b]; }, A = go(4); return [...A, y + F[5], ...(F.length > 8 ? go(6) : A), F.length > 8 ? 0 : y + F[F.length - 1]]; };
// where a shirt sits on this body, in its bind: arms straight out (metres). cuff: how far out its sleeves come
export function bibShape(r) { const p = r.parts, a = p.uArmL.def.a, k = r.height / 1.68, key = String(r.qlodId || r.modelKey || ''), id = key.replace(/_body$/, ''), F = id !== key || /_body$/.test(r.modelKey || '') ? FIT[id] : null;
  return { sx: Math.abs(a.x), sy: a.y, neck: p.head.def.a.y + (F ? F[2] || 0 : (NECK[id] || 0) * k), hem: F ? F[1] : p.uLegL.def.a.y + (0.015 - (LOW[id] || 0)) * k, zc: p.chest.def.center.z, za: a.z, k, cuff: F ? F[0] : Math.abs(a.x) + Math.max(0.155 * k, 0.56 * Math.abs(p.uArmL.def.b.x - a.x)) + (LONG[id] || 0) * k, open: (F ? F[3] : OPEN[id]) || 0, pull: FOLDS[id] || PULL, line: F && F.length > 4 ? edge(F, p.head.def.a.y) : null, hood: F && HOODS[id] || null, hy: p.head.def.a.y }; }
// fetched and unpacked once a person: { sig, n, all: both lists, one after the other, l1, l2, bib: [from, how many] }
export function readLod(buf, m) {
  const h = new Uint32Array(buf.slice(0, 40)); if (h[0] !== 0x444c5635 || h[1] !== 2) throw new Error('lod file'); const cnt = [h[6], h[8]], len = [h[7], h[9]], size = h[3] < 65536 ? 2 : 4, all = size === 2 ? new Uint16Array(cnt[0] + cnt[1]) : new Uint32Array(cnt[0] + cnt[1]);
  let at = 40, o = 0; for (let i = 0; i < 2; i++) { const t = new Uint8Array(cnt[i] * size); m.decodeIndexBuffer(t, cnt[i], size, new Uint8Array(buf, at, len[i])); all.set(size === 2 ? new Uint16Array(t.buffer) : new Uint32Array(t.buffer), o); o += cnt[i]; at += len[i]; }
  return { sig: h[2], n: h[3], base: h[4], all, l1: [0, cnt[0]], l2: [cnt[0], cnt[1]], bib: [0, h[5]] };
}
export function fetchLod(id) {
  if (!FILES.has(id)) FILES.set(id, (async () => { const r = await fetch('./assets/fives/' + farKey(id) + '.lod' + VER); if (!r.ok) throw new Error('lod ' + r.status); const b = await r.arrayBuffer(); await MeshoptDecoder.ready; return readLod(b, MeshoptDecoder); })().catch((e) => { FILES.delete(id); return null; }));
  return FILES.get(id);
}
export const forgetLods = () => FILES.clear();

// The bib was only what's round the trunk. A shirt's the tops of their arms too: those triangles of the first list go next to the trunk's, once a person, so it's still
// one stretch of the one list (the order they're in makes no odds to the body itself)
const rim = (S, z) => Math.max(S.line[5], Math.min(S.line[2], S.line[0] + S.line[1] * z, S.line[3] + S.line[4] * z)), ARM = /arm|hand|finger|thumb/i, HEAD = /head|jaw|hair/i;
function sleeves(rag, lod, S) {
  if (lod.sl !== undefined) return; lod.sl = 0; const g = rag.qlod ? rag.qlod.base : rag.mesh.geometry, P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, B = rag.mesh.skeleton.bones, kind = B.map(b => (HEAD.test(b.name) ? 2 : ARM.test(b.name) ? 1 : 0)), A = lod.all, end = lod.l1[1], seen = new Map(), out = S.cuff + 0.2 * S.k;
  const HD = S.hood ? unhood(rag, lod, S).head : null;
  const ok = (v) => { if (HD && HD[v]) return false; let r = seen.get(v); if (r === undefined) { const x = Math.abs(P.getX(v)), y = P.getY(v); r = (x > S.sx * 0.7 && x < out && Math.abs(y - S.sy) < 0.2 * S.k) || (x < S.sx * (y < S.sy - 0.2 * S.k ? 1.6 : 0.7) && y > S.hem - 0.2 * S.k && y < (HD ? 9 : S.line ? rim(S, P.getZ(v)) + 0.04 : S.neck + 0.06 * S.k)); if (r) { let h = 0; for (let j = 0; j < 4; j++) if (kind[si.getComponent(v, j)] === 2) h += sw.getComponent(v, j); r = h < 0.5; } seen.set(v, r); } return r; };
  // (every triangle that's any of it inside the outline, however far out its other corners are: one left off is a bite out of the cuff)
  const inside = (v) => { const y = P.getY(v); return Math.abs(P.getX(v)) < S.cuff && y > S.hem && y < Math.max(HD ? 9 : 0, S.line ? rim(S, P.getZ(v)) : 0, S.line && S.line[5] ? 0 : S.neck + 0.02 * S.k); };
  let to = lod.bib[1]; for (let i = to; i < end; i += 3) if (ok(A[i]) && ok(A[i + 1]) && ok(A[i + 2]) && (inside(A[i]) || inside(A[i + 1]) || inside(A[i + 2]))) { for (let c = 0; c < 3; c++) { const t = A[to + c]; A[to + c] = A[i + c]; A[i + c] = t; } to += 3; } lod.sl = to - lod.bib[1]; lod.bib = [0, to];
  // (and of those, the ones well inside the shirt's edges come first: across the pitch their own clothes aren't drawn under it, a third of a body nobody could see)
  const m = 0.025 * S.k, deep = (v) => { const x = Math.abs(P.getX(v)), y = P.getY(v); return x < S.cuff - m && y > S.hem + (HD ? S.hood.tuck : m) && (HD ? !HD[v] : (S.line && y < rim(S, P.getZ(v)) - 1.5 * m) || (!(S.line && S.line[5]) && Math.hypot(x / (0.084 * S.k), Math.max(0, S.neck + 0.035 * S.k - y) / (0.1 * S.k)) - 1) * 0.084 * S.k > m); };
  if (HD) { const a = lod.l2[0], e = a + lod.l2[1]; let u = a; for (let i = a; i < e; i += 3) if (deep(A[i]) && deep(A[i + 1]) && deep(A[i + 2])) { for (let c = 0; c < 3; c++) { const t = A[u + c]; A[u + c] = A[i + c]; A[i + c] = t; } u += 3; } lod.hid2 = u - a; }      // (a hood's outline shows from any distance: never drawn under the shirt)
  let hid = 0; for (let i = 0; i < to; i += 3) if (deep(A[i]) && deep(A[i + 1]) && deep(A[i + 2])) { for (let c = 0; c < 3; c++) { const t = A[hid + c]; A[hid + c] = A[i + c]; A[i + c] = t; } hid += 3; } lod.hid = hid;
  // (and from further off than the whole pitch, where 3 cm is less than a dot of the screen: every point to the nearest of a few over the same bone and the same bit of their picture, and nothing under the shirt. The opening sees all twelve from 60 metres)
  const CELL = 0.03 * S.k, uv = g.attributes.uv; let rep = new Map(), own = new Map(), pic = uv; const near = (v) => { let r = own.get(v); if (r === undefined) { let b = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(v, j) > sw.getComponent(v, b)) b = j; const q = (x) => Math.round(x / CELL) + 256, key = ((q(P.getX(v)) * 512 + q(P.getY(v))) * 512 + q(P.getZ(v))) * 256 + si.getComponent(v, b) + '/' + (pic ? Math.round(uv.getX(v) * 24) * 64 + Math.round(uv.getY(v) * 24) : 0); r = rep.get(key); if (r === undefined) rep.set(key, r = v); own.set(v, r); } return r; };
  const few = (from, n, skip) => { rep = new Map(); own = new Map(); pic = skip ? uv : null; const o = [], had = new Set(); for (let i = from; i < from + n; i += 3) { if (skip && deep(A[i]) && deep(A[i + 1]) && deep(A[i + 2])) continue; const a = near(A[i]), b = near(A[i + 1]), c = near(A[i + 2]); if (a === b || b === c || a === c) continue; const m = Math.min(a, b, c), k = m === a ? a + ',' + b + ',' + c : m === b ? b + ',' + c + ',' + a : c + ',' + a + ',' + b; if (had.has(k)) continue; had.add(k); o.push(a, b, c); } return o; };
  const fb = few(0, to, false), fl = few(lod.l2[0], lod.l2[1], true), all = new A.constructor(A.length + fl.length + fb.length); all.set(A); all.set(fl, A.length); all.set(fb, A.length + fl.length); lod.all = all; lod.l3 = [A.length, fl.length]; lod.bib3 = [A.length + fl.length, fb.length];
  // (close up as well: their whole body's list, the same triangles in another order with those first, so it needs no second list)
  const I = g.index, B2 = I && I.array; if (!B2 || !B2.length || g.groups.length || I.under !== undefined) return; const D = new Uint8Array(P.count); let u = 0; for (let i = 0; i < B2.length; i += 3) { let k = 0; for (let c = 0; c < 3; c++) { const v = B2[i + c]; if (!D[v]) D[v] = deep(v) ? 2 : 1; if (D[v] === 2) k++; else break; } if (k < 3) continue; for (let c = 0; c < 3; c++) { const t = B2[u + c]; B2[u + c] = B2[i + c]; B2[i + c] = t; } u += 3; }
  I.under = u; I.needsUpdate = true; }

// A HOODIE CAN'T BE PAINTED INTO A FOOTBALL SHIRT (owner, 2027-01-02: a plain round neck with their own above it, straight shoulders, even cloth, a straight hem). Their head's a piece of its own, so what isn't it is hood;
// none of the hoodie is drawn, and they've a whole shirt of their own instead (wholeShirt), with a neck in it (neckOf). Once a person, and only if they're playing
function unhood(rag, lod, S) {
  if (lod.hoodie) return lod.hoodie; const g = rag.qlod ? rag.qlod.base : rag.mesh.geometry, P = g.attributes.position, I = g.index.array, N = P.count, hy = S.hy, par = new Int32Array(N).fill(-1), at = new Map(), low = hy - 0.45, find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  const join = (v) => { if (par[v] >= 0) return; const q = ((Math.round(P.getX(v) * 4000) + 8192) * 16384 + Math.round(P.getY(v) * 4000)) * 16384 + Math.round(P.getZ(v) * 4000) + 8192, o = at.get(q); if (o === undefined) { at.set(q, v); par[v] = v; } else par[v] = o; };
  for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2]; if (P.getY(a) < low || P.getY(b) < low || P.getY(c) < low || Math.abs(P.getX(a)) > 0.3) continue; join(a); join(b); join(c); const q = find(a); par[find(b)] = q; par[find(c)] = find(a); }
  const top = new Map(), head = new Uint8Array(N); for (let v = 0; v < N; v++) if (par[v] >= 0) { const q = find(v); top.set(q, Math.max(top.get(q) || 0, P.getY(v))); } for (let v = 0; v < N; v++) if (par[v] >= 0 && top.get(find(v)) > hy + 0.14) head[v] = 1;
  const B = rag.mesh.skeleton.bones, M = new THREE.Matrix4(), bone = (n) => { const i = B.findIndex(b => b.name === n); return [i, i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(M.copy(rag.mesh.skeleton.boneInverses[i]).invert())]; }, set = (I2, W2, v, o) => { for (let j = 0; j < 4; j++) { const q = o[j] || [0, 0]; I2.setComponent(v, j, q[0]); W2.setComponent(v, j, q[1]); } };
  return (lod.hoodie = { head, bone, set, neck: neckOf(g, S, head, () => [[bone('chest')[0], 1]], set) }); }
// (there's nothing under it but the end of a beard, or a neck nobody was meant to see: so: a tube from the collar up into the back of their head, in their own skin, off the side of their neck in their own picture, so it's lit and coloured as they are)
function neckOf(g, S, head, like, set) {
  const H = S.hood, P = g.attributes.position, hy = S.hy, R = 24, L = 7, n = (R + 1) * L, o = new THREE.BufferGeometry(), put = {}; for (const k in g.attributes) { const a = g.attributes[k]; put[k] = new THREE.BufferAttribute(new a.array.constructor(n * a.itemSize), a.itemSize, a.normalized); o.setAttribute(k, put[k]); }
  let skin = -1, m = 9; const up = []; for (let v = 0; v < P.count; v++) { if (!head[v]) continue; const x = P.getX(v), y = P.getY(v) - hy, z = P.getZ(v); if (y < 0.13 && z < 0.06) up.push(v); const d = Math.hypot(Math.abs(x) - H.skin[0], y - H.skin[1], z - H.skin[2]); if (d < m) { m = d; skin = v; } }
  const ix = []; for (let l = 0; l < L; l++) for (let i = 0; i <= R; i++) { const v = l * (R + 1) + i, w = i / R * 2 * Math.PI, e = l / (L - 1), x = Math.sin(w) * H.rx * (H.cap ? 0.985 : 0.96 - 0.1 * e), z = H.z - (H.cap ? 0 : 0.006) * e + Math.cos(w) * H.rz * (H.cap ? 0.985 : 0.96), y = hy - 0.1 + e * 0.21 - Math.max(0, Math.cos(w)) * 0.1 * e; for (const k in put) for (let j = 0; j < put[k].itemSize; j++) put[k].setComponent(v, j, g.attributes[k].getComponent(skin, j));
    put.position.setXYZ(v, x, y, z); put.normal.setXYZ(v, Math.sin(w), 0, Math.cos(w)); let b = -1; if (e > 0.5) { let q = 9; for (const u of up) { const d = Math.hypot(P.getX(u) - x, P.getY(u) - y, P.getZ(u) - z); if (d < q) { q = d; b = u; } } } set(put.skinIndex, put.skinWeight, v, b < 0 ? like(x, y, z) : [0, 1, 2, 3].map(j => [g.attributes.skinIndex.getComponent(b, j), g.attributes.skinWeight.getComponent(b, j)]));
    if (l < L - 1 && i < R) ix.push(v, v + 1, v + R + 1, v + 1, v + R + 2, v + R + 1); }
  o.setIndex(ix); return o; }

// A SHIRT OVER A JACKET HANGS STRAIGHT FROM ONE THING TO THE NEXT: it doesn't go in between an open front's two edges or round a pocket. Who's in something with a shape of its own (DRAPE), how far each point of the trunk goes out
// to lie on a cloth drawn tight round all of it at that height: level by level, as far as anything goes each way (h), then the nearest of those to where the point is. Two numbers a point, once a person
const DRAPE = new Set(['tommy', 'harry', 'aidan', 'oliver', 'ian', 'ben', 'joe']), WAYS = 48, OUT = 0.12, st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function drape(g, lod, S) {
  if (lod.out) return lod.out; const P = g.attributes.position, A = lod.all, n = lod.bib[1], k = S.k, STEP = 0.025 * k, lo = S.hem - 0.1 * k, N = Math.ceil((S.neck + 0.1 * k - lo) / STEP) + 1, h = new Float32Array(N * WAYS).fill(-1), c = [], sn = [], O = new Int16Array(P.count * 2), had = new Uint8Array(P.count), arm = (x, y) => st(S.sx * 0.55, S.sx * 0.95, Math.abs(x)) * st(-0.24, -0.08, (y - S.sy) / k);
  for (let w = 0; w < WAYS; w++) { c.push(Math.cos(w / WAYS * 2 * Math.PI)); sn.push(Math.sin(w / WAYS * 2 * Math.PI)); }
  for (let i = 0; i < n; i++) { const v = A[i]; if (had[v]) continue; had[v] = 1; const x = P.getX(v), y = P.getY(v), z = P.getZ(v) - S.zc; if (arm(x, y) > 0.15 || y < S.hem - 0.01) continue; const r = Math.round((y - lo) / STEP); if (r < 0 || r >= N) continue; for (let w = 0; w < WAYS; w++) { const d = x * c[w] + z * sn[w], j = r * WAYS + w; if (d > h[j]) h[j] = d; } }
  // (no level's empty, and each is eased into the ones above and below it)
  const get = (r, w) => { for (let q = 0; q < N; q++) { if (r - q >= 0 && h[(r - q) * WAYS + w] > 0) return h[(r - q) * WAYS + w]; if (r + q < N && h[(r + q) * WAYS + w] > 0) return h[(r + q) * WAYS + w]; } return 0; }, H2 = new Float32Array(h.length); for (let r = 0; r < N; r++) for (let w = 0; w < WAYS; w++) { let m = 0, t = 0; for (let q = -2; q <= 2; q++) { const e = [1, 2, 3, 2, 1][q + 2]; m += e * get(Math.min(N - 1, Math.max(0, r + q)), w); t += e; } H2[r * WAYS + w] = m / t; }
  if (S.hood) { lod.hoodie.shirt = wholeShirt(g, lod, S, (y, w) => { const f = Math.min(N - 1.001, Math.max(0, (y - lo) / STEP)), q = f | 0; let to = 9; for (let j = 0; j < WAYS; j++) { const d = Math.cos((w - j) / WAYS * 2 * Math.PI); if (d > 0.2) to = Math.min(to, (H2[q * WAYS + j] * (1 - f + q) + H2[(q + 1) * WAYS + j] * (f - q)) / d); } return to; }); return (lod.out = O); }
  for (let v = 0; v < P.count; v++) { if (!had[v]) continue; const x = P.getX(v), y = P.getY(v), z = P.getZ(v) - S.zc, w0 = (1 - arm(x, y)) * (1 - st(S.sy + 0.04 * k, S.neck, y)), R = Math.hypot(x, z); if (w0 <= 0 || R < 1e-3) continue; const f = Math.min(N - 1.001, Math.max(0, (y - lo) / STEP)), r0 = f | 0, e = f - r0; let to = 9;
    for (let w = 0; w < WAYS; w++) { const q = (x * c[w] + z * sn[w]) / R; if (q > 0.2) to = Math.min(to, (H2[r0 * WAYS + w] * (1 - e) + H2[(r0 + 1) * WAYS + w] * e) / q); } const d = Math.min(OUT, Math.max(0, to - R)) * w0 / OUT * 32767; O[v * 2] = Math.round(x / R * d); O[v * 2 + 1] = Math.round(z / R * d); }
  return (lod.out = O); }
// (the trunk, as far out as what they've on at each height, from the hem up and in over the shoulders to the collar; then a sleeve for each arm, round all of it, its end tucked in under the shoulder. It goes with the plain bones:
// the small ones next to their skin move for a jacket's every fold. The trunk and a sleeve are moved by the same sum wherever they meet, so they never come apart)
function wholeShirt(g, lod, S, wide) {
  const H = S.hood, P = g.attributes.position, { bone, set } = lod.hoodie, k = S.k, R = WAYS, UP = 24, IN = 12, L = UP + IN, pos = [], ix = [], SX = S.sx, over = S.sy - 0.05 * k, mix = (a, b, t) => a + (b - a) * t;
  // (an arm at each step along it: its middle and how far it goes, up and down and back and front)
  const XS = 44, x0 = SX * 0.62, x1 = S.cuff + 0.012, from = SX * 1.5, ring = []; for (let l = 0; l < XS; l++) ring.push([9, -9, 9, -9]); 
  for (let v = 0; v < P.count; v++) { const x = Math.abs(P.getX(v)); if (x < from || x > S.cuff + 0.01) continue; const l = Math.round((x - x0) / (x1 - x0) * (XS - 1)), y = P.getY(v), z = P.getZ(v); if (Math.abs(y - S.sy) > 0.16 * k) continue; for (const j of [l, l - 1, l + 1]) { const q = ring[j]; if (q) { q[0] = Math.min(q[0], y); q[1] = Math.max(q[1], y); q[2] = Math.min(q[2], z); q[3] = Math.max(q[3], z); } } }
  let f0 = ring.findIndex(q => q[1] > 0), last = ring[f0]; for (let l = f0; l >= 0; l--) ring[l] = last; for (let l = f0; l < XS; l++) if (ring[l][1] > 0) last = ring[l]; else ring[l] = last;
  const arm = (x) => { const f = (x - x0) / (x1 - x0) * (XS - 1), o = [0, 0, 0, 0]; let t = 0; for (let e = -5; e <= 5; e++) { const q = ring[Math.max(0, Math.min(XS - 1, Math.round(f) + e))], w = 6 - Math.abs(e); t += w; for (let j = 0; j < 4; j++) o[j] += q[j] * w; } return o.map(q => q / t); }, sh = arm(from), tip = sh[1];
  // the line from the collar to the sleeve, straight
  const collar = (c, s) => S.hy + H.b + (H.f - H.b) * ((s + 1) / 2), roof = (x, y1, xc) => mix(y1, tip, Math.max(0, Math.min(1, (Math.abs(x) - xc) / Math.max(0.01, SX * 1.05 - xc))));
  for (let l = 0; l < L; l++) for (let i = 0; i <= R; i++) { const a = i / R * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), at = (y) => { const q = wide(y, i % R) / (1 + Math.max(0, wide(y, 0) / (SX * (H.wide || 9)) - 1) * c * c) + 0.018 * (1 - st(0, 0.22, y - S.hem)), t = st(-0.4, -0.13, (y - S.sy) / k), deep = wide(y, s > 0 ? R / 4 : R * 3 / 4); return [mix(c * q, SX * 1.02 * Math.sign(c) * Math.abs(c) ** 0.75, t), mix(s * q, deep * Math.sign(s) * Math.abs(s) ** 0.75, t) + S.zc]; };
    if (l < UP) { const y = S.hem - 0.004 + (over - S.hem) * l / (UP - 1), q = at(y); pos.push(q[0], y, q[1]); }
    else { const e = (l - UP + 1) / IN, q = at(over), m = 1 / Math.hypot(q[0] / H.rx, (q[1] - H.z) / H.rz), xc = q[0] * m, zc = H.z + (q[1] - H.z) * m, yc = collar(q[0] * m / H.rx, (q[1] - H.z) * m / H.rz), x = mix(q[0], xc, e), z = mix(q[1], zc, e), u = over + (yc - over) * (1 - (1 - e) ** (2 + 1.6 * c * c)) ** (1 / (2 + 1.6 * c * c)); pos.push(x, Math.min(u, roof(x, yc, Math.abs(xc)) + 0.004), z); }
    const v = l * (R + 1) + i; if (l < L - 1 && i < R) ix.push(v, v + R + 1, v + 1, v + 1, v + R + 1, v + R + 2); }
  const trunk = pos.length / 3, AW = 24; for (const sd of [1, -1]) { const b = pos.length / 3; for (let l = 0; l < XS; l++) { const x = mix(x0, x1, l / (XS - 1)), q = x < from ? sh : arm(x), t = st(SX * 1.05, x0, x), cy = (q[0] + q[1]) / 2, cz = (q[2] + q[3]) / 2, ry = (q[1] - q[0]) / 2 * (1 - 0.3 * t) + 0.003, rz = (q[3] - q[2]) / 2 * (1 - 0.2 * t) + 0.003; for (let w = 0; w <= AW; w++) { const a = w / AW * 2 * Math.PI, v = b + l * (AW + 1) + w; pos.push(sd * x, cy + Math.cos(a) * ry, cz + Math.sin(a) * rz); if (l < XS - 1 && w < AW) { const d = [v, v + 1, v + AW + 1, v + 1, v + AW + 2, v + AW + 1]; ix.push(...(sd > 0 ? d : d.reverse())); } } } }
  // the bones: up the middle by height, and out along an arm by how far out
  const up = ['hips', 'spine_01', 'spine_02', 'chest'].map(bone).filter(q => q[1]), arms = ['l', 'r'].map(c => ['upperarm_twist_', 'upperarm_', 'forearm_twist_', 'forearm_'].map(q => bone(q + c)).filter(q => q[1])).sort((a, b) => b[0][1].x - a[0][1].x);
  const c = pos.length / 3, BI = new THREE.BufferAttribute(new Uint16Array(c * 4), 4), BW = new THREE.BufferAttribute(new Float32Array(c * 4), 4);
  for (let v = 0; v < c; v++) { const x = Math.abs(pos[v * 3]), y = pos[v * 3 + 1], T = arms[pos[v * 3] > 0 ? 0 : 1], w = new Map(), put = (b, e) => { if (e > 1e-3) w.set(b, (w.get(b) || 0) + e); };
    const out = st(SX * 0.7, SX * 1.4, x) * (v < trunk ? st(-0.14, 0, (y - S.sy) / k) : 1); let m = 1 - out; for (let j = up.length - 1; j >= 0; j--) { const e = j ? st(-0.14, 0.08, y - up[j][1].y) * m : m; put(up[j][0], e); m -= e; }
    m = out; for (let j = T.length - 1; j >= 0; j--) { const e = j ? st(-0.045, 0.045, x - Math.abs(T[j][1].x)) * m : m; put(T[j][0], e); m -= e; }
    const o = [...w].sort((i, j) => j[1] - i[1]).slice(0, 4), t = o.reduce((i, j) => i + j[1], 0); set(BI, BW, v, o.map(q => [q[0], q[1] / t])); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('skinIndex', BI); o.setAttribute('skinWeight', BW); o.setAttribute('aOut', new THREE.BufferAttribute(new Int16Array(c * 2), 2, true)); o.setIndex(ix); o.computeVertexNormals();
  // (the first and the last point of each ring are the same one: one light on both)
  const Nn = o.attributes.normal, seam = (a, b) => { const q = new THREE.Vector3(Nn.getX(a) + Nn.getX(b), Nn.getY(a) + Nn.getY(b), Nn.getZ(a) + Nn.getZ(b)).normalize(); Nn.setXYZ(a, q.x, q.y, q.z); Nn.setXYZ(b, q.x, q.y, q.z); }; for (let l = 0; l < L; l++) seam(l * (R + 1), l * (R + 1) + R); for (let l = 0; l < XS * 2; l++) seam(trunk + l * (AW + 1), trunk + l * (AW + 1) + AW);
  return o; }

// ---- the shirt's look: the game's plain cloth, cut to shape. (transparent, and before anything else that is: only the last pixel of its edges, so they're soft against the skin)
// the one picture: five to a row, a side to a row (name, then number, in the kit's own colours), and the two badges underneath
const W = 512, H = 352, CW = 102, CH = 92, BG = 68;
// It's only just out from what they've on (uPush: the trunk, the shoulders and sleeves), so it's their own shape and not a padded one. What keeps their own clothes from coming through is
// that it's DRAWN a little nearer than it is (PULL metres, along the line you're looking down): that changes which of the two is seen, never the outline.
// bibDir: straight out from the middle of the trunk or of the arm. The push goes that way more than along the skin (where a garment's pieces meet their skins face different ways, and the
// shirt came apart in little gaps along every seam), and the light on it is mostly that way too: what's raised on their own top, a pocket or some lettering, isn't on this one
const PULL = 0.024, VTX = `attribute vec2 aOut; uniform vec4 uBib; uniform vec4 uZ; uniform vec4 uPush; varying vec3 vBib;
float bibArm(vec3 p) { return smoothstep(uBib.x * 0.6, uBib.x * 1.05, abs(p.x)) * smoothstep(-0.16, -0.06, (p.y - uBib.y) / uZ.y); }
vec3 bibDir(vec3 p, float a) { return normalize(p - mix(vec3(p.x * 0.4, min(p.y, uBib.y - 0.09 * uZ.y), uZ.x), vec3(p.x, uBib.y, uPush.z), a) + 1e-5); }\n`, FRG = `uniform vec4 uBib; uniform vec4 uZ; uniform vec3 uMain; uniform vec3 uSec; uniform vec3 uTrim; uniform float uPat; uniform sampler2D uArt; uniform vec3 uNk; uniform vec4 uNl; varying vec3 vBib;
float bibEdge(vec3 p) {
  float k = uZ.y, x = abs(p.x); vec2 n = vec2(x / (0.084 * k), max(0.0, uBib.z + 0.035 * k - p.y) / (mix(0.07, 0.1, smoothstep(-0.05, 0.05, (p.z - uZ.x) / k)) * k));
  float e = (length(n) - 1.0) * 0.084 * k; if (uNk.z > 0.0 && uNl.z < 0.5) { float l = max(uNl.w - p.y, min(uNk.z - p.y, min((uNk.x + uNk.y * p.z - p.y) / length(vec2(1.0, uNk.y)), (uNl.x + uNl.y * p.z - p.y) / length(vec2(1.0, uNl.y))))); e = uNl.w > 0.0 ? l : max(e, l); }
  if (uNl.z > 0.0) e = max((length(vec2(p.x / uNk.x, (p.z - uNk.z) / uNk.y)) - 1.0) * uNk.x, uBib.y - 0.06 - p.y);
  return min(min(e, p.y - uBib.w), uZ.w - x);
}
// how much of the second colour there is here: u across them and v down from the shoulder, as if they were all 1.68 m
float bibPat(vec2 u, float arm) {
  float d = -1.0; bool body = arm < 0.0;
  if (uPat < 0.5) return 0.0;
  if (uPat < 1.5) d = body ? abs(fract(u.x / 0.13 + 0.5) - 0.5) * 0.13 - 0.0325 : -1.0;
  else if (uPat < 2.5) d = abs(fract((body ? u.y : arm + 0.065) / 0.15 + 0.5) - 0.5) * 0.15 - 0.0375;
  else if (uPat < 3.5) d = u.x;
  else if (uPat < 4.5) d = body ? 0.052 - abs((u.x * 0.8 - u.y * 0.6) - 0.14) : -1.0;
  else if (uPat < 5.5) { vec2 c = (abs(fract(u / 0.15 + 0.25) - 0.5) - 0.25) * 0.15; d = body ? min(abs(c.x), abs(c.y)) * sign(c.x * c.y) : -1.0; }
  else if (uPat < 6.5) d = body ? 0.055 - abs(u.y + 0.225) : -1.0;
  else d = abs(u.x) - (0.02 - u.y) * 0.32 - uBib.x / uZ.y * 0.72;
  vec2 w = fwidth(u); float f = max(w.x, w.y) * 0.7 + 1e-4;      // (how big a dot is, from the shirt and not from d: d jumps where the sleeve's sewn on, and that came out as a dotted line down the armhole)
  return f > 0.05 ? 0.5 : smoothstep(-f, f, d);
}\n`;
const cell = (side, role) => { const n = side * SIDE + role; return [n % 5 * CW / W, 1 - (Math.floor(n / 5) + 1) * CH / H, CW / W, CH / H]; };      // (five to a row, so everybody's number is as sharp as it was)
function shirtMat(art, U, side, shape, role) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, forceSinglePass: true }), at = cell(side, role), k = shape.k, u = { uPush: { value: new THREE.Vector4(0.005 * k, 0.0025 * k, shape.za, shape.open) }, uBib: { value: new THREE.Vector4(shape.sx, shape.sy, shape.neck, shape.hem) }, uZ: { value: new THREE.Vector4(shape.zc, k, shape.pull, shape.cuff) }, uBack: { value: new THREE.Vector4(...at) }, uBadge: { value: new THREE.Vector4(side * BG / W, 0, BG / W, BG / H) }, uArt: { value: art }, uNk: { value: new THREE.Vector3(...(shape.hood ? [shape.hood.rx, shape.hood.rz, shape.hood.z] : shape.line || [0, 0, 0]).slice(0, 3)) }, uNl: { value: new THREE.Vector4(...(shape.line || [0, 0, 0, 0, 0]).slice(3, 5), shape.hood ? 1 : 0, shape.line ? shape.line[5] : 0) }, ...U };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = VTX + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nfloat bA = bibArm(position); vec3 bP = position + vec3(aOut.x, 0.0, aOut.y) * ${OUT}; vec3 bD = bibDir(bP, bA); objectNormal = normalize(mix(objectNormal, bD, mix(uPush.w > 0.0 ? 0.92 : 0.62, 0.45, bA)));`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBib = bP; transformed = bP + mix(bD, normal, uPush.w) * mix(uPush.x, uPush.y, bA);')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = projectionMatrix * vec4(mvPosition.xyz * (1.0 - uZ.z / max(0.2, length(mvPosition.xyz))), 1.0); gl_Position.z = q.z / q.w * gl_Position.w; }');
    s.fragmentShader = 'uniform vec4 uBack; uniform vec4 uBadge;\n' + FRG + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <color_fragment>', `#include <color_fragment>
  float bE = bibEdge(vBib), bk = uZ.y, bS = clamp(bE / max(1e-5, fwidth(bE)) + 0.5, 0.0, 1.0); if (bS <= 0.0) discard; vec2 bu = vec2(vBib.x, vBib.y - uBib.y) / bk; diffuseColor.rgb = mix(uMain, uSec, bibPat(bu, bu.y > -0.14 ? (abs(vBib.x) - uBib.x * 1.02) / bk : -1.0));
  float bT = smoothstep(0.014, 0.018, vBib.y - uBib.w < bE + 1e-4 ? 1.0 : bE); diffuseColor.rgb = mix(uTrim, diffuseColor.rgb, bT); diffuseColor.a = bS;
  bool bB = vBib.z < uZ.x; vec4 bA = bB ? uBack : uBadge; vec2 bq = (bB ? vec2(-bu.x / 0.32, (bu.y + 0.145) / 0.29) : vec2(bu.x - 0.085, bu.y + 0.115) / 0.088) + 0.5, bI = step(vec2(0.0), bq) * step(bq, vec2(1.0));
  vec4 bt = texture2D(uArt, bA.xy + bq * bA.zw) * bI.x * bI.y; diffuseColor.rgb = diffuseColor.rgb * (1.0 - bt.a) + bt.rgb;`); };
  m.customProgramCacheKey = () => 'fivesbib'; return m;
}

// what takes longest of a hoodie's shirt, a step each, before dress() (which makes whatever isn't made yet)
const fit = (g, lod) => lod && lod.n === g.attributes.position.count && lod.base === g.index.count && lod.sig === signOf(g);
export const cutSteps = (rag, lod) => { const S = bibShape(rag), g = rag.qlod ? rag.qlod.base : rag.mesh.geometry; return S.hood && fit(g, lod) ? [() => unhood(rag, lod, S), () => drape(g, lod, S)] : []; };
export class Kit {
  // (kits: the two sides', js/fives/teamkit.js; names: ten, what's over each number)
  constructor(kits = BIBS, names = null) { this.tex = null; this.on = []; this.U = [0, 1, 2, 3].map(() => ({ uMain: { value: new THREE.Color() }, uSec: { value: new THREE.Color() }, uTrim: { value: new THREE.Color() }, uPat: { value: 0 } })); this.said = ''; this.look(kits, names); }
  // what they're all wearing: colours, and the one picture drawn again if anything on it's changed. Shirts that are on already change with it
  look(kits, names) {
    this.kits = kits; this.gk = keepers(...kits); this.names = names || this.names || []; kits.concat(this.gk).forEach((k, s) => { const u = this.U[s]; u.uMain.value.set(COLS[k.c[0]][1]); u.uSec.value.set(COLS[k.c[1]][1]); u.uTrim.value.set(COLS[k.c[2]][1]); u.uPat.value = k.p; }); if (this.tex) this.paint(); }
  paint() {
    const said = JSON.stringify([this.kits, this.names]); if (said === this.said) return; this.said = said; const c = this.tex.image, g = c.getContext('2d'), F = '"Arial Black", Impact, Arial, sans-serif'; g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    this.kits.forEach((k, s) => { let q = ink(this.gk[s]);      /* (the first's the keeper's) */ const put = (t, z, x, y, w, e) => { g.font = `900 ${z}px ${F}`; g.lineWidth = e; g.strokeStyle = q.line; g.strokeText(t, x, y, w); g.fillStyle = q.fill; g.fillText(t, x, y, w); };
      for (let r = 0; r < SIDE; r++) { const i = s * SIDE + r, x = i % 5 * CW + CW / 2, y = Math.floor(i / 5) * CH, n = String(this.names[s * SIDE + r] || ''); if (n) put(n, n.length > 8 ? 15 : 18, x, y + 14, CW - 8, q.wide ? 5 : 3.5); put(String(NUM[r]), 60, x, y + 56, CW - 16, q.wide ? 7 : 4.5); q = ink(k); }
      drawBadge(g, k, s * BG + 2, H - BG + 2, BG - 4); }); this.tex.needsUpdate = true; }
  // (js/memory.js can't see it's in use: only our own shader has it)
  art() { if (this.tex) return this.tex; const c = document.createElement('canvas'); c.width = W; c.height = H; const t = this.tex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; t.userData.keep = true; this.said = ''; this.paint(); return t; }
  // one body: its lists and (side 0 or 1; -1: none, the crowd) its shirt. Nothing here takes long: a list handed over, a material
  dress(rag, lod, side, role) {
    // (own: a phone set to MEDIUM or LOW has the game's lighter bodies already, js/quality.js: those are left to it. The shirt goes on all the same)
    const q = rag.qlod, g = q ? q.base : rag.mesh.geometry, own = !!(q && q.levels && q.levels.some(l => typeof l.kind === 'number')), fits = fit(g, lod);
    const K = { rag, geo: g, index: g.index, lod, lv: 0, skip: 0, fits: !!fits && !own, bib: null }; this.on.push(K); if (!fits) { console.warn('fives: no lighter body for', rag.qlodId || rag.modelKey, '(tools/fives/lods.mjs)'); return K; }
    const S = bibShape(rag); if (side >= 0) sleeves(rag, lod, S); K.J = new THREE.BufferAttribute(lod.all, 1);
    // (always a shape of its own over the same points: it's what holds the lists on the chip, and lets go of them: drop())
    const b = K.bg = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'skinIndex', 'skinWeight']) b.setAttribute(n, g.attributes[n]); b.setIndex(K.J); b.setDrawRange(lod.bib[0], lod.bib[1]);
    if (side >= 0 && lod.hoodie) drape(g, lod, S); else if (side >= 0 && DRAPE.has(String(rag.qlodId || rag.modelKey).replace(/_body$/, ''))) b.setAttribute('aOut', new THREE.BufferAttribute(drape(g, lod, S), 2, true));
    if (side >= 0) { const m = new THREE.SkinnedMesh(lod.hoodie ? lod.hoodie.shirt : b, shirtMat(this.art(), this.U[role ? side : side + 2], side, S, role)); m.bindMode = rag.mesh.bindMode; m.bind(rag.mesh.skeleton, rag.mesh.bindMatrix); m.frustumCulled = false; m.raycast = () => {}; m.name = 'fives bib'; m.renderOrder = -1; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); rag.mesh.parent.add(m); K.bib = m; K.more = []; if (lod.hoodie) { const q = new THREE.SkinnedMesh(lod.hoodie.neck, rag.mesh.material); q.bindMode = m.bindMode; q.bind(rag.mesh.skeleton, rag.mesh.bindMatrix); q.frustumCulled = false; q.raycast = () => {}; q.name = 'fives neck'; q.boundingSphere = m.boundingSphere; rag.mesh.parent.add(q); K.more.push(q); } K.skip = lod.hid || 0; rag._skinN = -1; if (K.fits && K.index.under) g.setDrawRange(K.index.under, Infinity); }
    return K;
  }
  // 0: as they are, 1: across the pitch, 2: at the fence, 3: from well outside it
  level(K, i) { if (!K || !K.fits || K.lv === i) return; K.lv = i; const g = K.geo; if (!i) { const u = K.bib && K.index.under || 0; g.setIndex(K.index); g.setDrawRange(u, Infinity); } else { const r = i === 1 ? K.lod.l1 : i === 3 && K.lod.l3 || K.lod.l2; g.setIndex(K.J); const q = i === 1 ? K.skip : i === 2 && K.bib && K.lod.hid2 || 0; g.setDrawRange(r[0] + q, r[1] - q); } const f = i === 3 && K.lod.bib3 || K.lod.bib; K.bg.setDrawRange(f[0], f[1]); }
  dispose() {
    for (const K of this.on) { this.level(K, 0); if (K.fits) K.geo.setDrawRange(0, Infinity); if (K.bib) { if (K.bib.geometry !== K.bg) K.bib.geometry.dispose(); K.bib.removeFromParent(); K.bib.material.dispose(); K.rag._skinN = -1; } for (const q of K.more || []) { q.removeFromParent(); q.geometry.dispose(); } if (K.bg) { for (const n of Object.keys(K.bg.attributes)) K.bg.deleteAttribute(n); K.bg.dispose(); } }      // (the points are the body's own: taken off first, or they'd go with it)
    this.on.length = 0; if (this.tex) { this.tex.dispose(); this.tex = null; }
  }
}
