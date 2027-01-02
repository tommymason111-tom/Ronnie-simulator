// LEWIS'S HOUSE, PART 4 OF THE REMODEL (docs/remodel/garden.md): the cabin, the front and the street, the garage shell,
// the loo, the fences, beds and patio, the neighbours, the floors and inside walls, brought up to the detail of the best
// things on the map. Same rules as gardenfit.js / gardenfit3.js: every part says what it's made of (surface.js), and
// everything merges into the level's furniture (no new materials, no extra draws or shadow casters).
//   cabinShell()   the cabin's plinth (chamfered, weathered), corner boards, the drip board, quadrant skirting inside,
//                  the door bar in the partition doorway
//   cabinWindow()  the trim boards round a front window, the drip cap, the net wire on its hooks (where there's a net)
//   cabinDoors()   the frame with its stops, the oak sill, the two glazed leaves swung open (panes, bars, putty beads,
//                  a fielded panel, butt hinges, lever handles, a drop bolt)
//   cabinCurtains() pleated floral curtains on a pole, gathered into tie-backs (one textured mesh)
//   pavingSlab() / floodlight() / lattice() / cabinCeiling() / cabinRoof() / tvWall() / dartCabinet() / barStool()
//   coffeeTable() / phone() / cardMachine() / sweetBowl() / lightboxCase() / rugEdge() / pedalBin() / crate()
//   festoonHolder() (the bin bags are gardenfit8.js rubbishBag)
import * as THREE from './three.js'; import { asked, made, onReseed } from './standin.js';
import { sp, bev, turned, cushion, WOOD, FABRIC, LEATHER, METAL, GLAZE, PAINT, STONE } from './surface.js';
import { put, onWall, rodG, ring, shade, mould } from './gardenfit.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), XA = V3(1, 0, 0), Z1v = V3(0, 0, 1);
const lath = (pts, seg = 16) => turned(pts, seg);
const rotX = (g) => g.rotateX(Math.PI / 2), rotZ = (g) => g.rotateZ(Math.PI / 2);
let _sd = 41; onReseed(() => { _sd = 41; }); const rnd = () => (_sd = (_sd * 16807) % 2147483647) / 2147483647;
export const reseed4 = (s) => { _sd = s; };
// a collider (and a blocker) for something built from parts
export function solid(k, x0, y0, z0, x1, y1, z1, block = true) {
  k.colliders.push({ min: V3(x0, y0, z0), max: V3(x1, y1, z1) });
  if (block) k.blockers.push({ x0, x1, z0, z1, y1 });
}
// four bars round a rectangle (centred at lx, y; w x h outside; bars b wide, d deep) at depth lz
export function rectBars(P, col, kind, lx, y, lz, w, h, b, d, o = {}) {
  P(bev(w, b, d, Math.min(0.004, b / 3, d / 3)), col, kind, lx, y + h / 2 - b / 2, lz, [0, 0, 0], { grain: XA, ...o });
  P(bev(w, b, d, Math.min(0.004, b / 3, d / 3)), col, kind, lx, y - h / 2 + b / 2, lz, [0, 0, 0], { grain: XA, ...o });
  for (const s of [-1, 1]) P(bev(b, h - 2 * b + 0.002, d, Math.min(0.004, b / 3, d / 3)), col, kind, lx + s * (w / 2 - b / 2), y, lz, [0, 0, 0], { grain: UP, ...o });
}
// a round-headed nail or screw head on a face (local -z out), r its radius
const head = (P, col, lx, y, lz, r = 0.005, kind = METAL) => P(lath([[r, 0], [r, 0.001], [r * 0.6, 0.0025], [0, 0.003]], 8).rotateX(-Math.PI / 2), col, kind, lx, y, lz, [0, 0, 0], { gloss: 0.6 });

// ---------------------------------------------------------------------------------------------------- the cabin
// the shell's dressing. X0..X1 x Z0..Z1 the walls' centre lines (t thick), H their height, PART the partition (0.1
// thick) with its doorway pd0..pd1 (z), the front doors' opening d0..d1 (x) and the leaves' sweep (x) kept clear
export function cabinShell(k, { X0, X1, Z0, Z1, H, PART, t = 0.14, pd0, pd1, d0, d1, clear = [], skipBack = [], studs = [] }) {
  const P = put(k, 0, 0, 0), CON = 0xb4b0a6, o = { gloss: 0.08 }, hw = t / 2, STAIN = 0x5a2e18, SK = 0x9a5424;
  // the concrete plinth under the walls, chamfered along the top, a darker splash band at the foot, a crack or two
  // (its inner edge inside the walls: it stood 2cm into the rooms, a grey ledge over the skirting)
  const IE = hw - 0.01;
  for (const [x0, z0, x1, z1] of [[X0 - 0.12, Z0 - 0.12, X1 + 0.12, Z0 + IE], [X0 - 0.12, Z1 - IE, X1 + 0.12, Z1 + 0.12], [X0 - 0.12, Z0 + IE, X0 + IE, Z1 - IE], [X1 - IE, Z0 + IE, X1 + 0.12, Z1 - IE]]) {
    P(bev(x1 - x0, 0.2, z1 - z0, 0.014, 2), CON, STONE, (x0 + x1) / 2, 0.1, (z0 + z1) / 2, [0, 0, 0], o); k.colliders.push({ min: V3(x0, 0, z0), max: V3(x1, 0.2, z1) });
  }
  const band = (axis, c, a0, a1, d) => { const Q = onWall(k, axis, c, (a0 + a1) / 2, d); Q(bev(a1 - a0 - 0.03, 0.07, 0.006, 0.002), 0x8a867c, STONE, 0, 0.04, -0.002, [0, 0, 0], o);
    for (let a = a0 + 0.7; a < a1 - 0.4; a += 1.9 + rnd()) Q(bev(0.005, 0.07 + rnd() * 0.06, 0.006, 0.002), 0x5a5750, STONE, a - (a0 + a1) / 2, 0.12, -0.002, [0, 0, (rnd() - 0.5) * 0.8], o); };
  band('x', Z1 + 0.12, X0 - 0.12, X1 + 0.12, 1); band('x', Z0 - 0.12, X0 - 0.12, X1 + 0.12, -1); band('z', X0 - 0.12, Z0 - 0.12, Z1 + 0.12, -1); band('z', X1 + 0.12, Z0 - 0.12, Z1 + 0.12, 1);
  // corner boards at the four outside corners, nailed every half metre
  for (const [cx, cz, sx, sz] of [[X0 - hw, Z1 + hw, -1, 1], [X1 + hw, Z1 + hw, 1, 1], [X0 - hw, Z0 - hw, -1, -1], [X1 + hw, Z0 - hw, 1, -1]]) {
    const h = H - 0.27, y = 0.2 + h / 2;      // (up to the fascia)
    P(bev(0.1, h, 0.024, 0.005), STAIN, WOOD, cx + sx * (0.024 - 0.05), y, cz + sz * 0.012, [0, 0, 0], { grain: UP, gloss: 0.2 });
    P(bev(0.024, h, 0.076, 0.005), STAIN, WOOD, cx + sx * 0.012, y, cz - sz * 0.038, [0, 0, 0], { grain: UP, gloss: 0.2 });
    for (let yy = 0.45; yy < H - 0.1; yy += 0.5) { const Q = put(k, cx + sx * (0.024 - 0.05), cz + sz * 0.024, sz > 0 ? Math.PI : 0); head(Q, 0x3a3a3a, -0.02, yy, 0, 0.004); head(Q, 0x3a3a3a, 0.02, yy, 0, 0.004); }
  }
  // the drip board along the foot of the cladding, its top weathered off to shed the rain (gaps for the doors' sweep)
  const DRIP = [[0, 0], [0.022, 0], [0.022, 0.07], [0.008, 0.09], [0, 0.09]];
  const run = (axis, c, a0, a1, d) => { for (const [g0, g1] of clear.filter(r => r.axis === axis && Math.abs(r.c - c) < 1e-6)) { if (g0 > a0 && g0 < a1) { run(axis, c, a0, g0, d); run(axis, c, g1, a1, d); return; } }
    if (a1 - a0 > 0.05) mould(onWall(k, axis, c, (a0 + a1) / 2, d), STAIN, WOOD, DRIP, a1 - a0, 0, 0.2, 0, 0, { gloss: 0.2 }); };
  run('x', Z1 + hw, X0 + 0.006, X1 - 0.006, 1); run('x', Z0 - hw, X0 + 0.006, X1 - 0.006, -1); run('z', X0 - hw, Z0 + 0.006, Z1 - 0.006, -1); run('z', X1 + hw, Z0 + 0.006, Z1 - 0.006, 1);
  // quadrant-topped skirting round both rooms (inner faces at the skins: t/2 + 0.011)
  const SKP = [[0, 0], [0.016, 0], [0.016, 0.062], [0.013, 0.074], [0.008, 0.082], [0, 0.086]], f = hw + 0.011, y0 = 0.008;
  const sk = (axis, c, a0, a1, d) => { for (const [g0, g1] of skipBack.filter(r => r.axis === axis && Math.abs(r.c - c) < 1e-6)) if (g0 > a0 && g0 < a1) { sk(axis, c, a0, g0, d); sk(axis, c, g1, a1, d); return; }
    if (a1 - a0 > 0.04) { const Q = onWall(k, axis, c, (a0 + a1) / 2, d); mould(Q, SK, WOOD, SKP, a1 - a0, 0, y0, 0, 0, { gloss: 0.35 });
      Q(new THREE.CylinderGeometry(0.012, 0.012, a1 - a0, 8, 1, false, 0, Math.PI / 2).rotateZ(Math.PI / 2).rotateX(Math.PI), shade(SK, 0.9), WOOD, 0, y0, -0.016, [0, 0, 0], { gloss: 0.35, grain: XA }); } };
  const PL = PART - 0.05, PR = PART + 0.05;
  for (const [axis, c, a0, a1, d] of [['x', Z1 - f, X0 + f, PL, -1], ['x', Z0 + f, X0 + f, PL, 1], ['z', X0 + f, Z0 + f, Z1 - f, 1], ['z', PL, Z0 + f, pd0, -1], ['z', PL, pd1, Z1 - f, -1],
    ['x', Z1 - f, PR, d0, -1], ['x', Z1 - f, d1, X1 - f, -1], ['x', Z0 + f, PR, X1 - f, 1], ['z', PR, Z0 + f, pd0, 1], ['z', PR, pd1, Z1 - f, 1]]) sk(axis, c, a0, a1, d);
  // (the TV wall is open studwork: skirting only between the studs)
  { let a = Z0 + f; for (const z of [...studs, Z1 - f + 0.035].sort((p, q) => p - q)) { sk('z', X1 - f, a, z - 0.035, -1); a = z + 0.035; } }
  // a hardwood door bar across the partition doorway, screwed down
  P(bev(0.1, 0.012, pd1 - pd0, 0.004), 0xb88a52, WOOD, PART, y0 + 0.006, (pd0 + pd1) / 2, [0, 0, 0], { gloss: 0.4, grain: Z1v });
  for (const z of [pd0 + 0.08, (pd0 + pd1) / 2, pd1 - 0.08]) { const Q = put(k, PART, z, 0, y0 + 0.012); Q(lath([[0.004, 0], [0.003, 0.0012], [0, 0.0015]], 8), 0x8a7a5a, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.6 }); }
}

