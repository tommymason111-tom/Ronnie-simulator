// LEWIS'S HOUSE, THE AAA PASS (docs/maps/garden_overhaul.md): the shed behind the garage, built the way a real one is
// and open to walk into. Same rules as gardenfit.js .. gardenfit6.js: every part says what it's made of (surface.js) and
// merges into the level's furniture (k.parts), so none of it adds a material, a draw or a shadow caster (the one
// exception: the window's glass, a single see-through sheet like every other window here).
//   the shell:  shiplap boards (each its own tone, the paint faded and greened at the foot, raw on the back), the 2x2
//               framing inside (sole and top plates, studs, noggins, the window and door openings), the floorboards,
//               corner trims, the door's facings and threshold, a four-pane window with its sill
//   the roof:   roof boards on a ridge board, rafters and the gables' rafters; mineral felt in two laps and a ridge
//               cap, nailed, turned down over the eaves; bargeboards and a finial on the gable
//   the door:   ledged and braced, propped open on its T-hinges with a brick, the hasp and the open padlock
//   inside:     a potting bench under the window, shelves on the back wall, tools by the door and on a rail, the hose,
//               old boxes in the corner, canes across the collars, a battery light; dust, soil and cobwebs
import * as THREE from './three.js'; import { onReseed } from './standin.js';
import { sp, bev, moulding, turned, WOOD, FABRIC, METAL, GLAZE, PAINT, STONE, PLAIN, LEATHER } from './surface.js';
import { put, rodG, ring, shade } from './gardenfit.js';
import { noise2 } from './gardenfit5.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), XA = V3(1, 0, 0), ZA = V3(0, 0, 1);
let _sd = 77; onReseed(() => { _sd = 77; }); const rnd = () => (_sd = (_sd * 16807) % 2147483647) / 2147483647;      // (its own dice: the garden's own draws stay in order)
const reseed = (s) => { _sd = Math.max(1, Math.floor(s)); };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const _mc = new THREE.Color(), mix = (c, hex, t) => c.lerp(_mc.setHex(hex), clamp01(t));
// recolour one geometry corner by corner: fn(worldPos, normal, color)
function paint(g, fn) {
  const pa = g.attributes.position, na = g.attributes.normal, ca = g.attributes.color, p = V3(0, 0, 0), n = V3(0, 0, 0), c = new THREE.Color();
  for (let i = 0; i < pa.count; i++) { p.fromBufferAttribute(pa, i); n.fromBufferAttribute(na, i); c.setRGB(ca.getX(i), ca.getY(i), ca.getZ(i)); fn(p, n, c); ca.setXYZ(i, c.r, c.g, c.b); }
  ca.needsUpdate = true; return g;
}

// ---------------------------------------------------------------------------------------------------- the plan
// (final coordinates: built after the garden's stretch. The door is in the gable facing the cabin (-z); the back gable
// stands just off the store's wall; the window looks out over the lawn (-x))
export const SHED = (() => {
  const X0 = 4.25, X1 = 6.4, Z0 = -9.75, Z1 = -7.57, EAVE = 1.95, RIDGE = 2.45, FL = 0.11, CL = 0.0135, FR = 0.044;
  const HW = (X1 - X0) / 2, XC = (X0 + X1) / 2, s = (RIDGE - EAVE) / HW, al = Math.atan(s);
  return { X0, X1, Z0, Z1, EAVE, RIDGE, FL, CL, FR, HW, XC, s, al,
    IX0: X0 + CL + FR, IX1: X1 - CL - FR, IZ0: Z0 + CL + FR, IZ1: Z1 - CL - FR,
    DX0: 4.93, DX1: 5.65, DY1: 2.0,                       // the doorway (0.72 wide, 1.89 clear over the floor)
    WZ0: -8.95, WZ1: -7.85, WY0: 0.03 + 8 * 0.128, WY1: 0.03 + 13 * 0.128,      // the window: on the board lines
    OHE: 0.1, OHG: 0.12, RB: 0.014,                       // eave and gable overhangs, the roof boards' thickness
    N: 15, C: 0.128, B0: 0.03,                            // the boards: 15 courses of 128mm from 3cm off the ground
    TRUSS: [-9.19, -8.66, -8.13] };                       // the rafters inside (the middle three)
})();
// the roof's underside over x (the boards sit on it), the felt's top, and where a member `d` deep hung under the
// boards sits (its centre and its tilt), its top face's middle over x
const roofU = (x) => SHED.EAVE + SHED.s * (SHED.HW - Math.abs(x - SHED.XC));
export const feltTop = (x) => roofU(x) + (SHED.RB + 0.006) / Math.cos(SHED.al);
const onRoof = (x, d) => { const sd = x < SHED.XC ? -1 : 1, a = SHED.al; return [x - sd * Math.sin(a) * d / 2, roofU(x) - Math.cos(a) * d / 2, -sd * a]; };

const SAGE = 0x8fb3a0, TRIM = 0x6f9380, RAW = 0xc4a06c, FRAMEW = 0xbfa272, WHITE = 0xf0eee6, FELT = 0x50574f, IRON = 0x1c1c1c, STEEL = 0x8a9098, ASH = 0x9a6a3a, TOOL = 0x88898a;
// a tool's steel: dull, worn brighter in places, freckled and blotched with rust
const worn = (p, n, c) => { c.multiplyScalar(0.8 + 0.26 * noise2(p.x * 31 + p.z * 7, p.y * 29 + p.z * 23)); mix(c, 0x6a3e22, clamp01(noise2(p.x * 13 + p.z * 11 + 4, p.y * 17) - 0.56) * 1.7); };

// the light inside: brighter by the door and the window and under the lamp, darker into the corners and along the
// foot of the walls (baked into the colours: the walls don't stop the sky's light, this does)
export function inLight(x, y, z) {
  const S = SHED;
  const door = Math.exp(-(((x - 5.29) / 0.85) ** 2 + ((z - S.Z0) / 1.0) ** 2 + ((y - 0.9) / 1.3) ** 2));
  const win = Math.exp(-(((x - S.X0) / 0.75) ** 2 + ((z - (S.WZ0 + S.WZ1) / 2) / 0.8) ** 2 + ((y - 1.35) / 0.75) ** 2));
  const lamp = Math.exp(-((x - S.XC) ** 2 + (z + 8.4) ** 2 + (y - 2.3) ** 2) / 1.6);
  const dw = Math.max(0, Math.min(x - S.IX0, S.IX1 - x, z - S.IZ0, S.IZ1 - z));
  return Math.max(0.5, Math.min(1, 0.6 + 0.32 * door + 0.22 * win + 0.12 * lamp - 0.12 * Math.exp(-dw / 0.12) - 0.08 * Math.exp(-Math.max(0, y - S.FL) / 0.1)));
}
const lit = (p, c) => c.multiplyScalar(inLight(p.x, p.y, p.z));
// a cobweb strung in a corner (x, y, z), s across: fanned out toward sx along x and down, toward sz along z (sx, sz: -1 / +1)
function web(k, x, y, z, s, sx, sz) {
  const ends = []; for (let i = 0; i < 6; i++) { const a = i / 5 * Math.PI / 2; ends.push([x + sx * Math.cos(a) * s, y - Math.sin(a) * s * 0.55, z + sz * Math.sin(a) * s * 0.8]); }
  for (const e of ends) k.parts.push(sp(rodG([x, y, z], e, 0.0006, 3), 0xdcdcdc, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.3 }));
  for (const f of [0.3, 0.5, 0.7, 0.88]) for (let i = 0; i < 5; i++) { const a = ends[i], b = ends[i + 1], q = (e) => [x + (e[0] - x) * f, y + (e[1] - y) * f - 0.01 * f, z + (e[2] - z) * f];
    k.parts.push(sp(rodG(q(a), q(b), 0.0005, 3), 0xd4d4d4, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.3 })); }
}

// the paint outside: blotchy, faded where the sun gets it, green and splashed along the foot, darker and cleaner in
// under the eaves, rain runs under the window sill's ends
function weather(face, a, y, c, tone) {
  const S = SHED, n = noise2(a * 1.9 + (face === 'w' ? 3 : face === 'e' ? 9 : 17), y * 2.6 + 1.3);
  c.multiplyScalar(tone * (0.93 + 0.12 * n));
  if (face === 'f' || face === 'e') mix(c, 0xb8cabc, 0.12 + 0.1 * noise2(a * 0.7, y * 0.9));      // (sun-faded, chalky)
  const foot = clamp01((0.42 - y) / 0.4) * (0.55 + 0.45 * noise2(a * 3.1 + 7, y * 6.0));
  mix(c, 0x55623e, foot * 0.55); if (y < 0.12) mix(c, 0x4a4234, (0.12 - y) / 0.12 * 0.45);       // (algae, then soil splashed up)
  if (y > S.EAVE - 0.2 && face !== 'f') c.multiplyScalar(0.94);
  if (face === 'w' && y < S.WY0 - 0.03) for (const zz of [S.WZ0 - 0.035, S.WZ1 + 0.035]) { const d = Math.abs(a - zz); if (d < 0.05) mix(c, 0x5d6a5c, (1 - d / 0.05) * 0.4 * clamp01((y - S.WY0 + 0.9) / 0.9)); }
  return c;
}
// raw spruce on the inside: each board its own tone, darker at its joints, greyer low down
function rawWood(p, a, c, tone, up, cover) {
  c.setHex(RAW).multiplyScalar(tone * (0.9 + 0.14 * noise2(a * 5.0 + p.y, p.y * 0.7)));
  if (up < 0.004 || up > cover - 0.004) c.multiplyScalar(0.62);
  if (p.y < 0.3) mix(c, 0x8a7a62, (0.3 - p.y) / 0.3 * 0.35);
  return lit(p, c);
}
// a shiplap board's section (out, up) for a cover of C: the flat face, the curved shoulder into the tongue the next one
// laps over (the tongue runs on up behind it), and the back with its joint lines
const shipProf = (C) => [[0, 0], [0.0135, 0], [0.0135, 0.7 * C], [0.0128, 0.77 * C], [0.0109, 0.83 * C], [0.0083, 0.87 * C], [0.006, 0.895 * C], [0.0053, C + 0.005], [0.0005, C + 0.005], [0.0005, C], [0, C], [0, C - 0.004], [0, 0.004]];
// one board on a face: 'w' (x = X0, out -x), 'e' (x = X1, out +x), 'f' (z = Z0, out -z), 'b' (z = Z1, out +z); a0..a1
// along the face, its bottom at y
function board(k, face, a0, a1, y, tone) {
  const S = SHED, L = a1 - a0; if (L < 0.01) return;
  const m = (a0 + a1) / 2, [pos, ry] = face === 'w' ? [[S.X0 + S.CL, y, m], -Math.PI / 2] : face === 'e' ? [[S.X1 - S.CL, y, m], Math.PI / 2] : face === 'f' ? [[m, y, S.Z0 + S.CL], Math.PI] : [[m, y, S.Z1 - S.CL], 0];
  const g = sp(moulding(shipProf(S.C), L), SAGE, PAINT, pos, [0, ry, 0], { gloss: 0.22 });
  { const pa = g.attributes.position; let cut = false;      // (cut to the roof: up the gables' rake, under the boards at the eaves)
    for (let i = 0; i < pa.count; i++) { const t = roofU(pa.getX(i)) - 0.0008; if (pa.getY(i) > t) { pa.setY(i, t); cut = true; } }
    if (cut) g.computeVertexNormals(); }
  const back = face === 'w' ? (p) => S.X0 + S.CL - p.x : face === 'e' ? (p) => p.x - (S.X1 - S.CL) : face === 'f' ? (p) => S.Z0 + S.CL - p.z : (p) => p.z - (S.Z1 - S.CL);
  const along = face === 'w' || face === 'e' ? (p) => p.z : (p) => p.x;
  k.parts.push(paint(g, (p, n, c) => { if (back(p) < 1e-4 && Math.abs(n.x) + Math.abs(n.z) > 0.5) rawWood(p, along(p), c, tone, p.y - y, S.C); else weather(face, along(p), p.y, c.setHex(SAGE), tone); }));
}

