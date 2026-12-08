// THE WEAPONS' MODELLING KIT (js/weapons): the pieces every gun is built from, in metres at real size.
//   ext   a side profile (z back, y up: how a gunsmith draws it) extruded across the gun, every edge rounded (a real
//         bevel with smooth normals, not a flat box), holes allowed (a trigger guard is a hole in the frame)
//   lathe a profile turned round the barrel axis (barrels with a bore, muzzle devices, scope tubes, knobs, rounds)
//   box   a block with rounded edges (an ext of a rounded rectangle); cyl a plain turned cylinder; tube a bent rod
// Every piece is made of a SURF (mat.js) and gets texture positions in metres, its baked ambient occlusion (by hand:
// `ao`) and wear on its rounded edges. A Kit collects pieces into the gun's moving parts and merges each part into one
// indexed geometry. q is the level of detail (0 close up, 1 mid, 2 far): fewer segments, and small details skipped.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SURF, packSurf } from './mat.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

// ---- 2D outlines: [[u, v, r?], ...] with each corner rounded by r (its own, or the default). Returns points
// { u, v, e } where e marks the inside of a rounded corner (where the wear goes)
export function outline(pts, rDef = 0, segs = 2) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = p.length > 2 && p[2] != null ? p[2] : rDef;
    const d0x = p[0] - a[0], d0y = p[1] - a[1], d1x = b[0] - p[0], d1y = b[1] - p[1], l0 = Math.hypot(d0x, d0y), l1 = Math.hypot(d1x, d1y);
    if (r <= 0 || segs < 1 || l0 < 1e-6 || l1 < 1e-6) { out.push({ u: p[0], v: p[1], e: 0 }); continue; }
    const ux = d0x / l0, uy = d0y / l0, vx = d1x / l1, vy = d1y / l1, cosT = -(ux * vx + uy * vy), phi = Math.acos(Math.max(-1, Math.min(1, cosT)));      // (phi: the angle inside the corner)
    if (phi > Math.PI - 0.02) { out.push({ u: p[0], v: p[1], e: 0 }); continue; }      // (dead straight: no corner)
    let t = r / Math.tan(phi / 2); t = Math.min(t, l0 * 0.48, l1 * 0.48); const R = t * Math.tan(phi / 2);
    const ax = p[0] - ux * t, ay = p[1] - uy * t, bx = p[0] + vx * t, by = p[1] + vy * t;
    let bsx = -ux + vx, bsy = -uy + vy; const bl = Math.hypot(bsx, bsy) || 1; bsx /= bl; bsy /= bl; const cd = R / Math.sin(phi / 2), cx = p[0] + bsx * cd, cy = p[1] + bsy * cd;
    const a0 = Math.atan2(ay - cy, ax - cx); let da = Math.atan2(by - cy, bx - cx) - a0; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    for (let k = 0; k <= segs; k++) { const ang = a0 + da * k / segs; out.push({ u: cx + Math.cos(ang) * R, v: cy + Math.sin(ang) * R, e: k > 0 && k < segs ? 1 : 0 }); }
  }
  return out;
}
// a circle / an ellipse / a rounded rectangle as an outline (for holes and simple shapes)
export const circle = (cu, cv, r, n = 16, rv = r) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [cu + Math.cos(a) * r, cv + Math.sin(a) * rv, 0]; });
export const rrect = (u0, v0, u1, v1, r) => [[u0, v0, r], [u1, v0, r], [u1, v1, r], [u0, v1, r]];
// points along a quadratic or cubic curve (for outlines: sweeps of a stock, a grip's belly, a magazine's curve)
export function curve(p0, c0, c1, p1, n = 6) { const out = []; for (let i = 1; i <= n; i++) { const t = i / n, s = 1 - t;
  if (!p1) { out.push([s * s * p0[0] + 2 * s * t * c0[0] + t * t * c1[0], s * s * p0[1] + 2 * s * t * c0[1] + t * t * c1[1], 0]); continue; }
  out.push([s * s * s * p0[0] + 3 * s * s * t * c0[0] + 3 * s * t * t * c1[0] + t * t * t * p1[0], s * s * s * p0[1] + 3 * s * s * t * c0[1] + 3 * s * t * t * c1[1] + t * t * t * p1[1], 0]); } return out; }