// trim boards round a cabin window (a hole s0..s1 x y0..y1 in a wall along x at the outer face c, out d): mitred side
// and head boards, a drip cap over the head, nails; inside, the net wire on two cup hooks at the top of the reveal
export function cabinWindow(k, c, s0, s1, y0, y1, d, inner, col = 0x4a2614) {
  const P = onWall(k, 'x', c, (s0 + s1) / 2, d), W = s1 - s0, B = 0.075, T = 0.02, o = { gloss: 0.25 };
  for (const s of [-1, 1]) P(bev(B, y1 - y0 + 0.02, T, 0.004), col, WOOD, s * (W / 2 + B / 2), (y0 + y1) / 2 + 0.01, -T / 2, [0, 0, 0], { grain: UP, ...o });
  P(bev(W + 2 * B + 0.02, B, T, 0.004), col, WOOD, 0, y1 + B / 2 + 0.02, -T / 2, [0, 0, 0], { grain: XA, ...o });
  mould(P, col, WOOD, [[0, 0], [0.04, 0], [0.04, 0.008], [0.03, 0.016], [0, 0.03]], W + 2 * B + 0.04, 0, y1 + B + 0.02, -0.0, 0, o);
  for (const s of [-1, 1]) for (const y of [y0 + 0.08, (y0 + y1) / 2, y1 - 0.05]) head(P, 0x2a2a2a, s * (W / 2 + B / 2), y, -T, 0.004);
  for (const x of [-W / 2 - B / 2, W / 2 + B / 2]) head(P, 0x2a2a2a, x, y1 + B / 2 + 0.02, -T, 0.004);
  // the net wire: a plastic-coated spring on a cup hook at each end (none where there's no net)
  if (inner == null) return;
  const wy = y1 - 0.04, wz = inner;
  P(rotZ(new THREE.CylinderGeometry(0.0025, 0.0025, W - 0.04, 6)), 0xf4f4f0, PAINT, 0, wy, wz, [0, 0, 0], { gloss: 0.5 });
  for (const s of [-1, 1]) { P(rotZ(new THREE.CylinderGeometry(0.002, 0.002, 0.024, 6)), 0xc9a24a, METAL, s * (W / 2 - 0.012), wy + 0.007, wz, [0, 0, 0], { gloss: 0.8 });
    P(ring(0.007, 0.0018, 10, 4, Math.PI * 1.4), 0xc9a24a, METAL, s * (W / 2 - 0.024), wy + 0.001, wz, [0, 0, 0], { gloss: 0.8 }); }
}