// ---------------------------------------------------------------------------------------------------- the shell
export function shedShell(k, scene) {
  const S = SHED, { X0, X1, Z0, Z1, EAVE, FL, CL, FR, IX0, IX1, IZ0, IZ1, DX0, DX1, DY1, WZ0, WZ1, WY0, WY1, XC, HW, s, al } = S;
  reseed(311);
  const T = () => 0.95 + 0.09 * rnd();
  // ---- the cladding: 15 courses on every face, cut round the window and the door; the gables' courses on up into the apex
  for (let i = 0; i < S.N; i++) { const y = S.B0 + i * S.C, inWin = y >= WY0 - 1e-6 && y < WY1 - 1e-6;
    if (inWin) { board(k, 'w', Z0, WZ0, y, T()); board(k, 'w', WZ1, Z1, y, T()); } else board(k, 'w', Z0, Z1, y, T());
    board(k, 'e', Z0, Z1, y, T()); board(k, 'b', X0 + CL, X1 - CL, y, T());
    board(k, 'f', X0 + CL, DX0, y, T()); board(k, 'f', DX1, X1 - CL, y, T()); }
  for (let i = S.N; ; i++) { const y = S.B0 + i * S.C, half = HW - (y - EAVE) / s; if (half < 0.01) break;      // (cut along the rake to its tip: no gaps up under the roof)
    const a0 = Math.max(X0 + CL, XC - half), a1 = Math.min(X1 - CL, XC + half), r = Math.max(0, HW - (y + S.C + 0.005 - EAVE) / s), tf = T(), tb = T();
    // (each half in two: the end under the rake, cut on the slant, and the full-height middle; one tone along the course)
    for (const [p, q] of [[a0, XC - r], [XC - r, XC], [XC, XC + r], [XC + r, a1]]) { if (q - p < 0.005) continue;
      if (y < DY1) { board(k, 'f', p, Math.min(q, DX0), y, tf); board(k, 'f', Math.max(p, DX1), q, y, tf); } else board(k, 'f', p, q, y, tf);
      board(k, 'b', p, q, y, tb); } }
  // under the doorway: the floor frame's painted rim, and an oak threshold on the boards, worn pale in the middle
  k.parts.push(paint(sp(bev(DX1 - DX0, FL - S.B0, CL - 0.002, 0.002), shade(SAGE, 0.8), PAINT, [(DX0 + DX1) / 2, (S.B0 + FL) / 2, Z0 + 0.002 + (CL - 0.002) / 2], [0, 0, 0], { gloss: 0.2 }), (p, n, c) => weather('f', p.x, p.y, c, 0.85)));
  k.parts.push(paint(sp(bev(DX1 - DX0, 0.012, 0.075, 0.005, 2), 0x8a6a46, WOOD, [(DX0 + DX1) / 2, FL + 0.006, Z0 + 0.03], [0, 0, 0], { gloss: 0.22, grain: XA }),
    (p, n, c) => { const w = Math.exp(-((p.x - (DX0 + DX1) / 2) ** 2) / 0.03); c.multiplyScalar(0.9 + 0.1 * noise2(p.x * 9, p.z * 9)); mix(c, 0xa89880, w * 0.45 * (n.y > 0.5 ? 1 : 0.3)); }));

  // ---- the framing (2x2 sawn timber, the inside): plates, studs, noggins, the openings
  const FW = (w, h, d, x, y, z, rot = [0, 0, 0], grain = UP, col = shade(FRAMEW, 0.92 + rnd() * 0.12)) => k.parts.push(paint(sp(bev(w, h, d, 0.0025), col, WOOD, [x, y, z], rot, { gloss: 0.18, grain }),
    (p, n, c) => lit(p, c.multiplyScalar(0.9 + 0.16 * noise2(p.x * 3 + p.z * 3, p.y * 4)))));
  const rafterLow = (x0, x1) => Math.min(roofU(x0), roofU(x1)) - 0.07 / Math.cos(al) - 0.002;      // (the underside of a 70mm rafter over a stud)
  const plateTop = roofU(X0 + CL) - 0.0005, PB = plateTop - FR;      // (the side walls' top plates: the roof boards rest on their outer edge)
  // the side walls, between the gables' frames
  for (const [x, studs] of [[X0 + CL + FR / 2, [IZ0 + FR / 2, -9.31, WZ0 - FR / 2, -8.4, WZ1 + FR / 2, IZ1 - FR / 2]], [X1 - CL - FR / 2, [IZ0 + FR / 2, -9.12, -8.6, -8.08, IZ1 - FR / 2]]]) {
    const west = x < XC;
    FW(FR, FR, IZ1 - IZ0, x, FL + FR / 2, (IZ0 + IZ1) / 2, [0, 0, 0], ZA); FW(FR, FR, IZ1 - IZ0, x, PB + FR / 2, (IZ0 + IZ1) / 2, [0, 0, 0], ZA);
    for (const z of studs) { if (west && z > WZ0 && z < WZ1) { FW(FR, WY0 - FR - FL - FR, FR, x, (FL + FR + WY0 - FR) / 2, z); FW(FR, PB - WY1 - FR, FR, x, (WY1 + FR + PB) / 2, z); }      // (a cripple under the sill, a short one over the head)
      else FW(FR, PB - FL - FR, FR, x, (FL + FR + PB) / 2, z); }
    const ss = studs.filter(z => !(west && z > WZ0 && z < WZ1)).sort((p, q) => p - q);
    for (let j = 0; j + 1 < ss.length; j++) { const a = ss[j] + FR / 2, b = ss[j + 1] - FR / 2; if (b - a < 0.05 || (west && a > WZ0 - 0.06 && b < WZ1 + 0.06)) continue; FW(FR, FR, b - a, x, 0.92, (a + b) / 2, [0, 0, 0], ZA); }
    if (west) { FW(FR, FR, WZ1 - WZ0, x, WY0 - FR / 2, (WZ0 + WZ1) / 2, [0, 0, 0], ZA); FW(FR, FR, WZ1 - WZ0, x, WY1 + FR / 2, (WZ0 + WZ1) / 2, [0, 0, 0], ZA); } }
  // the gables: corner studs, the door posts and header, studs cut under the rafters up the rake, noggins, a king post
  for (const [z, door] of [[Z0 + CL + FR / 2, true], [Z1 - CL - FR / 2, false]]) {
    const xs = door ? [X0 + CL + FR / 2, 4.62, DX0 - FR / 2, DX1 + FR / 2, 6.03, X1 - CL - FR / 2] : [X0 + CL + FR / 2, 4.95, 5.85, X1 - CL - FR / 2];
    if (door) { FW(DX0 - X0 - CL, FR, FR, (X0 + CL + DX0) / 2, FL + FR / 2, z, [0, 0, 0], XA); FW(X1 - CL - DX1, FR, FR, (DX1 + X1 - CL) / 2, FL + FR / 2, z, [0, 0, 0], XA); }
    else FW(X1 - X0 - 2 * CL, FR, FR, XC, FL + FR / 2, z, [0, 0, 0], XA);
    for (const x of xs) { const post = door && (x === DX0 - FR / 2 || x === DX1 + FR / 2), top = post ? DY1 : rafterLow(x - FR / 2, x + FR / 2); FW(FR, top - FL - FR, FR, x, (FL + FR + top) / 2, z); }
    const kpB = door ? DY1 + FR : FL + FR, kpT = roofU(XC) - 0.0102 - 0.1 - 0.001;      // (the king post: up to the ridge board)
    FW(FR, kpT - kpB, FR, XC, (kpB + kpT) / 2, z);
    if (door) FW(DX1 - DX0 + 2 * FR, FR, FR, (DX0 + DX1) / 2, DY1 + FR / 2, z, [0, 0, 0], XA);
    const bays = xs.concat([XC]).sort((p, q) => p - q);
    for (let j = 0; j + 1 < bays.length; j++) { const a = bays[j] + FR / 2, b = bays[j + 1] - FR / 2; if (b - a < 0.05 || (door && a > DX0 - 0.1 && b < DX1 + 0.1)) continue; FW(b - a, FR, FR, (a + b) / 2, 0.92, z, [0, 0, 0], XA); }
    for (const sd of [-1, 1]) { const xa = sd < 0 ? X0 + CL : X1 - CL, xb = XC + sd * 0.022, xm = (xa + xb) / 2, [cx, cy, rz] = onRoof(xm, 0.07); FW(Math.abs(xb - xa) / Math.cos(al), 0.07, FR, cx, cy, z, [0, 0, rz], XA); } }
  // stop beads round the doorway (the door shuts against them)
  for (const x of [DX0 + 0.009, DX1 - 0.009]) FW(0.018, DY1 - FL - 0.012, 0.03, x, (FL + 0.012 + DY1) / 2, Z0 + CL + 0.03, [0, 0, 0], UP, shade(FRAMEW, 0.95));
  FW(DX1 - DX0 - 0.036, 0.018, 0.03, (DX0 + DX1) / 2, DY1 - 0.009, Z0 + CL + 0.03, [0, 0, 0], XA, shade(FRAMEW, 0.95));

  // ---- the floor: tongue-and-groove boards across, each its own tone; trodden soil in from the door, dust along the walls
  { const n = 18, z0 = Z0 + CL, bw = (Z1 - CL - z0) / n, L = X1 - X0 - 2 * CL;
    for (let i = 0; i < n; i++) { const zc = z0 + (i + 0.5) * bw, t = 0.9 + rnd() * 0.16;
      k.parts.push(paint(sp(new THREE.BoxGeometry(L, 0.018, bw - 0.0025, 12, 1, 1), 0xa08a6e, WOOD, [XC, FL - 0.009, zc], [0, 0, 0], { gloss: 0.12, grain: XA }), (p, nn, c) => {
        c.multiplyScalar(t * (0.9 + 0.14 * noise2(p.x * 2.3 + i * 0.7, p.z * 6 + i)));
        const path = Math.exp(-((p.x - 5.33) ** 2) / 0.12) * clamp01((-8.1 - p.z) / 0.6);       // (the trodden way in)
        mix(c, 0x6e5a44, path * 0.35 * (0.6 + 0.4 * noise2(p.x * 7, p.z * 7)));
        mix(c, 0x4e3e2c, Math.exp(-((p.x - 5.29) ** 2 + (p.z - Z0) ** 2 * 1.5) / 0.09) * 0.5);      // (soil off boots)
        const edge = Math.min(p.x - IX0, IX1 - p.x, IZ1 - p.z, (p.x > DX0 - 0.05 && p.x < DX1 + 0.05) ? 9 : p.z - IZ0); mix(c, 0x8e887a, clamp01((0.18 - edge) / 0.18) * 0.4);      // (dust)
        if (Math.abs(nn.y) < 0.5) c.multiplyScalar(0.7); lit(p, c); })); } }

  // ---- outside trims: corner boards (in pairs), the door's facings, the window's facings and its sill
  const TR = (w, h, d, x, y, z, grain = UP, col = TRIM) => k.parts.push(paint(sp(bev(w, h, d, 0.003), col, PAINT, [x, y, z], [0, 0, 0], { gloss: 0.24, grain }),
    (p, n, c) => weather(Math.abs(n.x) > 0.5 ? (p.x < XC ? 'w' : 'e') : 'f', Math.abs(n.x) > 0.5 ? p.z : p.x, p.y, c.setHex(col), 0.97)));
  const CW = 0.07, CT = 0.018, cy0 = S.B0, cy1 = EAVE;
  for (const [x, sx] of [[X0, -1], [X1, 1]]) {
    TR(CT, cy1 - cy0, CW, x + sx * CT / 2, (cy0 + cy1) / 2, Z0 + CW / 2);                 // (on the side, at the front)
    TR(CW + CT, cy1 - cy0, CT, x - sx * (CW - CT) / 2, (cy0 + cy1) / 2, Z0 - CT / 2);     // (on the gable, over the side one's edge)
    TR(CT, cy1 - cy0, CW, x + sx * CT / 2, (cy0 + cy1) / 2, Z1 - CW / 2); }               // (on the side, at the back)
  const FT = 0.012, FW2 = 0.07;      // the door's facings: jambs and a head over them
  TR(FW2, DY1 - FL, FT, DX0 - FW2 / 2, (FL + DY1) / 2, Z0 - FT / 2); TR(FW2, DY1 - FL, FT, DX1 + FW2 / 2, (FL + DY1) / 2, Z0 - FT / 2);
  TR(DX1 - DX0 + 2 * FW2 + 0.02, 0.08, FT, (DX0 + DX1) / 2, DY1 + 0.04, Z0 - FT / 2, XA);
  // the window (white): facings round it, the sill with its drip, the frame in the opening with its bars, the glass
  { const zc = (WZ0 + WZ1) / 2, yc = (WY0 + WY1) / 2, W = WZ1 - WZ0, H = WY1 - WY0, F2 = 0.06;
    TR(FT, H + F2, F2, X0 - FT / 2, yc + F2 / 2, WZ0 - F2 / 2, UP, WHITE); TR(FT, H + F2, F2, X0 - FT / 2, yc + F2 / 2, WZ1 + F2 / 2, UP, WHITE);
    TR(FT, F2, W + 2 * F2, X0 - FT / 2, WY1 + F2 / 2, zc, ZA, WHITE);
    k.parts.push(paint(sp(bev(0.045, 0.028, W + 2 * F2 + 0.06, 0.006), WHITE, PAINT, [X0 - 0.0235, WY0 - 0.017, zc], [0, 0, 0.06], { gloss: 0.3, grain: ZA }),
      (p, n, c) => { c.multiplyScalar(0.93 + 0.08 * noise2(p.z * 6, p.x * 9)); if (n.y > 0.5) mix(c, 0x9a9a8a, 0.25 * noise2(p.z * 3 + 2, 1)); }));
    const fx = X0 + 0.0285, FD = 0.045;      // (the frame sits in the opening, its face just in from the boards')
    const WF = (w, h, d, y, z) => k.parts.push(sp(bev(w, h, d, 0.004), WHITE, PAINT, [fx, y, z], [0, 0, 0], { gloss: 0.32 }));
    WF(FD, 0.045, W, WY0 + 0.0225, zc); WF(FD, 0.045, W, WY1 - 0.0225, zc); WF(FD, H - 0.09, 0.045, yc, WZ0 + 0.0225); WF(FD, H - 0.09, 0.045, yc, WZ1 - 0.0225);
    WF(0.032, H - 0.09, 0.028, yc, zc); WF(0.032, 0.028, (W - 0.09 - 0.028) / 2, yc, (WZ0 + 0.045 + zc - 0.014) / 2); WF(0.032, 0.028, (W - 0.09 - 0.028) / 2, yc, (zc + 0.014 + WZ1 - 0.045) / 2);
    // the inside sill board, and what's ended up on it: dead flies, a rusty screw
    k.parts.push(paint(sp(bev(0.11, 0.018, W + 0.1, 0.004), 0xb69868, WOOD, [fx + FD / 2 + 0.055, WY0 + 0.009, zc], [0, 0, 0], { gloss: 0.15, grain: ZA }), (p, n, c) => lit(p, c.multiplyScalar(0.85 + 0.15 * noise2(p.z * 5, 3)))));
    for (let i = 0; i < 9; i++) k.parts.push(sp(new THREE.SphereGeometry(0.0035, 5, 3), 0x15120e, PLAIN, [fx + FD / 2 + 0.01 + rnd() * 0.08, WY0 + 0.019, WZ0 + 0.06 + rnd() * (W - 0.12)], [0, 0, 0], { gloss: 0.4, scl: [1.6, 0.6, 1] }));
    k.parts.push(sp(new THREE.CylinderGeometry(0.0022, 0.0022, 0.03, 5), 0x6a4a2a, METAL, [fx + FD / 2 + 0.06, WY0 + 0.0202, WZ1 - 0.12], [Math.PI / 2, 0.4, 0], { gloss: 0.3 }));
    // the glass: one sheet, cleaner in the middle, grimy along the bottom and into the corners
    const g = new THREE.PlaneGeometry(W - 0.03, H - 0.03, 10, 6), pa = g.attributes.position, cc = new Float32Array(pa.count * 4);
    for (let i = 0; i < pa.count; i++) { const u = pa.getX(i) / (W - 0.03) + 0.5, v = pa.getY(i) / (H - 0.03) + 0.5, e = Math.min(u, 1 - u, v, 1 - v), dirt = clamp01(0.55 - e * 3) * 0.6 + clamp01(0.3 - v) * 0.8 + noise2(u * 4, v * 3) * 0.12;
      cc.set([0.62 - dirt * 0.18, 0.7 - dirt * 0.22, 0.72 - dirt * 0.28, 0.14 + dirt * 0.4], i * 4); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 4));
    const glass = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    glass.rotation.y = -Math.PI / 2; glass.position.set(fx, yc, zc); scene.add(glass);
  }
  web(k, IX0 + 0.004, EAVE - 0.06, IZ1 - 0.004, 0.2, 1, -1);      // (up in the corner over the bench)

  // ---- the roof: boards on the ridge board and the rafters, felt on top
  const ZF = Z0 - S.OHG, LZ = Z1 - ZF, ZM = (ZF + Z1) / 2, UR = (HW + S.OHE) / Math.cos(al), RT = roofU(XC);
  const slope = (sd) => { const XE = sd < 0 ? X0 - S.OHE : X1 + S.OHE, YE = EAVE - s * S.OHE, d = [-sd * Math.cos(al), Math.sin(al)], n = [sd * Math.sin(al), Math.cos(al)];
    return { XE, YE, at: (u, off = 0) => [XE + d[0] * u + n[0] * off, YE + d[1] * u + n[1] * off], rz: -sd * al }; };
  const L1 = S.RB, L2 = S.RB + 0.003, L3 = S.RB + 0.006;      // (the felt's layers: the lower strip, the upper one, the ridge cap)
  for (const sd of [-1, 1]) { const R = slope(sd), nb = 11, bw = UR / nb;
    for (let i = 0; i < nb; i++) { const [x, y] = R.at((i + 0.5) * bw, S.RB / 2), t = 0.9 + rnd() * 0.14;
      for (const [za, zb] of [[ZF, Z0 + CL], [Z0 + CL, Z1]]) k.parts.push(paint(sp(new THREE.BoxGeometry(bw - 0.002, S.RB, zb - za, 1, 1, Math.max(1, Math.round((zb - za) / 0.3))), RAW, WOOD, [x, y, (za + zb) / 2], [0, 0, R.rz], { gloss: 0.15, grain: ZA }), (p, n, c) => {
        c.multiplyScalar(t * (0.88 + 0.16 * noise2(p.z * 3 + i, p.x * 5)));
        if (p.x < X0 + CL || p.x > X1 - CL || za < Z0) mix(c, 0x6e6a5e, 0.35); else lit(p, c); })); }
    // the felt: a lower and an upper strip (lapped, the lap sealed and nailed), turned down over the eave
    for (const [ua, ub, off] of [[-0.005, 0.8, L1], [0.72, UR + 0.01, L2]]) { const [x, y] = R.at((ua + ub) / 2, off + 0.0015);
      k.parts.push(paint(sp(new THREE.BoxGeometry(ub - ua, 0.003, LZ + 0.03, 14, 1, 12), FELT, STONE, [x, y, ZM - 0.005], [0, 0, R.rz], { gloss: 0.1 }), (p, n, c) => {
        const u = (sd < 0 ? p.x - R.XE : R.XE - p.x) / Math.cos(al);
        c.multiplyScalar(0.9 + 0.16 * noise2(p.x * 4 + p.z * 1.3, p.z * 4));
        mix(c, 0x3a3e38, clamp01(noise2(p.z * 9, u * 2) - 0.62) * 1.5);      // (where the granules have washed off)
        if (sd < 0) mix(c, 0x56693a, clamp01((0.22 - u) / 0.22) * (0.4 + 0.6 * noise2(p.z * 5, u * 8)) * 0.75);      // (moss along the shady eave)
        mix(c, 0x2e302c, clamp01((0.1 - u) / 0.1) * 0.25); })); }
    { const [x, y] = R.at(0.72, L2 + 0.0015); k.parts.push(sp(new THREE.CylinderGeometry(0.0032, 0.0032, LZ + 0.02, 5).rotateX(Math.PI / 2), 0x2a2c28, STONE, [x, y, ZM], [0, 0, 0], { gloss: 0.4 })); }      // (the lap's bitumen)
    { const [x, y] = R.at(-0.004, S.RB / 2); k.parts.push(sp(bev(0.004, 0.06, LZ + 0.02, 0.0015), shade(FELT, 0.85), STONE, [x + sd * 0.004, y - 0.018, ZM], [0, 0, 0], { gloss: 0.1 }));      // (turned down over the eave)
      for (let z = ZF + 0.05; z < Z1 - 0.02; z += 0.09) k.parts.push(sp(new THREE.CircleGeometry(0.0042, 6).rotateY(sd * Math.PI / 2), 0x8a8e8a, METAL, [x + sd * 0.0062, y - 0.03, z], [0, 0, 0], { gloss: 0.55 })); }
    const nail = (u, z, off) => { const [x, y] = R.at(u, off); k.parts.push(sp(new THREE.CircleGeometry(0.0042, 6).rotateX(-Math.PI / 2), 0x8a8e8a, METAL, [x, y, z], [0, 0, R.rz], { gloss: 0.55 })); };
    for (let z = ZF + 0.04; z < Z1 - 0.02; z += 0.06) { nail(0.75, z, L3 + 0.0006); nail(UR - 0.13, z + 0.03, L3 + 0.0036); }
    // the ridge cap's half on this side
    { const [x, y] = R.at(UR - 0.075, L3 + 0.0015); k.parts.push(paint(sp(new THREE.BoxGeometry(0.16, 0.003, LZ + 0.03, 3, 1, 12), shade(FELT, 1.04), STONE, [x, y, ZM - 0.005], [0, 0, R.rz], { gloss: 0.1 }), (p, n, c) => c.multiplyScalar(0.9 + 0.14 * noise2(p.z * 6, p.x * 3)))); } }
  k.parts.push(sp(new THREE.CylinderGeometry(0.012, 0.012, LZ + 0.03, 8, 1, true, -0.9, 1.8).rotateX(-Math.PI / 2), shade(FELT, 1.02), STONE, [XC, RT + (L3 + 0.003) / Math.cos(al) - 0.01, ZM - 0.005], [0, 0, 0], { gloss: 0.1 }));      // (the fold over the top)
  // lichen rosettes and a few leaves blown up there
  for (let i = 0; i < 34; i++) { const sd = i % 2 ? 1 : -1, R = slope(sd), u = 0.1 + rnd() * (UR - 0.3), z = ZF + 0.1 + rnd() * (LZ - 0.2), [x, y] = R.at(u, (u > 0.72 ? L3 : L2) + 0.0006);
    const g = new THREE.CircleGeometry(0.004 + rnd() * rnd() * 0.016, 7), pa = g.attributes.position;      // (crusty, uneven: mostly small)
    for (let v = 1; v < pa.count; v++) { const f = 0.65 + rnd() * 0.55; pa.setXY(v, pa.getX(v) * f, pa.getY(v) * f); }
    k.parts.push(sp(g.rotateX(-Math.PI / 2), [0x737a68, 0x82816a, 0x687260, 0x8a876c][i % 4], FABRIC, [x, y, z], [0, 0, R.rz], { gloss: 0.04 })); }
  for (let i = 0; i < 5; i++) { const sd = i % 3 ? -1 : 1, R = slope(sd), u = 0.15 + rnd() * 0.8, z = ZF + 0.2 + rnd() * (LZ - 0.4), [x, y] = R.at(u, (u > 0.72 ? L3 : L2) + 0.0015);
    const lf = new THREE.CircleGeometry(0.022, 7); lf.scale(1, 0.45, 1); lf.rotateX(-Math.PI / 2); lf.rotateY(rnd() * 3);
    k.parts.push(sp(lf, [0x6e5226, 0x5a4620, 0x7a5c2a][i % 3], FABRIC, [x, y, z], [0, 0, R.rz], { gloss: 0.08 })); }
  // inside: the ridge board, three pairs of rafters, collars on the outer two (the canes rest on them)
  FW(FR, 0.1, Z1 - CL - ZF - 0.02, XC, RT - 0.0102 - 0.05, (ZF + 0.02 + Z1 - CL) / 2, [0, 0, 0], ZA);
  for (const zt of S.TRUSS) for (const sd of [-1, 1]) { const xa = sd < 0 ? IX0 : IX1, xb = XC + sd * 0.022, xm = (xa + xb) / 2, [cx, cy, rz] = onRoof(xm, 0.07);
    FW(Math.abs(xb - xa) / Math.cos(al), 0.07, FR, cx, cy, zt, [0, 0, rz], XA); }
  for (const zt of [S.TRUSS[0], S.TRUSS[2]]) FW(0.96, 0.07, 0.03, XC, 2.18, zt + 0.037, [0, 0, 0], XA);
  // ---- the bargeboards on the front gable, a finial at the apex
  for (const sd of [-1, 1]) { const R = slope(sd), L = UR + 0.04, [x, y] = R.at(L / 2 - 0.02, S.RB + 0.014 - 0.075);
    k.parts.push(paint(sp(bev(L, 0.15, 0.022, 0.004), TRIM, PAINT, [x, y, ZF - 0.011], [0, 0, R.rz], { gloss: 0.24, grain: XA }), (p, n, c) => weather('f', p.x, p.y - 0.6, c.setHex(TRIM), 0.97))); }
  { const P = put(k, XC, ZF - 0.022 - 0.0275);      // (over where the bargeboards meet: a short post, a cap, a point; a drop under)
    P(bev(0.055, 0.27, 0.055, 0.006), TRIM, PAINT, 0, RT - 0.035, 0, [0, 0, 0], { gloss: 0.24 });
    P(bev(0.07, 0.02, 0.07, 0.005), TRIM, PAINT, 0, RT + 0.11, 0, [0, 0, 0], { gloss: 0.24 });
    P(new THREE.ConeGeometry(0.045, 0.08, 4).rotateY(Math.PI / 4), TRIM, PAINT, 0, RT + 0.16, 0, [0, 0, 0], { gloss: 0.24 });
    P(new THREE.ConeGeometry(0.03, 0.06, 4).rotateY(Math.PI / 4).rotateX(Math.PI), TRIM, PAINT, 0, RT - 0.2, 0, [0, 0, 0], { gloss: 0.24 }); }

  // ---- what stops you and what food lands on
  const blk = (x0, x1, z0, z1, y1, pad) => k.blockers.push(pad != null ? { x0, x1, z0, z1, y1, pad } : { x0, x1, z0, z1, y1 });
  const col = (x0, y0, z0, x1, y1, z1) => k.colliders.push({ min: V3(x0, y0, z0), max: V3(x1, y1, z1) });
  blk(X0 - 0.02, IX0, Z0, Z1, EAVE); blk(IX1, X1 + 0.02, Z0, Z1, EAVE); blk(X0, X1, IZ1, Z1 + 0.01, EAVE);
  blk(X0 - 0.02, DX0, Z0 - 0.025, IZ0, EAVE, 0.2); blk(DX1, X1 + 0.02, Z0 - 0.025, IZ0, EAVE, 0.2);
  col(X0, 0, Z0, X1, FL, Z1);
  col(X0, 0, Z0, IX0, WY0, Z1); col(X0, WY1, Z0, IX0, EAVE, Z1); col(X0, WY0, Z0, IX0, WY1, WZ0); col(X0, WY0, WZ1, IX0, WY1, Z1);
  col(IX1, 0, Z0, X1, EAVE, Z1); col(X0, 0, IZ1, X1, EAVE, Z1); col(X0, 0, Z0, DX0, EAVE, IZ0); col(DX1, 0, Z0, X1, EAVE, IZ0);
  for (const z of [Z0, Z1 - CL - FR]) {      // (the gables over the eaves, in steps; the front one over the doorway from its head up)
    if (z === Z0) { col(XC - 0.75, EAVE, z, DX0, EAVE + 0.16, z + CL + FR); col(DX1, EAVE, z, XC + 0.75, EAVE + 0.16, z + CL + FR); col(DX0, DY1, z, DX1, EAVE + 0.16, z + CL + FR); }
    else col(XC - 0.75, EAVE, z, XC + 0.75, EAVE + 0.16, z + CL + FR);
    col(XC - 0.4, EAVE + 0.16, z, XC + 0.4, EAVE + 0.32, z + CL + FR); }
  { const N = 16, a0 = X0 - S.OHE, a1 = X1 + S.OHE, w = (a1 - a0) / N;      // (the roof in steps under the felt, narrow enough that food on it sits on the felt within 2cm, not over or in it)
    for (let i = 0; i < N; i++) { const a = a0 + i * w, b = a + w; col(a, EAVE - 0.05, ZF, b, feltTop((a + b) / 2), Z1); } }
  return { floorAt: (x, z) => (x > X0 && x < X1 && z > Z0 && z < Z1) ? FL : null };      // (people stand on the boards: garden.js wraps room.floorAt with it)
}

