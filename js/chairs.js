// THE OYSTERFLEET'S CHAIRS AND STOOLS, from the owner's photos of the real pub: honey-pine farmhouse kitchen chairs
// (turned legs splayed out, ring-turned H stretchers, a dished saddle seat, turned spindles or a pierced fiddle splat
// under a wide steam-bent top rail, some with arms, some with the low horseshoe back), a few dark oak wheel-backs, and
// the square leather-topped bar stools. Shapes only (surface.js says what they're made of): foods.js makes the chair
// you pick up of these, levels/dormant.js puts the same ones round the tables, prophunt.js the stool.
// Each has a far-away version too (geo.userData.distant: a fifth of the corners; dormant.js and kit.js swap it in).
import * as THREE from './levels/three.js';
import { sp, bev, turned, mergeTagged, OAKW as WOOD, LEATHER, METAL } from './levels/surface.js';
import { whole } from './levels/standin.js';

// ---------------------------------------------------------------- shapes by a rule
// a sheet of nu x nv squares, each corner put where f(u, v) says (u, v: 0..1)
export const grid = (nu, nv, f) => { const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const q = f((i % (nu + 1)) / nu, Math.floor(i / (nu + 1)) / nv); p.setXYZ(i, q[0], q[1], q[2]); }
  g.computeVertexNormals(); return g; };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();
// a closed shape the right way out: turned inside out if it came out backwards
export const outward = (g) => { if (g.isStandIn) return g; const p = g.attributes.position, ix = g.index; let vol = 0;
  const at = (i) => ix ? ix.getX(i) : i, n = ix ? ix.count : p.count;
  for (let i = 0; i < n; i += 3) { _a.fromBufferAttribute(p, at(i)); _b.fromBufferAttribute(p, at(i + 1)); _c.fromBufferAttribute(p, at(i + 2)); vol += _a.dot(_b.cross(_c)); }
  if (vol < 0) { for (let i = 0; i < n; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, t); } g.computeVertexNormals(); } return g; };
// (the two edges of a sheet rolled into a tube share their corners: one shine across the join, not a seam)
const sealV = (g, nu, nv) => { if (g.isStandIn) return g; const N = g.attributes.normal; for (let i = 0; i <= nu; i++) { const a = i, b = nv * (nu + 1) + i; _n.fromBufferAttribute(N, a).add(_a.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, _n.x, _n.y, _n.z); N.setXYZ(b, _n.x, _n.y, _n.z); } return g; };
// a section (round, or a rounded board: [[side, up], ...]) run along a path: f(u) = [x, y, z, size], its ends closed to a
// point over the last little bit. up: which way the section's "up" goes
export const sweep = (f, prof, nu, { up = [0, 1, 0], close = true } = {}) => {
  const nv = prof.length, U = new THREE.Vector3(...up), T = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), rows = [];
  const us = close ? [0, 0.001, ...Array.from({ length: nu - 1 }, (_, i) => (i + 1) / nu), 0.999, 1] : Array.from({ length: nu + 1 }, (_, i) => i / nu);
  for (const u of us) { const e = 0.004, p = f(u), a = f(Math.max(0, u - e)), b = f(Math.min(1, u + e)); T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); S.crossVectors(T, U).normalize(); V.crossVectors(S, T);
    const s = (p[3] ?? 1) * (close && (u === 0 || u === 1) ? 0.55 : 1), push = close && u === 0 ? -0.35 : close && u === 1 ? 0.35 : 0, w = Math.abs(prof[0][0]);
    rows.push({ p: [p[0] + T.x * push * w, p[1] + T.y * push * w, p[2] + T.z * push * w], s, S: S.clone(), V: V.clone() }); }
  const M = us.length - 1, g = grid(M, nv, (u, v) => { const r = rows[Math.round(u * M)], q = prof[Math.round(v * nv) % nv]; return [r.p[0] + (r.S.x * q[0] + r.V.x * q[1]) * r.s, r.p[1] + (r.S.y * q[0] + r.V.y * q[1]) * r.s, r.p[2] + (r.S.z * q[0] + r.V.z * q[1]) * r.s]; });
  return sealV(outward(g), M, nv); };
