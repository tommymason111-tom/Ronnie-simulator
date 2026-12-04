// Level-building kit: furniture made of coloured boxes merged into one mesh,
// walls, textured floors, signs, food spots and lights. Every level returns the
// same "room" object the game uses (bounds, colliders, blockers, spawns...).
import * as THREE from 'three';
import { part, merge, vcLambert, box, cyl } from '../geo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, signTex, signFits, fitText, FONT } from '../textures.js';
import { NavGrid } from '../nav.js';
import { GlowBatch } from './glow.js';
import { meshOf, sp, cushion, guessKind, WOOD, PAINT, FABRIC, LEATHER, METAL } from './surface.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { flushGround } from './ground.js';

export class Kit {
  constructor(scene, bounds) {
    this.scene = scene;
    this.bounds = bounds;            // { x0, x1, z0, z1, y1 }
    this.parts = [];
    this.colliders = [];             // surfaces food can land on / bounce off
    this.blockers = [];              // solid footprints (people walk round them)
    this.shotWalls = [];             // tall walls built at an angle (no collision box of their own), in small upright boxes: what stops a shot (Search & Destroy)
    this.spawns = [];                // where food appears
    this.seats = [];                 // every seat someone can sit on: { x, z, yaw (the way a sitter faces), h (seat top above the floor) }
    this.geoCache = new Map();
  }
  // a coloured box; collide = food can sit on it, block = people/Ronnie can't walk through
  box(w, h, d, x, y, z, color, { collide = false, block = false, rot = null } = {}) {
    const S = (!rot || (!rot[0] && !rot[1] && !rot[2])) && this.segs(w, h, d, x, z);
    const g = part(S ? new THREE.BoxGeometry(w, h, d, ...S) : box(w, h, d), color, [x, y, z], rot || [0, 0, 0]);
    this.parts.push(g);
    if (!rot || (!rot[0] && !rot[1] && !rot[2])) (this.boxRec = this.boxRec || []).push({ g, color, off: [0, 0, 0], min: [x - w / 2, y - h / 2, z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2] });
    if (collide) this.colliders.push({ min: new THREE.Vector3(x - w / 2, y - h / 2, z - d / 2), max: new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2) });
    if (block) this.blockers.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y1: y + h / 2 });
    if (rot && !rot[0] && !rot[2] && rot[1] && h > 1.4 && Math.min(w, d) < 0.6) { const L = Math.max(w, d), c = Math.cos(rot[1]), sn = Math.sin(rot[1]), along = w >= d ? [c, -sn] : [sn, c], n = Math.max(1, Math.ceil(L / 0.25)), t = Math.min(w, d) / 2 + 0.06;
      for (let i = 0; i < n; i++) { const k2 = (i + 0.5) / n - 0.5, px = x + along[0] * L * k2, pz = z + along[1] * L * k2, r = L / n / 2 + t; this.shotWalls.push({ min: new THREE.Vector3(px - r, y - h / 2, pz - r), max: new THREE.Vector3(px + r, y + h / 2, pz + r) }); } }
  }
  // BAKED LIGHT (a level sets k.bakeIn(x, z): where the room's lamps light it): big boxes, walls and floors in there are
  // cut into ~0.9m squares so finish() can brighten each corner near the lamps and darken it away from them
  segs(w, h, d, x, z) {
    if (!this.bakeIn || [w, h, d].filter(v => v > 0.9).length < 2) return null;
    if (![[0, 0], [w / 2 + 0.2, 0], [-w / 2 - 0.2, 0], [0, d / 2 + 0.2], [0, -d / 2 - 0.2]].some(([a, b]) => this.bakeIn(x + a, z + b))) return null;
    return [w, h, d].map(v => Math.min(14, Math.max(1, Math.ceil(v / 0.9))));
  }
  // The bare faces of the room's walls: every tall plain wall box (of these colours) gives its two faces, minus
  // the bits already covered by something tall against them (cladding, shelving, another wall), and only the
  // faces that look into a room. Each face: { axis: 'x' | 'z' (the normal), dir: +1 / -1, c: the face plane,
  // a0, a1: its extent along the wall }.
  wallFaces({ colors, minH = 2.5, inside = () => true, skip = () => false }) {
    const L = this.boxRec || [], out = [];
    for (const r of L) {
      if (!colors.has(r.color) || r.max[1] - r.min[1] < minH || r.min[1] > 0.05) continue;
      const dx = r.max[0] - r.min[0], dz = r.max[2] - r.min[2], alongZ = dz > dx, n = alongZ ? 0 : 2, al = alongZ ? 2 : 0;
      if ((alongZ ? dx : dz) > 0.5 || (alongZ ? dz : dx) < 0.4) continue;
      for (const dir of [-1, 1]) {
        const c = dir > 0 ? r.max[n] : r.min[n], a0 = r.min[al], a1 = r.max[al], mid = (a0 + a1) / 2;
        const px = alongZ ? c + dir * 0.25 : mid, pz = alongZ ? mid : c + dir * 0.25;
        if (!inside(px, pz)) continue;
        let free = [[a0, a1]];
        for (const o of L) {
          if (o === r || o.max[1] - o.min[1] < 1.2 || o.min[1] > 0.5) continue;
          const touches = dir > 0 ? (o.min[n] < c + 0.1 && o.max[n] > c + 0.004) : (o.max[n] > c - 0.1 && o.min[n] < c - 0.004);   // (against it, or a wall crossing it)
          if (!touches) continue;
          const b0 = o.min[al], b1 = o.max[al]; if (b1 <= a0 || b0 >= a1) continue;
          free = free.flatMap(([u, v]) => (b1 <= u || b0 >= v) ? [[u, v]] : [[u, Math.max(u, b0)], [Math.min(v, b1), v]].filter(([p, q]) => q - p > 1e-3));
        }
        for (const [u, v] of free) if (v - u >= 0.3) { const f = { axis: alongZ ? 'x' : 'z', dir, c, a0: u, a1: v }; if (!skip(f)) out.push(f); }
      }
    }
    return out;
  }
  // is the space in front of this bit of a wall face empty (nothing standing there that would hide a picture)?
  clearInFront(f, a0, a1, y0, y1, depth = 0.6) {
    const n = f.axis === 'x' ? 0 : 2, al = f.axis === 'x' ? 2 : 0, lo = f.dir > 0 ? f.c + 0.01 : f.c - depth, hi = f.dir > 0 ? f.c + depth : f.c - 0.01;
    for (const o of this.boxRec || []) { if (o.max[n] <= lo || o.min[n] >= hi || o.max[al] <= a0 || o.min[al] >= a1 || o.max[1] <= y0 || o.min[1] >= y1) continue; return false; }
    for (const b of this.blockers) { const bl = f.axis === 'x' ? [b.x0, b.x1, b.z0, b.z1] : [b.z0, b.z1, b.x0, b.x1]; if (bl[1] <= lo || bl[0] >= hi || bl[3] <= a0 || bl[2] >= a1 || (b.y1 ?? 2) <= y0) continue; return false; }
    return true;
  }
  // Textured boxes (walls, cladding, panelling, bulkheads...) that share a material are merged into one mesh per
  // 8m patch: the same look, far fewer draw calls, and patches out of view are still skipped.
  mergeTexBoxes() {
    const groups = new Map();
    for (const m of this.texMeshes || []) {
      if (m.parent !== this.scene || Array.isArray(m.material)) continue;
      m.updateMatrixWorld(true); const p = m.getWorldPosition(new THREE.Vector3()), key = m.material.uuid + ':' + Math.floor(p.x / 8) + ',' + Math.floor(p.z / 8);
      (groups.get(key) || groups.set(key, []).get(key)).push(m);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const geos = list.map(m => m.geometry.clone().applyMatrix4(m.matrixWorld));
      const g = mergeGeometries(geos, false); if (!g) continue;
      geos.forEach(x => x.dispose());
      const merged = new THREE.Mesh(g, list[0].material); this.scene.add(merged); this.texMeshes.push(merged);
      for (const m of list) { this.scene.remove(m); m.geometry.dispose(); }
    }
    this.texMeshes = (this.texMeshes || []).filter(m => m.parent);      // (forget the ones merged away)
  }
  // Two boxes with a face in exactly the same place flicker ("z-fighting": the GPU can't tell which is in front).
  // Find every such pair (same plane, facing the same way, overlapping) and pull the later box's face in by 1.5mm.
  separateCoplanar() {
    const L = this.boxRec || [], E = 1e-4, EPS = 0.0015, key = (v) => Math.round(v / E);
    let n = 0;
    for (let a = 0; a < 3; a++) for (const side of ['min', 'max']) {
      const buckets = new Map();
      L.forEach((b, i) => { const k = key(b[side][a]); (buckets.get(k) || buckets.set(k, []).get(k)).push(i); });
      for (const ids of buckets.values()) {
        if (ids.length < 2) continue;
        for (let jj = 1; jj < ids.length; jj++) for (let ii = 0; ii < jj; ii++) {
          const A = L[ids[ii]], Bx = L[ids[jj]], o1 = (a + 1) % 3, o2 = (a + 2) % 3;
          const ov1 = Math.min(A.max[o1], Bx.max[o1]) - Math.max(A.min[o1], Bx.min[o1]), ov2 = Math.min(A.max[o2], Bx.max[o2]) - Math.max(A.min[o2], Bx.min[o2]);
          if (ov1 <= 1e-4 || ov2 <= 1e-4) continue;
          // move the face of whichever box is thicker along this axis (the thin one may be a cladding sheet)
          const tA = A.max[a] - A.min[a], tB = Bx.max[a] - Bx.min[a], M = tB >= tA ? Bx : A;
          if (M.max[a] - M.min[a] < EPS * 3) continue;
          const plane = M[side][a], dir = side === 'max' ? -1 : 1, pos = M.g.attributes ? M.g.attributes.position : null;
          if (M.g.isMesh) { const gp = M.g.geometry.attributes.position, c = M.g.position.getComponent(a); for (let i = 0; i < gp.count; i++) if (Math.abs(gp.getComponent(i, a) + c - plane) < 1e-5) gp.setComponent(i, a, gp.getComponent(i, a) + dir * EPS); gp.needsUpdate = true; }
          else if (pos) { for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getComponent(i, a) - plane) < 1e-5) pos.setComponent(i, a, pos.getComponent(i, a) + dir * EPS); pos.needsUpdate = true; }
          M[side][a] += dir * EPS; n++;
        }
      }
    }
    return n;
  }
  cyl(rt, rb, h, x, y, z, color, seg = 16, { block = false, collide = false } = {}) {
    this.parts.push(part(cyl(rt, rb, h, seg), color, [x, y, z]));
    const r = Math.max(rt, rb);
    if (block) this.blockers.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, y1: y + h / 2 });
    if (collide) this.colliders.push({ min: new THREE.Vector3(x - r * 0.7, y - h / 2, z - r * 0.7), max: new THREE.Vector3(x + r * 0.7, y + h / 2, z + r * 0.7) });
  }
  // a box with a texture repeating every `tile` metres (brick pillars, book walls, panelling)
  texBox(w, h, d, x, y, z, tex, { tile = 1, collide = false, block = false, color = 0xffffff } = {}) {
    const key = tex.uuid;
    this.texMats = this.texMats || new Map();
    if (!this.texMats.has(key)) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; this.texMats.set(key, new THREE.MeshLambertMaterial({ map: tex, color, vertexColors: !!this.bakeIn })); }
    const S = this.segs(w, h, d, x, z), g = new THREE.BoxGeometry(w, h, d, ...(S || []));
    // scale UVs per face so the pattern keeps its real-world size
    const uv = g.attributes.uv, nr = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) { const ax = Math.abs(nr.getX(i)) > 0.5 ? [d, h] : Math.abs(nr.getY(i)) > 0.5 ? [w, d] : [w, h]; uv.setXY(i, uv.getX(i) * ax[0] / tile, uv.getY(i) * ax[1] / tile); }
    if (this.bakeIn) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    const m = new THREE.Mesh(g, this.texMats.get(key));
    m.position.set(x, y, z); this.scene.add(m); (this.texMeshes = this.texMeshes || []).push(m);
    (this.boxRec = this.boxRec || []).push({ g: m, min: [x - w / 2, y - h / 2, z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2] });
    if (collide) this.colliders.push({ min: new THREE.Vector3(x - w / 2, y - h / 2, z - d / 2), max: new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2) });
    if (block) this.blockers.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y1: y + h / 2 });
    return m;
  }
  // an axis-aligned wall from (x0,z0) to (x1,z1); one of the two must match
  wall(x0, z0, x1, z1, h, color = 0xe9dcc6, thick = 0.2) {
    const w = Math.max(Math.abs(x1 - x0), thick), d = Math.max(Math.abs(z1 - z0), thick);
    this.box(w, h, d, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, color, { collide: true, block: true });
  }
  floor(x0, z0, x1, z1, tex, y = 0.002, repeat = 1) {
    const S = this.segs(x1 - x0, 1, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2), g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, ...(S ? [S[0], S[2]] : []));
    if (S) { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); }
    const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set((x1 - x0) / repeat, (z1 - z0) / repeat);
    this.floorN = (this.floorN || 0) + 1;
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, vertexColors: !!S, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    if (S) (this.bakeMeshes = this.bakeMeshes || []).push(m);   // (overlapping floors sit at different heights; a big offset here drew floors over the bottoms of walls)
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    this.scene.add(m);
    return m;
  }
  ceiling(color = 0xf2ece2, emissive = 0x6a5e4c) {
    const b = this.bounds;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b.x1 - b.x0, b.z1 - b.z0), new THREE.MeshLambertMaterial({ color, emissive }));
    m.rotation.x = Math.PI / 2; m.position.set((b.x0 + b.x1) / 2, b.y1, (b.z0 + b.z1) / 2);
    this.scene.add(m);
  }
  // a sign / poster (text, or a ready-made texture)
  label(text, w, h, pos, rot, opts = {}) {
    // text signs: drawn sharp, and if the words won't fit at a readable size the sign grows taller (never cut off)
    let tex = opts.tex;
    if (!tex) {
      const W = Math.max(512, Math.min(1024, Math.round(w * 420 / 64) * 64)), size = (opts.size || 64) * W / 512, minPx = Math.max(12, W / w * 0.035);   // ~420px a metre; letters at least 3.5cm tall
      const px = (hh) => Math.max(64, Math.min(2048, Math.round(W * hh / w / 16) * 16));
      const h0 = h; if (!opts.title) for (let i = 0; i < 4 && h < h0 * 1.3 && !signFits(text, W, px(h), size, minPx); i++) h = Math.min(h0 * 1.3, h * 1.1);   // a little taller if it helps
      tex = signTex(text, { w: W, h: px(h), bg: opts.bg, fg: opts.fg, border: opts.border === undefined ? '#c0392b' : opts.border, size, title: opts.title, minSize: 6 });                       // ...then smaller letters: never cut off
    }
    const key = w + 'x' + h;
    if (!this.geoCache.has(key)) this.geoCache.set(key, new THREE.PlaneGeometry(w, h));
    const PO = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
    const mat = opts.glow ? new THREE.MeshBasicMaterial({ map: tex, ...PO }) : new THREE.MeshLambertMaterial({ map: tex, ...PO });
    const m = new THREE.Mesh(this.geoCache.get(key), mat);
    m.position.set(...pos); m.rotation.set(...rot); m.userData.sign = text; m.userData.size = [w, h];
    this.scene.add(m);
    return m;
  }
  // a table with chairs; its top is a food spot. seats: chairs per long side
  table(x, z, w, d, { h = 0.76, top = 0x8a5a2b, legs = 0x4a3020, chairs = 2, chairColor = 0x5a3a22, seat = null, cloth = null, round = false, spots = 2 } = {}) {
    if (round) {
      this.cyl(w / 2, w / 2, 0.04, x, h - 0.02, z, cloth || top, 24, { collide: true });
      this.cyl(0.05, 0.08, h - 0.04, x, (h - 0.04) / 2, z, legs, 10);
      if (cloth) this.cyl(w / 2 + 0.01, w / 2 + 0.06, 0.3, x, h - 0.17, z, cloth, 24);
      this.blockers.push({ x0: x - w / 2, x1: x + w / 2, z0: z - w / 2, z1: z + w / 2, y1: h });
    } else {
      this.box(w, 0.05, d, x, h - 0.025, z, cloth || top, { collide: true, block: true });
      if (cloth) this.box(w + 0.04, 0.25, d + 0.04, x, h - 0.15, z, cloth);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(0.06, h - 0.05, 0.06, x + sx * (w / 2 - 0.08), (h - 0.05) / 2, z + sz * (d / 2 - 0.08), legs);
    }
    // chairs along the long sides
    const alongX = w >= d, n = chairs, len = alongX ? w : d;
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      const t = (i + 0.5) / n - 0.5;
      const cx = alongX ? x + t * len : x + side * (w / 2 + 0.32), cz = alongX ? z + side * (d / 2 + 0.32) : z + t * len;
      this.chair(cx, cz, alongX ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2), chairColor, seat);
    }
    for (let i = 0; i < spots; i++) {
      const t = spots === 1 ? 0 : (i / (spots - 1) - 0.5) * 0.6;
      this.spawns.push(new THREE.Vector3(alongX ? x + t * w : x, h + 0.08, alongX ? z : z + t * d));
    }
  }
  // ry = direction the chair faces (0 = toward -z); every part is rotated with it,
  // so chairs round a round table look right at any angle
  chair(x, z, ry, color = 0x5a3a22, seat = null) {
    // a spindle-back chair: a shaped seat with a rounded front, turned legs splayed a touch with side stretchers, two back
    // posts, a bent top rail, four turned spindles; a buttoned pad if it has one. Wood if it's brown, painted if not.
    const c = Math.cos(ry), s = Math.sin(ry), dark = new THREE.Color(color).multiplyScalar(0.7).getHex(), [kind, gloss] = guessKind(color), K = kind === WOOD ? WOOD : PAINT, G = kind === WOOD ? 0.4 : 0.35;
    const P = (geo, col, lx, y, lz, rot = [0, 0, 0], kd = K, gl = G, grain = null) => this.parts.push(sp(geo, col, kd, [x + lx * c + lz * s, y, z - lx * s + lz * c], [rot[0], ry + rot[1], rot[2]], { gloss: gl, grain }));
    const X1 = new THREE.Vector3(1, 0, 0), Y1 = new THREE.Vector3(0, 1, 0);
    { const g = new RoundedBoxGeometry(0.42, 0.04, 0.41, 2, 0.014), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const lz = q.getZ(i); if (lz > 0) q.setX(i, q.getX(i) * (1 - 0.12 * (lz / 0.205) ** 3)); } g.computeVertexNormals();
      P(g, color, 0, 0.45, 0, [0, 0, 0], K, G, X1); }
    this.seats.push({ x, z, yaw: ry + Math.PI, h: seat ? 0.515 : 0.475 });
    if (seat) { P(cushion(0.37, 0.045, 0.36, 0.018, 0.008), seat, 0, 0.49, 0, [0, 0, 0], FABRIC, 0.08, X1); P(new THREE.SphereGeometry(0.008, 6, 4), new THREE.Color(seat).multiplyScalar(0.7).getHex(), 0, 0.52, 0, [0, 0, 0], FABRIC, 0.1); }
    { const g = new RoundedBoxGeometry(0.44, 0.07, 0.035, 2, 0.012), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const lx = q.getX(i); q.setZ(i, q.getZ(i) - 0.16 * lx * lx); } g.computeVertexNormals();
      P(g, color, 0, 0.92, 0.21, [-0.06, 0, 0], K, G, X1); }                                                      // bent top rail
    const SP = [[0.009, 0], [0.012, 0.05], [0.0095, 0.15], [0.008, 0.3], [0.0075, 0.42]];
    for (const t of [-0.15, -0.05, 0.05, 0.15]) { const g = new THREE.LatheGeometry(SP.map(([r, yy]) => new THREE.Vector2(r, yy)), 7); g.translate(0, -0.21, 0); P(g, color, t, 0.68, 0.2, [-0.06, 0, 0], K, G, Y1); }
    const LG = [[0.016, 0], [0.019, 0.04], [0.021, 0.2], [0.017, 0.24], [0.021, 0.28], [0.02, 0.43]];
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const g = new THREE.LatheGeometry(LG.map(([r, yy]) => new THREE.Vector2(r, yy)), 8); g.translate(0, -0.43, 0); P(g, 0x2a1a10, a * 0.17, 0.43, b * 0.17, [-b * 0.05, 0, a * 0.05], kind === WOOD ? WOOD : PAINT, 0.35, Y1); }
    for (const a of [-1, 1]) { const g = new THREE.CylinderGeometry(0.009, 0.009, 0.36, 7); g.rotateX(Math.PI / 2); P(g, 0x2a1a10, a * 0.18, 0.16, 0, [0, 0, 0], kind === WOOD ? WOOD : PAINT, 0.35, new THREE.Vector3(0, 0, 1)); }
    { const g = new THREE.CylinderGeometry(0.009, 0.009, 0.37, 7); g.rotateZ(Math.PI / 2); P(g, 0x2a1a10, 0, 0.16, 0, [0, 0, 0], kind === WOOD ? WOOD : PAINT, 0.35, X1); }
    for (const a of [-1, 1]) P(new RoundedBoxGeometry(0.035, 0.5, 0.035, 1, 0.01), dark, a * 0.19, 0.69, 0.2, [-0.06, 0, 0], K, G, Y1);   // back posts
  }
  stool(x, z, color = 0x7a1f24, metal = 0x222222, h = 0.75) {
    // a bar stool: a domed buttoned seat with a welt round it, a polished trim ring, a turned column, a foot ring on
    // three spokes, a weighted domed base on the floor
    const P = (geo, col, kind, gloss, y, rot = [0, 0, 0]) => this.parts.push(sp(geo, col, kind, [x, y, z], rot, { gloss }));
    const g = new THREE.LatheGeometry([[0, 0], [0.17, 0], [0.18, 0.02], [0.182, 0.06], [0.17, 0.09], [0.12, 0.11], [0, 0.118]].map(([r, yy]) => new THREE.Vector2(r, yy)), 24);
    P(g, color, LEATHER, 0.5, h - 0.05);                                                                   // the seat
    { const t = new THREE.TorusGeometry(0.181, 0.007, 6, 28); t.rotateX(Math.PI / 2); P(t, new THREE.Color(color).multiplyScalar(0.7).getHex(), LEATHER, 0.45, h - 0.01); }   // its welt
    P(new THREE.SphereGeometry(0.012, 8, 6), new THREE.Color(color).multiplyScalar(0.7).getHex(), LEATHER, 0.6, h + 0.065);
    P(new THREE.CylinderGeometry(0.185, 0.18, 0.025, 24), metal, METAL, 0.8, h - 0.06);                     // trim ring
    P(new THREE.CylinderGeometry(0.06, 0.08, 0.04, 16), metal, METAL, 0.7, h - 0.09);
    P(new THREE.LatheGeometry([[0.03, 0], [0.034, 0.05], [0.028, 0.2], [0.026, h - 0.2], [0.032, h - 0.13], [0.034, h - 0.105]].map(([r, yy]) => new THREE.Vector2(r, yy)), 12), metal, METAL, 0.75, 0.0);
    { const t = new THREE.TorusGeometry(0.15, 0.011, 8, 28); t.rotateX(Math.PI / 2); P(t, metal, METAL, 0.8, 0.3); }   // foot ring
    for (let i = 0; i < 3; i++) { const sg = new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6); sg.rotateZ(Math.PI / 2); sg.translate(0.09, 0, 0); P(sg, metal, METAL, 0.7, 0.3, [0, i * Math.PI * 2 / 3, 0]); }
    P(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.2, 0.012], [0.15, 0.035], [0.05, 0.05], [0, 0.05]].map(([r, yy]) => new THREE.Vector2(r, yy)), 24), metal, METAL, 0.7, 0);   // domed base
    this.blockers.push({ x0: x - 0.18, x1: x + 0.18, z0: z - 0.18, z1: z + 0.18, y1: 0.78 });
  }
  // a warm glowing lamp (no real light: just an emissive shade); batched in finish()
  // fit 'down': a recessed ceiling downlight (a trim ring round a flat glowing lens, not a ball stuck on the ceiling)
  lamp(x, y, z, color = 0xffd9a0, size = 0.18, halo = true, fit = null) {
    if (halo) this.halo(x, fit === 'down' ? y - 0.03 : y, z, Math.min(1.6, size * 7 + 0.12), color);
    this.lamps = this.lamps || new Map();
    if (!this.lamps.has(color)) this.lamps.set(color, []);
    if (fit === 'down') {
      this.parts.push(sp(new THREE.LatheGeometry([[size * 1.35, 0], [size * 2.0, 0], [size * 1.95, 0.008], [size * 1.7, 0.014], [size * 1.4, 0.016]].map(([r, yy]) => new THREE.Vector2(r, yy)), 20), 0xdcdcd6, PAINT, [x, y - 0.017, z], [0, 0, 0], { gloss: 0.35 }));   // the bevelled white trim
      this.parts.push(sp(new THREE.LatheGeometry([[size * 1.2, 0], [size * 1.38, 0.0], [size * 1.38, 0.016]].map(([r, yy]) => new THREE.Vector2(r, yy)), 18), 0x9a9a96, METAL, [x, y - 0.024, z], [0, 0, 0], { gloss: 0.8 }));   // the reflector inside it
      this.lamps.get(color).push([x, y - 0.024, z, size * 1.2, 0.18]);                 // the lens: a flat disc
    } else this.lamps.get(color).push([x, y, z, size]);
  }
  // soft contact darkening on the floor (under tables, round counters): baked ambient occlusion, one draw for the level
  shade(x, y, z, size, k = 1) { (this.shades = this.shades || new GlowBatch(true, 0.5, 1.4, true)).add(x, y + 0.003, z, size, new THREE.Color(k, k, k)); }
  // a soft glow round a light (billboard), and a warm pool of light on a surface
  halo(x, y, z, size, color = 0xffd9a0) { (this.halos = this.halos || new GlowBatch(false, 0.42, 3.0)).add(x, y, z, size * 1.25, color); }   // (wide and soft: a glow, not a white disc)
  pool(x, y, z, size, color = 0xffc070) { (this.pools = this.pools || new GlowBatch(true, 0.42, 1.6)).add(x, y + 0.004, z, size, color); }
  // a pool that only shows at night (weather.js scales it by the lamp light: nothing by day): under outdoor lamp posts, one draw for all
  nightPool(x, y, z, size, color = 0xffe2a0) { (this.npools = this.npools || new GlowBatch(true, 0.85, 1.5)).add(x, y + 0.006, z, size, color); }
  // a real (per-pixel) light: use sparingly, a handful per level
  light(x, y, z, color = 0xffb060, intensity = 4, distance = 7, flicker = 0) {
    const l = new THREE.PointLight(color, intensity, distance, 1.6); l.position.set(x, y, z);     // (a 'virtual' light: the pool in finish() lights the nearest few for real)
    (this.lights = this.lights || []).push({ l, base: intensity, flicker });
    return l;
  }
  // a window in a wall: frame, glazing bars, sill, and a glowing view of outside.
  // ry: which way the window faces into the room (0 = +z, PI = -z, PI/2 = +x, -PI/2 = -x)
  window(x, y, z, w, h, ry, view, { frame = 0xf2ece0, bars = 2, curtains = null } = {}) {
    const c = Math.cos(ry), s = Math.sin(ry), across = Math.abs(c) > 0.5;
    const put = (dw, dh, dd, ox, oy, od, color) => this.box(across ? dw : dd, dh, across ? dd : dw, x + (across ? ox : od * s), y + oy, z + (across ? od * c : ox), color);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: view, color: 0xdddddd }));
    glass.position.set(x - s * 0.005, y, z - c * 0.005); glass.rotation.y = ry; this.scene.add(glass);
    put(w + 0.16, 0.08, 0.1, 0, h / 2 + 0.04, 0.03, frame); put(w + 0.16, 0.08, 0.1, 0, -h / 2 - 0.04, 0.03, frame);
    put(0.08, h, 0.1, -w / 2 - 0.04, 0, 0.03, frame); put(0.08, h, 0.1, w / 2 + 0.04, 0, 0.03, frame);
    for (let i = 1; i <= bars; i++) put(0.03, h, 0.04, -w / 2 + w * i / (bars + 1), 0, 0.02, frame);
    put(w, 0.03, 0.04, 0, 0, 0.02, frame);
    put(w + 0.3, 0.05, 0.22, 0, -h / 2 - 0.1, 0.1, frame);                 // sill
    if (curtains) { put(0.28, h + 0.5, 0.06, -w / 2 - 0.22, 0.1, 0.1, curtains); put(0.28, h + 0.5, 0.06, w / 2 + 0.22, 0.1, 0.1, curtains); put(w + 0.9, 0.06, 0.06, 0, h / 2 + 0.37, 0.12, 0x2a1a10); for (const sx of [-1, 1]) put(0.03, 0.03, 0.16, sx * (w / 2 + 0.38), h / 2 + 0.37, 0.06, 0x2a1a10); }   // (rail on the curtains' tops, on brackets from the wall)
    this.halo(x + s * 0.2, y, z + c * 0.2, Math.max(w, h) * 1.1, 0x9ab8ff);
  }
  // any repeated mesh (e.g. light glows): batched into one instanced draw call per geometry+material
  instance(geo, mat, matrix) {
    this.inst = this.inst || new Map();
    const key = geo.uuid + mat.uuid;
    if (!this.inst.has(key)) this.inst.set(key, { geo, mat, list: [] });
    this.inst.get(key).list.push(matrix.clone());
  }
  flushInstances() {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const geo = new THREE.SphereGeometry(1, 12, 8);
    // every bulb in the level, whatever its colour, in one draw (a colour per bulb)
    const all = []; for (const [color, list] of this.lamps || []) for (const l of list) all.push([color, l]);
    if (all.length) { const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), all.length), col = new THREE.Color();
      all.forEach(([color, [x, y, z, s, fy = 1]], i) => { im.setMatrixAt(i, m4.compose(v.set(x, y, z), q.identity(), sc.set(s, s * fy, s))); im.setColorAt(i, col.set(color).multiplyScalar(0.82)); });   // (a touch under white: the bulb reads as a lit shade, the halo carries the glow)
      im.instanceMatrix.needsUpdate = true; im.name = 'bulbs'; this.scene.add(im); }
    for (const { geo: g, mat, list } of (this.inst || new Map()).values()) {
      const im = new THREE.InstancedMesh(g, mat, list.length);
      list.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true; im.renderOrder = 2; this.scene.add(im);
    }
  }
  // closing walls round the whole level (inside faces)
  perimeter(color = 0xeee6d6) {
    const b = this.bounds, h = b.y1, t = 0.1;
    this.box(b.x1 - b.x0, h, t, (b.x0 + b.x1) / 2, h / 2, b.z0 + t / 2, color);
    this.box(b.x1 - b.x0, h, t, (b.x0 + b.x1) / 2, h / 2, b.z1 - t / 2, color);
    this.box(t, h, b.z1 - b.z0, b.x0 + t / 2, h / 2, (b.z0 + b.z1) / 2, color);
    this.box(t, h, b.z1 - b.z0, b.x1 - t / 2, h / 2, (b.z0 + b.z1) / 2, color);
  }
  finish({ sky = 0xffe6c4, ground = 0x5a3a22, hemiI = 1.6, sun = 0xffe0b0, sunI = 1.6, sunPos = [5, 9, 4], start, board, startFood, spotCount = 30, name, ambient = 0.55, skirt = null } = {}) {
    // skirting boards along the foot of every bare wall (skirt: { color, inside }): a board and a small bevelled lip on top
    if (skirt) for (const f of this.wallFaces({ colors: { has: () => true }, minH: 2.2, inside: skirt.inside || (() => true) })) {
      const L = f.a1 - f.a0, m = (f.a0 + f.a1) / 2;
      for (const [h, t, y] of [[0.1, 0.016, 0.05], [0.014, 0.009, 0.107]]) { const c = f.c + f.dir * t / 2; if (f.axis === 'x') this.box(t, h, L, c, y, m, skirt.color); else this.box(L, h, t, m, y, c, skirt.color); }
    }
    flushGround(this);      // (the level's lawns and verges, one mesh each kind: ground.js)
    this.flushInstances();
    this.mergeTexBoxes();
    this.zfixed = this.separateCoplanar();
    for (const r of this.boxRec || []) r.g = null;      // (only needed to fix the flicker above; kept the shapes alive)
    // contact shadows on the floor under the low furniture people walk round (tables, sofas, counters, bins)
    for (const b of this.blockers) { const w = b.x1 - b.x0, d = b.z1 - b.z0, h = b.y1 ?? 2;
      if (h < 0.35 || h > 1.25 || w > 2.4 || d > 2.4 || w < 0.25 || d < 0.25 || Math.max(w, d) > Math.min(w, d) * 2.6) continue;
      this.shade((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2, Math.max(w, d) * 1.45 + 0.25, 0.75); }
    if (this.shades) this.shades.build(this.scene);
    if (this.pools) this.pools.build(this.scene);
    if (this.npools) { const m = this.npools.build(this.scene); if (m) m.material.userData.night = true; }
    if (this.halos) this.halos.build(this.scene);
    // merge the furniture in 12m patches (not one mesh for the whole level), so patches out of view aren't drawn
    const cells = new Map(), c = new THREE.Vector3();
    for (const p of this.parts) { p.computeBoundingBox(); p.boundingBox.getCenter(c); const w = this.splitX != null && c.x < this.splitX, cs = w ? 6 : 12, key = (w ? 'W' : '') + Math.floor(c.x / cs) + ',' + Math.floor(c.z / cs); (cells.get(key) || cells.set(key, []).get(key)).push(p); }
    bakeAO(this.parts, this.boxRec || []);
    if (this.bakeIn) { const L = [];
      for (const [, list] of this.lamps || []) for (const [x, y, z, sz, fy] of list) L.push([x, y, z, fy ? 0.5 : THREE.MathUtils.clamp(sz * 8, 0.35, 1.2), 4.5]);
      L.push(...(this.bakeLamps || []));
      for (const { l } of this.lights || []) L.push([l.position.x, l.position.y, l.position.z, THREE.MathUtils.clamp(l.intensity / 4, 0.4, 1.5), Math.max(4.5, l.distance * 0.8)]);
      bakeLight(this.parts.map(g => ({ g })).concat((this.texMeshes || []).concat(this.bakeMeshes || []).filter(m => m.parent && m.geometry.attributes.color).map(m => (m.updateMatrixWorld(true), { g: m.geometry, M: m.matrixWorld }))), L, this.bakeIn); }
    for (const list of cells.values()) this.scene.add(meshOf(list));      // (the surface material if anything in the patch says what it's made of: surface.js)
    this.parts = []; cells.clear();
    // see-through leaf cards (outdoor.js foliage): one mesh for the whole level (one draw: they're all cheap cut-outs)
    for (const [mat, list] of this.cards || []) { if (!list.length) continue;
      { const m = new THREE.Mesh(merge(list), mat); m.customDepthMaterial = mat.userData.depth; m.castShadow = true; m.receiveShadow = true; m.userData.foliage = true; if (mat.userData.tick) m.onBeforeRender = mat.userData.tick; this.scene.add(m); } }
    this.cards = null;      // (merged: the separate pieces would otherwise sit in memory for the whole game)
    const hemi = new THREE.HemisphereLight(sky, ground, hemiI);
    this.scene.add(hemi);
    this.scene.add(new THREE.AmbientLight(0xfff0dc, ambient));     // big rooms need a little fill everywhere
    const dl = new THREE.DirectionalLight(sun, sunI); dl.position.set(...sunPos); this.scene.add(dl);
    const lights = this.lights || [];
    const room = {
      name, big: true,
      colliders: this.colliders, shotWalls: this.shotWalls, blockers: this.blockers, spawns: this.spawns, bounds: this.bounds, seats: this.seats,
      hemi, sun: dl, start, board, startFood,
      update(dt) {          // flickering lights (fires, candles)
        this.t = (this.t || 0) + dt;
        for (const L of lights) if (L.flicker) L.l.intensity = L.base * (1 - L.flicker * 0.5 + L.flicker * 0.5 * (Math.sin(this.t * 13) * 0.3 + Math.sin(this.t * 7.3) * 0.4 + Math.sin(this.t * 23) * 0.3));
        this.updateLightPool && this.updateLightPool(dt);
      },
    };
    // LIGHT POOL: a big place has a dozen or more warm lights, and every lit pixel on screen pays for every one of
    // them (twice in a headset). Each light only reaches a few metres, so only the ones near you matter: a fixed
    // handful of real lights is moved to the nearest of them, fading in and out as you walk, and the rest cost nothing.
    if (lights.length) {
      const N = Math.min(lights.length, 5), pool = [], cam = new THREE.Vector3();
      for (let i = 0; i < N; i++) { const p = new THREE.PointLight(0xffffff, 0, 1, 1.6); p.userData.src = null; p.userData.w = 0; this.scene.add(p); pool.push(p); }
      let t = 0, want = [];
      room.updateLightPool = (dt) => {
        const c = room.camera; if (!c) return;
        c.getWorldPosition(cam);
        if ((t -= dt) <= 0) { t = 0.2;
          want = lights.map(L => ({ L, d: Math.max(0, L.l.position.distanceTo(cam) - L.l.distance * 0.75) })).sort((a, b) => a.d - b.d).slice(0, N).map(o => o.L); }
        for (const p of pool) if (p.userData.src && !want.includes(p.userData.src)) p.userData.leaving = true;
        for (const L of want) if (!pool.some(p => p.userData.src === L)) { const free = pool.find(p => !p.userData.src) || pool.find(p => p.userData.leaving && p.userData.w < 0.05); if (free) { free.userData.src = L; free.userData.leaving = false; free.userData.w = 0; } }
        for (const p of pool) { const L = p.userData.src; if (!L) { p.intensity = 0; continue; }
          p.userData.w = THREE.MathUtils.clamp(p.userData.w + (p.userData.leaving ? -dt : dt) * 3, 0, 1);
          if (p.userData.leaving && p.userData.w <= 0) { p.userData.src = null; p.intensity = 0; continue; }
          p.position.copy(L.l.position); p.color.copy(L.l.color); p.distance = L.l.distance; p.intensity = L.l.intensity * p.userData.w; }
      };
    }
    room.foliage = this.foliage || [];      // (every hedge / bush / tree crown footprint [x0, z0, x1, z1]: tests/foliagewalls)
    room.npools = this.npools;
    room.kitLights = { lamps: this.lamps, halos: this.halos, lights, windows: this.wxWindows };      // (weather.js: a warm pool under the outdoor lamps at night)
    room.nav = new NavGrid(room);
    room.tommySpots = room.nav.sampleSpots(spotCount);
    room.zfixed = this.zfixed;
    return room;
  }
}

