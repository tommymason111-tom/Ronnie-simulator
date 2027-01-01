// LEWIS'S HOUSE, PART 6 OF THE REMODEL (docs/remodel/garden.md): the house's inside walls and their painted skins, its
// own floors (boards, tiles, carpet) and the inside of the front door. Same rules as gardenfit.js / gardenfit3.js /
// gardenfit4.js / gardenfit5.js: every part says what it's made of (surface.js) and merges into the level's furniture
// (k.parts), so nothing here adds a shadow caster; the floors stay one mesh each, as before.
//   walls:   paintSkin() (emulsion on plaster: roller laps, the brush cut-in under the ceiling, shading into the
//            corners, scuffs and grubby handprints, a cleaner patch where a picture used to hang), wallEnd() (the
//            rounded corner beads on a wall's free end), hairCrack() (over a door head), pictureHook()
//   floors:  floorSheet() (a floor's own picture on a grid that carries the wear: a walked path, dust along the
//            skirting), boardFloor() (each board its own tone, butt joints and their nails), tileFloor() (each tile
//            its own tone, a cracked one, a replaced one), doorBar() (the strips where one floor meets another)
//   doors:   frontDoorIn() (the front door from the hall: frame and rebates, the leaf with its fielded panels, the
//            fanlight's glazing and bars, the letterbox's brush cowl, the lever and thumb-turn, hinges, the chain)
import * as THREE from './three.js'; import { onReseed } from './standin.js';
import { sp, bev, turned, WOOD, FABRIC, METAL, GLAZE, PAINT } from './surface.js';
import { put, onWall, ring, shade } from './gardenfit.js';
import { recolour, noise2, arris } from './gardenfit5.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), XA = V3(1, 0, 0);
let _sd = 61; onReseed(() => { _sd = 61; }); const rnd = () => (_sd = (_sd * 16807) % 2147483647) / 2147483647;      // (its own dice: the garden's own draws stay in order)
export const reseed6 = (s) => { _sd = s; };
const cutsOf = (lo, hi, st, extra = []) => { const v = new Set([lo, hi]); for (let t = lo + st; t < hi - st * 0.3; t += st) v.add(+t.toFixed(4)); for (const e of extra) if (e > lo + 1e-4 && e < hi - 1e-4) v.add(+e.toFixed(4)); return [...v].sort((p, q) => p - q); };