// one leaf of the cabin's glazed doors, at (cx, cz) turned by ry (its inside face toward local -z, w x h from y0; hinged
// at side): a frame of stiles and rails, four panes of real glass (into `glass`: see-through, drawn with the level's
// glass) behind a cross of glazing bars, putty beads round each pane and the stiles and rails a touch proud, on both
// faces; a fielded panel under the lock rail; a lever handle each side; three butt hinges (their knuckles outside);
// a drop bolt on the standing leaf, a weather bar along the foot
function glazedLeaf(k, cx, cz, ry, w, h, y0, side, col, bolt, glass) {
  const P = put(k, cx, cz, ry), T = 0.044, o = { gloss: 0.5 }, ST = 0.095, BR = 0.19, LR = 0.14, ly = 0.86, f = -T / 2, dk = shade(col, 0.86);
  const gx = w - 2 * ST, gy0 = ly + LR, gh = h - ST - gy0, gc = gy0 + gh / 2, ph = ly - BR, pc = BR + ph / 2;
  // the frame: stiles full height, the top, lock and bottom rails between them
  for (const sx of [-1, 1]) P(bev(ST, h, T, 0.006), col, WOOD, sx * (w / 2 - ST / 2), y0 + h / 2, 0, [0, 0, 0], { grain: UP, ...o });
  for (const [hh, y] of [[ST, h - ST / 2], [LR, ly + LR / 2], [BR, BR / 2]]) P(bev(gx + 0.004, hh, T, 0.006), col, WOOD, 0, y0 + y, 0, [0, 0, 0], { grain: XA, ...o });
  // both faces: the stiles and rails stand a touch proud, beads round the panes and the panel
  for (const fs of [-1, 1]) { const fz = fs * (T / 2 + 0.004);
    for (const sx of [-1, 1]) P(bev(ST, h, 0.008, 0.003), col, WOOD, sx * (w / 2 - ST / 2), y0 + h / 2, fz, [0, 0, 0], { grain: UP, ...o });
    for (const [hh, y] of [[ST, h - ST / 2], [LR, ly + LR / 2], [BR, BR / 2]]) P(bev(gx + 0.002, hh, 0.008, 0.003), col, WOOD, 0, y0 + y, fz, [0, 0, 0], { grain: XA, ...o });
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) rectBars(P, dk, WOOD, sx * (gx / 4 + 0.007), y0 + gc + sy * (gh / 4 + 0.007), fs * (0.006 + 0.003), gx / 2 - 0.014, gh / 2 - 0.014, 0.01, 0.006, o);
    rectBars(P, dk, WOOD, 0, y0 + pc, fs * 0.009, gx, ph, 0.012, 0.006, o); }
  // the glazing bars (through the glass), the panes behind them
  P(bev(0.028, gh + 0.004, 0.022, 0.004), col, WOOD, 0, y0 + gc, 0, [0, 0, 0], { grain: UP, ...o }); P(bev(gx + 0.004, 0.028, 0.022, 0.004), col, WOOD, 0, y0 + gc, 0, [0, 0, 0], { grain: XA, ...o });
  { const g = new THREE.PlaneGeometry(gx + 0.008, gh + 0.008); g.rotateY(ry); g.translate(cx, y0 + gc, cz); glass.push(g); }
  // the fielded panel below the lock rail (in grooves in the frame: a little wider than its opening), raised both sides
  P(bev(gx + 0.012, ph + 0.012, 0.012, 0.003), shade(col, 1.03), WOOD, 0, y0 + pc, 0, [0, 0, 0], { grain: UP, ...o });
  for (const fs of [-1, 1]) P(bev(gx - 0.05, ph - 0.05, 0.008, 0.004, 2), shade(col, 1.05), WOOD, 0, y0 + pc, fs * 0.008, [0, 0, 0], { grain: UP, ...o });
  // a lever handle on a backplate each side of the meeting stile, a keyhole under each
  const hx = -side * (w / 2 - ST / 2), BRS = 0xb8963e;
  for (const fs of [-1, 1]) { const z = (d) => fs * (T / 2 + d);
    P(bev(0.035, 0.18, 0.008, 0.006, 2), BRS, METAL, hx, y0 + ly + 0.05, z(0.012), [0, 0, 0], { gloss: 0.85 });
    P(lath([[0.01, 0], [0.011, 0.006], [0.008, 0.014], [0, 0.015]], 10).rotateX(fs < 0 ? -Math.PI / 2 : Math.PI / 2), BRS, METAL, hx, y0 + ly + 0.1, z(0.016), [0, 0, 0], { gloss: 0.85 });
    P(bev(0.11, 0.016, 0.018, 0.007, 2), BRS, METAL, hx + side * 0.05, y0 + ly + 0.1, z(0.038), [0, 0, 0], { gloss: 0.85 });
    P(bev(0.006, 0.016, 0.003, 0.001), 0x1a1a1a, METAL, hx, y0 + ly + 0.01, z(0.0165)); }
  // butt hinges on the hinge edge (the knuckles on the outside face, the leaves let in)
  for (const y of [0.22, h / 2, h - 0.22]) { P(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 10), 0x2a2a2a, METAL, side * (w / 2 + 0.002), y0 + y, -f + 0.004, [0, 0, 0], { gloss: 0.6 });
    for (const dy of [-0.045, 0.045]) P(lath([[0, 0], [0.009, 0], [0, 0.004]], 8), 0x2a2a2a, METAL, side * (w / 2 + 0.002), y0 + y + dy, -f + 0.004, [dy > 0 ? 0 : Math.PI, 0, 0], { gloss: 0.6 }); }      // (the pin's domed caps, closed underneath)
  // a drop bolt on the standing leaf (inside), a weather bar along the foot (outside)
  if (bolt) { P(bev(0.03, 0.16, 0.01, 0.004), 0x2a2a2a, METAL, hx, y0 + 0.14, f - 0.013, [0, 0, 0], { gloss: 0.6 }); P(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 8), 0x3a3a3a, METAL, hx, y0 + 0.13, f - 0.022, [0, 0, 0], { gloss: 0.7 });
    P(bev(0.012, 0.03, 0.03, 0.004), 0x2a2a2a, METAL, hx + 0.012, y0 + 0.2, f - 0.025, [0, 0, 0], { gloss: 0.6 }); }
  mould(put(k, cx, cz, ry + Math.PI), col, WOOD, [[0, 0], [0.03, 0], [0.03, 0.008], [0.012, 0.035], [0, 0.04]], w - 2 * ST - 0.004, 0, y0 + BR + 0.002, f - 0.008, 0, o);
}
// the frame in the front wall (opening d0..d1 x 0..dh, the wall's centre line at Z1, t thick, out +z): jambs and head
// lining the hole, stop beads, the oak sill over the plinth; both leaves swung right round, flat on the front
export function cabinDoors(k, { Z1, d0, d1, dh, t = 0.14, sillY = 0.2, col = 0xb8682a, open = Math.PI }) {
  const W = d1 - d0, fz0 = Z1 - t / 2, fz1 = Z1 + t / 2 + 0.02, fd = fz1 - fz0, fc = (fz0 + fz1) / 2, J = 0.07, o = { gloss: 0.45 }, P = put(k, 0, 0, 0);
  for (const x of [d0 + J / 2, d1 - J / 2]) P(bev(J, dh - sillY - 0.04, fd, 0.006), col, WOOD, x, sillY + 0.04 + (dh - sillY - 0.04) / 2, fc, [0, 0, 0], { grain: UP, ...o });
  P(bev(W - 2 * J, J, fd, 0.006), col, WOOD, (d0 + d1) / 2, dh - J / 2, fc, [0, 0, 0], { grain: XA, ...o });
  for (const x of [d0 + J + 0.009, d1 - J - 0.009]) P(bev(0.018, dh - J - sillY - 0.04, 0.03, 0.004), shade(col, 0.9), WOOD, x, sillY + 0.04 + (dh - J - sillY - 0.04) / 2, fz0 + 0.03, [0, 0, 0], { grain: UP, ...o });
  P(bev(W - 2 * J, 0.018, 0.03, 0.004), shade(col, 0.9), WOOD, (d0 + d1) / 2, dh - J - 0.009, fz0 + 0.03, [0, 0, 0], { grain: XA, ...o });
  // the oak sill: sloped out to shed water, a drip groove under its nose, a weather bar to close on
  const SX = W, Q = put(k, (d0 + d1) / 2, fz0, Math.PI);
  mould(Q, 0x9a6a3a, WOOD, [[0, 0], [fd + 0.05, 0], [fd + 0.05, 0.022], [fd + 0.03, 0.03], [0.04, 0.04], [0, 0.04]], SX, 0, sillY, 0, 0, { gloss: 0.3 });
  Q(bev(W - 2 * J, 0.016, 0.012, 0.003), 0x8a8e92, METAL, 0, sillY + 0.048, -0.05, [0, 0, 0], { gloss: 0.7 });
  for (const s of [-1, 1]) Q(lath([[0.005, 0], [0, 0.002]], 8), 0x6a6e72, METAL, s * (W / 2 - J - 0.05), sillY + 0.056, -0.05, [0, 0, 0], { gloss: 0.7 });
  // the two leaves, hinged at the frame's outer edges and swung out by `open` (PI: flat against the front wall; PI/2:
  // standing straight out, clear of the windows either side)
  const lw = W / 2 - J, lh = dh - J - sillY - 0.05, zp = fz1 - 0.006, c = Math.cos(open), sn = Math.sin(open), glass = [];      // (zp: the hinge edges, a touch out from the wall so the knuckles clear it)
  for (const [hx, dir, bolt] of [[d0, -1, true], [d1, 1, false]]) {
    const ux = -dir * c, uz = sn, nx = dir * sn, nz = -c;      // (along the leaf from its hinge, and out of its face)
    glazedLeaf(k, hx + ux * lw / 2 + nx * 0.024, zp + uz * lw / 2 + nz * 0.024, dir < 0 ? -open : open, lw, lh, sillY + 0.045, dir, col, bolt, glass);
  }
  // the panes as one sheet (for the level's see-through glass)
  const pos = []; for (const g of glass) { const q = g.toNonIndexed().attributes.position; for (let i = 0; i < q.count; i++) pos.push(q.getX(i), q.getY(i), q.getZ(i)); }
  const panes = made(['position', 'normal'], false, () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; });
  return { lw, zp, panes };
}

// pleated curtains either side of a doorway (inside the wall at face c, out d; the opening a0..a1), gathered into
// tie-backs, hanging from rings on a pole with finials; the cloth is one textured mesh (the floral print)
export function cabinCurtains(k, scene, axis, c, a0, a1, d, tex, { top = 2.2, ty = 1.0, col = 0x8a5a30 } = {}) {
  const mid = (a0 + a1) / 2, half = (a1 - a0) / 2 + 0.36, P = onWall(k, axis, c, mid, d), pz = -0.1;
  P(rotZ(new THREE.CylinderGeometry(0.014, 0.014, 2 * half, 10)), col, WOOD, 0, top, pz, [0, 0, 0], { gloss: 0.5 });
  for (const s of [-1, 1]) { P(lath([[0, 0], [0.02, 0.004], [0.028, 0.02], [0.022, 0.04], [0.008, 0.05], [0, 0.052]], 12).rotateZ(-s * Math.PI / 2), col, WOOD, s * half, top, pz, [0, 0, 0], { gloss: 0.5 });
    P(bev(0.02, 0.04, -pz - 0.004, 0.004), col, WOOD, s * (half - 0.03), top, pz / 2 - 0.002, [0, 0, 0], { gloss: 0.5 });
    P(bev(0.05, 0.08, 0.008, 0.003), col, WOOD, s * (half - 0.03), top - 0.01, -0.004, [0, 0, 0], { gloss: 0.5 }); }
  const mats = k.texMats = k.texMats || new Map();
  if (!mats.has(tex.uuid)) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; mats.set(tex.uuid, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); }
  const geos = [];
  for (const [a, s] of [[a0 - mid, -1], [a1 - mid, 1]]) {
    const W = 0.46, n = 6, cx = a + s * 0.08, bottom = 0.02, g = new THREE.PlaneGeometry(1, 1, 30, 24), q = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < q.count; i++) { const u = q.getX(i) + 0.5, v = 0.5 - q.getY(i), y = top - 0.03 - v * (top - 0.03 - bottom), gather = 1 - 0.6 * Math.exp(-(((y - ty) / 0.33) ** 2)), xx = (u - 0.5) * W * gather;
      q.setXYZ(i, cx + xx + (y < ty ? -s * 0.03 * (ty - y) : 0), y, pz - 0.028 * Math.sin(u * n * Math.PI * 2) * (0.6 + 0.4 * gather) - 0.012); uv.setXY(i, u * W / 0.6, y / 0.6); }
    g.computeVertexNormals(); geos.push(g);
    for (let i = 0; i <= n * 2; i++) P(ring(0.0168, 0.003, 10, 4).rotateY(Math.PI / 2), col, WOOD, cx - W / 2 + i * W / (n * 2), top, pz, [0, 0, 0], { gloss: 0.5 });
    P(ring(0.06, 0.012, 14, 6), 0xc8b898, FABRIC, cx, ty, pz - 0.012, [Math.PI / 2, 0, 0], { gloss: 0.08 });
    P(new THREE.CylinderGeometry(0.002, 0.002, 0.045, 5), 0xd8c8a0, FABRIC, cx, ty - 0.0175, pz - 0.078, [0, 0, 0], { gloss: 0.08 });     // (the tassel on its cord)
    P(lath([[0, 0], [0.012, 0.004], [0.009, 0.03], [0.004, 0.05], [0, 0.055]], 10), 0xd8c8a0, FABRIC, cx, ty - 0.09, pz - 0.078, [0, 0, 0], { gloss: 0.08 });
    P(lath([[0, 0], [0.018, 0], [0.012, 0.02], [0.012, 0.04], [0.016, 0.048], [0, 0.052]], 10).rotateX(-Math.PI / 2), 0xb8963e, METAL, cx, ty, 0, [0, 0, 0], { gloss: 0.8 });
  }
  // the cloth, placed like the parts (onWall's frame), as one textured mesh that merges with the level's others
  const ry = axis === 'x' ? (d > 0 ? Math.PI : 0) : (d > 0 ? -Math.PI / 2 : Math.PI / 2), x = axis === 'x' ? mid : c, z = axis === 'x' ? c : mid;
  for (const g of geos) { g.rotateY(ry); g.translate(x, 0, z); const m = new THREE.Mesh(g, mats.get(tex.uuid)); scene.add(m); (k.texMeshes = k.texMeshes || []).push(m);
    const b = asked(() => { g.computeBoundingBox(); return g.boundingBox; }); k.blockers.push({ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y1: top }); }      // (floor-length: you walk round them, not through them)
}

