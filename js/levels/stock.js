// The shelves' stock for the shop (Lidl): real 3D products in the cut-open cardboard trays they're delivered in,
// each block of a product with its electronic shelf-edge ticket (the right name and price), stocked the way a real
// shop is by mid-afternoon: some runs just filled, most taken from at the front, the odd tray nearly empty or sold
// out, a bag slumped back against the shelf, a tin turned, something left on the wrong shelf.
//
// CHEAP TO DRAW, HOWEVER MUCH THERE IS: every product's picture is a patch of one shared picture (packaging.js), so
// products of the same shape are one batch of copies (an InstancedMesh) whatever they are: a shelf run of crisps,
// sweets and chocolate is three draws, not forty. Each 4m square of the shop is drawn at one of three levels of
// detail, chosen by how near its nearest product is: full detail close to (rolled tin ribs, crimped bag seals,
// bottle necks and caps), simpler shapes from a few metres, and from further still a box, a tube or a bottle each
// (the same size, the same picture: products a few pixels high).
import { onReseed, whole } from './standin.js';
import * as THREE from './three.js';
import { mergeGeometries } from './three.js';
import { canvasTex } from '../textures.js';
import { canGeo, canMat, CAN_R, CAN_H } from '../energycan.js';
import { CATS, BY_KEY, FAMS, FRONT, TICKET, TRAYS, productAtlas, forgetAtlas } from './packaging.js';

// ---------------------------------------------------------------- shapes (one size: 1 across, 1 up, 1 deep, standing on y = 0)
const F = FRONT;
// where a point of a box-class shape is on its patch: the front (+z) on the front 3/4, the sides on the rest; the back
// shows the front again (the right way round from behind: the side strip stretched over it was three times too wide),
// and the top and bottom one plain spot at the top of the side strip (a thin slice of it stretched over a deep pack's top
// was a smear); a tray's walls (picture on top) are its plain tray colour
const PLAIN = [F + (1 - F) / 2, 0.975], TRAY_SIDE = [F + (1 - F) / 2, 0.5];
function boxUV(nx, ny, nz, x, y, z, up = false) {
  if (up) { if (ny > 0.5) return [(x + 0.5) * F, 0.5 - z]; return TRAY_SIDE; }      // (picture on top: the meat's film)
  if (nz > 0.5) return [(x + 0.5) * F, y + 0.5];
  if (nz < -0.5) return [(0.5 - x) * F, y + 0.5];
  if (nx > 0.5) return [F + (0.5 - z) * (1 - F), y + 0.5];
  if (nx < -0.5) return [F + (z + 0.5) * (1 - F), y + 0.5];
  return PLAIN;
}
function finish(pos, nor, uv, idx) {      // an indexed shape, standing on y = 0, each triangle facing out
  const g = new THREE.BufferGeometry(), P = pos, out = [];
  for (let i = 0; i < idx.length; i += 3) { let [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]];
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx; if (cx * cx + cy * cy + cz * cz < 1e-14) continue;      // (a sliver at the axis: dropped)
    const n = (k) => [nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]], m = n(a).map((v, i2) => v + n(b)[i2] + n(c)[i2]);
    if (cx * m[0] + cy * m[1] + cz * m[2] < 0) [b, c] = [c, b]; out.push(a, b, c); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(out); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
// a box with its edges and corners cut back (c of a side) and shaded round (each face's normal carried onto the cut):
// 44 triangles, a soft printed fold on every edge
function chamferBox(c = 0.035, up = false) {
  const pos = [], nor = [], uv = [], idx = [], e = 0.5 - c;
  const prio = (n) => up ? (n[1] > 0 ? 4 : 1) : n[2] > 0 ? 4 : n[1] !== 0 ? 3 : n[0] !== 0 ? 2 : 1;
  const V = (p, n, dom) => { const [u, v] = boxUV(dom[0], dom[1], dom[2], p[0], p[1], p[2], up); pos.push(p[0], p[1] + 0.5, p[2]); nor.push(...n); uv.push(u, v); return pos.length / 3 - 1; };
  const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], ax = (n) => n.findIndex(v => v !== 0);
  const pt = (vals) => vals;      // [x, y, z]
  for (const n of FACES) { const a = ax(n), [p, q] = [0, 1, 2].filter(i => i !== a), vs = [];
    for (const [sp, sq] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = [0, 0, 0]; v[a] = n[a] * 0.5; v[p] = sp * e; v[q] = sq * e; vs.push(V(pt(v), n, n)); }
    idx.push(vs[0], vs[1], vs[2], vs[0], vs[2], vs[3]); }
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const A = FACES[i], B = FACES[j], a = ax(A), b = ax(B); if (a === b) continue;
    const t = 3 - a - b, dom = prio(A) >= prio(B) ? A : B, vs = [];
    for (const st of [-1, 1]) { const pa = [0, 0, 0], pb = [0, 0, 0]; pa[a] = A[a] * 0.5; pa[b] = B[b] * e; pa[t] = st * e; pb[a] = A[a] * e; pb[b] = B[b] * 0.5; pb[t] = st * e; vs.push(V(pa, A, dom), V(pb, B, dom)); }
    idx.push(vs[0], vs[1], vs[3], vs[0], vs[3], vs[2]); }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const X = [sx, 0, 0], Y = [0, sy, 0], Z = [0, 0, sz], dom = [X, Y, Z].sort((p, q) => prio(q) - prio(p))[0];
    idx.push(V([sx * 0.5, sy * e, sz * e], X, dom), V([sx * e, sy * 0.5, sz * e], Y, dom), V([sx * e, sy * e, sz * 0.5], Z, dom)); }
  return finish(pos, nor, uv, idx);
}
// a plain box (12 triangles), the same picture layout
function cube(up = false) { return chamferBox(0, up); }
// a subdivided box bent into shape by fn(x, y, z) -> [x, y, z] (centred coordinates), its picture as a box's
function bent(sx, sy, sz, fn, up = false) {
  const g = new THREE.BoxGeometry(1, 1, 1, sx, sy, sz), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const [u, v] = boxUV(n.getX(i), n.getY(i), n.getZ(i), p.getX(i), p.getY(i), p.getZ(i), up); uv.setXY(i, u, v);
    const q = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); p.setXYZ(i, q[0], q[1], q[2]); }
  g.computeVertexNormals(); g.translate(0, 0.5, 0); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