// ---- shared textures ----
export function carpetTex(base = '#5a1e14', fleck = '#8a3a22', gold = '#b8862e') {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { g.fillStyle = Math.random() < 0.5 ? fleck : 'rgba(0,0,0,0.18)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = gold; g.lineWidth = 3;
    for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
      g.beginPath(); g.moveTo(x + 32, y + 8); g.lineTo(x + 56, y + 32); g.lineTo(x + 32, y + 56); g.lineTo(x + 8, y + 32); g.closePath(); g.stroke();
      g.fillStyle = gold; g.beginPath(); g.arc(x + 32, y + 32, 4, 0, 7); g.fill();
    }
  });
}
export function tileTex(a = '#9a9183', b = '#8a8173', line = '#6d665a', size = 64) {
  return canvasTex(256, 256, (g, w, h) => {
    for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) {
      g.fillStyle = ((x + y) / size) % 2 ? a : b; g.fillRect(x, y, size, size);
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(x + Math.random() * size, y + Math.random() * size, 3, 3); }
    }
    g.strokeStyle = line; g.lineWidth = 2;
    for (let p = 0; p <= w; p += size) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
  });
}
export function woodTex(c = '#7a4e2a') {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, w, 2); for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(40,20,5,0.15)'; g.beginPath(); g.moveTo(0, y + 5 + i * 4); g.bezierCurveTo(80, y + 2 + i * 5, 170, y + 9 + i * 3, w, y + 5 + i * 4); g.stroke(); } }
  });
}
export function brickTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d8cbb4'; g.fillRect(0, 0, w, h);                    // mortar
    const bh = 32, bw = 64;
    for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) {
      const x = c * bw + (r % 2) * bw / 2, y = r * bh;
      const t = Math.random();
      const col = t < 0.4 ? [150, 62, 42] : t < 0.7 ? [168, 78, 50] : t < 0.88 ? [128, 54, 40] : [182, 104, 70];
      g.fillStyle = `rgb(${col.map(v => v + (Math.random() * 16 - 8) | 0).join(',')})`;
      g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 3 + Math.random() * (bw - 8), y + 3 + Math.random() * (bh - 8), 2, 2); }
    }
  });
}
// "library" wallpaper: rows of book spines
export function booksWallTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4a2a16'; g.fillRect(0, 0, w, h);
    const cols = ['#7a1f24', '#2e4a2a', '#1f2f5a', '#8a5a2a', '#5a1a2a', '#3a3a3a', '#a07a3a', '#6a2a1a'];
    for (let row = 0; row < 4; row++) {
      const y0 = row * 128;
      g.fillStyle = '#2a1608'; g.fillRect(0, y0 + 118, w, 10);
      for (let x = 2; x < w - 6;) {
        const bw = 9 + Math.random() * 12, bh = 80 + Math.random() * 32;
        g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(x, y0 + 118 - bh, bw, bh);
        g.fillStyle = 'rgba(212,175,55,0.7)'; g.fillRect(x + 1, y0 + 118 - bh + 10, bw - 2, 3); g.fillRect(x + 1, y0 + 118 - 14, bw - 2, 2);
        x += bw + 1;
      }
    }
  });
}
// cream tongue-and-groove panelling
export function tngTex() {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#f1e9d6'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(120,100,70,0.35)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 2, 0, 1, h); }
  });
}
// honey-oak raised panelling (bar front)
export function oakPanelTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c99a58'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(120,70,20,0.12)'; g.beginPath(); g.moveTo(0, i * 7); g.bezierCurveTo(80, i * 7 + 4, 170, i * 7 - 3, w, i * 7 + 2); g.stroke(); }
    for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(90,50,10,0.45)'; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(255,230,180,0.35)'; g.fillRect(x + 4, 0, 2, h); }
    g.fillStyle = 'rgba(90,50,10,0.4)'; g.fillRect(0, h - 10, w, 10);
  });
}
export { canvasTex, signTex, fitText, FONT };

