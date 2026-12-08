// ROOM FOR A BIG EMOTE PROP (a van pulling up, a set of rugby posts, a goal, a tattoo bed), and the paths people take
// round them. Read from the room the character stands in (room.js and every level return colliders: boxes, walls
// among them; blockers: furniture footprints; bounds: the inside of the walls).
// A footprint is an oriented rectangle on the floor: centre (x, z), yaw (its own z is (sin yaw, cos yaw)), half-length
// along its own z, half-width along its own x. Tested exactly against every box (a thin wall can't slip through).
// Every query takes the room itself, or (much quicker, for a plan that asks hundreds of times) nearRoom(): the room's
// boxes round one spot sorted into a 1m grid, as plain numbers. Off that grid counts as blocked.
import { FLOOR } from '../ragdoll.js';

const inBox = (x, z, y0, y1, c) => x > c.min.x && x < c.max.x && z > c.min.z && z < c.max.z && c.max.y > y0 && c.min.y < y1;
export function nearRoom(room, x, z, rad, cell = 1) {
  const N = { near: true, b: room && room.bounds, x0: x - rad, z0: z - rad, n: Math.ceil((2 * rad) / cell), c: cell, g: new Map() };
  if (!room) return N;
  const add = (x0, x1, z0, z1, y0, y1) => {
    const i0 = Math.max(0, Math.floor((x0 - N.x0) / cell)), i1 = Math.min(N.n - 1, Math.floor((x1 - N.x0) / cell)), j0 = Math.max(0, Math.floor((z0 - N.z0) / cell)), j1 = Math.min(N.n - 1, Math.floor((z1 - N.z0) / cell));
    if (i0 > i1 || j0 > j1) return; const k = [x0, x1, z0, z1, y0, y1];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const key = i * N.n + j, a = N.g.get(key); if (a) a.push(k); else N.g.set(key, [k]); } };
  for (const c of room.colliders || []) add(c.min.x, c.max.x, c.min.z, c.max.z, c.min.y, c.max.y);
  for (const b of room.blockers || []) add(b.x0, b.x1, b.z0, b.z1, -1e9, b.y1 ?? 1);
  return N;
}
export function hit(room, x, z, y0, y1) {
  if (room.near) { const B = room.b; if (B && (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1)) return true;
    const i = Math.floor((x - room.x0) / room.c), j = Math.floor((z - room.z0) / room.c); if (i < 0 || j < 0 || i >= room.n || j >= room.n) return true;
    const a = room.g.get(i * room.n + j); if (a) for (const k of a) if (x > k[0] && x < k[1] && z > k[2] && z < k[3] && k[5] > y0 && k[4] < y1) return true;
    return false; }
  const B = room.bounds; if (B && (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1)) return true;
  for (const k of room.colliders || []) if (inBox(x, z, y0, y1, k)) return true;
  for (const b of room.blockers || []) if ((b.y1 ?? 1) > y0 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return true;
  return false;
}
// how much of a footprint is blocked (0 clear .. 1 all of it); y0..y1: the heights that matter (a van's body: 0.25..2.5)
export function blockedShare(room, cx, cz, yaw, hl, hw, y0 = 0.25, y1 = 2.5) {
  if (!room) return 0; const s = Math.sin(yaw), c = Math.cos(yaw), nl = Math.max(2, Math.ceil(hl / 0.35)), nw = Math.max(1, Math.ceil(hw / 0.35));
  let n = 0, bad = 0;
  for (let i = -nl; i <= nl; i++) for (let j = -nw; j <= nw; j++) { const lz = (i / nl) * hl, lx = (j / nw) * hw; n++; if (hit(room, cx + lx * c + lz * s, cz - lx * s + lz * c, y0, y1)) bad++; }
  return bad / n;
}
// is any of it blocked? Exact: the footprint against every box near it (a thin wall can't slip through), and out of the
// room's bounds (or off a nearRoom's grid) counts
export function anyHit(room, cx, cz, yaw, hl, hw, y0 = 0.25, y1 = 2.5) {
  if (!room) return false; const s = Math.sin(yaw), c = Math.cos(yaw), as = Math.abs(s), ac = Math.abs(c);
  const ex = hw * ac + hl * as, ez = hw * as + hl * ac, B = room.near ? room.b : room.bounds;      // (its reach along x and z)
  if (B && (cx - ex < B.x0 || cx + ex > B.x1 || cz - ez < B.z0 || cz + ez > B.z1)) return true;
  // a box (x0, x1, z0, z1, y0, y1) overlaps it? (separating axes: the world's two, then the footprint's own two)
  const over = (k0, k1, k2, k3, k4, k5) => { if (k5 <= y0 || k4 >= y1) return false;
    const hx = (k1 - k0) / 2, hz = (k3 - k2) / 2, dx = (k0 + k1) / 2 - cx, dz = (k2 + k3) / 2 - cz;
    if (Math.abs(dx) >= hx + ex || Math.abs(dz) >= hz + ez) return false;
    if (Math.abs(dx * c - dz * s) >= hw + hx * ac + hz * as) return false;
    return Math.abs(dx * s + dz * c) < hl + hx * as + hz * ac; };
  if (room.near) {
    const i0 = Math.floor((cx - ex - room.x0) / room.c), i1 = Math.floor((cx + ex - room.x0) / room.c), j0 = Math.floor((cz - ez - room.z0) / room.c), j1 = Math.floor((cz + ez - room.z0) / room.c);
    if (i0 < 0 || j0 < 0 || i1 >= room.n || j1 >= room.n) return true;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = room.g.get(i * room.n + j); if (a) for (const k of a) if (over(k[0], k[1], k[2], k[3], k[4], k[5])) return true; }
    return false; }
  for (const k of room.colliders || []) if (over(k.min.x, k.max.x, k.min.z, k.max.z, k.min.y, k.max.y)) return true;
  for (const b of room.blockers || []) if (over(b.x0, b.x1, b.z0, b.z1, -1e9, b.y1 ?? 1)) return true;
  return false;
}
// how far a clear footprint can slide along its own z (dir +1 ahead / -1 back) before its leading edge meets something
// (each step, the strip its front sweeps through)
export function clearRun(room, cx, cz, yaw, hl, hw, dir, max, y0 = 0.25, y1 = 2.5, step = 0.35) {
  if (!room) return max; const s = Math.sin(yaw), c = Math.cos(yaw);
  for (let d = step; d <= max + 1e-6; d += step) { const m = (hl + d - step / 2) * dir; if (anyHit(room, cx + m * s, cz + m * c, yaw, step / 2, hw, y0, y1)) return d - step; }
  return max;
}
// EVERY SPOT A BIG FOOTPRINT FITS round (x, z), quickly: a nearRoom's boxes (those between heights y0 and y1) drawn into
// a grid of cells, summed, so each look is four numbers. clear(x0, x1, z0, z1): is that rectangle clear of every box,
// inside the room's bounds and on the grid? (Safe: a box touching a cell blocks all of it.)
export function boxGrid(N, x, z, rad, { cell = 0.25, y0 = 0.25, y1 = 2.5 } = {}) {
  const n = Math.ceil((2 * rad) / cell), gx = x - rad, gz = z - rad, m = n + 1, S = new Int32Array(m * m), blk = new Uint8Array(n * n);
  const mark = (ax, bx, az, bz) => { const i0 = Math.max(0, Math.floor((ax - gx) / cell)), i1 = Math.min(n - 1, Math.floor((bx - gx) / cell)), j0 = Math.max(0, Math.floor((az - gz) / cell)), j1 = Math.min(n - 1, Math.floor((bz - gz) / cell));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) blk[i * n + j] = 1; };
  const had = new Set();
  for (const a of N.g.values()) for (const k of a) if (!had.has(k)) { had.add(k); if (k[5] > y0 && k[4] < y1) mark(k[0], k[1], k[2], k[3]); }
  const B = N.b, lx = Math.max(N.x0, B ? B.x0 : -Infinity), hx = Math.min(N.x0 + N.n * N.c, B ? B.x1 : Infinity), lz = Math.max(N.z0, B ? B.z0 : -Infinity), hz = Math.min(N.z0 + N.n * N.c, B ? B.z1 : Infinity);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const ax = gx + i * cell, az = gz + j * cell; if (ax < lx || ax + cell > hx || az < lz || az + cell > hz) blk[i * n + j] = 1; }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S[(i + 1) * m + j + 1] = blk[i * n + j] + S[i * m + j + 1] + S[(i + 1) * m + j] - S[i * m + j];
  return { clear(ax, bx, az, bz) { const i0 = Math.floor((ax - gx) / cell), i1 = Math.floor((bx - gx) / cell), j0 = Math.floor((az - gz) / cell), j1 = Math.floor((bz - gz) / cell);
    if (i0 < 0 || j0 < 0 || i1 >= n || j1 >= n) return false;
    return S[(i1 + 1) * m + j1 + 1] - S[i0 * m + j1 + 1] - S[(i1 + 1) * m + j0] + S[i0 * m + j0] === 0; } };
}
// a clear walk from a to b ([x, z]) for someone hw wide (a child running to a van door)
export function clearWalk(room, a, b, hw = 0.2, y0 = 0.1, y1 = 1.2) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) return !hit(room, a[0], a[1], y0, y1);
  return !anyHit(room, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(dx, dz), L / 2, hw, y0, y1);
}
// the floor's height (uneven ground: ragdoll.js FLOOR), and is it level (within tol) over a footprint?
export const floorAt = (x, z) => (FLOOR.at ? FLOOR.at(x, z) || 0 : 0);
export function level(cx, cz, yaw, hl, hw, y, tol = 0.04) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  for (const [i, j] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0]]) { const lz = i * hl, lx = j * hw; if (Math.abs(floorAt(cx + lx * c + lz * s, cz - lx * s + lz * c) - y) > tol) return false; }
  return true;
}
// WHERE SOMEONE CAN WALK from a spot (a child running round the tables to a van): a grid of cells (0.2m) round it out
// to rad, each tested as it's reached (clear of everything from y0 to y1 for hw either side, the floor at the spot's
// own level), the walking distance to each (Dijkstra, 8 ways round, spread only as far as asked). dist(x, z): how far (Infinity: none);
// path(x, z): the way there as [[x, z], ...] from the spot, pulled straight wherever there's a clear line.
export function walkField(N, x, z, { rad = 12, cell = 0.2, hw = 0.12, y0 = 0.1, y1 = 1.2, fy = 0, tol = 0.06, max = 14 } = {}) {
  const n = Math.ceil((2 * rad) / cell), x0 = x - rad, z0 = z - rad, st = new Uint8Array(n * n), dist = new Float32Array(n * n).fill(Infinity), from = new Int32Array(n * n).fill(-1);
  const cx = (i) => x0 + (i + 0.5) * cell, cz = (j) => z0 + (j + 0.5) * cell, idx = (px, pz) => { const i = Math.floor((px - x0) / cell), j = Math.floor((pz - z0) / cell); return i < 0 || j < 0 || i >= n || j >= n ? -1 : i * n + j; };
  const free = (k) => { if (st[k]) return st[k] === 1; const px = cx(Math.floor(k / n)), pz = cz(k % n); let ok = Math.abs(floorAt(px, pz) - fy) <= tol;
    if (ok) for (const [dx, dz] of [[0, 0], [hw, 0], [-hw, 0], [0, hw], [0, -hw]]) if (hit(N, px + dx, pz + dz, y0, y1)) { ok = false; break; }
    if (!ok && Math.hypot(px - x, pz - z) < 0.45) ok = true;      // (where he stands, and his feet: free, whatever's under the table)
    st[k] = ok ? 1 : 2; return ok; };
  // a binary heap of [distance, cell]
  const H = [], push = (d, k) => { H.push([d, k]); let i = H.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
  const pop = () => { const top = H[0], last = H.pop(); if (H.length) { H[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return top; };
  const k0 = idx(x, z); if (k0 >= 0) { dist[k0] = 0; push(0, k0); }
  const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  // spread out only as far as asked (nearest first): until the cell wanted is settled, or nothing's left within max
  const done = new Uint8Array(n * n); let spent = false;
  const grow = (want) => { while (!done[want] && !spent && H.length) { const [d, k] = pop(); if (done[k] || d > dist[k]) continue; if (d * cell > max) { spent = true; break; }
    done[k] = 1; const i = Math.floor(k / n), j = k % n;
    for (const [di, dj, c] of NB) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= n || b >= n) continue; const kk = a * n + b, nd = d + c; if (nd >= dist[kk] || !free(kk)) continue;
      if (di && dj && (!free(a * n + j) || !free(i * n + b))) continue;      // (no cutting a corner)
      dist[kk] = nd; from[kk] = k; push(nd, kk); } } };
  const W = { n, cell, x0, z0,
    dist: (px, pz) => { const k = idx(px, pz); if (k < 0) return Infinity; grow(k); return done[k] ? dist[k] * cell : Infinity; },
    path: (px, pz) => { let k = idx(px, pz); if (k < 0) return null; grow(k); if (!done[k]) return null; const pts = [];
      while (k >= 0) { pts.push([cx(Math.floor(k / n)), cz(k % n)]); k = from[k]; } pts.reverse(); pts[0] = [x, z]; pts[pts.length - 1] = [px, pz];
      const out = [pts[0]]; let a = 0;      // (pulled straight: from each point on to the furthest one in a clear line)
      while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !clearWalk(N, pts[a], pts[b], hw, y0, y1)) b--; out.push(pts[b]); a = b; }
      return out; } };
  return W;
}
// a point along a path [[x, z], ...] by distance (and its heading there); len: its whole length
export function pathLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
export function alongPath(pts, d, out = [0, 0, 0]) {
  for (let i = 1; i < pts.length; i++) { const ax = pts[i - 1][0], az = pts[i - 1][1], dx = pts[i][0] - ax, dz = pts[i][1] - az, L = Math.hypot(dx, dz);
    if (d <= L || i === pts.length - 1) { const k = L > 1e-6 ? Math.max(0, Math.min(1, d / L)) : 0; out[0] = ax + dx * k; out[1] = az + dz * k; out[2] = Math.atan2(dx, dz); return out; } d -= L; }
  out[0] = pts[0][0]; out[1] = pts[0][1]; out[2] = 0; return out;
}
// a smooth path through points [[x, z], ...] (Catmull-Rom), k 0..1 along it (by points, not distance)
export function pathAt(pts, k) {
  const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, k * n)), i = Math.floor(f), u = f - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
  return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])];
}
// the shortest turn from angle a to b, k of the way
export const angLerp = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
