// MAP AUDIT, the extra checks (Node): the built level's triangles (MapAudit.dump, with the leaf cards) in a bounding
// volume tree, rays cast from where people really stand, and what the level says about itself (MapProbe.info).
// Each check is a function of the context X and returns problems in the same shape as lib/mapaudit_checks.mjs
// ({ type, what, a: { name, where, piece }, b, at, size, n, box, seen, sev, note }). The list (CHECKS) and what each
// one looks for is at the bottom; tests/mapaudit.test.mjs runs them (CHECK= picks some).
import { decode } from './mapaudit_checks.mjs';

// ------------------------------------------------------------------ the tree
const F_OPAQUE = 1, F_FOL = 2, F_GLASS = 4, F_DORM = 8, F_DOUBLE = 16, F_BACK = 32, F_NEG = 64, F_BASIC = 128;
export function buildTree(d) {
  const all = decode(d), N = all.length / 9 | 0, tp = new Uint32Array(N), pf = new Uint8Array(d.pieces.length);
  d.pieces.forEach((p, i) => {
    let f = 0; if (p.fol) f |= F_FOL; else if (p.tr && (p.op ?? 1) < 0.95) f |= F_GLASS; else f |= F_OPAQUE;
    if (p.dorm) f |= F_DORM; if (p.side === 2) f |= F_DOUBLE; if (p.side === 1) f |= F_BACK; if (p.neg) f |= F_NEG; if (p.basic) f |= F_BASIC;
    pf[i] = f; for (let t = p.t0; t < p.t0 + p.nt; t++) tp[t] = i;
  });
  const cen = new Float32Array(N * 3), tb = new Float32Array(N * 6);
  for (let t = 0; t < N; t++) { const o = t * 9; for (let a = 0; a < 3; a++) { const v0 = all[o + a], v1 = all[o + 3 + a], v2 = all[o + 6 + a]; const lo = Math.min(v0, v1, v2), hi = Math.max(v0, v1, v2); tb[t * 6 + a] = lo; tb[t * 6 + 3 + a] = hi; cen[t * 3 + a] = (lo + hi) / 2; } }
  const idx = new Uint32Array(N); for (let i = 0; i < N; i++) idx[i] = i;
  const maxNodes = Math.max(1, 2 * N), nb = new Float32Array(maxNodes * 6), nl = new Int32Array(maxNodes), ns = new Int32Array(maxNodes), nc = new Int32Array(maxNodes);
  let nn = 0; const stack = [[0, N, nn++]];
  while (stack.length) {
    const [s, e, id] = stack.pop(); let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, cx0 = Infinity, cy0 = Infinity, cz0 = Infinity, cx1 = -Infinity, cy1 = -Infinity, cz1 = -Infinity;
    for (let i = s; i < e; i++) { const t = idx[i], b = t * 6, c = t * 3;
      if (tb[b] < x0) x0 = tb[b]; if (tb[b + 1] < y0) y0 = tb[b + 1]; if (tb[b + 2] < z0) z0 = tb[b + 2]; if (tb[b + 3] > x1) x1 = tb[b + 3]; if (tb[b + 4] > y1) y1 = tb[b + 4]; if (tb[b + 5] > z1) z1 = tb[b + 5];
      if (cen[c] < cx0) cx0 = cen[c]; if (cen[c + 1] < cy0) cy0 = cen[c + 1]; if (cen[c + 2] < cz0) cz0 = cen[c + 2]; if (cen[c] > cx1) cx1 = cen[c]; if (cen[c + 1] > cy1) cy1 = cen[c + 1]; if (cen[c + 2] > cz1) cz1 = cen[c + 2]; }
    nb.set([x0, y0, z0, x1, y1, z1], id * 6);
    if (e - s <= 4) { nl[id] = -1; ns[id] = s; nc[id] = e - s; continue; }
    const ex = [cx1 - cx0, cy1 - cy0, cz1 - cz0], ax = ex[0] >= ex[1] && ex[0] >= ex[2] ? 0 : ex[1] >= ex[2] ? 1 : 2, mid = [cx0, cy0, cz0][ax] + ex[ax] / 2;
    let i = s, j = e - 1; while (i <= j) { if (cen[idx[i] * 3 + ax] < mid) i++; else { const t = idx[i]; idx[i] = idx[j]; idx[j] = t; j--; } }
    if (i === s || i === e) i = (s + e) >> 1;
    const L = nn++, R = nn++; nl[id] = L; ns[id] = R; nc[id] = 0; stack.push([s, i, L], [i, e, R]);
  }
  const T = { all, N, tp, pf, idx, nb, nl, ns, nc, pieces: d.pieces, frames: d.frames };
  const st = new Int32Array(256);
  // nearest hit along a ray (unit dir) up to tmax among pieces whose flags meet `mask` (and pass skip(piece) if given)
  T.ray = (ox, oy, oz, dx, dy, dz, tmax = 1e4, mask = F_OPAQUE, skip = null) => {
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let best = tmax, bt = -1, front = true, sp = 0; st[sp++] = 0;
    while (sp) {
      const n = st[--sp], b = n * 6;
      let t0 = ((ix >= 0 ? nb[b] : nb[b + 3]) - ox) * ix, t1 = ((ix >= 0 ? nb[b + 3] : nb[b]) - ox) * ix;
      const ty0 = ((iy >= 0 ? nb[b + 1] : nb[b + 4]) - oy) * iy, ty1 = ((iy >= 0 ? nb[b + 4] : nb[b + 1]) - oy) * iy; if (ty0 > t0) t0 = ty0; if (ty1 < t1) t1 = ty1;
      const tz0 = ((iz >= 0 ? nb[b + 2] : nb[b + 5]) - oz) * iz, tz1 = ((iz >= 0 ? nb[b + 5] : nb[b + 2]) - oz) * iz; if (tz0 > t0) t0 = tz0; if (tz1 < t1) t1 = tz1;
      if (t0 > t1 || t1 < 0 || t0 > best + 1e-6) continue;
      if (nl[n] >= 0) { st[sp++] = nl[n]; st[sp++] = ns[n]; continue; }
      for (let k = ns[n]; k < ns[n] + nc[n]; k++) {
        const t = idx[k], pi = tp[t]; if (!(pf[pi] & mask) || (skip && skip(pi))) continue; const o = t * 9;
        const e1x = all[o + 3] - all[o], e1y = all[o + 4] - all[o + 1], e1z = all[o + 5] - all[o + 2], e2x = all[o + 6] - all[o], e2y = all[o + 7] - all[o + 1], e2z = all[o + 8] - all[o + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
        const inv = 1 / det, sx = ox - all[o], sy = oy - all[o + 1], sz = oz - all[o + 2], u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
        const tt = (e2x * qx + e2y * qy + e2z * qz) * inv; if (tt <= 1e-5 || tt > best + 1e-6) continue;
        const fr = (det > 0) !== !!(pf[pi] & F_NEG); if (tt >= best - 1e-6 && bt >= 0 && (front || !fr)) continue;      // (a tie: a two-sided sheet's two faces; the front one wins)
        best = tt; bt = t; front = fr;
      }
    }
    return bt < 0 ? null : { t: best, tri: bt, piece: tp[bt], front, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best };
  };
  // distance from a point to the nearest triangle within r (Infinity if none)
  T.near = (px, py, pz, r, mask = F_OPAQUE, skip = null) => {
    let best = r, bp = -1, sp = 0; st[sp++] = 0;
    while (sp) {
      const n = st[--sp], b = n * 6;
      const dx = Math.max(nb[b] - px, 0, px - nb[b + 3]), dy = Math.max(nb[b + 1] - py, 0, py - nb[b + 4]), dz = Math.max(nb[b + 2] - pz, 0, pz - nb[b + 5]);
      if (dx * dx + dy * dy + dz * dz > best * best) continue;
      if (nl[n] >= 0) { st[sp++] = nl[n]; st[sp++] = ns[n]; continue; }
      for (let k = ns[n]; k < ns[n] + nc[n]; k++) { const t = idx[k], pi = tp[t]; if (!(pf[pi] & mask) || (skip && skip(pi))) continue; const d = ptTri(all, t * 9, px, py, pz); if (d < best) { best = d; bp = pi; } }
    }
    return { d: bp < 0 ? Infinity : best, piece: bp };
  };
  // pieces with a triangle crossing an axis-aligned box
  T.box = (x0, y0, z0, x1, y1, z1, mask = F_OPAQUE, skip = null, first = false) => {
    const out = new Set(); let sp = 0; st[sp++] = 0;
    while (sp) {
      const n = st[--sp], b = n * 6; if (nb[b] > x1 || nb[b + 3] < x0 || nb[b + 1] > y1 || nb[b + 4] < y0 || nb[b + 2] > z1 || nb[b + 5] < z0) continue;
      if (nl[n] >= 0) { st[sp++] = nl[n]; st[sp++] = ns[n]; continue; }
      for (let k = ns[n]; k < ns[n] + nc[n]; k++) { const t = idx[k], pi = tp[t]; if (out.has(pi) || !(pf[pi] & mask) || (skip && skip(pi))) continue; const q = t * 6;
        if (tb[q] > x1 || tb[q + 3] < x0 || tb[q + 1] > y1 || tb[q + 4] < y0 || tb[q + 2] > z1 || tb[q + 5] < z0) continue;
        if (triBox(all, t * 9, x0, y0, z0, x1, y1, z1)) { out.add(pi); if (first) return out; } }
    }
    return out;
  };
  return T;
}
function ptTri(a, o, px, py, pz) {      // (distance from a point to a triangle: the closest point, Ericson's method)
  const ax = a[o], ay = a[o + 1], az = a[o + 2], bx = a[o + 3], by = a[o + 4], bz = a[o + 5], cx = a[o + 6], cy = a[o + 7], cz = a[o + 8];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) return Math.hypot(apx, apy, apz);
  const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) return Math.hypot(bpx, bpy, bpz);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return Math.hypot(apx - v * abx, apy - v * aby, apz - v * abz); }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) return Math.hypot(cpx, cpy, cpz);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return Math.hypot(apx - w * acx, apy - w * acy, apz - w * acz); }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return Math.hypot(px - (bx + w * (cx - bx)), py - (by + w * (cy - by)), pz - (bz + w * (cz - bz))); }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; return Math.hypot(apx - abx * v - acx * w, apy - aby * v - acy * w, apz - abz * v - acz * w);
}
function triBox(a, o, x0, y0, z0, x1, y1, z1) {      // (a triangle crossing a box: its plane cuts the box, and its box overlaps; good enough here)
  const ux = a[o + 3] - a[o], uy = a[o + 4] - a[o + 1], uz = a[o + 5] - a[o + 2], vx = a[o + 6] - a[o], vy = a[o + 7] - a[o + 1], vz = a[o + 8] - a[o + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, d = nx * a[o] + ny * a[o + 1] + nz * a[o + 2];
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, r = Math.abs(nx) * (x1 - x0) / 2 + Math.abs(ny) * (y1 - y0) / 2 + Math.abs(nz) * (z1 - z0) / 2;
  return Math.abs(nx * cx + ny * cy + nz * cz - d) <= r;
}
export const FLAGS = { F_OPAQUE, F_FOL, F_GLASS, F_DORM, F_DOUBLE, F_BACK, F_NEG, F_BASIC };

// ------------------------------------------------------------------ helpers
const b64u8 = (s) => { const b = Buffer.from(s, 'base64'); return new Uint8Array(b.buffer, b.byteOffset, b.byteLength); };
const b64f32 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const fib = (n) => { const out = [], g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = g * i; out.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return out; };
const r3 = (v) => +(+v).toFixed(3);
const shortF = (f) => f.replace(/^levels\//, '').replace(/@levels\//, '@');
export function whereOf(X, pi) {
  if (pi == null || pi < 0) return { name: 'nothing', where: 'nothing', piece: '' };
  const p = X.d.pieces[pi], fr = p.fr.map(i => X.d.frames[i]), lv = fr.filter(f => /@(levels\/|room\.js)/.test(f) && !/@levels\/glow\.js/.test(f));
  let bi = lv.findIndex(f => /^build[A-Z]/.test(f)); if (bi < 0) bi = lv.length - 1;
  const B = lv[bi] || fr[0] || '?', C = bi > 0 ? lv[bi - 1] : null;
  return { name: (C ? C.replace(/:\d+$/, '').replace(/@.*$/, '') + ' (' : '(') + shortF(B) + ')', where: (lv.length ? lv.slice(0, Math.max(1, bi + 1)) : fr.slice(0, 2)).map(shortF).join(' < ') || 'level', piece: fr[0] ? shortF(fr[0]) : '' };
}
const pieceBox = (X, pi) => { if (X.pbox[pi]) return X.pbox[pi]; const p = X.d.pieces[pi], a = X.T.all, bb = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let t = p.t0; t < p.t0 + p.nt; t++) for (let k = 0; k < 9; k++) { const v = a[t * 9 + k], ax = k % 3; if (v < bb[ax]) bb[ax] = v; if (v > bb[ax + 3]) bb[ax + 3] = v; }
  return (X.pbox[pi] = bb.map(r3)); };
// a wall-like piece (for light leaks): a thin upright slab, at least 1.8m tall and 0.8m long; or a floor / ceiling slab
const structural = (X, pi) => { const b = pieceBox(X, pi), dx = b[3] - b[0], dy = b[4] - b[1], dz = b[5] - b[2]; return (dy >= 1.8 && Math.max(dx, dz) >= 0.8 && Math.min(dx, dz) <= 0.6) || (dy <= 0.6 && dx >= 1.5 && dz >= 1.5); };
// a group of findings by key (an object, a place): the worst kept, how many
function grouper() { const m = new Map(); return { add(key, pr) { const o = m.get(key); if (!o) { pr.n = pr.n || 1; m.set(key, pr); return pr; } o.n += pr.n || 1; if (pr.size > o.size) { o.size = pr.size; o.at = pr.at; if (pr.view) o.view = pr.view; if (pr.note) o.note = pr.note; } return o; }, list: () => [...m.values()] }; }
const prob = (type, what, a, b, at, size, extra = {}) => ({ type, what, a, b: b || null, at: at.map(r3), size: +(+size).toFixed(4), n: 1, seen: true, ...extra });
const NOTHING = { name: 'nothing', where: 'nothing', piece: '' };
const lookDir = (p, l) => { const d = [l[0] - p[0], l[1] - p[1], l[2] - p[2]], n = Math.hypot(...d) || 1; return d.map(v => v / n); };
// a camera's ray through picture point (u, v) in 0..1 (v down), for a perspective camera at p looking at l
export function pixelRay(p, l, fov, aspect, u, v) {
  const f = lookDir(p, l); let r = [f[2] * 0 - 0 * 0, 0, 0]; r = [-f[2], 0, f[0]]; const rl = Math.hypot(...r) || 1; r = r.map(x => x / rl);      // right = f x up
  const up = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], th = Math.tan(fov * Math.PI / 360);
  const x = (u * 2 - 1) * th * aspect, y = (1 - v * 2) * th, d = [f[0] + r[0] * x + up[0] * y, f[1] + r[1] * x + up[1] * y, f[2] + r[2] * x + up[2] * y], n = Math.hypot(...d);
  return d.map(q => q / n);
}

