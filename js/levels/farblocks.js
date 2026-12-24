// THE LEVEL FURTHER OFF: SHORTER LISTS FOR ITS BLOCKS (the light phone game, step 3).
// walls.js draws a level block by block (1.25 m). A block across the room is mostly triangles smaller than a pixel, so each has
// up to a few shorter lists of triangles over the very same corners (as people have: farpeople.js), made beforehand for each place by
// node tools/far/blocks.mjs (assets/levels/<place>.far) and used where the slip is under half a pixel on this screen. The edges of a
// block are left exactly as they are, so a block drawn short next to one drawn in full never shows a crack. So are a thing's own shape
// when it's not cut into blocks, and the shape a row of one thing shares.
// Whether a list is for this very block is asked block by block, as the level's packed (printShape: how many corners, where it is, and a
// few of its corners): one that's changed, or that isn't always there, is drawn in full. The lists are fetched once you're playing, and
// each shape's go on the end of its own list on the chip, a shape a frame (the chip copies the old one across, nothing's read back):
// near blocks and far ones are still one call. Only for the player's own eyes in play (farpeople.js farFrame); every other camera, the
// map and the sun's shadows get the full one. Tests: tests/farblocks.test.mjs.
import * as THREE from 'three';

const VER = (() => { try { return new URL(import.meta.url).search; } catch (e) { return ''; } })(), LEAST = 300;      // (a thing of fewer triangles isn't worth a list)
const PRINT = new WeakMap(), FAR = new WeakMap();      // (geometry > its blocks' prints, and how wide its list's numbers are; > what it's been given: { full, wide, L, s, c, live, add })
export const farOf = (g) => FAR.get(g);
export const printsOf = (g) => PRINT.get(g);      // (tools/far/blocks.mjs)
const cm = (x) => Math.round(x * 100);
function printOf(I, V, s, n, b, at) {
  let h = 0x811c9dc5; const add = (v) => { v |= 0; for (let k = 0; k < 4; k++) { h ^= (v >>> (k * 8)) & 255; h = Math.imul(h, 0x01000193) >>> 0; } }; add(n); for (let k = 0; k < 6; k++) add(cm(b[at + k]));
  for (let k = 0; k < 4; k++) { const v = I[s + Math.floor(n * k / 4)]; add(v); add(cm(V[v * 3])); add(cm(V[v * 3 + 1])); add(cm(V[v * 3 + 2])); } return h >>> 0;
}
// as the level's packed, while its numbers are still here (walls.js cutBlocks)
export function printShapes(meshes, BLKS) {
  for (const o of meshes) { const g = o.geometry, ix = g && g.index, P = g && g.attributes.position; if (!ix || !ix.array || !P || !P.array || P.itemSize !== 3 || P.isInterleavedBufferAttribute || PRINT.has(g) || Array.isArray(o.material) || (g.groups && g.groups.length > 1) || g.drawRange.count !== Infinity || (g.morphAttributes && Object.keys(g.morphAttributes).length)) continue;
    const K = BLKS.get(g); if (K) { const p = new Uint32Array(K.n); for (let i = 0; i < K.n; i++) p[i] = printOf(ix.array, P.array, K.start[i], K.count[i], K.box, i * 6); PRINT.set(g, { p, wide: ix.array.BYTES_PER_ELEMENT }); continue; }
    if (ix.count < LEAST * 3) continue; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; PRINT.set(g, { p: Uint32Array.of(printOf(ix.array, P.array, 0, ix.count, [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z], 0)), wide: ix.array.BYTES_PER_ELEMENT }); }
}

