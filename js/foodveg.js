// Detailed fruit, veg and bakery: what you see up close (the simple shapes in foods.js are drawn further away), the
// same way as the fast food in foodmodels.js: shaped pieces (smooth profiles turned on a lathe, swept tubes, rounded
// boxes), real shapes (an apple's dimples, a pepper's four lobes, a banana's ridges, a croissant's rolled segments, a
// baguette's slashes with their raised ears), colour painted into every point (streaks, russet, sugar spots, toasting,
// lamination), and how wet or rough each part is for the food surface (foodmodels.js foodMat: an apple's shine, an
// orange's pores, the bread's crumb). All made here in code: no models or pictures to download.
// Each keeps the size, centre and way round of its simple version (so it sits in the hand and flies the same).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, sph, cyl } from './geo.js';
import { specks } from './foodfx.js';
import { merge, surf, noise, lumpy, paint, darken, tube, S, rnd, rr, parts2 } from './foodmodels.js';

const C = (h) => new THREE.Color(h);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
// move/turn/scale a piece that's already painted (so it can be painted in its own coordinates first)
const xf = (g, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => g.applyMatrix4(_m.compose(_p.set(...pos), _q.setFromEuler(_e.set(...rot)), _s.set(...scl)));
// join the seam and the poles (a lathe's or a sweep's repeated points) so the light runs smoothly over them
function weld(g) { g.deleteAttribute('normal'); g.deleteAttribute('uv'); const w = mergeVertices(g, 1e-6); w.computeVertexNormals(); return w; }
// a smooth profile turned round the y axis: control points [r, y] from the bottom up, smoothed into n points, then
// each point's radius shaped by fn(angle, y) (lobes, ribs, pleats)
function turn(pts, n = 32, seg = 48, fn = null) {
  const sp = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getSpacedPoints(n).map(v => new THREE.Vector2(Math.max(0, v.x), v.y));
  sp[0].x = pts[0][0]; sp[sp.length - 1].x = pts[pts.length - 1][0];
  const g = new THREE.LatheGeometry(sp, seg);
  if (fn) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), k = fn(a, y); p.setXYZ(i, x * k, y, z * k); } }
  return weld(g);
}
// a closed tube swept along u (0..1), round v (0..1): fn(u, v) gives the point
function sweep(N, M, fn) {
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) pos.push(...fn(i / N, (j % M) / M));
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return weld(g);
}
// a box with rounded edges and corners (r), finely divided so it can be shaped and painted
function roundBox(w, h, d, r, sx = 24, sy = 8, sz = 12) {
  const g = new THREE.BoxGeometry(w, h, d, sx, sy, sz), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(Math.max(-hw, Math.min(hw, v.x)), Math.max(-hh, Math.min(hh, v.y)), Math.max(-hd, Math.min(hd, v.z))); v.sub(c); if (v.lengthSq() > 0) v.setLength(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); }
  return weld(g);
}
// a leaf: a pointed oval, folded a little along its middle and curled, with a paler midrib (both sides)
function leaf(len, wid, col, pos, rot, curl = 0.3) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(wid * 0.7, len * 0.3, 0, len); sh.quadraticCurveTo(-wid * 0.7, len * 0.3, 0, 0);
  const g = new THREE.ShapeGeometry(sh, 10); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.abs(x) * 0.35 + (y / len) ** 2 * len * curl); }
  return parts2(g, col, pos, rot, [1, 1, 1], (c, v, i) => { if (i) darken(c, 0.15); }).map(q => surf(q, 0.35, 0.2));
}

