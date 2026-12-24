// Geometry helpers. Lots of coloured primitives get merged into ONE mesh with
// vertex colours — that keeps draw calls tiny, which is what keeps the Quest at 72fps.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { letGo } from './letgo.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();

// Prepare a primitive: transform it, paint it one colour, strip UVs.
export function part(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  _m.compose(_p.set(...pos), _q.setFromEuler(_e.set(...rot)), _s.set(...scl));
  g.applyMatrix4(_m);
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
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
  const g = mergeGeometries(parts, false);
  parts.forEach(p => p.dispose());
  g.computeBoundingSphere();
  return g;
}

// Shared vertex-coloured materials.
export const vcLambert = new THREE.MeshLambertMaterial({ vertexColors: true });
export const vcPhong = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 40, specular: 0x333333 });

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, seg = 16) => new THREE.CylinderGeometry(rt, rb, h, seg);
export const sph = (r, ws = 12, hs = 8) => new THREE.SphereGeometry(r, ws, hs);

// NO SEE-THROUGH: make a merged shape solid from every side. Its pieces are found again (triangles joined by a shared
// edge). A closed piece facing inwards (drawn inside-out: you'd see through its near side to the inside of its far
// side, and anything inside it, like seeds through the bottom of a bun) is turned the right way out; an open sheet
// (cheese, lettuce, a wrapper, a tube's open end) gets a back, so it isn't invisible from behind. (tests/seethrough)
// (the pieces of a merged shape (its corners listed triangle by triangle, or each once with a list, shareCorners): triangles joined by a shared edge. Each piece: its triangles, whether
// its skin is closed, and its volume (negative: inside-out; about none: a sheet with a back))
export const solidPieces = (g) => { const it = solidPiecesSteps(g); let r = it.next(); while (!r.done) r = it.next(); return r.value; };
// (worked out a slice at a time: it yields whenever late() says the frame's time is up)
export function* solidPiecesSteps(g, late = () => false) {
  const pos = g.attributes.position, ix = g.index ? g.index.array : null, at = ix ? (i) => ix[i] : (i) => i, N = ix ? ix.length : pos.count, T = N / 3, keys = new Map(), one = new Int32Array(pos.count), Q = 1e5;
  for (let i = 0; i < pos.count; i++) { if (!(i & 1023) && late()) yield; const x = Math.round(pos.getX(i) * Q), y = Math.round(pos.getY(i) * Q), z = Math.round(pos.getZ(i) * Q), k = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 65000 ? (x + 65536) * 17179869184 + (y + 65536) * 131072 + (z + 65536) : x + ',' + y + ',' + z; let v = keys.get(k); if (v === undefined) keys.set(k, v = keys.size); one[i] = v; }
  let kid = one; if (ix) { kid = new Int32Array(N); for (let i = 0; i < N; i++) { if (!(i & 16383) && late()) yield; kid[i] = one[ix[i]]; } }
  const par = new Int32Array(T).map((_, i) => i), find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  const edges = new Map(), ek = (a, b) => a < b ? a * 4194304 + b : b * 4194304 + a, comp = new Int32Array(T).fill(-1);
  for (let t = 0; t < T; t++) { if (!(t & 511) && late()) yield; const a = kid[t * 3], b = kid[t * 3 + 1], c = kid[t * 3 + 2]; if (a === b || b === c || a === c) continue; comp[t] = t;
    for (const e of [ek(a, b), ek(b, c), ek(c, a)]) { const o = edges.get(e); if (o) { o.n++; par[find(t)] = find(o.t); } else edges.set(e, { n: 1, t }); } }
  const pieces = new Map(); for (let t = 0; t < T; t++) { if (!(t & 1023) && late()) yield; if (comp[t] >= 0) { const r = comp[t] = find(t); let c = pieces.get(r); if (!c) pieces.set(r, c = { tris: [], open: false, v: 0, va: 0 }); c.tris.push(t); } }
  { let w = 0; for (const o of edges.values()) { if (!(++w & 2047) && late()) yield; if (o.n % 2) pieces.get(find(o.t)).open = true; } }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), X = new THREE.Vector3(), O = new THREE.Vector3();
  let w = 0; for (const c of pieces.values()) { if (late()) yield;
    O.set(0, 0, 0); for (const t of c.tris) O.add(A.fromBufferAttribute(pos, at(t * 3))); O.divideScalar(c.tris.length);
    for (const t of c.tris) { if (!(++w & 1023) && late()) yield; A.fromBufferAttribute(pos, at(t * 3)).sub(O); B.fromBufferAttribute(pos, at(t * 3 + 1)).sub(O); C.fromBufferAttribute(pos, at(t * 3 + 2)).sub(O); const v = A.dot(X.crossVectors(B, C)); c.v += v; c.va += Math.abs(v); }
    c.solid = !c.open && c.v > 0.05 * c.va;
  }
  return { kid, comp, pieces };
}
export function sealSolid(geo, keepPairs = false) {
  const g = geo.index ? geo.toNonIndexed() : geo, pos = g.attributes.position, nor = g.attributes.normal;
  const { pieces } = solidPieces(g), flip = [], twin = [];
  for (const c of pieces.values()) { if (c.open) twin.push(...c.tris); else if (c.v < -0.2 * c.va) flip.push(...c.tris); else if (keepPairs && c.v < 0.05 * c.va) for (const t of c.tris) twin.push(t); }
  // (keepPairs, for a shape simplified from another (foods.js farSteps): a closed piece too thin to tell inside from out
  // is drawn both sides too.
  // keepPairs: a triangle that already has one back to back with it is two-sided as it is: its twin would sit on its
  // partner and fight it for the same pixels)
  if (keepPairs && twin.length) { const kp = (i) => Math.round(pos.getX(i) * 1e5) + ':' + Math.round(pos.getY(i) * 1e5) + ':' + Math.round(pos.getZ(i) * 1e5);
    const tk = (a, b, c) => (a < b && a < c) ? a + '|' + b + '|' + c : (b < c) ? b + '|' + c + '|' + a : c + '|' + a + '|' + b, keys = new Set();
    for (let t = 0; t < pos.count / 3; t++) keys.add(tk(kp(t * 3), kp(t * 3 + 1), kp(t * 3 + 2)));
    const keep = twin.filter(t => !keys.has(tk(kp(t * 3), kp(t * 3 + 2), kp(t * 3 + 1)))); twin.length = 0; twin.push(...keep); }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), X = new THREE.Vector3(), O = new THREE.Vector3();
  if (!flip.length && !twin.length) return g;
  const names = Object.keys(g.attributes), swap = (attr, i, j) => { for (let k = 0; k < attr.itemSize; k++) { const a = attr.array[i * attr.itemSize + k]; attr.array[i * attr.itemSize + k] = attr.array[j * attr.itemSize + k]; attr.array[j * attr.itemSize + k] = a; } };
  // (a turned piece's normals follow its faces, unless they already pointed out)
  const faceN = (t) => { A.fromBufferAttribute(pos, t * 3); B.fromBufferAttribute(pos, t * 3 + 1); C.fromBufferAttribute(pos, t * 3 + 2); return X.subVectors(C, B).cross(O.subVectors(A, B)); };
  const agree = (list) => { let s = 0; if (nor) for (const t of list) { const f = faceN(t); for (let k = 0; k < 3; k++) s += f.x * nor.getX(t * 3 + k) + f.y * nor.getY(t * 3 + k) + f.z * nor.getZ(t * 3 + k); } return s; };
  for (const t of flip) for (const n of names) swap(g.attributes[n], t * 3, t * 3 + 2);
  if (nor && agree(flip) < 0) for (const t of flip) for (let k = 0; k < 3; k++) { const i = t * 3 + k; nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i)); }
  if (twin.length) {
    if (nor && agree(twin) < 0) for (const t of twin) for (let k = 0; k < 3; k++) { const i = t * 3 + k; nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i)); }
    const n0 = pos.count, out = new THREE.BufferGeometry();
    for (const n of names) { const a = g.attributes[n], s = a.itemSize, arr = new a.array.constructor((n0 + twin.length * 3) * s); arr.set(a.array);
      twin.forEach((t, j) => { for (let k = 0; k < 3; k++) { const src = (t * 3 + (2 - k)) * s, dst = (n0 + j * 3 + k) * s; for (let q = 0; q < s; q++) arr[dst + q] = n === 'normal' ? -a.array[src + q] : a.array[src + q]; } });
      out.setAttribute(n, new THREE.BufferAttribute(arr, s, a.normalized)); }
    out.computeBoundingSphere(); out.computeBoundingBox(); return out;
  }
  for (const n of names) g.attributes[n].needsUpdate = true;
  g.computeBoundingSphere(); return g;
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
