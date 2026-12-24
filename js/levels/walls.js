// WALLS HIDE WHAT'S BEHIND THEM (the light phone game, step 1): a level's furniture is merged in big patches (kit.js), each
// reaching over several rooms, so nearly all of a place was drawn from anywhere in it, the rooms behind solid walls too.
//   1. Each patch's triangles are put in order, block by block (BLOCK metres), as it's packed (cutBlocks, main.js): the same
//      corners, the same triangles, only the order they're listed in.
//   2. Each time the level's drawn, for the camera that's drawing it: every way round the eye, which full-height wall is in the
//      way (a list of 2048 slices round it), and every block, shape, row and food wholly behind one, or out of the picture, is
//      left out. A patch with gaps in it is still one call (WEBGL_multi_draw; where there's none, a call a piece).
// THE WALLS are the level's own boxes (kit.js tall), and only those tried and found solid from that side (wallsproven.js, made by
// tools/walls.mjs: its face whole in what's really drawn, and nothing left out ever showing, from many spots and heights). A wall
// that's changed isn't on the list any more, so it hides nothing till it's been tried again. Doors, hatches, windows and
// glass are never walls: always open. tests/walls.test.mjs draws every place with and without.
// Everything's drawn, nothing left out: by a flat camera (the minimap, the weather's map: they come here with no camera of the level's),
// with one material for everything, while shapes are being sent to the chip a turn at a time (drawAll), in a headset (two
// eyes), and for the sun's shadows. With the camera in a wall, or as near one as it can see through, the walls hide nothing.
// Nothing's ever marked hidden: what's left out is passed over as it comes to be drawn (blockDraws), so a ray, a test or another
// camera finds the level whole. Anything moved, changed or made since is looked at where it is now, or just drawn
import * as THREE from 'three';
import { late, breath } from '../breath.js';
import { PROVEN } from './wallsproven.js';
import { printShapes, farOf, farLevel, letGoFar, farTick, wantsJoin, joinAt, joinNow, joined } from './farblocks.js';      // (blocks further off: shorter lists over the same corners)
import { farEyes, FAR_PX } from '../farpeople.js';

const BLOCK = 1.25, FEW = 500, GAP = 128 * 3;      // (metres (a shape over 120 m across, the land, in bigger ones); a triangle longer than its block goes in with the big ones, four times the size; shapes of fewer triangles are asked about whole; a gap this small (corners) is drawn through, not a piece of its own)
const N = 2048, S = N / 8, BLKS = new WeakMap();      // (geometry > its blocks: { n, start, count, box: where it is in its own space })