// a night-time view out of a window: sky, terraced houses with lit windows, a street lamp
export function streetViewTex(seed = 0, day = false) {
  const t = streetViewTex0(seed, day); t.userData.view = { make: (d) => streetViewTex0(seed, d), day };      // (weather.js: the same view by day and by night)
  return t;
}
function streetViewTex0(seed, day) {
  return canvasTex(512, 384, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.7);
    if (day) { sky.addColorStop(0, '#7ec8ff'); sky.addColorStop(1, '#d8f0ff'); } else { sky.addColorStop(0, '#0a1230'); sky.addColorStop(1, '#3a3a6a'); }
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    if (!day) for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect((i * 97 + seed * 31) % w, (i * 53) % (h * 0.4), 2, 2); }
    else for (let i = 0; i < 3; i++) { g.fillStyle = '#fff'; g.beginPath(); g.arc(80 + i * 160 + seed * 20, 60 + i * 15, 26, 0, 7); g.arc(110 + i * 160 + seed * 20, 50 + i * 15, 30, 0, 7); g.fill(); }
    // houses
    for (let i = 0; i < 5; i++) {
      const x = i * 110 - 20 + (seed * 37) % 60, hh = 150 + ((i + seed) % 3) * 30, y = h * 0.78 - hh;
      g.fillStyle = ['#6a3a2a', '#7a4a3a', '#5a4a4a', '#8a5a3a'][(i + seed) % 4]; g.fillRect(x, y, 104, hh);
      g.fillStyle = '#2a1a1a'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 52, y - 40); g.lineTo(x + 110, y); g.fill();
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { g.fillStyle = day ? '#9ec9e0' : ((i + r + c + seed) % 3 ? '#ffd27a' : '#1a1a2a'); g.fillRect(x + 16 + c * 46, y + 24 + r * 60, 28, 34); }
      g.fillStyle = '#3a2416'; g.fillRect(x + 40, y + hh - 50, 24, 50);
    }
    // pavement, road, a parked car, the street lamp
    g.fillStyle = '#5a5a5a'; g.fillRect(0, h * 0.78, w, h * 0.06); g.fillStyle = '#2a2a2e'; g.fillRect(0, h * 0.84, w, h * 0.16);
    g.fillStyle = ['#c62828', '#1565c0', '#2e7d32'][seed % 3]; g.fillRect(260 - seed * 40, h * 0.8, 130, 30); g.fillRect(285 - seed * 40, h * 0.76, 80, 20);
    g.fillStyle = '#111'; g.beginPath(); g.arc(290 - seed * 40, h * 0.88, 13, 0, 7); g.arc(360 - seed * 40, h * 0.88, 13, 0, 7); g.fill();
    g.fillStyle = '#222'; g.fillRect(80, h * 0.3, 6, h * 0.5);
    if (!day) { const gl = g.createRadialGradient(83, h * 0.3, 2, 83, h * 0.3, 90); gl.addColorStop(0, 'rgba(255,210,120,0.9)'); gl.addColorStop(1, 'rgba(255,210,120,0)'); g.fillStyle = gl; g.fillRect(0, 0, 200, h); }
  });
}