// ---------------------------------------------------------------------------------------------------- walls
// a painted plaster skin on a wall face: the wall along `axis` with its face at c, a0..a1 along it, y0..y1, facing d
// (+1 / -1 along the other axis), `off` proud of it. holes [[s0, s1, y0, y1]] (doors, windows) are left out.
// ghosts [[s0, s1, y0, y1]]: where a picture used to hang (the paint behind it cleaner and brighter). scuffs
// [[a, y, w, h]]: grey rubs (chair backs, bags, the hoover). prints [[a, y]]: grubby hands (by switches, door edges).
export function paintSkin(k, axis, c, a0, a1, y0, y1, d, { holes = [], ghosts = [], scuffs = [], prints = [], base = 0xefe8dc, seed = 1, off = 0.003, step = 0.12, into = null } = {}) {
  const edges = (i) => holes.concat(ghosts).flatMap(h => [h[i], h[i + 1]]), pads = (list) => list.flatMap(v => [v - 0.004, v + 0.004]);
  const A = cutsOf(a0, a1, step, [...edges(0), ...pads(ghosts.flatMap(g => [g[0], g[1]]))]), Y = cutsOf(y0, y1, step, [y1 - 0.035, y1 - 0.028, 0.16, ...edges(2), ...pads(ghosts.flatMap(g => [g[2], g[3]]))]);
  const n = A.length, pos = [], idx = [], w = c + d * off;
  for (const y of Y) for (const a of A) pos.push(axis === 'x' ? a : w, y, axis === 'x' ? w : a);
  // faces into the room: (+a, +y) turns to the face's normal; flip when that points the other way
  const flip = axis === 'x' ? d < 0 : d > 0;
  for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const am = (A[i] + A[i + 1]) / 2, ym = (Y[j] + Y[j + 1]) / 2; if (holes.some(h => am > h[0] && am < h[1] && ym > h[2] && ym < h[3])) continue;
    const p = j * n + i, q = p + n; if (flip) idx.push(p, q, p + 1, p + 1, q, q + 1); else idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  k.parts.push(sp(g, base, PAINT, [0, 0, 0], [0, 0, 0], { gloss: 0.12, grain: UP }));
  const B = new THREE.Color(base), DIRT = new THREE.Color(0x8a8478), GREY = new THREE.Color(0x9a968e), WHITE = new THREE.Color(0xfbf9f4), q = new THREE.Color();
  recolour(k, (p, col) => {
    const a = axis === 'x' ? p.x : p.z, y = p.y, n1 = noise2(a * 1.7 + seed * 5, y * 0.35 + seed), n2 = noise2(a * 9 + seed, y * 9 + 2);
    col.copy(B).multiplyScalar(0.965 + n1 * 0.045 + (n2 - 0.5) * 0.012 + Math.sin(a * 11.5 + n1 * 2) * 0.004);      // (roller laps: soft vertical bands)
    if (y > y1 - 0.031) col.lerp(WHITE, 0.55);                                                               // (the ceiling's white, cut in with a brush)
    const ce = Math.min(a - a0, a1 - a), cy = y1 - y; col.multiplyScalar(1 - 0.05 * Math.max(0, 1 - ce / 0.3) - 0.04 * Math.max(0, 1 - cy / 0.25) - 0.035 * Math.max(0, 1 - y / 0.3));
    if (y < 0.16) col.lerp(DIRT, 0.12 * (0.5 + n2));                                                         // (the hoover's knocks over the skirting)
    for (const [s0, s1, g0, g1] of ghosts) if (a > s0 - 0.001 && a < s1 + 0.001 && y > g0 - 0.001 && y < g1 + 0.001) col.lerp(q.copy(B).multiplyScalar(1.04), 0.85);
    for (const [sa, sy, sw, sh] of scuffs) { const f = 1 - Math.hypot((a - sa) / (sw / 2), (y - sy) / (sh / 2)); if (f > 0) col.lerp(GREY, Math.min(0.45, f * 0.6) * (0.5 + n2 * 0.7)); }
    for (const [pa, py] of prints) { const f = 1 - Math.hypot((a - pa) / 0.16, (y - py) / 0.22); if (f > 0) col.lerp(DIRT, Math.min(0.16, f * 0.22) * (0.4 + n2 * 0.9)); }
    for (const [h0, h1, hy0, hy1] of holes) if (hy0 < 0.05) for (const e of [h0, h1]) { const f = 1 - Math.hypot((a - e) / 0.12, (y - 1.05) / 0.28); if (f > 0) col.lerp(DIRT, Math.min(0.12, f * 0.18) * (0.4 + n2 * 0.8)); }   // (round a doorway, where hands go)
  });  if (into) into.push(k.parts.pop());      // (into: kept out of the merged parts, for a mesh of its own: gardenfit9 plasterWalls)
}
// the corner beads on a wall's free end (wall along axis at c, t thick, ending at a): two rounded arrises up its height
export function wallEnd(k, axis, c, a, t, h, col = 0xf2ece2) {
  for (const s of [-1, 1]) arris(k, axis === 'x' ? a : c + s * t / 2, axis === 'x' ? c + s * t / 2 : a, 0.1, h - 0.03, col, 0.007);
}
// a hairline settlement crack in the plaster (points [a, y] along the face at c, facing d), with filler gone grey along it
export function hairCrack(k, axis, c, pts, d) {
  for (let i = 1; i < pts.length; i++) { const [a, y] = pts[i - 1], [b, y2] = pts[i], m = (a + b) / 2, L = Math.hypot(b - a, y2 - y), ang = Math.atan2(y2 - y, b - a) * (axis === 'x' ? (d > 0 ? -1 : 1) : (d > 0 ? 1 : -1));
    const P = onWall(k, axis, c, m, d), w = 0.0022 * (1.25 - i / pts.length);
    P(bev(L + 0.002, w, 0.0016, 0.0006), 0x8a857c, PAINT, 0, (y + y2) / 2, -0.0045, [0, 0, ang], { gloss: 0.05 }); }
}
// a brass picture hook with its pin (and nothing on it any more), on the face at c facing d, at a, y
export function pictureHook(k, axis, c, a, y, d) {
  const P = onWall(k, axis, c, a, d);
  P(bev(0.012, 0.022, 0.003, 0.001), 0xc9a24a, METAL, 0, y, -0.0045, [0, 0, 0], { gloss: 0.85 });
  P(ring(0.006, 0.0016, 10, 5, Math.PI), 0xc9a24a, METAL, 0, y - 0.011, -0.009, [Math.PI / 2, 0, Math.PI], { gloss: 0.85 });
  P(new THREE.CylinderGeometry(0.0012, 0.0012, 0.018, 5), 0x8a8a8a, METAL, 0, y + 0.004, -0.008, [0.9, 0, 0], { gloss: 0.7 });
}