// a bag standing up (crisps, pasta, sweets): puffed out in the middle, pressed flat into its crimped seals top and bottom
const bag = (sx, sy) => bent(sx, sy, 1, (x, y, z) => { const e = Math.min(1, Math.abs(y) / 0.5), k = 1 - Math.pow(e, 4); return [x * (0.93 + 0.07 * k), y, z * (0.18 + 0.82 * k) * (0.72 + 0.28 * (1 - 4 * x * x))]; });
// a chocolate bar: flat, its wrapper's ends crimped flat
const bar = () => bent(1, 6, 1, (x, y, z) => [x, y, Math.abs(y) > 0.42 ? z * 0.3 : z * (0.86 + 0.14 * (1 - 4 * x * x))]);
// a pack in film (frozen bags, rolls): the faces puffed out, the edges and corners drawn in
const pillow = (sx, sy, sz) => bent(sx, sy, sz, (x, y, z, nx, ny, nz) => {
  const ax = Math.abs(nx) > 0.5 ? 0 : Math.abs(ny) > 0.5 ? 1 : 2, P = [x, y, z], s = ax === 0 ? [y, z] : ax === 1 ? [x, z] : [x, y], b = (1 - 4 * s[0] * s[0]) * (1 - 4 * s[1] * s[1]);
  P[ax] += Math.sign(P[ax]) * b * (ax === 2 ? 0.14 : 0.03); const r = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) * 2, edge = (Math.abs(x) * 2 > 0.9) + (Math.abs(y) * 2 > 0.9) + (Math.abs(z) * 2 > 0.9);
  if (edge >= 2) for (let i = 0; i < 3; i++) P[i] *= 0.93 + 0.07 * (1 - r * 0); return P; });
// a loaf in its bag, lying along x: a domed top, the ends rounded down
const loaf = () => bent(3, 2, 2, (x, y, z) => { const top = y > 0 ? 0.22 * (1 - 4 * z * z) * (1 - Math.pow(2 * x, 6) * 0.6) : 0, end = 1 - Math.pow(2 * Math.abs(x), 8) * 0.12; return [x, y + top - 0.11, z * end]; });
// a meat tray, its picture on top: a black tray (tapered walls, a rim) under a film domed over the meat
function meatTray(n) {
  const pos = [], nor = [], uv = [], idx = [];
  const V = (x, y, z, nx, ny, nz, top) => { const [u, v] = boxUV(top ? 0 : nx, top ? 1 : ny, top ? 0 : nz, x, y - 0.5, z, true); pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(u, v); return pos.length / 3 - 1; };
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  // walls: from the base (0.41) out to the rim (0.5) at 0.78 up
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = [-nz, nx], b0 = 0.41, b1 = 0.5, s = 0.1 / Math.hypot(0.09, 0.78);
    const L = (r, sgn, y) => V(nx * r + t[0] * r * sgn, y, nz * r + t[1] * r * sgn, nx * 0.99, s, nz * 0.99);
    quad(L(b0, -1, 0), L(b0, 1, 0), L(b1, 1, 0.78), L(b1, -1, 0.78)); }
  // the rim's flat top, round the film
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = [-nz, nx], o = 0.5, i2 = 0.46, R = (r, sgn) => V(nx * r + t[0] * r * sgn, 0.8, nz * r + t[1] * r * sgn, 0, 1, 0);
    quad(R(i2, -1), R(i2, 1), R(o, 1), R(o, -1)); const S = (r, sgn, y) => V(nx * r + t[0] * r * sgn, y, nz * r + t[1] * r * sgn, nx, 0, nz); quad(S(o, -1, 0.78), S(o, 1, 0.78), S(o, 1, 0.8), S(o, -1, 0.8)); }
  // the film: a grid domed up over the meat
  const G = [], h = (x, z) => 0.8 + 0.2 * Math.pow((1 - Math.pow(x / 0.46, 2)) * (1 - Math.pow(z / 0.46, 2)), 0.6);
  for (let i = 0; i <= n; i++) { G.push([]); for (let j = 0; j <= n; j++) { const x = -0.46 + 0.92 * j / n, z = -0.46 + 0.92 * i / n, e = 0.02, dx = (h(x + e, z) - h(x - e, z)) / (2 * e), dz = (h(x, z + e) - h(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz);
    G[i].push(V(x, h(x, z), z, -dx / l, 1 / l, -dz / l, true)); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) quad(G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j]);
  return finish(pos, nor, uv, idx);
}
// the cardboard tray a block of stock comes in (cut open): a base, a low front lip (its print on the front patch), a
// full-height back, sides cut away in a slope from the back down to the lip. The lip shows one column of the print (its
// bands run across it, packaging.js paintTray), drawn out along it: a lip is 10 to 40 times as long as it's high, so the
// print itself spread along it was a smear
const LIP_U = 0.06 * F, lipCell = (c) => [c[0] + LIP_U * c[2], c[1], 0, c[3]];      // (the far box, a plain box like the rest far off: its patch narrowed to that column)
function srpTray() {
  const T = 0.012, LIP = 0.5, parts = [];
  const part = (w, h, d, x, y, z, slope = false, front = false) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i) + x, Y = p.getY(i) + y, Z = p.getZ(i) + z;
      if (front && n.getZ(i) > 0.5) uv.setXY(i, LIP_U, Math.min(1, Y / LIP)); else uv.setXY(i, F + (1 - F) / 2, 0.5);      // (the rest plain card: one spot of its patch's plain part, not that part stretched over the base and back)
      p.setXYZ(i, X, slope && Y > 0.1 ? Math.min(Y, 1 - (Z + 0.5) * (1 - LIP)) : Y, Z); }
    g.computeVertexNormals(); parts.push(g); };
  part(1, 0.04, 1, 0, 0.02, 0); part(1, LIP, T, 0, LIP / 2, 0.5 - T / 2, false, true); part(1, 1, T, 0, 0.5, -0.5 + T / 2);
  for (const s of [-1, 1]) part(T, 1, 1 - 2 * T, s * (0.5 - T / 2), 0.5, 0, true);
  const g = mergeGeometries(parts); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