export const round = (r, n = 6) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
// (a board w thick and h tall, its edges rounded)
export const board = (w, h, r = Math.min(w, h) * 0.45, n = 2) => { const o = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n * 90) * Math.PI / 180; o.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]); } return o; };
// a seat or a cushion: a turned section [[how far out 0..1, y], ...] with a squared-off outline w x d (n: how square)
export const pad = (w, d, prof, { n = 4, seg = 24, shape = null } = {}) => { const g = turned(prof, seg), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-3) continue;
    const cx = x / r, cz = z / r, s = r / Math.pow(Math.pow(Math.abs(cx), n) + Math.pow(Math.abs(cz), n), 1 / n); let q = [cx * s * w / 2, y, cz * s * d / 2]; if (shape) q = shape(...q, r); p.setXYZ(i, q[0], q[1], q[2]); }
  g.computeVertexNormals(); return g; };
const Y = new THREE.Vector3(0, 1, 0), XX = new THREE.Vector3(1, 0, 0), ZZ = new THREE.Vector3(0, 0, 1);

// ---------------------------------------------------------------- the chairs (stood on y = -0.3, facing -z: the item's a ball 0.3 across for physics)
const PINE = [0xc88242, 0xbe783a, 0xd08d4a], OAKD = 0x4e2b19;
export const CHAIRS = 6;      // 0 spindles, 1 fiddle splat, 2 a carver with arms, 3 the low horseshoe back, 4 dark wheel-back, 5 a dark captain's chair (a model: newitems.js)
// turned sections: the ring-and-vase legs, the stretchers swelling to a double ring, the baluster spindles
const LEG = [[0.014, 0], [0.0175, 0.02], [0.021, 0.1], [0.0175, 0.15], [0.0245, 0.165], [0.019, 0.182], [0.0265, 0.235], [0.0255, 0.31], [0.018, 0.345], [0.0245, 0.36], [0.02, 0.38], [0.017, 0.445]];
const STR = [[0.0085, -0.17], [0.0125, -0.09], [0.0165, -0.022], [0.0125, -0.014], [0.0165, 0], [0.0125, 0.014], [0.0165, 0.022], [0.0125, 0.09], [0.0085, 0.17]];
const SPIN = [[0.0085, 0], [0.0095, 0.07], [0.0135, 0.1], [0.0095, 0.112], [0.0145, 0.16], [0.012, 0.235], [0.0085, 0.275], [0.0125, 0.29], [0.0085, 0.305], [0.0075, 0.4]];
const STILE = [[0.0135, 0], [0.016, 0.06], [0.02, 0.1], [0.0145, 0.114], [0.0215, 0.17], [0.018, 0.25], [0.0135, 0.285], [0.0195, 0.3], [0.014, 0.318], [0.0125, 0.41]];
const thin = (P, n) => { const o = [P[0]]; for (let i = 1; i <= n; i++) o.push(P[Math.round(i * (P.length - 1) / n)]); return o; };
const made = [];