// ------------------------------------------------------------------ the context: grids of where people can be
export function context(d, info, place) {
  const T = buildTree(d), X = { d, info, place, T, pbox: [] };
  const fine = info.fine, fl = b64f32(fine.floor), ind = b64u8(fine.indoors), nx = fine.nx, nz = fine.nz, g = fine.g;
  X.fine = { ...fine, fl, ind };
  X.floorAt = (x, z) => { const i = Math.min(nx - 1, Math.max(0, Math.floor((x - fine.x0) / g))), j = Math.min(nz - 1, Math.max(0, Math.floor((z - fine.z0) / g))); return fl[j * nx + i]; };
  X.indoors = (x, z) => { const i = Math.floor((x - fine.x0) / g), j = Math.floor((z - fine.z0) / g); if (i < 0 || j < 0 || i >= nx || j >= nz) return false; return !!ind[j * nx + i]; };
  // blockers on a grid (player.js clampHead: a footprint stops you unless you're over it, or it's a low box within a step)
  const B = info.blockers, bg = new Map(), BG = 1; B.forEach((b, i) => { for (let x = Math.floor((b[0] - 0.3) / BG); x <= Math.floor((b[1] + 0.3) / BG); x++) for (let z = Math.floor((b[2] - 0.3) / BG); z <= Math.floor((b[3] + 0.3) / BG); z++) { const k = x * 100003 + z; (bg.get(k) || bg.set(k, []).get(k)).push(i); } });
  X.blockersNear = (x, z) => bg.get(Math.floor(x / BG) * 100003 + Math.floor(z / BG)) || [];
  const bd = info.bounds, M = 0.2, R = 0.22, STEP = 0.25;
  const stand = (x, z, vr = false) => {
    if (x < bd.x0 + M || x > bd.x1 - M || z < bd.z0 + M || z > bd.z1 - M) return false;
    const f = X.floorAt(x, z); if (!isFinite(f)) return false;
    for (const i of X.blockersNear(x, z)) { const b = B[i], y1 = b[4]; if (vr ? !(y1 > 1.6) : (y1 < 1.6 && y1 <= f + STEP)) continue;
      const cx = Math.min(Math.max(x, b[0]), b[1]), cz = Math.min(Math.max(z, b[2]), b[3]); if (Math.hypot(x - cx, z - cz) < R) return false; }
    return true;
  };
  X.stand = stand;
  // the fine grid: where the player can stand, and where they can get to from the start (flat, and in a headset)
  const flood = (vr) => {
    const ok = new Uint8Array(nx * nz), reach = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) ok[j * nx + i] = stand(fine.x0 + (i + 0.5) * g, fine.z0 + (j + 0.5) * g, vr) ? 1 : 0;
    const s = info.start; let si = Math.floor((s[0] - fine.x0) / g), sj = Math.floor((s[1] - fine.z0) / g), k0 = -1;
    for (let r = 0; r < 20 && k0 < 0; r++) for (let j = sj - r; j <= sj + r && k0 < 0; j++) for (let i = si - r; i <= si + r; i++) if (i >= 0 && j >= 0 && i < nx && j < nz && ok[j * nx + i]) { k0 = j * nx + i; break; }
    if (k0 < 0) return { ok, reach };
    const q = [k0]; reach[k0] = 1;
    while (q.length) { const k = q.pop(), i = k % nx, j = (k - i) / nx;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= nx || c >= nz) continue; const kk = c * nx + a; if (ok[kk] && !reach[kk]) { reach[kk] = 1; q.push(kk); } } }
    return { ok, reach };
  };
  const fp = flood(false); X.ok = fp.ok; X.reach = fp.reach; X.vrReach = flood(true).reach;
  X.cell = (k) => [fine.x0 + (k % nx + 0.5) * g, fine.z0 + (Math.floor(k / nx) + 0.5) * g];
  X.fineIdx = (x, z) => { const i = Math.floor((x - fine.x0) / g), j = Math.floor((z - fine.z0) / g); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
  // reachable points every `step` metres (whole cells of the fine grid)
  X.points = (step = 0.3, which = X.reach) => { const s = Math.max(1, Math.round(step / g)), out = []; for (let j = 0; j < nz; j += s) for (let i = 0; i < nx; i += s) { const k = j * nx + i; if (which[k]) { const [x, z] = X.cell(k); out.push([x, z]); } } return out; };
  // the nav grid (the squad's, the fakes'): its parts, joined up
  if (info.nav) { const N = info.nav, free = b64u8(N.free), comp = new Int32Array(N.nx * N.nz).fill(-1); let nc = 0;
    for (let s = 0; s < free.length; s++) { if (!free[s] || comp[s] >= 0) continue; const q = [s]; comp[s] = nc; while (q.length) { const k = q.pop(), i = k % N.nx, j = (k - i) / N.nx;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= N.nx || c >= N.nz) continue; const kk = c * N.nx + a; if (free[kk] && comp[kk] < 0) { comp[kk] = nc; q.push(kk); } } } nc++; }
    X.nav = { ...N, free, comp, idx: (x, z) => { const i = Math.floor((x - N.x0) / N.cell), j = Math.floor((z - N.z0) / N.cell); return i < 0 || j < 0 || i >= N.nx || j >= N.nz ? -1 : j * N.nx + i; }, center: (k) => [N.x0 + (k % N.nx + 0.5) * N.cell, N.z0 + (Math.floor(k / N.nx) + 0.5) * N.cell] };
    X.nav.nearest = (x, z, maxR = 12) => { const ci = Math.floor((x - N.x0) / N.cell), cj = Math.floor((z - N.z0) / N.cell); let best = -1, bd = Infinity; for (let r = 0; r <= maxR; r++) { for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= N.nx || j >= N.nz || !free[j * N.nx + i]) continue; const c = X.nav.center(j * N.nx + i), dd = Math.hypot(c[0] - x, c[1] - z); if (dd < bd) { bd = dd; best = j * N.nx + i; } } if (best >= 0 && bd < (r - 1) * N.cell) break; } return { k: best, d: bd }; };
    const s0 = X.nav.nearest(info.start[0], info.start[1]); X.nav.startComp = s0.k >= 0 ? comp[s0.k] : -1; }
  // the eyes: reachable points every 0.9m (and the floor under them)
  X.eyes = X.points(0.9).map(([x, z]) => [x, X.floorAt(x, z), z]);
  X.eyePts = X.eyes.map(([x, f, z]) => [x, f + 1.6, z]);
  X.dirs = fib(96);
  return X;
}

