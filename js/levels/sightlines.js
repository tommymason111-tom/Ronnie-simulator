// WHAT CAN BE SEEN FROM WHERE (the AAA pass, the pub's frame time): a building's rooms and the outdoors round it only
// see each other through a few openings (a doorway, windows, a roof lantern). A level says where its rooms are, how
// high their ceilings are and where those openings are, and every piece of it is sorted: inside a room ('I'), outside
// every room ('X': the land, the garden, the car park, the building's own outside walls, the floors over the rooms and
// the roofs), or in between ('B': walls, frames, anything reaching both sides, always drawn). Each time the scene is
// drawn, from wherever the camera is (the player's, a headset's two eyes, a cutscene's, a map's), if it's clearly in a
// room (or clearly out of doors) and none of the openings is in its view, the other side isn't drawn at all. The very
// same picture (tests/sightlines.test.mjs: every pixel, from a sweep of spots), far fewer triangles and draws.
// Big shapes that reach both sides (the land all round) are cut up first, so each part goes with its side; rows of the
// same thing (the level's bulbs, its bottles, a dining room's chairs) are sorted one by one, and only those in view (and
// on the camera's side, or seen through an opening) are drawn.
import * as THREE from './three.js';
import { late, breath } from '../breath.js';
import { MODE, StandIn, track } from './standin.js';

const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _pm = new THREE.Matrix4(), _fr = new THREE.Frustum(), _b = new THREE.Box3(), _c = new THREE.Vector3(), _sp = new THREE.Sphere();