const area = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a.u * b.v - b.u * a.v; } return s / 2; };
function clean(pts) { const o = []; for (const p of pts) { const q = o[o.length - 1]; if (!q || Math.hypot(p.u - q.u, p.v - q.v) > 1e-6) o.push(p); } while (o.length > 2 && Math.hypot(o[0].u - o[o.length - 1].u, o[0].v - o[o.length - 1].v) < 1e-6) o.pop(); return o; }

// a geometry under construction: positions, normals, texture positions (metres), wear, and triangles
class Mesh { constructor() { this.P = []; this.N = []; this.U = []; this.E = []; this.I = []; }
  v(x, y, z, nx, ny, nz, u, w, e) { this.P.push(x, y, z); this.N.push(nx, ny, nz); this.U.push(u, w); this.E.push(e); return this.P.length / 3 - 1; }
  // a triangle, turned to face the way its corners' normals do
  tri(a, b, c) { const P = this.P, N = this.N, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], e1x = P[b * 3] - ax, e1y = P[b * 3 + 1] - ay, e1z = P[b * 3 + 2] - az, e2x = P[c * 3] - ax, e2y = P[c * 3 + 1] - ay, e2z = P[c * 3 + 2] - az;
    const fx = e1y * e2z - e1z * e2y, fy = e1z * e2x - e1x * e2z, fz = e1x * e2y - e1y * e2x, nx = N[a * 3] + N[b * 3] + N[c * 3], ny = N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1], nz = N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2];
    if (fx * nx + fy * ny + fz * nz < 0) this.I.push(a, c, b); else this.I.push(a, b, c); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('wuv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('edge', new THREE.Float32BufferAttribute(this.E, 1)); g.setIndex(this.I); return g; }
}

