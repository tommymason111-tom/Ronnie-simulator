// Geometry helpers. Lots of coloured primitives get merged into ONE mesh with
// vertex colours — that keeps draw calls tiny, which is what keeps the Quest at 72fps.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { letGo } from './letgo.js';
import './fastbounds.js';
import { MODE, track, turnedInto, together } from './levels/standin.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();

// A shape's triangles each with corners of their own (three.js's toNonIndexed), without the UVs that'd only be stripped
function loose(geo) {
  if (Object.keys(geo.morphAttributes).length || Object.values(geo.attributes).some(a => a.isInterleavedBufferAttribute)) return geo.toNonIndexed();
  const g = new THREE.BufferGeometry(), ix = geo.index.array;
  for (const k in geo.attributes) { if (k === 'uv') continue; const a = geo.attributes[k], s = a.itemSize, A = a.array, out = new A.constructor(ix.length * s); for (let i = 0, o = 0; i < ix.length; i++) for (let c = 0, f = ix[i] * s; c < s; c++) out[o++] = A[f + c]; g.setAttribute(k, new THREE.BufferAttribute(out, s, a.normalized)); }
  for (const q of geo.groups) g.addGroup(q.start, q.count, q.materialIndex); return g;
}
// Prepare a primitive: transform it, paint it one colour, strip UVs.
export function part(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
  if (geo.isStandIn) return geo.index ? geo.painted(color) : geo.paint(color);      // (a place that's saved ready made: standin.js)
  const noted = MODE.on === 1 && geo.n && geo.index, g = geo.index ? loose(geo) : geo; if (noted) track(g);
  g.deleteAttribute('uv');
  _m.compose(_p.set(...pos), _q.setFromEuler(_e.set(...rot)), _s.set(...scl));
  g.applyMatrix4(_m);
  _c.r = _c.g = _c.b = 1; const { r, g: gr, b } = _c.set(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < arr.length; i += 3) { arr[i] = r; arr[i + 1] = gr; arr[i + 2] = b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

// A shape's numbers as one plain list, to be read straight out in a long loop (asked for one at a time through getX and the like,
// each was a throwaway of its own: hundreds of MB as the people load). Its own list where it's held plainly, else a copy
export function numbers(a) {
  if (a.array && !a.isInterleavedBufferAttribute && !a.normalized) return a.array;
  const s = a.itemSize, out = new Float64Array(a.count * s); for (let i = 0; i < a.count; i++) for (let c = 0; c < s; c++) out[i * s + c] = a.getComponent(i, c); return out;
}

export function merge(parts) {
  return together(parts, () => { const g = mergeGeometries(parts, false); parts.forEach(p => p.dispose()); g.computeBoundingSphere(); return g; });
}

// Shared vertex-coloured materials.
export const vcLambert = new THREE.MeshLambertMaterial({ vertexColors: true });
export const vcPhong = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 40, specular: 0x333333 });

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, seg = 16) => new THREE.CylinderGeometry(rt, rb, h, seg);
export const sph = (r, ws = 12, hs = 8) => new THREE.SphereGeometry(r, ws, hs);