// BAKED AMBIENT OCCLUSION: corners, the bottoms of walls and counters, the undersides of tables and the insides of
// shelves darkened in the furniture's own vertex colours, once, while the level is built (no texture, no shader, nothing
// per frame). Each corner of every piece looks out over its face a few ways; whatever solid box (or the ground) those
// looks run into darkens it a little.
const AO_DIRS = (() => { const d = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; d.push([Math.cos(a) * 0.82, 0.57, Math.sin(a) * 0.82]); } d.push([0, 1, 0]); return d; })();
export function bakeAO(parts, boxes, { reach = 0.32, strength = 0.55, floor = 0 } = {}) {
  if (!boxes.length) return;
  const G = 1, grid = new Map(), key = (x, z) => x * 73856093 ^ z * 19349663;
  const BX = new Float32Array(boxes.length * 6); boxes.forEach((b, i) => { BX.set(b.min, i * 6); BX.set(b.max, i * 6 + 3); });
  boxes.forEach((b, i) => { if (b.max[0] - b.min[0] > 40 || b.max[2] - b.min[2] > 40) return;
    for (let x = Math.floor((b.min[0] - reach) / G); x <= Math.floor((b.max[0] + reach) / G); x++) for (let z = Math.floor((b.min[2] - reach) / G); z <= Math.floor((b.max[2] + reach) / G); z++) {
      const k = key(x, z); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); } });
  const solid = (x, y, z, l) => { if (y < floor - 0.002) return true; for (let j = 0; j < l.length; j++) { const o = l[j] * 6;
    if (x > BX[o] && x < BX[o + 3] && y > BX[o + 1] && y < BX[o + 4] && z > BX[o + 2] && z < BX[o + 5]) return true; } return false; };
  const t1 = [0, 0, 0], t2 = [0, 0, 0], NONE = [];
  for (const g of parts) {
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color; if (!P || !N || !C) continue;
    if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius < 0.06) continue;      // (a bottle cap, a fork: too small to see it)
    const pa = P.array, na = N.array, ca = C.array;
    for (let i = 0; i < P.count; i++) {
      const px = pa[i * 3], py = pa[i * 3 + 1], pz = pa[i * 3 + 2], nx = na[i * 3], ny = na[i * 3 + 1], nz = na[i * 3 + 2];
      const l = grid.get(key(Math.floor(px / G), Math.floor(pz / G))) || NONE; if (!l.length && py > reach + floor) continue;
      // a frame round the normal: the looks fan out over the face
      if (Math.abs(ny) < 0.9) { t1[0] = -nz; t1[1] = 0; t1[2] = nx; } else { t1[0] = 1; t1[1] = 0; t1[2] = 0; }
      let m = Math.hypot(t1[0], t1[1], t1[2]) || 1; t1[0] /= m; t1[1] /= m; t1[2] /= m;
      t2[0] = ny * t1[2] - nz * t1[1]; t2[1] = nz * t1[0] - nx * t1[2]; t2[2] = nx * t1[1] - ny * t1[0];
      let hit = 0;
      for (const [a, b, c] of AO_DIRS) {
        const dx = t1[0] * a + nx * b + t2[0] * c, dy = t1[1] * a + ny * b + t2[1] * c, dz = t1[2] * a + nz * b + t2[2] * c;
        const ox = px + nx * 0.015, oy = py + ny * 0.015, oz = pz + nz * 0.015;
        if (solid(ox + dx * reach * 0.45, oy + dy * reach * 0.45, oz + dz * reach * 0.45, l) || solid(ox + dx * reach, oy + dy * reach, oz + dz * reach, l)) hit++;
      }
      if (!hit) continue;
      const k = 1 - strength * Math.pow(hit / AO_DIRS.length, 0.75);
      ca[i * 3] *= k; ca[i * 3 + 1] *= k; ca[i * 3 + 2] *= k;
    }
  }
}