// ------------------------------------------------------------------ the blocks
const spread = (v) => { v &= 1023; v = (v | v << 16) & 0x30000ff; v = (v | v << 8) & 0x300f00f; v = (v | v << 4) & 0x30c30c3; return (v | v << 2) & 0x9249249; };
let OF = new Uint32Array(0), NUM = new Uint32Array(0), OUT = new Uint32Array(0);      // (room to work in, the same for every shape)
const oneOf = (o) => !Array.isArray(o.material) && !(o.geometry.groups && o.geometry.groups.length > 1);
// (which block each triangle's in, a couple of thousand at a time: so the browser makes the sums quick early on. Done in one long go, every number in them was a scrap of memory of its own, half a gigabyte of them)
function sortIn(I, V, of, num, t0, t1, { X0, Y0, Z0, f, c, fit, ax, az, bx, bz, fine }) {
  for (let t = t0; t < t1; t++) { const i = I[t * 3] * 3, j = I[t * 3 + 1] * 3, k = I[t * 3 + 2] * 3, xi = V[i], xj = V[j], xk = V[k], yi = V[i + 1], yj = V[j + 1], yk = V[k + 1], zi = V[i + 2], zj = V[j + 2], zk = V[k + 2];
      const x0 = xi < xj ? (xi < xk ? xi : xk) : xj < xk ? xj : xk, x1 = xi > xj ? (xi > xk ? xi : xk) : xj > xk ? xj : xk, y0 = yi < yj ? (yi < yk ? yi : yk) : yj < yk ? yj : yk, y1 = yi > yj ? (yi > yk ? yi : yk) : yj > yk ? yj : yk, z0 = zi < zj ? (zi < zk ? zi : zk) : zj < zk ? zj : zk, z1 = zi > zj ? (zi > zk ? zi : zk) : zj > zk ? zj : zk;
      const x = (x0 + x1) / 2 - X0, y = (y0 + y1) / 2 - Y0, z = (z0 + z1) / 2 - Z0, n = x1 - x0 > fit || y1 - y0 > fit || z1 - z0 > fit ? fine + ((y * c | 0) * bz + (z * c | 0)) * bx + (x * c | 0) : ((y * f | 0) * az + (z * f | 0)) * ax + (x * f | 0); of[t] = n; num[n]++; }
}
function putIn(I, V, of, slot, at, box, out, t0, t1) {
  for (let t = t0; t < t1; t++) { const k = slot[of[t]], q = k * 6; let w = at[k]; at[k] = w + 3;
      for (let e = t * 3; e < t * 3 + 3; e++) { const v = I[e], p = v * 3, x = V[p], y = V[p + 1], z = V[p + 2]; out[w++] = v; if (x < box[q]) box[q] = x; if (x > box[q + 3]) box[q + 3] = x; if (y < box[q + 1]) box[q + 1] = y; if (y > box[q + 4]) box[q + 4] = y; if (z < box[q + 2]) box[q + 2] = z; if (z > box[q + 5]) box[q + 5] = z; } }
}
export async function cutBlocks(meshes) {
  if (globalThis.__wallsTool) globalThis.__wallsTool(meshes);      // (tools/walls.mjs reads the shapes here, before their copies go)
  for (const o of meshes) { const g = o.geometry, ix = g && g.index, P = g && g.attributes.position;
    if (!ix || !ix.array || !P || !(P.array instanceof Float32Array) || P.itemSize !== 3 || P.isInterleavedBufferAttribute || o.isInstancedMesh || BLKS.has(g) || ix.count < FEW * 3 || !oneOf(o) || (g.userData && g.userData.keepCPU) || g.drawRange.count !== Infinity) continue;      // (kept: numbers alone, gone with their shape; one already in order stays so)
    if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (Math.max(b.max.x - b.min.x, b.max.z - b.min.z) < BLOCK * 1.5) continue;
    if (late()) await breath();
    // (which block each triangle's in: a cell of a grid over the shape, by its middle)
    const I = ix.array, V = P.array, T = ix.count / 3 | 0, X0 = b.min.x, Y0 = b.min.y, Z0 = b.min.z, fit = Math.max(BLOCK, Math.max(b.max.x - X0, b.max.y - Y0, b.max.z - Z0) / 96), wide = fit * 4, cells = (s) => [X0, Y0, Z0].map((m, a) => Math.floor((b.max.getComponent(a) - m) / s) + 1), [ax, ay, az] = cells(fit), [bx, by, bz] = cells(wide), fine = ax * ay * az, all = fine + bx * by * bz, f = 1 / fit, c = 1 / wide;
    if (!(all < 4e5)) continue;
    if (OF.length < T) OF = new Uint32Array(T); if (NUM.length < all) NUM = new Uint32Array(all); if (OUT.length < T * 3) OUT = new Uint32Array(T * 3); const of = OF, num = NUM, out = OUT;      // (num: all noughts but what the shape before left, cleared below)
    const G = { X0, Y0, Z0, f, c, fit, ax, az, bx, bz, fine }; for (let t = 0; t < T; t += 2048) sortIn(I, V, of, num, t, Math.min(T, t + 2048), G);
    // (the blocks near one another next to one another: what's drawn comes out in fewer pieces)
    const used = []; for (let n = 0; n < all; n++) if (num[n]) { const g = n < fine, m = g ? n : n - fine, w = g ? ax : bx, d = g ? az : bz, r = m / w | 0; used.push([(g ? 0 : 0x40000000) + (spread(m % w) | spread(r % d) << 1 | spread(r / d | 0) << 2), n]); }
    if (used.length < 2) { for (const [, q] of used) num[q] = 0; continue; } if (late()) await breath(); used.sort((a, z) => a[0] - z[0]);
    const n = used.length, start = new Int32Array(n), count = new Int32Array(n), at = new Int32Array(n), box = new Float32Array(n * 6), slot = num; let s = 0;
    used.forEach(([, q], k) => { start[k] = at[k] = s; count[k] = num[q] * 3; slot[q] = k; s += count[k]; const e = k * 6; box[e] = box[e + 1] = box[e + 2] = Infinity; box[e + 3] = box[e + 4] = box[e + 5] = -Infinity; });
    for (let t = 0; t < T; t += 2048) putIn(I, V, of, slot, at, box, out, t, Math.min(T, t + 2048));
    I.set(out.subarray(0, T * 3)); for (const [, q] of used) num[q] = 0; BLKS.set(g, { n, start, count, box, wide: I.BYTES_PER_ELEMENT }); }
  OF = NUM = OUT = new Uint32Array(0); printShapes(meshes, BLKS); if (globalThis.__farTool) globalThis.__farTool(meshes, BLKS);      // (tools/far/blocks.mjs reads them here, before their copies go)
}