// round shapes: a profile [r, y, crease] (r out to 0.5, y up to 1) turned round, the picture unrolled round it with its
// front in the middle and its height straight up the picture (v = y), the shading round (a crease: a sharp edge)
function lathe(prof, seg, extra = null) {
  // (the caps at either end, the runs of nearly flat steps in from the rim, take the rim's v: one row of the picture
  // across the disc, as it looks, not a sliver of rows squeezed into it, a stretch of 20 to 1)
  const vP = prof.map(q => q[1]), flat = (k) => Math.abs(prof[k + 1][1] - prof[k][1]) < 0.25 * Math.abs(prof[k + 1][0] - prof[k][0]);
  let a = 0; while (a < prof.length - 1 && flat(a)) a++; for (let k = 0; k < a; k++) vP[k] = vP[a];
  let b = prof.length - 1; while (b > 0 && flat(b - 1)) b--; for (let k = b + 1; k < prof.length; k++) vP[k] = vP[b];
  const sn = []; for (let i = 0; i < prof.length - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; sn.push([dy / l, -dr / l]); }
  const rows = []; prof.forEach(([r, y, cr], i) => { const a = sn[i - 1], b = sn[i];
    if (!a) rows.push([r, y, b, vP[i]]); else if (!b) rows.push([r, y, a, vP[i]]); else if (cr) { rows.push([r, y, a, vP[i]]); rows.push([r, y, b, vP[i]]); }
    else { const m = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(m[0], m[1]) || 1; rows.push([r, y, [m[0] / l, m[1] / l], vP[i]]); } });
  const pos = [], nor = [], uv = [], idx = [];
  for (const [r, y, n, v] of rows) for (let j = 0; j <= seg; j++) { const u = j / seg, t = Math.PI + u * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
    pos.push(s * r, y, c * r); nor.push(s * n[0], n[1], c * n[0]); uv.push(u, v); }
  for (let i = 0; i < rows.length - 1; i++) { if (rows[i][0] === rows[i + 1][0] && rows[i][1] === rows[i + 1][1]) continue;
    for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = (i + 1) * (seg + 1) + j + 1, d = c - 1; idx.push(a, b, c, a, c, d); } }
  const g = finish(pos, nor, uv, idx);
  return extra ? mergeAll([g, ...extra]) : g;
}
const mergeAll = (gs) => { const g = mergeGeometries(gs.map(x => { const y = x.index ? x : x; for (const k of Object.keys(y.attributes)) if (!['position', 'normal', 'uv'].includes(k)) y.deleteAttribute(k); return y; })); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
// a small part (a ring pull, a handle) merged onto a round shape, its picture one spot of the pack's (u, v)
const bit = (g, u, v) => { const ng = g.index ? g : g; const a = ng.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u, v); if (!ng.index) { const n = ng.attributes.position.count; ng.setIndex([...Array(n).keys()]); } return ng; };
const C = true;      // (a crease: a sharp edge in a profile)
const PROF = {
  tin: [[0, 0.006], [0.42, 0], [0.5, 0.03, C], [0.5, 0.27], [0.484, 0.3], [0.5, 0.33], [0.5, 0.47], [0.484, 0.5], [0.5, 0.53], [0.5, 0.67], [0.484, 0.7], [0.5, 0.73], [0.5, 0.95, C], [0.488, 0.982], [0.5, 1, C], [0.43, 1, C], [0, 0.985]],
  tin1: [[0, 0.006], [0.45, 0], [0.5, 0.03, C], [0.5, 0.95, C], [0.5, 1, C], [0, 0.99]],
  can: [[0, 0.03], [0.36, 0], [0.45, 0.012], [0.5, 0.05, C], [0.5, 0.88, C], [0.44, 0.95], [0.4, 0.985], [0.41, 1, C], [0.37, 1, C], [0.36, 0.985], [0, 0.985]],
  can1: [[0, 0.02], [0.45, 0], [0.5, 0.05, C], [0.5, 0.88, C], [0.4, 0.98], [0.4, 1, C], [0, 0.99]],
  jar: [[0, 0.01], [0.44, 0], [0.5, 0.04], [0.5, 0.76, C], [0.47, 0.8], [0.44, 0.82, C], [0.465, 0.82, C], [0.47, 0.83], [0.47, 0.97], [0.455, 1, C], [0, 1]],
  jar1: [[0, 0.01], [0.47, 0], [0.5, 0.04], [0.5, 0.78, C], [0.45, 0.82, C], [0.47, 0.82, C], [0.47, 1, C], [0, 1]],
  pot: [[0, 0], [0.4, 0, C], [0.41, 0.02], [0.48, 0.9], [0.5, 0.93, C], [0.5, 0.97, C], [0, 0.97]],
  pot1: [[0, 0], [0.4, 0, C], [0.5, 0.93, C], [0.5, 0.97, C], [0, 0.97]],
  tube: [[0, 0], [0.18, 0.005], [0.34, 0.02], [0.46, 0.05], [0.5, 0.08, C], [0.5, 0.92, C], [0.46, 0.95], [0.34, 0.98], [0.18, 0.995], [0, 1]],
  tube1: [[0, 0], [0.3, 0.01], [0.5, 0.06, C], [0.5, 0.94, C], [0.3, 0.99], [0, 1]],
  bottle: [[0, 0.012], [0.3, 0], [0.42, 0.006], [0.48, 0.03], [0.5, 0.06, C], [0.5, 0.64, C], [0.48, 0.7], [0.38, 0.78], [0.24, 0.84], [0.17, 0.87], [0.16, 0.9, C], [0.18, 0.9, C], [0.18, 0.99, C], [0.165, 1], [0, 1]],
  bottle1: [[0, 0.01], [0.45, 0], [0.5, 0.06], [0.5, 0.64, C], [0.4, 0.77], [0.18, 0.87], [0.18, 1, C], [0, 1]],
  wine: [[0, 0.04], [0.4, 0.005], [0.47, 0], [0.5, 0.02], [0.5, 0.62, C], [0.47, 0.67], [0.32, 0.73], [0.2, 0.78], [0.17, 0.82], [0.165, 0.96], [0.18, 0.97, C], [0.18, 1, C], [0, 1]],
  wine1: [[0, 0.03], [0.5, 0], [0.5, 0.62, C], [0.3, 0.74], [0.17, 0.8], [0.17, 1, C], [0, 1]],
  milk: [[0, 0.01], [0.45, 0], [0.5, 0.03], [0.5, 0.62, C], [0.46, 0.7], [0.34, 0.78], [0.22, 0.84], [0.2, 0.86, C], [0.23, 0.865, C], [0.23, 0.97, C], [0.21, 1], [0, 1]],
  milk1: [[0, 0.01], [0.5, 0], [0.5, 0.62, C], [0.35, 0.78], [0.22, 0.86, C], [0.23, 0.86, C], [0.23, 1, C], [0, 1]],
  toil: [[0, 0.01], [0.44, 0], [0.5, 0.04], [0.5, 0.78, C], [0.45, 0.83], [0.33, 0.86, C], [0.34, 0.86, C], [0.34, 0.97, C], [0.3, 1], [0, 1]],
  toil1: [[0, 0.01], [0.5, 0], [0.5, 0.78, C], [0.34, 0.86, C], [0.34, 1, C], [0, 1]],
  round: [[0, 0], [0.5, 0, C], [0.5, 1, C], [0, 1]],      // (the far shapes closed underneath too: a solid, so a shelf under one isn't 'inside' it)
  bprox: [[0, 0], [0.5, 0, C], [0.5, 0.62, C], [0.3, 0.76], [0.18, 0.84], [0.18, 1, C], [0, 1]],
};
let GEO = null;
// MONSTER's can (energycan.js) at one size, as the shapes here are: a design's dims make it 66 x 168mm again
const unitCan = (g) => { const c = g.clone().scale(1 / (2 * CAN_R), 1 / CAN_H, 1 / (2 * CAN_R)); c.computeBoundingBox(); c.computeBoundingSphere(); return c; };
const geometries = whole(() => {      // (always real ones, whoever's asking: they're kept from game to game. standin.js)
  if (GEO) return GEO;      // (kept: every one's keepCPU)
  const ring = new THREE.BoxGeometry(0.18, 0.012, 0.3).translate(0, 1.004, 0.08), handle = new THREE.TorusGeometry(0.13, 0.04, 5, 8, Math.PI).rotateZ(-Math.PI / 2).translate(0.47, 0.66, 0);
  const handle1 = new THREE.BoxGeometry(0.06, 0.26, 0.1).translate(0.53, 0.66, 0);
  GEO = {
    chamfer: chamferBox(0.035), cube: cube(), bag0: bag(2, 8), bag1: bag(1, 3), bar0: bar(), pillow0: pillow(4, 2, 2), loaf0: loaf(),
    tray0: meatTray(4), tray1: meatTray(2), srp: srpTray(),
    tin0: lathe(PROF.tin, 14), tin1: lathe(PROF.tin1, 10), can0: lathe(PROF.can, 16, [bit(ring, 0.5, 0.97)]), can1: lathe(PROF.can1, 10),
    jar0: lathe(PROF.jar, 16), jar1: lathe(PROF.jar1, 10), pot0: lathe(PROF.pot, 14), pot1: lathe(PROF.pot1, 10), tube0: lathe(PROF.tube, 14), tube1: lathe(PROF.tube1, 8),
    bottle0: lathe(PROF.bottle, 14), bottle1: lathe(PROF.bottle1, 10), wine0: lathe(PROF.wine, 14), wine1: lathe(PROF.wine1, 9),
    milk0: lathe(PROF.milk, 14, [bit(handle, 0.88, 0.45)]), milk1: lathe(PROF.milk1, 10, [bit(handle1, 0.88, 0.45)]), toil0: lathe(PROF.toil, 14), toil1: lathe(PROF.toil1, 9),
    round: lathe(PROF.round, 7), bprox: lathe(PROF.bprox, 7),
    nrg0: unitCan(canGeo(true, 16, 1)), nrg1: unitCan(canGeo(true, 8, 2)),
  };
  return GEO;
});
// each shape at its three distances: [near, middle, far] shapes, its surface; how its far box sits (the meat tray's
// picture on top; the cardboard tray only its front lip high)
const FAMILY = {
  box: { geo: ['chamfer', 'cube', 'cube'], mat: 'paper' }, ticket: { geo: ['cube', 'cube', 'cube'], mat: 'paper' },
  bag: { geo: ['bag0', 'bag1', 'cube'], mat: 'film' }, bar: { geo: ['bar0', 'cube', 'cube'], mat: 'film' }, pillow: { geo: ['pillow0', 'cube', 'cube'], mat: 'film' },
  loaf: { geo: ['loaf0', 'cube', 'cube'], mat: 'film' }, tray: { geo: ['tray0', 'tray1', 'cube'], mat: 'film', far: 'up' }, srp: { geo: ['srp', 'srp', 'cube'], mat: 'paper', far: 'lip', farCell: true },
  tin: { geo: ['tin0', 'tin1', 'round'], mat: 'metal' }, can: { geo: ['can0', 'can1', 'round'], mat: 'metal' }, jar: { geo: ['jar0', 'jar1', 'round'], mat: 'glass' },
  pot: { geo: ['pot0', 'pot1', 'round'], mat: 'film' }, tube: { geo: ['tube0', 'tube1', 'round'], mat: 'film' },
  bottle: { geo: ['bottle0', 'bottle1', 'bprox'], mat: 'plastic' }, wine: { geo: ['wine0', 'wine1', 'bprox'], mat: 'glass' },
  milk: { geo: ['milk0', 'milk1', 'bprox'], mat: 'plastic' }, toil: { geo: ['toil0', 'toil1', 'bprox'], mat: 'plastic' },
  // MONSTER ENERGY's three (energycan.js): its shelf can, its far-off can, then a plain tube, each in its own printed metal
  nrg0: { geo: ['nrg0', 'nrg1', 'round'], mat: 'nrg0', own: true }, nrg1: { geo: ['nrg0', 'nrg1', 'round'], mat: 'nrg1', own: true }, nrg2: { geo: ['nrg0', 'nrg1', 'round'], mat: 'nrg2', own: true },
};
const UNIT = [0, 0, 1, 1];      // (a picture of its own: all of it)
const famOf = (d) => d.nrg !== undefined ? 'nrg' + d.nrg : d.fam, cellOf = (A, d) => d.nrg !== undefined ? UNIT : A.cell(d.key);
const FAR_X = { up: new THREE.Matrix4().makeTranslation(0, 0.5, 0.5).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)), lip: new THREE.Matrix4().makeScale(1, 0.5, 1) };
// the surfaces: the products' shared picture, each copy drawn from its own patch of it (aCell), never sampling past
// its patch's edge however small it's drawn (the clamp follows the picture's level of detail)
const SURF = { paper: null, film: [0x2a2a2a, 26], plastic: [0x3a3a3a, 40], glass: [0x5a5a5a, 70], metal: [0x6a6a6a, 48], far: null };
const matCache = new Map();
function surface(kind, map) {
  const k = kind + ':' + map.uuid; if (matCache.has(k)) return matCache.get(k);      // (kept: its picture's the shared atlas or an energy can's, keepCPU; emptied with the atlas)
  const s = SURF[kind], m = s ? new THREE.MeshPhongMaterial({ map, specular: s[0], shininess: s[1] }) : new THREE.MeshLambertMaterial({ map });
  m.name = 'products';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec4 aCell;\nvarying vec4 vCell;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = aCell.xy + uv * aCell.zw; vCell = aCell;\n#endif');
    sh.fragmentShader = 'varying vec4 vCell;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
  vec2 tsz = vec2(textureSize(map, 0)), fw = fwidth(vMapUv) * tsz;
  float lod = max(0.0, ceil(log2(max(max(fw.x, fw.y), 1e-4))));
  vec2 mg = min(vec2(exp2(lod) * 0.5) / tsz, vCell.zw * 0.5);
  vec4 sampledDiffuseColor = texture2D(map, clamp(vMapUv, vCell.xy + mg, vCell.xy + vCell.zw - mg));
  diffuseColor *= sampledDiffuseColor;
#endif`);
  };
  m.customProgramCacheKey = () => 'products';
  matCache.set(k, m); return m;
}
export function forgetProducts() { matCache.clear(); return forgetAtlas(); }      // (main.js: a game with no shelves starting)