// POINTS AT ONE PLACE ARE ONE POINT (to a Qth of a metre): `one` is each point's place by number (the first place met is 0, and so
// on), `many` how many there are. The places are found again in a table of whole numbers (a Map kept every one of its keys and
// entries as a thing of its own, tens of MB as the foods are made). A stretch at a time: weldSome(W, P, Q, from, to)
export const weldOf = (n) => { let size = 8; while (size < n * 2) size <<= 1; return { table: new Int32Array(size), at: new Int32Array(n * 3), one: new Int32Array(n), many: 0 }; };
export function weldSome(W, P, Q, from, to) {
  const { table, at, one } = W, mask = table.length - 1; let many = W.many;
  for (let i = from; i < to; i++) { const x = Math.round(P[i * 3] * Q) | 0, y = Math.round(P[i * 3 + 1] * Q) | 0, z = Math.round(P[i * 3 + 2] * Q) | 0;
    let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca6b) ^ Math.imul(z, 0xc2b2ae35); h = (h ^ (h >>> 15)) & mask;
    for (;;) { const e = table[h] - 1; if (e < 0) { table[h] = many + 1; at[many * 3] = x; at[many * 3 + 1] = y; at[many * 3 + 2] = z; one[i] = many++; break; }
      if (at[e * 3] === x && at[e * 3 + 1] === y && at[e * 3 + 2] === z) { one[i] = e; break; } h = (h + 1) & mask; } }
  W.many = many; return W;
}
export const weld = (P, n, Q) => weldSome(weldOf(n), P, Q, 0, n);
// NO SEE-THROUGH: make a merged shape solid from every side. Its pieces are found again (triangles joined by a shared
// edge). A closed piece facing inwards (drawn inside-out: you'd see through its near side to the inside of its far
// side, and anything inside it, like seeds through the bottom of a bun) is turned the right way out; an open sheet
// (cheese, lettuce, a wrapper, a tube's open end) gets a back, so it isn't invisible from behind. (tests/seethrough)
// (the pieces of a merged shape (its corners listed triangle by triangle, or each once with a list, shareCorners): triangles joined by a shared edge. Each piece: its triangles, whether
// its skin is closed, and its volume (negative: inside-out; about none: a sheet with a back))
export const solidPieces = (g) => { const it = solidPiecesSteps(g); let r = it.next(); while (!r.done) r = it.next(); return r.value; };
// (worked out a slice at a time: it yields whenever late() says the frame's time is up)
export function* solidPiecesSteps(g, late = () => false) {
  const P = numbers(g.attributes.position), n = g.attributes.position.count, ix = g.index ? g.index.array : null, N = ix ? ix.length : n, T = N / 3, W = weldOf(n);
  for (let i = 0; i < n; i += 1024) { if (late()) yield; weldSome(W, P, 1e5, i, Math.min(n, i + 1024)); }
  const one = W.one; let kid = one; if (ix) { kid = new Int32Array(N); for (let i = 0; i < N; i += 16384) { if (late()) yield; for (let j = i, e = Math.min(N, i + 16384); j < e; j++) kid[j] = one[ix[j]]; } }
  // (triangles that share an edge are one piece. E: each edge by its lower point's list: the point at its other end, the first triangle on it, and whether an odd number are)
  const par = new Int32Array(T), comp = new Int32Array(T).fill(-1), E = { first: new Int32Array(W.many).fill(-1), next: new Int32Array(N), to: new Int32Array(N), t: new Int32Array(N), odd: new Uint8Array(N), many: 0 };
  for (let t = 0; t < T; t++) par[t] = t; for (let t = 0; t < T; t += 512) { if (late()) yield; joinSome(kid, par, comp, E, t, Math.min(T, t + 512)); }
  const pieces = new Map(); for (let t = 0; t < T; t++) { if (!(t & 1023) && late()) yield; if (comp[t] >= 0) { const r = comp[t] = root(par, t); let c = pieces.get(r); if (!c) pieces.set(r, c = { tris: [], open: false, v: 0, va: 0 }); c.tris.push(t); } }
  for (let e = 0; e < E.many; e++) { if (!(e & 2047) && late()) yield; if (E.odd[e]) pieces.get(root(par, E.t[e])).open = true; }
  let w = 0; for (const c of pieces.values()) { if (late()) yield; const O = middle(c.tris, P, ix), m = c.tris.length;
    for (let a = 0; a < m; a += 1024) { w += Math.min(m, a + 1024) - a; if (w > 1023) { w = 0; if (late()) yield; } volume(c, O, P, ix, a, Math.min(m, a + 1024)); }
    c.solid = !c.open && c.v > 0.05 * c.va;
  }
  return { kid, comp, pieces, many: W.many };
}
const root = (par, a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
function joinSome(kid, par, comp, E, from, to) { const { first, next, to: other, t: on, odd } = E;
  for (let t = from; t < to; t++) { const a = kid[t * 3], b = kid[t * 3 + 1], c = kid[t * 3 + 2]; if (a === b || b === c || a === c) continue; comp[t] = t;
    for (let q = 0; q < 3; q++) { const u = q === 0 ? a : q === 1 ? b : c, v = q === 0 ? b : q === 1 ? c : a, lo = u < v ? u : v, hi = u < v ? v : u; let e = first[lo]; while (e >= 0 && other[e] !== hi) e = next[e];
      if (e >= 0) { odd[e] ^= 1; par[root(par, t)] = root(par, on[e]); } else { e = E.many++; other[e] = hi; on[e] = t; odd[e] = 1; next[e] = first[lo]; first[lo] = e; } } }
}
// (the middle of a piece, by its triangles' first corners; and how much is inside it, seen from there: a stretch of its triangles at a time)
function middle(tris, P, ix) { let x = 0, y = 0, z = 0; for (let k = 0; k < tris.length; k++) { const i = (ix ? ix[tris[k] * 3] : tris[k] * 3) * 3; x += P[i]; y += P[i + 1]; z += P[i + 2]; } const s = 1 / tris.length; return [x * s, y * s, z * s]; }
function volume(c, O, P, ix, from, to) { const ox = O[0], oy = O[1], oz = O[2], tris = c.tris; let sum = c.v, all = c.va;
  for (let k = from; k < to; k++) { const t = tris[k] * 3, i = (ix ? ix[t] : t) * 3, j = (ix ? ix[t + 1] : t + 1) * 3, l = (ix ? ix[t + 2] : t + 2) * 3;
    const ax = P[i] - ox, ay = P[i + 1] - oy, az = P[i + 2] - oz, bx = P[j] - ox, by = P[j + 1] - oy, bz = P[j + 2] - oz, cx = P[l] - ox, cy = P[l + 1] - oy, cz = P[l + 2] - oz;
    const v = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx); sum += v; all += Math.abs(v); }
  c.v = sum; c.va = all; }