// ------------------------------------------------------------------ the walls
// each box's four sides, as [x, z] to [x, z] with the way through the wall (nx, nz), and its height: a side only counts from in front of it
export const facesOf = ([w, h, d, x, y, z, ry]) => { const c = Math.cos(ry), s = Math.sin(ry), out = [];
  for (const [nx, nz, half, long] of [[1, 0, w / 2, d], [-1, 0, w / 2, d], [0, 1, d / 2, w], [0, -1, d / 2, w]]) { if (long < 0.3) continue;      // (n: into the box. The side it goes in by is the other way)
    const wx = nx * c + nz * s, wz = nz * c - nx * s, mx = x - wx * half, mz = z - wz * half; out.push([mx + wz * long / 2, mz - wx * long / 2, mx - wz * long / 2, mz + wx * long / 2, wx, wz, y - h / 2, y + h / 2]); }
  return out; };
export const keyOf = (f) => [0, 1, 2, 3, 6, 7].map(i => Math.round(f[i] * 1000)).join(',');

const _pm = new THREE.Matrix4(), _m = new THREE.Matrix4(), _b = new THREE.Box3(), _sp = new THREE.Sphere(), _v4 = new THREE.Vector4();
const CX = new Float64Array(N), CZ = new Float64Array(N);      // (the middle of each slice, on a square round the eye)
for (let k = 0; k < N; k++) { const p = (k + 0.5) / S, q = p < 1 ? p + 8 : p; if (q >= 7) { CX[k] = 1; CZ[k] = q - 8; } else if (q >= 5) { CX[k] = q - 6 ; CZ[k] = -1; } else if (q >= 3) { CX[k] = -1; CZ[k] = 4 - q; } else { CX[k] = 2 - q; CZ[k] = 1; } }
// how far round the eye a spot is: 0 to 8, twice a side of a square (no angles worked out: as good, and quick). East 0, +z 2, west 4, -z 6
const round = (x, z) => { const ax = x < 0 ? -x : x, az = z < 0 ? -z : z; if (ax >= az) return x > 0 ? (z < 0 ? 8 + z / x : z / x) : 4 + z / x; return z > 0 ? 2 - x / z : 6 - x / z; };

let W = null, HOLD = 0;      // (this game's)
// everything drawn, nothing left out, till it's let go of (drawturns.js: shapes being sent to the chip)
export const drawAll = (on) => { HOLD += on ? 1 : -1; };