// ---------------------------------------------------------------- how a shop's shelves get stocked
// which products come in a cardboard tray (and its look: TRAYS), how many high they pile, how they stand
const TRAY = { cereal: [0, 1, 0], spread: [2, 0], tin: [1, 0, 0], pasta: [0, 1], crisps: [3, 0, 1], sweets: [0, 5, 0], choc: [1, 0], biscuit: [0, 1], bottle: [1, 0], wine: [0], yog: [2, 0], toil: [2, 0, 0], clean: [4, 0], can: [1, 0] };      // (a block's tray, by block: mostly plain brown, some printed)
const PILE = { tube: 2, tray: 2, box: 4 };      // (lying things pile up: biscuit packs, meat trays, pizzas)
const GAP = { box: 0.006, bag: 0.008, bar: 0.004, pillow: 0.006, loaf: 0.01, tray: 0.006, tin: 0.002, can: 0.002, jar: 0.004, pot: 0.003, tube: 0.004, bottle: 0.004, wine: 0.006, milk: 0.006, toil: 0.006 };
const CELL = 4, NEAR = 3.0, MID = 9.0;      // (the shop in 4m squares; full detail while the nearest product's under 3m off, the simplest past 9m)
let seed = 7; onReseed(() => { seed = 7; }); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _s = new THREE.Matrix4(), _t = new THREE.Matrix4(), _p = new THREE.Vector3(), _bb = new THREE.Box3();
// a product's own size on the shelf: [across, up, deep] as it stands (lying: its front faces up; a tube lies along the shelf)
function standing(d, lie) {
  const [w, h, dd] = d.dims;
  if (d.fam === 'tube') return [h, w, dd];
  return lie ? [w, dd, h] : [w, h, dd];
}
// the matrix taking a product's one-size shape to its place: at p (its foot), turned yaw, lying or a tube along the
// shelf, tipped back by lean (radians, about its back foot)
function place(d, p, yaw, { lie = false, lean = 0 } = {}) {
  const [w, h, dd] = d.dims;
  _m.makeRotationY(yaw).setPosition(p.x, p.y, p.z);
  if (d.fam === 'tube') { _m.multiply(_t.makeTranslation(0, w / 2, 0)).multiply(_r.makeRotationZ(Math.PI / 2)).multiply(_t.makeTranslation(0, -h / 2, 0)); }
  else if (lie) { _m.multiply(_t.makeTranslation(0, dd / 2, h / 2)).multiply(_r.makeRotationX(-Math.PI / 2)); }
  else if (lean) { const sd = standing(d, false)[2]; _m.multiply(_t.makeTranslation(0, 0, -sd / 2)).multiply(_r.makeRotationX(-lean)).multiply(_t.makeTranslation(0, 0, sd / 2)); }
  return _m.multiply(_s.makeScale(w, h, dd)).clone();
}
class CellLOD extends THREE.LOD {      // (the level of detail by the nearest product in the square, not its middle)
  constructor(box) { super(); this.box = box; }
  update(camera) {
    const L = this.levels; if (!L.length) return; _p.setFromMatrixPosition(camera.matrixWorld);
    const dist = this.box.distanceToPoint(_p); let k = 0; for (let i = 1; i < L.length; i++) if (dist >= L[i].distance) k = i;
    for (let i = 0; i < L.length; i++) L[i].object.visible = i === k; this._currentLevel = k;
  }
}

