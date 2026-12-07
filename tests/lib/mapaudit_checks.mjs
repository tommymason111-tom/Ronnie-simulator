// MAP AUDIT, the geometry checks (Node). Input: MapAudit.dump() from the page (every piece of the built level with
// the stack of the level code that made it, world-space triangles). Output: problems.
//
// Pieces are grouped into OBJECTS: everything one call from the level's builder made (a table and its chairs from
// one k.table(), a bench from one bench() call), split where the pieces don't touch (a loop of stools is many
// objects). Pieces of one object may join and overlap as they like; between objects:
//   overlap   two objects' pieces inside each other deeper than TOL.overlap (not one hidden inside the other)
//   through   a piece poking through a wall, floor or ceiling slab and out of the other side; or deep into a wall
//   float     an object (or a cluster of objects touching each other) touching nothing that holds it up
//   gap       two box pieces lined up face to face, 1-6cm apart (should meet: wall panels, skirting, worktops, frames),
//             unless it's a repeated spacing (slats, planks, palings)
//   zfight    faces of two pieces in the same plane, facing the same way, overlapping, in different colours
export const TOL = { overlap: 0.015, into: 0.05, through: 0.01, touch: 0.006, decal: 0.05, float: 0.006, gapMin: 0.01, gapMax: 0.06, zf: 0.0006, zfArea: 4e-4, bury: 0.006, seen: 1 / 300 };
const LINES = 4;      // (pieces made within this many lines of each other in one builder, touching, are one object)
const VEG = /^(leafAt|branch|card|clump|leafyHedge|leafyBall|leafyCone|grassTufts|seg|pottedPlantLeaf)@levels\/outdoor\.js/;

export function decode(d) {
  if (d.tris instanceof Float32Array) return d.tris;      // (fetched a slice at a time: mapaudit.test.mjs trisOf)
  const buf = Buffer.from(d.tris, 'base64'), all = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  return all;
}