// ---------------------------------------------------------------- APPLE
export function appleHi() {
  S(301); const p = [];
  const body = turn([[0, -0.027], [0.008, -0.03], [0.018, -0.031], [0.028, -0.026], [0.035, -0.015], [0.0375, 0.0], [0.0365, 0.013], [0.032, 0.024], [0.023, 0.031], [0.013, 0.031], [0.006, 0.027], [0, 0.023]], 40, 56,
    (a, y) => 1 + 0.03 * Math.cos(5 * a) * sstep(0.03, -0.03, y));
  p.push(surf(paint(part(body, 0xc41c1c), (c, v) => {
    const a = Math.atan2(v.z, v.x), h = (v.y + 0.031) / 0.062, n = noise(v.x, v.y, v.z, 140);
    const streak = 0.5 + 0.5 * Math.sin(a * 11 + n * 4 + v.y * 30), side = 0.5 + 0.5 * Math.cos(a - 2.4);
    c.lerp(C(0xe0802a), (0.1 + 0.55 * streak ** 3) * side * (0.5 + 0.5 * (1 - h))); c.lerp(C(0xd8b040), side * side * 0.25 * (1 - h));
    if (Math.hypot(v.x, v.z) < 0.012 && v.y > 0.02) c.lerp(C(0xb8a040), 0.55);           // the stalk's hollow, yellowy
    if (Math.hypot(v.x, v.z) < 0.009 && v.y < -0.026) c.lerp(C(0x6a5a2a), 0.5);           // the bottom's dry bit
    darken(c, Math.max(0, n) * 0.18);
  }), 0.62, 0.12));
  p.push(surf(part(tube([[0, 0.022, 0], [0.0008, 0.032, 0], [0.004, 0.042, 0.001], [0.007, 0.046, 0.002]], 0.0017, 12, 6), 0x5b3a1e), 0.2, 0.5));
  p.push(...leaf(0.026, 0.012, 0x3f8f2d, [0.004, 0.04, 0.001], [0.3, 0, -1.25], 0.25));
  p.push(...specks(body, 90, 0.0006, 0xe8d898, (v) => Math.hypot(v.x, v.z) > 0.012, rnd).map(q => surf(q, 0.55, 0.1)));                                    // pale pores
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; p.push(surf(part(sph(0.0022, 8, 6), 0x4a3a1e, [Math.cos(a) * 0.002, -0.0298, Math.sin(a) * 0.002], [0, -a, 0], [1.5, 0.4, 0.6]), 0.1, 0.8)); }   // the dry calyx underneath
  return merge(p);
}
// ---------------------------------------------------------------- PEAR
export function pearHi() {
  S(311); const p = [];
  const lean = (y) => 0.004 * ((y + 0.046) / 0.092) ** 2;
  const body = turn([[0, -0.044], [0.012, -0.046], [0.026, -0.041], [0.0335, -0.029], [0.034, -0.016], [0.03, -0.002], [0.0235, 0.012], [0.019, 0.024], [0.0165, 0.034], [0.012, 0.042], [0.005, 0.046], [0, 0.0455]], 40, 48);
  { const q = body.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) + lean(q.getY(i))); body.computeVertexNormals(); }
  p.push(surf(paint(part(body, 0xa8c83a), (c, v) => {
    const n = noise(v.x, v.y, v.z, 120), n2 = noise(v.x, v.y, v.z, 520);
    c.lerp(C(0xd8d050), 0.35 + n * 0.3);
    if (v.x > 0.008) c.lerp(C(0xc8602a), Math.min(0.35, (v.x - 0.008) * 18) * (0.6 + n * 0.4));      // a blush on one side
    if (n2 > 0.55) c.lerp(C(0x8a6a30), 0.45);                                                            // russet freckles
    if (v.y > 0.036) c.lerp(C(0x8a7a3a), (v.y - 0.036) * 40);                                           // russet round the top
  }), 0.3, 0.35));
  p.push(surf(part(tube([[0.004, 0.043, 0], [0.0045, 0.052, 0], [0.007, 0.06, 0.001], [0.011, 0.066, 0.002]], 0.0019, 12, 6), 0x5b3a1e), 0.2, 0.6));
  p.push(...specks(body, 80, 0.0006, 0x7a5a2a, () => true, rnd).map(q => surf(q, 0.2, 0.5)));                                                                // brown freckles
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; p.push(surf(part(sph(0.0024, 8, 6), 0x3a2a14, [Math.cos(a) * 0.0022 + 0.0, -0.0452, Math.sin(a) * 0.0022], [0, -a, 0], [1.5, 0.4, 0.6]), 0.1, 0.8)); }   // the dry calyx underneath
  return merge(p);
}
// ---------------------------------------------------------------- ORANGE
export function orangeHi() {
  S(321); const p = [];
  const g = lumpy(new THREE.SphereGeometry(0.036, 64, 44), 0.00032, 430); g.scale(1, 0.96, 1);
  p.push(surf(paint(part(g, 0xf0820e), (c, v) => {
    const n = noise(v.x, v.y, v.z, 90); c.lerp(C(0xff9e2a), 0.3 + n * 0.3);
    const r = Math.hypot(v.x, v.z);
    if (v.y > 0 && r < 0.008) c.lerp(C(0x9a8a2a), (0.008 - r) / 0.008 * 0.6);                  // round the stalk
    if (v.y < 0 && r < 0.006) darken(c, (0.006 - r) / 0.006 * 0.35);                           // the navel
  }), 0.45, 1.0));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; p.push(surf(part(sph(0.004, 8, 6), 0x5a6a22, [Math.cos(a) * 0.0035, 0.0342, Math.sin(a) * 0.0035], [0, -a, 0], [1.5, 0.35, 0.8]), 0.25, 0.4)); }
  p.push(surf(part(cyl(0.0022, 0.0026, 0.004, 8), 0x6a5a22, [0, 0.036, 0]), 0.15, 0.6));
  p.push(...specks(g, 160, 0.0005, 0xd86a08, (v) => v.y > -0.03, rnd).map(q => surf(q, 0.5, 0.6)));                                                      // the peel's oil pits
  { const lf = leaf(0.024, 0.012, 0x2f6e22, [0.001, 0.0372, 0.001], [-1.42, 0.6, 0.1], -0.15); for (const q of lf) paint(q, (c, v) => darken(c, Math.max(0, noise(v.x, v.y, v.z, 600)) * 0.15)); p.push(...lf); }   // a leaf left on the stalk
  return merge(p);
}
// ---------------------------------------------------------------- BANANA (curved in x-y: tip at +x, stalk at -x)
export function bananaHi() {
  S(331); const p = [], R = 0.07, cy = -0.05, s5 = Math.PI / 5;
  const at = (u) => { const a = 0.78 + 1.6 * u; return [Math.cos(a), Math.sin(a)]; };
  const pent = (ph) => { const m = ((ph % (2 * s5)) + 2 * s5) % (2 * s5) - s5; return Math.cos(s5) / Math.cos(m); };
  const rad = (u) => 0.0165 * Math.sqrt(Math.min(1, 0.12 + u / 0.08) * Math.min(1, u / 0.012)) * (1 - 0.52 * sstep(0.72, 1, u)) * (u > 0.975 ? Math.sqrt(Math.max(0, (1 - u) / 0.025)) : 1);
  // a point on the skin at u along, ph round (0 = the outside of the curve), lifted `out` off it
  const where = (u, ph, out = 0) => { const [ca, sa] = at(u), r = rad(u) * (0.55 * pent(ph + 0.3) + 0.45) + out; return [ca * (R + Math.cos(ph) * r), cy + sa * (R + Math.cos(ph) * r), Math.sin(ph) * r]; };
  const g = sweep(120, 40, (u, v) => where(u, v * Math.PI * 2));
  p.push(surf(paint(part(g, 0xf2d23a), (c, v) => {
    const a = Math.atan2(v.y - cy, v.x), u = (a - 0.78) / 1.6, ph = Math.atan2(v.z, Math.hypot(v.x, v.y - cy) - R), n = noise(v.x, v.y, v.z, 300);
    const m = ((ph + 0.3) % (2 * s5) + 2 * s5) % (2 * s5) - s5, edge = sstep(s5 * 0.7, s5, Math.abs(m));
    c.lerp(C(0xe8c028), Math.max(0, noise(v.x, v.y, v.z, 60)) * 0.5);
    c.lerp(C(0xb8a830), edge * 0.5);                                                                   // the five ridges, duller and greener
    c.lerp(C(0xfae27a), (1 - edge) * Math.max(0, Math.cos(ph)) * 0.22);                               // the faces between them, paler
    darken(c, (0.5 + 0.5 * Math.sin(ph * 46 + n * 3)) * 0.06);                                         // fine streaks lengthways
    if (u > 0.78) c.lerp(C(0x9bb83a), sstep(0.78, 1, u) * 0.75);                                       // green towards the stalk
    if (u < 0.03) c.lerp(C(0x4a3a1e), sstep(0.03, 0.006, u) * 0.9);                                    // the black tip
    const br = noise(v.x + 3, v.y, v.z, 70); if (br > 0.5) c.lerp(C(0xa07a34), Math.min(0.45, (br - 0.5) * 2));   // a soft bruise
    const sp = noise(v.x, v.y, v.z, 420); if (sp > 0.62) c.lerp(C(0x4a2a10), Math.min(0.9, (sp - 0.62) * 7)); else if (sp > 0.52) c.lerp(C(0xb88a34), 0.3);  // sugar spots with their halo
  }), 0.3, 0.25));
  // the dry brown nub at the tip
  { const [ca, sa] = at(0.012); p.push(surf(paint(part(lumpy(sph(0.0026, 10, 8), 0.0004, 900), 0x3a2a14, [ca * R, cy + sa * R, 0]), (c, v) => darken(c, Math.max(0, noise(v.x, v.y, v.z, 2000)) * 0.4)), 0.1, 0.9)); }
  // the stalk, carrying on from the neck: square-ish, green-brown, a collar where it starts, its cut end dry and fibrous
  const [ca, sa] = at(1), tx = -sa, ty = ca, sx = ca * R, sy = cy + sa * R, ang = Math.atan2(ty, tx) - Math.PI / 2;
  p.push(surf(paint(part(cyl(0.0042, 0.0058, 0.02, 6, 3), 0x7a8a3a, [sx + tx * 0.007, sy + ty * 0.007, 0], [0, 0, ang]), (c, v) => { const d = (v.x - sx) * tx + (v.y - sy) * ty;
    if (d > 0.0165) c.setHex(0x5a4a26).lerp(C(0x8a7a48), Math.max(0, noise(v.x, v.y, v.z, 3000))); else { c.lerp(C(0x5a6a2a), Math.max(0, noise(v.x, v.y, v.z, 500)) * 0.6); if (d > 0.012) c.lerp(C(0x6a5a2a), 0.4); } }), 0.15, 0.7));
  p.push(surf(part(cyl(0.0056, 0.0072, 0.003, 10), 0x8a9a3a, [sx + tx * 0.0005, sy + ty * 0.0005, 0], [0, 0, ang]), 0.2, 0.5));
  // a sticker: a blue oval with a white rim and a yellow band of tiny lettering (no brand), stuck on the curve
  { const u0 = 0.4, p0 = 0.85, du = 0.055, dp = 0.42, N = 30, out = 0.0003, F = [], cF = [], B = [], cB = [];
    const disk = (a, b) => [a * Math.sqrt(1 - b * b / 2), b * Math.sqrt(1 - a * a / 2)];
    const col = (x, y) => { const e = Math.hypot(x, y); if (e > 0.84) return 0xf4f4ee; if (Math.abs(y) < 0.2 && Math.abs(x) < 0.6) return (Math.sin(x * 52) > 0.3 && Math.abs(y) < 0.11) ? 0x17337a : 0xf6d02e; return e < 0.78 ? 0x1d5cc0 : 0x174a9a; };
    const [c0, s0] = at(u0), spine = new THREE.Vector3(c0 * R, cy + s0 * R, 0), V = (i, j) => { const [x, y] = disk(-1 + 2 * i / N, -1 + 2 * j / N); return [new THREE.Vector3(...where(u0 + x * du, p0 + y * dp, out)), x, y]; };
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), cen = new THREE.Vector3();
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (const tri of [[V(i, j), V(i + 1, j), V(i + 1, j + 1)], [V(i, j), V(i + 1, j + 1), V(i, j + 1)]]) {
      e1.subVectors(tri[1][0], tri[0][0]); e2.subVectors(tri[2][0], tri[0][0]); cen.copy(tri[0][0]).add(tri[1][0]).add(tri[2][0]).divideScalar(3).sub(spine);
      const ord = e1.cross(e2).dot(cen) > 0 ? [0, 1, 2] : [0, 2, 1];
      for (const k of ord) { const [P, x, y] = tri[k], cc = C(col(x, y)); F.push(P.x, P.y, P.z); cF.push(cc.r, cc.g, cc.b); }
      for (const k of [ord[0], ord[2], ord[1]]) { const P = tri[k][0]; B.push(P.x, P.y, P.z); cB.push(0.86, 0.86, 0.82); } }
    for (const [pp, cc, gl] of [[F, cF, 0.75], [B, cB, 0.2]]) { const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); sg.computeVertexNormals(); p.push(surf(sg, gl, 0.05)); } }
  return merge(p);
}
// ---------------------------------------------------------------- TOMATO
export function tomatoHi() {
  S(341); const p = [];
  const body = turn([[0, -0.0255], [0.012, -0.027], [0.024, -0.023], [0.031, -0.012], [0.033, 0.002], [0.031, 0.014], [0.024, 0.0225], [0.012, 0.0265], [0.004, 0.0245], [0, 0.0235]], 36, 64,
    (a, y) => 1 + 0.035 * Math.cos(6 * a) * sstep(-0.02, 0.02, y));
  p.push(surf(paint(part(body, 0xd8231e), (c, v) => { const r = Math.hypot(v.x, v.z), a = Math.atan2(v.z, v.x), n = noise(v.x, v.y, v.z, 120);
    if (v.y > 0.015) c.lerp(C(0xe8501e), (v.y - 0.015) * 40 * 0.5);
    if (v.y > 0.012 && r < 0.022) c.lerp(C(0xf0a040), Math.max(0, Math.cos(6 * a + n * 0.8)) ** 4 * sstep(0.022, 0.009, r) * 0.6);   // the pale star on the shoulders
    if (v.y > 0.02 && r < 0.014) c.lerp(C(0x8a9a2a), sstep(0.014, 0.004, r) * 0.35);                                         // still a bit green round the stalk
    if (v.y < 0 && r < 0.007) c.lerp(C(0xf09070), sstep(0.007, 0.002, r) * 0.55);                                            // the blossom scar
    if (v.y < -0.018 && r < 0.016 && Math.abs(Math.sin(3 * a)) < 0.1) c.lerp(C(0xf06a40), 0.35);                             // fine star lines underneath
    darken(c, Math.max(0, n) * 0.1); }), 0.85, 0.05));
  p.push(...specks(body, 45, 0.00055, 0xf0b850, (v) => v.y > -0.022, rnd).map(q => surf(q, 0.6, 0.1)));                                                  // gold flecks under the skin
  // the calyx: six long pointed sepals, rising off the stalk then curling down onto the skin, paler at the tips
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + rr(-0.15, 0.15), len = rr(0.014, 0.018), wid = 0.0044;
    const sh = new THREE.Shape(); sh.moveTo(-wid * 0.5, 0); sh.quadraticCurveTo(-wid * 0.7, len * 0.35, 0, len); sh.quadraticCurveTo(wid * 0.7, len * 0.35, wid * 0.5, 0); sh.lineTo(-wid * 0.5, 0);
    const g = new THREE.ShapeGeometry(sh, 10), q = g.attributes.position;
    for (let k = 0; k < q.count; k++) { const x = q.getX(k), t = q.getY(k) / len; q.setZ(k, Math.abs(x) * 0.3 + 0.009 * t - 0.0085 * t * t + Math.sin(t * 6 + i) * 0.0005); }
    g.rotateX(-Math.PI / 2); g.rotateY(a);
    p.push(...parts2(g, 0x2e6d22, [0, 0.0248, 0], [0, 0, 0], [1, 1, 1], (c, v, j) => { const r = Math.hypot(v.x, v.z); c.lerp(C(0x5a9a34), sstep(0.004, 0.016, r) * 0.5); darken(c, Math.max(0, noise(v.x, v.y, v.z, 900)) * 0.25 + (j ? 0.2 : 0)); }).map(q2 => surf(q2, 0.3, 0.4))); }
  // the stalk: a short bent stub with a knuckle, its cut end paler
  const st = [[0, 0.0245, 0], [0, 0.029, 0], [0.0008, 0.033, 0.0004], [0.003, 0.0365, 0.0012]];
  p.push(surf(paint(part(tube(st, 0.0017, 12, 8), 0x3a6a22), (c, v) => c.lerp(C(0x6a8a3a), Math.max(0, noise(v.x, v.y, v.z, 1500)) * 0.5)), 0.25, 0.6));
  p.push(surf(part(sph(0.0023, 10, 8), 0x3a6a22, [0.0004, 0.0312, 0.0002], [0, 0, 0], [1, 0.8, 1]), 0.25, 0.6));
  p.push(surf(part(sph(0.0017, 10, 6), 0x9ab870, [0.003, 0.0365, 0.0012], [0, 0, -0.9], [1, 0.35, 1]), 0.1, 0.9));
  return merge(p);
}
// ---------------------------------------------------------------- CUCUMBER (along z, stalk end at -z)
export function cucumberHi() {
  S(351); const p = [];
  const g = turn([[0, -0.095], [0.008, -0.093], [0.014, -0.088], [0.018, -0.078], [0.0198, -0.05], [0.0205, 0], [0.02, 0.05], [0.018, 0.078], [0.013, 0.089], [0.007, 0.094], [0, 0.0955]], 70, 44,
    (a, y) => 1 + 0.028 * Math.cos(9 * a) + 0.035 * Math.max(0, noise(Math.cos(a) * 0.02, y, Math.sin(a) * 0.02, 700) - 0.5));
  g.rotateX(Math.PI / 2);
  p.push(surf(paint(part(g, 0x1f4f1c), (c, v) => {
    const a = Math.atan2(v.y, v.x), n = noise(v.x, v.y, v.z, 160);
    c.lerp(C(0x5f8f3a), Math.max(0, Math.sin(a * 9 + n * 2)) * 0.45 + Math.max(0, v.z - 0.06) * 6);
    if (noise(v.x, v.y, v.z, 900) > 0.7) c.lerp(C(0xc8d890), 0.5);
    if (v.y < -0.012) c.lerp(C(0xb8c070), sstep(-0.012, -0.02, v.y) * 0.55 * sstep(0.085, 0.03, Math.abs(v.z)));   // the pale patch where it lay on the ground                                      // little pale warts
  }), 0.5, 0.4));
  p.push(surf(part(cyl(0.0035, 0.0045, 0.01, 8), 0x8a9a4a, [0, 0, -0.098], [Math.PI / 2, 0, 0]), 0.15, 0.6));
  // raised warts with pale tips all over, and the dried blossom scar at the far end
  for (let i = 0; i < 140; i++) { const z = rr(-0.085, 0.085), a = rnd() * Math.PI * 2, R = 0.0198 * Math.sqrt(Math.max(0.05, 1 - (Math.max(0, Math.abs(z) - 0.06) / 0.035) ** 2));
    p.push(surf(paint(part(new THREE.ConeGeometry(0.0014, 0.0016, 6), 0x2f5f2a, [Math.cos(a) * R, Math.sin(a) * R, z], [0, 0, a - Math.PI / 2]), (c, v) => { if (Math.hypot(v.x, v.y) > R + 0.0008) c.setHex(0xd8e4b0); }), 0.4, 0.2)); }
  p.push(surf(paint(part(lumpy(sph(0.0035, 10, 8), 0.0006, 900), 0x8a8a4a, [0, 0, 0.0952], [0, 0, 0], [1, 1, 0.4]), (c, v) => darken(c, Math.max(0, noise(v.x, v.y, v.z, 2000)) * 0.4)), 0.2, 0.8));
  p.push(...specks(p[0], 90, 0.0008, 0x6a9a4a, () => true, rnd, 0.3).map(q => surf(q, 0.2, 0.3)));   // a bloom of paler wax
  return merge(p);
}
// ---------------------------------------------------------------- PEPPER (a red bell pepper, stalk up)
export function pepperHi() {
  S(361); const p = [];
  const body = turn([[0, -0.036], [0.01, -0.044], [0.021, -0.042], [0.03, -0.031], [0.0355, -0.012], [0.037, 0.008], [0.035, 0.025], [0.027, 0.034], [0.015, 0.036], [0.008, 0.031], [0, 0.03]], 40, 64,
    (a, y) => 1 + 0.085 * Math.cos(4 * a) * (0.6 + 0.4 * sstep(0.02, -0.04, y)) + 0.02 * Math.cos(8 * a));
  { const q = body.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y < -0.03) { const a = Math.atan2(q.getZ(i), q.getX(i)); q.setY(i, y - 0.006 * Math.max(0, Math.cos(4 * a)) * sstep(-0.03, -0.042, y)); } } body.computeVertexNormals(); }
  p.push(surf(paint(part(body, 0xc4160f), (c, v) => { const a = Math.atan2(v.z, v.x); darken(c, Math.max(0, -Math.cos(4 * a)) * 0.22); c.lerp(C(0xe0301a), Math.max(0, noise(v.x, v.y, v.z, 80)) * 0.3); if (v.y > 0.028 && Math.hypot(v.x, v.z) < 0.014) darken(c, 0.25); }), 0.92, 0.05));
  p.push(surf(part(cyl(0.0105, 0.0085, 0.004, 14), 0x2e6d22, [0, 0.0315, 0]), 0.4, 0.4));
  p.push(surf(paint(part(tube([[0, 0.031, 0], [0.0005, 0.04, 0], [0.003, 0.047, 0.001], [0.008, 0.052, 0.002]], 0.0042, 14, 8), 0x3a7a28), (c, v) => { if (v.y > 0.049) c.lerp(C(0x8a9a5a), 0.6); }), 0.35, 0.5));
  // the calyx: five short thick points round the stalk, curling down onto the shoulders; the stalk's ridges
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; p.push(surf(paint(part(sph(0.0045, 10, 6), 0x2e6d22, [Math.cos(a) * 0.0098, 0.0318, Math.sin(a) * 0.0098], [0, -a, -0.35], [1.8, 0.4, 0.9]), (c, v) => c.lerp(C(0x4a8a2a), Math.max(0, noise(v.x, v.y, v.z, 700)) * 0.5)), 0.4, 0.4)); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; p.push(surf(part(tube([[Math.cos(a) * 0.0040, 0.034, Math.sin(a) * 0.0040], [Math.cos(a) * 0.0041 + 0.0005, 0.04, Math.sin(a) * 0.0041], [Math.cos(a) * 0.0036 + 0.003, 0.047, Math.sin(a) * 0.0036 + 0.001]], 0.0009, 10, 4), 0x2e6a20), 0.4, 0.4)); }
  return merge(p);
}
// ---------------------------------------------------------------- BROCCOLI (still cross, still has his googly eyes)
export function broccoliHi() {
  S(371); const p = [];
  p.push(surf(paint(part(turn([[0, -0.068], [0.0165, -0.066], [0.0155, -0.04], [0.013, -0.015], [0.014, 0.0], [0, 0.002]], 16, 20), 0x9ccc65), (c, v) => { if (v.y < -0.064) c.setHex(0xd8e8a8); c.lerp(C(0x7aa84a), Math.max(0, noise(v.x, v.y, v.z, 200)) * 0.5); }), 0.25, 0.4));
  const blobs = [[0, 0.03, 0, 0.034], [0.028, 0.018, 0.01, 0.026], [-0.026, 0.02, 0.008, 0.026], [0.006, 0.02, 0.028, 0.025], [0.004, 0.018, -0.027, 0.025]];
  for (const [x, y, z] of blobs.slice(1)) p.push(surf(part(tube([[0, -0.006, 0], [x * 0.4, y * 0.3, z * 0.4], [x * 0.75, y * 0.7, z * 0.75]], 0.0055, 8, 8), 0x8cbc55), 0.25, 0.4));
  blobs.forEach(([x, y, z, r], i) => {
    const g = lumpy(new THREE.IcosahedronGeometry(r, 4), r * 0.14, 260 * 0.034 / r);
    p.push(surf(paint(part(g, 0x2b5e1f, [x, y, z]), (c, v) => { const n = noise(v.x, v.y, v.z, 420), d = Math.hypot(v.x - x, v.y - y, v.z - z) / r;
      if (n > 0.25) c.lerp(C(0x4f8a33), 0.6); else if (n < -0.35) c.lerp(C(0x22483a), 0.6); if (noise(v.x, v.y, v.z, 1100) > 0.82) c.lerp(C(0xa8b040), 0.5); darken(c, Math.max(0, 0.9 - d) * 0.8); }), 0.1, 1.0));
  });
  // angry googly eyes + eyebrows
  for (const s of [-1, 1]) {
    p.push(surf(part(sph(0.011, 14, 10), 0xffffff, [s * 0.013, 0.03, 0.03]), 0.9, 0));
    p.push(surf(part(sph(0.005, 10, 8), 0x000000, [s * 0.012, 0.029, 0.04]), 0.95, 0));
    p.push(surf(part(new THREE.CapsuleGeometry(0.0022, 0.013, 3, 8).rotateZ(Math.PI / 2), 0x0b2a0b, [s * 0.013, 0.045, 0.036], [0, 0, s * -0.5]), 0.3, 0.3));
  }
  // the florets: each head a dome of tight little buds (hundreds of beads, mixed greens, a few yellowing) over its lumpy base
  blobs.forEach(([x, y, z, r], bi) => { const n = Math.round(r * 2600);
    for (let i = 0; i < n; i++) { const u = rnd(), th = Math.acos(1 - u * 1.25), ph = rnd() * Math.PI * 2, d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)], br = r * rr(0.13, 0.2), rr0 = r * (0.97 + rr(-0.04, 0.03)), bx = x + d[0] * rr0, by = y + d[1] * rr0, bz = z + d[2] * rr0;
      if (Math.min(Math.hypot(bx - 0.013, by - 0.034, bz - 0.032), Math.hypot(bx + 0.013, by - 0.034, bz - 0.032)) < 0.017) continue;      // (keep his eyes clear)
      p.push(surf(paint(part(new THREE.IcosahedronGeometry(br, 1), [0x2f6a22, 0x3a7a2a, 0x24561c, 0x447f30][i % 4], [x + d[0] * rr0, y + d[1] * rr0, z + d[2] * rr0], [rnd() * 3, rnd() * 3, 0]),
        (c, v) => { if (noise(v.x, v.y, v.z, 1600) > 0.75) c.lerp(C(0x9aa83a), 0.4); }), 0.12, 0.9)); } });
  return merge(p);
}
// ---------------------------------------------------------------- CARROT (along z: tip at +z, leaves at -z)
export function carrotHi() {
  S(381); const p = [];
  const g = turn([[0.0, -0.072], [0.012, -0.0712], [0.0175, -0.066], [0.0185, -0.05], [0.017, -0.02], [0.014, 0.01], [0.01, 0.035], [0.0058, 0.055], [0.0022, 0.068], [0, 0.071]], 70, 32,
    (a, y) => 1 - 0.07 * Math.abs(Math.sin(y * 260 + Math.sin(a * 3) * 1.5)) ** 14 + 0.02 * noise(Math.cos(a), y, Math.sin(a), 30));
  g.rotateX(Math.PI / 2);
  p.push(surf(paint(part(g, 0xf07a1a), (c, v) => { const n = noise(v.x, v.y, v.z, 150); c.lerp(C(0xff9a3a), Math.max(0, n) * 0.4); if (v.z < -0.066) c.lerp(C(0x9a8a2a), 0.6); if (noise(v.x * 0.3, v.y * 0.3, v.z * 3, 260) > 0.6) darken(c, 0.18); }), 0.35, 0.6));
  // the leafy top: a few feathery stalks splaying out, little leaves along them
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + rr(-0.3, 0.3), sp = rr(0.006, 0.014), L = rr(0.035, 0.05);
    const tip = [Math.cos(a) * sp * 2, Math.sin(a) * sp * 2, -0.07 - L];
    p.push(surf(part(tube([[Math.cos(a) * 0.003, Math.sin(a) * 0.003, -0.068], [Math.cos(a) * sp, Math.sin(a) * sp, -0.07 - L * 0.5], tip], 0.0013, 10, 5), 0x4a9a3a), 0.3, 0.3));
    for (let k = 0; k < 6; k++) { const t = 0.42 + k * 0.115; p.push(surf(part(sph(0.004 - k * 0.0003, 8, 5), [0x3f8f2d, 0x2e7d32, 0x55a83f][k % 3], [tip[0] * t + (k % 2 ? 0.002 : -0.002), tip[1] * t, -0.07 - L * t], [rnd() * 3, a, 0], [1.6, 0.3, 0.8]), 0.3, 0.4)); } }
  // fine root hairs, the little pits they grow from, and a bit of soil left near the top
  { const q = p[0].attributes.position, nm = p[0].attributes.normal, P = new THREE.Vector3(), N = new THREE.Vector3();
    for (let i = 0, n = 0; n < 18 && i < 400; i++) { const j = Math.floor(rnd() * q.count); P.fromBufferAttribute(q, j); if (P.z < -0.04 || P.z > 0.06) continue; N.fromBufferAttribute(nm, j).normalize(); n++;
      const L = rr(0.002, 0.005); p.push(surf(part(tube([[P.x - N.x * 0.0005, P.y - N.y * 0.0005, P.z], [P.x + N.x * L * 0.5, P.y + N.y * L * 0.5, P.z + L * 0.2], [P.x + N.x * L, P.y + N.y * L, P.z + L * 0.5]], 0.00022, 6, 3), 0xf0d0a0), 0.1, 0.5)); } }
  p.push(...specks(p[0], 70, 0.0007, 0xc8581a, () => true, rnd, 0.4).map(q => surf(q, 0.2, 0.6)));
  p.push(...specks(p[0], 25, 0.0009, 0x6a4a2a, (v) => v.z < -0.05, rnd, 0.5).map(q => surf(q, 0.05, 1)));
  return merge(p);
}
// ---------------------------------------------------------------- CELERY (a stick along z, its leaves at -z)
export function celeryHi() {
  S(391); const p = [];
  const g = sweep(40, 40, (u, v) => {
    const uu = Math.min(1, Math.max(0, (u - 0.02) / 0.96)), z = -0.1 + 0.2 * uu, k = (u < 0.02 || u > 0.98) ? 0 : 1, ph = v * Math.PI * 2;
    const r = (0.0125 + 0.0022 * uu) * (1 + 0.06 * Math.cos(12 * ph)) * (1 - 0.6 * Math.max(0, Math.sin(ph)) ** 3);
    return [Math.cos(ph) * r * 1.15 * k, Math.sin(ph) * r * k, z];
  });
  p.push(surf(paint(part(g, 0xa8cf6a), (c, v) => { const ph = Math.atan2(v.y, v.x); darken(c, Math.max(0, -Math.cos(12 * ph)) * 0.18); c.lerp(C(0xd8e8b0), sstep(0.04, 0.1, v.z) * 0.6); if (v.z > 0.098) c.setHex(0xc8dc98); }), 0.4, 0.35));
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.006, y = 0.004 + (i % 2) * 0.004;
    p.push(surf(part(tube([[x * 0.4, 0.002, -0.096], [x, y, -0.106], [x * 1.4, y + 0.003, -0.114]], 0.0016, 6, 5), 0x8abf4a), 0.3, 0.3));
    p.push(surf(paint(part(lumpy(new THREE.IcosahedronGeometry(0.009, 2), 0.0022, 400), 0x4f9a2f, [x * 1.5, y + 0.004, -0.12], [rnd(), rnd(), rnd()], [1, 0.35, 1.2]), (c, v) => c.lerp(C(0x7ac04a), Math.max(0, noise(v.x, v.y, v.z, 500)) * 0.6)), 0.3, 0.5)); }
  // flat-leaf celery leaves on the stalk tips, and the cut end's ring of fibres
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.006, y = 0.004 + (i % 2) * 0.004; p.push(...leaf(0.022, 0.016, [0x4f9a2f, 0x5aa83a, 0x468a28][i % 3], [x * 1.4, y + 0.003, -0.114], [-Math.PI / 2 + rr(-0.4, 0.4), rr(-0.6, 0.6), rr(-0.5, 0.5)], 0.35)); }
  for (let i = 0; i < 12; i++) { const ph = i / 12 * Math.PI * 2, r = 0.0118 * (1 - 0.6 * Math.max(0, Math.sin(ph)) ** 3); p.push(surf(part(sph(0.0011, 6, 4), 0x8ab85a, [Math.cos(ph) * r * 1.1, Math.sin(ph) * r, 0.1002], [0, 0, 0], [1, 1, 0.3]), 0.3, 0.2)); }
  // the stringy fibres standing proud along the ribs, pale flecks and a few brown scars
  for (let j = 0; j < 12; j++) { const ph = j / 12 * Math.PI * 2; if (Math.sin(ph) > 0.3) continue; const pts = [];
    for (let k = 0; k <= 12; k++) { const uu = 0.03 + 0.94 * k / 12, z = -0.1 + 0.2 * uu, r = (0.0125 + 0.0022 * uu) * 1.06 * (1 - 0.6 * Math.max(0, Math.sin(ph)) ** 3); pts.push([Math.cos(ph) * r * 1.15, Math.sin(ph) * r, z]); }
    p.push(surf(part(tube(pts, 0.0005, 40, 4), 0xc0dc90), 0.4, 0.2)); }
  p.push(...specks(p[0], 60, 0.0006, 0xd8e8b0, () => true, rnd).map(q => surf(q, 0.3, 0.2)));
  p.push(...specks(p[0], 7, 0.0013, 0x8a7a3a, (v) => v.z > -0.08, rnd, 0.3).map(q => surf(q, 0.05, 0.8)));
  return merge(p);
}
// ---------------------------------------------------------------- BRUSSELS SPROUT (layered leaves)
export function sproutHi() {
  S(401); const p = [];
  p.push(surf(paint(part(sph(0.0205, 28, 20), 0x9ccc65), (c, v) => c.lerp(C(0xc8e08a), Math.max(0, noise(v.x, v.y, v.z, 160)) * 0.5)), 0.35, 0.3));
  // leaves wrapped from the stalk up over the top, each one further out than the last, their edges curling away, veins
  // fanning out from the base; both sides drawn (the inside of a leaf is paler), the outermost one peeling loose
  for (let i = 0; i < 10; i++) {
    const loose = i === 9, r = loose ? 0.0262 : 0.0212 + i * 0.0009, t0 = loose ? 0.95 : 0.12 + i * 0.085, tl = Math.PI - t0 - (loose ? 0.5 : 0.35), pw = loose ? 2.2 : rr(1.9, 2.4);
    const g = new THREE.SphereGeometry(r, 30, 16, 0, pw, t0, tl), q = g.attributes.position;
    for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), z = q.getZ(k), th = Math.acos(Math.max(-1, Math.min(1, y / r))), ph = Math.atan2(-z, x);
      const edge = Math.max(0, 1 - (th - t0) / 0.25) + Math.max(0, 1 - Math.min(Math.abs(ph), Math.abs(ph - pw)) / 0.3) * 0.5, s = 1 + edge * (loose ? 0.12 : 0.03); q.setXYZ(k, x * s, y * s, z * s); }
    const col = [0x6a9e2f, 0x7cb342, 0x5a8e2a][i % 3], pieces = parts2(g, loose ? 0x4e8a28 : col, [0, 0, 0], [0, 0, 0], [1, 1, 1], (c, v, j) => {
      const th = Math.acos(Math.max(-1, Math.min(1, v.y / Math.hypot(v.x, v.y, v.z)))), a = Math.atan2(v.z, v.x);
      if (j) { c.lerp(C(0xd0e8a8), 0.55); return; }                                                                           // the leaf's pale inside
      c.lerp(C(0xb8d888), Math.max(0, 1 - (th - t0) / 0.18) * 0.6);                                                          // the pale curled edge
      const vn = Math.abs(Math.sin(a * 9 + (th - t0) * 2)); if (vn < 0.3) c.lerp(C(0xc8e49a), (1 - vn / 0.3) * 0.3);                                         // veins
      darken(c, Math.max(0, noise(v.x, v.y, v.z, 300)) * 0.12 + sstep(0.6, 2.4, th) * 0.12); });
    const rot = loose ? [0.25, 4.1, 0.1] : [rr(-0.12, 0.12), i * 2.4, rr(-0.12, 0.12)];
    for (const piece of pieces) { xf(piece, [0, 0, 0], rot); p.push(surf(piece, 0.45, 0.35)); }
  }
  // the cut stalk: pale green, its cut face white-green
  p.push(surf(paint(part(cyl(0.0065, 0.0085, 0.012, 14), 0xc5e1a5, [0, -0.026, 0]), (c, v) => { if (v.y < -0.031) { c.setHex(0xe6f0d0); } else c.lerp(C(0x8ab860), Math.max(0, noise(v.x, v.y, v.z, 900)) * 0.4); }), 0.2, 0.4));
  // yellowing flecks on the outer leaves and a few brown marks on the loose one
  for (const k of [13, 15, 17]) p.push(...specks(p[k], 8, 0.0026, 0x9cc058, () => true, rnd, 0.15).map(q => surf(q, 0.3, 0.3)));
  p.push(...specks(p[19], 6, 0.0014, 0x8a7a3a, () => true, rnd, 0.3).map(q => surf(q, 0.1, 0.8)));
  return merge(p);
}
// ---------------------------------------------------------------- CAULIFLOWER (white curd in its green leaves)
export function cauliflowerHi() {
  S(411); const p = [];
  // the leaves wrapped round the bottom, pale veins
  for (let i = 0; i < 5; i++) { const g = new THREE.SphereGeometry(0.043, 18, 12, 0, 1.6, Math.PI * 0.42, Math.PI * 0.5);
    p.push(...parts2(g, 0x4f8a30, [0, -0.004, 0], [0, i * 1.26, 0], [1, 1, 1], (c, v, j) => { const a = Math.atan2(v.z, v.x); if (Math.abs(Math.sin(a * 9 + v.y * 60)) > 0.93) c.lerp(C(0xc8e0a0), 0.7); if (v.y < -0.035) c.lerp(C(0xa8c880), 0.5); if (j) darken(c, 0.1); }).map(q => surf(q, 0.35, 0.3))); }
  p.push(surf(part(sph(0.03, 18, 12), 0xd8e0b0, [0, 0.0, 0], [0, 0, 0], [1, 0.75, 1]), 0.1, 0.5));
  // the curd: florets packed into a dome, each one knobbly, creamy, shadowed where they meet
  const fl = [[0, 0.026, 0, 0.022]]; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; fl.push([Math.cos(a) * 0.022, 0.012, Math.sin(a) * 0.022, 0.019]); }
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; fl.push([Math.cos(a) * 0.013, 0.024, Math.sin(a) * 0.013, 0.016]); }
  for (const [x, y, z, r] of fl) {
    const g = lumpy(new THREE.IcosahedronGeometry(r, 4), r * 0.12, 0.6 / r);
    p.push(surf(paint(part(g, 0xf3ecd2, [x, y, z], [0, 0, 0], [1, 0.85, 1]), (c, v) => { const d = Math.hypot(v.x - x, (v.y - y) / 0.85, v.z - z) / r; darken(c, Math.max(0, 0.93 - d) * 1.1); if (noise(v.x, v.y, v.z, 350) > 0.4) c.lerp(C(0xe8dca8), 0.4); }), 0.12, 1.0));
  }
  // fine knobbles on the curd, a couple of brown spots, and thick pale midribs up the leaves
  const curd = p.slice(-13); for (const q of curd) { p.push(...specks(q, 20, 0.0012, 0xfaf4dc, () => true, rnd, 0.6).map(s2 => surf(s2, 0.12, 1.0))); }
  for (const q of [curd[0], curd[4]]) p.push(...specks(q, 2, 0.002, 0xa08a50, () => true, rnd, 0.3).map(s2 => surf(s2, 0.1, 0.8)));
  for (let i = 0; i < 5; i++) { const pts = []; for (let k = 0; k <= 8; k++) { const th = Math.PI * (0.45 + 0.45 * k / 8), ph = 0.8, r = 0.0438; pts.push(new THREE.Vector3(-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th) - 0.004, r * Math.sin(ph) * Math.sin(th)).applyAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.26).toArray()); }
    p.push(surf(part(tube(pts, 0.0014, 24, 5), 0xd8ecc0), 0.3, 0.3)); }
  return merge(p);
}