// roomsAt(x, z): in a room (not out of doors); ceilAt(x, z): that room's ceiling; polys: the rooms' outlines (to find the
// walls that face out); portals: every opening you can see through, as its four corners [[x, y, z] x 4] in the middle of
// the wall (any line of sight through a hole crosses that rectangle); holes: [x0, z0, x1, z1] ceiling openings; bcell:
// the size of the patches the in-between pieces are merged in (always drawn: few, big patches)
export function sightlines({ roomsAt, ceilAt, polys, portals: quads, holes = [], bcell = 24, pad = 0.15 }) {
  // each opening: its corners (pushed out by pad all round), the box round it, and the sight lines through it are worked
  // out from the camera each draw: only what's inside that wedge can be seen through it
  const portals = quads.map(q => { const P = q.map(p => new THREE.Vector3(...p)), c = P.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(0.25);
    const u = P[1].clone().sub(P[0]).setLength(pad), v = P[3].clone().sub(P[0]).setLength(pad);      // (corners in order round it: pushed out along both its sides)
    P[0].sub(u).sub(v); P[1].add(u).sub(v); P[2].add(u).add(v); P[3].sub(u).add(v);
    return { P, c, box: new THREE.Box3().setFromPoints(P).expandByScalar(0.02), n: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }; });
  // the walls between a room and the outdoors, in short runs (a stretch with a room on both sides is an inside wall)
  const ext = [];
  for (const P of polys) for (let i = 0; i < P.length; i++) {
    const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L, n = Math.max(1, Math.ceil(L / 0.4));
    for (let k = 0; k < n; k++) { const t0 = k / n * L, t1 = (k + 1) / n * L, tm = (t0 + t1) / 2, mx = ax + ux * tm, mz = az + uz * tm;
      if (roomsAt(mx + uz * 0.3, mz - ux * 0.3) && roomsAt(mx - uz * 0.3, mz + ux * 0.3)) continue;
      ext.push([ax + ux * t0, az + uz * t0, ax + ux * t1, az + uz * t1]); }
  }
  // which side a box is on (sampled every 40cm over its footprint)
  const classify = (x0, z0, x1, z1, y0, y1) => {
    const nx = Math.min(24, Math.ceil((x1 - x0) / 0.4)) + 1, nz = Math.min(24, Math.ceil((z1 - z0) / 0.4)) + 1;
    let nIn = 0, n = 0, lo = Infinity, hi = -Infinity;
    for (let i = 0; i < nx; i++) { const x = nx > 1 ? x0 + (x1 - x0) * i / (nx - 1) : (x0 + x1) / 2;
      for (let j = 0; j < nz; j++) { const z = nz > 1 ? z0 + (z1 - z0) * j / (nz - 1) : (z0 + z1) / 2; n++;
        if (roomsAt(x, z)) { nIn++; const c = ceilAt(x, z); if (c < lo) lo = c; if (c > hi) hi = c; } } }
    if (nIn === n && y1 <= lo + 0.06) return 'I';
    if (nIn === 0) return 'X';
    if (y0 >= hi + 0.005 && !holes.some(h => x1 > h[0] && x0 < h[2] && z1 > h[1] && z0 < h[3])) return 'X';      // (all of it over the ceilings)
    if (y1 < -0.02) return 'X';      // (all of it under the floors)
    return 'B';
  };
  const boxClass = (bb) => classify(bb.min.x, bb.min.z, bb.max.x, bb.max.z, bb.min.y, bb.max.y);
  // where the camera is: 'I' in a room, 'X' out of doors, 'A' by a wall that faces out, or over a ceiling (anything goes)
  const segD2 = (px, pz, e) => { const dx = e[2] - e[0], dz = e[3] - e[1], t = Math.max(0, Math.min(1, ((px - e[0]) * dx + (pz - e[1]) * dz) / (dx * dx + dz * dz || 1))), ex = e[0] + dx * t - px, ez = e[1] + dz * t - pz; return ex * ex + ez * ez; };
  const where = (x, y, z) => { for (let i = 0; i < ext.length; i++) if (segD2(x, z, ext[i]) < 0.25) return 'A';
    if (roomsAt(x, z)) return y > -0.4 && y < ceilAt(x, z) - 0.05 ? 'I' : 'A';
    return 'X'; };
  const VIS = { I: [], X: [] }, SPH = new Map();
  const sphereOf = (o) => { let sp = SPH.get(o); if (sp) return sp; o.updateMatrixWorld(true);
    if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); sp = o.boundingSphere.clone().applyMatrix4(o.matrixWorld); }
    else { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sp = g.boundingSphere.clone().applyMatrix4(o.matrixWorld); }
    SPH.set(o, sp); return sp; };
  // is a sphere in the wedge from the eye through an opening? (planes through the eye and each edge of it)
  const through = (pt, e, sp) => { for (let k = 0; k < 4; k++) { const a = pt.P[k], b = pt.P[(k + 1) % 4], n = pt.n[k];
      n.subVectors(a, e).cross(_v.subVectors(b, e)); if (n.dot(_v.subVectors(pt.c, e)) < 0) n.negate(); const L = n.length(); if (L < 1e-9) continue;
      if (n.dot(_v.subVectors(sp.center, e)) < -sp.radius * L) return false; }
    return true; };
  // (the rows, below, put back too: each one's whole list, in its own order. The list the draw used, packed, stays on the
  // graphics chip and in its own array for the next draw; the full one is swapped back in, nothing copied)
  const SEEN = [], HID = [], restore = () => { for (const o of HID) o.visible = true; HID.length = 0;
    for (const f of FINE) { const o = f.o; o.count = f.n; o.instanceMatrix.array = f.M; if (f.C) o.instanceColor.array = f.C; } };
  const packed = () => { for (const f of FINE) { const o = f.o; o.instanceMatrix.array = f.P; if (f.C) o.instanceColor.array = f.PC; } };
  // rows of one thing, each one on its own: its sphere and side worked out once; each draw the ones that are showing are
  // packed to the front of the list it draws (nothing else ever asks for one of these by its number, and between draws
  // the whole list is back, as it was made: a ray or a test finds every one of them)
  const FINE = [], SIDE = { B: 0, I: 1, X: 2 };
  const addFine = (o) => {
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); o.updateMatrixWorld(true);
    const n = o.count, P = o.instanceMatrix.array, PC = o.instanceColor ? o.instanceColor.array : null, M = P.slice(), C = PC ? PC.slice() : null, sph = new Float32Array(n * 4), cls = new Uint8Array(n);
    for (let i = 0; i < n; i++) { _m.fromArray(M, i * 16).premultiply(o.matrixWorld); _sp.copy(g.boundingSphere).applyMatrix4(_m); sph[i * 4] = _sp.center.x; sph[i * 4 + 1] = _sp.center.y; sph[i * 4 + 2] = _sp.center.z; sph[i * 4 + 3] = _sp.radius + 0.01;
      _b.copy(g.boundingBox).applyMatrix4(_m); cls[i] = SIDE[classify(_b.min.x, _b.min.z, _b.max.x, _b.max.z, _b.min.y, _b.max.y)]; }
    FINE.push({ o, n, M, C, P, PC, sph, cls, list: new Int32Array(n), cur: Int32Array.from({ length: n }, (_, i) => i), shown: n, ordered: true });
  };
  const pack = (f, k) => {      // (the k instances in f.list, written to the front of the mesh's list, if that's not what's there already)
    let same = k === f.shown; for (let j = 0; same && j < k; j++) same = f.list[j] === f.cur[j];
    if (same) return;
    const o = f.o, A = o.instanceMatrix.array, Cl = o.instanceColor ? o.instanceColor.array : null;
    const M = f.M, C = f.C;      // (number by number: a view on the list for each one was 1,000 made a frame, running through the pub)
    for (let j = 0; j < k; j++) { let i = f.list[j] * 16, to = j * 16; for (const end = to + 16; to < end;) A[to++] = M[i++]; if (Cl) { i = f.list[j] * 3; to = j * 3; Cl[to] = C[i]; Cl[to + 1] = C[i + 1]; Cl[to + 2] = C[i + 2]; } }
    o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, Math.max(1, k) * 16); o.instanceMatrix.needsUpdate = true;
    if (Cl) { o.instanceColor.clearUpdateRanges(); o.instanceColor.addUpdateRange(0, Math.max(1, k) * 3); o.instanceColor.needsUpdate = true; }
    for (let j = 0; j < k; j++) f.cur[j] = f.list[j]; f.shown = k;
  };
  const fineAll = () => { for (const f of FINE) { if (f.shown !== f.n || !f.ordered) { for (let i = 0; i < f.n; i++) f.list[i] = i; pack(f, f.n); f.ordered = true; } f.o.count = f.n; } };
  return {
    classify, boxClass, where, ext, lists: VIS, fine: FINE,
    // the merge key for the level's parts (kit.js cellKey): sides never mixed; the in-between pieces in a few big patches
    cellKey: (bb, c, def) => { const cls = boxClass(bb); return cls === 'B' ? 'B' + Math.floor(c.x / bcell) + ',' + Math.floor(c.z / bcell) : cls + def; },
    // sort the level's finished meshes (each one's whole side, or cut up by triangle if it spans both, or one by one)
    async sort(scene, meshes, { cut = () => false, fine = () => false } = {}) {
      let cutN = 0; const note = MODE.on === 1 ? (MODE.sides = MODE.sides || []) : null, known = MODE.on === 2 ? MODE.sides : null;      // (a place that's saved ready made: which side everything's on comes with it, standin.js)
      for (const o of meshes) { if (late()) await breath();
        if (!o.isMesh || o.isSkinnedMesh || !o.frustumCulled || !o.parent) continue;
        if (o.isInstancedMesh && o.count > 1 && fine(o)) { addFine(o); continue; }
        if (known) { const c = known[MODE.s++]; if (c[0] === '/') { for (const [c2, m] of cutAs(o, c.slice(1))) if (c2 !== 'B') { VIS[c2].push(m); sphereOf(m); } cutN++; } else if (c === 'I' || c === 'X') { VIS[c].push(o); sphereOf(o); } continue; }
        let cls = o.userData.cell && 'IXB'.includes(o.userData.cell[0]) ? o.userData.cell[0] : null;
        if (!cls) { o.updateMatrixWorld(true);
          if (o.isInstancedMesh) { if (!o.count) { if (note) note.push('-'); continue; } o.computeBoundingBox(); _b.copy(o.boundingBox).applyMatrix4(o.matrixWorld); }
          else { const g = o.geometry; if (!g || !g.attributes.position) { if (note) note.push('-'); continue; } if (!g.boundingBox) g.computeBoundingBox(); _b.copy(g.boundingBox).applyMatrix4(o.matrixWorld); }
          cls = boxClass(_b); }
        if (cls === 'B' && cut(o)) { const cuts = await cutUp(o, classify); if (note) note.push('/' + cuts.map(c => c[0]).join('')); for (const [c2, m] of cuts) { if (c2 !== 'B') { VIS[c2].push(m); sphereOf(m); } } cutN++; continue; }
        if (note) note.push(cls); if (cls === 'I' || cls === 'X') { VIS[cls].push(o); sphereOf(o); }
      }
      return cutN;
    },
    // before each draw: the side the camera's on is drawn; of the other side, only what's in the wedge through an opening
    // that's in view (none in view: none of it). Only what's showing is hidden, and it's all put back straight after the
    // draw (restore), so nothing else ever finds the level's pieces hidden (a ray, a test, another camera's draw).
    update(camera) {
      restore(); packed(); this.hid = 0; this.fineCut = 0;
      if (this.off) { fineAll(); return 'A'; }
      _c.setFromMatrixPosition(camera.matrixWorld);
      const at = where(_c.x, _c.y, _c.z);
      _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
      SEEN.length = 0; if (at !== 'A') for (const pt of portals) if (_fr.intersectsBox(pt.box)) SEEN.push(pt);
      // the rows, one by one: in view, and on this side or through an opening
      const mine = at === 'I' ? 1 : at === 'X' ? 2 : -1, R = at === 'X' && this.roomReach || Infinity, gone = (sp) => sp.center.distanceTo(_c) - sp.radius > R; this.fineCut = 0;      // (roomReach: how far into the rooms you see from out of doors, where the view out there goes on much further)
      for (const f of FINE) { const o = f.o; if (!o.visible) continue; let k = 0; f.ordered = false;
        for (let i = 0; i < f.n; i++) { const q = i * 4; _sp.center.set(f.sph[q], f.sph[q + 1], f.sph[q + 2]); _sp.radius = f.sph[q + 3];
          if (!_fr.intersectsSphere(_sp) || (this.walls && this.walls.hidesBall(_sp))) continue;      // (or behind a wall: walls.js)
          const cl = f.cls[i]; if (mine > 0 && cl && cl !== mine) { if (gone(_sp)) continue; let on = false; for (let s = 0; s < SEEN.length && !on; s++) on = through(SEEN[s], _c, _sp); if (!on) continue; }
          f.list[k++] = i; }
        pack(f, k); o.count = k; this.fineCut += f.n - k; if (!k) { o.visible = false; HID.push(o); } }
      if (at === 'A') { this.hid = HID.length; return at; }
      for (const o of at === 'I' ? VIS.X : VIS.I) { if (!o.visible) continue;
        let on = false; if (SEEN.length) { const sp = SPH.get(o); if (!gone(sp)) for (let k = 0; k < SEEN.length && !on; k++) on = through(SEEN[k], _c, sp); }
        if (!on) { o.visible = false; HID.push(o); } }
      this.hid = HID.length;
      return at;
    },
    restore,
  };
}