// one piece: bounds, unique vertices, edges, and its planes if it's convex
function prep(p, all, F) {
  const tri = all.subarray(p.t0 * 9, (p.t0 + p.nt) * 9);
  const bb = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < tri.length; i += 3) for (let a = 0; a < 3; a++) { const v = tri[i + a]; if (v < bb[a]) bb[a] = v; if (v > bb[a + 3]) bb[a + 3] = v; }
  const fr = p.fr.map(i => F[i]);
  return { ...p, tri, bb, fr };
}
function geom(P) {
  if (P.vs) return P;
  const tri = P.tri, key = new Map(), vs = [], edges = new Set(), E = [];
  const vid = (i) => { const k = Math.round(tri[i] * 1e4) + ',' + Math.round(tri[i + 1] * 1e4) + ',' + Math.round(tri[i + 2] * 1e4); let id = key.get(k); if (id === undefined) { id = vs.length / 3; key.set(k, id); vs.push(tri[i], tri[i + 1], tri[i + 2]); } return id; };
  const planes = [];
  for (let t = 0; t < tri.length; t += 9) {
    const a = vid(t), b = vid(t + 3), c = vid(t + 6);
    for (const [u, w] of [[a, b], [b, c], [c, a]]) { if (u === w) continue; const k = u < w ? u * 1e6 + w : w * 1e6 + u; if (!edges.has(k)) { edges.add(k); E.push(u, w); } }
    const ux = tri[t + 3] - tri[t], uy = tri[t + 4] - tri[t + 1], uz = tri[t + 5] - tri[t + 2], wx = tri[t + 6] - tri[t], wy = tri[t + 7] - tri[t + 1], wz = tri[t + 8] - tri[t + 2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const L = Math.hypot(nx, ny, nz); if (L < 1e-9) continue;
    nx /= L; ny /= L; nz /= L; const dd = nx * tri[t] + ny * tri[t + 1] + nz * tri[t + 2];
    if (!planes.some(q => q[0] * nx + q[1] * ny + q[2] * nz > 0.99995 && Math.abs(q[3] - dd) < 2e-4)) planes.push([nx, ny, nz, dd, L / 2]);
    else { const q = planes.find(q => q[0] * nx + q[1] * ny + q[2] * nz > 0.99995 && Math.abs(q[3] - dd) < 2e-4); q[4] += L / 2; }
  }
  P.vs = Float64Array.from(vs); P.E = E; P.planes = planes;
  // convex: every vertex on the inner side of every face plane (and closed: a single sheet isn't a solid)
  let convex = planes.length >= 4;
  if (convex) outer: for (const q of planes) for (let i = 0; i < P.vs.length; i += 3) if (q[0] * P.vs[i] + q[1] * P.vs[i + 1] + q[2] * P.vs[i + 2] - q[3] > 1e-3) { convex = false; break outer; }
  P.convex = convex;
  // thin axis: the opposite face pair closest together (a wall's thickness, a floor slab's depth)
  P.thin = null;
  if (convex) for (const q of planes) { const o = planes.find(r => r[0] * q[0] + r[1] * q[1] + r[2] * q[2] < -0.9999); if (!o) continue; const t = q[3] + o[3]; if (!P.thin || t < P.thin.t) P.thin = { n: q, t, d0: -o[3], d1: q[3] }; }
  P.flat = planes.length >= 1 && planes.every(q => Math.abs(Math.abs(q[0] * planes[0][0] + q[1] * planes[0][1] + q[2] * planes[0][2]) - 1) < 1e-4 && Math.abs(Math.abs(q[3]) - Math.abs(planes[0][3])) < 1e-3);
  return P;
}
// signed distance-ish of a point to a convex piece: > 0 outside (a lower bound of the distance), < 0 inside (minus the depth)
const sd = (P, x, y, z) => { let s = -Infinity; for (const q of P.planes) { const v = q[0] * x + q[1] * y + q[2] * z - q[3]; if (v > s) s = v; } return s; };
// how deep A's vertices and edges get inside B (B convex); best point; and whether every vertex of A is inside B
function depthInto(A, B, pad = 0) {
  let best = -Infinity, at = null, allIn = true;
  const vs = A.vs;
  for (let i = 0; i < vs.length; i += 3) { const s = sd(B, vs[i], vs[i + 1], vs[i + 2]); if (s >= -0.001) allIn = false; if (-s > best) { best = -s; at = [vs[i], vs[i + 1], vs[i + 2]]; } }
  const E = A.E;
  for (let e = 0; e < E.length; e += 2) {
    const a = E[e] * 3, b = E[e + 1] * 3, px = vs[a], py = vs[a + 1], pz = vs[a + 2], dx = vs[b] - px, dy = vs[b + 1] - py, dz = vs[b + 2] - pz;
    let t0 = 0, t1 = 1, ok = true;
    for (const q of B.planes) {
      const num = q[3] + pad - (q[0] * px + q[1] * py + q[2] * pz), den = q[0] * dx + q[1] * dy + q[2] * dz;
      if (Math.abs(den) < 1e-12) { if (num < 0) { ok = false; break; } continue; }
      const t = num / den; if (den < 0) { if (t > t0) t0 = t; } else if (t < t1) t1 = t;
      if (t0 > t1) { ok = false; break; }
    }
    if (!ok) continue;
    for (let k = 0; k <= 4; k++) { const t = t0 + (t1 - t0) * k / 4, x = px + dx * t, y = py + dy * t, z = pz + dz * t, s = sd(B, x, y, z); if (-s > best) { best = -s; at = [x, y, z]; } }
  }
  return { depth: best, at, allIn };
}
const bbOv = (a, b, pad = 0) => a[0] < b[3] + pad && b[0] < a[3] + pad && a[1] < b[4] + pad && b[1] < a[4] + pad && a[2] < b[5] + pad && b[2] < a[5] + pad;
const short = (f) => f.replace(/^levels\//, '').replace(/@levels\//, '@');

// the object a piece belongs to: the line in the level's builder that made it, and the helper it called
function objKey(fr) {
  const lv = fr.filter(f => /@(levels\/|room\.js)/.test(f) && !/@levels\/glow\.js/.test(f));
  let bi = lv.findIndex(f => /^build[A-Z]/.test(f)); if (bi < 0) bi = lv.length - 1;
  const B = lv[bi], C = bi > 0 ? lv[bi - 1] : null;
  const bm = /^(.*)@(.*):(\d+)$/.exec(B) || [];
  return { key: B + (C ? '>' + C.replace(/:\d+$/, '') : ''), bfn: bm[1] + '@' + bm[2], bline: +bm[3], name: (C ? C.replace(/:\d+$/, '').replace(/@.*$/, '') + ' (' : '(') + short(B) + ')', where: lv.slice(0, Math.max(1, bi + 1)).map(short).join(' < ') };
}

// a uniform grid over the pieces' bounds, for finding neighbours
function grid(L, cell = 1) {
  const g = new Map();
  L.forEach((P, i) => { const b = P.bb; for (let x = Math.floor(b[0] / cell); x <= Math.floor(b[3] / cell); x++) for (let z = Math.floor(b[2] / cell); z <= Math.floor(b[5] / cell); z++) { const k = x * 100003 + z; (g.get(k) || g.set(k, []).get(k)).push(i); } });
  return { near(b, pad = 0) { const out = new Set(); for (let x = Math.floor((b[0] - pad) / cell); x <= Math.floor((b[3] + pad) / cell); x++) for (let z = Math.floor((b[2] - pad) / cell); z <= Math.floor((b[5] + pad) / cell); z++) for (const i of g.get(x * 100003 + z) || []) out.add(i); return out; } };
}

export function analyse(d, { jitter = null } = {}) {
  const all = decode(d), F = d.frames;
  const TUFTS = (d.tufts || []).map(t => ({ bb: t.bb, fr: t.fr.map(i => F[i]) }));
  const L = d.pieces.map(p => prep(p, all, F)).filter(P => !P.fol && !P.fr.some(f => VEG.test(f)) && !(P.basic && P.fr.some(f => /flushInstances/.test(f))));
  // objects
  const keyOf = L.map(P => objKey(P.fr));
  const byKey = new Map(); L.forEach((P, i) => { P.k = keyOf[i]; (byKey.get(P.k.key) || byKey.set(P.k.key, []).get(P.k.key)).push(i); });
  const G = grid(L);
  const parent = L.map((_, i) => i), find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  for (const ids of byKey.values()) { if (ids.length < 2) continue; const set = new Set(ids);
    for (const i of ids) for (const j of G.near(L[i].bb, 0.005)) if (j > i && set.has(j) && bbOv(L[i].bb, L[j].bb, 0.005)) { const a = find(i), b = find(j); if (a !== b) parent[a] = b; } }
  // (a structure built inline, a few lines of k.box() calls in a row in the builder: one object where they touch)
  for (let i = 0; i < L.length; i++) for (const j of G.near(L[i].bb, 0.005)) { if (j <= i) continue; const a = L[i].k, b = L[j].k;
    if (a.bfn !== b.bfn || Math.abs(a.bline - b.bline) > LINES || !bbOv(L[i].bb, L[j].bb, 0.005)) continue; const x = find(i), y = find(j); if (x !== y) parent[x] = y; }
  L.forEach((P, i) => { P.obj = find(i); });
  // structure: walls, floors, ceilings, roofs and the big solid blocks
  for (const P of L) {
    const dx = P.bb[3] - P.bb[0], dy = P.bb[4] - P.bb[1], dz = P.bb[5] - P.bb[2], big = [dx, dy, dz].filter(v => v >= 1.5).length;
    geom(P);
    const th = P.thin, horiz = th && Math.abs(th.n[1]) > 0.9, vert = th && Math.abs(th.n[1]) < 0.2;
    P.wall = !!(vert && th.t <= 0.6 && dy >= 1.8 && Math.max(dx, dz) >= 0.8);
    P.slab = !!(horiz && th.t <= 0.6 && dx >= 1.5 && dz >= 1.5);
    P.struct = P.wall || P.slab || (P.convex && big >= 2 && dy >= 0.3) || (P.flat && dx * dz > 2);
    // trim: a long thin strip (skirting, picture rail, coving, a worktop edge): furniture against a wall meets it
    const sz = [dx, dy, dz].sort((a, b) => a - b); P.trim = !P.struct && sz[0] <= 0.06 && sz[1] <= 0.16 && sz[2] >= 0.8;
    P.long = P.struct || P.trim || (sz[0] <= 0.08 && sz[2] >= 0.5);      // (pieces that should meet their neighbours end to end)
  }
  const problems = [], seen = new Map();
  const add = (type, A, B, at, size, extra = {}) => {
    const key = type + '|' + A.obj + '|' + (B ? B.obj : '');
    const old = seen.get(key); if (old) { if (size > old.size) Object.assign(old, { at: at.map(v => +v.toFixed(3)), size: +size.toFixed(4) }); old.n++; return; }
    const pr = { type, a: { name: A.k.name, where: A.k.where, piece: A.fr[0] && short(A.fr[0]) }, b: B ? { name: B.k.name, where: B.k.where, piece: B.fr[0] && short(B.fr[0]) } : null,
      at: at.map(v => +v.toFixed(3)), size: +size.toFixed(4), n: 1, box: [...A.bb.slice(0, 3), ...A.bb.slice(3)].map(v => +v.toFixed(3)), ...extra };
    seen.set(key, pr); problems.push(pr);
  };
  // OVERLAP and THROUGH
  const contact = new Map();      // object -> set of objects it touches (for floaters)
  const touch = (a, b) => { (contact.get(a) || contact.set(a, new Set()).get(a)).add(b); (contact.get(b) || contact.set(b, new Set()).get(b)).add(a); };
  for (let i = 0; i < L.length; i++) {
    const A = L[i];
    for (const j of G.near(A.bb, TOL.decal)) {
      if (j <= i) continue; const B = L[j];
      if (A.obj === B.obj || !bbOv(A.bb, B.bb, A.flat || B.flat ? TOL.decal : TOL.touch)) continue;
      if (!A.convex || !B.convex) { if (bbOv(A.bb, B.bb, A.flat || B.flat ? TOL.decal : TOL.touch)) touch(A.obj, B.obj); continue; }
      const ab = depthInto(A, B, TOL.touch), ba = depthInto(B, A, TOL.touch), dep = Math.max(ab.depth, ba.depth);
      if (dep > -TOL.touch) touch(A.obj, B.obj); else continue;
      if (A.struct && B.struct) continue;
      if ((A.trim || B.trim) && !(A.struct || B.struct)) continue;      // (furniture against a wall runs into its skirting: that's how it's built)
      if (ab.allIn || ba.allIn) continue;                    // (one hidden inside the other: nothing to see)
      const W = A.struct ? A : B.struct ? B : null, X = W === A ? B : A, best = ab.depth > ba.depth ? ab : ba;
      if (!W) { if (dep > TOL.overlap) add('overlap', A, B, best.at, dep); continue; }
      // through: X sticks out of both faces of the slab W, where it crosses it
      if (W.thin && dep > TOL.through) {
        const n = W.thin.n; let lo = Infinity, hi = -Infinity; for (let k = 0; k < X.vs.length; k += 3) { const v = n[0] * X.vs[k] + n[1] * X.vs[k + 1] + n[2] * X.vs[k + 2]; if (v < lo) lo = v; if (v > hi) hi = v; }
        const what = W.wall ? 'wall' : Math.abs(n[1]) > 0.9 ? (W.bb[1] > 1.5 ? 'ceiling' : 'floor') : 'wall';
        if (lo < W.thin.d0 - TOL.through && hi > W.thin.d1 + TOL.through) { add('through', X, W, best.at, Math.min(W.thin.d0 - lo, hi - W.thin.d1), { what }); continue; }
        if (W.wall && dep > TOL.into) add('into', X, W, best.at, dep, { what });
      }
    }
  }
  // FLOATERS: clusters of touching objects that touch no structure and don't reach the ground
  {
    const objs = new Map(); for (const P of L) (objs.get(P.obj) || objs.set(P.obj, []).get(P.obj)).push(P);
    const grounded = new Set(), structObj = new Set([...objs].filter(([, ps]) => ps.some(P => P.struct)).map(([o]) => o));
    const ground = (o) => objs.get(o).some(P => P.bb[1] < 0.004) || structObj.has(o);
    const q = [...objs.keys()].filter(ground); q.forEach(o => grounded.add(o));
    while (q.length) { const o = q.pop(); for (const b of contact.get(o) || []) if (!grounded.has(b)) { grounded.add(b); q.push(b); } }
    for (const [o, ps] of objs) {
      if (grounded.has(o)) continue;
      const P = ps.reduce((a, b) => (a.bb[1] < b.bb[1] ? a : b));
      // how far below the bottom is the nearest thing under it
      let gap = P.bb[1]; const cx = (P.bb[0] + P.bb[3]) / 2, cz = (P.bb[2] + P.bb[5]) / 2;
      for (const j of G.near([cx, 0, cz, cx, 0, cz])) { const B = L[j]; if (B.obj === o || B.bb[4] > P.bb[1] + 0.002) continue; if (cx < B.bb[0] || cx > B.bb[3] || cz < B.bb[2] || cz > B.bb[5]) continue; gap = Math.min(gap, P.bb[1] - B.bb[4]); }
      if (gap < TOL.float) continue;
      add('float', P, null, [cx, P.bb[1], cz], gap, { box: [Math.min(...ps.map(p => p.bb[0])), Math.min(...ps.map(p => p.bb[1])), Math.min(...ps.map(p => p.bb[2])), Math.max(...ps.map(p => p.bb[3])), Math.max(...ps.map(p => p.bb[4])), Math.max(...ps.map(p => p.bb[5]))].map(v => +v.toFixed(3)) });
    }
  }
  // GAPS between box pieces lined up face to face
  {
    const axes = (P) => { if (P.ax !== undefined) return P.ax; P.ax = null; if (!P.convex || P.planes.length !== 6) return null;
      const A = []; for (const q of P.planes) if (!A.some(a => Math.abs(a[0] * q[0] + a[1] * q[1] + a[2] * q[2]) > 0.9995)) A.push(q);
      if (A.length !== 3) return null; P.ax = A.map(a => { let lo = Infinity, hi = -Infinity; for (let k = 0; k < P.vs.length; k += 3) { const v = a[0] * P.vs[k] + a[1] * P.vs[k + 1] + a[2] * P.vs[k + 2]; if (v < lo) lo = v; if (v > hi) hi = v; } return { n: a, lo, hi }; }); return P.ax; };
    const cands = [];
    for (let i = 0; i < L.length; i++) {
      const A = L[i], aa = axes(A); if (!aa) continue;
      if (Math.max(A.bb[3] - A.bb[0], A.bb[4] - A.bb[1], A.bb[5] - A.bb[2]) < 0.05) continue;
      for (const j of G.near(A.bb, TOL.gapMax)) {
        if (j <= i) continue; const B = L[j]; if (!bbOv(A.bb, B.bb, TOL.gapMax)) continue; const ba = axes(B); if (!ba) continue;
        if (Math.max(B.bb[3] - B.bb[0], B.bb[4] - B.bb[1], B.bb[5] - B.bb[2]) < 0.05) continue;
        let sep = null, ok = true, k = 0;
        for (const a of aa) {
          const b = ba.find(x => Math.abs(x.n[0] * a.n[0] + x.n[1] * a.n[1] + x.n[2] * a.n[2]) > 0.9995); if (!b) { ok = false; break; }
          const s = Math.sign(b.n[0] * a.n[0] + b.n[1] * a.n[1] + b.n[2] * a.n[2]), b0 = s > 0 ? b.lo : -b.hi, b1 = s > 0 ? b.hi : -b.lo;
          const g = Math.max(b0 - a.hi, a.lo - b1);
          if (g > TOL.gapMin) { if (sep || g > TOL.gapMax) { ok = false; break; } sep = { k, g, n: a.n, side: b0 - a.hi > a.lo - b1 ? 1 : -1, at: b0 - a.hi > a.lo - b1 ? (a.hi + b0) / 2 : (a.lo + b1) / 2 }; }
          else { const ov = Math.min(a.hi, b1) - Math.max(a.lo, b0), sm = Math.min(a.hi - a.lo, b1 - b0); if (ov < 0.5 * sm || ov <= 0.002) { ok = false; break; } }
          k++;
        }
        if (ok && sep && A.long && B.long && (A.struct === B.struct || A.trim || B.trim)) cands.push({ A, B, ...sep });
      }
    }
    // a repeated spacing (slats, boards, palings, bars) is the design; so is a gap with something in it
    const per = new Map(); for (const c of cands) for (const P of [c.A, c.B]) (per.get(P) || per.set(P, []).get(P)).push(c);
    for (const c of cands) {
      const pattern = [c.A, c.B].some(P => per.get(P).some(o => o !== c && Math.abs(Math.abs(o.n[0] * c.n[0] + o.n[1] * c.n[1] + o.n[2] * c.n[2]) - 1) < 1e-3 && Math.abs(o.g - c.g) < 0.004));
      if (pattern) continue;
      // the middle of the gap, and is anything else there
      const ca = (c.A.bb[0] + c.A.bb[3]) / 2, cb = (c.A.bb[1] + c.A.bb[4]) / 2, cc = (c.A.bb[2] + c.A.bb[5]) / 2, dd = c.n[0] * ca + c.n[1] * cb + c.n[2] * cc;
      const mid = [ca + c.n[0] * (c.at - dd), cb + c.n[1] * (c.at - dd), cc + c.n[2] * (c.at - dd)];
      // (the middle of the faces' shared patch: clamp to both boxes' overlap on the other axes)
      for (let a = 0; a < 3; a++) { if (Math.abs(c.n[a]) > 0.99) continue; const lo = Math.max(c.A.bb[a], c.B.bb[a]), hi = Math.min(c.A.bb[a + 3], c.B.bb[a + 3]); mid[a] = (lo + hi) / 2; }
      let filled = false;
      for (const j of G.near([mid[0], mid[1], mid[2], mid[0], mid[1], mid[2]])) { const P = L[j]; if (P === c.A || P === c.B) continue; const b = P.bb; if (mid[0] > b[0] - 0.002 && mid[0] < b[3] + 0.002 && mid[1] > b[1] - 0.002 && mid[1] < b[4] + 0.002 && mid[2] > b[2] - 0.002 && mid[2] < b[5] + 0.002) { filled = true; break; } }
      if (filled) continue;
      add('gap', c.A, c.B, mid, c.g, { box: [0, 1, 2].map(a => Math.min(c.A.bb[a], c.B.bb[a])).concat([0, 1, 2].map(a => Math.max(c.A.bb[a + 3], c.B.bb[a + 3]))).map(v => +v.toFixed(3)) });
    }
  }
  const sameHue = (a, b) => { const A = [(a >> 16) & 255, (a >> 8) & 255, a & 255], B = [(b >> 16) & 255, (b >> 8) & 255, b & 255], la = Math.hypot(...A) || 1, lb = Math.hypot(...B) || 1;
    return Math.max(...A.map((v, i) => Math.abs(v / la - B[i] / lb))) < 0.03; };
  // a face nobody can see: flat on the floor facing down, or covered by something solid right in front of it
  const hiddenFace = (at, q, A, B) => {
    if (q[1] < -0.9 && at[1] < 0.004) return true;
    const p = [at[0] + q[0] * 0.002, at[1] + q[1] * 0.002, at[2] + q[2] * 0.002];
    for (const j of G.near([p[0], p[1], p[2], p[0], p[1], p[2]])) { const C = L[j]; if (C === A || C === B) continue; const b = C.bb; if (p[0] < b[0] - 0.004 || p[0] > b[3] + 0.004 || p[1] < b[1] - 0.004 || p[1] > b[4] + 0.004 || p[2] < b[2] - 0.004 || p[2] > b[5] + 0.004) continue;
      if (C.convex && sd(C, p[0], p[1], p[2]) < 0) return true;
      if (C.flat && C.planes.length && Math.abs(C.planes[0][0] * p[0] + C.planes[0][1] * p[1] + C.planes[0][2] * p[2] - C.planes[0][3]) < 0.004) return true; }
    return false;
  };
  // Z-FIGHTING: faces of two pieces in one plane, facing the same way, overlapping, different colours or materials
  {
    const faceTris = (P, q) => { const out = []; const t = P.tri; for (let i = 0; i < t.length; i += 9) { const ux = t[i + 3] - t[i], uy = t[i + 4] - t[i + 1], uz = t[i + 5] - t[i + 2], wx = t[i + 6] - t[i], wy = t[i + 7] - t[i + 1], wz = t[i + 8] - t[i + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) continue; if ((nx * q[0] + ny * q[1] + nz * q[2]) / l < 0.9999) continue; if (Math.abs(q[0] * t[i] + q[1] * t[i + 1] + q[2] * t[i + 2] - q[3]) > TOL.zf * 2) continue; out.push(i); } return out; };
    const basis = (q) => { const a = Math.abs(q[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [q[1] * a[2] - q[2] * a[1], q[2] * a[0] - q[0] * a[2], q[0] * a[1] - q[1] * a[0]]; const l = Math.hypot(...u); u = u.map(x => x / l); const v = [q[1] * u[2] - q[2] * u[1], q[2] * u[0] - q[0] * u[2], q[0] * u[1] - q[1] * u[0]]; return [u, v]; };
    const clip = (poly, a, b) => { const out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], r = poly[(i + 1) % poly.length], cr = (s) => (b[0] - a[0]) * (s[1] - a[1]) - (b[1] - a[1]) * (s[0] - a[0]), cp = cr(p), cq = cr(r); if (cp >= 0) out.push(p); if ((cp >= 0) !== (cq >= 0)) { const t = cp / (cp - cq); out.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]); } } return out; };
    const hAt = (P, i, u, v, q, cx, cy) => { const t = P.tri, ux = t[i + 3] - t[i], uy = t[i + 4] - t[i + 1], uz = t[i + 5] - t[i + 2], wx = t[i + 6] - t[i], wy = t[i + 7] - t[i + 1], wz = t[i + 8] - t[i + 2];      // (how far along q the triangle's own plane is, over the point (cx, cy) of the u, v plane)
      const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], d = n[0] * t[i] + n[1] * t[i + 1] + n[2] * t[i + 2], dot = (a) => n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
      return (d - cx * dot(u) - cy * dot(v)) / dot(q); };
    const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
    const tri2 = (P, i, u, v) => { const t = P.tri, pts = [0, 3, 6].map(o => [t[i + o] * u[0] + t[i + o + 1] * u[1] + t[i + o + 2] * u[2], t[i + o] * v[0] + t[i + o + 1] * v[1] + t[i + o + 2] * v[2]]); return area(pts) < 0 ? pts.reverse() : pts; };
    for (let i = 0; i < L.length; i++) {
      const A = L[i];
      for (const j of G.near(A.bb, TOL.zf)) {
        if (j <= i) continue; const B = L[j]; if (!bbOv(A.bb, B.bb, TOL.zf)) continue;
        if (A.c === B.c && A.mat === B.mat) continue; if (A.po !== B.po) continue;
        if (A.fr[0] === B.fr[0] && A.k.key === B.k.key) continue;
        if (A.mat === B.mat && sameHue(A.c, B.c)) continue;      // (one colour, only the baked shading differs: no flicker to see)      // (one line's pieces: one colour, only the baked shading differs)
        for (const qa of A.planes) for (const qb of B.planes) {
          if (qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] < 0.9999 || Math.abs(qa[3] - qb[3]) > TOL.zf || Math.min(qa[4], qb[4]) < TOL.zfArea) continue;
          const [u, v] = basis(qa), ta = faceTris(A, qa), tb = faceTris(B, qb); let s = 0, at = null;
          for (const x of ta) { const pa = tri2(A, x, u, v); for (const y of tb) { let poly = tri2(B, y, u, v); for (let e = 0; e < 3 && poly.length; e++) poly = clip(poly, pa[e], pa[(e + 1) % 3]); if (poly.length > 2) { const ar = area(poly); if (ar > 1e-7) { const cx = poly.reduce((m, p) => m + p[0], 0) / poly.length, cy = poly.reduce((m, p) => m + p[1], 0) / poly.length;
            if (Math.abs(hAt(A, x, u, v, qa, cx, cy) - hAt(B, y, u, v, qa, cx, cy)) > TOL.zf) continue;
            s += ar; if (!at) at = [0, 1, 2].map(k => u[k] * cx + v[k] * cy + qa[k] * qa[3]); } } } }      // (only where the two faces really meet: nearly level planes far from the origin can match offsets yet sit centimetres apart, e.g. a gently bumpy lawn)
          if (s > TOL.zfArea && !hiddenFace(at, qa, A, B)) add('zfight', A, B, at, s);
        }
      }
    }
    // BURIED: a flat piece lying a few millimetres on a floor that's pulled towards the eye (polygonOffset, kit.floor): the
    // pull is about a pixel's depth, more than the gap from a few metres off, so the floor's drawn over it (a disabled
    // bay's blue paint was only there looking straight down). Hidden from d metres when the gap < ~0.0015 * d
    for (let i = 0; i < L.length; i++) {
      const F = L[i]; if (!F.po || F.tr) continue;
      for (const j of G.near(F.bb, TOL.bury)) {
        const D = L[j]; if (D === F || D.po || D.tr || !bbOv(F.bb, D.bb, TOL.bury)) continue;
        for (const qf of F.planes) for (const qd of D.planes) {
          const h = qd[3] - qf[3]; if (qd[1] < -0.9 || qf[0] * qd[0] + qf[1] * qd[1] + qf[2] * qd[2] < 0.9999 || h < TOL.zf || h > TOL.bury || Math.min(qf[4], qd[4]) < TOL.zfArea) continue;
          const [u, v] = basis(qf), tf = faceTris(F, qf), td = faceTris(D, qd); let s = 0, at = null, hmin = Infinity;
          for (const x of td) { const pd = tri2(D, x, u, v); for (const y of tf) { let poly = tri2(F, y, u, v); for (let e = 0; e < 3 && poly.length; e++) poly = clip(poly, pd[e], pd[(e + 1) % 3]); if (poly.length > 2) { const ar = area(poly); if (ar > 1e-7) { const cx = poly.reduce((m, p) => m + p[0], 0) / poly.length, cy = poly.reduce((m, p) => m + p[1], 0) / poly.length;
            const hh = hAt(D, x, u, v, qf, cx, cy) - hAt(F, y, u, v, qf, cx, cy); if (hh < TOL.zf || hh > TOL.bury) continue;      // (level with it, it's under the floor from everywhere: no flicker)
            s += ar; hmin = Math.min(hmin, hh); if (!at) at = [0, 1, 2].map(k => u[k] * cx + v[k] * cy + qf[k] * (qf[3] + hh)); } } } }
          if (s > TOL.zfArea * 5 && !hiddenFace(at, qd, D, F)) add('buried', D, F, at, s, { note: `lies ${(Math.max(0, hmin) * 1000).toFixed(1)}mm on a floor pulled forward (polygonOffset): the floor's drawn over it from ${(Math.max(0, hmin) / 0.0015).toFixed(1)}m away` });
        }
      }
    }
  }
  // INDOOR GRASS: a tuft of long grass standing under a ceiling (grass coming up through a building's floor). A ceiling:
  // a flat piece (or a thin slab) at least 60cm each way and 0.8m2, 1.9-8m over the tuft's foot, right over it and 15cm round
  { const ceil = L.filter(P => { const th = P.thin, dx = P.bb[3] - P.bb[0], dz = P.bb[5] - P.bb[2]; const n = th ? th.n : P.flat ? P.planes[0] : null; return n && Math.abs(n[1]) > 0.9 && (!th || th.t <= 0.6) && Math.min(dx, dz) >= 0.6 && dx * dz >= 0.8; });
    const over = (C, x, z) => { const t = C.tri; for (let i = 0; i < t.length; i += 9) {      // (a face of it right over the point, not just its box)
      const ax = t[i], az = t[i + 2], bx = t[i + 3], bz = t[i + 5], cx = t[i + 6], cz = t[i + 8], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue;
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (l1 >= 0 && l2 >= 0 && l1 + l2 <= 1) return true; } return false; };
    const done = new Set();
    for (const T of TUFTS) { const b = T.bb, x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2, key = x.toFixed(2) + ',' + z.toFixed(2); if (done.has(key)) continue;
      for (const j of G.near([x, b[1] + 1.9, z, x, b[1] + 8, z])) { const C = L[j]; if (ceil.indexOf(C) < 0) continue; const c = C.bb;
        if (x < c[0] || x > c[3] || z < c[2] || z > c[5] || c[1] < b[1] + 1.9 || c[1] > b[1] + 8 || ![[0, 0], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]].every(([u, w]) => over(C, x + u, z + w))) continue;
        done.add(key); const k = objKey(T.fr);
        problems.push({ type: 'grass', what: 'indoors', a: { name: k.name, where: k.where, piece: short(T.fr[0] || '') }, b: { name: C.k.name, where: C.k.where, piece: short(C.fr[0] || '') }, at: [+x.toFixed(3), +b[1].toFixed(3), +z.toFixed(3)], size: +(b[4] - b[1]).toFixed(4), n: 1, box: b.map(v => +v.toFixed(3)) });
        break; } } }
  // JITTER: loose things (food, drinks) still moving after 3s on their own, or come to rest inside the level
  if (jitter) {
    for (const m of jitter.moving || []) problems.push({ type: 'jitter', a: { name: m.name, where: 'item ' + m.name, piece: '' }, b: null, at: m.at, size: m.path, n: 1, turn: m.turn, box: [m.at[0] - 0.1, m.at[1] - 0.1, m.at[2] - 0.1, m.at[0] + 0.1, m.at[1] + 0.1, m.at[2] + 0.1] });
    for (const it of jitter.rest || []) {
      const [x, y, z] = it.at;
      for (const j of G.near([x, y, z, x, y, z])) { const P = L[j]; if (!P.convex) continue; const b = P.bb; if (x < b[0] || x > b[3] || y < b[1] || y > b[4] || z < b[2] || z > b[5]) continue;
        const s = sd(P, x, y, z); if (s < -Math.max(0.02, it.r)) { problems.push({ type: 'jitter', what: 'inside', a: { name: it.name, where: 'item ' + it.name, piece: '' }, b: { name: P.k.name, where: P.k.where, piece: short(P.fr[0] || '') }, at: it.at, size: -s, n: 1, box: [x - it.r, y - it.r, z - it.r, x + it.r, y + it.r, z + it.r] }); break; } }
    }
  }
  // how visible each one is: its size over the distance from the nearest place someone's eyes can be
  { const E = d.eyes || [], cell = 2, eg = new Map(); for (let i = 0; i < E.length; i += 3) { const k = Math.floor(E[i] / cell) * 100003 + Math.floor(E[i + 2] / cell); (eg.get(k) || eg.set(k, []).get(k)).push(i); }
    for (const p of problems) { let best = Infinity; const cx = Math.floor(p.at[0] / cell), cz = Math.floor(p.at[2] / cell);
      for (let r = 0; r <= 12 && best > (r - 1) * cell; r++) for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) { if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) !== r) continue; for (const i of eg.get(x * 100003 + z) || []) { const dd = Math.hypot(E[i] - p.at[0], E[i + 1] - p.at[1], E[i + 2] - p.at[2]); if (dd < best) best = dd; } }
      p.dist = isFinite(best) ? +best.toFixed(2) : null; const sz = p.type === 'zfight' || p.type === 'buried' ? Math.sqrt(p.size) : p.size; p.seen = E.length ? sz / Math.max(0.5, best) >= TOL.seen : true; } }
  return { problems, pieces: L.length, objects: new Set(L.map(P => P.obj)).size, L };
}