// (turned to the eye by its shader: asked once for each, as it's a string made every time)
const TURNS = new WeakMap(), turns = (m) => { let q = TURNS.get(m); if (q === undefined || q.by !== m.customProgramCacheKey) TURNS.set(m, q = { by: m.customProgramCacheKey, is: m.customProgramCacheKey() === 'billboard' }); return q.is; };
// (its corners where its shape says, and hidden by what's in front of it)
const plain = (m) => m && !m.isShaderMaterial && m.depthTest !== false && !(m.userData && m.userData.wxSway) && (m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile || !turns(m));
const HIT = new Uint8Array(8), big3 = (m, i) => Math.sqrt(Math.max(m[i] * m[i] + m[i + 1] * m[i + 1] + m[i + 2] * m[i + 2], m[i + 4] * m[i + 4] + m[i + 5] * m[i + 5] + m[i + 6] * m[i + 6], m[i + 8] * m[i + 8] + m[i + 9] * m[i + 9] + m[i + 10] * m[i + 10]));
export class Walls {
  constructor(scene, room, meshes) {
    this.scene = scene; this.cam = null; this.off = false; this.noWalls = false; this.on = false; this.f = 0; this.k = 1; this.px = 0; this.stats = { asked: 0, drawn: 0, runs: 0 };
    const ok = new Set((PROVEN[room.placeId] || '').split(' ')), F = [], B = [];
    for (const t of room.tall || []) { let any = false; for (const f of facesOf(t)) if (globalThis.__wallsAll || ok.has(keyOf(f))) { F.push(f); any = true; } if (any) { const c = Math.abs(Math.cos(t[6])), s = Math.abs(Math.sin(t[6])), hx = (t[0] * c + t[2] * s) / 2, hz = (t[0] * s + t[2] * c) / 2; B.push(t[3] - hx, t[5] - hz, t[3] + hx, t[5] + hz, t[4] - t[1] / 2, t[4] + t[1] / 2); } }
    this.faces = F; this.boxes = Float64Array.from(B); const n = F.length; this.F = Float64Array.from(F.flat()); this.skip = new Uint8Array(n);
    this.C = new Float64Array(n); this.id = new Int16Array(N); this.id2 = new Int16Array(N); this.next = new Int32Array(N); this.best = new Float64Array(N);
    this.lf = new Float64Array(N); this.rf = new Float64Array(N); this.li = new Int16Array(N); this.ri = new Int16Array(N); this.part = new Int32Array(N); this.P = new Float64Array(24); this.O = new Uint8Array(18);
    // what's asked about: every shape of the level that stays put, and the rows of one thing (where each of them is now)
    this.recs = []; this.holders = []; const sl = room.sightlines && new Set(room.sightlines.fine.map(f => f.o)); let blocks = 0;
    for (const o of meshes) { const g = o.geometry; if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.parent || !g || !o.frustumCulled || o.userData.foliage || (!o.isInstancedMesh && o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) || (g.morphAttributes && Object.keys(g.morphAttributes).length) || (sl && sl.has(o))) continue;
      // (something pulled nearer so it lies on another (polygonOffset: marks on a floor, a sign's print): it can come out through the foot of a wall. off: by how much)
      const ms = [].concat(o.material); if (!ms.every(plain)) continue; const off = ms.reduce((n, m) => (m.polygonOffset ? Math.max(n, 0.01 - Math.min(0, m.polygonOffsetFactor), 0.01 - Math.min(0, m.polygonOffsetUnits)) : n), 0);
      if (!g.boundingBox && !(g.attributes.position && g.attributes.position.array)) continue;
      const K = !off && !o.isInstancedMesh && oneOf(o) && !o.material.transparent ? BLKS.get(g) : null, r = { o, g, im: o.isInstancedMesh ? o.instanceMatrix : null, v: 0, c: 0, dg: null, m: new Float64Array(16), box: new Float32Array(6), K, B: null, s: null, k: null, lv: null, near: 0, n: 0, tot: 0, f: 0, moves: 0, off };
      if (K) { r.B = new Float32Array(K.n * 6); r.s = new Int32Array(K.n); r.k = new Int32Array(K.n); blocks += K.n; }
      o.updateMatrixWorld(true); this.place(r); o.blk = r; this.recs.push(r); if (K) this.holders.push(o); }
    this.blocks = blocks;
  }
  // where a shape (or each of a row) is now
  place(r) { const o = r.o, g = o.geometry, dg = g.userData.distant || null; if (!g.boundingBox) g.computeBoundingBox(); r.g = g; r.m.set(o.matrixWorld.elements); r.moves++; r.big = 0;
    if (r.im) { r.im = o.instanceMatrix; r.v = r.im.version; r.c = o.count; r.dg = dg; const A = r.im.array, B = _b.makeEmpty(), q = r.box; q[0] = q[1] = q[2] = Infinity; q[3] = q[4] = q[5] = -Infinity; if (dg && !dg.boundingBox) dg.computeBoundingBox();
      for (let i = 0; i < o.count; i++) { if (!A[i * 16] && !A[i * 16 + 1] && !A[i * 16 + 2]) continue;      // (one that's been picked up: shrunk to nothing, dormant.js)
        _m.fromArray(A, i * 16).premultiply(o.matrixWorld); for (const s of dg ? [g, dg] : [g]) { B.copy(s.boundingBox).applyMatrix4(_m); q[0] = Math.min(q[0], B.min.x); q[1] = Math.min(q[1], B.min.y); q[2] = Math.min(q[2], B.min.z); q[3] = Math.max(q[3], B.max.x); q[4] = Math.max(q[4], B.max.y); q[5] = Math.max(q[5], B.max.z); } }
      return; }
    const put = (b, bi, to, ti) => { _b.min.set(b[bi], b[bi + 1], b[bi + 2]); _b.max.set(b[bi + 3], b[bi + 4], b[bi + 5]); _b.applyMatrix4(o.matrixWorld); to[ti] = _b.min.x; to[ti + 1] = _b.min.y; to[ti + 2] = _b.min.z; to[ti + 3] = _b.max.x; to[ti + 4] = _b.max.y; to[ti + 5] = _b.max.z; }, bb = g.boundingBox;
    put([bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z], 0, r.box, 0); if (r.K && BLKS.get(g) !== r.K) r.K = null; if (r.K) for (let i = 0; i < r.K.n; i++) put(r.K.box, i * 6, r.B, i * 6); }
  same(r) { const o = r.o, m = r.m, e = o.matrixWorld.elements; if (o.geometry !== r.g && !(r.im && o.geometry === r.dg)) return false; for (let i = 0; i < 16; i++) if (e[i] !== m[i]) return false;
    return !r.im || (o.instanceMatrix === r.im && r.im.version === r.v && o.count === r.c && (r.dg !== null || !r.g.userData.distant)); }
  // before the level's drawn: this camera's
  begin(cam, r) {
    this.cam = null; this.on = false; if (this.off || HOLD > 0 || !cam || !cam.isPerspectiveCamera || cam.isArrayCamera || this.scene.overrideMaterial) return;
    const P = this.P, O = this.O, e = _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
    for (let k = 0; k < 6; k++) { const a = k >> 1, s = k & 1 ? -1 : 1, q = k * 4; for (let c = 0; c < 4; c++) P[q + c] = e[c * 4 + 3] + s * e[c * 4 + a]; for (let c = 0; c < 3; c++) O[k * 3 + c] = P[q + c] > 0 ? c + 3 : c; }
    const w = cam.matrixWorld.elements, p = cam.projectionMatrix.elements; this.x = w[12]; this.y = w[13]; this.z = w[14];
    for (let j = 0; j < this.holders.length; j++) if (!this.same(this.holders[j].blk)) this.noWalls = true;      // (a piece of the level itself moved: its walls may have gone with it, so they hide nothing more)
    if (!this.noWalls && this.F.length) this.look(cam.near * Math.hypot(1, 1 / p[0], 1 / p[5]) + 0.02);      // (as near a wall as the edge of the picture starts: seen through)
    this.px = 2 / (p[5] * Math.max(1, r ? r.getCurrentViewport(_v4).w : 300)); this.f++; this.cam = cam; let asked = 0, drawn = 0, runs = 0; const far = !farLevel.off && farLevel.D.length > 0 && farEyes(cam, this.scene); farTick();
    if (far) { this.V = cam.matrixWorldInverse.elements; this.fk = FAR_PX * this.px; this.wide2 = 1 + 1 / (p[0] * p[0]) + 1 / (p[5] * p[5]); }
    const L = this.recs; for (let j = 0; j < L.length; j++) { const r = L[j]; if (!r.o.visible) continue;
      if (!this.same(r)) { if (r.moves > 40) { r.f = -1; continue; } this.place(r); }      // (something always on the move: just drawn, from now on.)
      if (r.f === -1) continue; r.f = this.f; asked++; const B = r.box; if (r.off ? this.goneOff(r) : this.gone(B, 0)) { r.n = 0; continue; }
      drawn++; const K = r.K, F = far ? farOf(r.g) : undefined, live = F !== undefined && F.live; if (!K) { r.n = -1; if (live) this.pick(r, 0, F.L, this.deep(B, 0) / this.size(r)); else if (r.lv !== null) r.lv[0] = 0; continue; }
      let n = 0, end = -GAP - 1, tot = 0; const A = r.B; asked += K.n; if (live && r.s.length < K.n * 2) { r.s = new Int32Array(K.n * 2); r.k = new Int32Array(K.n * 2); }
      let some = 0; const S0 = r.s, K0 = r.k; if (live && r.lv === null) r.lv = new Uint8Array(K.n); const big = live ? this.size(r) : 1;
      for (let i = 0; i < K.n; i++) { if (this.gone(A, i * 6)) continue; if (live) { const l = this.pick(r, i, F.L, this.deep(A, i * 6) / big); if (l > 0) { some++; HIT[l] = 1; r.lv[i] = l | 128; continue; } } const s = K.start[i], c = K.count[i]; if (s - end <= GAP) { K0[n - 1] += s - end + c; } else { S0[n] = s; K0[n++] = c; } end = s + c; }
      if (some) for (let l = 1; l <= F.L; l++) { if (!HIT[l]) continue; HIT[l] = 0; const fs = F.s[l - 1], fc = F.c[l - 1]; end = -1; for (let i = 0; i < K.n; i++) { if (r.lv[i] !== (l | 128)) continue; r.lv[i] = l; const s = fs[i], c = fc[i]; if (s === end) K0[n - 1] += c; else { S0[n] = s; K0[n++] = c; } end = s + c; } }
      for (let i = 0; i < n; i++) { tot += K0[i]; S0[i] *= K.wide; } r.n = n; r.tot = tot; runs += n; }
    const t = this.stats; t.asked = asked; t.drawn = drawn; t.runs = runs;
  }
  end() { this.cam = null; this.on = false; }
  // how far off a box is, as far as the size of a slip on the screen goes: as if straight ahead, on a phone (its nearest depth; things off to the side of a wide picture are drawn bigger)
  deep(B, i) { const V = this.V, x = (B[i] + B[i + 3]) / 2, y = (B[i + 1] + B[i + 4]) / 2, z = (B[i + 2] + B[i + 5]) / 2, hx = x - B[i], hy = y - B[i + 1], hz = z - B[i + 2], ab = Math.abs, d = -(V[2] * x + V[6] * y + V[10] * z + V[14]) - (ab(V[2]) * hx + ab(V[6]) * hy + ab(V[10]) * hz); if (!(d > 0.3)) return 0;
    const h = hx + hy + hz, u = (ab(V[0] * x + V[4] * y + V[8] * z + V[12]) + h) / d, w = (ab(V[1] * x + V[5] * y + V[9] * z + V[13]) + h) / d; return d * this.fk / Math.sqrt(Math.min(this.wide2, 1 + u * u + w * w)); }
  // which list, then (0: the full one), with a little slack at each line
  pick(r, i, L, d) { if (r.lv === null) r.lv = new Uint8Array(1); const D = farLevel.D, F = farOf(r.g); let l = r.lv[i] & 127; while (l < L && d >= D[l] * 1.05) l++; while (l > 0 && d < D[l - 1]) l--; r.lv[i] = l; while (l > 0 && F.s[l - 1][i] < 0) l--; return l; }
  // how much bigger than it was made it's drawn
  size(r) { if (r.big > 0) return r.big; const m = r.m; let q = big3(m, 0); if (r.im) { const A = r.im.array; let k = 0; for (let i = 0; i < r.c; i++) k = Math.max(k, big3(A, i * 16)); q *= k; } return (r.big = q || 1); }
  // a box out of the picture, or wholly behind walls
  gone(B, i) { const P = this.P, O = this.O; for (let k = 0; k < 6; k++) { const q = k * 4, u = k * 3; if (P[q] * B[i + O[u]] + P[q + 1] * B[i + O[u + 1]] + P[q + 2] * B[i + O[u + 2]] + P[q + 3] < 0) return true; }
    return this.on && this.hides(B[i], B[i + 1], B[i + 2], B[i + 3], B[i + 4], B[i + 5]); }
  // one that's pulled nearer (r.off). How much nearer that can make it look, by the chip's own rule (its steepest slope in a pixel, times its
  // factor): in one over its distance, a pixel's width over how far the eye is off its plane. So a flat one is hidden if it's further beyond the wall than that
  goneOff(r) { const B = r.box, on = this.on; this.on = false; const far0 = this.gone(B, 0); this.on = on; if (far0) return true; if (!on) return false;
    const E = [this.x, this.y, this.z]; let D = 0, far = 0; for (let a = 0; a < 3; a++) { const lo = B[a] - E[a], hi = E[a] - B[a + 3]; if (B[a + 3] - B[a] < 0.004) D = Math.max(D, lo, hi); far += Math.max(lo * lo, hi * hi); } if (!(D > 0)) return false; far = Math.sqrt(far);
    this.k = 1 + far * r.off * (1.5 * this.px / D + 1e-5); const h = this.hides(B[0], B[1], B[2], B[3], B[4], B[5]); this.k = 1; return h; }
  hidesBall(s) { const c = s.center, r = s.radius; return this.on && this.hides(c.x - r, c.y - r, c.z - r, c.x + r, c.y + r, c.z + r); }
  // anything else that's drawn (people, cars, what's been knocked about), as it comes to be: by the ball three.js looks at it by, where it is now
  behind(o, m) { if (o.isInstancedMesh || !o.isMesh || !o.frustumCulled || m.polygonOffset || !plain(m)) return false; const b = o.boundingSphere || o.geometry.boundingSphere; return !!b && this.hidesBall(_sp.copy(b).applyMatrix4(o.matrixWorld)); }
  // which wall's in the way, every way round the eye
  look(near) {
    const ex = this.x, ey = this.y, ez = this.z, B = this.boxes; for (let i = 0; i < this.holders.length; i++) for (let x = this.holders[i]; x; x = x.parent) if (!x.visible) return;      // (part of the level's been hidden: its walls may be in it)
    for (let i = 0; i < B.length; i += 6) if (ex > B[i] - near && ex < B[i + 2] + near && ez > B[i + 1] - near && ez < B[i + 3] + near && ey > B[i + 4] - near && ey < B[i + 5] + near) return;
    const F = this.F, C = this.C, id = this.id.fill(-1), id2 = this.id2.fill(-1), best = this.best.fill(-Infinity), lf = this.lf, rf = this.rf, li = this.li, ri = this.ri, part = this.part; let np = 0; lf.fill(-1); rf.fill(2);
    for (let f = 0, n = C.length; f < n; f++) { if (this.skip[f]) continue; const q = f * 8, nx = F[q + 4], nz = F[q + 5], ax = F[q] - ex, az = F[q + 1] - ez, bx = F[q + 2] - ex, bz = F[q + 3] - ez, c = nx * ax + nz * az; C[f] = c; if (c <= 1e-4) continue;
      const h = (F[q + 7] - ey) / c; let a = round(ax, az) * S, b = round(bx, bz) * S; if (b < a) b += N; if (b - a > N / 2 + 1) continue;
      for (let k = Math.floor(a); k < b; k++) { const i = k & (N - 1), T = h * (nx * CX[i] + nz * CZ[i]), l = a <= k, r = b >= k + 1;
        if (l && r) { if (T > best[i]) { best[i] = T; id[i] = f; } continue; }
        if (lf[i] === -1 && rf[i] === 2) part[np++] = i; if (l) { if (b - k > lf[i]) { lf[i] = b - k; li[i] = f; } } else if (r) { if (a - k < rf[i]) { rf[i] = a - k; ri[i] = f; } } else if (rf[i] === 2 && lf[i] === -1) lf[i] = -0.5; } }
    // (a slice with the corner of a room in it: one wall up to it, the other from it)
    for (let j = 0; j < np; j++) { const i = part[j]; if (lf[i] < rf[i] - 1e-6 || lf[i] < 0) continue; const l = li[i], r = ri[i], T = Math.min(this.high(l, i), this.high(r, i)); if (T > best[i]) { id[i] = l; id2[i] = r; } }
    const next = this.next; next[N - 1] = N; for (let i = N - 2; i >= 0; i--) next[i] = id[i] === id[i + 1] && id2[i] === id2[i + 1] ? next[i + 1] : i + 1;
    this.on = true;
  }
  high(f, i) { const F = this.F, q = f * 8; return (F[q + 7] - this.y) / this.C[f] * (F[q + 4] * CX[i] + F[q + 5] * CZ[i]); }
  hides(x0, y0, z0, x1, y1, z1) {
    x0 -= this.x; x1 -= this.x; z0 -= this.z; z1 -= this.z; let ax, az, bx, bz;      // (the two corners at its edges, seen from the eye)
    if (x0 > 0) { ax = z0 > 0 ? x1 : x0; az = z0; bx = z1 < 0 ? x1 : x0; bz = z1; } else if (x1 < 0) { ax = z1 < 0 ? x0 : x1; az = z1; bx = z0 > 0 ? x0 : x1; bz = z0; }
    else if (z0 > 0) { ax = x1; az = z0; bx = x0; bz = z0; } else if (z1 < 0) { ax = x0; az = z1; bx = x1; bz = z1; } else return false;
    let a = round(ax, az) * S, b = round(bx, bz) * S; if (b < a) b += N; const id = this.id, id2 = this.id2, next = this.next; let was = -1, was2 = -1;
    for (let k = Math.floor(a); k <= b;) { const i = k & (N - 1), f = id[i], g = id2[i]; if (f < 0) return false; if (f !== was) { if (!this.past(f, x0, y0, z0, x1, y1, z1)) return false; was = f; } if (g >= 0 && g !== was2) { if (!this.past(g, x0, y0, z0, x1, y1, z1)) return false; was2 = g; } k += next[i] - i; }
    return true;
  }
  // all of it beyond this wall, and every line of sight to it through the wall, not over or under
  past(f, x0, y0, z0, x1, y1, z1) { const F = this.F, q = f * 8, nx = F[q + 4], nz = F[q + 5], c = this.C[f], m = nx * (nx > 0 ? x0 : x1) + nz * (nz > 0 ? z0 : z1); if (m < c * this.k + 1e-4) return false;
    const ey = this.y, lo = F[q + 6], hi = F[q + 7], t = c / m; if (y1 > hi || ey > hi) { const u = y1 > ey ? t : c / (nx * (nx > 0 ? x1 : x0) + nz * (nz > 0 ? z1 : z0)); if (ey + (y1 - ey) * u > hi) return false; }
    if (y0 < lo || ey < lo) { const u = y0 < ey ? t : c / (nx * (nx > 0 ? x1 : x0) + nz * (nz > 0 ? z1 : z0)); if (ey + (y0 - ey) * u < lo) return false; }
    return true; }
}