// ---------------------------------------------------------------- CROISSANT (a crescent of rolled pastry, flat on x-z)
export function croissantHi() {
  S(501); const p = [], K = 9, R = 0.035, A = Math.PI * 1.15;
  for (let i = 0; i < K; i++) {
    const t = i / (K - 1), a = (0.03 + 0.94 * t) * A, s = 0.0215 * (0.42 + 0.58 * Math.sin(Math.PI * t) ** 0.8), len = i === 0 || i === K - 1 ? 0.016 : 0.0135;
    // each roll: the pastry's layers as real grooves running round it (the light catches every one), a few lifting at the edge
    const sg = lumpy(new THREE.SphereGeometry(1, 34, 24), 0.025, 6), q = sg.attributes.position, ph = rr(0, 6);
    for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), z = q.getZ(k), ring = Math.atan2(y, z), w = Math.sin(ring * 4 + x * 2 + ph);
      const f = 1 - 0.055 * Math.max(0, w) ** 8 + 0.018 * Math.max(0, -w) ** 2 * (y > 0 ? 1 : 0.4) + 0.012 * noise(x, y, z, 9); q.setXYZ(k, x * f, y * f, z * f); }
    sg.computeVertexNormals();
    const g = part(sg, 0xd88a2e);
    paint(g, (c, v) => {
      const ring = Math.atan2(v.y, v.z), w = Math.sin(ring * 4 + v.x * 2 + ph);
      if (v.y > 0.1) c.lerp(C(0xa8581a), v.y * 0.55); else c.lerp(C(0xf0c070), Math.min(1, -v.y + 0.1) * 0.55);
      if (w > 0.75) c.lerp(C(0xf2c27a), (w - 0.75) * 2.2); else if (w < -0.6 && v.y > 0) darken(c, 0.12);   // pale dough deep in each groove, browner ridges
      if (Math.abs(v.x) > 0.82) c.lerp(C(0xf2cc80), (Math.abs(v.x) - 0.82) * 3.5);    // the paler dough where each roll tucks into the next
      if (v.y > 0.4 && noise(v.x, v.y, v.z, 14) > 0.45) darken(c, 0.14);              // the egg wash browned unevenly
    });
    xf(g, [R * Math.cos(a), 0.0015, R * Math.sin(a)], [0, -(a + Math.PI / 2), 0], [len, s * 0.78, s]);
    p.push(surf(g, 0.5, 0.6));
  }
  const m = merge(p); m.rotateY(Math.PI * 0.07 + Math.PI); m.translate(0, 0, 0.012); return m;
}
// ---------------------------------------------------------------- BAGUETTE (along x, slashed along the top)
export function baguetteHi() {
  S(511); const p = [];
  const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; const y = -0.154 + 0.308 * t, e = Math.min(1, (0.154 - Math.abs(y)) / 0.03); pts.push([0.024 * Math.sqrt(Math.max(0, e * (2 - e))), y]); }
  const g = turn(pts, 110, 48, (a, y) => 1 + 0.03 * noise(Math.cos(a) * 0.02, y, Math.sin(a) * 0.02, 120));
  g.rotateZ(Math.PI / 2); g.scale(1, 0.8, 1.05);
  const slash = (x, z) => { let best = null; for (let i = 0; i < 5; i++) { const dx = x - (-0.11 + i * 0.055), L = dx * Math.cos(0.5) - z * Math.sin(0.5), W = dx * Math.sin(0.5) + z * Math.cos(0.5), w = 0.0058 * Math.sqrt(Math.max(0, 1 - (L / 0.027) ** 2)); if (w > 0) { const k = Math.abs(W) / w; if (!best || k < best) best = k; } } return best; };
  { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y < 0.008) continue; const k = slash(q.getX(i), q.getZ(i)); if (k === null) continue;
    if (k < 1) q.setY(i, y - 0.0032 * (1 - k * k)); else if (k < 1.5) q.setY(i, y + 0.0012 * Math.sin((k - 1) / 0.5 * Math.PI)); } g.computeVertexNormals(); }
  p.push(surf(paint(part(g, 0xc98a3c), (c, v) => {
    const n = noise(v.x, v.y, v.z, 140); darken(c, Math.max(0, v.y) * 12 + n * 0.08); c.lerp(C(0xe0a858), Math.max(0, -v.y) * 25);
    const k = v.y > 0.008 ? slash(v.x, v.z) : null;
    if (k !== null && k < 1) c.set(0xf0d6a0).lerp(C(0xe0b870), k);               // the open cut: pale crumb-coloured crust
    else if (k !== null && k < 1.5) darken(c, 0.32);                              // its ear, baked darker
    else if (v.y > 0.01 && noise(v.x, v.y, v.z, 700) > 0.62) c.lerp(C(0xf3ead8), 0.45);   // a dusting of flour
  }), 0.12, 1.0));
  p.push(...specks(p[0], 60, 0.0012, 0x7a4416, (v) => v.y > 0, rnd, 0.35).map(q => surf(q, 0.2, 0.9)));   // dark crust blisters
  p.push(...specks(p[0], 40, 0.001, 0xf3ead8, (v) => v.y > 0.005, rnd, 0.3).map(q => surf(q, 0.02, 1.0)));  // flour
  return merge(p);
}
// ---------------------------------------------------------------- CHOCOLATE MUFFIN (in its paper case)
export function muffinHi() {
  S(521); const p = [];
  p.push(surf(paint(part(turn([[0, -0.03], [0.0235, -0.03], [0.0245, -0.0285], [0.0285, 0.0], [0.031, 0.011], [0.0312, 0.012]], 24, 96, (a) => 1 + 0.028 * Math.cos(28 * a)), 0xf2efe6), (c, v) => { const a = Math.atan2(v.z, v.x); darken(c, Math.max(0, -Math.cos(28 * a)) * 0.14); if (v.y < -0.0295) darken(c, 0.1); }), 0.15, 0.3));
  const top = lumpy(turn([[0, 0.0405], [0.012, 0.0395], [0.025, 0.035], [0.034, 0.026], [0.0385, 0.016], [0.037, 0.0095], [0.031, 0.0072], [0.026, 0.0068], [0, 0.0068]], 30, 56), 0.0016, 150);
  p.push(surf(paint(part(top, 0x5a3018), (c, v) => { const n = noise(v.x, v.y, v.z, 190); if (n > 0.35) darken(c, 0.3); else c.lerp(C(0x8a5428), Math.max(0, -n) * 0.75); if (noise(v.x, v.y, v.z, 900) > 0.55) c.lerp(C(0x9a6434), 0.4); }), 0.12, 1.0));
  const yAt = (r) => 0.0068 + 0.0337 * Math.sqrt(Math.max(0, 1 - (r / 0.0385) ** 2));
  for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.032, s = rr(0.0035, 0.0055);
    p.push(surf(part(new THREE.IcosahedronGeometry(s, 0), 0x2a120a, [Math.cos(a) * r, yAt(r) - s * 0.25, Math.sin(a) * r], [rnd() * 3, rnd() * 3, rnd() * 3], [1.2, 0.8, 1]), 0.6, 0.1)); }
  // the chips: chunky, some half-melted into glossy pools on the crust, and a crunch of coarse sugar on top
  for (let i = 0; i < 22; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.034, s = rr(0.0028, 0.0045), mel = i % 3 === 0;
    p.push(surf(paint(part(lumpy(new THREE.IcosahedronGeometry(s, 2), s * 0.15, 900), 0x2a120a, [Math.cos(a) * r, yAt(r) - s * (mel ? 0.55 : 0.2), Math.sin(a) * r], [rnd() * 3, rnd() * 3, rnd() * 3], mel ? [1.8, 0.5, 1.6] : [1.2, 0.85, 1]), (c, v) => c.lerp(C(0x4a2412), Math.max(0, noise(v.x, v.y, v.z, 1500)) * 0.5)), mel ? 0.9 : 0.6, 0.05)); }
  for (let i = 0; i < 70; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.033, s = rr(0.0007, 0.0012); p.push(surf(part(new THREE.BoxGeometry(s, s, s), 0xf6f0e0, [Math.cos(a) * r, yAt(r) + 0.0002, Math.sin(a) * r], [rnd() * 3, rnd() * 3, rnd() * 3]), 0.7, 0.1)); }
  // the dome split open in the oven, the paler cake showing in the cracks
  for (const [a0, len] of [[0.4, 0.034], [2.2, 0.022]]) { const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10 - 0.5, x = Math.cos(a0) * t * len - Math.sin(a0) * Math.sin(k * 1.7) * 0.0015, z = Math.sin(a0) * t * len + Math.cos(a0) * Math.sin(k * 1.7) * 0.0015; pts.push([x, yAt(Math.hypot(x, z)) - 0.0002, z]); }
    p.push(surf(paint(part(tube(pts, 0.0019, 40, 6), 0x9a6436), (c, v) => c.lerp(C(0xb8804a), Math.max(0, noise(v.x, v.y, v.z, 900)) * 0.6)), 0.1, 1)); }
  return merge(p);
}
// ---------------------------------------------------------------- PAIN AU CHOCOLAT (along x, chocolate out of both ends)
export function painchocHi() {
  S(531); const p = [];
  const g = roundBox(0.104, 0.032, 0.056, 0.01, 40, 30, 20);
  // the top bulges; the sides are stacked pastry layers pushed in and out (real ridges); the top's scored and egg-washed
  { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { let x = q.getX(i), y = q.getY(i), z = q.getZ(i);
      if (y > 0) y += 0.007 * Math.max(0, 1 - (x / 0.052) ** 2) * Math.max(0, 1 - (z / 0.028) ** 2);
      if (y < 0.013) { const hx = x - Math.max(-0.042, Math.min(0.042, x)), hz = z - Math.max(-0.018, Math.min(0.018, z)), L = Math.hypot(hx, hz);
        if (L > 1e-6) { const s = Math.sin((y + 0.002) * 1100 + noise(x, y + 0.002, z, 120) * 2), o = 0.0006 * s; x += hx / L * o; z += hz / L * o; } }
      q.setXYZ(i, x, y, z); } g.computeVertexNormals(); }
  const top = 0.016;
  p.push(surf(paint(part(g, 0xd08a34, [0, 0.002, 0]), (c, v) => {
    if (v.y > top - 0.002) { c.lerp(C(0xa8581a), Math.min(1, (v.y - top + 0.002) * 60) * 0.6); if (Math.abs(Math.sin((v.x + v.z * 0.7) * 240)) > 0.9) darken(c, 0.2);
      if (noise(v.x, v.y, v.z, 30) > 0.4) darken(c, 0.12); }   // the egg wash browned unevenly
    else { const s = Math.sin(v.y * 1100 + noise(v.x, v.y, v.z, 120) * 2); c.lerp(s > 0.3 ? C(0xf0c47a) : C(0xb8702a), 0.55); }   // the laminated layers on the sides and ends
  }), 0.45, 0.7));
  for (const sd of [-1, 1]) for (const y of [-0.004, 0.007]) p.push(surf(paint(part(roundBox(0.012, 0.0055, 0.022, 0.0018, 4, 2, 4), 0x3a1a0a, [sd * 0.052, y, 0]), (c, v) => c.lerp(C(0x5a2a12), Math.max(0, noise(v.x, v.y, v.z, 400)) * 0.5)), 0.55, 0.1));
  // chocolate melted out of one end, running down in a glossy drip
  p.push(surf(part(lumpy(sph(0.0042, 14, 10), 0.0004, 700), 0x3a1a0a, [0.0545, -0.005, 0.005], [0, 0, 0], [0.55, 1.7, 1]), 0.9, 0.05));
  p.push(surf(part(sph(0.003, 10, 8), 0x3a1a0a, [0.0543, -0.0105, 0.005], [0, 0, 0], [0.6, 0.7, 1]), 0.9, 0.05));
  // the rolled spiral showing at each end
  for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60 * Math.PI * 5, r = 0.002 + t * 0.0013; pts.push([sd * 0.0529, 0.002 + Math.sin(t) * r * 0.55, Math.cos(t) * r]); }
    p.push(surf(part(tube(pts, 0.00055, 120, 4), 0x9a5218), 0.3, 0.3)); }
  return merge(p);
}
// ---------------------------------------------------------------- CINNAMON SWIRL (flat, a coil of dough)
export function swirlHi() {
  S(541); const p = [], T = 3.15 * Math.PI * 2, r0 = 0.005, k = (0.0405 - r0) / T, w = Math.PI * 2 * k * 0.5, h = 0.011;
  p.push(surf(part(cyl(0.036, 0.037, 0.016, 32), 0x5a2a10, [0, -0.004, 0]), 0.2, 0.6));       // the cinnamon between the coils
  const sq = (x) => Math.sign(x) * Math.abs(x) ** 0.7;
  const g = sweep(220, 18, (u, v) => {
    const th = u * T, rc = r0 + k * th, ph = v * Math.PI * 2, e = Math.min(1, u / 0.02, (1 - u) / 0.02);
    const rr2 = rc + sq(Math.cos(ph)) * w * 0.86 * e, y = sq(Math.sin(ph)) * h * e + (Math.sin(ph) > 0 ? 0.003 * (1 - rc / 0.045) : 0);
    return [Math.cos(th) * rr2, y, Math.sin(th) * rr2];
  });
  p.push(surf(paint(part(g, 0xd89848), (c, v) => { if (v.y > 0.006) c.lerp(C(0xa8601e), Math.min(1, (v.y - 0.006) * 140) * 0.6); else if (v.y > -0.006) c.lerp(C(0x7a3a14), 0.45); else if (v.y < -0.009) c.lerp(C(0xe8c088), 0.5); darken(c, Math.max(0, noise(v.x, v.y, v.z, 160)) * 0.12); }), 0.3, 0.8));
  // the icing drizzled over the top, zig-zagging
  const zz = []; for (let i = 0; i <= 8; i++) { const x = -0.03 + i * 0.0075, z = (i % 2 ? 1 : -1) * Math.sqrt(Math.max(0, 0.034 ** 2 - x * x)) * 0.85; zz.push([x, 0.0115 + 0.003 * (1 - Math.hypot(x, z) / 0.045) + 0.0008, z]); }
  p.push(surf(part(tube(zz, 0.0012, 100, 6), 0xfdf8ee), 0.85, 0.05));
  // more icing: a second drizzle across the first, and cinnamon sugar glittering in the grooves
  { const zz = []; for (let i = 0; i <= 8; i++) { const z = -0.03 + i * 0.0075, x = (i % 2 ? 1 : -1) * Math.sqrt(Math.max(0, 0.034 ** 2 - z * z)) * 0.8; zz.push([x, 0.0115 + 0.003 * (1 - Math.hypot(x, z) / 0.045) + 0.0016, z]); }
    p.push(surf(part(tube(zz, 0.001, 100, 6), 0xfdf8ee), 0.85, 0.05)); }
  for (let i = 0; i < 90; i++) { const a = rnd() * Math.PI * 2, r = rr(0.006, 0.038), s = rr(0.0006, 0.001); p.push(surf(part(new THREE.BoxGeometry(s, s, s), [0xe8c890, 0x6a3010, 0xfff4e0][i % 3], [Math.cos(a) * r, 0.0085 + rr(0, 0.004), Math.sin(a) * r], [rnd() * 3, rnd() * 3, rnd() * 3]), 0.7, 0.1)); }
  // raisins tucked in the grooves between the coils
  for (let i = 0; i < 12; i++) { const th = rr(0.12, 0.78) * T, rc = r0 + k * th + w * 0.95, s = rr(0.0022, 0.003); p.push(surf(paint(part(lumpy(sph(s, 12, 8), s * 0.25, 1800), 0x3a1424, [Math.cos(th) * rc, 0.0055, Math.sin(th) * rc], [rnd() * 3, rnd() * 3, 0], [1.3, 0.75, 1]), (c, v) => c.lerp(C(0x5a2a3a), Math.max(0, noise(v.x, v.y, v.z, 2000)) * 0.6)), 0.7, 0.4)); }
  return merge(p);
}
// ---------------------------------------------------------------- ICED FINGER BUN (along x, white icing, a cherry)
export function icedbunHi() {
  S(551); const p = [];
  const prof = (rM) => { const pts = []; for (let i = 0; i <= 12; i++) { const y = -0.066 + 0.132 * i / 12, e = Math.min(1, (0.066 - Math.abs(y)) / 0.026); pts.push([rM * Math.sqrt(Math.max(0, e * (2 - e))), y]); } return pts; };
  const bun = turn(prof(0.026), 60, 40); bun.rotateZ(Math.PI / 2); bun.scale(1, 0.8, 1);
  p.push(surf(paint(part(lumpy(bun, 0.0005, 90), 0xd8a060), (c, v) => { c.lerp(C(0xf0d8a8), sstep(0.008, -0.012, v.y) * 0.8); darken(c, Math.max(0, noise(v.x, v.y, v.z, 120)) * 0.1); }), 0.2, 0.6));
  const ice = turn(prof(0.0275), 60, 40); ice.rotateZ(Math.PI / 2); ice.scale(1, 0.8, 1);
  { const q = ice.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), y = q.getY(i), drip = 0.004 - 0.0065 * Math.max(0, Math.sin(x * 150 + z * 40) * Math.sin(x * 61 + 1)) - (Math.abs(z) > 0 ? 0 : 0); if (y < drip) { const s = 0.94; q.setXYZ(i, x * s, drip, z * s); } } ice.computeVertexNormals(); }
  p.push(surf(part(ice, 0xfffaf2), 0.78, 0.04));
  p.push(surf(part(sph(0.0062, 16, 12), 0xc8101e, [0, 0.0262, 0]), 0.95, 0.02));
  // the bun's floury underside and a few crumbs, little air pockets showing through the icing's edge, a cherry stalk dimple
  for (let i = 0; i < 40; i++) { const x = rr(-0.06, 0.06), a = rr(-2.6, -0.5), R = 0.0262 * Math.sqrt(Math.max(0.05, 1 - (Math.max(0, Math.abs(x) - 0.04) / 0.026) ** 2)), s = rr(0.0006, 0.0011);
    p.push(surf(part(new THREE.BoxGeometry(s, s * 0.6, s), 0xfaf4e6, [x, Math.sin(a) * R * 0.8, Math.cos(a) * R], [rnd() * 3, rnd() * 3, 0]), 0.1, 0.5)); }
  p.push(surf(part(new THREE.TorusGeometry(0.0062, 0.0011, 8, 24), 0xfff4ea, [0, 0.0228, 0], [Math.PI / 2, 0, 0]), 0.8, 0.05));
  // a scatter of desiccated coconut over the icing
  for (let i = 0; i < 140; i++) { const x = rr(-0.058, 0.058), a = rr(-0.75, 0.75), R = 0.0276 * Math.sqrt(Math.max(0.05, 1 - (Math.max(0, Math.abs(x) - 0.04) / 0.026) ** 2)), s = rr(0.0012, 0.0022);
    if (Math.hypot(x, Math.sin(a) * R) < 0.008) continue;
    p.push(surf(part(new THREE.BoxGeometry(s, 0.00035, 0.0005), rnd() < 0.3 ? 0xf2e8d0 : 0xfffcf4, [x, Math.cos(a) * R * 0.8 + 0.0002, Math.sin(a) * R], [rr(-0.4, 0.4), rnd() * 3, -Math.sin(a) * 0.6]), 0.2, 0.3)); }
  return merge(p);
}
// ---------------------------------------------------------------- PRETZEL (flat, the knot)
export function pretzelHi() {
  S(561); const p = [];
  const pts = [[-0.022, -0.024], [-0.011, -0.012], [0, 0], [0.012, 0.014], [0.024, 0.027], [0.038, 0.024], [0.0435, 0.006], [0.037, -0.017], [0.02, -0.033], [0, -0.0375], [-0.02, -0.033], [-0.037, -0.017], [-0.0435, 0.006], [-0.038, 0.024], [-0.024, 0.027], [-0.012, 0.014], [0, 0], [0.011, -0.012], [0.022, -0.024]]
    .map(([x, y], i) => [x, i === 2 ? 0.0055 : i === 16 ? -0.004 : (i === 1 || i === 3) ? 0.003 : (i === 15 || i === 17) ? -0.002 : 0, -y]);      // (the belly at +z, the arms twisting over each other in the middle)
  const curve = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), N = 160, M = 16, B = new THREE.Vector3(0, 1, 0);
  const rad = (u) => { const belly = Math.exp(-(((u - 0.5) / 0.16) ** 2)); return (0.0062 + 0.0035 * belly) * Math.min(1, Math.sqrt(Math.min(u, 1 - u) / 0.02)); };
  const P = new THREE.Vector3(), Tg = new THREE.Vector3(), Nn = new THREE.Vector3(), Bn = new THREE.Vector3();
  const g = sweep(N, M, (u, v) => { curve.getPointAt(u, P); curve.getTangentAt(u, Tg); Nn.crossVectors(Tg, B).normalize(); Bn.crossVectors(Nn, Tg).normalize(); const ph = v * Math.PI * 2, r = rad(u);
    return [P.x + (Nn.x * Math.cos(ph) + Bn.x * Math.sin(ph)) * r, P.y + (Nn.y * Math.cos(ph) + Bn.y * Math.sin(ph)) * r * 0.85, P.z + (Nn.z * Math.cos(ph) + Bn.z * Math.sin(ph)) * r]; });
  p.push(surf(paint(part(g, 0x7a3a12), (c, v) => {
    const n = noise(v.x, v.y, v.z, 220); c.lerp(C(0x9a5220), Math.max(0, n) * 0.5); if (v.y < -0.003) c.lerp(C(0xa8682a), 0.4);
    if (v.z > 0.03 && v.y > 0.004 && Math.abs(Math.sin(v.x * 180)) < 0.35) c.lerp(C(0xe8c088), 0.7);   // the split along the belly, paler inside
  }), 0.55, 0.3));
  // coarse salt on top
  for (let i = 0; i < 48; i++) { const u = rnd(); curve.getPointAt(u, P); const s = rr(0.0011, 0.0019); p.push(surf(part(new THREE.BoxGeometry(s, s, s), 0xfbfbf6, [P.x + rr(-0.002, 0.002), P.y + rad(u) * 0.85 - s * 0.2, P.z + rr(-0.002, 0.002)], [rnd() * 3, rnd() * 3, rnd() * 3]), 0.7, 0.0)); }
  // a few big flakes of salt as well, and a deeper lye-baked shine along the arms
  for (let i = 0; i < 14; i++) { const u = rnd(); curve.getPointAt(u, P); const s = rr(0.0022, 0.003); p.push(surf(part(new THREE.OctahedronGeometry(s, 0), 0xffffff, [P.x + rr(-0.002, 0.002), P.y + rad(u) * 0.85 - s * 0.1, P.z + rr(-0.002, 0.002)], [rnd() * 3, rnd() * 3, rnd() * 3], [1, 0.6, 1]), 0.85, 0.05)); }
  p.push(...specks(p[0], 50, 0.0009, 0x4a200a, (v) => v.y > 0, rnd, 0.3).map(q => surf(q, 0.7, 0.3)));   // dark blisters in the lye crust
  return merge(p);
}

export const HI2 = { apple: appleHi, pear: pearHi, orange: orangeHi, banana: bananaHi, tomato: tomatoHi, cucumber: cucumberHi, pepper: pepperHi, broccoli: broccoliHi, carrot: carrotHi, celery: celeryHi, sprout: sproutHi, cauliflower: cauliflowerHi,
  croissant: croissantHi, baguette: baguetteHi, muffin: muffinHi, painchoc: painchocHi, swirl: swirlHi, icedbun: icedbunHi, pretzel: pretzelHi };