// ---------------------------------------------------------------------------------------------------- the door
// ledged and braced, hung on T-hinges on the right-hand jamb, opened out past square and held there by a brick; the
// hasp hangs off its edge, the padlock hangs open on the staple. Returns the blockers' corners for the swing
export function shedDoor(k) {
  const S = SHED, { Z0, FL, DX0, DX1, DY1 } = S;
  reseed(523);
  const W = DX1 - DX0 - 0.006, H = DY1 - FL - 0.01, T = 0.021, LD = 0.024, th = 105 * Math.PI / 180;
  const hx = DX1 + 0.004, hz = Z0 - 0.008, Y0 = FL + 0.004;      // (the pins: on the jamb's edge, just proud of the face)
  const P = put(k, hx, hz, -th, Y0), last = (fn) => paint(k.parts[k.parts.length - 1], fn);      // (the leaf's own frame: shut, it runs along -x from the pins, its face to -z)
  const lzF = 0.008, lzB = lzF + T, n = 7, bw = W / n;
  const worn = (p, n2, c, t) => { c.multiplyScalar(t * (0.93 + 0.1 * noise2(p.x * 7 + p.z * 7, p.y * 3))); const foot = clamp01((0.4 - p.y) / 0.3); mix(c, 0x5a6844, foot * 0.4); };
  for (let i = 0; i < n; i++) { const t = 0.93 + rnd() * 0.1; P(bev(bw - 0.003, H, T, 0.0035), SAGE, PAINT, -0.002 - bw * (i + 0.5), H / 2, (lzF + lzB) / 2, [0, 0, 0], { gloss: 0.22, grain: UP }); last((p, n2, c) => worn(p, n2, c, t)); }
  const ys = [0.2, H / 2, H - 0.2];
  for (const y of ys) { P(bev(W - 0.06, 0.1, LD, 0.006), shade(SAGE, 0.9), PAINT, -0.002 - W / 2, y, lzB + LD / 2, [0, 0, 0], { gloss: 0.22, grain: XA }); last((p, n2, c) => worn(p, n2, c, 1)); }
  for (let j = 0; j < 2; j++) { const ax = -0.075, bx = -W + 0.075, ay = ys[j] + 0.065, by = ys[j + 1] - 0.065, L = Math.hypot(bx - ax, by - ay);      // (the braces climb from the hinge side)
    P(bev(L, 0.09, LD - 0.002, 0.005), shade(SAGE, 0.86), PAINT, (ax + bx) / 2, (ay + by) / 2, lzB + LD / 2, [0, 0, Math.atan2(by - ay, bx - ax)], { gloss: 0.22, grain: XA }); last((p, n2, c) => worn(p, n2, c, 1)); }
  // the latch side's wear: grubby round the handle, chipped along the edge
  for (let i = 0; i < 8; i++) P(bev(0.01 + rnd() * 0.03, 0.006 + rnd() * 0.02, 0.0015, 0.0006), [0x9a8a72, 0xb8a888, 0x7a6a58][i % 3], WOOD, -W + 0.02 + rnd() * 0.12, 0.3 + rnd() * (H - 0.5), lzF - 0.0008, [0, 0, (rnd() - 0.5) * 0.6], { gloss: 0.1 });
  // T-hinges on the face: the strap over the top and bottom ledges with its spear end and screws, the knuckle on the pin
  for (const y of [ys[0], ys[2]]) {
    P(bev(0.4, 0.03, 0.004, 0.0015), IRON, METAL, -0.205, y, lzF - 0.002, [0, 0, 0], { gloss: 0.35 });
    P(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 4).rotateX(Math.PI / 2), IRON, METAL, -0.405, y, lzF - 0.002, [0, 0, Math.PI / 4], { gloss: 0.35 });
    P(new THREE.CylinderGeometry(0.0085, 0.0085, 0.1, 10), IRON, METAL, 0, y, 0, [0, 0, 0], { gloss: 0.35 });
    for (const t of [-0.08, -0.18, -0.28, -0.37]) P(turned([[0.005, 0], [0.003, 0.0022], [0, 0.0028]], 6).rotateX(-Math.PI / 2), 0x3a3a3a, METAL, t, y, lzF - 0.004, [0, 0, 0], { gloss: 0.5 });
    // (the plate on the jamb's facing, which stays put)
    k.parts.push(sp(bev(0.04, 0.12, 0.004, 0.0015), IRON, METAL, [DX1 + 0.026, Y0 + y, Z0 - 0.014], [0, 0, 0], { gloss: 0.35 }));
    for (const dy of [-0.04, 0.04]) k.parts.push(sp(turned([[0.005, 0], [0.003, 0.0022], [0, 0.0028]], 6).rotateX(-Math.PI / 2), 0x3a3a3a, METAL, [DX1 + 0.026, Y0 + y + dy, Z0 - 0.016], [0, 0, 0], { gloss: 0.5 })); }
  // a D-pull on the face, the hasp hanging down off the edge
  { const lx = -W + 0.09, y = 1.0;
    for (const dy of [-0.075, 0.075]) P(turned([[0.012, 0], [0.011, 0.006], [0.006, 0.01], [0, 0.011]], 10).rotateX(-Math.PI / 2), IRON, METAL, lx, y + dy, lzF, [0, 0, 0], { gloss: 0.4 });
    P(ring(0.075, 0.0065, 14, 6, Math.PI).rotateZ(-Math.PI / 2).scale(0.45, 1, 1).rotateY(Math.PI / 2), IRON, METAL, lx, y, lzF - 0.006, [0, 0, 0], { gloss: 0.4 });
    P(bev(0.035, 0.17, 0.004, 0.0015), IRON, METAL, -W + 0.03, 1.14 - 0.085, lzF - 0.004, [0, 0, 0.05], { gloss: 0.4 });
    P(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 8), IRON, METAL, -W + 0.03, 1.14, lzF - 0.006, [0, 0, Math.PI / 2], { gloss: 0.4 });
    P(bev(0.012, 0.03, 0.006, 0.002), 0x0a0a0a, METAL, -W + 0.03, 1.14 - 0.13, lzF - 0.0065, [0, 0, 0.05], { gloss: 0.4 }); }
  // the staple on the other jamb's facing, the padlock hung open on it
  { const x = DX0 - 0.035, y = Y0 + 1.14, z = Z0 - 0.012;
    k.parts.push(sp(bev(0.03, 0.07, 0.004, 0.0015), IRON, METAL, [x, y, z - 0.002], [0, 0, 0], { gloss: 0.4 }));
    k.parts.push(sp(ring(0.012, 0.003, 10, 5, Math.PI).rotateX(-Math.PI / 2), IRON, METAL, [x, y, z - 0.004], [0, 0, 0], { gloss: 0.4 }));
    const lz = z - 0.0105, top = y - 0.008, body = y - 0.06;      // (the shackle up through the staple's loop, one leg sprung out of the body)
    k.parts.push(sp(ring(0.0105, 0.0026, 12, 5, Math.PI), 0xb8bcc0, METAL, [x, top, lz], [0, 0, 0], { gloss: 0.8 }));
    k.parts.push(sp(rodG([x - 0.0105, top, lz], [x - 0.0105, body + 0.012, lz], 0.0026, 6), 0xb8bcc0, METAL, [0, 0, 0], [0, 0, 0], { gloss: 0.8 }));
    k.parts.push(sp(rodG([x + 0.0105, top, lz], [x + 0.0105, body + 0.028, lz], 0.0026, 6), 0xb8bcc0, METAL, [0, 0, 0], [0, 0, 0], { gloss: 0.8 }));
    k.parts.push(sp(bev(0.04, 0.036, 0.017, 0.004, 2), 0xb08a30, METAL, [x, body - 0.006, lz], [0, 0, 0], { gloss: 0.7 }));
    k.parts.push(sp(bev(0.006, 0.012, 0.002, 0.001), 0x2a2a2a, METAL, [x, body - 0.012, lz - 0.0092], [0, 0, 0], { gloss: 0.4 })); }
  // the brick that keeps it from blowing shut, stood on end against the boards near the far edge
  P(bev(0.065, 0.215, 0.1025, 0.006, 2), 0x9a4a32, STONE, -0.6, 0.1075 - Y0, lzB + 0.0335, [0, Math.PI / 2 + 0.08, 0], { gloss: 0.08 });
  last((p, n2, c) => { c.multiplyScalar(0.85 + 0.25 * noise2(p.x * 30 + p.y * 9, p.z * 30)); if (Math.abs(n2.y) > 0.5) mix(c, 0xb8b0a0, 0.4); });
  // what stops you: the leaf in three short lengths along its swing (slim margins: the doorway stays open)
  const c = Math.cos(-th), s = Math.sin(-th), w = (lx, lz) => [hx + lx * c + lz * s, hz - lx * s + lz * c];
  for (let j = 0; j < 3; j++) { const a = -0.002 - W * j / 3, b = -0.002 - W * (j + 1) / 3, pts = [w(a, lzF - 0.008), w(a, lzB + LD), w(b, lzF - 0.008), w(b, lzB + LD)];
    k.blockers.push({ x0: Math.min(...pts.map(q => q[0])), x1: Math.max(...pts.map(q => q[0])), z0: Math.min(...pts.map(q => q[1])), z1: Math.max(...pts.map(q => q[1])), y1: DY1, pad: 0.15 }); }
  for (let j = 0; j < 6; j++) { const a = w(-0.002 - W * j / 6, (lzF + lzB) / 2), b = w(-0.002 - W * (j + 1) / 6, (lzF + lzB) / 2);      // (and food bounces off it: thin lengths)
    k.colliders.push({ min: V3(Math.min(a[0], b[0]) - 0.012, Y0, Math.min(a[1], b[1])), max: V3(Math.max(a[0], b[0]) + 0.012, Y0 + H, Math.max(a[1], b[1])) }); }
}

