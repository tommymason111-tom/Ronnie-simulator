// A LEVEL'S PIECES PUT AWAY SMALL while the rest of it's made (kit.js putAway, and finish for what's left). A builder makes
// each piece (a chair leg, a plank) as a shape of its own with every triangle's three corners written out: the pub's 46,000
// came to 268MB, all held till the last was made, and then again as they were merged. Once nothing's going to move or paint
// a piece again it goes in a crate: each different point once, which of them each corner is, and one colour and one surface
// for the whole piece (nearly every piece has just the one). The same numbers to the last bit, a quarter of the room.
//   putAway(g)      a piece's note, put in k.parts where the shape was; the shape's own lists are freed there and then
//   boxOf(q, box)   the box round it
//   layOut(list)    a patch's pieces end to end, for the crew (bakecore.js start / seal), and out of their crates
import * as THREE from 'three';
import '../fastbounds.js';

// (freed there and then: the collector doesn't get a look in during a build. No transfer (Safari before 17.4): left to it)
const CAN_FREE = typeof ArrayBuffer !== 'undefined' && typeof ArrayBuffer.prototype.transfer === 'function';
const free = (a) => { if (CAN_FREE && a && !a.buffer.detached) try { a.buffer.transfer(0); } catch (e) {} };

const ROOM = 8192;      // points a crate holds (a bigger piece gets one its own size), and four corners to each
let open = null;        // the crate being filled
function crateFor(np, nc) {
  if (!open || open.np + np > open.P.length / 3 || open.nc + nc > open.I.length) { const a = Math.max(ROOM, np), b = Math.max(ROOM * 4, nc);      // (kept: plain lists nothing's drawn from, never on the chip; let go of when the level's done, putAwayDone)
    open = { P: new Float32Array(a * 3), N: new Float32Array(a * 3), I: np > 65536 ? new Uint32Array(b) : new Uint16Array(b), np: 0, nc: 0, left: 0 }; }
  return open; }

// (working space, kept from piece to piece: a table to find a point again by, each different point's first corner, each corner's point)
let TABLE = new Int32Array(0), FIRST = null, WHICH = null;
const bits = (a) => a && a.array instanceof Float32Array && a.itemSize === 3 && !a.isInterleavedBufferAttribute ? new Int32Array(a.array.buffer, a.array.byteOffset, a.count * 3) : null;
export function putAway(g) {
  const { position, normal, color, surf } = g.attributes, P = bits(position), N = bits(normal), C = bits(color);
  if (g.index || !P || !N || !C || Object.keys(g.attributes).length !== (surf ? 4 : 3)) throw new Error('a level piece that part() or sp() didn\'t make: ' + Object.keys(g.attributes));
  const n = position.count, S = surf ? new Int32Array(surf.array.buffer, surf.array.byteOffset, n) : null;      // (a surface's four bytes at once)
  let one = true; for (let i = 1; i < n && one; i++) one = C[i * 3] === C[0] && C[i * 3 + 1] === C[1] && C[i * 3 + 2] === C[2] && (!S || S[i] === S[0]);
  let size = 16; while (size < n * 2) size <<= 1; if (TABLE.length < size) { TABLE = new Int32Array(size); FIRST = new Uint32Array(size); WHICH = new Uint32Array(size); }
  const table = TABLE.fill(-1, 0, size); let u = 0;
  for (let i = 0, a = 0; i < n; i++, a += 3) {
    let h = Math.imul(P[a] ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(P[a + 1], 0xc2b2ae35) ^ Math.imul(P[a + 2], 0x27d4eb2f) ^ Math.imul(N[a] ^ (N[a + 1] >>> 7) ^ (N[a + 2] << 5), 0x01000193); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13;
    let k = h & (size - 1);
    for (;;) { const e = table[k]; if (e < 0) { table[k] = u; FIRST[u] = i; WHICH[i] = u++; break; }
      const j = FIRST[e], b = j * 3; if (P[b] === P[a] && P[b + 1] === P[a + 1] && P[b + 2] === P[a + 2] && N[b] === N[a] && N[b + 1] === N[a + 1] && N[b + 2] === N[a + 2] && (one || (C[b] === C[a] && C[b + 1] === C[a + 1] && C[b + 2] === C[a + 2] && (!S || S[j] === S[i])))) { WHICH[i] = e; break; }
      k = (k + 1) & (size - 1); }
  }
  const crate = crateFor(u, n), q = { crate, p: crate.np, np: u, i: crate.nc, nc: n, r: color.array[0], g: color.array[1], b: color.array[2], s: S ? S[0] : null, C: one ? null : new Float32Array(u * 3), S: one || !S ? null : new Int32Array(u) };
  const p = position.array, m = normal.array; let w = q.p * 3; for (let e = 0; e < u; e++) { const a = FIRST[e] * 3; for (let c = 0; c < 3; c++, w++) { crate.P[w] = p[a + c]; crate.N[w] = m[a + c]; } }
  crate.I.set(WHICH.subarray(0, n), q.i); crate.np += u; crate.nc += n; crate.left++;
  if (q.C) for (let e = 0; e < u; e++) { for (let c = 0; c < 3; c++) q.C[e * 3 + c] = color.array[FIRST[e] * 3 + c]; if (q.S) q.S[e] = S[FIRST[e]]; }
  for (const k in g.attributes) free(g.attributes[k].array);
  return q;
}
export const isPut = (q) => !q.isBufferGeometry;

const _g = new THREE.BufferGeometry();
export function boxOf(q, box) { _g.setAttribute('position', new THREE.BufferAttribute(q.crate.P.subarray(q.p * 3, (q.p + q.np) * 3), 3)); _g.computeBoundingBox(); return box.copy(_g.boundingBox); }

// -> { g: the patch's shape (the box and sphere round it known, its lists still to come), surf: does anything in it say what
// it's made of, m: its points p, n, c, s, which point each corner is, and how many points each piece has }
export function layOut(list) {
  let np = 0, nc = 0, surf = false; for (const q of list) { np += q.np; nc += q.nc; if (q.s !== null) surf = true; }
  const p = new Float32Array(np * 3), n = new Float32Array(np * 3), c = new Float32Array(np * 3), s = surf ? new Int32Array(np) : null, ix = np > 65535 ? new Uint32Array(nc) : new Uint16Array(nc), counts = new Uint32Array(list.length); let a = 0, w = 0;
  list.forEach((q, j) => { const { crate } = q, from = q.p * 3, to = from + q.np * 3; counts[j] = q.np;
    p.set(crate.P.subarray(from, to), a * 3); n.set(crate.N.subarray(from, to), a * 3);
    if (q.C) c.set(q.C, a * 3); else for (let i = a * 3, e = i + q.np * 3; i < e; i += 3) { c[i] = q.r; c[i + 1] = q.g; c[i + 2] = q.b; }
    if (s && q.s !== null) { if (q.S) s.set(q.S, a); else s.fill(q.s, a, a + q.np); }
    for (let i = q.i, e = i + q.nc; i < e; i++) ix[w++] = crate.I[i] + a;
    a += q.np; if (!--crate.left && crate !== open) { free(crate.P); free(crate.N); free(crate.I); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); g.deleteAttribute('position');
  return { g, surf, m: { p, n, c, s: s && new Int8Array(s.buffer), ix, counts } };
}
// (the last crate and the working space let go of: a level's all merged)
export function putAwayDone() { open = null; TABLE = new Int32Array(0); FIRST = WHICH = null; }