// BAKED LIGHT FALLOFF: the room's lamps (and real lights) brighten the corners of walls, floors and furniture near them
// and the rest falls off into shade, in the vertex colours, once while the level is built (no textures, nothing per frame).
// items: [{ g: geometry with position/normal/color, M: its world matrix (none: already in the world) }]; lamps: [x, y, z, weight, reach]
export function bakeLight(items, lamps, inside, { base = 0.62, gain = 0.85, cap = 1.0 } = {}) {
  if (!lamps.length) return;
  const p = new THREE.Vector3(), n = new THREE.Vector3(), NM = new THREE.Matrix3(), Ls = [];
  let sum = 0, cnt = 0;
  for (const { g, M } of items) {
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color; if (!P || !N || !C) { Ls.push(null); continue; }
    if (M) NM.getNormalMatrix(M);
    const LA = new Float32Array(P.count).fill(-1); Ls.push(LA);
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); if (M) { p.applyMatrix4(M); n.applyMatrix3(NM).normalize(); }
      if (!inside(p.x, p.z)) continue;
      let L = 0;
      for (const [x, y, z, w, R] of lamps) { const dx = x - p.x, dz = z - p.z; if (dx > R || dx < -R || dz > R || dz < -R) continue;
        const dy = y - p.y, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= R) continue;
        const f = 1 - d / R, face = (dx * n.x + dy * n.y + dz * n.z) / (d || 1);
        L += w * f * f * (0.3 + 0.7 * Math.max(0, face)); }
      LA[i] = base + gain * Math.min(L, cap); sum += LA[i]; cnt++;
    }
  }
  // (light moved about, not added: the room keeps its overall brightness, so only the falloff shows)
  const norm = cnt ? cnt / sum : 1;
  items.forEach(({ g }, j) => { const LA = Ls[j]; if (!LA) return; const C = g.attributes.color;
    for (let i = 0; i < LA.length; i++) if (LA[i] >= 0) { const k = Math.min(1.4, LA[i] * norm); C.setXYZ(i, C.getX(i) * k, C.getY(i) * k, C.getZ(i) * k); }
    C.needsUpdate = true; });
}