// a riven paving slab (w x d), a worn middle, a chip off a corner
export function pavingSlab(k, x, z, w, d, col, seed = 0) {
  const P = put(k, x, z, (seed % 3 - 1) * 0.02), o = { gloss: 0.08 };
  const g = bev(w, 0.04, d, 0.008, 2), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) if (q.getY(i) > 0.015) q.setY(i, q.getY(i) + 0.003 * Math.sin(q.getX(i) * 23 + seed) * Math.sin(q.getZ(i) * 19 + seed * 2));
  g.computeVertexNormals(); P(g, col, STONE, 0, 0.02, 0, [0, 0, 0], o);
  P(bev(w * 0.45, 0.002, d * 0.4, 0.0008), shade(col, 0.9), STONE, 0.03, 0.0405, -0.02, [0, seed, 0], o);
  P(new THREE.TetrahedronGeometry(0.02), shade(col, 0.78), STONE, (seed % 2 ? 1 : -1) * (w / 2 - 0.02), 0.03, d / 2 - 0.02, [0.4, seed, 0.3], o);
}

// a PIR floodlight on a wall (axis/c the face, out d): the wall plate, the knuckle arm, the finned body, the lens
// tipped down, the sensor dome on its own arm, the cable out of a gland
export function floodlight(k, axis, c, a, y, d) {
  const P = onWall(k, axis, c, a, d), BK = 0x1e1e1e, o = { gloss: 0.4 };
  P(bev(0.09, 0.12, 0.016, 0.006, 2), BK, METAL, 0, y, -0.008, [0, 0, 0], o);
  for (const s of [-1, 1]) head(P, 0x8a8a8a, 0, y + s * 0.04, -0.016, 0.004);
  P(rotX(new THREE.CylinderGeometry(0.012, 0.014, 0.05, 10)), BK, METAL, 0, y, -0.04, [0, 0, 0], o);
  P(new THREE.SphereGeometry(0.018, 10, 8), BK, METAL, 0, y, -0.066, [0, 0, 0], o);
  const by = y + 0.01, bz = -0.12, tilt = 0.45;
  P(bev(0.2, 0.15, 0.07, 0.012, 2), BK, METAL, 0, by, bz, [tilt, 0, 0], o);
  for (let i = -3; i <= 3; i++) P(bev(0.006, 0.13, 0.03, 0.002), shade(BK, 1.3), METAL, i * 0.026, by + 0.012 * Math.cos(tilt), bz + 0.035 * Math.cos(tilt) + 0.01, [tilt, 0, 0], o);
  const lz = bz - 0.036 * Math.cos(tilt), ly = by - 0.036 * Math.sin(tilt);
  P(bev(0.17, 0.12, 0.006, 0.004), 0xe8eef0, GLAZE, 0, ly, lz, [tilt, 0, 0], { gloss: 0.95 });
  for (let i = 1; i < 6; i++) P(bev(0.165, 0.002, 0.002, 0.0007), 0xc8d0d4, GLAZE, 0, ly - 0.06 * Math.cos(tilt) + i * 0.02 * Math.cos(tilt), lz - 0.004 - 0.06 * Math.sin(tilt) + i * 0.02 * Math.sin(tilt), [tilt, 0, 0], { gloss: 0.9 });
  P(rotX(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 8)), BK, METAL, 0, y - 0.07, -0.035, [0, 0, 0], o);
  P(new THREE.SphereGeometry(0.022, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6).rotateX(Math.PI * 0.6), 0xf4f4f0, GLAZE, 0, y - 0.075, -0.075, [0, 0, 0], { gloss: 0.8 });
  P(lath([[0.015, 0], [0.015, 0.012], [0.008, 0.02], [0.006, 0.02]], 10), BK, PAINT, 0.036, y - 0.056, -0.024, [Math.PI, 0, 0], o);
  P(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 6), 0x1a1a1a, PAINT, 0.036, y - 0.32, -0.024, [0, 0, 0], { gloss: 0.3 });
  P(rotX(new THREE.CylinderGeometry(0.004, 0.004, 0.028, 6)), 0x1a1a1a, PAINT, 0.036, y - 0.568, -0.013, [0, 0, 0], { gloss: 0.3 });   // (into the wall)
}