// ---------------------------------------------------------------------------------------------------- inside
// small things, each a few merged parts; G places a geometry made at the origin (rot, then pos)
const G = (k, geo, col, kind, pos, rot = [0, 0, 0], o = {}) => k.parts.push(sp(geo, col, kind, pos, rot, o));
// a plant pot (open, a rolled rim, darker inside): rt the rim's radius, h its height
const potGeo = (rt, h, thin = false) => { const rb = rt * 0.74, rr = thin ? 0.0025 : 0.005;
  return turned([[0.001, 0], [rb, 0], [rt - 0.002, h - 0.018], [rt + rr, h - 0.016], [rt + rr, h], [rt - 0.004, h], [rt - 0.007, h - 0.02], [rb - 0.006, 0.008], [0.001, 0.008]], 16); };
// a paint tin: the body, its label (the colour on the tin), the lid's rim, the handle; drip: a dried run of the paint down it
function tin(k, x, y, z, r, h, label, { lid = 0xa8acb0, drip = null, handle = true, ry = 0 } = {}) {
  G(k, new THREE.CylinderGeometry(r, r, h, 18), 0xa8acb0, METAL, [x, y + h / 2, z], [0, ry, 0], { gloss: 0.6 });
  G(k, new THREE.CylinderGeometry(r + 0.0008, r + 0.0008, h * 0.68, 18, 1, true), label, PAINT, [x, y + h * 0.44, z], [0, ry, 0], { gloss: 0.35 });
  G(k, new THREE.CylinderGeometry(r + 0.0012, r + 0.0012, h * 0.12, 18, 1, true, ry, Math.PI * 0.5), 0xf0f0ea, PAINT, [x, y + h * 0.5, z], [0, 0, 0], { gloss: 0.35 });      // (the white panel of the label)
  G(k, ring(r - 0.003, 0.0028, 20, 5).rotateX(Math.PI / 2), lid, METAL, [x, y + h, z], [0, 0, 0], { gloss: 0.6 });
  if (handle) G(k, ring(r * 0.98, 0.0016, 16, 4, Math.PI), 0x7a7e82, METAL, [x, y + h - 0.02, z], [0, ry + Math.PI / 2, -0.5], { gloss: 0.5 });
  if (drip != null) { G(k, ring(r - 0.003, 0.0034, 20, 5).rotateX(Math.PI / 2), drip, PAINT, [x, y + h + 0.001, z], [0, 0, 0], { gloss: 0.5 });
    for (const [a, L] of [[ry + 0.3, 0.07], [ry + 0.7, 0.12], [ry + 1.1, 0.04]]) G(k, new THREE.CapsuleGeometry(0.004, L, 3, 6), drip, PAINT, [x + Math.sin(a) * (r + 0.0015), y + h - L / 2 - 0.004, z + Math.cos(a) * (r + 0.0015)], [0, 0, 0], { gloss: 0.5, scl: [1, 1, 0.5] }); }
}
// a cardboard box (flaps folded in or one up, a tape seam, a white label), w x h x d, turned ry
function cardBox(k, x, y, z, w, h, d, ry, { col = 0xb08a5a, flap = 0, tape = true, seed = 1 } = {}) {
  reseed(seed * 97 + 13);
  const P = put(k, x, z, ry, y);
  P(bev(w, h, d, 0.004), col, PLAIN, 0, h / 2, 0, [0, 0, 0], { gloss: 0.05 });
  paint(k.parts[k.parts.length - 1], (p, n, c) => { c.multiplyScalar(0.9 + 0.14 * noise2(p.x * 8 + seed, p.y * 8 + p.z * 8)); if (n.y > 0.5) mix(c, 0x9a9488, 0.35); });      // (dust on the top)
  if (tape) P(bev(0.05, 0.0012, d + 0.002, 0.0005), 0xc8b88a, PLAIN, 0, h + 0.0006, 0, [0, 0, 0], { gloss: 0.6 });
  P(bev(w * 0.35, h * 0.22, 0.0012, 0.0005), 0xeeeae0, PLAIN, -w * 0.15, h * 0.55, -d / 2 - 0.0006, [0, 0, 0], { gloss: 0.1 });
  if (flap) { const L = d * 0.48, f = 0.35; P(bev(w - 0.01, 0.003, L, 0.001), shade(col, 1.06), PLAIN, 0, h + Math.cos(f) * L / 2, -d / 2 - Math.sin(f) * L / 2, [Math.PI / 2 - f, 0, 0], { gloss: 0.05 }); }
}
// a plastic sack w x h x d (stood up, its front -z; tilt: leant back; ry: turned; lying: on its back) at (x, y, z) its
// middle: the faces pillowed out, a printed band and a picture of what's in it on the front, following the pillow
function sack(k, x, y, z, w, h, d, ry, tilt, col, { lying = false, band = 0xdcd8c8, pic = 0x3f8a36 } = {}) {
  const B = lying ? 0.022 : 0.032, bulge = (g, both) => { const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) { const px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i), f = Math.max(0, 1 - (px / (w / 2)) ** 2) * Math.max(0, 1 - (py / (h / 2)) ** 2);
      const pinch = lying ? 1 : 1 - 0.7 * clamp01((py - h / 2 + 0.06) / 0.06);      // (the top's heat-sealed seam)
      if (pz < 0 || both) pa.setZ(i, (pz + (pz < 0 ? -1 : 1) * B * f) * pinch); }
    g.computeVertexNormals(); return g; };
  const place = (g) => { g.rotateX(lying ? Math.PI / 2 : tilt); g.rotateY(ry); g.translate(x, y, z); return g; };
  k.parts.push(sp(place(bulge(new THREE.BoxGeometry(w, h, d, 6, 8, 1), !lying)), col, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.45 }));
  const onFront = (g, px, py, dz, c) => { g.rotateY(Math.PI); g.translate(px, py, -d / 2 - dz); k.parts.push(sp(place(bulge(g, false)), c, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.4 })); };
  const front = (pw, ph, py, c) => onFront(new THREE.PlaneGeometry(pw, ph, 6, 2), 0, py, 0.0015, c);
  front(w * 0.94, h * 0.12, h * 0.2, band); front(w * 0.3, h * 0.05, -h * 0.3, band);
  // the picture on the front (no name: a sack of compost says what it is with a picture): a cream oval, a mound of soil
  // with a seedling's two leaves out of it
  onFront(new THREE.CircleGeometry(1, 24).scale(w * 0.21, h * 0.115, 1), 0, -h * 0.08, 0.0015, band);
  onFront(new THREE.CircleGeometry(1, 16, 0, Math.PI).scale(w * 0.13, h * 0.04, 1), 0, -h * 0.14, 0.0025, 0x5a3a22);
  onFront(new THREE.PlaneGeometry(0.004, h * 0.07), 0, -h * 0.1, 0.0026, pic);
  for (const sd of [-1, 1]) onFront(new THREE.CircleGeometry(1, 12).scale(w * 0.055, h * 0.022, 1).rotateZ(sd * 0.55), sd * w * 0.045, -h * 0.055, 0.0027, pic);
}
// a long-handled tool, made along its shaft: a = the head end, b = the grip end, side = the head's broad way (world)
function longTool(k, kind, a, b, side) {
  const A = V3(...a), d = V3(...b).sub(A), L = d.length(); d.normalize();
  const sv = V3(...side); sv.sub(d.clone().multiplyScalar(sv.dot(d))).normalize(); const nv = V3(0, 0, 0).crossVectors(sv, d).normalize();
  const M = new THREE.Matrix4().makeBasis(sv, d, nv).setPosition(A);
  const T = (geo, col, kd, lx, ly, lz, rot = [0, 0, 0], gloss) => { geo.rotateX(rot[0]); geo.rotateY(rot[1]); geo.rotateZ(rot[2]); geo.translate(lx, ly, lz); geo.applyMatrix4(M); const g = sp(geo, col, kd, [0, 0, 0], [0, 0, 0], gloss != null ? { gloss } : {}); k.parts.push(col === TOOL ? paint(g, worn) : g); };
  const shaft = (y0, y1, r = 0.016, col = ASH) => { T(new THREE.CylinderGeometry(r, r, y1 - y0, 10), col, WOOD, 0, (y0 + y1) / 2, 0, [0, 0, 0], 0.3); T(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.16, 10, 1, true), 0x6a4422, WOOD, 0, y1 - 0.3, 0, [0, 0, 0], 0.2); };      // (and the dark band where hands go)
  const dGrip = (y) => { const BK = 0x1c1c1c; T(new THREE.CylinderGeometry(0.019, 0.017, 0.05, 10), BK, PLAIN, 0, y - 0.035, 0, [0, 0, 0], 0.4);      // (a D handle: the socket over the shaft, the prongs, the grip)
    for (const sd of [-1, 1]) { T(rodG([0, y - 0.03, 0], [sd * 0.05, y + 0.03, 0], 0.009, 6), BK, PLAIN, 0, 0, 0, [0, 0, 0], 0.4); T(rodG([sd * 0.05, y + 0.03, 0], [sd * 0.05, y + 0.1, 0], 0.009, 6), BK, PLAIN, 0, 0, 0, [0, 0, 0], 0.4);
      T(new THREE.SphereGeometry(0.0092, 6, 4), BK, PLAIN, sd * 0.05, y + 0.03, 0, [0, 0, 0], 0.4); }
    T(new THREE.CylinderGeometry(0.013, 0.013, 0.118, 10), BK, PLAIN, 0, y + 0.1, 0, [0, 0, Math.PI / 2], 0.4); };
  if (kind === 'spade') { T(bev(0.18, 0.27, 0.012, 0.004), TOOL, METAL, 0, 0.135, 0, [0, 0, 0], 0.55); T(new THREE.CylinderGeometry(0.02, 0.026, 0.1, 10), TOOL, METAL, 0, 0.32, 0, [0, 0, 0], 0.55);
    for (const s of [-1, 1]) T(bev(0.07, 0.012, 0.03, 0.003), TOOL, METAL, s * 0.05, 0.268, 0, [0, 0, 0], 0.55);
    T(new THREE.SphereGeometry(0.03, 8, 5), 0x4a3424, STONE, 0.02, 0.04, 0.008, [0, 0, 0], 0.1); shaft(0.36, L - 0.12); dGrip(L - 0.12); }
  else if (kind === 'fork') { for (let i = 0; i < 4; i++) T(bev(0.008, 0.26, 0.008, 0.002), TOOL, METAL, -0.075 + i * 0.05, 0.13, 0, [0, 0, 0], 0.55);
    T(bev(0.19, 0.03, 0.02, 0.006), TOOL, METAL, 0, 0.27, 0, [0, 0, 0], 0.55); T(new THREE.CylinderGeometry(0.02, 0.026, 0.1, 10), TOOL, METAL, 0, 0.33, 0, [0, 0, 0], 0.55); shaft(0.37, L - 0.12); dGrip(L - 0.12); }
  else if (kind === 'broom') { T(bev(0.42, 0.05, 0.065, 0.008), 0x8a5a30, WOOD, 0, 0.115, 0, [0, 0, 0], 0.3);
    for (let i = 0; i < 9; i++) T(bev(0.04, 0.09, 0.05, 0.004), [0x2a2a28, 0x34322e, 0x24221f][i % 3], FABRIC, -0.18 + i * 0.045, 0.045, (i % 2) * 0.004, [0, 0, (i - 4) * 0.02], 0.05);
    T(bev(0.05, 0.05, 0.03, 0.005), TOOL, METAL, 0, 0.16, 0.0, [0, 0, 0], 0.5); shaft(0.14, L, 0.014); }
  else if (kind === 'fan') { const y0 = 0.0, yA = 0.34;      // (a springbok rake: wire tines fanned out from the shaft's end, a cross wire)
    for (let i = 0; i < 17; i++) { const t = (i / 16 - 0.5), tip = [t * 0.48, y0, 0], root = [t * 0.05, yA, 0];
      const g = rodG(tip, root, 0.0022, 4); T(g, TOOL, METAL, 0, 0, 0, [0, 0, 0], 0.6); T(rodG([t * 0.48, y0, 0], [t * 0.48, y0 - 0.02, 0.025], 0.0022, 4), TOOL, METAL, 0, 0, 0, [0, 0, 0], 0.6); }
    T(rodG([-0.17, 0.11, 0], [0.17, 0.11, 0], 0.003, 4), TOOL, METAL, 0, 0, 0, [0, 0, 0], 0.6); T(new THREE.CylinderGeometry(0.018, 0.022, 0.07, 10), TOOL, METAL, 0, yA + 0.02, 0, [0, 0, 0], 0.5); shaft(yA + 0.05, L, 0.014); }
  else if (kind === 'hoe') { T(bev(0.13, 0.055, 0.004, 0.0015), TOOL, METAL, 0, 0.03, 0, [0, 0, 0], 0.55);
    for (const s of [-1, 1]) T(rodG([s * 0.06, 0.05, 0], [s * 0.012, 0.16, 0], 0.005, 6), TOOL, METAL, 0, 0, 0, [0, 0, 0], 0.55);
    T(new THREE.CylinderGeometry(0.018, 0.022, 0.07, 10), TOOL, METAL, 0, 0.19, 0, [0, 0, 0], 0.5); shaft(0.22, L, 0.014); }
  else if (kind === 'rake') { T(bev(0.36, 0.022, 0.02, 0.005), TOOL, METAL, 0, 0.0, 0, [0, 0, 0], 0.55);
    for (let i = 0; i < 14; i++) T(bev(0.006, 0.006, 0.075, 0.0015), TOOL, METAL, -0.169 + i * 0.026, 0.0, 0.045, [0, 0, 0], 0.55);
    for (const s of [-1, 1]) T(rodG([s * 0.13, 0.008, 0], [s * 0.012, 0.13, 0], 0.0045, 6), TOOL, METAL, 0, 0, 0, [0, 0, 0], 0.55);
    T(new THREE.CylinderGeometry(0.018, 0.022, 0.07, 10), TOOL, METAL, 0, 0.16, 0, [0, 0, 0], 0.5); shaft(0.19, L, 0.014); }
}
// a gallows shelf bracket on the back wall (its face at z, facing -z): the arm out along -z under the shelf, the upright
// down the wall, the strut from low on the upright to the arm's end, screws through the upright
function bracket(k, x, y, z, reach) {
  G(k, bev(0.025, 0.004, reach, 0.0015), 0x5e6266, METAL, [x, y - 0.002, z - reach / 2], [0, 0, 0], { gloss: 0.45 });
  G(k, bev(0.025, reach, 0.004, 0.0015), 0x5e6266, METAL, [x, y - reach / 2, z - 0.002], [0, 0, 0], { gloss: 0.45 });
  const L = Math.hypot(reach * 0.8, reach * 0.8); G(k, bev(0.02, L, 0.004, 0.0015), 0x5e6266, METAL, [x, y - reach * 0.4, z - reach * 0.4], [-Math.PI / 4, 0, 0], { gloss: 0.45 });
  for (const dy of [0.04, reach - 0.03]) G(k, turned([[0.005, 0], [0.003, 0.0022], [0, 0.0028]], 6).rotateX(-Math.PI / 2), 0x3a3a3a, METAL, [x, y - dy, z - 0.004], [0, 0, 0], { gloss: 0.5 });
}