// the file: 'FARB', how many blocks, how many lists each, how far off each list is good for (m); for each block its print and how long each list is (0: none);
// then, a byte plane at a time, the corners in the order they first come (how far on from the last) and each entry as how far back from the newest (tools/far/blocks.py)
function* read(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); if (v.getUint32(0, true) !== 0x42524146) return; const n = v.getUint32(4, true), L = v.getUint32(8, true), C = v.getUint32(12, true), E = v.getUint32(16, true), far = Array.from({ length: L }, (_, l) => v.getFloat32(20 + l * 4, true)); yield far;
  const T = 20 + L * 4, row = 4 + L * 8, c0 = T + n * row, e0 = c0 + C * 4; let c = 0, e = 0, last = 0, order = new Uint32Array(1024);
  for (let i = 0; i < n; i++) { const at = T + i * row, lists = []; for (let l = 0; l < L; l++) { const k = v.getUint32(at + 4 + l * 8, true), m = v.getUint32(at + 8 + l * 8, true); if (!k) { lists.push(null); continue; } if (order.length < m) order = new Uint32Array(m * 2);
      for (let j = 0; j < m; j++, c++) { const z = (u8[c0 + c] | u8[c0 + C + c] << 8 | u8[c0 + 2 * C + c] << 16 | u8[c0 + 3 * C + c] << 24) >>> 0; last += (z >>> 1) ^ -(z & 1); order[j] = last; } const out = new Uint32Array(k); let top = -1;
      for (let j = 0; j < k; j++, e++) { const f = top + 1 - (u8[e0 + e] | u8[e0 + E + e] << 8); if (f > top) top = f; out[j] = order[f]; } lists.push(out); }
    yield [v.getUint32(at, true), lists]; }
}
export const farLevel = { off: false, many: false, state: '', D: [], used: 0, asked: 0 };
let GAME = 0;
export const letGoFar = () => { GAME++; farLevel.state = ''; farLevel.D = []; farLevel.used = farLevel.asked = 0; JOIN = null; };
// once you're playing (main.js): the lists for this place, matched to its shapes
export async function fetchFar(place, geos) {
  // (only shapes whose own numbers are gone from memory, so nothing but the chip has a use for their list: memory.js releaseLevelGeometry)
  if (farLevel.state || typeof DecompressionStream === 'undefined') return; farLevel.state = 'coming'; const game = GAME, tick = () => new Promise(r => setTimeout(r, 0));
  try { const res = await fetch(`assets/levels/${place}.far${VER}`); if (!res.ok) throw 0; const u8 = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); if (game !== GAME) return;
    const want = new Map(); for (const g of new Set(geos)) { const q = PRINT.get(g); if (!q || !g.index || !g.__cpuFreed || FAR.has(g)) continue; const p = q.p; for (let i = 0; i < p.length; i++) { const l = want.get(p[i]); if (l) l.push(g, i); else want.set(p[i], [g, i]); } farLevel.asked += p.length; }
    const got = new Map(), it = read(u8), D = it.next().value; if (!D) throw 0; let t = performance.now();
    for (const [print, lists] of it) { const w = want.get(print); if (w) for (let k = 0; k < w.length; k += 2) { let m = got.get(w[k]); if (!m) got.set(w[k], m = []); m.push([w[k + 1], lists]); farLevel.used++; } if (performance.now() - t > 2) { await tick(); if (game !== GAME) return; t = performance.now(); } }
    farLevel.D = D; for (const [g, m] of got) { const q = PRINT.get(g), n = q.p.length, full = g.index.count, wide = q.wide, L = D.length; let tot = 0; for (const [, ls] of m) for (const l of ls) if (l) tot += l.length;
      const add = wide === 2 ? new Uint16Array(tot) : new Uint32Array(tot), s = D.map(() => new Int32Array(n).fill(-1)), c = D.map(() => new Int32Array(n)); let at = 0;
      for (let l = 0; l < L; l++) for (const [i, ls] of m.sort((a, z) => a[0] - z[0])) if (ls[l]) { add.set(ls[l], at); s[l][i] = full + at; c[l][i] = ls[l].length; at += ls[l].length; }      // (each distance's lists together, in the blocks' own order: next to one another, so they come out in few pieces)
      FAR.set(g, { full, wide, L, s, c, live: false, add }); await tick(); if (game !== GAME) return; }
    farLevel.state = 'here'; } catch (e) { if (game === GAME) farLevel.state = 'none'; }
}

// ---- put on the end of the shape's own list on the chip: as it's drawn, when that list's the one bound (walls.js blockDraws)
let JOIN = null, frame = 0, last = -1;
export const farTick = () => { frame++; };
export const wantsJoin = (g) => { if (last === frame && !farLevel.many) return false; const F = FAR.get(g); return F !== undefined && F.add !== null && !F.live; };      // (one a frame; many: all at once, for tests)
export const joinAt = (g) => { JOIN = g; last = frame; };
export function joinNow(gl) {      // (in the middle of its draw)
  if (JOIN === null) return; const g = JOIN, F = FAR.get(g); JOIN = null; const E = gl.ELEMENT_ARRAY_BUFFER, old = gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING), b = gl.createBuffer(); if (!old || !b) { F.add = null; return; } const size = F.full * F.wide;
  gl.bindBuffer(E, b); gl.bufferData(E, size + F.add.byteLength, gl.STATIC_DRAW); gl.bufferSubData(E, size, F.add); gl.bindBuffer(gl.COPY_READ_BUFFER, old); gl.copyBufferSubData(gl.COPY_READ_BUFFER, E, 0, 0, size); gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.bindBuffer(E, old); F.add = null; F.buf = b; F.old = old;
}
export function joined(g, gl) {      // (and once that draw's done: from the next on, it's drawn from the longer one)
  JOIN = null; const F = FAR.get(g); if (!F || !F.buf) return; const I = new THREE.GLBufferAttribute(F.buf, F.wide === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, 1, F.wide, F.full); g.index = I; gl.deleteBuffer(F.old); F.buf = F.old = null; F.live = true;
}