// a diamond trellis panel between two posts: posts with weathering caps on concrete spurs, a rebated frame, two
// layers of laths crossing, nails where they meet the frame
export function lattice(k, X0, X1, Y0, Y1, Z, { A = 0.6, step = 0.22, col = 0xd8c8a8, post = 0xbcae90, bases = [0, 0] } = {}) {
  const P = put(k, 0, 0, 0), o = { gloss: 0.15 }, pw = 0.075, H = Y1 + 0.05, dx = 1 / Math.tan(A);
  for (const [x, base] of [[X0 + pw / 2, bases[0]], [X1 - pw / 2, bases[1]]]) {
    P(bev(pw, H - base, pw, 0.006), post, WOOD, x, base + (H - base) / 2, Z, [0, 0, 0], { grain: UP, ...o });
    P(bev(pw + 0.03, 0.02, pw + 0.03, 0.005), post, WOOD, x, H + 0.01, Z, [0, 0, 0], o);
    P(new THREE.ConeGeometry((pw + 0.03) * 0.72, 0.045, 4, 1).rotateY(Math.PI / 4), post, WOOD, x, H + 0.0425, Z, [0, 0, 0], o);
    if (!base) { P(bev(pw + 0.05, 0.06, pw + 0.05, 0.012, 2), 0x9a968c, STONE, x, 0.03, Z, [0, 0, 0], { gloss: 0.08 });
      P(bev(pw + 0.012, 0.008, pw + 0.012, 0.003), 0x5a5a5a, METAL, x, 0.064, Z, [0, 0, 0], { gloss: 0.4 }); }
  }
  const a = X0 + pw, b = X1 - pw, F = 0.04;
  P(bev(b - a, F, F, 0.005), col, WOOD, (a + b) / 2, Y1 - F / 2, Z, [0, 0, 0], { grain: XA, ...o }); P(bev(b - a, F, F, 0.005), col, WOOD, (a + b) / 2, Y0 + F / 2, Z, [0, 0, 0], { grain: XA, ...o });
  for (const x of [a + F / 2, b - F / 2]) P(bev(F, Y1 - Y0 - 2 * F, F, 0.005), col, WOOD, x, (Y0 + Y1) / 2, Z, [0, 0, 0], { grain: UP, ...o });
  const xa = a + F, xb = b - F, ya = Y0 + F, yb = Y1 - F;
  for (const sgn of [1, -1]) for (let c0 = xa - (yb - ya) * dx; c0 < xb; c0 += step) {
    const xAt = (y) => sgn > 0 ? c0 + (y - ya) * dx : xb - (c0 - xa) - (y - ya) * dx, base = sgn > 0 ? c0 : xb - (c0 - xa), yFor = (x) => ya + (sgn > 0 ? x - base : base - x) / dx;
    let y0 = ya, y1 = yb; if (sgn > 0) { y0 = Math.max(y0, yFor(xa)); y1 = Math.min(y1, yFor(xb)); } else { y0 = Math.max(y0, yFor(xb)); y1 = Math.min(y1, yFor(xa)); }
    if (y1 - y0 < 0.05) continue;
    const pa = [xAt(y0), y0], pb = [xAt(y1), y1], L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
    P(bev(L, 0.026, 0.008, 0.003), col, WOOD, (pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, Z + sgn * 0.0045, [0, 0, Math.atan2(pb[1] - pa[1], pb[0] - pa[0])], { grain: XA, ...o });
    for (const p of [pa, pb]) { const Q = put(k, p[0], Z + sgn * 0.0085 * (sgn > 0 ? 1 : 1), sgn > 0 ? Math.PI : 0); head(Q, 0x6a6a64, 0, p[1], 0, 0.0035); }
  }
  k.blockers.push({ x0: X0, x1: X1, z0: Z - 0.05, z1: Z + 0.05, y1: Y1 });
}

// the cabin's inside up in the roof: wall plates along the side walls' tops, the ties across (in two halves, butting the
// partition), a chamfered ridge beam with coach bolts, galvanised plates where the ties meet the plates
export function cabinCeiling(k, { X0, X1, Z0, Z1, PART, f, ridgeY, plateY = 2.28, ties = [] }) {
  const P = put(k, 0, 0, 0), BM = 0x9a5424, o = { gloss: 0.3 }, D = Z1 - Z0 - 2 * f, zc = (Z0 + Z1) / 2, PW = 0.06, PH = 0.08;
  for (const s of [-1, 1]) { const x = (s < 0 ? X0 + f : X1 - f) - s * PW / 2;
    P(bev(PW, PH, D, 0.008), BM, WOOD, x, plateY - PH / 2, zc, [0, 0, 0], { grain: Z1v, ...o });
    for (let z = Z0 + f + 0.4; z < Z1 - f - 0.2; z += 0.9) head(onWall(k, 'z', x - s * PW / 2, z, -s), 0x6a6a6a, 0, plateY - PH / 2, 0, 0.008); }
  for (const z of ties) for (const [a, b] of [[X0 + f + PW, PART - 0.05], [PART + 0.05, X1 - f - PW]]) {
    const L = b - a, y = plateY - 0.04;
    P(bev(L, 0.08, 0.06, 0.008), BM, WOOD, (a + b) / 2, y, z, [0, 0, 0], { grain: XA, ...o });
    for (const [x, s] of [[a, 1], [b, -1]]) for (const fz of [-1, 1]) { P(bev(0.12, 0.07, 0.003, 0.001), 0xb8bcc0, METAL, x + s * 0.06, y, z + fz * 0.0315, [0, 0, 0], { gloss: 0.5 });
      for (const dx of [0.02, 0.06, 0.1]) P(new THREE.CylinderGeometry(0.004, 0.004, 0.002, 6).rotateX(Math.PI / 2), 0x8a8e92, METAL, x + s * dx, y + 0.015, z + fz * 0.034, [0, 0, 0], { gloss: 0.6 }); }
  }
  // the ridge beam: chamfered arrises, coach bolts up through it every metre
  const RW = 0.12, RH = 0.15, mid = (X0 + X1) / 2;
  P(bev(RW, RH, D, 0.018, 2), BM, WOOD, mid, ridgeY - RH / 2, zc, [0, 0, 0], { grain: Z1v, ...o });
  for (let z = Z0 + f + 0.5; z < Z1 - f - 0.3; z += 1.0) { P(lath([[0.014, 0], [0.014, 0.004], [0.01, 0.008], [0, 0.009]], 10).rotateX(Math.PI), 0x6a6a6a, METAL, mid, ridgeY - RH, z, [0, 0, 0], { gloss: 0.6 });
    P(bev(0.03, 0.004, 0.03, 0.001), 0x8a8a8a, METAL, mid, ridgeY - RH - 0.002, z, [0, 0, 0], { gloss: 0.6 }); }
}

// the cabin's felt roof dressing: lap lines up each slope, the ridge capping, an aluminium drip trim along both eaves,
// the felt turned down over the verges; the bargeboards with their scallops and a bead, a turned finial with a drop,
// the trim board up the gable and the fascia
export function cabinRoof(k, { mid, half, RISE, CH, ang, sl, L, zc, zf, front, col = 0x3a3634, wood = 0x5a3020 }) {
  const P = put(k, 0, 0, 0), o = { gloss: 0.12 }, ow = { gloss: 0.3 };
  for (const s of [-1, 1]) {
    const cx = mid + s * half / 2, cy = CH + RISE / 2 + 0.05, u = [s * Math.cos(ang), -Math.sin(ang)], nrm = [s * Math.sin(ang), Math.cos(ang)], r = [0, 0, -s * ang];
    const at = (tt, off) => [cx + u[0] * tt + nrm[0] * off, cy + u[1] * tt + nrm[1] * off];
    for (let tt = -sl / 2 + 0.5; tt < sl / 2 - 0.2; tt += 0.85) { const [x, y] = at(tt, 0.038); P(bev(0.05, 0.006, L, 0.002), shade(col, 1.12), PAINT, x, y, zc, r, o); }
    { const [x, y] = at(sl / 2 + 0.012, -0.0); P(bev(0.024, 0.09, L, 0.004), 0x9a9ea2, METAL, x, y, zc, r, { gloss: 0.6 }); }
    for (const z of [zc - L / 2 - 0.004, zc + L / 2 + 0.004]) { const [x, y] = at(0, 0); P(bev(sl, 0.1, 0.008, 0.003), shade(col, 0.9), PAINT, x, y - 0.01, z, r, o); }
  }
  // the ridge capping: a strip of felt folded over the apex
  const ry = CH + RISE / 2 + 0.05 + (half / 2) * Math.tan(ang) + 0.035 / Math.cos(ang);
  for (const s of [-1, 1]) P(bev(0.16, 0.006, L + 0.01, 0.002), shade(col, 1.08), PAINT, mid + s * 0.07 * Math.cos(ang), ry - 0.07 * Math.sin(ang) + 0.004, zc, [0, 0, -s * ang], o);
  // bargeboards on the front gable: boards with a bead along the bottom edge and scallops hanging below it
  for (const s of [-1, 1]) {
    const sn = Math.sin(ang), cs = Math.cos(ang), bx = mid + s * half / 2 - s * sn * 0.096, by = CH + RISE / 2 + 0.05 - cs * 0.096, r = [0, 0, -s * ang];
    P(bev(sl, 0.12, 0.05, 0.008), wood, WOOD, bx, by, front, r, { grain: XA, ...ow });
    P(rotZ(new THREE.CylinderGeometry(0.01, 0.01, sl - 0.04, 8)).rotateZ(-s * ang), shade(wood, 1.1), WOOD, bx - sn * s * 0.05, by - 0.05 * cs, front + 0.026, [0, 0, 0], ow);
    for (let tt = -sl / 2 + 0.2; tt < sl / 2 - 0.1; tt += 0.34) { const x = bx + s * cs * tt - s * sn * 0.06, y = by - sn * tt - cs * 0.06;
      P(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 16, 1).rotateX(Math.PI / 2), wood, WOOD, x, y, front, [0, 0, 0], ow);
      P(ring(0.06, 0.004, 14, 4, Math.PI).rotateZ(Math.PI), shade(wood, 0.8), WOOD, x, y, front + 0.021, [0, 0, 0], ow); }
  }
  // the finial: a turned post on the apex, a ball and spike on top, a drop below
  P(bev(0.1, 0.3, 0.06, 0.01), wood, WOOD, mid, CH + RISE + 0.1, front + 0.02, [0, 0, 0], { grain: UP, ...ow });
  P(lath([[0.035, 0], [0.04, 0.02], [0.028, 0.04], [0.03, 0.06], [0.045, 0.09], [0.03, 0.13], [0.012, 0.15], [0.02, 0.17], [0.004, 0.24], [0, 0.245]], 14), wood, WOOD, mid, CH + RISE + 0.25, front + 0.02, [0, 0, 0], ow);
  P(lath([[0, 0], [0.012, 0.03], [0.03, 0.07], [0.026, 0.1], [0.032, 0.12], [0, 0.125]], 12), wood, WOOD, mid, CH + RISE - 0.17, front + 0.02, [0, 0, 0], ow);
  P(bev(0.12, RISE + 0.06, 0.04, 0.008), wood, WOOD, mid, CH + RISE / 2 - 0.07, front - 0.15, [0, 0, 0], { grain: UP, ...ow });
  mould(put(k, mid, front - 0.17, Math.PI), wood, WOOD, [[0, 0], [0.06, 0], [0.06, 0.08], [0.05, 0.095], [0, 0.1]], 2 * half - 0.6, 0, CH - 0.07, 0, 0, ow);
}