export function shedStore(k) {
  const S = SHED, { FL, IX0, IX1, IZ0, IZ1, XC, WZ0, WZ1, WY0 } = S, i0 = k.parts.length;
  reseed(733);
  const blk = (x0, x1, z0, z1, y1) => k.blockers.push({ x0, x1, z0, z1, y1 }), col = (x0, y0, z0, x1, y1, z1) => k.colliders.push({ min: V3(x0, y0, z0), max: V3(x1, y1, z1) });
  const WOODB = 0xa88660;
  // ---- the potting bench under the window: legs, rails, a slatted shelf under, a boarded top worn and soil-stained
  const BX0 = IX0, BX1 = 4.86, BZ0 = -9.25, BZ1 = -7.66, BT = FL + 0.9;
  { const wood = (w, h, d, x, y, z, grain = UP, c = shade(WOODB, 0.9 + rnd() * 0.14)) => G(k, bev(w, h, d, 0.004), c, WOOD, [x, y, z], [0, 0, 0], { gloss: 0.2, grain });
    for (const x of [BX0 + 0.035, BX1 - 0.035]) for (const z of [BZ0 + 0.035, BZ1 - 0.035]) wood(0.07, BT - 0.032 - FL, 0.07, x, (FL + BT - 0.032) / 2, z);
    for (const x of [BX0 + 0.011, BX1 - 0.011]) wood(0.022, 0.1, BZ1 - BZ0 - 0.14, x, BT - 0.082, (BZ0 + BZ1) / 2, ZA);
    for (const z of [BZ0 + 0.011, BZ1 - 0.011]) wood(BX1 - BX0 - 0.14, 0.1, 0.022, (BX0 + BX1) / 2, BT - 0.082, z, XA);
    for (const z of [BZ0 + 0.035, BZ1 - 0.035]) wood(BX1 - BX0 - 0.14, 0.05, 0.03, (BX0 + BX1) / 2, 0.275, z, XA);      // (the shelf's bearers)
    for (let i = 0; i < 4; i++) wood(0.09, 0.022, BZ1 - BZ0 - 0.02, BX0 + 0.07 + 0.045 + i * 0.1075, 0.311, (BZ0 + BZ1) / 2, ZA);      // (between the legs, on the bearers)
    for (let i = 0; i < 3; i++) { const x = BX0 + 0.092 + i * 0.184; G(k, new THREE.BoxGeometry(0.181, 0.032, BZ1 - BZ0 + 0.01, 2, 1, 14), shade(WOODB, 0.95 + rnd() * 0.08), WOOD, [x, BT - 0.016, (BZ0 + BZ1) / 2], [0, 0, 0], { gloss: 0.15, grain: ZA });
      paint(k.parts[k.parts.length - 1], (p, n, c) => { c.multiplyScalar(0.88 + 0.16 * noise2(p.z * 4 + i, p.x * 9)); if (n.y > 0.5) { mix(c, 0x5a4632, clamp01(noise2(p.z * 3.1 + 2, p.x * 6) - 0.45) * 1.6); mix(c, 0x3e3226, Math.exp(-((p.z + 8.25) ** 2 + (p.x - 4.52) ** 2) / 0.02) * 0.5); } }); }      // (soil worked into it)
    blk(BX0, BX1 + 0.02, BZ0 - 0.02, IZ1, BT + 0.01); col(BX0, BT - 0.032, BZ0, BX1, BT, BZ1); col(BX0 + 0.02, 0.3, BZ0 + 0.02, BX1 - 0.02, 0.322, BZ1 - 0.02); }
  // on the bench: a seed tray, the pots, the trowel and hand fork, twine, gloves, a jar of screws, secateurs, a mug
  { const y = BT;
    G(k, bev(0.22, 0.055, 0.36, 0.006), 0x1c1c1c, PLAIN, [4.54, y + 0.0275, -8.2], [0, 0.06, 0], { gloss: 0.3 });
    G(k, new THREE.BoxGeometry(0.2, 0.004, 0.34, 6, 1, 9), 0x3e2e22, STONE, [4.54, y + 0.05, -8.2], [0, 0.06, 0], { gloss: 0.05 });
    for (let i = 0; i < 14; i++) { const lx = -0.075 + (i % 4) * 0.05 + (rnd() - 0.5) * 0.02, lz = -0.15 + Math.floor(i / 4) * 0.085 + (rnd() - 0.5) * 0.02, h = 0.018 + rnd() * 0.022;      // (seedlings up in rows)
      const sx = 4.54 + lx * Math.cos(0.06) + lz * Math.sin(0.06), sz = -8.2 - lx * Math.sin(0.06) + lz * Math.cos(0.06), sy = y + 0.052, a = rnd() * 3;
      G(k, rodG([sx, sy, sz], [sx, sy + h, sz], 0.0012, 3), 0x8ab060, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.2 });
      for (const sd of [-1, 1]) G(k, new THREE.CircleGeometry(0.007, 6).scale(1.6, 1, 1).translate(sd * 0.01, 0, 0).rotateX(-Math.PI / 2 + 0.3).rotateY(a), 0x5a9a3a, FABRIC, [sx, sy + h, sz], [0, 0, 0], { gloss: 0.2 }); }
    paint(k.parts[k.parts.length - 1], (p, n, c) => c.multiplyScalar(0.8 + 0.35 * noise2(p.x * 40, p.z * 40)));
    for (let i = 0; i < 4; i++) G(k, bev(0.2, 0.012, 0.003, 0.001), 0x161616, PLAIN, [4.54 + Math.sin(0.06) * (-0.12 + i * 0.08), y + 0.054, -8.2 - 0.12 + i * 0.08], [0, 0.06, 0], { gloss: 0.3 });
    for (let i = 0; i < 6; i++) G(k, potGeo(0.072, 0.115, true), 0x161616, PLAIN, [4.5 + i * 0.003, y + i * 0.012, -7.765 + i * 0.002], [0, 0, 0], { gloss: 0.35 });      // (black pots, nested)
    for (let i = 0; i < 3; i++) G(k, potGeo(0.068, 0.12), 0xa8573a, STONE, [4.45, y + i * 0.022, -9.1], [0, 0, 0], { gloss: 0.08 });
    G(k, potGeo(0.055, 0.1).translate(0, -0.05, 0).rotateX(-Math.PI / 2 + 0.19).rotateY(-0.6), 0xb0603e, STONE, [4.71, y + 0.0495, -8.55], [0, 0, 0], { gloss: 0.08 });      // (a little one on its side, cracked: on its rim and foot, mouth to the door)
    { const ax = [0.565, 0.187, -0.825], at = (t, up) => [4.71 + ax[0] * t, y + 0.0495 + ax[1] * t + up, -8.55 + ax[2] * t];      // (along the pot's top: the crack)
      G(k, rodG(at(-0.035, 0.0505), at(0.0, 0.0525), 0.0011, 4), 0x2a1a12, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.1 }); G(k, rodG(at(0.0, 0.0525), at(0.04, 0.056), 0.0011, 4), 0x2a1a12, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.1 }); }
    // trowel and hand fork
    { const P = put(k, 4.66, -9.0, 0.5, y); P(new THREE.ConeGeometry(0.035, 0.14, 12).scale(1, 1, 0.12), TOOL, METAL, 0, 0.004, 0.07, [Math.PI / 2, 0, 0], { gloss: 0.55 });
      P(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 6), TOOL, METAL, 0, 0.01, -0.02, [Math.PI / 2 - 0.15, 0, 0], { gloss: 0.5 }); P(new THREE.CylinderGeometry(0.016, 0.014, 0.12, 10), 0x2e6a2e, PLAIN, 0, 0.016, -0.1, [Math.PI / 2, 0, 0], { gloss: 0.4 }); }
    { const P = put(k, 4.6, -8.82, -0.4, y); for (let i = 0; i < 3; i++) P(new THREE.CylinderGeometry(0.004, 0.003, 0.09, 5), TOOL, METAL, -0.02 + i * 0.02, 0.005, 0.055, [Math.PI / 2, 0, 0], { gloss: 0.55 });
      P(bev(0.05, 0.006, 0.015, 0.002), TOOL, METAL, 0, 0.006, 0.01, [0, 0, 0], { gloss: 0.55 }); P(new THREE.CylinderGeometry(0.015, 0.013, 0.11, 10), 0x2e6a2e, PLAIN, 0, 0.015, -0.06, [Math.PI / 2, 0, 0], { gloss: 0.4 }); }
    G(k, new THREE.SphereGeometry(0.042, 12, 9), 0x4f7a3a, FABRIC, [4.5, y + 0.04, -8.55], [0, 0, 0], { gloss: 0.05, scl: [1, 0.9, 1.15] });      // (a ball of twine, its end trailing)
    G(k, rodG([4.52, y + 0.02, -8.51], [4.58, y + 0.003, -8.44], 0.0015, 4), 0x4f7a3a, FABRIC, [0, 0, 0], [0, 0, 0], { gloss: 0.05 });
    for (const [gx, gz, gr] of [[4.64, -8.12, 0.3], [4.7, -8.02, -0.2]]) { const P = put(k, gx, gz, gr, y);      // (a pair of gloves, curled from the last time)
      P(bev(0.085, 0.016, 0.1, 0.007, 2), 0x6a8a4a, FABRIC, 0, 0.008, 0, [0, 0, 0], { gloss: 0.05 });
      for (let f = 0; f < 4; f++) P(new THREE.CapsuleGeometry(0.0085, 0.05, 3, 6), 0x6a8a4a, FABRIC, -0.03 + f * 0.02, 0.009, 0.075 + (f % 2) * 0.006, [Math.PI / 2 - 0.15, 0, 0], { gloss: 0.05 });
      P(new THREE.CapsuleGeometry(0.009, 0.04, 3, 6), 0x6a8a4a, FABRIC, 0.05, 0.009, 0.02, [Math.PI / 2, 0.9, 0], { gloss: 0.05 });
      P(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 12, 1, true), 0x3a3a3a, FABRIC, 0, 0.01, -0.06, [Math.PI / 2, 0, 0], { gloss: 0.1, scl: [1, 1, 0.4] }); }
    G(k, new THREE.CylinderGeometry(0.036, 0.036, 0.1, 14), 0xa8b8b0, GLAZE, [4.46, y + 0.05, -8.83], [0, 0, 0], { gloss: 0.8 });
    G(k, new THREE.CylinderGeometry(0.032, 0.032, 0.065, 10), 0x6a6e72, METAL, [4.46, y + 0.034, -8.83], [0, 0, 0], { gloss: 0.4 });
    G(k, new THREE.CylinderGeometry(0.038, 0.038, 0.014, 14), 0xb08a30, METAL, [4.46, y + 0.107, -8.83], [0, 0, 0], { gloss: 0.7 });
    { const P = put(k, 4.76, -8.36, 0.9, y); for (const s of [-1, 1]) P(new THREE.CapsuleGeometry(0.008, 0.11, 3, 6), 0xc0281e, PLAIN, s * 0.014, 0.009, -0.03, [Math.PI / 2, 0, s * 0.1], { gloss: 0.5 });
      P(bev(0.016, 0.004, 0.06, 0.001), STEEL, METAL, 0.004, 0.0036, 0.06, [0, 0, 0], { gloss: 0.6 }); P(bev(0.012, 0.004, 0.055, 0.001), 0x9a9ea2, METAL, -0.004, 0.0076, 0.058, [0, 0.12, 0], { gloss: 0.6 });
      P(new THREE.CylinderGeometry(0.0062, 0.0062, 0.0165, 10), 0x5a5e62, METAL, 0.001, 0.0095, 0.034, [0, 0, 0], { gloss: 0.55 }); }      // (the pivot bolt)
    G(k, turned([[0.001, 0], [0.038, 0], [0.042, 0.095], [0.038, 0.095], [0.035, 0.008], [0.001, 0.008]], 16), 0x2a5a8a, GLAZE, [4.76, y, -7.86], [0, 0, 0], { gloss: 0.7 });      // (a mug, left from the last cup of tea, its ring on the top)
    G(k, ring(0.025, 0.006, 10, 5, Math.PI * 1.3).rotateZ(-0.65), 0x2a5a8a, GLAZE, [4.76 + 0.045, y + 0.05, -7.86], [0, 0, 0], { gloss: 0.7 });
    G(k, new THREE.RingGeometry(0.0315, 0.0365, 28, 1).rotateX(-Math.PI / 2), 0x4a3424, PLAIN, [4.78, y + 0.0008, -7.97], [0, 0, 0], { gloss: 0.3 }); }
  // under it: a toolbox, a stack of clay pots, a folded sack; a bag of compost on the floor
  { const y = 0.322;
    { const P = put(k, 4.55, -8.95, Math.PI / 2 + 0.05, y); P(bev(0.42, 0.13, 0.2, 0.012), 0xb52a22, PLAIN, 0, 0.065, 0, [0, 0, 0], { gloss: 0.45 }); P(bev(0.43, 0.055, 0.205, 0.015), 0x1a1a1a, PLAIN, 0, 0.155, 0, [0, 0, 0], { gloss: 0.4 });
      P(bev(0.16, 0.022, 0.03, 0.008), 0x1a1a1a, PLAIN, 0, 0.19, 0, [0, 0, 0], { gloss: 0.4 }); for (const s of [-1, 1]) P(bev(0.03, 0.04, 0.008, 0.003), 0x8a8e92, METAL, s * 0.15, 0.12, -0.104, [0, 0, 0], { gloss: 0.6 }); }
    for (let i = 0; i < 4; i++) G(k, potGeo(0.08, 0.14), 0xa8573a, STONE, [4.58, y + i * 0.025, -8.25], [0, 0, 0], { gloss: 0.08 });
    G(k, bev(0.32, 0.03, 0.26, 0.012, 2), 0x9a8058, FABRIC, [4.55, y + 0.015, -7.86], [0, 0.1, 0], { gloss: 0.04 });
    sack(k, 4.55, FL + 0.065, -8.7, 0.4, 0.52, 0.13, 0.04, 0, 0x2a7a3a, { lying: true }); }      // (a bag of compost, flat on its back)
  // ---- by the door, where they're grabbed: a spade, a fork and the yard broom, leant in the corner on the noggin
  { const lean = (foot, rest, L) => { const d = V3(rest[0] - foot[0], rest[1] - foot[1], rest[2] - foot[2]).normalize(); return [foot, [foot[0] + d.x * L, foot[1] + d.y * L, foot[2] + d.z * L]]; };
    { const [a, b] = lean([4.6, FL, -9.45], [IX0 + 0.017, 0.94, -9.45], 1.0); longTool(k, 'spade', a, b, [0, 0, 1]); }      // (its handle up in the side wall's bay)
    { const [a, b] = lean([4.42, FL, -9.4], [4.42, 0.94, IZ0 + 0.017], 1.0); longTool(k, 'fork', a, b, [1, 0, 0]); }
    { const [a, b] = lean([4.56, FL, -9.62], [4.56, 0.94, IZ0 + 0.015], 1.42); longTool(k, 'broom', a, b, [1, 0, 0]); }      // (stood on its head, near upright)
    blk(IX0, 4.8, IZ0, -9.33, 1.6); }
  // ---- the east wall: a rail of hooks with the long tools hung up by their heads, the hose on its hanger by the door,
  // the extension reel; the petrol can and a tub of lawn feed on the floor under them
  { const wx = IX1, ry = 1.5;
    G(k, bev(0.022, 0.07, 1.3, 0.004), shade(FRAMEW, 0.9), WOOD, [wx - 0.011, ry, -8.85], [0, 0, 0], { gloss: 0.2, grain: ZA });
    for (const z of [-9.38, -9.02, -8.66, -8.32]) for (const s of [-1, 1]) G(k, rodG([wx - 0.022, ry + 0.01, z + s * 0.05], [wx - 0.09, ry + 0.03, z + s * 0.05], 0.004, 6), 0x5a5e62, METAL, [0, 0, 0], [0, 0, 0], { gloss: 0.5 });
    longTool(k, 'fan', [wx - 0.07, ry + 0.33, -9.02], [wx - 0.035, 0.36, -9.02], [0, 0, 1]);
    longTool(k, 'hoe', [wx - 0.075, ry + 0.17, -8.66], [wx - 0.04, 0.32, -8.66], [0, 0, 1]);
    longTool(k, 'rake', [wx - 0.075, ry + 0.06, -8.32], [wx - 0.04, 0.14, -8.32], [0, 0, 1]);
    // the hose, looped on its hanger, the gun hanging off the end
    k.parts.push(paint(sp(bev(0.044, 0.044, 0.5065, 0.0025), shade(FRAMEW, 0.97), WOOD, [wx + 0.022, 1.15, -9.39525], [0, 0, 0], { gloss: 0.18, grain: ZA }), (p, n, c) => lit(p, c.multiplyScalar(0.9 + 0.16 * noise2(p.x * 3 + p.z * 3, p.y * 4)))));      // (a noggin put in between the studs to screw it to)
    G(k, bev(0.012, 0.16, 0.06, 0.003), 0x2a5a2a, PLAIN, [wx - 0.006, 1.15, -9.4], [0, 0, 0], { gloss: 0.4 });
    G(k, bev(0.11, 0.02, 0.05, 0.006), 0x2a5a2a, PLAIN, [wx - 0.065, 1.24, -9.4], [0, 0, -0.25], { gloss: 0.4 });
    for (let i = 0; i < 7; i++) G(k, ring(0.16 + (i % 2) * 0.006, 0.0095, 22, 5), shade(0x3a8a3a, 0.92 + (i % 3) * 0.05), PLAIN, [wx - 0.03 - i * 0.017, 1.08, -9.4 + (i - 3) * 0.004], [0, Math.PI / 2 + (i - 3) * 0.03, 0.05 * (i % 3 - 1)], { gloss: 0.45 });
    G(k, rodG([wx - 0.1285, 0.9247, -9.3498], [wx - 0.1572, 0.6716, -9.3], 0.0095, 6), 0x3a8a3a, PLAIN, [0, 0, 0], [0, 0, 0], { gloss: 0.45 });      // (off the bottom of the last loop, into the gun)
    G(k, bev(0.035, 0.16, 0.05, 0.01), 0xe0a020, PLAIN, [wx - 0.15, 0.6, -9.3], [0, 0, 0.1], { gloss: 0.45 }); G(k, bev(0.03, 0.05, 0.1, 0.01), 0x1a1a1a, PLAIN, [wx - 0.152, 0.52, -9.26], [0, 0, 0.1], { gloss: 0.4 });
    // the extension reel on a hook
    G(k, rodG([wx - 0.02, 1.3, -8.1], [wx - 0.11, 1.33, -8.1], 0.005, 6), 0x5a5e62, METAL, [0, 0, 0], [0, 0, 0], { gloss: 0.5 });
    for (const s of [-1, 1]) G(k, new THREE.CylinderGeometry(0.13, 0.13, 0.012, 22), 0xe06a10, PLAIN, [wx - 0.06 + s * 0.055, 1.17, -8.1], [0, 0, Math.PI / 2], { gloss: 0.45 });
    G(k, new THREE.CylinderGeometry(0.095, 0.095, 0.1, 20), 0xd85a0a, PLAIN, [wx - 0.06, 1.17, -8.1], [0, 0, Math.PI / 2], { gloss: 0.35 });
    G(k, bev(0.1, 0.03, 0.06, 0.01), 0x1a1a1a, PLAIN, [wx - 0.06, 1.31, -8.1], [0, 0, 0], { gloss: 0.4 });
    // the petrol can and the lawn feed
    { const P = put(k, 6.2, -8.17, Math.PI / 2, FL); P(bev(0.24, 0.32, 0.15, 0.025, 2), 0xb81e1a, PLAIN, 0, 0.16, 0, [0, 0, 0], { gloss: 0.5 });
      for (const x of [-0.06, 0, 0.06]) P(bev(0.025, 0.06, 0.03, 0.008), 0xb81e1a, PLAIN, x, 0.35, 0, [0, 0, 0], { gloss: 0.5 }); P(bev(0.2, 0.025, 0.03, 0.01), 0xb81e1a, PLAIN, 0, 0.38, 0, [0, 0, 0], { gloss: 0.5 });
      P(new THREE.CylinderGeometry(0.022, 0.022, 0.035, 12), 0x1a1a1a, PLAIN, 0.09, 0.335, 0, [0, 0, -0.5], { gloss: 0.4 });
      for (const s of [-1, 1]) P(bev(0.17, 0.012, 0.004, 0.004), 0x9a1612, PLAIN, 0, 0.16, s * 0.0755, [0, 0, 0.6], { gloss: 0.5 }), P(bev(0.17, 0.012, 0.004, 0.004), 0x9a1612, PLAIN, 0, 0.16, s * 0.0755, [0, 0, -0.6], { gloss: 0.5 }); }
    G(k, bev(0.2, 0.22, 0.16, 0.02, 2), 0x3a8a3a, PLAIN, [6.22, FL + 0.11, -8.5], [0, 0.1, 0], { gloss: 0.4 }); G(k, bev(0.205, 0.03, 0.165, 0.012), 0x1e5a1e, PLAIN, [6.22, FL + 0.235, -8.5], [0, 0.1, 0], { gloss: 0.4 });
    G(k, bev(0.002, 0.1, 0.12, 0.001), 0xf0eee0, PLAIN, [6.22 - 0.1, FL + 0.12, -8.5 + 0.01], [0, 0.1, 0], { gloss: 0.2 });
    blk(6.08, IX1, IZ0, -8.0, 1.9); }
  // ---- the back wall: two shelves on gallows brackets, tins and tubs and jars below, the older stuff up top; boxes
  // and a bucket of old brushes on the floor, the oldest boxes in the far corner
  { const z = IZ1, D = 0.24, SX0 = 4.9, SX1 = IX1 - 0.002, ys = [1.12, 1.56];
    for (const y of ys) { G(k, bev(SX1 - SX0, 0.022, D, 0.003), 0xb59a72, WOOD, [(SX0 + SX1) / 2, y + 0.011, z - D / 2], [0, 0, 0], { gloss: 0.15, grain: XA });
      paint(k.parts[k.parts.length - 1], (p, n, c) => { c.multiplyScalar(0.88 + 0.14 * noise2(p.x * 3, y)); if (n.y > 0.5) mix(c, 0x9a9488, 0.2 + 0.2 * noise2(p.x * 5, p.z * 9)); });
      for (const x of [4.95, 5.85]) bracket(k, x, y, z, 0.2);
      G(k, bev(0.022, 0.04, D, 0.003), shade(FRAMEW, 0.9), WOOD, [IX1 - 0.011, y - 0.02, z - D / 2], [0, 0, 0], { gloss: 0.2 });
      col(SX0, y, z - D, SX1, y + 0.022, z); }
    const y1 = ys[0] + 0.022, y2 = ys[1] + 0.022, zc = z - D / 2;
    tin(k, 4.99, y1, zc, 0.083, 0.19, SAGE, { drip: SAGE, ry: 0.4 }); tin(k, 5.17, y1, zc + 0.03, 0.056, 0.125, 0xf2f2ec, { ry: -0.6 }); tin(k, 5.29, y1, zc - 0.04, 0.05, 0.11, 0x8a5a2a, { handle: false, ry: 1.2 });
    G(k, bev(0.2, 0.24, 0.17, 0.02, 2), 0x5a3a22, PLAIN, [5.47, y1 + 0.12, zc], [0, 0.08, 0], { gloss: 0.4 }); G(k, bev(0.19, 0.03, 0.16, 0.012), 0x3a2414, PLAIN, [5.47, y1 + 0.255, zc + 0.006], [0.04, 0.08, 0], { gloss: 0.4 });
    G(k, bev(0.12, 0.09, 0.002, 0.001), 0x6e4a2c, PLAIN, [5.47 - 0.008, y1 + 0.13, zc - 0.086], [0, 0.08, 0], { gloss: 0.3 });      // (the fence's colour on its label)
    G(k, new THREE.CylinderGeometry(0.033, 0.033, 0.17, 14), 0x1a1a1a, METAL, [5.66, y1 + 0.085, zc + 0.05], [0, 0, 0], { gloss: 0.5 }); G(k, new THREE.CylinderGeometry(0.031, 0.031, 0.04, 14), 0x8a8e92, PLAIN, [5.66, y1 + 0.19, zc + 0.05], [0, 0, 0], { gloss: 0.5 });
    G(k, new THREE.CylinderGeometry(0.033, 0.033, 0.17, 14), 0xc0281e, METAL, [5.7, y1 + 0.033, zc - 0.07], [0, 0, Math.PI / 2 + 0.05], { gloss: 0.5 });
    G(k, bev(0.12, 0.1, 0.09, 0.008), 0xd8dcd8, PLAIN, [5.88, y1 + 0.05, zc + 0.02], [0, 0.15, 0], { gloss: 0.6 }); G(k, bev(0.124, 0.015, 0.094, 0.006), 0x2a6ab0, PLAIN, [5.88, y1 + 0.107, zc + 0.02], [0, 0.15, 0], { gloss: 0.5 });
    for (const [x, dz] of [[6.04, 0.02], [6.13, -0.04]]) { G(k, new THREE.CylinderGeometry(0.037, 0.037, 0.105, 14), 0xa8b8b0, GLAZE, [x, y1 + 0.0525, zc + dz], [0, 0, 0], { gloss: 0.8 }); G(k, new THREE.CylinderGeometry(0.033, 0.033, 0.07, 10), 0x6a6e72, METAL, [x, y1 + 0.036, zc + dz], [0, 0, 0], { gloss: 0.4 }); G(k, new THREE.CylinderGeometry(0.039, 0.039, 0.014, 14), 0xb08a30, METAL, [x, y1 + 0.112, zc + dz], [0, 0, 0], { gloss: 0.7 }); }
    G(k, new THREE.TorusGeometry(0.042, 0.018, 8, 18), 0x9a9ea2, FABRIC, [6.25, y1 + 0.018, zc - 0.03], [Math.PI / 2, 0, 0], { gloss: 0.4 });
    cardBox(k, 5.02, y2, zc + 0.01, 0.32, 0.13, 0.2, 0.1, { col: 0x9a7a52, seed: 3 });
    for (let i = 0; i < 4; i++) G(k, turned([[0.001, 0], [0.07, 0], [0.085, 0.02], [0.08, 0.02], [0.066, 0.006], [0.001, 0.006]], 16), 0xa8573a, STONE, [5.34, y2 + i * 0.012, zc], [0, 0, 0], { gloss: 0.08 });
    for (let i = 0; i < 5; i++) G(k, new THREE.TorusGeometry(0.072 + rnd() * 0.01, 0.0085, 6, 22), 0x2a4a9a, FABRIC, [5.6 + (rnd() - 0.5) * 0.012, y2 + 0.0085 + i * 0.0155, zc + 0.01 + (rnd() - 0.5) * 0.012], [Math.PI / 2 + (rnd() - 0.5) * 0.08, 0, (rnd() - 0.5) * 0.08], { gloss: 0.15 });
    G(k, rodG([5.6 - 0.05, y2 + 0.07, zc - 0.045], [5.6 - 0.07, y2 + 0.03, zc - 0.115], 0.0085, 6), 0x2a4a9a, FABRIC, [0, 0, 0], [0, 0, 0], { gloss: 0.15 });      // (its end, over the edge and hanging)
    G(k, rodG([5.6 - 0.07, y2 + 0.03, zc - 0.115], [5.6 - 0.075, y2 - 0.13, zc - 0.132], 0.0085, 6), 0x2a4a9a, FABRIC, [0, 0, 0], [0, 0, 0], { gloss: 0.15 });
    G(k, new THREE.CylinderGeometry(0.022, 0.022, 0.2, 12), 0xe8c020, PLAIN, [5.84, y2 + 0.022, zc - 0.04], [0, 0, Math.PI / 2 + 0.2], { gloss: 0.5 }); G(k, new THREE.CylinderGeometry(0.03, 0.024, 0.05, 12), 0x1a1a1a, PLAIN, [5.84 + 0.12, y2 + 0.046, zc - 0.04 + 0.0], [0, 0, Math.PI / 2 + 0.2], { gloss: 0.4 });
    G(k, bev(0.08, 0.22, 0.055, 0.012), 0x2e7a3a, PLAIN, [6.03, y2 + 0.11, zc + 0.03], [0, 0.3, 0], { gloss: 0.5 }); G(k, new THREE.CylinderGeometry(0.016, 0.016, 0.03, 10), 0x1a1a1a, PLAIN, [6.03, y2 + 0.235, zc + 0.03], [0, 0, 0], { gloss: 0.4 });
    G(k, bev(0.075, 0.2, 0.05, 0.015), 0xf2f2ee, PLAIN, [6.15, y2 + 0.1, zc - 0.02], [0, -0.2, 0], { gloss: 0.5 }); G(k, bev(0.03, 0.06, 0.05, 0.008), 0x2a7a2a, PLAIN, [6.15, y2 + 0.23, zc - 0.03], [0.3, -0.2, 0], { gloss: 0.5 });
    // the floor under them
    cardBox(k, 6.06, FL, -7.835, 0.5, 0.36, 0.38, -0.03, { col: 0xa48058, seed: 5 }); cardBox(k, 6.03, FL + 0.36, -7.83, 0.4, 0.28, 0.3, 0.13, { col: 0xb8946a, seed: 6, flap: 1 });
    col(5.82, FL, -8.02, 6.3, FL + 0.36, -7.65); col(5.83, FL + 0.36, -7.99, 6.23, FL + 0.64, -7.67);
    sack(k, 5.43, FL + 0.312, -7.742, 0.46, 0.62, 0.15, 0.04, 0.1, 0x2a7a3a);      // (another, stood on end, its top leant on the wall)
    G(k, turned([[0.001, 0], [0.12, 0], [0.14, 0.24], [0.15, 0.25], [0.15, 0.26], [0.135, 0.26], [0.125, 0.25], [0.105, 0.014], [0.001, 0.014]], 18), 0x1a1a1a, PLAIN, [5.03, FL, -7.8], [0, 0, 0], { gloss: 0.3 });
    for (let i = 0; i < 3; i++) { const a = i * 2.1; G(k, new THREE.CylinderGeometry(0.009, 0.009, 0.28, 8), 0x8a5a30, WOOD, [5.03 + Math.sin(a) * 0.04, FL + 0.2, -7.8 + Math.cos(a) * 0.04], [0.12 * Math.cos(a), 0, -0.12 * Math.sin(a)], { gloss: 0.3 });
      G(k, bev(0.05, 0.05, 0.016, 0.004), 0x2a2620, FABRIC, [5.03 + Math.sin(a) * 0.058, FL + 0.358, -7.8 + Math.cos(a) * 0.058], [0.12 * Math.cos(a), a, -0.12 * Math.sin(a)], { gloss: 0.1 }); }
    blk(4.88, IX1, -8.02, IZ1, 1.75); }
  // ---- up in the roof: garden canes laid across the collars; a battery light under the ridge, its pull cord
  for (let i = 0; i < 7; i++) { const x = XC - 0.28 + i * 0.022 + (i % 2) * 0.005, y = 2.215 + 0.0065 + (i % 3 === 2 ? 0.012 : 0), z0 = -9.42 + rnd() * 0.05, z1 = -7.86 - rnd() * 0.08;
    G(k, rodG([x, y, z0], [x + (rnd() - 0.5) * 0.02, y, z1], 0.0065, 6), 0xc8b070, WOOD, [0, 0, 0], [0, 0, 0], { gloss: 0.4 });
    for (let zz = z0 + 0.2; zz < z1 - 0.1; zz += 0.28) G(k, new THREE.TorusGeometry(0.0066, 0.0018, 3, 7), 0xa89050, WOOD, [x, y, zz], [0, 0, 0], { gloss: 0.4 }); }
  { const ly = SHED.RIDGE - 0.0102 - 0.1;      // (the ridge board's underside)
    G(k, new THREE.CylinderGeometry(0.06, 0.065, 0.018, 18), 0xe8e8e2, PLAIN, [XC, ly - 0.009, -8.4], [0, 0, 0], { gloss: 0.5 });
    G(k, new THREE.SphereGeometry(0.055, 16, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0xf4f4ee, GLAZE, [XC, ly - 0.018, -8.4], [0, 0, 0], { gloss: 0.6 });
    G(k, rodG([XC + 0.05, ly - 0.02, -8.4], [XC + 0.06, ly - 0.32, -8.4], 0.0012, 4), 0xe8e8e0, FABRIC, [0, 0, 0], [0, 0, 0], { gloss: 0.1 });
    G(k, new THREE.CylinderGeometry(0.006, 0.006, 0.025, 8), 0xe8e8e0, PLAIN, [XC + 0.06, ly - 0.33, -8.4], [0, 0, 0], { gloss: 0.3 });
    k.lamp(XC, ly - 0.06, -8.4, 0xf4fbff, 0.03, false);
    k.light(XC, ly - 0.2, -8.4, 0xeef2ff, 0.9, 2.6); }
  // cobwebs up in the east wall's two corners
  web(k, IX1 - 0.004, S.EAVE - 0.06, IZ0 + 0.004, 0.22, -1, 1); web(k, IX1 - 0.004, S.EAVE - 0.06, IZ1 - 0.004, 0.18, -1, -1);
  // the light in here, baked into everything just made
  for (let i = i0; i < k.parts.length; i++) paint(k.parts[i], (p, n, c) => lit(p, c));
}