// how far up from (x, y, z) to the first solid thing (Infinity: open sky)
const upTo = (X, x, y, z, mask = F_OPAQUE) => { const h = X.T.ray(x, y, z, 0, 1, 0, 50, mask); return h ? h.t : Infinity; };
const isInside = (X, x, y, z, reach = 1.0) => {      // inside a closed solid: most rays out meet the back of a one-sided face first
  let back = 0, n = 0; for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const h = X.T.ray(x, y, z, dx, dy, dz, reach, F_OPAQUE); if (!h) continue; n++; if (!h.front && !(X.T.pf[h.piece] & F_DOUBLE)) back++; }
  return back >= 4;
};

// ------------------------------------------------------------------ the checks
// HOLE: from a grid of eyes (standing, low, a jump high), rays all round: one that meets nothing at all, looking down
// (under the world), or from indoors out through the roof or a wall above any door or window (the void)
function hole(X) {
  const G = grouper(), far = X.info.camera.far, fog = X.info.fog, farOut = [];
  X.rayStats = { eyes: 0, rays: 0 };
  for (const [x, f, z] of X.eyes) {
    const ind = X.indoors(x, z), head = upTo(X, x, f + 0.3, z) + 0.3;
    for (const hgt of [1.6, 0.6, 2.3]) {
      if (hgt > head - 0.15) continue; const ey = f + hgt; X.rayStats.eyes++;
      for (const [dx, dy, dz] of X.dirs) {
        X.rayStats.rays++;
        const h = X.T.ray(x, ey, z, dx, dy, dz, 1e4, F_OPAQUE | F_GLASS | F_FOL | F_DORM);
        if (h) { if (hgt === 1.6 && h.t > far && (!fog || fog.far > far + 0.5) && !(X.T.pf[h.piece] & F_FOL)) farOut.push([x, ey, z, h.x, h.y, h.z, h.piece]); continue; }
        let at = null, what = null;
        if (dy < -0.03) { const t = (ey - f + 0.05) / -dy; at = [x + dx * t, f - 0.05, z + dz * t]; what = 'under'; }
        else if (ind) {
          let ok = false, t = 0.1;
          for (; t < 60; t += 0.1) { const px = x + dx * t, py = ey + dy * t, pz = z + dz * t; if (py > X.info.bounds.y1 + 1.5) break; if (!X.indoors(px, pz)) { ok = py - X.floorAt(px, pz) < 3.2; break; } }
          if (!ok) { at = [x + dx * t, ey + dy * t, z + dz * t]; what = dy > 0.5 ? 'roof' : 'wall'; }
        }
        if (!at) continue;
        const key = what + Math.round(at[0] / 0.6) + ',' + Math.round(at[1] / 0.6) + ',' + Math.round(at[2] / 0.6);
        G.add(key, prob('hole', what, NOTHING, null, at, 1, { view: { p: [x, ey, z], look: [x + dx, ey + dy, z + dz] }, note: `a ray from ${[x, ey, z].map(v => v.toFixed(1))} meets nothing (${what})`, sev: 9 }));
      }
    }
  }
  const out = G.list(); for (const q of out) q.size = q.n;
  X.farOut = farOut; return out;
}
// BACKFACE: the first thing a ray from where people stand meets is the back of a one-sided face: you see straight through it
function backface(X) {
  const G = grouper();
  for (const [x, f, z] of X.eyes) for (const hgt of [1.6, 0.6]) {
    const ey = f + hgt, hits = []; let back = 0;
    for (const [dx, dy, dz] of X.dirs) { const h = X.T.ray(x, ey, z, dx, dy, dz, 60, F_OPAQUE | F_DORM); if (!h) continue; hits.push([h, dx, dy, dz]); if (!h.front && !(X.T.pf[h.piece] & (F_DOUBLE | F_BACK))) back++; }
    if (back > hits.length * 0.3) continue;      // (inside something: that's a walk-through, not a missing face)
    for (const [h, dx, dy, dz] of hits) {
      if (h.front || h.t < 0.05 || (X.T.pf[h.piece] & (F_DOUBLE | F_BACK | F_BASIC))) continue;
      const w = whereOf(X, h.piece);
      G.add('bf|' + w.where + '|' + Math.round(h.x) + ',' + Math.round(h.z), prob('backface', null, w, null, [h.x, h.y, h.z], 1, { box: pieceBox(X, h.piece), view: { p: [x, ey, z], look: [h.x, h.y, h.z] }, sev: 7, note: `seen from behind from ${[x, ey, z].map(v => v.toFixed(1))}: one-sided, so it's invisible from here` }));
    }
  }
  const out = G.list().filter(q => q.n >= 2); for (const q of out) q.size = q.n; return out;
}
// WALKTHROUGH: where the player can stand (player.js clampHead, flat), something solid and visible is within 12cm of the
// middle of their body (knee, waist, chest): they walk into it. And the eye (1.6m) closer than the near plane allows
function walkthrough(X) {
  const G = grouper(), E = grouper(), dorm = X.info.dormant || [];
  const skipDorm = (pi) => !!(X.T.pf[pi] & F_DORM);
  const pts = X.points(0.15).filter((p, i) => i % 2 === 0 || true);
  const D8 = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
  for (const [x, z] of pts) {
    if (dorm.some(e => Math.hypot(e[0] - x, e[2] - z) < 0.5)) continue;
    const f = X.floorAt(x, z);
    for (const hgt of [0.45, 0.95, 1.45]) {
      let best = null;
      for (const [dx, dz] of D8) { const h = X.T.ray(x, f + hgt, z, dx, 0, dz, 0.12, F_OPAQUE | F_GLASS, skipDorm); if (h && (!best || h.t < best.t)) best = h; }
      if (!best) continue; const w = whereOf(X, best.piece);
      G.add('wt|' + w.where + '|' + Math.round(best.x * 2) + ',' + Math.round(best.z * 2), prob('walkthrough', null, w, null, [best.x, best.y, best.z], 0.22 - best.t, { box: pieceBox(X, best.piece), view: { p: [x - 0.9, f + 1.6, z - 0.9], look: [best.x, best.y, best.z] }, sev: 8, note: `the player can stand at ${x.toFixed(2)},${z.toFixed(2)} with this ${(best.t * 100).toFixed(0)}cm from the middle of their body (${hgt}m up)` }));
    }
    const nr = X.T.near(x, f + 1.6, z, 0.075, F_OPAQUE | F_GLASS, skipDorm);
    if (nr.piece >= 0) { const w = whereOf(X, nr.piece); E.add('eye|' + w.where + '|' + Math.round(x * 2) + ',' + Math.round(z * 2), prob('camclip', 'eye', w, null, [x, f + 1.6, z], 0.075 - nr.d, { box: pieceBox(X, nr.piece), sev: 6, note: `standing at ${x.toFixed(2)},${z.toFixed(2)} the eye is ${(nr.d * 100).toFixed(1)}cm from it: the near plane cuts into it (you see through)` })); }
  }
  X.eyeClip = E.list();
  return G.list();
}
// GHOSTWALL: a footprint that stops the player with nothing visible there, or much bigger than what's there; and the
// map's edge stopping you where no wall, fence or hedge shows it
function ghostwall(X) {
  const out = [], B = X.info.blockers, mask = F_OPAQUE | F_GLASS | F_FOL | F_DORM;
  B.forEach((b, bi) => {
    const [x0, x1, z0, z1, y1] = b; if (y1 < 0.3) return;
    // can the player get up against it at all?
    let near = false; for (let x = x0 - 0.3; x <= x1 + 0.3 && !near; x += 0.15) for (let z = z0 - 0.3; z <= z1 + 0.3; z += 0.15) { const k = X.fineIdx(x, z); if (k >= 0 && X.reach[k]) { near = true; break; } }
    if (!near) return;
    const nxs = Math.max(2, Math.min(24, Math.ceil((x1 - x0) / 0.1))), nzs = Math.max(2, Math.min(24, Math.ceil((z1 - z0) / 0.1)));
    const occ = []; let n = 0;
    for (let i = 0; i < nxs; i++) { occ.push([]); for (let j = 0; j < nzs; j++) { const x = x0 + (i + 0.5) * (x1 - x0) / nxs, z = z0 + (j + 0.5) * (z1 - z0) / nzs, f = X.floorAt(x, z), top = Math.min(y1 + Math.max(0, f), f + 3.2) + 0.02;      // (a level's blockers on a raised floor give the height above it: pub.js raise())
      const hx = (x1 - x0) / nxs / 2 + 0.01, hz = (z1 - z0) / nzs / 2 + 0.01, h = X.T.ray(x, top, z, 0, -1, 0, Math.max(0.05, top - f - 0.03), mask); const o = !!h || X.T.box(x - hx, f + 0.05, z - hz, x + hx, top, z + hz, mask, null, true).size > 0; occ[i].push(o); if (o) n++; } }
    const c = [(x0 + x1) / 2, Math.min(y1, 1.2) / 2, (z0 + z1) / 2], area = (x1 - x0) * (z1 - z0);
    const view = { p: [c[0] - 1.6, X.floorAt(c[0], c[2]) + 1.6, c[2] - 1.6], look: c };
    if (!n) { out.push(prob('ghostwall', 'nothing', { name: 'footprint', where: `blocker ${x0},${z0}..${x1},${z1} h${y1}`, piece: '' }, null, c, area, { box: [x0, 0, z0, x1, y1, z1], view, sev: 9, note: 'the player is stopped here by nothing they can see' })); return; }
    // an empty band along a side, at least 25cm deep, facing somewhere the player can get to
    const band = (rows, cols, get) => { let m = Infinity; for (let r = 0; r < rows; r++) { let k = 0; while (k < cols && !get(r, k)) k++; m = Math.min(m, k); } return m; };
    const sx = (x1 - x0) / nxs, sz = (z1 - z0) / nzs;
    const sides = [['x0', band(nzs, nxs, (r, k) => occ[k][r]) * sx, [x0 - 0.3, (z0 + z1) / 2]], ['x1', band(nzs, nxs, (r, k) => occ[nxs - 1 - k][r]) * sx, [x1 + 0.3, (z0 + z1) / 2]],
      ['z0', band(nxs, nzs, (r, k) => occ[r][k]) * sz, [(x0 + x1) / 2, z0 - 0.3]], ['z1', band(nxs, nzs, (r, k) => occ[r][nzs - 1 - k]) * sz, [(x0 + x1) / 2, z1 + 0.3]]];
    for (const [s, depth, p] of sides) { if (depth < 0.25) continue; const k = X.fineIdx(p[0], p[1]); if (k < 0 || !X.reach[k]) continue;
      out.push(prob('ghostwall', 'too big', { name: 'footprint', where: `blocker ${x0},${z0}..${x1},${z1} h${y1} side ${s}`, piece: '' }, null, [p[0], 0.8, p[1]], depth, { box: [x0, 0, z0, x1, y1, z1], view, sev: 6, note: `stopped ${(depth * 100).toFixed(0)}cm short of anything visible on its ${s} side` })); }
  });
  // the edge of the map: reachable spots at the clamp with nothing to show it
  const bd = X.info.bounds, G = grouper();
  for (const [x, z] of X.points(0.3)) {
    for (const [ex, ez, dx, dz] of [[bd.x0 + 0.2, null, -1, 0], [bd.x1 - 0.2, null, 1, 0], [null, bd.z0 + 0.2, 0, -1], [null, bd.z1 - 0.2, 0, 1]]) {
      if (ex != null && Math.abs(x - ex) > 0.2) continue; if (ez != null && Math.abs(z - ez) > 0.2) continue;
      const f = X.floorAt(x, z); if ([0.4, 1.0].every(hh => X.T.ray(x, f + hh, z, dx, 0, dz, 0.7, F_OPAQUE | F_GLASS | F_FOL | F_DORM))) continue;
      G.add('edge' + Math.round(x) + ',' + Math.round(z), prob('ghostwall', 'edge', { name: 'map edge', where: 'room.bounds', piece: '' }, null, [x + dx * 0.4, f + 0.8, z + dz * 0.4], 1, { view: { p: [x - dx * 2, f + 1.6, z - dz * 2], look: [x + dx, f + 1, z + dz] }, sev: 7, note: 'the edge of the map stops you here with no wall, fence or hedge to show it' }));
    }
  }
  return out.concat(G.list());
}
// SURFACE: the boxes food lands on (colliders) against the visible tops under them: food floating over a surface,
// sunk into it, or resting on nothing
function surface(X) {
  const out = [], mask = F_OPAQUE | F_GLASS | F_DORM;
  for (const c of X.info.colliders) {
    const [x0, y0, z0, x1, y1, z1] = c; if (y1 < 0.25 || y1 > 2.2 || (x1 - x0) * (z1 - z0) < 0.02 || y1 - y0 > 2.5) continue;
    if (Math.min(x1 - x0, z1 - z0) < 0.08) continue;      // (a wall's edge, a rail)
    if (c[6]) continue;      // (a run of products on a shelf: food rests on their tops, and the rays drop between the round ones)
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (X.info.colliders.some(o => o !== c && o[0] <= cx && o[3] >= cx && o[2] <= cz && o[5] >= cz && o[1] <= y1 + 0.01 && o[4] > y1 + 0.02)) continue;      // (its top's inside another box: nothing lands on it)
    const pts = [[cx, cz], [cx + (x1 - x0) * 0.3, cz + (z1 - z0) * 0.3], [cx - (x1 - x0) * 0.3, cz - (z1 - z0) * 0.3], [cx + (x1 - x0) * 0.3, cz - (z1 - z0) * 0.3], [cx - (x1 - x0) * 0.3, cz + (z1 - z0) * 0.3]];
    const diffs = []; let none = 0;
    for (const [x0p, z0p] of pts) { let h = null;
      if (X.info.colliders.some(o => o !== c && o[0] <= x0p && o[3] >= x0p && o[2] <= z0p && o[5] >= z0p && o[1] <= y1 + 0.01 && o[4] > y1 + 0.02)) continue;      // (another box stands on it there: food lands on that)
      for (const [ox, oz] of [[0, 0], [0.021, 0.014], [-0.018, -0.022]]) { const x = x0p + ox, z = z0p + oz;      // (a slatted top: one ray can drop down a gap between the boards)
        const up = X.T.ray(x, y1 + 0.005, z, 0, 1, 0, 0.25, mask), y0 = up && up.front ? y1 + 0.005 + up.t * 0.5 : y1 + 0.25;      // (under a shelf above it: look down from below that)
        h = X.T.ray(x, y0, z, 0, -1, 0, y0 - y1 + 0.25, mask); if (h) break; }
      if (!h) { none++; continue; } diffs.push(h.y - y1); }
    const view = { p: [cx - 1.2, y1 + 0.9, cz - 1.2], look: [cx, y1, cz] };
    if (none >= 3) { out.push(prob('surface', 'nothing', { name: 'food landing box', where: `collider ${[x0, z0, x1, z1].join(',')} top ${y1}`, piece: '' }, null, [cx, y1, cz], (x1 - x0) * (z1 - z0), { box: c, view, sev: 7, note: `food lands on its top at ${y1}m, with nothing visible under ${none} of 5 spots` })); continue; }
    if (!diffs.length) continue; diffs.sort((a, b) => a - b); const med = diffs[diffs.length >> 1];
    if (Math.abs(med) > 0.03) out.push(prob('surface', med > 0 ? 'sinks' : 'floats', { name: 'food landing box', where: `collider ${[x0, z0, x1, z1].join(',')} top ${y1}`, piece: '' }, null, [cx, y1, cz], Math.abs(med), { box: c, view, sev: 6, note: `the visible top is ${(med * 100).toFixed(1)}cm ${med > 0 ? 'above' : 'below'} where food comes to rest` }));
  }
  return out;
}
// FALL: where the player can get to with no floor under them (they'd stand on the void), or the floor height they
// walk at well off the floor you see (VR: your real floor doesn't match the one you see)
function fall(X) {
  const G = grouper(), V = grouper(), mask = F_OPAQUE | F_GLASS;
  for (const [x, z] of X.points(0.15)) {
    const f = X.floorAt(x, z);
    if (!isFinite(f) || f < -0.5) { G.add('nf' + Math.round(x * 2) + ',' + Math.round(z * 2), prob('fall', 'floor', { name: 'floorAt', where: 'room.floorAt', piece: '' }, null, [x, 0, z], 1, { sev: 9, note: `room.floorAt gives ${f}` })); continue; }
    const h = X.T.ray(x, f + 0.5, z, 0, -1, 0, 1.2, mask);
    if (!h || h.y < f - 0.15) { G.add('void' + Math.round(x / 0.6) + ',' + Math.round(z / 0.6), prob('fall', 'void', NOTHING, null, [x, f, z], h ? f - h.y : 1, { view: { p: [x - 1.5, f + 1.7, z - 1.5], look: [x, f, z] }, sev: 9, note: h ? `the floor you see is ${((f - h.y) * 100).toFixed(0)}cm below where you walk` : 'nothing under the player here' })); continue; }
    const dd = h.y - f;
    const fb = pieceBox(X, h.piece);      // (a floor, a stage, a rug: something you'd walk on, not a chair seat you're stood in)
    if (Math.abs(dd) > 0.06 && fb[3] - fb[0] >= 0.8 && fb[5] - fb[2] >= 0.8 && fb[4] - fb[1] < 0.6) { const w = whereOf(X, h.piece); V.add('vf|' + w.where + '|' + Math.round(x / 0.6) + ',' + Math.round(z / 0.6), prob('vr', 'floor', w, null, [x, h.y, z], Math.abs(dd), { box: pieceBox(X, h.piece), view: { p: [x - 1.5, f + 1.7, z - 1.5], look: [x, f, z] }, sev: 5, note: `you walk at ${f.toFixed(2)}m here but the floor you see is at ${h.y.toFixed(2)}m (${dd > 0 ? 'feet in the floor' : 'standing on air'})` })); }
  }
  X.vrFloor = V.list();
  for (const q of G.list()) q.size = Math.max(q.size, q.n * 0.0225);
  return G.list();
}
// SPAWN: where players start (the start, a room of twelve spread out, Search & Destroy's teams) and where food appears
function spawn(X) {
  const out = [], sp = X.info.playerSpawns || [];
  const checkPlayer = (x, z, label) => {
    const k = X.fineIdx(x, z), f = X.floorAt(x, z), why = [];
    if (k < 0 || !X.ok[k]) why.push('in the furniture or a wall (the player is pushed out)'); else if (!X.reach[k]) why.push("can't walk from there to the start");
    const h = X.T.ray(x, f + 0.5, z, 0, -1, 0, 1.2, F_OPAQUE | F_GLASS); if (!h || Math.abs(h.y - f) > 0.1) why.push('no floor under it');
    for (const hh of [0.45, 0.95, 1.45, 1.6]) { const n = X.T.near(x, f + hh, z, 0.18, F_OPAQUE | F_GLASS, (pi) => !!(X.T.pf[pi] & F_DORM)); if (n.piece >= 0) { why.push(`${whereOf(X, n.piece).where} ${(n.d * 100).toFixed(0)}cm from the body at ${hh}m`); break; } }
    const up = upTo(X, x, f + 0.3, z) + 0.3; if (up < 2.0) why.push(`only ${up.toFixed(2)}m headroom`);
    if (why.length) out.push(prob('spawn', 'player', { name: label, where: 'spawn ' + label, piece: '' }, null, [x, f + 0.5, z], why.length, { view: { p: [x - 1.6, f + 1.7, z - 1.6], look: [x, f + 0.8, z] }, sev: 9, note: why.join('; ') }));
  };
  sp.forEach(([x, z], i) => checkPlayer(x, z, i ? 'spread ' + i : 'start'));
  for (let i = 1; i < sp.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(sp[i][0] - sp[j][0], sp[i][1] - sp[j][1]) < 0.55) out.push(prob('spawn', 'overlap', { name: 'spread ' + i, where: 'spawn spread', piece: '' }, null, [sp[i][0], 0.5, sp[i][1]], 0.55 - Math.hypot(sp[i][0] - sp[j][0], sp[i][1] - sp[j][1]), { sev: 8, note: `players ${i} and ${j} start inside each other` }));
  for (const s of X.info.spots || []) if (s.spawn) checkPlayer(s.p[0], s.p[2], s.kind);
  // food spots: something under each to land on, room over it, not inside anything
  const G = grouper();
  for (const [x, y, z] of X.info.itemSpawns || []) {
    let h = null; for (const [ox, oz] of [[0, 0], [0.02, 0.013], [-0.017, -0.02], [0.011, -0.019]]) { h = X.T.ray(x + ox, y + 0.05, z + oz, 0, -1, 0, 0.45, F_OPAQUE | F_GLASS | F_DORM); if (h) break; } let why = null, at = [x, y, z];
    if (!h) why = 'nothing visible under it to land on (it drops ' + (y - X.floorAt(x, z)).toFixed(2) + 'm)';
    else { const up = X.T.ray(h.x, h.y + 0.005, h.z, 0, 1, 0, 0.35, F_OPAQUE | F_GLASS);
      if (up && up.t < 0.1) why = `only ${(up.t * 100).toFixed(0)}cm of room over the surface (${whereOf(X, up.piece).where})`; else if (isInside(X, x, Math.max(y, h.y) + 0.03, z, 0.6)) why = 'inside something';
      else if (up && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dz]) => X.T.ray(h.x, h.y + 0.05, h.z, dx, 0, dz, 0.2, F_OPAQUE | F_GLASS))) why = `shut in: walls all round within 20cm and ${whereOf(X, up.piece).where} ${(up.t * 100).toFixed(0)}cm over it (a pot under its lid, a box)`;
      if (!why) { let top = X.floorAt(x, z); if (!isFinite(top)) top = 0; for (const c of X.info.colliders || []) if (x >= c[0] && x <= c[3] && z >= c[2] && z <= c[5] && c[4] <= y + 0.02 && c[4] > top) top = c[4];
        if (h.y - top > 0.08) why = `it lands on ${top.toFixed(2)}m, not the ${whereOf(X, h.piece).where} you see at ${h.y.toFixed(2)}m (no landing box under it)`; }      // (food falls through anything without a collider)
      at = [h.x, h.y, h.z]; }
    if (why) G.add('it' + Math.round(x * 2) + ',' + Math.round(z * 2) + ',' + Math.round(y * 2), prob('spawn', 'food', { name: 'food spot', where: `room.spawns ${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`, piece: '' }, null, at, 1, { view: { p: [x - 1, y + 0.8, z - 1], look: [x, y, z] }, sev: 6, note: why }));
  }
  return out.concat(G.list());
}
// PATHS: every spot the squad, the punters and the fake players walk to is on their walkable grid and joined up to the
// start; the routes there don't pass through anything solid you can see
function paths(X) {
  const out = []; if (!X.nav) return out; const N = X.nav;
  const spots = (X.info.spots || []).filter(s => s.npc).concat((X.info.seats || []).map(([x, z], i) => ({ kind: 'seat ' + i, p: [x, NaN, z], seat: true })));
  // the routes: breadth first over the grid from the start
  const s0 = N.nearest(X.info.start[0], X.info.start[1]), prev = new Int32Array(N.nx * N.nz).fill(-2); if (s0.k < 0) return out;
  const q = [s0.k]; prev[s0.k] = -1; for (let h = 0; h < q.length; h++) { const k = q[h], i = k % N.nx, j = (k - i) / N.nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= N.nx || c >= N.nz) continue; const kk = c * N.nx + a; if (!N.free[kk] || prev[kk] !== -2) continue; if (di && dj && (!N.free[j * N.nx + a] || !N.free[c * N.nx + i])) continue; prev[kk] = k; q.push(kk); } }
  const G = grouper(), skip = (pi) => !!(X.T.pf[pi] & (F_DORM | F_FOL | F_GLASS));
  for (const s of spots) {
    const [x, , z] = s.p, nr = N.nearest(x, z, 6), lim = s.seat ? 1.2 : 0.5;      // (a seat or a lounger: they're put into it from the nearest place they can stand, modes.js settleAct)
    if (nr.k < 0 || nr.d > lim) { out.push(prob('paths', 'off grid', { name: s.kind, where: 'spot ' + s.kind, piece: '' }, null, [x, 0.5, z], nr.d === Infinity ? 9 : nr.d, { sev: 7, note: `the nearest walkable cell is ${nr.d === Infinity ? 'nowhere near' : nr.d.toFixed(2) + 'm away'}` })); continue; }
    if (prev[nr.k] === -2) { out.push(prob('paths', 'cut off', { name: s.kind, where: 'spot ' + s.kind, piece: '' }, null, [x, 0.5, z], 1, { sev: 8, note: "the squad and the fakes can't walk there from the start" })); continue; }
    // walk the route back to the start, looking along each step at knee and chest height
    for (let k = nr.k, n = 0; prev[k] >= 0 && n < 2000; k = prev[k], n++) {
      const a = N.center(k), b = N.center(prev[k]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), fa = X.floorAt(a[0], a[1]);
      for (const hh of [0.4, 1.2]) { const h = X.T.ray(a[0], fa + hh, a[1], (b[0] - a[0]) / L, 0, (b[1] - a[1]) / L, L, F_OPAQUE, skip); if (!h) continue;
        const w = whereOf(X, h.piece); G.add('p|' + w.where + '|' + Math.round(h.x * 2) + ',' + Math.round(h.z * 2), prob('paths', 'through', w, null, [h.x, h.y, h.z], 1, { box: pieceBox(X, h.piece), view: { p: [a[0] - 1.2, fa + 1.6, a[1] - 1.2], look: [h.x, h.y, h.z] }, sev: 7, note: `the route to ${s.kind} passes through it` })); break; }
    }
  }
  return out.concat(G.list());
}
// REACH: the things you use (jobs, bomb sites, the dartboard, the TVs, machines, tills, seats) have a spot you can
// walk to within reach, with a clear line from your eyes
function reach(X) {
  const out = [];
  for (const s of (X.info.spots || []).filter(s => s.use).concat((X.info.seats || []).map(([x, z, , h], i) => ({ kind: 'seat ' + i, p: [x, h, z], r: 0.9, seat: true })))) {
    const [x, y0, z] = s.p, r = s.r || 1.3, ty = isFinite(y0) ? y0 : X.floorAt(x, z) + 1.0; let best = null;
    for (let dz = -r; dz <= r; dz += 0.15) for (let dx = -r; dx <= r; dx += 0.15) { const d = Math.hypot(dx, dz); if (d > r) continue; const k = X.fineIdx(x + dx, z + dz); if (k < 0 || !X.reach[k]) continue;
      if (!best || d < best.d) { const [px, pz] = X.cell(k), f = X.floorAt(px, pz), ey = f + 1.6, L = Math.hypot(x - px, ty - ey, z - pz);
        const h = L > 0.3 ? X.T.ray(px, ey, pz, (x - px) / L, (ty - ey) / L, (z - pz) / L, L - 0.25, F_OPAQUE, (pi) => !!(X.T.pf[pi] & F_DORM)) : null;
        if (!h) best = { d, p: [px, pz] }; } }
    if (!best) out.push(prob('reach', s.seat ? 'seat' : 'use', { name: s.kind, where: 'spot ' + s.kind, piece: '' }, null, [x, ty, z], r, { view: { p: [x - 1.5, ty + 0.9, z - 1.5], look: [x, ty, z] }, sev: 8, note: `nowhere the player can stand within ${r}m has a clear line from the eyes to it` }));
  }
  return out;
}
// SCALE: seats at a sitting height and on the chair you see; headroom over everywhere you walk; no unreal steps
function scale(X) {
  const out = [], G = grouper();
  (X.info.seats || []).forEach(([x, z, yaw, h], i) => {
    const f = X.floorAt(x, z), hh = h; if (hh < 0.34 || hh > 0.86) out.push(prob('scale', 'seat', { name: 'seat ' + i, where: 'room.seats ' + i, piece: '' }, null, [x, f + hh, z], hh, { sev: 6, note: `a seat ${hh}m up: no chair or stool is` }));
    const r = X.T.ray(x, f + hh + 0.35, z, 0, -1, 0, 0.7, F_OPAQUE | F_DORM);
    if (!r || Math.abs(r.y - (f + hh)) > 0.07) out.push(prob('scale', 'sitting', r ? whereOf(X, r.piece) : NOTHING, null, [x, f + hh, z], r ? Math.abs(r.y - f - hh) : 0.35, { view: { p: [x - 1.3, f + 1.4, z - 1.3], look: [x, f + hh, z] }, sev: 6, note: r ? `you sit at ${(f + hh).toFixed(2)}m but the seat you see is at ${r.y.toFixed(2)}m` : `you sit at ${(f + hh).toFixed(2)}m on nothing you can see` }));
  });
  for (const [x, z] of X.points(0.3)) {
    const f = X.floorAt(x, z), up = X.T.ray(x, f + 0.3, z, 0, 1, 0, 1.7, F_OPAQUE | F_GLASS, (pi) => !!(X.T.pf[pi] & F_DORM));
    if (up && up.y - f < 1.85 && up.y - f > 1.3) { const w = whereOf(X, up.piece); G.add('hr|' + w.where + '|' + Math.round(x) + ',' + Math.round(z), prob('scale', 'headroom', w, null, [up.x, up.y, up.z], 1.85 - (up.y - f), { box: pieceBox(X, up.piece), view: { p: [x - 1.5, f + 1.5, z - 1.5], look: [x, up.y, z] }, sev: 7, note: `only ${(up.y - f).toFixed(2)}m over the floor where the player walks (eyes at 1.6m)` })); }
  }
  // steps: next to each other, both walkable, more than a step apart in height (you glide up a wall)
  const { nx, nz } = X.fine;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; if (!X.reach[k]) continue;
    for (const kk of [k + 1, k + nx]) { if (!X.reach[kk]) continue; const a = X.fine.fl[k], b = X.fine.fl[kk]; if (Math.abs(a - b) > 0.3) { const [x, z] = X.cell(k); G.add('st' + Math.round(x) + ',' + Math.round(z), prob('scale', 'step', { name: 'floorAt', where: 'room.floorAt', piece: '' }, null, [x, Math.max(a, b), z], Math.abs(a - b), { view: { p: [x - 1.5, Math.max(a, b) + 1.6, z - 1.5], look: [x, Math.min(a, b), z] }, sev: 6, note: `the floor steps ${(Math.abs(a - b) * 100).toFixed(0)}cm in 15cm: you glide up it` })); } } }
  return out.concat(G.list());
}
// CAMCLIP: the emote camera round the player (main.js), Date Night's film shots: not cutting into anything (near plane),
// not inside anything, and the person it's looking at not hidden behind a wall
function camclip(X) {
  if (!X.eyeClip) walkthrough(X);
  const out = [], G = grouper();
  const test = (c, look, label, near = 0.05, sev = 6) => {
    const why = [], nr = X.T.near(c[0], c[1], c[2], near * 1.4, F_OPAQUE | F_GLASS | F_FOL, (pi) => !!(X.T.pf[pi] & F_DORM));
    let pi = nr.piece; if (nr.piece >= 0) why.push(`${(nr.d * 100).toFixed(1)}cm from ${whereOf(X, nr.piece).where}: the near plane cuts into it`);
    if (isInside(X, c[0], c[1], c[2], 1.0)) why.push('inside something');
    const L = Math.hypot(look[0] - c[0], look[1] - c[1], look[2] - c[2]);
    if (L > 0.5) { const h = X.T.ray(c[0], c[1], c[2], (look[0] - c[0]) / L, (look[1] - c[1]) / L, (look[2] - c[2]) / L, L - 0.35, F_OPAQUE, (q) => !!(X.T.pf[q] & F_DORM)); if (h && structural(X, h.piece)) { why.push(`the view is blocked by ${whereOf(X, h.piece).where} ${h.t.toFixed(2)}m out`); if (pi < 0) pi = h.piece; } }
    if (!why.length) return;
    const w = pi >= 0 ? whereOf(X, pi) : NOTHING;
    G.add(label.split(' ')[0] + '|' + w.where + '|' + Math.round(c[0]) + ',' + Math.round(c[2]), prob('camclip', label.split(' ')[0], w, null, c, why.length, { box: pi >= 0 ? pieceBox(X, pi) : null, view: { p: c, look }, sev, note: label + ': ' + why.join('; ') }));
  };
  for (const e of X.info.emoteCams || []) test(e.cam, e.look, `emote round ${e.who.map(v => v.toFixed(1))}`);
  for (const s of (X.info.dateCams && X.info.dateCams.shots) || []) if (s.cam) test(s.cam, s.look, `date shot ${s.name} t${s.t}`, s.near || 0.05, 7);
  return out.concat(G.list(), X.eyeClip || []);
}
// SHADOW: every light that casts a shadow: its bias against the shadow map's texel size (acne when it's too small,
// shadows coming off the things that cast them (peter-panning) when it's too big); the picture test is in the test file
function shadow(X) {
  const out = [];
  for (const L of X.info.lights) {
    if (!L.cs || !L.shadow || !L.vis || !(X.info.shadowMap || X.info.roomShadows)) continue; const s = L.shadow;
    const w = s.full ? s.full.r - s.full.l : (s.r - s.l), tex = w / s.map, depth = (s.f - s.n) * Math.abs(s.bias), off = depth + Math.max(0, s.nb);
    if (off > 0.08) out.push(prob('shadow', 'peter-pan', { name: L.type, where: L.where || 'light ' + L.type, piece: '' }, null, L.p, off, { sev: 6, note: `bias ${s.bias} over ${(s.f - s.n).toFixed(0)}m of depth is ${(depth * 100).toFixed(1)}cm, plus a normal bias of ${(s.nb * 100).toFixed(1)}cm: shadows start ${(off * 100).toFixed(0)}cm off whatever casts them` }));
    if (s.nb < tex * 0.5 && depth < tex) out.push(prob('shadow', 'acne', { name: L.type, where: L.where || 'light ' + L.type, piece: '' }, null, L.p, tex, { sev: 6, note: `texels ${(tex * 100).toFixed(1)}cm but bias only ${(depth * 100).toFixed(2)}cm and normal bias ${(s.nb * 100).toFixed(2)}cm: stripes of shadow on lit surfaces` }));
  }
  return out.concat(X.sunFound || []);
}
// LOD: levels of detail that visibly change shape where they switch (the picture test, in the page), and level pieces
// further than the camera's far plane from where you stand without fog to hide them (they pop at the far plane)
function lod(X) {
  if (!X.farOut) hole(X);
  const out = (X.lodFound || []).slice(), G = grouper();
  for (const [x, y, z, hx, hy, hz, pi] of X.farOut || []) { const w = whereOf(X, pi); G.add('far|' + w.where, prob('lod', 'far', w, null, [hx, hy, hz], Math.hypot(hx - x, hy - y, hz - z), { view: { p: [x, y, z], look: [hx, hy, hz] }, sev: 4, note: `seen from ${[x, y, z].map(v => v.toFixed(1))} at ${Math.hypot(hx - x, hy - y, hz - z).toFixed(1)}m, past the camera's far plane (${X.info.camera.far}m) with no fog to hide it` })); }
  return out.concat(G.list().filter(q => q.n >= 3));
}
// LIGHT: a lamp's light that reaches through a wall into somewhere it can't be seen from (the lights cast no shadows),
// strongly enough to matter there; and a lamp shut inside something solid
function light(X) {
  const out = [], lamps = (X.info.lamps || []).map(l => ({ ...l, pool: true })).concat(X.info.lights.filter(l => (l.type === 'PointLight' || l.type === 'SpotLight') && !l.pool && l.vis && l.i > 0 && !l.cs));
  if (!lamps.length) return out;
  const amb = X.info.lights.filter(l => l.type === 'AmbientLight' || l.type === 'HemisphereLight').reduce((s, l) => s + l.i, 0);
  const att = (L, d) => L.i * Math.pow(Math.max(0, 1 - Math.pow(d / (L.dist || 1e9), 4)), 2) / Math.max(Math.pow(d, L.decay || 2), 0.01);
  const pts = X.points(0.6).map(([x, z]) => [x, X.floorAt(x, z) + 1.0, z]);
  const near = (p) => lamps.map((L, i) => [i, Math.hypot(L.p[0] - p[0], L.p[1] - p[1], L.p[2] - p[2])]).filter(([i, d]) => !lamps[i].dist || d < lamps[i].dist);
  const leak = new Map();
  for (const p of pts) {
    const ls = near(p); if (!ls.length) continue; let lit = amb, leaked = [];
    for (const [i, d] of ls) { const L = lamps[i], a = att(L, d); if (a < 0.02) continue; const dir = [(p[0] - L.p[0]) / d, (p[1] - L.p[1]) / d, (p[2] - L.p[2]) / d];
      const h = X.T.ray(L.p[0], L.p[1], L.p[2], dir[0], dir[1], dir[2], d - 0.2, F_OPAQUE); if (h && structural(X, h.piece)) leaked.push([i, a, h]); else lit += a; }
    for (const [i, a, h] of leaked) if (a > 0.25 && a > 0.6 * lit) { const o = leak.get(i); if (!o || a / lit > o.r) leak.set(i, { r: a / lit, a, p, h }); }
  }
  for (const [i, o] of leak) { const L = lamps[i], w = whereOf(X, o.h.piece);
    out.push(prob('light', 'leak', { name: L.pool ? 'lamp (light pool)' : L.type, where: L.where || `lamp ${L.p.map(v => v.toFixed(1))}`, piece: '' }, w, o.p, o.r, { view: { p: [o.p[0], o.p[1] + 0.6, o.p[2]], look: [o.h.x, o.h.y, o.h.z] }, sev: 5, note: `the lamp at ${L.p.map(v => v.toFixed(2))} lights ${o.p.map(v => v.toFixed(1))} through ${w.where} (${o.a.toFixed(2)}, ${(o.r * 100).toFixed(0)}% of the light there)` })); }
  for (const L of lamps) if (isInside(X, L.p[0], L.p[1], L.p[2], 0.6)) out.push(prob('light', 'inside', { name: 'lamp', where: L.where || `lamp ${L.p.map(v => v.toFixed(1))}`, piece: '' }, null, L.p, 1, { sev: 6, note: 'the light is shut inside something solid' }));
  return out;
}
// VR: the floor you walk on is the floor you see (in a headset your real floor is), food and drink within arm's reach
// of somewhere you can stand in a headset; the headset's own pictures (the test file adds those)
function vr(X) {
  if (!X.vrFloor) fall(X);
  const out = (X.vrFloor || []).slice(), G = grouper();
  for (const it of (X.info.items || []).map(i => i.p).concat(X.info.itemSpawns || [])) {
    const [x, y, z] = it; let best = Infinity, bf = 0;
    for (let dz = -0.8; dz <= 0.8; dz += 0.15) for (let dx = -0.8; dx <= 0.8; dx += 0.15) { const d = Math.hypot(dx, dz); if (d > 0.8 || d >= best) continue; const k = X.fineIdx(x + dx, z + dz); if (k >= 0 && X.vrReach[k]) { best = d; bf = X.floorAt(x + dx, z + dz); } }
    const hgt = y - bf;
    if (best === Infinity || hgt > 1.95 || hgt < 0.05) G.add('vr' + Math.round(x * 2) + ',' + Math.round(z * 2), prob('vr', 'reach', { name: 'food', where: `food at ${it.map(v => v.toFixed(2))}`, piece: '' }, null, it, best === Infinity ? 1 : hgt, { view: { p: [x - 1.2, y + 0.7, z - 1.2], look: it }, sev: 5, note: best === Infinity ? "in a headset you can't stand within arm's reach (0.8m) of it" : `${hgt.toFixed(2)}m above your feet` }));
  }
  return out.concat(G.list(), X.vrFound || []);
}
// DUPE: the same piece built twice in the same place (twice the drawing, and it flickers if the two differ)
function dupe(X) {
  const m = new Map(), out = [], P = X.d.pieces, a = X.T.all;
  P.forEach((p, i) => { if (p.fol || p.nt < 2) return; const b = pieceBox(X, i), o = p.t0 * 9; const key = b.map(v => Math.round(v * 500)).join(',') + '|' + p.nt + '|' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => Math.round(a[o + k] * 500)).join(',');
    // (the same shape in two levels of one level of detail is drawn at one distance or the other, never both: not a dupe)
    const js = m.get(key); if (!js) { m.set(key, [i]); return; } js.push(i);
    const j = js.find(q => q !== i && !(p.lod != null && P[q].lod === p.lod && P[q].lv !== p.lv)); if (j == null) return;
    const w = whereOf(X, i), w2 = whereOf(X, j); out.push(prob('dupe', null, w, w2, [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]), { box: b, sev: 4, note: `${p.nt} triangles drawn twice (${p.mat === P[j].mat ? 'the same material' : 'two materials: they flicker'})` })); });
  return out;
}
// NORMALS: a closed solid built inside out (its faces point in): one-sided, it shows its inside and vanishes from out
function normals(X) {
  const out = [], P = X.d.pieces, a = X.T.all;
  P.forEach((p, i) => { if (p.fol || p.side !== 0 || p.nt < 4) return;
    const b = pieceBox(X, i), mx = (b[0] + b[3]) / 2, my = (b[1] + b[4]) / 2, mz = (b[2] + b[5]) / 2;      // (about its own middle: an open end far from the origin would swamp it)
    let V = 0; const o0 = p.t0 * 9; for (let t = p.t0; t < p.t0 + p.nt; t++) { const o = t * 9, A0 = a[o] - mx, A1 = a[o + 1] - my, A2 = a[o + 2] - mz, B0 = a[o + 3] - mx, B1 = a[o + 4] - my, B2 = a[o + 5] - mz, C0 = a[o + 6] - mx, C1 = a[o + 7] - my, C2 = a[o + 8] - mz;
      V += (A0 * (B1 * C2 - B2 * C1) - A1 * (B0 * C2 - B2 * C0) + A2 * (B0 * C1 - B1 * C0)) / 6; }
    if (p.neg) V = -V; const bv = (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]); if (bv < 1e-6 || V > -0.3 * bv) return;
    // (closed: every edge used twice)
    const e = new Map(), key = (k) => Math.round(a[k] * 2e3) + ',' + Math.round(a[k + 1] * 2e3) + ',' + Math.round(a[k + 2] * 2e3);
    for (let t = p.t0; t < p.t0 + p.nt; t++) { const o = t * 9, ks = [key(o), key(o + 3), key(o + 6)]; for (let q = 0; q < 3; q++) { const u = ks[q], w = ks[(q + 1) % 3], kk = u < w ? u + '|' + w : w + '|' + u; e.set(kk, (e.get(kk) || 0) + 1); } }
    let open = 0; for (const c of e.values()) if (c !== 2) open++; if (open > e.size * 0.05) return;
    const w = whereOf(X, i); out.push(prob('normals', null, w, null, [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], -V, { box: b, sev: 6, note: `a closed solid of ${p.nt} triangles, inside out (volume ${V.toFixed(4)}m3)` })); void o0; });
  return out;
}
// LID: a room's ceiling buried: another big surface hung 1-8cm under it, over where people stand (the floor above built
// down past the ceiling), so the ceiling you see is that one's plain or black underside, the room's lamps half in it
// (the pub's, 250m2, till 2.31.225). Not: layers a few mm apart (a light panel on its ceiling), a lining well under a
// roof, one maker's own layers (a beam on a beam, a coffer's mouldings), glass, or less than a room's worth (15m2).
function lid(X) {
  const out = [], step = 0.5, G = new Map(), mk = (pi) => whereOf(X, pi).where.replace(/:\d+/g, '');
  for (const [x, z] of X.points(step)) { const y0 = X.floorAt(x, z) + 1.7;
    const h1 = X.T.ray(x, y0, z, 0, 1, 0, 6, F_OPAQUE); if (!h1 || !h1.front) continue;
    const h2 = X.T.ray(x, y0 + h1.t + 0.002, z, 0, 1, 0, 0.08, F_OPAQUE); if (!h2 || !h2.front || h2.t + 0.002 < 0.012) continue;
    const a = mk(h1.piece), b = mk(h2.piece); if (a === b) continue;
    const k = a + '|' + b, o = G.get(k); if (o) { o.n++; continue; }
    G.set(k, { n: 1, h1, h2, at: [x, y0 + h1.t, z], gap: h2.t + 0.002 }); }
  for (const o of G.values()) { const m2 = o.n * step * step; if (m2 < 15) continue;
    const [x, y, z] = o.at;
    out.push(prob('lid', null, whereOf(X, o.h1.piece), whereOf(X, o.h2.piece), o.at, m2, { sev: 7, view: { p: [x - 1.2, y - 1.3, z - 0.4], look: [x, y, z] },
      note: `${m2.toFixed(0)}m2 of ceiling with this hung ${(o.gap * 100).toFixed(1)}cm under it: from the room you see its underside, not the ceiling` })); }
  return out;
}
// TEXEL: textures stretched (one way far more than the other) or so thin on a big surface that it's a blur up close
function texel(X) {
  const out = [], G = grouper(), E = X.eyePts || [];
  const eyeD = (at) => { let b = Infinity; for (const e of E) { const d = Math.hypot(e[0] - at[0], e[1] - at[1], e[2] - at[2]); if (d < b) b = d; } return b; };
  for (const r of X.info.tex || []) {
    const lv = r.fr.filter(f => /@(levels\/|room\.js)/.test(f)), where = lv.slice(0, 3).map(shortF).join(' < ');
    if (r.area < 0.03) continue; const d = eyeD(r.at); if (d > 12) continue;
    const need = 354 / Math.max(0.6, d);      // (a phone held upright: 844 pixels over a 100 degree view; texels a metre wanted at this distance)
    if (r.aniso > 3.0) G.add('st|' + where + '|' + r.src, prob('texel', 'stretched', { name: r.src, where, piece: lv[0] ? shortF(lv[0]) : '' }, null, r.at, r.aniso, { sev: 5, note: `the texture (${r.src}, ${r.W}x${r.H}) is stretched ${r.aniso.toFixed(1)} to 1 over ${r.area.toFixed(2)}m2, ${d.toFixed(1)}m from the nearest eyes` }));
    if (r.dens * 6 < need && r.area > 0.15) G.add('bl|' + where + '|' + r.src, prob('texel', 'blurry', { name: r.src, where, piece: lv[0] ? shortF(lv[0]) : '' }, null, r.at, need / r.dens, { sev: 4, note: `${r.dens.toFixed(0)} texels a metre (${r.src} ${r.W}x${r.H}) seen from ${d.toFixed(1)}m: each texel is ${(need / r.dens).toFixed(0)} pixels on a phone` }));
  }
  return out.concat(G.list());
}
// TEXT: words on a sign or label that read mirrored, or upside down, from the side people see them
function text(X) {
  const out = [], G = grouper(), E = X.eyePts || [];
  for (const r of X.info.tex || []) { if (!r.words) continue;
    const lv = r.fr.filter(f => /@(levels\/|room\.js)/.test(f)), where = lv.slice(0, 3).map(shortF).join(' < ');
    let e = null, bd = Infinity; for (const q of E) { const d = Math.hypot(q[0] - r.at[0], q[1] - r.at[1], q[2] - r.at[2]); if (d < bd) { bd = d; e = q; } }
    if (!e || bd > 15) continue;
    const back = (r.n[0] * (e[0] - r.at[0]) + r.n[1] * (e[1] - r.at[1]) + r.n[2] * (e[2] - r.at[2])) < 0;
    if (back && r.side === 0) continue;      // (one-sided, facing away: not seen from there; the backface check covers it)
    for (const w of r.words) { if (w.h < 0.008 || !/[A-Za-z]{2,}/.test(w.t)) continue;
      const mir = back && r.side === 2 ? w.mir < 0.5 : w.mir > 0.5;
      if (mir) G.add('m|' + where + '|' + w.t, prob('text', 'mirrored', { name: w.t, where, piece: lv[0] ? shortF(lv[0]) : '' }, null, r.at, w.h, { sev: 7, note: `"${w.t}" reads backwards (${r.src}), ${bd.toFixed(1)}m from the nearest eyes` }));
      if (w.vert > 0.5 && w.down > 0.5) G.add('d|' + where + '|' + w.t, prob('text', 'upside down', { name: w.t, where, piece: lv[0] ? shortF(lv[0]) : '' }, null, r.at, w.h, { sev: 7, note: `"${w.t}" is upside down (${r.src})` }));
    } }
  return out.concat(G.list());
}
// BRAND: real brands, street names, postcodes, phone numbers and house numbers anywhere a texture in the scene shows
// words (the owner: never a house number or street name; no real brand logos or text). Owner-approved names pass.
export const OK_NAMES = /\b(OYSTERFLEET|LIDL|MONSTER|LA GRANDE PORTION)\b/i;
const BRANDS = /\b(coca[- ]?cola|coke zero|diet coke|pepsi|fanta|sprite|7 ?up|dr\.? ?pepper|red ?bull|lucozade|irn[- ]?bru|ribena|tango|heineken|carling|stella( artois)?|budweiser|bud light|guinness|strongbow|kopparberg|corona|peroni|foster'?s|john smith'?s|tetley'?s?|boddingtons|kronenbourg|san miguel|amstel|carlsberg|coors|beck'?s|smirnoff|jack daniel'?s|jameson|gordon'?s|bacardi|baileys|j[aä]germeister|malibu|walkers|doritos|pringles|cadbury|snickers|twix|kit ?kat|haribo|heinz|mcdonald'?s|burger king|kfc|starbucks|costa coffee|greggs|nando'?s|domino'?s|pizza hut|tesco|sainsbury'?s|asda|aldi|morrisons|waitrose|nike|adidas|puma|samsung|playstation|xbox|nintendo|google|facebook|instagram|tiktok|youtube|netflix|sky sports|bt sport|premier league|bmw|mercedes|audi|volkswagen|ford|vauxhall|toyota|calor|wd-?40|dyson|ikea|argos|amazon)\b/i;
const STREET = /\b[A-Z][A-Za-z']+\s+(ROAD|STREET|AVENUE|LANE|CLOSE|DRIVE|CRESCENT|GROVE|TERRACE|GARDENS|PARADE|BOULEVARD|RD|ST|AVE)\b\.?/i, POSTCODE = /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/, PHONE = /\b0\d{3,4}\s?\d{3}\s?\d{3,4}\b|\b07\d{3}\s?\d{6}\b/;
function brand(X) {
  return [];   // the owner dropped the no-brands rule (2026-12-06): real brands and logos are allowed, so nothing is flagged
  // eslint-disable-next-line no-unreachable
  const out = [], T = X.info.texts || { words: [], files: [] }, G = grouper();
  for (const w of T.words) {
    const s = w.t, ok = OK_NAMES.test(s); let what = null;
    const m = BRANDS.exec(s); if (m && !(ok && !BRANDS.test(s.replace(OK_NAMES, '')))) what = 'brand "' + m[0] + '"';
    else if (STREET.test(s)) what = 'street name'; else if (POSTCODE.test(s)) what = 'postcode'; else if (PHONE.test(s)) what = 'phone number';
    else if (/^\s*\d{1,3}[A-Za-z]?\s*$/.test(s) && !w.indoors && w.at[1] > 0.8 && w.at[1] < 3.5 && Math.max(w.size[0], w.size[2]) < 0.6 && w.size[1] < 0.6) what = 'house number';
    if (what) G.add(what + '|' + s + '|' + w.where, prob('brand', what.split(' ')[0], { name: s, where: w.where || 'texture', piece: '' }, null, w.at, 1, { view: { p: [w.at[0] - 1.2, w.at[1] + 0.3, w.at[2] - 1.2], look: w.at }, sev: 9, note: `${what}: "${s}" on ${w.where || 'a texture'}${w.mesh ? ' (' + w.mesh + ')' : ''}` }));
  }
  for (const f of T.files) { const m = BRANDS.exec(f.replace(/[_\-.]/g, ' ')); if (m) out.push(prob('brand', 'file', { name: f, where: 'picture ' + f, piece: '' }, null, [0, 0, 0], 1, { sev: 8, note: `a picture file named after a brand (${m[0]}): ${f}` })); }
  return out.concat(G.list());
}
// STUCK: the real collision code pushed from points across the map: anywhere it can't get out of in any direction
function stuck(X) {
  const out = [], G = grouper();
  for (const s of X.info.stuck || []) if (s.best < 0.05) G.add('st' + Math.round(s.from[0] * 2) + ',' + Math.round(s.from[1] * 2), prob('stuck', null, { name: 'player', where: 'player.js clampHead', piece: '' }, null, [s.from[0], X.floorAt(s.from[0], s.from[1]) + 0.9, s.from[1]], 0.05 - s.best, { view: { p: [s.from[0] - 1.5, X.floorAt(s.from[0], s.from[1]) + 1.7, s.from[1] - 1.5], look: [s.from[0], X.floorAt(s.from[0], s.from[1]) + 0.5, s.from[1]] }, sev: 9, note: `pushed from ${s.p.map(v => v.toFixed(2))} the player ends at ${s.from.map(v => v.toFixed(2))} and can move at most ${(s.best * 100).toFixed(1)}cm any way (${s.moved.join(',')})` }));
  return out.concat(G.list());
}

// the image checks' findings (made in the test file from MapProbe.views / the VR pictures); here so CHECKS lists them
const fromViews = (key) => (X) => X[key] || [];

// The checks: name -> [what it looks for, the function]. tests/mapaudit.test.mjs also runs the original fit checks
// (overlap, through/into, float, gap, zfight, buried, grass, jitter: lib/mapaudit_checks.mjs).
export const CHECKS = {
  hole: ['holes or gaps in walls, floors and ceilings: rays from where people stand that meet nothing', hole],
  backface: ['one-sided faces seen from behind from where people stand (invisible: you see through them)', backface],
  walkthrough: ['visible solids where the player can stand (a footprint missing or too small: you walk into it)', walkthrough],
  ghostwall: ['footprints with nothing visible there, much bigger than what is there, or the map edge with nothing to show it', ghostwall],
  surface: ['food landing boxes against the visible tops: food floating, sunk in, or resting on nothing', surface],
  fall: ['places the player can get to with no floor under them', fall],
  stuck: ['points the real collision code cannot get out of in any direction', stuck],
  spawn: ['unsafe spawns: players (start, a room of twelve, S&D teams) and food', spawn],
  paths: ['NPC and fake-player spots off the walkable grid, cut off, or with routes through solids', paths],
  reach: ['jobs, bomb sites, machines, the dartboard, TVs and seats: somewhere to stand within reach, with a clear line', reach],
  scale: ['human scale: seat heights and the seat you see, headroom over walkable floor, unreal steps', scale],
  camclip: ['cameras cutting into walls: the emote camera round the player, Date Night film shots, the first-person eye', camclip],
  shadow: ['shadow acne and peter-panning: bias against texel size, and the sun drawn with and without its shadow map', shadow],
  lod: ['levels of detail that change shape where they switch, and pieces past the far plane with no fog', lod],
  light: ['light leaks through walls (lamps cast no shadows), and lamps inside solids', light],
  lid: ['ceilings buried: a big surface hung just under a room\'s ceiling, so you see its underside instead', lid],
  dark: ['dark corners: surfaces that are not dark themselves but get almost no light, from views all over the map', fromViews('darkFound')],
  vr: ['VR: the floor you see is the floor you walk on, food within arm\'s reach, the headset\'s own pictures', vr],
  perf: ['phone performance hotspots: draw calls and triangles from every view on the grid', fromViews('perfFound')],
  void: ['the empty void (the clear colour) showing in any view', fromViews('voidFound')],
  dupe: ['the same piece built twice in the same place', dupe],
  normals: ['closed solids built inside out', normals],
  texel: ['stretched textures and textures too thin to be sharp up close', texel],
  text: ['mirrored or upside-down words on signs and labels', text],
  brand: ['(off: real brands and logos are allowed now; always passes)', brand],
};