// the TV wall in the lounge: open studwork on the side wall's inner face (fx, the face; studs at z), noggins between
// them, a plywood board screwed on, a double socket on it, and the electrics up in the corner on a backboard (a
// consumer unit with its smoked cover, breakers and main switch, a fused spur, the cable clipped down the stud)
export function tvWall(k, { fx, studs, H, board, socket, cu }) {
  const PINE = 0xa65a26, o = { gloss: 0.25 };
  const W = (geo, col, kind, x, y, z, rot, oo) => k.parts.push(sp(geo, col, kind, [x, y, z], rot || [0, 0, 0], oo || o));
  const sx = fx - 0.025;
  for (const z of studs) { W(bev(0.05, H - 0.008, 0.07, 0.006), PINE, WOOD, sx, 0.008 + (H - 0.008) / 2, z, null, { grain: UP, ...o });
    for (const y of [0.3, 1.2, H - 0.25]) W(new THREE.CylinderGeometry(0.004, 0.004, 0.002, 6).rotateZ(Math.PI / 2), 0x6a6a6a, METAL, sx - 0.026, y, z, null, { gloss: 0.6 }); }
  const zs = [...studs].sort((p, q) => p - q);
  for (let i = 1; i < zs.length; i++) { const a = zs[i - 1] + 0.035, b = zs[i] - 0.035; if (b - a < 0.1) continue;
    const by = (a + b) / 2 > board.z - board.w / 2 - 0.1 && (a + b) / 2 < board.z + board.w / 2 + 0.1 ? 0.75 : 1.1; W(bev(0.05, 0.05, b - a, 0.005), PINE, WOOD, sx, by, (a + b) / 2, null, { grain: Z1v, ...o }); }
  // the plywood board, its screws
  const bx = fx - 0.011;
  W(bev(0.022, board.h, board.w, 0.004), 0xd8c09a, WOOD, bx, board.y, board.z, null, { grain: Z1v, gloss: 0.3 });
  for (const y of [board.y - board.h / 2 + 0.05, board.y, board.y + board.h / 2 - 0.05]) for (const dz of [-1, -0.33, 0.33, 1]) {
    const Q = put(k, bx - 0.011, board.z + dz * (board.w / 2 - 0.05), -Math.PI / 2); head(Q, 0x8a8a84, 0, y, 0, 0.0045); }
  { const Q = onWall(k, 'z', bx - 0.011, socket.z, -1);
    Q(bev(0.146, 0.086, 0.009, 0.004, 2), 0xf8f8f8, PAINT, 0, socket.y, -0.0045, [0, 0, 0], { gloss: 0.55 });
    for (const s of [-1, 1]) { Q(bev(0.012, 0.018, 0.006, 0.002), 0xe8e8e6, PAINT, s * 0.058, socket.y + 0.02, -0.011);
      for (const [dx, dy] of [[-0.012, -0.008], [0.012, -0.008], [0, 0.012]]) Q(bev(0.006, 0.003, 0.002, 0.0005), 0x222222, PAINT, s * 0.03 + dx, socket.y + dy, -0.0095);
      head(Q, 0xd8d8d4, s * 0.06, socket.y - 0.025, -0.009, 0.003); }
    Q(lath([[0.008, 0], [0.008, 0.03], [0.004, 0.04], [0, 0.04]], 8).rotateX(-Math.PI / 2), 0x1a1a1a, PAINT, 0.03, socket.y - 0.005, -0.009, [0, 0, 0], { gloss: 0.4 });   // (the telly's plug)
    Q(new THREE.CylinderGeometry(0.003, 0.003, 0.32, 6), 0x1a1a1a, PAINT, 0.03, socket.y - 0.165, -0.04, [0, 0, 0], { gloss: 0.3 }); }
  // the electrics: a backboard across the corner stud, the consumer unit, the fused spur, the cable down the stud
  const ex = sx - 0.025, CZ = cu.z;
  W(bev(0.018, 0.8, 0.4, 0.004), 0xc8a878, WOOD, ex - 0.009, cu.y - 0.2, CZ, null, { grain: UP, gloss: 0.25 });
  const ux = ex - 0.018, U = (geo, col, kind, lx, y, lz, oo) => W(geo, col, kind, ux - lx, y, CZ + lz, null, oo);
  U(bev(0.11, 0.26, 0.3, 0.01, 2), 0xf2f2ee, PAINT, 0.055, cu.y, 0, { gloss: 0.5 });
  U(bev(0.006, 0.2, 0.27, 0.004), 0x4a4a50, GLAZE, 0.113, cu.y + 0.005, 0, { gloss: 0.9 });
  U(bev(0.01, 0.012, 0.25, 0.003), 0x2a2a2a, PAINT, 0.112, cu.y + 0.06, 0, { gloss: 0.5 });
  for (let i = 0; i < 9; i++) { const z = -0.11 + i * 0.026, main = i === 0;
    U(bev(0.012, 0.07, 0.022, 0.003), main ? 0xc81e1e : 0xf4f4f0, PAINT, 0.116, cu.y + 0.01, z, { gloss: 0.5 });
    U(bev(0.01, 0.016, 0.01, 0.002), main ? 0x8a1010 : (i === 5 ? 0x3a6ab8 : 0x2a2a2a), PAINT, 0.126, cu.y + 0.022, z, { gloss: 0.5 }); }
  U(bev(0.004, 0.03, 0.22, 0.001), 0xf8f4e0, PAINT, 0.112, cu.y - 0.09, 0, { gloss: 0.2 });
  for (const s of [-1, 1]) U(rotZ(new THREE.CylinderGeometry(0.005, 0.005, 0.003, 8)), 0xd8d8d4, METAL, 0.111, cu.y - 0.11, s * 0.13, { gloss: 0.7 });
  // the fused spur under it, the cable from one to the other and on down the stud in clips
  U(bev(0.03, 0.086, 0.086, 0.004, 2), 0xf8f8f8, PAINT, 0.015, cu.y - 0.43, 0.08, { gloss: 0.55 });
  U(bev(0.006, 0.026, 0.016, 0.002), 0xc81e1e, PAINT, 0.033, cu.y - 0.415, 0.065, { gloss: 0.5 }); U(bev(0.006, 0.02, 0.026, 0.003), 0xe8e8e6, PAINT, 0.033, cu.y - 0.445, 0.095);
  const cxw = ux - 0.006, cab = (a, b) => k.parts.push(sp(rodG(a, b, 0.005, 8), 0xf4f4f0, PAINT, [0, 0, 0], [0, 0, 0], { gloss: 0.4 }));
  cab([cxw, cu.y - 0.13, CZ + 0.08], [cxw, cu.y - 0.386, CZ + 0.08]);
  cab([cxw, cu.y - 0.473, CZ + 0.08], [cxw, cu.y - 0.62, CZ + 0.08]);
  cab([cxw, cu.y - 0.62, CZ + 0.08], [sx - 0.03, cu.y - 0.62, CZ]);
  cab([sx - 0.03, cu.y - 0.62, CZ], [sx - 0.03, 0.1, CZ]);
  for (let y = cu.y - 0.75; y > 0.2; y -= 0.3) W(bev(0.006, 0.014, 0.016, 0.003), 0xf4f4f0, PAINT, sx - 0.028, y, CZ, null, { gloss: 0.4 });
}

// the dartboard cabinet (on a wall face at fx, out +x): a back, the carcass with a moulded front edge, the doors open
// flat either side (each a slab, a red-brown panel, a moulded frame round its chalkboard, a chalk tray, a knob),
// hinges, a catch; the raised oche on the floor
export function dartCabinet(k, { fx, y, z, col = 0x8a1a1a, oche }) {
  const W = (geo, c, kind, x, yy, zz, oo) => k.parts.push(sp(geo, c, kind, [x, yy, zz], [0, 0, 0], oo || { gloss: 0.4 }));
  W(bev(0.02, 0.64, 0.64, 0.004), 0x2a1a10, WOOD, fx + 0.01, y, z);
  k.blockers.push({ x0: fx, x1: fx + 0.12, z0: z - 0.66, z1: z + 0.66, y1: y + 0.33 });      // (at head height, doors open flat: you don't walk into it)
  for (const s of [-1, 1]) { W(bev(0.1, 0.035, 0.66, 0.006), col, WOOD, fx + 0.05, y + s * 0.3125, z, { grain: Z1v, gloss: 0.45 }); W(bev(0.1, 0.59, 0.035, 0.006), col, WOOD, fx + 0.05, y, z + s * 0.3125, { grain: UP, gloss: 0.45 }); }
  const F = onWall(k, 'z', fx + 0.1, z, 1);
  rectBars(F, shade(col, 1.15), WOOD, 0, y, -0.004, 0.68, 0.68, 0.028, 0.008, { gloss: 0.5 });
  F(bev(0.03, 0.01, 0.012, 0.003), 0xc9a24a, METAL, 0.31, y, -0.012, [0, 0, 0], { gloss: 0.85 });
  for (const s of [-1, 1]) { const dz = z + s * 0.49, D = onWall(k, 'z', fx + 0.025, dz, 1);
    W(bev(0.025, 0.64, 0.32, 0.005), col, WOOD, fx + 0.0125, y, dz, { grain: UP, gloss: 0.45 });
    W(bev(0.006, 0.6, 0.3, 0.002), 0x5a1010, WOOD, fx + 0.027, y, dz);
    rectBars(D, shade(col, 1.12), WOOD, 0, y, -0.008, 0.3, 0.6, 0.016, 0.012, { gloss: 0.5 });
    D(bev(0.24, 0.012, 0.03, 0.004), shade(col, 1.12), WOOD, 0, y - 0.288, -0.03, [0, 0, 0], { gloss: 0.5 });
    D(bev(0.24, 0.016, 0.004, 0.001), shade(col, 1.12), WOOD, 0, y - 0.274, -0.043, [0, 0, 0], { gloss: 0.5 });
    D(lath([[0.0055, 0], [0.0055, 0.02], [0, 0.021]], 8).rotateZ(Math.PI / 2), 0xf4f4f0, STONE, 0.02, y - 0.276, -0.026, [0, 0, 0], { gloss: 0.1 });
    D(lath([[0.008, 0], [0.006, 0.008], [0.011, 0.016], [0, 0.02]], 10).rotateX(-Math.PI / 2), 0xc9a24a, METAL, s * 0.12, y, -0.014, [0, 0, 0], { gloss: 0.85 });
    for (const dy of [-0.22, 0.22]) W(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 8), 0xc9a24a, METAL, fx + 0.031, y + dy, z + s * 0.332, { gloss: 0.85 }); }
  // the oche: a raised bar screwed to the floor, rubber end caps
  const O = put(k, oche.x, oche.z, 0, 0.008);
  O(bev(0.05, 0.018, oche.L, 0.006, 2), 0xffd400, PAINT, 0, 0.009, 0, [0, 0, 0], { gloss: 0.55, grain: Z1v });
  for (const s of [-1, 1]) O(bev(0.054, 0.02, 0.02, 0.006, 2), 0x1a1a1a, PAINT, 0, 0.01, s * (oche.L / 2 + 0.01), [0, 0, 0], { gloss: 0.3 });
  for (const dz of [-0.35, 0, 0.35]) O(lath([[0.005, 0], [0.004, 0.0015], [0, 0.002]], 8), 0x8a8a84, METAL, 0, 0.018, dz * oche.L, [0, 0, 0], { gloss: 0.6 });
}