function build(v, far) {
  const L = [], C = v === 4 ? OAKD : PINE[v % 3], D = new THREE.Color(C).multiplyScalar(v === 4 ? 0.8 : 0.86).getHex(), gl = v === 4 ? 0.5 : 0.46, y0 = -0.3, arms = v === 2, S = y0 + 0.455;
  const W = (g, pos = [0, 0, 0], rot = [0, 0, 0], col = C, grain = Y) => L.push(sp(g, col, WOOD, pos, rot, { gloss: gl, grain }));
  const T = (P, seg, n) => far ? turned(thin(P, n), 4) : turned(P, seg), sw = arms ? 0.47 : 0.43, sd = arms ? 0.44 : 0.42;
  // the seat: a thick dished board, the front corners rounded off, narrower to the back, its underside chamfered away
  W(pad(sw, sd, far ? [[0, -0.02], [0.9, -0.02], [1, 0.006], [0.9, 0.02], [0, 0.016]] : [[0, -0.02], [0.8, -0.02], [0.95, -0.008], [1, 0.006], [0.985, 0.017], [0.9, 0.021], [0.72, 0.017], [0.4, 0.01], [0, 0.011]], { n: 3.4, seg: far ? 10 : 22,
    shape: (x, y, z, r) => { const b = Math.max(0, z / (sd / 2)); return [x * (1 - 0.16 * b * b), y + (y > 0 && r < 0.9 ? 0.004 * Math.max(0, 1 - Math.abs(x) / 0.05) * (z < 0 ? 1 : 0) : 0), z]; } }), [0, S, -0.005], [0, 0, 0], C, XX);
  // four legs, splayed
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = T(LEG, 8, 4); g.translate(0, -0.445, 0); W(g, [sx * (sw / 2 - 0.065), S - 0.01, sz * (sd / 2 - 0.07)], [-sz * (sz > 0 ? 0.15 : 0.1), 0, sx * 0.11]); }
  // the H stretcher
  const lx = sw / 2 - 0.035, sy = y0 + 0.19;
  for (const sx of [-1, 1]) { const g = T(STR, 6, 2); g.scale(1, (sd - 0.07) / 0.34, 1); W(g, [sx * (lx + 0.004), sy, 0.006], [Math.PI / 2, 0, 0], C, Y); }
  { const g = T(STR, 6, 2); g.scale(1, lx * 2 / 0.34, 1); W(g, [0, sy, 0.006], [0, 0, Math.PI / 2], C, Y); }
  const LEAN = 0.17;      // (how far the back leans)
  const zAt = (h) => sd / 2 - 0.045 + Math.sin(LEAN) * h, bow = (x) => 0.55 * x * x;      // (the back's own curve, round the sitter)
  if (v <= 2) {
    // the wide steam-bent top rail, its ends rounded and dropping a little
    const hw = arms ? 0.225 : 0.212, top = 0.44; W(sweep((u) => { const x = (u - 0.5) * 2 * hw; return [x, S + 0.01 + top + 0.018 * (1 - (x / hw) ** 2), zAt(top) + 0.032 - 0.028 - bow(x) + 0.012, 1 - 0.22 * Math.abs(x / hw) ** 4]; }, board(0.021, 0.1, 0.009, far ? 1 : 2), far ? 4 : 12, { up: [0, Math.cos(LEAN), Math.sin(LEAN)] }), [0, 0, 0], [0, 0, 0], C, XX);
    const up = (P, x, seg, n) => W(T(P, seg, n), [x, S + 0.01, zAt(0) - bow(x) * 0.6], [LEAN, 0, -x * 0.22], C, Y);
    if (arms) { for (const sx of [-1, 1]) { W(sweep((u) => [sx * (0.175 + 0.03 * u), S + u * 0.42, zAt(u * 0.42) - 0.012 * Math.sin(u * Math.PI) - bow(0.19) * 0.7, 1 - 0.15 * u], board(0.03, 0.036, 0.011, far ? 1 : 2), far ? 2 : 6, { up: [0, 0, 1] }));      // flat swept stiles
      // the arm: bowed out and forward from the stile, its end rounded down over a turned post
      W(sweep((u) => [sx * (0.195 + 0.055 * Math.sin(Math.min(1, u * 1.25) * Math.PI / 2)), S + 0.235 - 0.02 * u + (u > 0.85 ? -0.012 * (u - 0.85) / 0.15 : 0), zAt(0.235) - 0.03 - u * 0.33, 0.8 + 0.45 * Math.sin(u * Math.PI * 0.85)], board(0.042, 0.024, 0.01, far ? 1 : 2), far ? 3 : 9), [0, 0, 0], [0, 0, 0], C, ZZ);
      const g = T(thin(SPIN, 7), 7, 3); g.scale(1.25, 0.235 / 0.4, 1.25); W(g, [sx * 0.212, S, -0.1], [0, 0, -sx * 0.12]); }
    } else for (const sx of [-1, 1]) up(STILE, sx * 0.172, 8, 4);
    if (v === 1) {      // the fiddle splat: a shaped board pierced with scrolls
      const s = new THREE.Shape(); s.moveTo(-0.03, 0); s.bezierCurveTo(-0.026, 0.05, -0.062, 0.07, -0.058, 0.115); s.bezierCurveTo(-0.055, 0.15, -0.034, 0.155, -0.036, 0.18); s.bezierCurveTo(-0.038, 0.205, -0.066, 0.215, -0.062, 0.265); s.bezierCurveTo(-0.058, 0.305, -0.035, 0.31, -0.04, 0.345); s.bezierCurveTo(-0.043, 0.375, -0.05, 0.39, -0.048, 0.41);
      s.lineTo(0.048, 0.41); s.bezierCurveTo(0.05, 0.39, 0.043, 0.375, 0.04, 0.345); s.bezierCurveTo(0.035, 0.31, 0.058, 0.305, 0.062, 0.265); s.bezierCurveTo(0.066, 0.215, 0.038, 0.205, 0.036, 0.18); s.bezierCurveTo(0.034, 0.155, 0.055, 0.15, 0.058, 0.115); s.bezierCurveTo(0.062, 0.07, 0.026, 0.05, 0.03, 0); s.lineTo(-0.03, 0);
      if (!far) { for (const e of [-1, 1]) { const h = new THREE.Path(); h.moveTo(e * 0.008, 0.09); h.quadraticCurveTo(e * 0.046, 0.085, e * 0.042, 0.118); h.quadraticCurveTo(e * 0.03, 0.15, e * 0.01, 0.142); h.quadraticCurveTo(e * 0.022, 0.115, e * 0.008, 0.09); s.holes.push(h);
        const q = new THREE.Path(); q.moveTo(e * 0.009, 0.212); q.quadraticCurveTo(e * 0.05, 0.222, e * 0.046, 0.262); q.quadraticCurveTo(e * 0.034, 0.3, e * 0.009, 0.292); q.quadraticCurveTo(e * 0.026, 0.25, e * 0.009, 0.212); s.holes.push(q); }
      { const c = new THREE.Path(); c.absarc(0, 0.348, 0.014, 0, Math.PI * 2, false); s.holes.push(c); } }
      const g = new THREE.ExtrudeGeometry(s, far ? { depth: 0.012, bevelEnabled: false, curveSegments: 2 } : { depth: 0.008, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.0025, bevelSegments: 1, curveSegments: 5 }); g.deleteAttribute('uv'); g.translate(0, 0, -0.004);
      W(g, [0, S + 0.01, zAt(0)], [LEAN, 0, 0], D); for (const x of [-0.113, 0.113]) up(SPIN, x, 6, 3);
    } else for (const x of arms ? [-0.105, -0.035, 0.035, 0.105] : [-0.103, -0.0345, 0.0345, 0.103]) up(SPIN, x, 6, 3);
  } else if (v === 3) {
    // the low horseshoe back: one thick bent rail from arm to arm, fat spindles under it
    const R = 0.222, top = 0.33, at = (a) => [Math.sin(a) * R, Math.cos(a) * R * 0.86 - 0.005];
    W(sweep((u) => { const a = (u - 0.5) * 3.5, [x, z] = at(a), b = Math.cos(a) * 0.5 + 0.5; return [x, S + top + 0.085 * b * b, z + 0.055 * b, 0.9 + 0.5 * b]; }, board(0.03, 0.05, 0.013, far ? 1 : 2), far ? 7 : 18), [0, 0, 0], [0, 0, 0], C, XX);
    for (const a of far ? [-1.5, -0.55, 0.55, 1.5] : [-1.5, -1.0, -0.55, -0.18, 0.18, 0.55, 1.0, 1.5]) { const [x, z] = at(a), b = Math.cos(a) * 0.5 + 0.5, h = top - 0.01 + 0.07 * b * b, g = T(SPIN, 6, 3); g.scale(1.15, h / 0.4, 1.15); W(g, [x * 0.86, S + 0.008, z * 0.86], [0.16 * Math.cos(a) + 0.02, 0, -Math.sin(a) * 0.12]); }
  } else {
    // the wheel-back: one bent bow from seat to seat, straight sticks, the pierced wheel in its splat
    const B = (u) => { const a = (u - 0.5) * Math.PI * 1.12, x = Math.sin(a) * 0.19 * (1 + 0.06 * Math.cos(a)), h = Math.max(0, 0.5 * (Math.cos(a) * 0.9 + 0.1) ** 0.62 || 0); return [x, S + h, zAt(h) - bow(x) * 0.8]; };
    W(sweep((u) => { const q = B(u); return u < 0.06 || u > 0.94 ? [Math.sign(q[0]) * 0.172, S + Math.min(u, 1 - u) * 1.5, zAt(0.0) - 0.012] : q; }, board(0.022, 0.02, 0.009, far ? 1 : 2), far ? 10 : 24, { up: [0, 0, 1] }), [0, 0, 0], [0, 0, 0], C, Y);
    for (const x of far ? [-0.1, 0.1] : [-0.14, -0.105, -0.072, 0.072, 0.105, 0.14]) { const h = 0.5 * (Math.cos(Math.asin(Math.min(1, Math.abs(x) / 0.195))) * 0.9 + 0.1) ** 0.62, g = new THREE.CylinderGeometry(0.0048, 0.006, h, far ? 3 : 5); g.translate(0, h / 2, 0); W(g, [x * 0.86, S + 0.005, zAt(0) - bow(x) * 0.5], [LEAN, 0, -x * 0.28]); }
    const s = new THREE.Shape(), wy = 0.27; s.moveTo(-0.024, 0); s.bezierCurveTo(-0.022, 0.08, -0.034, 0.12, -0.03, 0.18); s.bezierCurveTo(-0.032, 0.21, -0.05, 0.225, -0.05, wy); s.bezierCurveTo(-0.05, 0.315, -0.03, 0.33, -0.028, 0.36); s.lineTo(-0.034, 0.485); s.lineTo(0.034, 0.485); s.lineTo(0.028, 0.36); s.bezierCurveTo(0.03, 0.33, 0.05, 0.315, 0.05, wy); s.bezierCurveTo(0.05, 0.225, 0.032, 0.21, 0.03, 0.18); s.bezierCurveTo(0.034, 0.12, 0.022, 0.08, 0.024, 0); s.lineTo(-0.024, 0);
    if (!far) for (let i = 0; i < 6; i++) { const a0 = i / 6 * Math.PI * 2 + 0.17, a1 = (i + 1) / 6 * Math.PI * 2 - 0.17, h = new THREE.Path(); h.moveTo(Math.cos(a0 + 0.1) * 0.012, wy + Math.sin(a0 + 0.1) * 0.012); h.absarc(0, wy, 0.039, a0, a1, false); h.lineTo(Math.cos(a1 - 0.1) * 0.012, wy + Math.sin(a1 - 0.1) * 0.012); s.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(s, far ? { depth: 0.012, bevelEnabled: false, curveSegments: 2 } : { depth: 0.006, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.0025, bevelSegments: 1, curveSegments: 5 }); g.deleteAttribute('uv'); g.translate(0, 0, -0.003); W(g, [0, S + 0.005, zAt(0) + 0.002], [LEAN, 0, 0], D);
  }
  return mergeTagged(L);
}
export const chairGeo = whole((v) => { v = ((v % CHAIRS) + CHAIRS) % CHAIRS; if (v === 5) v = 2; if (made[v]) return made[v]; const g = build(v, false); g.userData.distant = build(v, true); g.userData.keepCPU = g.userData.distant.userData.keepCPU = true; return (made[v] = g); });