// ---- EXTRUDE: an outline in (u, v) = (z, y) pushed across x, w wide, its edges rounded by b
// o: { b: bevel radius, bs: bevel segments, holes: [outline points], crease: smoothing angle (rad) }
export function extrude(pts, w, o = {}) {
  const b = Math.min(o.b ?? 0.0015, w * 0.45), bs = b > 0 ? (o.bs ?? 2) : 0, crease = Math.cos(o.crease ?? 0.62), M = new Mesh();
  let outer = clean(pts); if (area(outer) < 0) outer = outer.reverse();
  const holes = (o.holes || []).map(h => { let c = clean(h); if (area(c) > 0) c = c.reverse(); return c; });
  // the rings across: x, how far in (the bevel), the normal's x part and its outline part, wear
  const L = []; if (bs > 0) { for (let j = bs; j >= 0; j--) { const t = j / bs * Math.PI / 2; L.push([-(w / 2 - b + b * Math.sin(t)), b * (1 - Math.cos(t)), -Math.sin(t), Math.cos(t), j > 0 && j < bs ? 1 : 0]); }
    for (let j = 0; j <= bs; j++) { const t = j / bs * Math.PI / 2; L.push([w / 2 - b + b * Math.sin(t), b * (1 - Math.cos(t)), Math.sin(t), Math.cos(t), j > 0 && j < bs ? 1 : 0]); } }
  else L.push([-w / 2, 0, 0, 1, 0], [w / 2, 0, 0, 1, 0]);
  const loops = [outer, ...holes], inset = [];
  for (const lp of loops) {
    const n = lp.length, en = [], mi = [], sm = [], s = [0];
    for (let i = 0; i < n; i++) { const a = lp[i], c = lp[(i + 1) % n], du = c.u - a.u, dv = c.v - a.v, l = Math.hypot(du, dv) || 1; en.push([dv / l, -du / l]); if (i) s.push(s[i - 1] + Math.hypot(lp[i].u - lp[i - 1].u, lp[i].v - lp[i - 1].v)); }
    s.push(s[n - 1] + Math.hypot(lp[0].u - lp[n - 1].u, lp[0].v - lp[n - 1].v));
    for (let i = 0; i < n; i++) { const n0 = en[(i + n - 1) % n], n1 = en[i], d = n0[0] * n1[0] + n0[1] * n1[1]; sm.push(d > crease); let mx = (n0[0] + n1[0]) / (1 + d), my = (n0[1] + n1[1]) / (1 + d); const ml = Math.hypot(mx, my); if (ml > 3) { mx *= 3 / ml; my *= 3 / ml; } mi.push([mx, my]); }
    if (b > 0) unfold(lp, mi, b);
    const nrm = (i, side) => { const k = side ? i : i; const n0 = en[(k + n - 1) % n], n1 = en[k]; if (!sm[k]) return side === 'start' ? n1 : n0; const x = n0[0] + n1[0], y = n0[1] + n1[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = lp[i], C = lp[j], nA = sm[i] ? nrm(i) : en[i], nC = sm[j] ? nrm(j) : en[i], row = [];
      for (const [x, d, nx, k, le] of L) { row.push([
        M.v(x, A.v - mi[i][1] * d, A.u - mi[i][0] * d, nx, nA[1] * k, nA[0] * k, s[i], x, Math.max(le, A.e)),
        M.v(x, C.v - mi[j][1] * d, C.u - mi[j][0] * d, nx, nC[1] * k, nC[0] * k, s[i + 1], x, Math.max(le, C.e))]); }
      for (let r = 0; r + 1 < row.length; r++) { const [a0, a1] = row[r], [b0, b1] = row[r + 1]; M.tri(a0, a1, b1); M.tri(a0, b1, b0); } }
    inset.push(lp.map((p, i) => new THREE.Vector2(p.u - mi[i][0] * b, p.v - mi[i][1] * b)));
  }
  // the two faces (the outline inset by the bevel, holes and all)
  const faces = THREE.ShapeUtils.triangulateShape(inset[0].slice(), inset.slice(1).map(h => h.slice())), flat = inset.flat();
  if (Kit.debug) { const fa = faces.reduce((t, f) => { const p = flat[f[0]], q = flat[f[1]], r = flat[f[2]]; return t + Math.abs((q.x - p.x) * (r.y - p.y) - (r.x - p.x) * (q.y - p.y)) / 2; }, 0);
    const ar = (L) => Math.abs(L.reduce((t, p, i) => { const q = L[(i + 1) % L.length]; return t + p.x * q.y - q.x * p.y; }, 0) / 2), pa = ar(inset[0]) - inset.slice(1).reduce((t, h) => t + ar(h), 0);
    if (Math.abs(fa - pa) > 1e-8 + pa * 0.002) (Kit.faults || (Kit.faults = [])).push(`guns.js:${gunsLine()} (its face ${(fa * 1e4).toFixed(2)} cm2, its outline ${(pa * 1e4).toFixed(2)} cm2)`); }
  for (const sx of [-1, 1]) { const base = M.P.length / 3; for (const q of flat) M.v(sx * w / 2, q.y, q.x, sx, 0, 0, q.x, q.y, 0); for (const f of faces) M.tri(base + f[0], base + f[1], base + f[2]); }
  return M.geo();
}

// a corner rounded tighter than the bevel (r under b) folds the face's outline back over itself there (the inset runs
// backwards round it), and the face's triangles come out wrong (a hole half filled, part of the frame missing). Each
// run of edges that comes out backwards closes up to the point where the lines of the edges either side meet (the
// sharp corner the inset should have), and the bevel's rows there run straight to it
function unfold(lp, mi, b) {
  const n = lp.length, Q = lp.map((p, i) => [p.u - mi[i][0] * b, p.v - mi[i][1] * b]), nx = (i) => (i + 1) % n, pv = (i) => (i + n - 1) % n;
  const fwd = (a, c, i, j) => (c[0] - a[0]) * (lp[j].u - lp[i].u) + (c[1] - a[1]) * (lp[j].v - lp[i].v) >= 0;      // (the inset a to c runs the way the outline runs from i to j)
  for (let pass = 0; pass < 3; pass++) {
    let start = -1; for (let i = 0; i < n; i++) if (fwd(Q[i], Q[nx(i)], i, nx(i))) { start = i; break; }
    if (start < 0) return;
    let moved = false;
    for (let c = 1; c <= n; c++) {
      let i = (start + c) % n, e = nx(i), len = 1, K = null; if (fwd(Q[i], Q[e], i, e)) continue;
      for (let g = 0; g < n; g++) {      // (the run grows until the edges either side run forwards into the point it closes up to)
        while (len < n - 2 && !fwd(Q[e], Q[nx(e)], e, nx(e))) { e = nx(e); len++; }
        const p0 = pv(i), p1 = nx(e), d1 = [lp[i].u - lp[p0].u, lp[i].v - lp[p0].v], d2 = [lp[p1].u - lp[e].u, lp[p1].v - lp[e].v], cr = d1[0] * d2[1] - d1[1] * d2[0];
        let au = 0, av = 0; for (let m = 0; m <= len; m++) { au += Q[(i + m) % n][0]; av += Q[(i + m) % n][1]; } K = [au / (len + 1), av / (len + 1)];
        if (Math.abs(cr) > 1e-14) { const t = ((Q[p1][0] - Q[p0][0]) * d2[1] - (Q[p1][1] - Q[p0][1]) * d2[0]) / cr, x = Q[p0][0] + d1[0] * t, y = Q[p0][1] + d1[1] * t; if (Math.hypot(x - K[0], y - K[1]) < 2 * b) K = [x, y]; }
        let grew = false;
        if (len < n - 2 && !fwd(Q[p0], K, p0, i)) { i = p0; len++; grew = true; }
        if (len < n - 2 && !fwd(K, Q[p1], e, p1)) { e = p1; len++; grew = true; }
        if (!grew) break;
      }
      for (let m = 0; m <= len; m++) { const k = (i + m) % n; Q[k] = K; mi[k] = [(lp[k].u - K[0]) / b, (lp[k].v - K[1]) / b]; }
      moved = true; c += len;
    }
    if (!moved) return;
  }
}
const gunsLine = () => ((new Error().stack.split('\n').find(l => /(?:guns|items)\.js:\d+/.test(l)) || '').match(/(?:guns|items)\.js:(\d+)/) || [])[1];

// ---- LATHE: a profile [[r, z, fillet?], ...] turned round the z axis (the barrel axis), along the outside either way
// (front to back or back to front: it's turned round to face out, below). Open (a tube's end left open) unless it starts
// and ends on the axis or loops back round (a hollow barrel: outside front to back, the back face in, the bore back to
// front, the muzzle face out)
export function lathe(prof, o = {}) {
  const segs = o.n ?? 24, arc = o.arc ?? Math.PI * 2, a0 = o.a0 ?? 0, crease = Math.cos(o.crease ?? 0.62), closed = !!o.closed, M = new Mesh();
  let P = prof.map(p => [p[0], p[1], p[2] ?? 0]);
  // (its faces out: the profile anticlockwise in (r, z), or a band with no area front to back. Drawn back to front it
  // came out inside out: lit from the wrong side, its near side culled and the inside of its far side seen)
  const ar = P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (ar < -1e-12 || (Math.abs(ar) <= 1e-12 && P[P.length - 1][1] < P[0][1])) P = P.reverse();
  const pts = clean(outline(P, 0, o.fs ?? 2).map(p => ({ u: p.u, v: p.v, e: p.e }))), n = pts.length;
  const en = [], m = closed ? n : n - 1; for (let i = 0; i < m; i++) { const a = pts[i], c = pts[(i + 1) % n], dr = c.u - a.u, dz = c.v - a.v, l = Math.hypot(dr, dz) || 1; en.push([dz / l, -dr / l]); }
  const s = [0]; for (let i = 1; i <= m; i++) s.push(s[i - 1] + Math.hypot(pts[i % n].u - pts[i - 1].u, pts[i % n].v - pts[i - 1].v));
  const rAvg = Math.max(0.002, pts.reduce((t, p) => t + p.u, 0) / n);
  const full = Math.abs(arc - Math.PI * 2) < 1e-6, cols = full ? segs + 1 : segs + 1;
  for (let i = 0; i < m; i++) {      // each profile segment's strip, its ends smoothed with its neighbours (or not, at a crease)
    const A = pts[i], C = pts[(i + 1) % n], ni = en[i], pv = (closed || i > 0) ? en[(i + m - 1) % m] : null, nx = (closed || i < m - 1) ? en[(i + 1) % m] : null;
    const sm = (q) => q && ni[0] * q[0] + ni[1] * q[1] > crease, nA = sm(pv) ? [ni[0] + pv[0], ni[1] + pv[1]] : ni, nC = sm(nx) ? [ni[0] + nx[0], ni[1] + nx[1]] : ni, lA = Math.hypot(...nA) || 1, lC = Math.hypot(...nC) || 1;
    const base = M.P.length / 3;
    for (let k = 0; k < cols; k++) { const t = a0 + arc * k / segs, c = Math.cos(t), sn = Math.sin(t);
      M.v(A.u * c, A.u * sn, A.v, nA[0] / lA * c, nA[0] / lA * sn, nA[1] / lA, t * rAvg, s[i], A.e);
      M.v(C.u * c, C.u * sn, C.v, nC[0] / lC * c, nC[0] / lC * sn, nC[1] / lC, t * rAvg, s[i + 1], C.e); }
    for (let k = 0; k + 1 < cols; k++) { const a = base + k * 2, b = a + 1, c2 = a + 2, d = a + 3; if (A.u > 1e-7 || C.u > 1e-7) { M.tri(a, b, d); M.tri(a, d, c2); } }
  }
  return M.geo();
}

// ---- a bent rod along points (Vector3-able arrays), round, r thick; ends capped with a dome
export function tube(path, r, o = {}) {
  const pts = path.map(p => new THREE.Vector3(...p)), cur = pts.length > 2 && !o.sharp ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : (() => { const c = new THREE.CurvePath(); for (let i = 0; i + 1 < pts.length; i++) c.add(new THREE.LineCurve3(pts[i], pts[i + 1])); return c; })();
  const len = cur.getLength(), g = new THREE.TubeGeometry(cur, o.n ?? Math.max(4, Math.round(len / 0.01)), r, o.rs ?? 8, false);
  const uv = g.attributes.uv; const U = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { U[i * 2] = uv.getX(i) * len; U[i * 2 + 1] = uv.getY(i) * Math.PI * 2 * r; }
  g.deleteAttribute('uv'); g.setAttribute('wuv', new THREE.BufferAttribute(U, 2)); g.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(uv.count), 1));
  if (o.caps === false) return g;
  const caps = [pts[0], pts[pts.length - 1]].map(p => { const s = sphere(r, { n: o.rs ?? 8 }); s.translate(p.x, p.y, p.z); return s; });
  return mergeGeometries([g, ...caps]);
}
export function sphere(r, o = {}) { const n = o.n ?? 12, g = new THREE.SphereGeometry(r, n, Math.max(4, n >> 1)); return uvMetres(g, Math.PI * 2 * r, Math.PI * r); }
export function torus(R, r, o = {}) { const g = new THREE.TorusGeometry(R, r, o.rs ?? 8, o.n ?? 20, o.arc ?? Math.PI * 2); return uvMetres(g, (o.arc ?? Math.PI * 2) * R, Math.PI * 2 * r); }
function uvMetres(g, su, sv) { const uv = g.attributes.uv, U = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { U[i * 2] = uv.getX(i) * su; U[i * 2 + 1] = uv.getY(i) * sv; }
  g.deleteAttribute('uv'); g.setAttribute('wuv', new THREE.BufferAttribute(U, 2)); g.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(uv.count), 1)); return g; }