// a bar stool: a buttoned leather seat with piping, a chrome gas column in a bellows shroud, a foot ring on struts, a
// domed chrome base with a rubber ring
export function barStool(k, x, z, col = 0x1a1a1a) {
  const P = put(k, x, z, 0), CH = 0xc8ccd0;
  P(lath([[0, 0], [0.2, 0], [0.215, 0.006], [0.222, 0.02], [0.215, 0.034], [0.2, 0.04], [0.06, 0.044], [0, 0.044]], 28), CH, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.85 });
  P(ring(0.214, 0.008, 28, 6), 0x1a1a1a, PAINT, 0, 0.008, 0, [Math.PI / 2, 0, 0], { gloss: 0.2 });
  P(lath([[0.03, 0], [0.03, 0.03], [0.022, 0.04]], 14), CH, METAL, 0, 0.04, 0, [0, 0, 0], { gloss: 0.85 });
  P(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 14), CH, METAL, 0, 0.21, 0, [0, 0, 0], { gloss: 0.9 });
  const bel = []; for (let i = 0; i <= 10; i++) bel.push([i % 2 ? 0.03 : 0.035, i * 0.012]); bel.push([0.022, 0.122]);
  P(lath(bel, 16), 0x1a1a1a, PAINT, 0, 0.35, 0, [0, 0, 0], { gloss: 0.4 });
  P(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 12), CH, METAL, 0, 0.53, 0, [0, 0, 0], { gloss: 0.9 });
  P(ring(0.15, 0.009, 32, 8), CH, METAL, 0, 0.3, 0, [Math.PI / 2, 0, 0], { gloss: 0.9 });
  for (let i = 0; i < 3; i++) { const a = i * 2.094; k.parts.push(sp(rodG([x + Math.cos(a) * 0.02, 0.3, z + Math.sin(a) * 0.02], [x + Math.cos(a) * 0.142, 0.3, z + Math.sin(a) * 0.142], 0.007, 8), CH, METAL, [0, 0, 0], [0, 0, 0], { gloss: 0.9 })); }
  P(new THREE.CylinderGeometry(0.06, 0.07, 0.012, 16), 0x2a2a2a, METAL, 0, 0.594, 0, [0, 0, 0], { gloss: 0.4 });
  P(lath([[0, 0], [0.165, 0], [0.175, 0.008], [0.178, 0.025], [0.172, 0.042], [0.15, 0.054], [0.06, 0.06], [0, 0.06]], 32), col, LEATHER, 0, 0.6, 0, [0, 0, 0], { gloss: 0.35 });
  P(ring(0.176, 0.005, 32, 6), shade(col, 1.4), LEATHER, 0, 0.625, 0, [Math.PI / 2, 0, 0], { gloss: 0.35 });
  for (let i = 0; i < 6; i++) { const a = i * 1.047; P(new THREE.SphereGeometry(0.008, 8, 6), shade(col, 1.6), LEATHER, Math.cos(a) * 0.09, 0.657, Math.sin(a) * 0.09, [0, 0, 0], { gloss: 0.4 }); }
  P(new THREE.SphereGeometry(0.008, 8, 6), shade(col, 1.6), LEATHER, 0, 0.659, 0, [0, 0, 0], { gloss: 0.4 });
}