export class Stock {
  constructor() { this.runs = []; this.stacks = []; this.tickets = []; this.loose = []; }
  // a shelf run along z at x (where the products' fronts line up), y its top, z0..z1, facing +x (face 1) or -x; o:
  // { back: how far back the shelf goes (x), tick: [x, y] its ticket channel, clear: headroom to the shelf above,
  //   shade: how much light gets in (0-1), age: how long since it was filled (0-1), lie: lay the lying sort flat,
  //   keep: where food spots are along it (the front one's gone there, so the food has the lip) }
  addRun(cat, x, y, z0, z1, face, o = {}) { this.runs.push({ cat, x, y, z0, z1, face, ...o }); }
  addRunX(cat, z, y, x0, x1, face, o = {}) { this.runs.push({ cat, x: z, y, z0: x0, z1: x1, face, alongX: true, ...o }); }
  // a stack (on a pallet, in a bin, in a chest freezer): w x d at (cx, cz), `layers` high from y, facing +x/-x (or
  // +z/-z: o.alongX); o: { design (one product only), tray (a tray under each layer), lie, tick: [x or z, y] }
  addStack(cat, cx, cz, w, d, y, layers, layerH, face = 1, rowGap = 0.1, o = {}) { this.stacks.push({ cat, cx, cz, w, d, y, layers, layerH, face, rowGap, ...o }); }
  // a ticket on its own (the fruit and veg): its key ('produce:apple'), where its face is, which way it faces
  ticket(key, x, y, z, ry) { this.tickets.push({ key, x, y, z, ry }); }
  // one pack on its own (dropped on the floor, left in a basket): its key, its foot at x, y, z, turned yaw; o.lie: flat
  item(key, x, y, z, yaw = 0, o = {}) { this.loose.push({ key, x, y, z, yaw, ...o }); }