// ---------------------------------------------------------------------------------------------------- outside
// what grows round its foot (the mower doesn't get in there) and a slab where you step in
export function shedYard(k, { grassClump, pavingSlab }) {
  const S = SHED; reseed(919);
  for (let i = 0; i < 18; i++) { const z = S.Z0 + 0.05 + rnd() * (S.Z1 - S.Z0 - 0.15); grassClump(k, S.X0 - 0.03 - rnd() * 0.08, z, 0.1 + rnd() * 0.16, 0, i * 1.7); }
  for (let i = 0; i < 9; i++) { const x = S.X0 + 0.05 + rnd() * (S.DX0 - S.X0 - 0.2); grassClump(k, x, S.Z0 - 0.03 - rnd() * 0.07, 0.1 + rnd() * 0.14, 0, i * 2.3 + 1); }
  for (let i = 0; i < 3; i++) grassClump(k, S.X0 - 0.04, S.Z0 - 0.04 - i * 0.03, 0.18 + i * 0.04, 0, 7 + i);
  { const x = (S.DX0 + S.DX1) / 2, z = S.Z0 - 0.36; pavingSlab(k, x, z, 0.6, 0.6, 0x9a968c, 3); k.colliders.push({ min: V3(x - 0.3, 0, z - 0.3), max: V3(x + 0.3, 0.04, z + 0.3) }); }
}