export const sealSolid = (geo, keepPairs = false) => turnedInto(geo, () => sealed(geo, keepPairs));
const sealed = (geo, keepPairs) => { const it = sealSolidSteps(geo, keepPairs); let r = it.next(); while (!r.done) r = it.next(); return r.value; };
// (worked out a slice at a time, as solidPiecesSteps: a food's far shape was finished off in one go, 21 to 60 ms in the middle of a game. tests/farseal.test.mjs)
export function* sealSolidSteps(geo, keepPairs = false, late = () => false) {
  const g = geo.index ? geo.toNonIndexed() : geo, pos = g.attributes.position, nor = g.attributes.normal;
  const { kid, many, pieces } = yield* solidPiecesSteps(g, late), flip = [], twin = [];
  for (const c of pieces.values()) { const l = c.open || (c.v >= -0.2 * c.va && keepPairs && c.v < 0.05 * c.va) ? twin : c.v < -0.2 * c.va ? flip : null; if (l) for (const t of c.tris) l.push(t); }
  // (keepPairs, for a shape simplified from another (foods.js farSteps): a closed piece too thin to tell inside from out
  // is drawn both sides too.
  // keepPairs: a triangle that already has one back to back with it is two-sided as it is: its twin would sit on its
  // partner and fight it for the same pixels. A triangle's key: its three points by number (the pieces' own weld), the lowest first, the same way round)
  if (keepPairs && twin.length) { const big = many * many * many > 2 ** 52, tk = (a, b, c) => { if (!(a < b && a < c)) { if (b < c) { const x = a; a = b; b = c; c = x; } else { const x = c; c = b; b = a; a = x; } } return big ? a + ',' + b + ',' + c : (a * many + b) * many + c; }, keys = new Set(), T = pos.count / 3;
    for (let t = 0; t < T; t++) { if (!(t & 511) && late()) yield; keys.add(tk(kid[t * 3], kid[t * 3 + 1], kid[t * 3 + 2])); }
    let n = 0; for (let k = 0; k < twin.length; k++) { if (!(k & 511) && late()) yield; const t = twin[k]; if (!keys.has(tk(kid[t * 3], kid[t * 3 + 2], kid[t * 3 + 1]))) twin[n++] = t; } twin.length = n; }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), X = new THREE.Vector3(), O = new THREE.Vector3();
  if (!flip.length && !twin.length) return g;
  const names = Object.keys(g.attributes), swap = (attr, i, j) => { for (let k = 0; k < attr.itemSize; k++) { const a = attr.array[i * attr.itemSize + k]; attr.array[i * attr.itemSize + k] = attr.array[j * attr.itemSize + k]; attr.array[j * attr.itemSize + k] = a; } };
  // (a turned piece's normals follow its faces, unless they already pointed out)
  const faceN = (t) => { A.fromBufferAttribute(pos, t * 3); B.fromBufferAttribute(pos, t * 3 + 1); C.fromBufferAttribute(pos, t * 3 + 2); return X.subVectors(C, B).cross(O.subVectors(A, B)); };
  const face = function* (list) { let s = 0; if (nor) for (let j = 0; j < list.length; j++) { if (!(j & 511) && late()) yield; const t = list[j], f = faceN(t); for (let k = 0; k < 3; k++) s += f.x * nor.getX(t * 3 + k) + f.y * nor.getY(t * 3 + k) + f.z * nor.getZ(t * 3 + k); }
    if (s < 0) for (let j = 0; j < list.length; j++) { if (!(j & 511) && late()) yield; for (let k = 0, i = list[j] * 3; k < 3; k++, i++) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i)); } };
  for (let j = 0; j < flip.length; j++) { if (!(j & 511) && late()) yield; for (const n of names) swap(g.attributes[n], flip[j] * 3, flip[j] * 3 + 2); }
  yield* face(flip);
  if (twin.length) {
    yield* face(twin);
    const n0 = pos.count, out = new THREE.BufferGeometry();
    for (const n of names) { const a = g.attributes[n], s = a.itemSize, arr = new a.array.constructor((n0 + twin.length * 3) * s); arr.set(a.array);
      for (let j = 0; j < twin.length; j++) { if (!(j & 511) && late()) yield; const t = twin[j]; for (let k = 0; k < 3; k++) { const src = (t * 3 + (2 - k)) * s, dst = (n0 + j * 3 + k) * s; for (let q = 0; q < s; q++) arr[dst + q] = n === 'normal' ? -a.array[src + q] : a.array[src + q]; } }
      out.setAttribute(n, new THREE.BufferAttribute(arr, s, a.normalized)); }
    out.boundingBox = yield* boundsSteps(out, late); return out;
  }
  for (const n of names) g.attributes[n].needsUpdate = true;
  yield* boundsSteps(g, late); return g;
}
// (its sphere, set, and its box, given back: the same as three.js works out, a slice at a time)
function* boundsSteps(g, late) {
  const p = g.attributes.position, box = new THREE.Box3(), v = new THREE.Vector3(), c = new THREE.Vector3(); let r2 = 0;
  for (let i = 0; i < p.count; i++) { if (!(i & 2047) && late()) yield; box.expandByPoint(v.fromBufferAttribute(p, i)); } box.getCenter(c);
  for (let i = 0; i < p.count; i++) { if (!(i & 2047) && late()) yield; r2 = Math.max(r2, c.distanceToSquared(v.fromBufferAttribute(p, i))); }
  g.boundingSphere = new THREE.Sphere(c, Math.sqrt(r2)); return box;
}
// EACH CORNER KEPT ONCE (2026-12-23): a shape built triangle by triangle holds most of its corners five or six times over (the pub's 21
// close-up foods: 79MB, 19MB this way). Corners the same to the last bit in every list become one, and a list says which each
// triangle uses: the same triangles in the same order with the same numbers, so the picture can't differ (tests/shapeshare.test.mjs).
// Only for a shape nothing else holds: its old lists are let go of there and then
export function shareCorners(g) {
  const names = Object.keys(g.attributes), A = names.map(k => g.attributes[k]), n = A[0].count;
  if (g.index || n < 6 || Object.keys(g.morphAttributes).length || A.some(a => a.isInterleavedBufferAttribute || a.count !== n || !a.array || a.array.BYTES_PER_ELEMENT !== 4 || a.array.length !== n * a.itemSize)) return g;
  const W = A.map(a => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length)), S = A.map(a => a.itemSize), L = W.length;
  let size = 8; while (size < n * 2) size <<= 1; const table = new Int32Array(size), map = new Uint32Array(n), first = new Uint32Array(n); let u = 0;
  for (let i = 0; i < n; i++) { let h = 0x9e3779b9; for (let k = 0; k < L; k++) { const w = W[k], s = S[k]; for (let o = i * s, e = o + s; o < e; o++) h = Math.imul(h ^ w[o], 0x85ebca6b) ^ (h >>> 15); }
    let q = (h ^ (h >>> 13)) & (size - 1); for (;;) { const e = table[q] - 1; if (e < 0) { table[q] = u + 1; first[u] = i; map[i] = u++; break; }
      const f = first[e]; let same = true; for (let k = 0; k < L && same; k++) { const w = W[k], s = S[k]; for (let c = 0; c < s; c++) if (w[f * s + c] !== w[i * s + c]) { same = false; break; } } if (same) { map[i] = e; break; } q = (q + 1) & (size - 1); } }
  if (u > n * 0.8) return g;      // (hardly any the same: the list would cost more than it saves)
  const old = A.map(a => a.array);
  names.forEach((k, j) => { const a = A[j], s = S[j], v = a.array, d = new v.constructor(u * s); for (let i = 0; i < u; i++) for (let c = 0, f = first[i] * s; c < s; c++) d[i * s + c] = v[f + c]; const b = new THREE.BufferAttribute(d, s, a.normalized); b.name = a.name; b.gpuType = a.gpuType; g.setAttribute(k, b); });
  g.setIndex(new THREE.BufferAttribute(u < 65536 ? Uint16Array.from(map) : map, 1)); g.userData.once = true; letGo(old); return g;      // (once: for whoever counts its corners, fparms.js shapeNums)
}