  build(scene) {
    const A = productAtlas(), G = geometries(), items = [];
    seed = 7;
    this.keepOut = [];
    const push = (fam, cell, M, tint, box) => { items.push({ fam, cell, M, tint }); if (box) { const g = G[FAMILY[fam].geo[1]]; if (!g.boundingBox) g.computeBoundingBox(); box.union(g.boundingBox.clone().applyMatrix4(M)); } };
    const ticket = (key, x, y, z, yaw) => { const c = A.ticket(key); if (!c) return; push('ticket', c, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y - TICKET[1] / 2, z).multiply(_s.makeScale(TICKET[0], TICKET[1], 0.008)), 1); };
    const tray = (style, M, box) => push('srp', A.tray(style), M, 0.94, box);
    for (const r of this.runs) this.keepOut.push(this.layRun(r, A, push, ticket, tray));
    for (const s of this.stacks) this.keepOut.push(this.layStack(s, A, push, ticket, tray));
    for (const t of this.tickets) ticket(t.key, t.x, t.y, t.z, t.ry);
    for (const it of this.loose) { const d = BY_KEY.get(it.key); if (d) push(famOf(d), cellOf(A, d), place(d, new THREE.Vector3(it.x, it.y, it.z), it.yaw, { lie: !!it.lie }), 0.96); }
    // into 4m squares; each square a level of detail of its own
    const cells = new Map();
    for (const it of items) { const k = Math.floor(it.M.elements[12] / CELL) + ',' + Math.floor(it.M.elements[14] / CELL); (cells.get(k) || cells.set(k, []).get(k)).push(it); }
    let n = 0, draws = 0;
    for (const list of cells.values()) {
      const box = new THREE.Box3(); for (const it of list) box.expandByPoint(_p.setFromMatrixPosition(it.M));
      box.expandByScalar(0.2);
      const lod = new CellLOD(box), mid = box.getCenter(new THREE.Vector3()); lod.name = 'stock'; lod.position.copy(mid);      // (at its square's middle: what measures a LOD from its position measures from here)
      [0, NEAR, MID].forEach((dist, lv) => {
        const groups = new Map();
        for (const it of list) { const fm = FAMILY[it.fam], gk = fm.geo[lv], mk = lv === 2 && !fm.own ? 'far' : fm.mat, key = gk + '|' + mk; (groups.get(key) || groups.set(key, []).get(key)).push(it); }
        const grp = new THREE.Group();
        for (const [key, li] of groups) {
          const [gk, mk] = key.split('|'), base = G[gk], geo = new THREE.BufferGeometry();
          geo.setIndex(base.index); for (const a of ['position', 'normal', 'uv']) geo.setAttribute(a, base.attributes[a]); geo.boundingBox = base.boundingBox; geo.boundingSphere = base.boundingSphere;
          geo.userData.keepCPU = true;      // (the shape's copy is shared by every square: kept, not let go of per mesh by memory.js)
          const cellA = new Float32Array(li.length * 4), im = new THREE.InstancedMesh(geo, mk.startsWith('nrg') ? canMat(+mk.slice(3)) : surface(mk, A.tex), li.length), col = new THREE.Color();
          li.forEach((it, i) => { const fx = lv === 2 && FAMILY[it.fam].far; im.setMatrixAt(i, fx ? _m.multiplyMatrices(it.M, FAR_X[fx]) : it.M); cellA.set(lv === 2 && FAMILY[it.fam].farCell ? lipCell(it.cell) : it.cell, i * 4); im.setColorAt(i, col.setScalar(it.tint)); });
          geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cellA, 4));
          im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.receiveShadow = true; im.matrixAutoUpdate = false; grp.add(im); draws++;
          if (lv === 0) n += li.length;
        }
        grp.position.copy(mid).negate(); grp.updateMatrix(); grp.matrixAutoUpdate = false; lod.addLevel(grp, dist);
      });
      lod.updateMatrix(); lod.matrixAutoUpdate = false; lod.updateMatrixWorld(true); scene.add(lod);
    }
    this.count = n; this.cells = cells.size; this.meshes = draws;
    return n;
  }

  // a food spot on a stack or a bin's pile (once it's built): onto the top of the product nearest it of those that make
  // the pile's top (the top layer's sold from the front, and round ones leave gaps: a spot over a gap had nothing under it)
  stockSpot(v, s) {
    const L = s.laid || []; if (!L.length) return; let top = -Infinity; for (const q of L) top = Math.max(top, q[2]);
    let best = null, bd = Infinity; for (const q of L) { if (q[2] < top - 0.015) continue; const d = Math.hypot(q[0] - v.x, q[1] - v.z); if (d < bd) { bd = d; best = q; } }
    if (best) v.set(best[0], best[2] + 0.07, best[1]);
  }

  // ---- a shelf run: blocks of a product (2-6 facings) in their cardboard trays, each with its ticket on the shelf edge
  layRun(r, A, push, ticket, tray) {
    const box = new THREE.Box3(), list = (CATS[r.cat] || []).filter(d => !r.only || r.only(d)); if (!list.length) return box;
    const n = r.alongX ? new THREE.Vector3(0, 0, r.face) : new THREE.Vector3(r.face, 0, 0), along = r.alongX ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    const yaw = Math.atan2(n.x, n.z), left = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), n.clone().negate());      // (the left end of a block, as you face the shelf)
    const front = r.x, back = r.back ?? r.x - r.face * 0.3, D = Math.abs(front - back), clear = r.clear ?? 0.4;
    const at = (a, o, y) => r.alongX ? new THREE.Vector3(a, y, front - r.face * o) : new THREE.Vector3(front - r.face * o, y, a);      // (a along the run, o back from the front)
    const age = r.age ?? (() => { const q = rnd(); return q < 0.3 ? q * 0.4 : q < 0.7 ? 0.12 + (q - 0.3) * 0.8 : q < 0.92 ? 0.44 + (q - 0.7) * 1.4 : 0.75 + (q - 0.92) * 3; })();      // (a third just filled, most half a day in, the odd run nearly sold through)
    const eye = r.y > 0.8 && r.y < 1.6 ? 1.15 : 0.9, trays = TRAY[r.cat], useTray = !!trays && !r.noTray;
    const order = list.map((d, i) => [d, rnd() + (i === 0 ? 0 : 0)]).sort((p, q) => p[1] - q[1]).map(p => p[0]);
    let a = r.z0, bi = 0, skip = 0; const gaps = [];
    while (a < r.z1 - 0.05) {
      const d = r.design ? BY_KEY.get(r.design) : order[bi++ % order.length], fam = d.fam, lie = d.lie === true || (d.lie !== false && r.lie && FAMS[fam] === 'box' && fam !== 'bag');
      const [w, h, dd] = standing(d, lie), pitch = w + (GAP[fam] || 0.005), wall = useTray ? 0.006 : 0;
      if (h > clear || dd > D + 0.03) { if (r.design || ++skip > list.length * 2) break; continue; }      // (too tall for the gap to the shelf above, too deep for the shelf)
      let nf = w > 0.25 ? 1 + (rnd() < 0.4) : Math.max(2, Math.min(6, Math.round(1.5 + d.pop * 3 + rnd() * 1.5)));
      nf = Math.min(nf, Math.floor((r.z1 - a - 2 * wall) / pitch)); if (nf < 1) { if (r.design || ++skip > list.length * 2) break; continue; }      // (a narrower one might still fit the end)
      const rows = Math.max(1, Math.floor((D - 2 * wall + 0.002) / (dd + (GAP[fam] || 0.005)))), pile = lie || fam === 'tube' || fam === 'tray' ? Math.max(1, Math.min(PILE[fam] || 3, Math.floor((clear - 0.02) / (h + 0.003)))) : 1;
      const bw = nf * pitch + 2 * wall, a0 = a, base = r.y + (useTray ? 0.003 : 0);
      // how much of it's left: how long since the run was filled, how fast it sells, at eye level or not
      let f = 1 - age * (0.22 + d.pop * 0.55) * eye + (rnd() - 0.5) * 0.16; if (age < 0.12) f = 1; f = Math.max(0, Math.min(1, f));
      if (useTray) { const trayStyle = trays[bi % trays.length], ty = r.y, tM = new THREE.Matrix4().makeRotationY(yaw).setPosition(at(a0 + bw / 2, 0, ty)).multiply(_s.makeScale(bw, Math.min(0.12, Math.max(0.035, h * 0.3)), Math.min(D, rows * (dd + (GAP[fam] || 0.005)) + 2 * wall)));
        tM.multiply(_t.makeTranslation(0, 0, -0.5 / 1)); tray(trayStyle, tM, box); }
      if (r.tick) { const ta = a0 + bw / 2 + (left.dot(along) > 0 ? 1 : -1) * (bw / 2 - TICKET[0] / 2 - 0.004); const p = r.alongX ? new THREE.Vector3(ta, r.tick[1], r.tick[0] + r.face * 0.004) : new THREE.Vector3(r.tick[0] + r.face * 0.004, r.tick[1], ta); ticket(d.key, p.x, p.y, p.z, yaw); }
      for (let i = 0; i < nf; i++) {
        const fi = f >= 0.98 ? 1 : Math.max(0, Math.min(1, f + (rnd() - 0.5) * 0.5)), ac = a0 + wall + pitch * (i + 0.5);
        // (by a food spot (r.keep, along the run) the front one's been bought: room for the food on the shelf's lip)
        const spot = r.keep && r.keep.some(k => Math.abs(k - ac) < 0.15 + pitch / 2), cnt = Math.min(Math.round(rows * fi), spot ? rows - 1 : rows);
        if (cnt === 0) { if (!spot) gaps.push({ a: ac, w: pitch, base }); continue; }
        const messy = cnt < rows ? 1 : 0.3, round = FAMS[fam] === 'round', jy = round ? 0.5 : fam === 'bag' ? 0.07 : 0.035;
        for (let k = rows - cnt; k < rows; k++) {
          const o = Math.min(wall + (dd + (GAP[fam] || 0.005)) * k + dd / 2, D - wall - dd / 2);      // (one deeper than the shelf stands over its front edge, not into the back)
          // the last one left at the back of its facing, if it's tall and stands: tipped back, its top resting on the back
          // (brought forward by as much as its top goes back, so it touches the back and doesn't go into it)
          const lone = cnt === 1 && !lie && !round && fam !== 'tray' && h > dd * 2.2 && rnd() < 0.55, lean = lone ? 0.07 + rnd() * 0.1 : 0;
          for (let s = 0; s < pile; s++) {
            if (s > 0 && rnd() > fi + 0.25) break;
            const p = at(ac + (rnd() - 0.5) * 0.004 * messy, o - (lean ? h * Math.sin(lean) + 0.003 : 0) + (lean ? 0 : (rnd() - 0.5) * 0.004 * messy), base + s * (h + 0.002));
            const M = place(d, p, yaw + (rnd() - 0.5) * 2 * jy * messy * (s ? 0.5 : 1), { lie, lean });
            push(famOf(d), cellOf(A, d), M, this.tint(o, D, r), box);
          }
        }
      }
      a = a0 + bw + 0.012 + rnd() * 0.01;
    }
    // something left on the wrong shelf: in an empty facing, at the front
    if (gaps.length && rnd() < (r.misplace ?? 0.22)) {
      const g = gaps[Math.floor(rnd() * gaps.length)], cats = Object.keys(CATS).filter(c => c !== r.cat && c !== 'buy' && c !== 'roll' && c !== 'meat' && c !== 'froze'), dl = CATS[cats[Math.floor(rnd() * cats.length)]], d = dl[Math.floor(rnd() * dl.length)];
      const [w, h, dd] = standing(d, false), turn = (rnd() - 0.5) * 0.5;      // (turned a little, and still inside its gap: it doesn't go into its neighbours)
      if (w * Math.cos(turn) + dd * Math.abs(Math.sin(turn)) < g.w - 0.004 && h < clear && dd < D) { const M = place(d, at(g.a, dd / 2 + 0.01, g.base), yaw + turn); push(famOf(d), cellOf(A, d), M, this.tint(dd / 2, D, r), box); }
    }
    return box;
  }
  tint(o, D, r) { return Math.max(0.68, Math.min(1, (1 - 0.26 * Math.min(1, o / Math.max(0.1, D))) * (r.shade ?? 1) * (0.97 + rnd() * 0.03))); }

  // ---- a stack: rows and layers of one product (or a few, side by side); the top layer's been taken from
  layStack(s, A, push, ticket, tray) {
    const box = new THREE.Box3(), list = s.design ? [BY_KEY.get(s.design)] : (CATS[s.cat] || []); s.laid = []; if (!list.length || !list[0]) return box;
    const n = s.alongX ? new THREE.Vector3(0, 0, s.face) : new THREE.Vector3(s.face, 0, 0), yaw = Math.atan2(n.x, n.z);
    const W = s.alongX ? s.w : s.d, Dp = s.alongX ? s.d : s.w;      // (across it as you face it, and back into it)
    const zones = s.design ? 1 : Math.max(1, Math.min(list.length, Math.round(W / 0.55)));
    const at = (a, o, y) => s.alongX ? new THREE.Vector3(s.cx + a, y, s.cz + s.face * (Dp / 2 - o)) : new THREE.Vector3(s.cx + s.face * (Dp / 2 - o), y, s.cz + a);
    const start = Math.floor(rnd() * list.length);
    for (let z = 0; z < zones; z++) {
      const d = list[(start + z) % list.length], lie = d.lie === true || (d.lie !== false && s.lie && d.fam !== 'bag'), [w, h, dd] = standing(d, lie), fam = d.fam;
      const zw = W / zones, a0 = -W / 2 + z * zw, pitch = w + (GAP[fam] || 0.005) + (s.loose ? 0.03 : 0), dpitch = dd + (GAP[fam] || 0.005) + (s.loose ? 0.03 : 0);
      const nf = Math.max(1, Math.floor(zw / pitch)), rows = Math.max(1, Math.floor(Dp / dpitch)), lh = Math.max(s.layerH, h + 0.004);
      const layers = Math.max(1, Math.min(s.layers, Math.floor((s.top ?? 9) / lh) || s.layers));
      if (s.tick) { const ta = a0 + zw / 2; const p = s.alongX ? new THREE.Vector3(s.cx + ta, s.tick[1], s.tick[0]) : new THREE.Vector3(s.tick[0], s.tick[1], s.cz + ta); ticket(d.key, p.x, p.y, p.z, yaw); }
      for (let l = 0; l < layers; l++) {
        const y = s.y + l * lh, top = l === layers - 1, take = top ? (s.take ?? 0.35) : 0;
        if (s.tray != null) tray(s.tray, new THREE.Matrix4().makeRotationY(yaw).setPosition(at(a0 + zw / 2, Dp / 2, y - 0.004)).multiply(_s.makeScale(zw - 0.01, 0.05, Dp - 0.01)), box);
        for (let i = 0; i < nf; i++) for (let k = 0; k < rows; k++) {
          if (top && rnd() < take * (1.3 - k / rows) && (s.laid.length || z < zones - 1 || i < nf - 1 || k < rows - 1)) continue;      // (taken from the front of the top layer first; never the last one left)
          const loose = top && s.loose, j = loose ? 0.25 : FAMS[fam] === 'round' ? 0.5 : 0.03;
          const p = at(a0 + pitch * (i + 0.5) + (zw - nf * pitch) / 2 + (loose ? (rnd() - 0.5) * 0.02 : 0), dpitch * (k + 0.5) + (loose ? (rnd() - 0.5) * 0.02 : 0), y + 0.001);
          const M = place(d, p, yaw + (rnd() - 0.5) * j, { lie }); push(famOf(d), cellOf(A, d), M, this.tint(dpitch * k, Dp, s), box);
          { const g0 = geometries()[FAMILY[fam].geo[0]]; if (!g0.boundingBox) g0.computeBoundingBox(); const bb = _bb.copy(g0.boundingBox).applyMatrix4(M); s.laid.push([(bb.min.x + bb.max.x) / 2, (bb.min.z + bb.max.z) / 2, bb.max.y]); }      // (where each one's top is: a food spot on the stack sits on one, stockSpot)
        }
      }
    }
    return box;
  }
}

// the shelf edge's ticket channel: the shop's blue strip, a lip catching the light (the tickets themselves are stock)
export function priceTex() {
  return canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 2, w, 2); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, h - 3, w, 3); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, 10, w, 8); });
}