// ---------------------------------------------------------------------------------------------------- the stepping stones
// a round cast stepping stone set into the lawn, its top ~2.5cm proud (STONE_TOP): a riven face (the mould's ridges and
// fine grit), a few mm of settling, a rounded arris with two or three chips out of it, paler and smoother in the middle
// where it's trodden, lichen spots and a little moss and soil round the edge by the grass; the side runs down into the
// ground. (Built before the garden's stretch, like the old ones: garden.js moves them with the lawn.)
export const STONE_TOP = 0.024;
export function steppingStone(k, x, z, r, col, seed = 0) {
  const SEG = 48, RG = [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.72, 0.81, 0.88, 0.93, 0.965, 0.99], LOW = -0.035;
  const rs = (n) => { const v = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
  const TAU = Math.PI * 2, da = (a, b) => { const d = Math.abs(a - b) % TAU; return d > Math.PI ? TAU - d : d; };
  const chips = [0, 1, 2].slice(0, 2 + (rs(3) > 0.5 ? 1 : 0)).map(i => [rs(i + 1) * TAU, 0.16 + rs(i + 5) * 0.2, 0.008 + rs(i + 9) * 0.012]);
  const chip = (a) => chips.reduce((m, [c, w, d]) => Math.max(m, d * Math.max(0, 1 - (da(a, c) / w) ** 2)), 0);
  const R = (a) => r * (1 + 0.05 * Math.sin(a * 3 + seed) + 0.028 * Math.sin(a * 7 + seed * 2.3) + 0.01 * Math.sin(a * 17 + seed * 5.1)) - chip(a) * 0.7;
  const th = rs(7) * Math.PI, ca = Math.cos(th), sa = Math.sin(th), tx = (rs(20) - 0.5) * 0.01 / r, tz = (rs(21) - 0.5) * 0.01 / r;
  const top = (lx, lz, t, a) => {
    const u = lx * ca + lz * sa, w = -lx * sa + lz * ca;
    let h = STONE_TOP + 0.0016 * (1 - t * t)                                            // a slight crown
      + 0.0026 * Math.sin(u * 46 + 3 * noise2(lx * 7 + seed, lz * 7)) * (0.45 + 0.55 * noise2(w * 9, u * 3 + seed))   // riven ridges
      + 0.0012 * Math.sin(w * 31 + 2 * noise2(lx * 5, lz * 5 + seed))
      + 0.0012 * (noise2(lx * 31 + seed, lz * 31) - 0.5) + 0.0005 * (noise2(lx * 90, lz * 90 + seed) - 0.5)       // grit
      + tx * lx + tz * lz;
    h -= 0.0045 * Math.max(0, (t - 0.9) / 0.09) ** 2;                                   // the rounded arris
    if (t > 0.8) h -= chip(a) * 0.55 * ((t - 0.8) / 0.2) ** 1.5;                        // chipped
    return h;
  };
  const pos = [], idx = [], loc = [];
  pos.push(0, top(0, 0, 0, 0), 0); loc.push([0, 0, 0]);
  for (let i = 1; i < RG.length; i++) for (let j = 0; j < SEG; j++) { const a = j / SEG * TAU, rr = R(a) * RG[i], lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
    pos.push(lx, top(lx, lz, RG[i], a), lz); loc.push([RG[i], a, 0]); }
  const side = [[1.0, -0.0075, 0], [1.012, -0.016, 1], [1.02, LOW, 2]];                // the edge rolling over, then down into the soil
  for (const [f, dy, s] of side) for (let j = 0; j < SEG; j++) { const a = j / SEG * TAU, rr = R(a) * f, lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
    pos.push(lx, s === 2 ? LOW : top(lx, lz, 0.99, a) + dy, lz); loc.push([f, a, s + 1]); }
  for (let j = 0; j < SEG; j++) idx.push(0, 1 + (j + 1) % SEG, 1 + j);
  const rings = RG.length - 1 + side.length;
  for (let i = 0; i + 1 < rings; i++) for (let j = 0; j < SEG; j++) { const a0 = 1 + i * SEG + j, a1 = 1 + i * SEG + (j + 1) % SEG, b0 = a0 + SEG, b1 = a1 + SEG; idx.push(a0, a1, b1, a0, b1, b0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // what's painted on it, by where on the stone each corner is
  const lich = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = rs(30 + i) * TAU, t = 0.45 + rs(40 + i) * 0.48; return [Math.cos(a) * r * t, Math.sin(a) * r * t, 0.014 + rs(50 + i) * 0.024, [0xdadccc, 0xc9a24a, 0xa2aa84][i % 3]]; });
  const cols = [], c = new THREE.Color(), base = new THREE.Color(col);
  for (let n = 0; n < pos.length / 3; n++) { const lx = pos[n * 3], ly = pos[n * 3 + 1], lz = pos[n * 3 + 2], [t, , s] = loc[n];
    c.copy(base).multiplyScalar((0.8 + 0.3 * noise2(lx * 9 + seed, lz * 9)) * (0.93 + 0.14 * noise2(lx * 37, lz * 37 + seed)));      // mottled cast, the aggregate showing
    c.multiplyScalar(1 + 22 * (ly - STONE_TOP));                                                                // the ridges' tops pale, the hollows dark
    if (s === 0) { mix(c, 0xd2cec4, 0.22 * Math.max(0, 1 - t * 1.3));                                          // trodden smooth and pale in the middle
      for (const [cx, cz, cr, lc] of lich) { const d = Math.hypot(lx - cx, lz - cz) / cr; if (d < 1) mix(c, lc, 0.75 * (1 - d * d) * (0.7 + 0.3 * noise2(lx * 60, lz * 60))); }
      if (t > 0.72) mix(c, 0x4e5634, (t - 0.72) / 0.28 * 0.7 * noise2(lx * 22 + seed, lz * 22 + 2)); }        // algae and moss creeping in from the grass
    else mix(c, s === 3 ? 0x4a4234 : 0x6a6250, s === 1 ? 0.25 : 0.6);                                           // the edge and the side: soil-stained
    cols.push(c.r, c.g, c.b); }
  const out = sp(g, col, STONE, [x, 0, z], [0, 0, 0], { gloss: 0.06 }), oc = out.attributes.color;      // (made non-indexed in the index's order: corner i was idx[i])
  for (let i = 0; i < oc.count; i++) oc.setXYZ(i, cols[idx[i] * 3], cols[idx[i] * 3 + 1], cols[idx[i] * 3 + 2]);
  k.parts.push(out);
}