// the grey coffee table: a top with softened edges, end panels for legs on levelling feet, a shelf between them, a
// drinks ring and a scuff on the top
export function coffeeTable(k, { x0, x1, z0, z1, col = 0xc8c6c0, H = 0.44 }) {
  const P = put(k, (x0 + x1) / 2, (z0 + z1) / 2, 0), w = x1 - x0, d = z1 - z0, o = { gloss: 0.35 };
  P(bev(w, 0.04, d, 0.012, 2), col, PAINT, 0, H - 0.02, 0, [0, 0, 0], { grain: XA, ...o });
  for (const s of [-1, 1]) { P(bev(0.06, H - 0.052, d - 0.02, 0.01, 2), shade(col, 0.96), PAINT, s * (w / 2 - 0.04), 0.012 + (H - 0.052) / 2, 0, [0, 0, 0], o);
    for (const t of [-1, 1]) P(lath([[0.014, 0], [0.014, 0.006], [0.008, 0.012], [0, 0.012]], 10), 0x1a1a1a, PAINT, s * (w / 2 - 0.04), 0, t * (d / 2 - 0.05), [0, 0, 0], { gloss: 0.3 }); }
  P(bev(w - 0.14, 0.025, d - 0.08, 0.008), shade(col, 0.97), PAINT, 0, 0.12, 0, [0, 0, 0], o);
  P(ring(0.034, 0.0035, 20, 4).scale(1, 1, 0.3), shade(col, 0.82), PAINT, -w * 0.3, H + 0.0004, d * 0.15, [Math.PI / 2, 0, 0], { gloss: 0.2 });
  P(bev(0.12, 0.0006, 0.012, 0.0003), shade(col, 0.88), PAINT, w * 0.32, H + 0.0003, -d * 0.3, [0, 0.4, 0], { gloss: 0.2 });
  solid(k, x0, H - 0.04, z0, x1, H, z1);
}
// a phone lying on a surface (y the surface), face up (the screen, the notch, the speaker) or face down (the camera)
export function phone(k, x, y, z, ry, up = true, col = 0x111111) {
  const P = put(k, x, z, ry, y);
  P(bev(0.075, 0.008, 0.155, 0.0035, 2), col, METAL, 0, 0.004, 0, [0, 0, 0], { gloss: 0.6 });
  if (up) { P(bev(0.068, 0.0008, 0.146, 0.0006), 0x0a0e12, GLAZE, 0, 0.0083, 0, [0, 0, 0], { gloss: 0.95 });
    P(bev(0.012, 0.0006, 0.004, 0.0002), 0x000000, GLAZE, 0, 0.0088, -0.068, [0, 0, 0], { gloss: 0.9 }); P(bev(0.016, 0.0004, 0.0016, 0.0002), 0x2a2a2a, METAL, 0, 0.0088, -0.0715); }
  else { P(bev(0.032, 0.002, 0.032, 0.007, 2), shade(col, 1.3), GLAZE, -0.018, 0.009, -0.052, [0, 0, 0], { gloss: 0.8 });
    for (const [dx, dz] of [[-0.026, -0.06], [-0.026, -0.044], [-0.01, -0.052]]) P(lath([[0.0055, 0], [0.0055, 0.0015], [0.003, 0.002], [0, 0.002]], 10), 0x050505, GLAZE, dx, 0.01, dz, [0, 0, 0], { gloss: 0.95 });
    P(new THREE.CylinderGeometry(0.0022, 0.0022, 0.001, 8), 0xf4f0d8, GLAZE, -0.009, 0.0105, -0.06, [0, 0, 0], { gloss: 0.9 }); }
  for (const s of [-1, 1]) P(bev(0.0012, 0.003, 0.02, 0.0005), 0x2a2a2a, METAL, 0.0378, 0.004, s * 0.02 - 0.02, [0, 0, 0], { gloss: 0.7 });
}
// a card machine: the body, its screen, a 3x4 keypad, the coloured keys, the receipt roll's slot
export function cardMachine(k, x, y, z, ry) {
  const P = put(k, x, z, ry, y), BK = 0x2a2a2a;
  P(bev(0.08, 0.026, 0.17, 0.01, 2), BK, PAINT, 0, 0.013, 0, [0, 0, 0], { gloss: 0.45 });
  P(bev(0.084, 0.04, 0.05, 0.012, 2), BK, PAINT, 0, 0.02, -0.06, [0, 0, 0], { gloss: 0.45 });
  P(bev(0.06, 0.002, 0.04, 0.001), 0x1a3a2a, GLAZE, 0, 0.041, -0.06, [0, 0, 0], { gloss: 0.9 });
  P(bev(0.05, 0.004, 0.003, 0.001), 0x0a0a0a, PAINT, 0, 0.038, -0.083, [0, 0, 0], { gloss: 0.3 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) P(bev(0.016, 0.004, 0.011, 0.002), 0x4a4a4a, PAINT, (c - 1) * 0.021, 0.027, -0.012 + r * 0.016, [0, 0, 0], { gloss: 0.5 });
  for (const [c, col] of [[-1, 0xc81e1e], [0, 0xe8c81e], [1, 0x2a9a3a]]) P(bev(0.016, 0.004, 0.011, 0.002), col, PAINT, c * 0.021, 0.027, 0.054, [0, 0, 0], { gloss: 0.5 });
}
// a glazed bowl heaped with marshmallows (n of them, pastel), on a surface at y
export function sweetBowl(k, x, y, z, n = 10, cols = [0xffb0d0, 0xb0e0ff, 0xfff0a0, 0xd0b0ff, 0xffffff]) {
  const P = put(k, x, z, 0, y);
  P(lath([[0, 0], [0.05, 0], [0.055, 0.006], [0.05, 0.01], [0.09, 0.055], [0.11, 0.072], [0.108, 0.076], [0.098, 0.07], [0.06, 0.024], [0, 0.018]], 28), 0xf4f4f4, GLAZE, 0, 0, 0, [0, 0, 0], { gloss: 0.85 });
  P(ring(0.104, 0.003, 28, 4), 0x3a6a9a, GLAZE, 0, 0.074, 0, [Math.PI / 2, 0, 0], { gloss: 0.85 });
  const mm = lath([[0, 0], [0.014, 0], [0.018, 0.004], [0.018, 0.026], [0.014, 0.03], [0, 0.03]], 10);
  for (let i = 0; i < n; i++) { const r = i < 6 ? 0.055 : 0.02, a = i * 2.4; P(mm.clone(), cols[i % cols.length], FABRIC, Math.cos(a) * r, 0.026 + (i >= 6 ? 0.026 : 0) + (i % 3) * 0.004, Math.sin(a) * r, [(i % 4) * 0.4, a, (i % 3) * 0.5], { gloss: 0.15 }); }
}
// the lightbox's case (front toward local -z, its message a separate print): a black case with a raised rim, a USB
// lead out of the back down to the surface it stands on
export function lightboxCase(k, x, y, z, w = 0.34, h = 0.24) {
  const P = put(k, x, z, Math.PI, y);
  P(bev(w, h, 0.05, 0.008, 2), 0x111111, PAINT, 0, h / 2, 0, [0, 0, 0], { gloss: 0.5 });
  k.colliders.push({ min: V3(x - w / 2, y, z - 0.04), max: V3(x + w / 2, y + h, z + 0.04) });      // (food lands on it, never in it)
  rectBars(P, 0x1e1e1e, PAINT, 0, h / 2, -0.03, w, h, 0.014, 0.01, { gloss: 0.6 });
  P(bev(0.02, 0.008, 0.012, 0.003), 0x2a2a2a, PAINT, w / 2 - 0.04, 0.015, 0.031, [0, 0, 0], { gloss: 0.4 });
  k.parts.push(sp(rodG([x - w / 2 + 0.04, y + 0.012, z - 0.037], [x - w / 2 + 0.02, y + 0.003, z - 0.1], 0.003, 6), 0x1a1a1a, PAINT, [0, 0, 0], [0, 0, 0], { gloss: 0.3 }));
  k.parts.push(sp(rodG([x - w / 2 + 0.02, y + 0.003, z - 0.1], [x - w / 2 - 0.1, y + 0.003, z - 0.16], 0.003, 6), 0x1a1a1a, PAINT, [0, 0, 0], [0, 0, 0], { gloss: 0.3 }));
}
// a shaggy rug's edge round its printed pile (x0..x1 x z0..z1): a soft rounded border and tufts all along it
export function rugEdge(k, x0, z0, x1, z1, col = 0x9a9a98) {
  const P = put(k, 0, 0, 0), b = 0.035, h = 0.02;
  P(bev(x1 - x0 + 2 * b, h, b, 0.009, 2), col, FABRIC, (x0 + x1) / 2, 0.006 + h / 2, z0 - b / 2, [0, 0, 0], { gloss: 0.03 });
  P(bev(x1 - x0 + 2 * b, h, b, 0.009, 2), col, FABRIC, (x0 + x1) / 2, 0.006 + h / 2, z1 + b / 2, [0, 0, 0], { gloss: 0.03 });
  for (const x of [x0 - b / 2, x1 + b / 2]) P(bev(b, h, z1 - z0, 0.009, 2), col, FABRIC, x, 0.006 + h / 2, (z0 + z1) / 2, [0, 0, 0], { gloss: 0.03 });
  const tuft = new THREE.IcosahedronGeometry(0.014, 0);
  const along = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 0.045); for (let i = 0; i <= n; i++) { const t = i / n;
    P(tuft.clone(), shade(col, 0.92 + rnd() * 0.16), FABRIC, ax + (bx - ax) * t + (rnd() - 0.5) * 0.02, 0.022 + rnd() * 0.006, az + (bz - az) * t + (rnd() - 0.5) * 0.02, [rnd() * 3, rnd() * 3, 0], { gloss: 0.03, scl: [1, 0.6 + rnd() * 0.3, 1] }); } };
  along(x0 - b / 2, z0 - b / 2, x1 + b / 2, z0 - b / 2); along(x0 - b / 2, z1 + b / 2, x1 + b / 2, z1 + b / 2); along(x0 - b / 2, z0, x0 - b / 2, z1); along(x1 + b / 2, z0, x1 + b / 2, z1);
}
// a pedal bin (front toward +z), its lid propped open, the liner rolled over the rim and bulging with rubbish
export function pedalBin(k, x, z, col = 0x2a2a2a) {
  const P = put(k, x, z, 0), o = { gloss: 0.55 };
  P(bev(0.3, 0.03, 0.32, 0.01, 2), 0x111111, PAINT, 0, 0.015, 0, [0, 0, 0], { gloss: 0.3 });
  P(bev(0.32, 0.48, 0.34, 0.04, 3), col, METAL, 0, 0.03 + 0.24, 0, [0, 0, 0], o);
  for (const y of [0.1, 0.44]) P(bev(0.326, 0.006, 0.346, 0.04, 2), shade(col, 1.3), METAL, 0, y, 0, [0, 0, 0], o);
  P(bev(0.12, 0.014, 0.07, 0.006, 2), 0x111111, PAINT, 0, 0.022, 0.2, [-0.15, 0, 0], { gloss: 0.3 });
  P(bev(0.334, 0.03, 0.354, 0.012, 2), 0x0e0e0e, PAINT, 0, 0.525, 0, [0, 0, 0], { gloss: 0.7 });
  P(new THREE.SphereGeometry(0.17, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1.05), 0x0e0e0e, PAINT, 0, 0.535, 0, [0, 0, 0], { gloss: 0.7 });
  const lid = bev(0.33, 0.04, 0.34, 0.02, 2); lid.translate(0, 0.02, 0.17); lid.rotateX(-1.9);
  P(lid, col, METAL, 0, 0.54, -0.175, [0, 0, 0], o);
  for (const s of [-1, 1]) P(rotZ(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 8)), 0x111111, PAINT, s * 0.13, 0.54, -0.175, [0, 0, 0], { gloss: 0.3 });
}
// a plastic beer crate (open top) at y: walls with ribs, rounded corner posts, a handle slot each end, a rim; dividers
// for the bottles ([cols, rows]) if asked
export function crate(k, x, z, y, col, { w = 0.55, d = 0.4, h = 0.26, cells = null } = {}) {
  const P = put(k, x, z, 0, y), t = 0.012, o = { gloss: 0.4 }, dk = shade(col, 0.8);
  P(bev(w - 0.02, t, d - 0.02, 0.004), dk, PAINT, 0, t / 2 + 0.006, 0, [0, 0, 0], o);      // (the base raised on its ribs, 18mm up: on the floor, the floor showed through it)
  for (const s of [-1, 1]) { P(bev(w - 0.04, h, t, 0.004), col, PAINT, 0, h / 2, s * (d / 2 - t / 2), [0, 0, 0], o); P(bev(t, h, d - 0.04, 0.004), col, PAINT, s * (w / 2 - t / 2), h / 2, 0, [0, 0, 0], o); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(bev(0.03, h, 0.03, 0.01, 2), col, PAINT, sx * (w / 2 - 0.015), h / 2, sz * (d / 2 - 0.015), [0, 0, 0], o);
  for (const y2 of [h * 0.35, h * 0.68]) { for (const s of [-1, 1]) { P(bev(w - 0.06, 0.012, 0.006, 0.003), col, PAINT, 0, y2, s * (d / 2 + 0.002), [0, 0, 0], o); P(bev(0.006, 0.012, d - 0.06, 0.003), col, PAINT, s * (w / 2 + 0.002), y2, 0, [0, 0, 0], o); } }
  for (const s of [-1, 1]) { P(bev(0.004, 0.035, 0.13, 0.015), 0x0c0c0c, PAINT, s * (w / 2 + 0.0012), h - 0.045, 0, [0, 0, 0], { gloss: 0.2 });
    P(bev(w - 0.02, 0.012, 0.016, 0.005), shade(col, 1.08), PAINT, 0, h - 0.006, s * (d / 2 - 0.008), [0, 0, 0], o); P(bev(0.016, 0.012, d - 0.02, 0.005), shade(col, 1.08), PAINT, s * (w / 2 - 0.008), h - 0.006, 0, [0, 0, 0], o); }
  if (cells) { const [nc, nr] = cells; for (let i = 1; i < nc; i++) P(bev(0.006, h * 0.6, d - 2 * t, 0.002), dk, PAINT, -w / 2 + i * w / nc, t + h * 0.3, 0, [0, 0, 0], o);
    for (let j = 1; j < nr; j++) P(bev(w - 2 * t, h * 0.6, 0.006, 0.002), dk, PAINT, 0, t + h * 0.3, -d / 2 + j * d / nr, [0, 0, 0], o); }
}
// a full black bin bag: lumpy and creased, sat on the floor, its neck twisted and tied with two ears
// a festoon bulb's holder: a black moulded socket with a collar (the bulb is the level's lamp, under it)
export function festoonHolder(k, x, y, z) {
  k.parts.push(sp(lath([[0.012, 0], [0.012, 0.016], [0.014, 0.018], [0.014, 0.022], [0.009, 0.03], [0.004, 0.04], [0, 0.04]], 10), 0x1a1a1a, PAINT, [x, y + 0.012, z], [0, 0, 0], { gloss: 0.5 }));
}
// an LED strip in an aluminium channel on a wall face (axis/c, out d), a0..a1 along it at y, clips every 60cm
export function ledChannels(k, list) { for (const a of list) ledChannel(k, ...a); }
function ledChannel(k, axis, c, a0, a1, y, d) {
  const P = onWall(k, axis, c, (a0 + a1) / 2, d), L = a1 - a0;
  P(bev(L, 0.03, 0.016, 0.003), 0xc0c4c8, METAL, 0, y, -0.008, [0, 0, 0], { gloss: 0.7, grain: XA });
  P(bev(L - 0.004, 0.02, 0.003, 0.001), 0xf4f6f8, GLAZE, 0, y, -0.0165, [0, 0, 0], { gloss: 0.6 });
  for (let a = -L / 2 + 0.3; a < L / 2 - 0.1; a += 0.6) P(bev(0.012, 0.03, 0.02, 0.003), 0xe8e8e8, PAINT, a, y, -0.01, [0, 0, 0], { gloss: 0.5 });
  for (const s of [-1, 1]) P(bev(0.004, 0.03, 0.016, 0.0015), 0x2a2a2a, PAINT, s * (L / 2 - 0.002), y, -0.008, [0, 0, 0], { gloss: 0.4 });
}