// ------------------------------------------------------------------ the drawing
// (what three.js draws each thing with, wrapped once: what's left out goes no further; a patch's pieces go in one call. Before
// matviews.js wraps it (main.js), which has to hear of every go a see-through thing gets, drawn or not)
let PEND = null;
export function blockDraws(renderer) {
  if (renderer.__blocks) return; renderer.__blocks = true; const gl = renderer.getContext(), one = gl.drawElements, many = gl.drawElementsInstanced, draw = renderer.renderBufferDirect;
  gl.drawElementsInstanced = function (mode, count, type, at, n) { joinNow(gl); return many.call(gl, mode, count, type, at, n); };
  gl.drawElements = function (mode, count, type, at) { joinNow(gl); const r = PEND; if (r === null) return one.call(gl, mode, count, type, at); PEND = null; const ext = r.n > 1 && renderer.extensions.has('WEBGL_multi_draw') ? renderer.extensions.get('WEBGL_multi_draw') : null;      // (asked for each time: a lost context's is no good after)
    if (ext) ext.multiDrawElementsWEBGL(mode, r.k, 0, type, r.s, 0, r.n); else for (let i = 0; i < r.n; i++) one.call(gl, mode, r.k[i], type, r.s[i]); };
  renderer.renderBufferDirect = function (cam, scene, geometry, material, o, group) {
    if (W === null || cam !== W.cam || scene !== W.scene) return draw.call(this, cam, scene, geometry, material, o, group);
    const r = o.blk; if (r === undefined || r.f !== W.f || r.n < 0) { if (r === undefined && W.on && W.behind(o, material)) return; if (r === undefined || r.n !== -1 || r.f !== W.f || geometry !== r.g || material.wireframe) return draw.call(this, cam, scene, geometry, material, o, group);
      if (r.lv !== null && r.lv[0] > 0) { const F = farOf(geometry); let l = r.lv[0]; while (l > 0 && F.c[l - 1][0] === 0) l--; if (l > 0) { const R = geometry.drawRange, I = geometry.index; R.start = F.s[l - 1][0]; R.count = F.c[l - 1][0]; I.count = R.start + R.count; try { return draw.call(this, cam, scene, geometry, material, o, group); } finally { R.start = 0; R.count = Infinity; I.count = F.full; } } }      // (a thing drawn whole, or a row of one: its short list's after its own)
      if (!wantsJoin(geometry)) return draw.call(this, cam, scene, geometry, material, o, group); joinAt(geometry); try { return draw.call(this, cam, scene, geometry, material, o, group); } finally { joined(geometry, gl); } }
    if (r.n === 0) return; if (geometry !== r.g || material.wireframe) return draw.call(this, cam, scene, geometry, material, o, group);
    const R = geometry.drawRange, c = R.count; R.count = r.tot; PEND = r; const J = wantsJoin(geometry); if (J) joinAt(geometry); try { draw.call(this, cam, scene, geometry, material, o, group); } finally { PEND = null; R.count = c; if (J) joined(geometry, gl); } };
}
// a level's just been made (main.js), all of it: from here on it's drawn this way
export function hideBehindWalls(renderer, scene, room, meshes) {
  blockDraws(renderer); const w = W = new Walls(scene, room, meshes);
  if (room.sightlines) room.sightlines.walls = w; const before = scene.onBeforeRender, after = scene.onAfterRender;
  scene.onBeforeRender = function (r, sc, cam, ...a) { w.begin(cam, r); if (before) before.call(this, r, sc, cam, ...a); };
  scene.onAfterRender = function (...a) { w.end(); if (after) after.apply(this, a); };
  return (room.walls = w);
}
export const letGoWalls = () => { W = null; PEND = null; letGoFar(); };
export const wallsNow = () => W;