// a shape that reaches both sides, cut into one mesh per side: a plain mesh by its triangles (the same vertex arrays,
// shared, each part its own index), an instanced one by its instances. Returns [[side, mesh], ...] (the original
// mesh keeps one of the parts)
async function cutUp(o, classify) {
  const out = [];
  if (o.isInstancedMesh) {
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); o.updateMatrixWorld(true);
    const by = { I: [], X: [], B: [] };
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); _m.premultiply(o.matrixWorld); _b.copy(g.boundingBox).applyMatrix4(_m); by[classify(_b.min.x, _b.min.z, _b.max.x, _b.max.z, _b.min.y, _b.max.y)].push(i); }
    const keep = by.B.length ? 'B' : by.I.length ? 'I' : 'X'; const col = new THREE.Color();
    for (const side of ['I', 'X', 'B']) { const list = by[side]; if (!list.length) continue;
      const m = side === keep ? o : new THREE.InstancedMesh(g, o.material, list.length);
      const mats = list.map(i => { o.getMatrixAt(i, _m); return _m.clone(); }), cols = o.instanceColor ? list.map(i => { o.getColorAt(i, col); return col.clone(); }) : null;
      if (m !== o) { m.name = o.name; m.renderOrder = o.renderOrder; m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.onBeforeRender = o.onBeforeRender; m.customDepthMaterial = o.customDepthMaterial; m.userData = { ...o.userData };
        m.matrixAutoUpdate = false; m.matrix.copy(o.matrix); m.matrixWorld.copy(o.matrixWorld); o.parent.add(m); }
      m.count = list.length; mats.forEach((mm, k) => m.setMatrixAt(k, mm)); if (cols) cols.forEach((c, k) => m.setColorAt(k, c));
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.boundingBox = null; m.boundingSphere = null; m.computeBoundingSphere();
      out.push([side, m]); }
    return out;
  }
  const g = o.geometry, pos = g.attributes.position, idx = g.index ? g.index.array : null, n = idx ? idx.length : pos.count;
  if ((g.groups && g.groups.length > 1) || (g.morphAttributes && Object.keys(g.morphAttributes).length) || Object.values(g.attributes).some(a => a.isInterleavedBufferAttribute || !a.array)) return [['B', o]];
  o.updateMatrixWorld(true); const M = o.matrixWorld, by = { I: [], X: [], B: [] };
  for (let t = 0; t + 2 < n; t += 3) { if (!(t % 1536) && late()) await breath(); let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let k = 0; k < 3; k++) { _v.fromBufferAttribute(pos, idx ? idx[t + k] : t + k).applyMatrix4(M);
      if (_v.x < x0) x0 = _v.x; if (_v.x > x1) x1 = _v.x; if (_v.y < y0) y0 = _v.y; if (_v.y > y1) y1 = _v.y; if (_v.z < z0) z0 = _v.z; if (_v.z > z1) z1 = _v.z; }
    by[classify(x0, z0, x1, z1, y0, y1)].push(t); }
  const keep = by.B.length ? 'B' : by.I.length ? 'I' : 'X';
  if (by[keep].length * 3 === n) return [[keep, o]];      // (all on one side after all)
  // each side its own shape: its triangles' corners copied out (one corner per triangle corner, as merged level shapes
  // are: memory.js shares the repeats once it's on the chip)
  for (const side of ['I', 'X', 'B']) { const list = by[side]; if (!list.length) continue;
    const ng = new THREE.BufferGeometry();
    for (const key in g.attributes) { if (late()) await breath(); const a = g.attributes[key], sz = a.itemSize, d = new a.array.constructor(list.length * 3 * sz); let w = 0;
      for (const t of list) for (let k = 0; k < 3; k++) { const i = idx ? idx[t + k] : t + k; for (let c = 0; c < sz; c++) d[w++] = a.array[i * sz + c]; }
      const na = new THREE.BufferAttribute(d, sz, a.normalized); na.name = a.name; ng.setAttribute(key, na); }
    ng.userData = { ...g.userData }; ng.computeBoundingSphere(); if (MODE.on) track(ng);
    out.push([side, sideOf(o, ng, side === keep)]); }
  g.dispose();
  return out;
}
// (one side's part of it: the mesh it was, or one more like it)
function sideOf(o, ng, keep) {
  if (keep) { o.geometry = ng; return o; } const m = new THREE.Mesh(ng, o.material);
  m.name = o.name; m.renderOrder = o.renderOrder; m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.onBeforeRender = o.onBeforeRender; m.customDepthMaterial = o.customDepthMaterial; m.userData = { ...o.userData };
  m.matrixAutoUpdate = false; m.matrix.copy(o.matrix); m.matrixWorld.copy(o.matrixWorld); o.parent.add(m); return m;
}
// (the same, in a place that's saved: which sides it has parts on is known. One side: it was all on one after all)
function cutAs(o, sides) {
  if (sides.length === 1) return [[sides, o]]; const keep = sides.includes('B') ? 'B' : sides.includes('I') ? 'I' : 'X', keys = Object.keys(o.geometry.attributes); o.updateMatrixWorld(true);
  return [...sides].map(s => [s, sideOf(o, new StandIn(keys, false), s === keep)]);
}