// ---------------------------------------------------------------- the square bar stool (its foot at y = 0)
// a deep box seat in leather (burgundy or cream) buttoned on top and piped round both edges, on four square dark legs,
// a brass kick plate on the front stretcher where the boots go
const stools = [], HIDE = [0xa0464f, 0xe6d6b4, 0xc08a45];
export const stoolGeo = whole((v = 0) => {
  v = v % 3 || 0; if (stools[v]) return stools[v];
  const make = (far) => { const L = [], C = HIDE[v], D = new THREE.Color(C).multiplyScalar(0.72).getHex(), K = 0x3a1f14, P = (g, c, kd, gloss, pos, rot = [0, 0, 0], grain = null) => L.push(sp(g, c, kd, pos, rot, { gloss, grain }));
    const N = far ? 4 : 14, H2 = 0.18, TY = 0.775, B = [[-0.075, -0.075], [0.075, -0.075], [-0.075, 0.075], [0.075, 0.075]];
    P(grid(N, N, (u, t) => { const x = (u - 0.5) * 2, z = (t - 0.5) * 2, e = Math.max(Math.abs(x), Math.abs(z)), X = x * H2, Z = z * H2; let d = 0; for (const [bx, bz] of B) d = Math.max(d, Math.exp(-((X - bx) ** 2 + (Z - bz) ** 2) / 0.0008));
      const pleat = Math.exp(-(Math.min(Math.abs(Math.abs(X) - 0.075), Math.abs(Math.abs(Z) - 0.075)) ** 2) / 0.00006) * (1 - e * e);
      return [X * (1 - 0.02 * e * e), TY + 0.014 * (1 - x * x) * (1 - z * z) - 0.016 * d - 0.004 * pleat - 0.016 * Math.max(0, (e - 0.86) / 0.14) ** 2, Z * (1 - 0.02 * e * e)]; }), C, LEATHER, 0.62, [0, 0, 0], [0, 0, 0], XX);
    P(bev(0.36, 0.15, 0.36, 0.012, far ? 1 : 2), C, LEATHER, 0.6, [0, TY - 0.088, 0]);      // (the boxed sides)
    if (!far) { for (const [x, z] of B) P(new THREE.SphereGeometry(0.0095, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), D, LEATHER, 0.6, [x, TY - 0.004, z]);
      for (const y of [TY - 0.018, TY - 0.16]) P(sweep((u) => { const a = u * Math.PI * 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), q = 0.181 / Math.pow(Math.pow(Math.abs(c), 14) + Math.pow(Math.abs(s), 14), 1 / 14); return [c * q, y, s * q]; }, round(0.0045, 4), 28, { close: false }), D, LEATHER, 0.55); }
    P(bev(0.33, 0.03, 0.33, 0.004), K, WOOD, 0.4, [0, TY - 0.178, 0], [0, 0, 0], XX);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = bev(0.044, 0.6, 0.044, 0.004), q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) { q.setX(i, q.getX(i) * 0.82); q.setZ(i, q.getZ(i) * 0.82); } g.computeVertexNormals(); P(g, K, WOOD, 0.45, [sx * 0.148, 0.3, sz * 0.148], [-sz * 0.012, 0, sx * 0.012]); }
    for (const [x, z, y, a] of [[0, -0.15, 0.2, 0], [0, 0.15, 0.2, 0], [-0.15, 0, 0.27, 1], [0.15, 0, 0.27, 1]]) P(bev(0.26, 0.034, 0.02, 0.004), K, WOOD, 0.4, [x, y, z], [0, a * Math.PI / 2, 0]);
    if (!far) for (const s of [-1, 1]) P(bev(0.25, 0.005, 0.026, 0.002), 0xc9a24a, METAL, 0.7, [0, 0.219, s * 0.15]);
    return mergeTagged(L); };
  const g = make(false); g.userData.distant = make(true); g.userData.keepCPU = g.userData.distant.userData.keepCPU = true; return (stools[v] = g);
});