// ---------------------------------------------------------------------------------------------------- floors
// a floor's picture laid on a grid (cut at xs / zs too) whose vertex colours carry the wear: colour(x, z, c). The same
// look as kit.js floor() (its picture's repeat, from the same corner) and one mesh, but it can be worn where people walk.
export function floorSheet(k, x0, z0, x1, z1, tex, { y = 0.004, repeat = 1, step = 0.25, xs = [], zs = [], colour = null } = {}) {
  const X = cutsOf(x0, x1, step, xs), Z = cutsOf(z0, z1, step, zs), pos = [], uv = [], col = [], idx = [], C = new THREE.Color(), n = X.length;
  for (const z of Z) for (const x of X) { pos.push(x, y, z); uv.push((x - x0) / repeat, (z1 - z) / repeat); C.setRGB(1, 1, 1); if (colour) colour(x, z, C); col.push(C.r, C.g, C.b); }
  for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < n - 1; i++) { const p = j * n + i, q = p + n; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  k.floorN = (k.floorN || 0) + 1; k.scene.add(m);
  return m;
}
// wear along a walked route: 0..1, highest on the line through pts ([x, z]...) and fading out over r
export function pathWear(pts, r) {
  return (x, z) => { let best = 1e9;
    for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
    return Math.max(0, 1 - best / r); };
}
// dust along the room's walls: 0..1 within e of any of the lines walls ([axis, c, a0, a1])
const wallDust = (walls, e) => (x, z) => { let f = 0; for (const [ax, c, a0, a1] of walls) { const a = ax === 'x' ? x : z, o = ax === 'x' ? z : x; if (a < a0 || a > a1) continue; f = Math.max(f, 1 - Math.abs(o - c) / e); } return Math.max(0, f); };