// ---- THE KIT: k.part('act'); k.box(...); ... k.done() -> { body, mag, act, spin } merged geometries
// Placement o: { at: [x, y, z], rot: [x, y, z] (radians), s: SURF name, c: a colour instead of the SURF's, ao: 0..1
// (baked occlusion, 1 open), wear: how much of the rounded edges' wear shows (0 none), mir: also its mirror across x }
export class Kit {
  constructor(q = 0, wear = 0.6) { this.q = q; this.wear = wear; this.parts = { body: [], mag: [], act: [], spin: [] }; this.cur = this.parts.body; this.tris = 0; this.used = new Set(); }
  part(name) { this.cur = this.parts[name] || (this.parts[name] = []); this.curName = name; return this; }
  // segments for the level of detail
  segs(n) { return this.q === 0 ? n : this.q === 1 ? Math.max(6, Math.round(n * 0.5)) : Math.max(5, Math.round(n * 0.3)); }
  bev(b) { return this.q === 2 ? 0 : b; }
  bs() { return this.q === 0 ? 2 : 1; }
  fs() { return this.q === 0 ? 3 : this.q === 1 ? 1 : 0; }
  // place a piece: its transform, what it's made of
  put(g, o = {}) {
    const S = SURF[o.s || 'polymer'] || SURF.polymer, col = _c.set(o.c ?? S[0]), [rough, metal, type] = [o.r ?? S[1], o.m ?? S[2], o.t ?? S[3]], ao = o.ao ?? 1, wear = (o.wear ?? 1) * this.wear;
    _m.compose(_p.set(...(o.at || [0, 0, 0])), _q.setFromEuler(_e.set(...(o.rot || [0, 0, 0]), o.order || 'XYZ')), _s.set(...(o.sc || [1, 1, 1]))); g.applyMatrix4(_m);
    const n = g.attributes.position.count, C = new Uint8Array(n * 3), Sf = new Uint8Array(n * 4), E = g.attributes.edge, cr = Math.round(col.r * 255), cg = Math.round(col.g * 255), cb = Math.round(col.b * 255);
    for (let i = 0; i < n; i++) { C[i * 3] = cr; C[i * 3 + 1] = cg; C[i * 3 + 2] = cb; const p = packSurf(rough, metal, ao, type, (E ? E.getX(i) : 0) * wear); Sf.set(p, i * 4); }
    g.deleteAttribute('edge'); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setAttribute('surf', new THREE.BufferAttribute(Sf, 4, true));
    if (o.aoY) aoGrad(g, o.aoY);      // (a little darker towards a buried end: [axis, from, to, ao at from])
    this.cur.push(g); this.tris += (g.index ? g.index.count : n) / 3; this.used.add(o.s || 'polymer');
    if (o.mir) { const m = g.clone(); mirrorX(m); this.cur.push(m); this.tris += (m.index ? m.index.count : n) / 3; }
    if (Kit.debug) { const at = (new Error().stack.split('\n').find(l => /(?:guns|items)\.js:\d+/.test(l)) || '').match(/(?:guns|items)\.js:(\d+)/); for (const q of o.mir ? [g, this.cur[this.cur.length - 1]] : [g]) { q.computeBoundingBox(); (this.pieces || (this.pieces = [])).push({ box: q.boundingBox.clone(), part: this.curName || 'body', line: at ? +at[1] : 0, s: o.s || 'polymer' }); } }
    return g;
  }
  // the pieces (each returns the kit)
  ext(pts, w, o = {}) { this.put(extrude(outline(pts, o.rr ?? 0.0012, this.fs()), w, { b: this.bev(o.b ?? 0.0012), bs: this.bs(), holes: (o.holes || []).map(h => outline(h, o.hr ?? 0.0008, this.fs())), crease: o.crease }), o); return this; }
  // a plain sharp box (12 triangles) for small details: slots, notches, ribs
  blk(w, h, d, o = {}) { const g = new THREE.BoxGeometry(w, h, d); return this.put(uvMetres(g, Math.max(w, d), Math.max(h, d)), o) && this; }
  box(w, h, d, o = {}) { const r = Math.min(o.r0 ?? 0.0015, h * 0.45, d * 0.45); return this.ext(rrect(-d / 2, -h / 2, d / 2, h / 2, r), w, { ...o, rr: r, b: Math.min(o.b ?? r, w * 0.45) }); }
  lathe(prof, o = {}) { this.put(lathe(prof, { n: this.segs(o.n ?? 24), fs: this.fs(), closed: o.closed, arc: o.arc, a0: o.a0, crease: o.crease }), o); return this; }
  // a plain cylinder along z (len long, radius r, the far end r1), its rims rounded by ch
  cyl(r, len, o = {}) { const r1 = o.r1 ?? r, ch = o.ch ?? Math.min(0.0008, r * 0.3); const p = o.open ? [[r, -len / 2], [r1, len / 2]] : [[0, -len / 2], [r, -len / 2, ch], [r1, len / 2, ch], [0, len / 2]];
    this.put(lathe(p, { n: this.segs(o.n ?? 20), fs: this.fs() }), o); return this; }
  tube(path, r, o = {}) { this.put(tube(path, r, { rs: this.q === 2 ? 5 : o.rs ?? 8, n: o.n, sharp: o.sharp, caps: o.caps }), o); return this; }
  sphere(r, o = {}) { this.put(sphere(r, { n: this.segs(o.n ?? 12) }), o); return this; }
  torus(R, r, o = {}) { this.put(torus(R, r, { rs: this.q === 2 ? 4 : o.rs ?? 8, n: this.segs(o.n ?? 20), arc: o.arc }), o); return this; }
  // details only drawn close up (q 0), or up to q
  fine(fn, upTo = 0) { if (this.q <= upTo) fn(this); return this; }
  // merge each part (null if it has nothing)
  done() { const out = {}; for (const k in this.parts) { const ps = this.parts[k]; out[k] = ps.length ? mergeGeometries(ps) : null; if (out[k]) { out[k].computeBoundingBox(); out[k].computeBoundingSphere(); } for (const p of ps) p.dispose(); } return out; }
}
// (Kit.debug: which pieces touch nothing else: each piece's box, grown by tol, against every other's; the groups that
// don't join the biggest one are floating. For the weapons test and the reference sheets)
Kit.debug = false;
export function floating(pieces, tol = 0.0006) {
  const n = pieces.length, up = [...Array(n).keys()], find = (i) => up[i] === i ? i : (up[i] = find(up[i]));
  const B = pieces.map(p => p.box.clone().expandByScalar(tol));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (B[i].intersectsBox(B[j])) { const a = find(i), b = find(j); if (a !== b) up[a] = b; }
  const groups = new Map(); for (let i = 0; i < n; i++) { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
  const all = [...groups.values()].sort((a, b) => b.length - a.length); return all.slice(1).map(g => g.map(i => pieces[i]));
}
function mirrorX(g) { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } const I = g.index; if (I) for (let i = 0; i < I.count; i += 3) { const a = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, a); } }
function aoGrad(g, [ax, from, to, k]) { const P = g.attributes.position, S = g.attributes.surf, c = ax === 'x' ? 0 : ax === 'y' ? 1 : 2; for (let i = 0; i < P.count; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)][c], t = Math.min(1, Math.max(0, (v - from) / (to - from))); S.setZ(i, S.getZ(i) * (k + (1 - k) * t)); } }