// ---------------------------------------------------------------- the tan leather bar chair (its foot at y = 0, facing -z)
// one curved back that wraps round into low wings running down to the seat, buttoned inside in diamonds, plain hide
// outside, the top edge rolled over; a deep sprung seat, piped; four dark raked legs in a hooped foot ring.
// (2: the same made low and wide, a tub chair in chestnut hide, its seat at 0.45)
const BROAD = [1.1, 1.03, 1.05], barChairs = [], TAN = [0xc79c68, 0xc0935e, 0x8a4a34];
export const barChairGeo = whole((v = 0) => {
  v %= 3; if (barChairs[v]) return barChairs[v]; const low = v === 2;
  const make = (far) => { const L = [], C = TAN[v], D = new THREE.Color(C).multiplyScalar(0.74).getHex(), K = 0x38221a, P = (g, c, kd, gloss, pos = [0, 0, 0], rot = [0, 0, 0], grain = null) => L.push(sp(g, c, kd, pos, rot, { gloss, grain }));
    const SEAT = 0.8, RX = low ? 0.235 : 0.262, RZ = low ? 0.215 : 0.23, AM = 1.92, BH = low ? 1 : 0.74;      // (AM: how far round each wing comes, from the middle of the back)
    // how high the back stands at an angle a round from its middle: level across the back, then down in a curve into the wing
    const top = (a) => { const t = Math.min(1, Math.max(0, (Math.abs(a) - 0.74) / 0.6)), s = t * t * (3 - 2 * t); return 0.8 + BH * (0.445 + 0.012 * Math.cos(a * 4.4) - s * 0.285 - Math.max(0, Math.abs(a) - 1.4) * 0.05); };      // (ears at the corners)
    const plan = (a, out, h) => { const n = 3.1, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.pow(Math.pow(Math.abs(s), n) + Math.pow(Math.abs(c), n), 1 / n), k = Math.max(0, h) * (0.25 + 0.75 * Math.max(0, Math.cos(a * 0.75))); return [s * q * (RX + out) * (1 + 0.1 * h * h), c * q * (RZ + out) + k * 0.085]; };
    const BT = []; for (let r = 0; r < 4; r++) for (let c = -2; c <= 2; c++) { const a = (c + (r % 2 ? 0.5 : 0)) * 0.37; if (Math.abs(a) < 0.82) BT.push([a, 0.27 + r * 0.185]); }
    const nu = far ? 10 : 46, IN = far ? 2 : 15, RO = far ? 2 : 5, nv = IN + RO + (far ? 2 : 3), TH = 0.058, y0 = SEAT - 0.07;      // (rows: up the inside, over the roll, down the outside)
    const SW = low ? 1 : 1.1;      // (the real ones at the bar: broad and low in the back)
    P(outward(grid(nu, nv, (u0, v0) => { const u = u0 - 0.05 * Math.sin(u0 * Math.PI * 2), i = Math.round(v0 * nv), a = (u - 0.5) * 2 * AM, end = Math.min(1, (1 - Math.abs(u - 0.5) * 2) / 0.075), full = Math.sqrt(Math.max(0, 1 - (1 - end) ** 2)), th = TH * full, T = top(a) - (1 - full) * 0.03;
      let out, y;
      if (i < IN) { const t = i / IN; y = y0 + (T - y0 - 0.02) * t; out = -th / 2; if (!far) { let d = 0; for (const [ba, bt] of BT) d = Math.max(d, Math.exp(-Math.hypot((a - ba) * 0.23, (t - bt) * 0.45) / 0.02)); const ed = Math.min(1, Math.max(0, (0.92 - Math.abs(a)) / 0.2));
        out += (0.03 * d - 0.016 * Math.min(1, t * 5) * (1 - t ** 6)) * ed; } }
      else if (i <= IN + RO) { const t = (i - IN) / RO * Math.PI; y = T - 0.02 + Math.sin(t) * 0.026 * full; out = -Math.cos(t) * (th / 2 + 0.007 * full); }
      else { const t = 1 - (i - IN - RO) / (nv - IN - RO); y = y0 - 0.03 + (T - 0.02 - y0 + 0.03) * t; out = (TH / 2 - 0.006 * (1 - t) + 0.007 * t ** 8) * full; }
      const [x, z] = plan(a, out, (y - SEAT) / 0.5); return [x, y, z - 0.005]; })), C, LEATHER, 0.55, [0, 0, 0], [0, 0, 0], XX);
    // the seat: deep and domed, its front edge rolled over, piped top and bottom
    const SP = (o) => ({ n: 4.2, seg: far ? 12 : 30, ...o });
    P(pad(0.47 * SW, 0.49 * (low ? 1 : 1.04), far ? [[0, -0.1], [0.96, -0.1], [1, 0], [0.9, 0.04], [0, 0.056]] : [[0, -0.105], [0.93, -0.105], [0.985, -0.095], [1, -0.05], [1, -0.005], [0.985, 0.018], [0.94, 0.035], [0.8, 0.047], [0.45, 0.056], [0, 0.058]], SP({ shape: (x, y, z) => [x, y - (z < -0.17 ? (z + 0.17) * -0.12 : 0), z] })), C, LEATHER, 0.58, [0, SEAT - 0.03, -0.035], [0, 0, 0], XX);
    if (!far) for (const y of [SEAT - 0.022, SEAT - 0.128]) P(sweep((u) => { const a = u * Math.PI * 2 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.pow(Math.pow(Math.abs(c), 4.2) + Math.pow(Math.abs(s), 4.2), 1 / 4.2); return [c * q * 0.236 * SW, y, s * q * 0.246 * (low ? 1 : 1.04) - 0.035]; }, round(0.0045, 4), 30, { close: false }), D, LEATHER, 0.5);
    if (!far) P(sweep((u) => { const a = (u - 0.5) * 2 * AM * 0.94, y = top(a) - 0.034, [x, z] = plan(a, TH / 2 + 0.0055, (y - SEAT) / 0.5); return [x, y, z - 0.005]; }, round(0.0042, 4), 36), D, LEATHER, 0.5);      // (the seam piped all round the outside of the roll)
    const B3 = [], hide = L[0]; if (!far) { for (const [a, t] of BT) { const y = y0 + (top(a) - y0 - 0.02) * t, [x, z] = plan(a, -TH / 2 + 0.01, (y - SEAT) / 0.5); B3.push([x, y, z - 0.006]); P(new THREE.SphereGeometry(0.0095, 7, 5), D, LEATHER, 0.6, [x, y, z - 0.006]); } }
    // (the shade in the folds round each button)
    if (!far) { const q = hide.attributes.position, c = hide.attributes.color; for (let i = 0; i < q.count; i++) { let d = 9; for (const [x, y, z] of B3) d = Math.min(d, Math.hypot(q.getX(i) - x, q.getY(i) - y, q.getZ(i) - z)); const k = 1 - 0.62 * Math.exp(-d / 0.02); if (k < 0.99) c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * 0.97, c.getZ(i) * k * 0.94); } }
    // the frame under it, and the legs: square at the top, tapering, raked out behind
    P(bev(0.4, 0.035, 0.4, 0.006), K, WOOD, 0.4, [0, SEAT - 0.15, -0.03], [0, 0, 0], XX);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const b = sz > 0, g = bev(0.046, 0.655, 0.046, 0.007, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = (0.3275 - q.getY(i)) / 0.655, s = 1 - 0.36 * t; q.setX(i, q.getX(i) * s + sx * 0.045 * t); q.setZ(i, q.getZ(i) * s + sz * (b ? 0.075 * t * t + 0.01 * t : 0.04 * t)); } g.computeVertexNormals(); P(g, K, WOOD, 0.5, [sx * 0.17, 0.3275, b ? 0.14 : -0.2], [0, 0, 0], Y); }
    if (!low) P(sweep((u) => { const a = u * Math.PI * 2 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), 1 / 5); return [c * q * 0.206, 0.29, s * q * 0.2 - 0.02]; }, board(0.02, 0.026, 0.008, far ? 1 : 2), far ? 12 : 32, { close: false }), K, WOOD, 0.5);
    if (!far && !low) P(sweep((u) => { const x = (u - 0.5) * 0.36; return [x, 0.304, -0.222 + 0.05 * Math.max(0, Math.abs(x) / 0.18 - 0.75) ]; }, board(0.022, 0.005, 0.002, 1), 8), 0xc9a24a, METAL, 0.7);      // (the brass strip where the boots go)
    const g = mergeTagged(L); if (low) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); q.setXYZ(i, q.getX(i) * 1.32, y < 0.64 ? y * 0.4 : y < 0.82 ? 0.256 + (y - 0.64) * 1.05 : 0.445 + (y - 0.82) * 0.96, q.getZ(i) * 1.3); } } else g.scale(...BROAD);
    return g; };
  const g = make(false); g.userData.distant = make(true); g.userData.keepCPU = g.userData.distant.userData.keepCPU = true; return (barChairs[v] = g);
});