// floorboards (the boards run along x, `bw` wide from the z1 edge: the picture's own seams) with their own tones, a
// worn path (wear(x, z) 0..1), dust in along the walls; every board's butt joints (staggered), two nails each side
export function boardFloor(k, x0, z0, x1, z1, tex, { y = 0.004, repeat = 1.4, bw = 0.175, wear = () => 0, walls = [], seed = 3 } = {}) {
  const rows = Math.ceil((z1 - z0) / bw - 1e-6), joints = [], zs = [], tone = new Map();
  let s = seed * 977 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < rows; j++) { const ze = z1 - j * bw; zs.push(ze - 0.0035, ze - bw + 0.0035);
    const L = 1.6 + r() * 0.9; let x = x0 + r() * L * 0.9 + 0.25; const list = [];
    while (x < x1 - 0.25) { list.push(x); x += L * (0.75 + r() * 0.5); }
    joints.push(list); }
  const xs = joints.flat().flatMap(x => [x - 0.003, x + 0.003]);
  const dust = wallDust(walls, 0.14), PATINA = new THREE.Color(0.86, 0.8, 0.72);
  const boardTone = (j, b) => { const key = j * 64 + b; if (!tone.has(key)) { let h = Math.sin(key * 12.9898 + seed * 78.233) * 43758.5453; h -= Math.floor(h); tone.set(key, 0.88 + h * 0.2); } return tone.get(key); };
  const m = floorSheet(k, x0, z0, x1, z1, tex, { y, repeat, step: 0.3, xs, zs, colour: (x, z, c) => {
    const j = Math.min(rows - 1, Math.max(0, Math.floor((z1 - z) / bw))), b = joints[j].filter(jx => jx < x).length, n = noise2(x * 2.3 + seed, z * 2.3);
    c.setScalar(boardTone(j, b) * (0.95 + n * 0.08));
    const w = wear(x, z); if (w > 0) c.lerp(PATINA, w * 0.32).multiplyScalar(1 + w * 0.06);
    const d = dust(x, z); if (d > 0) c.multiplyScalar(1 - d * 0.18);
  } }); m.material.userData.shine = 0.55;
  // the butt joints (a dark hairline, a touch sunk) and their nail heads
  const pos = [], nails = [];
  joints.forEach((list, j) => { const zc = z1 - (j + 0.5) * bw;
    for (const x of list) { pos.push([x, zc]); for (const sx of [-1, 1]) for (const sz of [-1, 1]) nails.push([x + sx * 0.022, zc + sz * bw * 0.28]); } });
  for (const [x, zc] of pos) k.parts.push(sp(new THREE.BoxGeometry(0.003, 0.004, bw - 0.008), 0x2a1a0e, WOOD, [x, y - 0.0016, zc], [0, 0, 0], { gloss: 0.1, grain: XA }));
  for (const [x, z] of nails) k.parts.push(sp(new THREE.CylinderGeometry(0.0032, 0.0032, 0.003, 6), 0x2a2622, METAL, [x, y - 0.0012, z], [0, 0, 0], { gloss: 0.3 }));
  return m;
}
// floor tiles (sz square, from x0 and the z1 edge: the picture's own grid): each tile its own tone, one replaced in a
// slightly different batch, one cracked corner to corner; a worn dull path (wear 0..1), grime in along the units
export function tileFloor(k, x0, z0, x1, z1, tex, { y = 0.004, repeat = 0.8, sz = 0.2, wear = () => 0, walls = [], odd = null, cracked = null, seed = 5 } = {}) {
  const xs = [], zs = []; for (let x = x0 + sz; x < x1 - 1e-4; x += sz) xs.push(x - 0.003, x + 0.003); for (let z = z1 - sz; z > z0 + 1e-4; z -= sz) zs.push(z - 0.003, z + 0.003);
  const dust = wallDust(walls, 0.12), DULL = new THREE.Color(0.86, 0.85, 0.82), ODD = new THREE.Color(0.97, 0.95, 0.88);
  const m = floorSheet(k, x0, z0, x1, z1, tex, { y, repeat, step: sz, xs, zs, colour: (x, z, c) => {
    const i = Math.floor((x - x0) / sz), j = Math.floor((z1 - z) / sz); let h = Math.sin((i * 31 + j * 17 + seed) * 12.9898) * 43758.5453; h -= Math.floor(h);
    c.setScalar(0.95 + h * 0.07);
    if (odd && i === odd[0] && j === odd[1]) c.multiply(ODD);
    const w = wear(x, z); if (w > 0) c.lerp(DULL, w * 0.3);
    const d = dust(x, z); if (d > 0) c.multiplyScalar(1 - d * 0.14);
  } }); m.material.userData.shine = 0.75;
  if (cracked) { const [i, j] = cracked, ax = x0 + i * sz, az = z1 - j * sz;      // (corner to corner, wandering, with a chip out at the start)
    const pts = [[ax + 0.012, az - 0.02], [ax + 0.06, az - 0.07], [ax + 0.085, az - 0.083], [ax + 0.13, az - 0.14], [ax + 0.19, az - 0.188]];
    for (let q = 1; q < pts.length; q++) { const [px, pz] = pts[q - 1], [qx, qz] = pts[q], L = Math.hypot(qx - px, qz - pz);
      k.parts.push(sp(new THREE.BoxGeometry(L + 0.002, 0.003, 0.0022), 0x55524c, PAINT, [(px + qx) / 2, y - 0.0008, (pz + qz) / 2], [0, -Math.atan2(qz - pz, qx - px), 0], { gloss: 0.1 })); }
    k.parts.push(sp(new THREE.CylinderGeometry(0.009, 0.006, 0.004, 5), 0x8a8478, PAINT, [ax + 0.008, y - 0.0012, az - 0.009], [0, 0.4, 0], { gloss: 0.1 })); }
  return m;
}
// a threshold strip where two floors meet: along axis at c, a0..a1, w wide. kind 'oak' (a bullnosed oak T-bar),
// 'brass' (a carpet edge strip with its screws), 'ali' (a ribbed aluminium cover strip)
export function doorBar(k, axis, c, a0, a1, w, kind = 'brass', y = 0.004) {
  const L = a1 - a0, m = (a0 + a1) / 2, P = axis === 'x' ? put(k, m, c, 0, y) : put(k, c, m, Math.PI / 2, y);
  if (kind === 'oak') { P(bev(L, 0.012, w, 0.005, 2), 0x8a5a32, WOOD, 0, 0.003, 0, [0, 0, 0], { gloss: 0.35, grain: XA });
    for (const s of [-1, 1]) P(new THREE.CylinderGeometry(0.004, 0.004, 0.004, 8), 0x3a2a1a, WOOD, s * (L / 2 - 0.08), 0.0085, 0, [0, 0, 0], { gloss: 0.3 }); return; }
  const col = kind === 'brass' ? 0xc9a24a : 0xb4b8bc;
  P(bev(L, 0.009, w, 0.0025, 2), col, METAL, 0, 0.002, 0, [0, 0, 0], { gloss: 0.75, grain: XA });      // (stands 6.5mm proud of the floor: thinner, and the floor (drawn pulled forward) showed through it a few metres off)
  if (kind === 'ali') for (let i = -2; i <= 2; i++) P(bev(L - 0.01, 0.0012, 0.0025, 0.0005), shade(col, 0.8), METAL, 0, 0.0066, i * w / 6, [0, 0, 0], { gloss: 0.6 });
  for (let x = -L / 2 + 0.1; x < L / 2 - 0.05; x += 0.3) P(new THREE.CylinderGeometry(0.0035, 0.0035, 0.0012, 8), shade(col, 0.85), METAL, x, 0.0066, 0, [0, 0, 0], { gloss: 0.8 });
}

// ---------------------------------------------------------------------------------------------------- the front door, from the hall
// in a hole x0..x1 (0..H) of the front wall, the wall's inside face at zi and outside face at zo (the outside of the
// door is lewisFront.js `door`, its leaf's back at zl). Fanlight: a half-round of obscure glass at fy, R (as outside).
export function frontDoorIn(k, { x0, x1, zi, zo, zl, H, fy, R, col = 0xf4f4f0 }) {
  const cx = (x0 + x1) / 2, W = x1 - x0, FW = 0.065, P = put(k, cx, (zi + zo) / 2, 0), D = zo - zi, o = { gloss: 0.45 };
  const lzI = zi - (zi + zo) / 2, lw = W - 2 * FW, LT = 0.13, lz = lzI + 0.04 + LT / 2, face = lz - LT / 2;      // (the leaf sits back 4cm in the frame)
  // the frame: rounded jambs and head the wall's full depth, a rebate stop round the leaf, the grey gaskets
  for (const s of [-1, 1]) P(bev(FW, H, D, 0.006), col, PAINT, s * (W / 2 - FW / 2), H / 2, 0, [0, 0, 0], { grain: UP, ...o });
  P(bev(W - 2 * FW, FW, D, 0.006), col, PAINT, 0, H - FW / 2, 0, [0, 0, 0], { grain: XA, ...o });
  for (const s of [-1, 1]) P(bev(0.004, H - FW - 0.03, 0.006, 0.0015), 0x3a3a3a, FABRIC, s * (lw / 2 - 0.002), (H - FW + 0.03) / 2, face - 0.003, [0, 0, 0], { gloss: 0.2 });
  P(bev(lw - 0.004, 0.004, 0.006, 0.0015), 0x3a3a3a, FABRIC, 0, H - FW - 0.002, face - 0.003, [0, 0, 0], { gloss: 0.2 });
  // the leaf (its back meets the outside leaf), the brush strip under it
  const y0 = 0.02, lh = H - FW - y0;
  P(bev(lw, lh, zl - (zi + zo) / 2 - (lzI + 0.04), 0.006), col, PAINT, 0, y0 + lh / 2, (lzI + 0.04 + zl - (zi + zo) / 2) / 2, [0, 0, 0], o);
  P(bev(lw - 0.02, 0.016, 0.012, 0.003), 0x2a2a2a, METAL, 0, y0 + 0.008, face - 0.006, [0, 0, 0], { gloss: 0.4 });
  for (let i = 0; i < 40; i++) P(bev(0.012, 0.014, 0.004, 0.001), 0x1a1a1a, FABRIC, -lw / 2 + 0.03 + i * (lw - 0.06) / 39, y0 - 0.006, face - 0.006, [0.25, 0, 0], { gloss: 0.05 });
  // fielded panels: a raised field in a moulded frame, two of them, as outside
  const panel = (py, ph) => { P(bev(lw - 0.3, ph - 0.05, 0.012, 0.006, 2), shade(col, 0.985), PAINT, 0, py, face - 0.005, [0, 0, 0], o);
    for (const [bw, bh, bx, by] of [[lw - 0.26, 0.014, 0, py + ph / 2], [lw - 0.26, 0.014, 0, py - ph / 2], [0.014, ph, -(lw - 0.26) / 2, py], [0.014, ph, (lw - 0.26) / 2, py]]) P(bev(bw, bh, 0.008, 0.003), shade(col, 0.93), PAINT, bx, by, face - 0.003, [0, 0, 0], o); };
  panel(0.55, 0.5); panel(1.2, 0.5);
  // the fanlight: obscure glass in a moulded half-round bead, three radial bars, a transom bar under it
  { const g = new THREE.CircleGeometry(R, 24, 0, Math.PI); g.rotateY(Math.PI); P(g, 0xc4d2d8, GLAZE, 0, fy, face - 0.001, [0, 0, 0], { gloss: 0.9 });
    P(ring(R + 0.008, 0.012, 24, 6, Math.PI), shade(col, 0.96), PAINT, 0, fy, face - 0.004, [0, 0, 0], o);
    P(bev(2 * R + 0.04, 0.03, 0.016, 0.004), shade(col, 0.96), PAINT, 0, fy - 0.004, face - 0.006, [0, 0, 0], o);
    for (const a of [0.6, 1.57, 2.5]) { const b = bev(0.014, R - 0.02, 0.01, 0.003); b.translate(0, (R - 0.02) / 2 + 0.01, 0); b.rotateZ(a - Math.PI / 2); P(b, col, PAINT, 0, fy, face - 0.006, [0, 0, 0], o); } }
  // the letterbox's inside: a flap on a plate, the black brush cowl round it
  P(bev(0.32, 0.1, 0.034, 0.008, 2), 0x1e1e1e, PAINT, 0, 0.875, face - 0.017, [0, 0, 0], { gloss: 0.35 });
  P(bev(0.27, 0.05, 0.004, 0.002), 0x2e2e2e, PAINT, 0, 0.875, face - 0.035, [0, 0, 0], { gloss: 0.3 });
  for (let i = 0; i < 22; i++) P(bev(0.01, 0.022, 0.003, 0.001), 0x0e0e0e, FABRIC, -0.12 + i * 0.0114, 0.875, face - 0.036, [0, 0, 0], { gloss: 0.05 });
  // lever on its long backplate (the handle side), a thumb-turn below it, the screws; the hinge knuckles on the other side
  const hx = lw / 2 - 0.07;
  P(bev(0.04, 0.24, 0.01, 0.006, 2), 0xc9a24a, METAL, hx, 1.02, face - 0.005, [0, 0, 0], { gloss: 0.85 });
  P(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 10).rotateX(Math.PI / 2), 0xc9a24a, METAL, hx, 1.08, face - 0.03, [0, 0, 0], { gloss: 0.85 });
  P(bev(0.12, 0.018, 0.022, 0.008, 2), 0xc9a24a, METAL, hx - 0.055, 1.08, face - 0.055, [0, 0, 0], { gloss: 0.85 });
  P(turned([[0.012, 0], [0.012, 0.006], [0.008, 0.008], [0, 0.009]], 12).rotateX(-Math.PI / 2), 0xd8c070, METAL, hx, 0.96, face - 0.01, [0, 0, 0], { gloss: 0.9 });
  P(bev(0.006, 0.026, 0.014, 0.002), 0xd8c070, METAL, hx, 0.96, face - 0.024, [0, 0, 0], { gloss: 0.9 });
  for (const y of [0.92, 1.12]) P(new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 8).rotateX(Math.PI / 2), 0x9a8a5a, METAL, hx, y, face - 0.011, [0, 0, 0], { gloss: 0.8 });
  for (const y of [0.25, lh / 2 + 0.02, lh - 0.25]) P(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 10), 0xd8d8d4, METAL, -lw / 2 - 0.002, y0 + y, face - 0.004, [0, 0, 0], { gloss: 0.8 });
  // the door chain: its keeper on the leaf, the slide plate on the frame, the chain hanging between them in a sag
  const ky = 1.42, kx = lw / 2 - 0.055;
  P(bev(0.06, 0.025, 0.008, 0.003), 0xc9a24a, METAL, kx, ky, face - 0.004, [0, 0, 0], { gloss: 0.85 });
  P(bev(0.025, 0.09, 0.008, 0.003), 0xc9a24a, METAL, W / 2 - FW / 2, ky, lzI - 0.004, [0, 0, 0], { gloss: 0.85 });
  { const ax = kx + 0.03, bx = W / 2 - FW / 2, za = face - 0.012, zb = lzI - 0.012, n = 9;
    for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = za + (zb - za) * t, y = ky - 0.06 * Math.sin(Math.PI * t);
      P(ring(0.006, 0.0014, 10, 4), 0xd0b060, METAL, x, y, z, [0, i % 2 ? Math.PI / 2 : 0, 0], { gloss: 0.85 }); } }
}
