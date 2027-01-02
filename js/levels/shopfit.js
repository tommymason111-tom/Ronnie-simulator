// LIDL'S FIXTURES IN DETAIL (the shop remodel: docs/remodel/shop.md). The shop's shelving, fridges, freezers, bins,
// pallets, crates and signs, each built from its real parts (uprights with their slots, cantilever brackets, ticket
// channels that hold the price strips, door frames, handles on stand-offs, round wire, deck boards with their grain...)
// and each part saying what it's made of (surface.js): one merged mesh per patch as before, so no draws added.
// Only what you see is made here: supermarket.js keeps what things do (colliders, blockers, stock, spawns, signs).
// Every builder works in a local frame: x along the fixture, z out of its front, y up (see frame()).
import * as THREE from './three.js';
import { sp, bev as roundBox, moulding, turned, WOOD, METAL, GLAZE, PAINT } from './surface.js';
// a part's rounded box; but a thin one with a rounding under 3mm (a crate's ribs, a wire, a strip of tape, a key) is a
// plain box: its rounding is under a pixel from anywhere you can stand, and the shop has thousands of them (108
// triangles each as a rounded box, 12 as a box: ~150k fewer triangles in view, the same picture)
export const bev = (w, h, d, r = 0.01, seg = 1) => r <= 0.003 && Math.min(w, h, d) <= 0.016 ? new THREE.BoxGeometry(w, h, d) : roundBox(w, h, d, r, seg);

// a local frame at (x, z) turned ry about y: put(geo, colour, kind, gloss, lx, y, lz, rot) places a part, rot turning
// it in the frame first; put.at(lx, lz) gives the world spot
export function frame(k, x, z, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), E = new THREE.Euler(), M = new THREE.Matrix4();
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const put = (geo, col, kind, gloss, lx, y, lz, rot = null) => {
    if (rot && (rot[0] || rot[1] || rot[2])) geo.applyMatrix4(M.makeRotationFromEuler(E.set(rot[0], rot[1], rot[2])));
    const [px, pz] = at(lx, lz); k.parts.push(sp(geo, col, kind, [px, y, pz], [0, ry, 0], { gloss }));
  };
  put.at = at; put.ry = ry; put.k = k; return put;
}
// which way a frame turns so that its front (+z) faces a world direction: +z, -z, +x, -x
export const FACE = { pz: 0, nz: Math.PI, px: Math.PI / 2, nx: -Math.PI / 2 };

// ---------------------------------------------------------------- shapes
export const rod = (r, L, axis = 'y', seg = 8, open = false) => { const g = new THREE.CylinderGeometry(r, r, L, seg, 1, open); if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); return g; };
// a ticket channel (the C-shaped strip along a shelf's front that the price tickets slide into): its back at z = 0,
// bottom at y = 0, 45mm tall, lips 20mm out; the ticket strip sits in the recess at z 0.0135 .. 0.0195
export const CHANNEL = [[0, 0], [0.019, 0], [0.021, 0.002], [0.021, 0.005], [0.013, 0.006], [0.013, 0.039], [0.021, 0.04], [0.021, 0.043], [0.019, 0.045], [0, 0.045]];
// a half-round bumper / nosing 40mm tall, 28mm out
const NOSE = [[0, 0], [0.012, 0.002], [0.022, 0.008], [0.028, 0.02], [0.022, 0.032], [0.012, 0.038], [0, 0.04]];
// rows of little dark slots (perforations, the slots up an upright): quads facing +z, centred on 0
function slots(nx, ny, w, h, px, py) {
  const P = [], N = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x0 = (i - (nx - 1) / 2) * px - w / 2, y0 = (j - (ny - 1) / 2) * py - h / 2, x1 = x0 + w, y1 = y0 + h;
    P.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0); for (let q = 0; q < 6; q++) N.push(0, 0, 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
// a flat triangle-ish bracket in the y-z plane (out along z, down along y), t thick
export const bracket = (out, drop, t) => moulding([[0, 0], [out, 0], [out, -0.012], [0.02, -drop], [0, -drop]], t);

export const COL = { SHELF: 0xc6c9cd, LEDGE: 0xdadcdf, BLACK: 0x26282c, DARK: 0x1a1b1e, STEEL: 0xa8aeb6, CHROME: 0xd8dce0, WHITE: 0xf4f5f6, BLUE: 0x1e4ea8, YEL: 0xffd400, LINER: 0xdfe3e7, PINE: 0xc8a070 };

// ---------------------------------------------------------------- shelving
// A gondola run along z at x, z0..z1 (sides: which faces have shelves, -1 / +1 in x). spine: half its thickness;
// shelf: how far out the shelves reach; base: how far out the base deck reaches; H: the spine's height; levels: the
// shelves' heights (the first sits on the base deck). Double-sided (the aisles) or one-sided against a wall.
export function gondola(k, x, z0, z1, { sides = [-1, 1], spine = 0.25, shelf = 0.55, base = 0.55, H = 1.8, levels = [0.1, 0.55, 1.05, 1.5], back = false } = {}) {
  const L = z1 - z0, zc = (z0 + z1) / 2, nb = Math.max(1, Math.round(L / 1.0)), bw = L / nb;
  for (const s of sides) {
    const put = frame(k, x, zc, s > 0 ? FACE.px : FACE.nx);      // (lx runs along z: -z for +x, +z for -x; symmetrical)
    // the base deck's kick plate, brushed, a toe recess above the floor
    put(bev(L - 0.004, 0.075, 0.014, 0.004), 0x3a3c40, METAL, 0.45, 0, 0.0475, base - 0.007);
    put(bev(L - 0.01, 0.012, 0.02, 0.003), COL.DARK, PAINT, 0.2, 0, 0.006, base - 0.03);
    // the spine: a panel per bay and row between the uprights
    const rows = 3, rh = (H - 0.1) / rows;
    for (let b = 0; b < nb; b++) for (let r = 0; r < rows; r++)
      put(bev(bw - 0.05, rh - 0.008, 0.02, 0.004), COL.SHELF, PAINT, 0.3, -L / 2 + (b + 0.5) * bw, 0.1 + (r + 0.5) * rh, spine - 0.01);
    // slotted uprights at every bay end
    for (let b = 0; b <= nb; b++) { const a = Math.min(L / 2 - 0.0225, Math.max(-L / 2 + 0.0225, -L / 2 + b * bw));
      put(bev(0.045, H - 0.08, 0.03, 0.006), COL.STEEL, METAL, 0.55, a, 0.06 + (H - 0.08) / 2, spine - 0.005);
      put(slots(1, Math.floor((H - 0.3) / 0.05), 0.008, 0.026, 0, 0.05), COL.DARK, PAINT, 0.1, a, 0.15 + (H - 0.3) / 2, spine + 0.0112); }
    // shelves: a deck per bay, cantilever brackets under it, the ticket channel along the front
    levels.forEach((y, li) => {
      const dep = shelf - spine;
      for (let b = 0; b < nb; b++) put(bev(bw - 0.012, 0.025, dep - 0.004, 0.005), COL.LEDGE, PAINT, 0.4, -L / 2 + (b + 0.5) * bw, y + 0.0025, spine + dep / 2);
      put(moulding(CHANNEL, L - 0.004), COL.SHELF, METAL, 0.45, 0, y - 0.03, shelf);
      if (li) for (let b = 0; b <= nb; b++) { const a = Math.min(L / 2 - 0.03, Math.max(-L / 2 + 0.03, -L / 2 + b * bw));
        put(bracket(dep - 0.03, 0.1, 0.008), COL.STEEL, METAL, 0.5, a, y - 0.01, spine); }
    });
    // the header: a blue fascia either side of the top panel
    put(bev(L - 0.004, 0.14, 0.012, 0.004), COL.BLUE, PAINT, 0.4, 0, H + 0.08, spine + 0.006);
  }
  // the base deck, the top panel with a rounded capping, end panels with half-round caps
  const w0 = Math.min(...sides) < 0 ? -base : -spine, w1 = Math.max(...sides) > 0 ? base : spine, wc = x + (w0 + w1) / 2, ww = w1 - w0;
  const put = frame(k, wc, zc, FACE.px);
  put(bev(L, 0.085, ww - 0.03, 0.01), COL.BLACK, PAINT, 0.3, 0, 0.0425, 0);
  // a plain back panel on a side with no shelves (a one-sided run you can see behind)
  if (back) for (const s of [-1, 1]) if (!sides.includes(s)) frame(k, x, zc, s > 0 ? FACE.px : FACE.nx)(bev(L - 0.05, H - 0.1, 0.02, 0.004), COL.SHELF, PAINT, 0.3, 0, 0.1 + (H - 0.1) / 2, spine - 0.01);
  const sw = spine * 2, sx = x - wc;
  put(bev(L, 0.17, sw, 0.012), COL.SHELF, PAINT, 0.35, 0, H + 0.085, sx);
  { const g = rod(sw / 2 + 0.006, L, 'x', 12); g.scale(1, 0.4, 1); put(g, COL.WHITE, PAINT, 0.45, 0, H + 0.17, sx); }
  for (const e of [-1, 1]) {
    put(bev(0.025, H + 0.12, sw + 0.02, 0.008), COL.WHITE, PAINT, 0.4, e * (L / 2 - 0.0095), (H + 0.12) / 2, sx);      // (each a few mm proud of what's behind it: flush, they flickered)
    // (the end you walk up to: a blue edge up each side, a price strip across it, and a yellow offer card in a clear holder with its blue stripe)
    { const xo = e * (L / 2 + 0.0055), wp = sw + 0.02, top = H + 0.12; for (const q of [-1, 1]) put(bev(0.012, top - 0.1, 0.022, 0.003), COL.BLUE, PAINT, 0.5, xo, 0.1 + (top - 0.1) / 2, sx + q * (wp / 2 - 0.011));
      if (wp > 0.2) { put(bev(0.012, 0.05, wp - 0.05, 0.003), COL.YELLOW || 0xf2c800, PAINT, 0.45, xo, H * 0.52, sx); const cw = Math.min(0.3, wp - 0.1), ch = cw * 1.3, cy = H * 0.52 + 0.07 + ch / 2;
        put(bev(0.01, ch, cw, 0.003), COL.YELLOW || 0xf2c800, PAINT, 0.5, xo, cy, sx); put(bev(0.006, ch * 0.24, cw - 0.03, 0.002), COL.BLUE, PAINT, 0.5, xo + e * 0.0055, cy + ch * 0.3, sx);
        for (const [dy, l] of [[0.02, 0.7], [-0.12, 0.5], [-0.26, 0.62]]) put(bev(0.006, ch * 0.07, (cw - 0.05) * l, 0.002), COL.BLUE, PAINT, 0.5, xo + e * 0.0055, cy + ch * dy, sx); } }
    put(bev(0.03, 0.08, ww - 0.04, 0.008), COL.BLACK, PAINT, 0.3, e * (L / 2 - 0.009), 0.04, 0);
  }
}

// An open multideck chiller run along a line: (cx, cz) the middle of its back, front facing ry (FACE), length L.
// Black outside, a perforated grey liner, an end panel either end with the classic stepped profile, the well with its
// louvred kick grille and a steel bumper, the canopy with a light diffuser, the air-curtain grille and a night blind,
// shelves with brackets, ticket channels, acrylic fences and LED strips; uprights between the bays.
export const MD_TOP = 2.2;
export function multideck(k, cx, cz, ry, L, tiers) {
  const put = frame(k, cx, cz, ry), nb = Math.max(1, Math.round(L / 1.25)), bw = L / nb, T = MD_TOP;
  put(bev(L, T, 0.06, 0.008), COL.BLACK, PAINT, 0.35, 0, T / 2, 0.03);                                   // the outer back
  put(bev(L - 0.08, T - 0.5, 0.02, 0.004), COL.LINER, PAINT, 0.3, 0, 0.3 + (T - 0.5) / 2, 0.07);        // the liner
  // perforations: a band of slots under every shelf (the air comes back in through them)
  for (const y of tiers) put(slots(Math.floor((L - 0.2) / 0.03), 3, 0.012, 0.006, 0.03, 0.014), 0x6a6e74, PAINT, 0.1, 0, y + 0.09, 0.0815);
  // the end panels
  const PROF = [[0, 0], [0.68, 0], [0.68, 0.3], [0.65, 0.34], [0.62, 0.42], [0.62, 1.86], [0.65, 1.95], [0.7, 2.0], [0.71, 2.1], [0.7, 2.18], [0.66, T], [0, T]];
  for (const e of [-1, 1]) { put(moulding(PROF, 0.04), COL.BLACK, PAINT, 0.4, e * (L / 2 - 0.02), 0, 0);
    put(moulding([[0.6, 0.42], [0.625, 0.42], [0.625, 1.86], [0.6, 1.86]], 0.042), COL.CHROME, METAL, 0.75, e * (L / 2 - 0.02), 0, 0); }   // a steel edge trim
  // the well: deck, louvred kick grille, the bumper, an acrylic riser along its top
  put(bev(L - 0.08, 0.3, 0.6, 0.01), COL.BLACK, PAINT, 0.35, 0, 0.15, 0.36);
  put(bev(L - 0.1, 0.13, 0.012, 0.004), COL.DARK, PAINT, 0.2, 0, 0.09, 0.665);
  for (const y of [0.045, 0.07, 0.095, 0.12]) put(rod(0.005, L - 0.14, 'x', 6), 0x55585e, METAL, 0.5, 0, y, 0.674);
  put(moulding(NOSE, L - 0.08), COL.CHROME, METAL, 0.8, 0, 0.2, 0.66);
  put(bev(L - 0.1, 0.08, 0.008, 0.003), 0xcfe8f0, GLAZE, 0.9, 0, 0.34, 0.655);
  // the canopy: body, diffuser, honeycomb air grille, the rolled-up night blind in its cassette
  put(bev(L - 0.08, 0.2, 0.66, 0.02), COL.BLACK, PAINT, 0.4, 0, 2.1, 0.36);
  put(bev(L - 0.12, 0.012, 0.09, 0.004), 0xf4fbff, GLAZE, 0.6, 0, 1.995, 0.6);
  put(bev(L - 0.12, 0.01, 0.07, 0.003), 0x2a2c30, PAINT, 0.1, 0, 1.996, 0.47);
  { const g = slots(Math.floor((L - 0.2) / 0.02), 3, 0.012, 0.012, 0.02, 0.02); g.rotateX(Math.PI / 2); put(g, 0x0e0f10, PAINT, 0.05, 0, 1.9895, 0.47); }
  put(rod(0.028, L - 0.14, 'x', 12), 0x9aa0a6, METAL, 0.55, 0, 1.96, 0.66);
  put(bev(L - 0.12, 0.01, 0.03, 0.003), 0x6a6e74, METAL, 0.5, 0, 1.93, 0.69);                               // the blind's pull bar
  // shelves
  tiers.forEach((y) => {
    put(bev(L - 0.1, 0.022, 0.5, 0.005), 0xe8ecef, PAINT, 0.4, 0, y, 0.33);
    put(moulding(CHANNEL, L - 0.1), COL.SHELF, METAL, 0.45, 0, y - 0.033, 0.58);
    put(bev(L - 0.1, 0.05, 0.004, 0.0015), 0xd6eef6, GLAZE, 0.9, 0, y + 0.036, 0.574);                       // acrylic fence
    put(bev(L - 0.14, 0.008, 0.02, 0.003), 0xffffff, GLAZE, 0.6, 0, y - 0.016, 0.55);                         // LED strip
    for (let b = 1; b < nb; b++) put(bracket(0.46, 0.08, 0.006), COL.STEEL, METAL, 0.5, -L / 2 + b * bw, y - 0.011, 0.08);
  });
  for (let b = 1; b < nb; b++) put(bev(0.04, T - 0.55, 0.02, 0.005), COL.STEEL, METAL, 0.5, -L / 2 + b * bw, 0.3 + (T - 0.55) / 2, 0.09);
}
// the board over a fixture on two posts (the sign on it is supermarket.js's): w wide, its bottom at y0, standing at lz
export function headerBoard(k, cx, cz, ry, w, h, y0, lz, posts = 2) {
  const put = frame(k, cx, cz, ry);
  put(bev(w, h, 0.03, 0.01), COL.BLUE, PAINT, 0.4, 0, y0 + 0.1 + h / 2, lz);
  for (const e of [-1, 1]) { put(bev(w + 0.012, 0.012, 0.034, 0.004), 0xc8ccd0, METAL, 0.65, 0, y0 + 0.1 + (e > 0 ? h : 0) + e * 0.006, lz);
    put(bev(0.012, h + 0.024, 0.034, 0.004), 0xc8ccd0, METAL, 0.65, e * (w / 2 + 0.006), y0 + 0.1 + h / 2, lz); }
  for (let i = 0; i < posts; i++) { const a = posts > 1 ? (i / (posts - 1) - 0.5) * Math.min(w - 0.3, 2.0) : 0;
    put(rod(0.008, 0.11, 'y', 8), 0x888c92, METAL, 0.6, a, y0 + 0.055, lz); put(rod(0.02, 0.008, 'y', 10), 0x888c92, METAL, 0.6, a, y0 + 0.004, lz); }
}

// A bank of glass-door fridges or freezers: its back at (cx, cz), facing ry, L long, D deep, H2 tall. Plinth with a
// louvred kick grille, a top with a blue header, white end panels, the liner, wire shelves with ticket channels, and
// a framed door per bay: stiles, rails, gaskets, a chrome handle on stand-offs, hinges, an LED bar inside each mullion.
// o: { shelves (heights), shelfTo (how far out they reach), body, liner, header, doors (how many), frameCol }
export function glassDoors(k, cx, cz, ry, L, D, H2, { shelves = [], shelfTo = D - 0.1, body = COL.WHITE, liner = 0xe8eef2, header = COL.BLUE, doors = null, frameCol = 0x2a2c30, top = true, hdrH = 0.18 } = {}) {
  const put = frame(k, cx, cz, ry), nd = doors || Math.max(1, Math.round(L / 0.75)), dw = L / nd;
  put(bev(L, 0.12, D - 0.04, 0.008), COL.BLACK, PAINT, 0.3, 0, 0.06, (D - 0.04) / 2);
  put(bev(L - 0.04, 0.085, 0.01, 0.003), COL.DARK, PAINT, 0.2, 0, 0.06, D - 0.035);
  for (const y of [0.035, 0.06, 0.085]) put(rod(0.004, L - 0.08, 'x', 6), 0x55585e, METAL, 0.5, 0, y, D - 0.028);
  put(bev(L, H2 - 0.12, 0.06, 0.006), liner, PAINT, 0.35, 0, 0.12 + (H2 - 0.12) / 2, 0.03);
  for (const e of [-1, 1]) put(bev(0.05, H2 + 0.08, D + 0.01, 0.01), body, PAINT, 0.45, e * (L / 2 - 0.025), (H2 + 0.08) / 2, (D + 0.01) / 2);
  if (top) put(bev(L, 0.08, D, 0.012), body, PAINT, 0.45, 0, H2 + 0.04, D / 2);
  put(bev(L, hdrH, 0.03, 0.006), header, PAINT, 0.45, 0, H2 + hdrH / 2 + (top ? 0.06 : -0.02), D + 0.015);
  put(bev(L - 0.04, 0.012, 0.02, 0.004), 0xf4fbff, GLAZE, 0.6, 0, H2 - 0.02 + (top ? 0.06 : -0.02) - 0.006, D + 0.012);
  // wire shelves: a deck of wires on two bearers, a front rod, the ticket channel
  for (const y of shelves) {
    put(bev(L - 0.1, 0.012, shelfTo - 0.04, 0.004), 0xd8e4ea, METAL, 0.45, 0, y + 0.0065, 0.02 + (shelfTo - 0.04) / 2);
    { const g = slots(Math.floor((L - 0.14) / 0.025), 1, 0.005, shelfTo - 0.08, 0.025, 1); g.rotateX(-Math.PI / 2); put(g, 0x6a7076, PAINT, 0.1, 0, y + 0.0135, 0.02 + (shelfTo - 0.04) / 2); }      // (the gaps between the wires)
    put(moulding(CHANNEL, L - 0.1), COL.SHELF, METAL, 0.45, 0, y - 0.03, shelfTo - 0.02);
  }
  // the doors
  const FD = 0.04, fz = D + FD / 2, dh = H2 - 0.125;
  for (let i = 0; i < nd; i++) {
    const a0 = -L / 2 + i * dw, ac = a0 + dw / 2, hinge = i % 2 ? 1 : -1;
    for (const e of [-1, 1]) put(bev(0.042, dh, FD, 0.008), frameCol, PAINT, 0.5, ac + e * (dw / 2 - 0.024), 0.12 + dh / 2, fz);
    put(bev(dw - 0.09, 0.07, FD, 0.008), frameCol, PAINT, 0.5, ac, 0.12 + 0.035, fz);
    put(bev(dw - 0.09, 0.05, FD, 0.008), frameCol, PAINT, 0.5, ac, 0.12 + dh - 0.025, fz);
    put(bev(dw - 0.1, 0.004, 0.006, 0.0015), 0x111111, PAINT, 0.2, ac, 0.12 + 0.072, fz + 0.012);           // the glazing bead
    put(bev(0.01, dh - 0.02, 0.03, 0.003), 0x111214, PAINT, 0.15, a0 + (i ? 0 : 0.005), 0.12 + dh / 2, fz - 0.004);   // the gasket between doors
    put(bev(0.022, dh - 0.3, 0.012, 0.004), 0xf4fbff, GLAZE, 0.6, ac + hinge * (dw / 2 - 0.024), 0.12 + dh / 2, D - 0.02);   // LED bar inside the mullion
    for (const y of [0.15, 0.12 + dh - 0.03]) put(rod(0.007, 0.05, 'y', 8), 0x9aa0a6, METAL, 0.6, ac + hinge * (dw / 2 - 0.024), y, fz + 0.026);   // hinges
    const hx = ac - hinge * (dw / 2 - 0.08);
    put(rod(0.012, 0.6, 'y', 10), COL.CHROME, METAL, 0.85, hx, 1.1, fz + 0.06);
    for (const y of [-0.26, 0.26]) put(rod(0.007, 0.045, 'z', 8), COL.CHROME, METAL, 0.85, hx, 1.1 + y, fz + 0.036);
    for (const y of [-0.3, 0.3]) put(new THREE.SphereGeometry(0.012, 10, 6), COL.CHROME, METAL, 0.85, hx, 1.1 + y, fz + 0.06);
  }
}

// ---------------------------------------------------------------- the middle aisle's wire bins
// A run of wire bins along z at x (z0..z1, W wide): a black plinth, a steel frame on feet, then per bin a mesh floor
// of round wire, uprights all round and down the middle, two rails, a heavy rim with rounded corners.
export function wireBins(k, x, z0, z1, n, { W = 1.1, FL = 0.42, TOPY = 0.92 } = {}) {
  const L = z1 - z0, put = frame(k, x, (z0 + z1) / 2, FACE.px), WIRE = 0x9aa0a8, bl = L / n;      // (lx: world -z; lz: world +x)
  put(bev(L, 0.12, W, 0.012), COL.BLACK, PAINT, 0.3, 0, 0.06, 0);
  put(bev(L - 0.06, 0.012, W - 0.04, 0.003), 0x34373c, METAL, 0.4, 0, 0.124, 0);
  for (const e of [-1, 1]) put(bev(L - 0.06, 0.05, 0.04, 0.006), 0x4a4e54, METAL, 0.45, 0, FL - 0.03, e * (W / 2 - 0.05));
  for (let i = 0; i <= n; i++) for (const e of [-1, 1]) put(bev(0.04, FL - 0.17, 0.04, 0.006), 0x4a4e54, METAL, 0.45, Math.min(L / 2 - 0.04, Math.max(-L / 2 + 0.04, -L / 2 + i * bl)), 0.13 + (FL - 0.17) / 2, e * (W / 2 - 0.05));
  const H = TOPY - FL;
  for (let i = 0; i < n; i++) {
    const a0 = -L / 2 + i * bl + 0.03, a1 = a0 + bl - 0.06, ac = (a0 + a1) / 2, len = a1 - a0, hw = W / 2 - 0.028;
    for (let a = a0 + 0.04; a < a1 - 0.02; a += 0.06) put(rod(0.003, 2 * hw, 'z', 5, true), WIRE, METAL, 0.55, a, FL + 0.007, 0);
    for (let w = -hw + 0.03; w < hw - 0.01; w += 0.08) put(rod(0.003, len, 'x', 5, true), WIRE, METAL, 0.55, ac, FL + 0.001, w);
    for (let a = a0; a <= a1 + 1e-3; a += 0.08) for (const w of [-hw, 0, hw]) put(rod(0.0028, H, 'y', 5, true), WIRE, METAL, 0.55, a, FL + H / 2, w);
    for (let w = -hw + 0.08; w < hw - 0.04; w += 0.08) for (const a of [a0, a1]) put(rod(0.0028, H, 'y', 5, true), WIRE, METAL, 0.55, a, FL + H / 2, w);
    for (const y of [FL + 0.16, FL + 0.33]) { for (const w of [-hw, 0, hw]) put(rod(0.0035, len, 'x', 5, true), WIRE, METAL, 0.55, ac, y, w); for (const a of [a0, a1]) put(rod(0.0035, 2 * hw, 'z', 5, true), WIRE, METAL, 0.55, a, y, 0); }
    // the rim: a heavy round wire, corners rounded off
    for (const w of [-hw, hw]) put(rod(0.007, len - 0.04, 'x', 8, true), WIRE, METAL, 0.6, ac, TOPY, w);
    for (const a of [a0, a1]) put(rod(0.007, 2 * hw - 0.04, 'z', 8, true), WIRE, METAL, 0.6, a, TOPY, 0);
    put(rod(0.006, len, 'x', 8, true), WIRE, METAL, 0.6, ac, TOPY, 0);
    for (const a of [a0 + 0.02, a1 - 0.02]) for (const w of [-hw + 0.02, hw - 0.02]) { const g = new THREE.TorusGeometry(0.02, 0.007, 6, 8, Math.PI / 2); g.rotateX(Math.PI / 2); g.rotateY((a > ac ? (w > 0 ? 0 : Math.PI / 2) : (w > 0 ? -Math.PI / 2 : Math.PI))); put(g, WIRE, METAL, 0.6, a, TOPY, w); }
    for (const a of [a0, a1]) for (const w of [-hw, hw]) put(rod(0.006, H, 'y', 6), WIRE, METAL, 0.6, a, FL + H / 2, w);
  }
}
// a price card on a stick clipped to a bin's rim: backing board, the clip, the stick and its clamp (the print is a sign)
export function cardOnStick(k, x, y, z, ry) {
  const put = frame(k, x, z, ry);
  put(bev(0.36, 0.19, 0.012, 0.005), COL.YEL, PAINT, 0.4, 0, y + 0.42, 0);
  put(bev(0.05, 0.03, 0.022, 0.004), 0x333333, PAINT, 0.4, 0, y + 0.31, -0.002);
  put(rod(0.006, 0.36, 'y', 8), 0x666666, METAL, 0.55, 0, y + 0.12, -0.012);
  put(bev(0.03, 0.03, 0.05, 0.005), 0x333333, PAINT, 0.4, 0, y, 0.008);
}

// ---------------------------------------------------------------- pallets, crates
// a pallet in the frame, its middle at (lx, lz), y0 its bottom: bottom boards, blocks, stringers, top deck boards with
// gaps, the grain along each board; h its height (a full pallet 0.144, a display dolly 0.08)
export function pallet(put, lx, lz, w, d, y0 = 0, h = 0.144, col = COL.PINE) {
  const tb = h * 0.15, bk = h - tb * 2 - h * 0.14, sb = h * 0.14, dark = new THREE.Color(col).multiplyScalar(0.86).getHex();
  for (const e of [-1, 0, 1]) put(bev(w, tb, 0.1, 0.003), dark, WOOD, 0.15, lx, y0 + tb / 2, lz + e * (d / 2 - 0.05));
  for (const a of [-1, 0, 1]) for (const e of [-1, 0, 1]) put(bev(0.1, bk, 0.1, 0.004), dark, WOOD, 0.12, lx + a * (w / 2 - 0.05), y0 + tb + bk / 2, lz + e * (d / 2 - 0.05));
  for (const a of [-1, 0, 1]) put(bev(0.1, sb, d, 0.003), col, WOOD, 0.15, lx + a * (w / 2 - 0.05), y0 + tb + bk + sb / 2, lz);
  const nb = Math.max(3, Math.round(d / 0.14)), pb = d / nb;
  for (let i = 0; i < nb; i++) put(bev(w, tb, pb - 0.018, 0.003), i % 2 ? col : new THREE.Color(col).multiplyScalar(1.04).getHex(), WOOD, 0.15, lx, y0 + h - tb / 2, lz - d / 2 + (i + 0.5) * pb);
}
// a plastic produce crate, its floor's bottom at y, w x d, walls h tall: floor, walls, a rolled rim, ribs outside, the
// handle holes in the short ends, rounded corner posts
export function crate(put, lx, lz, w, d, y, h = 0.12, col = 0x2a2c30) {
  const t = 0.01, rim = new THREE.Color(col).multiplyScalar(1.25).getHex(), hole = 0x0c0c0e;
  put(bev(w - 0.01, 0.02, d - 0.01, 0.004), col, PAINT, 0.35, lx, y + 0.01, lz);
  for (const e of [-1, 1]) { put(bev(w - 0.02, h, t, 0.003), col, PAINT, 0.35, lx, y + h / 2, lz + e * (d / 2 - t / 2)); put(bev(t, h, d - 0.02, 0.003), col, PAINT, 0.35, lx + e * (w / 2 - t / 2), y + h / 2, lz); }
  for (const e of [-1, 1]) { put(bev(w, 0.014, 0.018, 0.005), rim, PAINT, 0.4, lx, y + h - 0.007, lz + e * (d / 2 - 0.009)); put(bev(0.018, 0.014, d, 0.005), rim, PAINT, 0.4, lx + e * (w / 2 - 0.009), y + h - 0.007, lz); }
  for (const a of [-1, 1]) for (const e of [-1, 1]) put(rod(0.012, h, 'y', 8), col, PAINT, 0.35, lx + a * (w / 2 - 0.012), y + h / 2, lz + e * (d / 2 - 0.012));
  for (const e of [-1, 1]) {
    for (let a = -w / 2 + 0.07; a < w / 2 - 0.05; a += 0.07) put(bev(0.008, h - 0.03, 0.006, 0.002), col, PAINT, 0.35, lx + a, y + h / 2 - 0.005, lz + e * (d / 2 + 0.002));
    for (let a = -d / 2 + 0.07; a < d / 2 - 0.05; a += 0.07) put(bev(0.006, h - 0.03, 0.008, 0.002), col, PAINT, 0.35, lx + e * (w / 2 + 0.002), y + h / 2 - 0.005, lz + a);
  }
  const [hw, hd] = w <= d ? [w, 0] : [0, d];      // (the handle holes go in the short ends)
  for (const e of [-1, 1]) if (hw) put(bev(Math.min(0.09, hw * 0.4), 0.026, 0.004, 0.008), hole, PAINT, 0.1, lx, y + h - 0.035, lz + e * (d / 2 + 0.0025));
    else put(bev(0.004, 0.026, Math.min(0.09, hd * 0.4), 0.008), hole, PAINT, 0.1, lx + e * (w / 2 + 0.0025), y + h - 0.035, lz);
}

// ---------------------------------------------------------------- signs
// a hanging sign: ceiling plates, wires, grippers, the board in an aluminium frame (its print is supermarket.js's)
export function hangingSign(k, x, z, w, ry, y1, boardY, boardH = 0.49, col = COL.BLUE) {
  const put = frame(k, x, z, ry);
  put(bev(w + 0.04, boardH, 0.02, 0.006), col, PAINT, 0.4, 0, boardY, 0);
  for (const e of [-1, 1]) { put(bev(w + 0.064, 0.012, 0.03, 0.004), 0xc8ccd0, METAL, 0.65, 0, boardY + e * (boardH / 2 + 0.006), 0);
    put(bev(0.012, boardH + 0.036, 0.03, 0.004), 0xc8ccd0, METAL, 0.65, e * (w / 2 + 0.026), boardY, 0); }
  const top = boardY + boardH / 2 + 0.012;
  for (const e of [-1, 1]) { const a = e * (w / 2 - 0.15);
    put(rod(0.0015, y1 - top - 0.04, 'y', 4), 0x555555, METAL, 0.6, a, (y1 + top) / 2 - 0.02, 0);
    put(rod(0.006, 0.035, 'y', 8), 0x888c92, METAL, 0.7, a, top + 0.0175, 0);
    put(turned([[0.03, 0], [0.03, 0.004], [0.012, 0.01], [0.006, 0.03]], 12), 0xe8e8e8, PAINT, 0.4, a, y1, 0, [Math.PI, 0, 0]);
  }
}

// ---------------------------------------------------------------- the back of the shop
// a roll cage (w along x, d deep, h tall above its deck): a galvanised deck on four castors (swivel plate, fork,
// tyre, hub), round corner posts, mesh on the back and both sides (wires, rails), a top rail, a bar across the open front
export function rollCage(put, w, d, h) {
  const G = 0x9aa0a6, W2 = 0xb0b6bc, y0 = 0.15;
  put(bev(w, 0.03, d, 0.006), G, METAL, 0.5, 0, y0 - 0.015, 0);
  for (const e of [-1, 1]) put(bev(w - 0.04, 0.03, 0.03, 0.004), 0x80868c, METAL, 0.45, 0, y0 - 0.045, e * (d / 2 - 0.05));
  for (const a of [-1, 1]) for (const e of [-1, 1]) { const lx = a * (w / 2 - 0.06), lz = e * (d / 2 - 0.06);
    put(bev(0.07, 0.008, 0.07, 0.003), 0x80868c, METAL, 0.5, lx, y0 - 0.064, lz);
    for (const s of [-1, 1]) put(bev(0.006, 0.05, 0.03, 0.002), 0x80868c, METAL, 0.5, lx + s * 0.018, y0 - 0.093, lz);
    put(rod(0.045, 0.024, 'x', 16), 0x222222, PAINT, 0.25, lx, 0.045, lz); put(rod(0.018, 0.03, 'x', 10), 0xb8bcc2, METAL, 0.6, lx, 0.045, lz); }
  for (const a of [-1, 1]) for (const e of [-1, 1]) put(rod(0.012, h, 'y', 10), W2, METAL, 0.6, a * (w / 2 - 0.012), y0 + h / 2, e * (d / 2 - 0.012));
  for (const e of [-1, 1]) { put(rod(0.01, w, 'x', 8), W2, METAL, 0.6, 0, y0 + h, e * (d / 2 - 0.012)); put(rod(0.01, d, 'z', 8), W2, METAL, 0.6, e * (w / 2 - 0.012), y0 + h, 0); }
  for (let y = y0 + 0.15; y < y0 + h - 0.05; y += 0.15) { put(rod(0.0035, w, 'x', 5, true), W2, METAL, 0.55, 0, y, -d / 2 + 0.012); for (const e of [-1, 1]) put(rod(0.0035, d, 'z', 5, true), W2, METAL, 0.55, e * (w / 2 - 0.012), y, 0); }
  for (let a = -w / 2 + 0.06; a < w / 2 - 0.03; a += 0.06) put(rod(0.003, h, 'y', 5, true), W2, METAL, 0.55, a, y0 + h / 2, -d / 2 + 0.012);
  for (let a = -d / 2 + 0.06; a < d / 2 - 0.03; a += 0.06) for (const e of [-1, 1]) put(rod(0.003, h, 'y', 5, true), W2, METAL, 0.55, e * (w / 2 - 0.012), y0 + h / 2, a);
  put(rod(0.01, w, 'x', 8), 0xffd400, PAINT, 0.4, 0, y0 + h * 0.55, d / 2 - 0.012);
}
// a tall round bin: tapered body with beads, a base ring, a domed lid with its swing flap
export function tallBin(put, col = 0x2a2a2a, lid = COL.BLUE) {
  put(turned([[0, 0], [0.15, 0], [0.153, 0.02], [0.155, 0.03], [0.16, 0.3], [0.163, 0.31], [0.163, 0.32], [0.166, 0.8], [0.172, 0.81], [0.172, 0.83], [0.165, 0.84], [0, 0.84]], 20), col, PAINT, 0.35, 0, 0, 0);
  { const g = new THREE.TorusGeometry(0.152, 0.008, 6, 20); g.rotateX(Math.PI / 2); put(g, 0x111111, PAINT, 0.3, 0, 0.01, 0); }
  put(turned([[0.178, 0], [0.178, 0.035], [0.165, 0.06], [0.12, 0.1], [0.05, 0.12], [0, 0.122]], 20), lid, PAINT, 0.45, 0, 0.835, 0);
  put(bev(0.18, 0.08, 0.012, 0.005), 0x162f66, PAINT, 0.4, 0, 0.9, 0.14, [-0.65, 0, 0]);
}

// ---------------------------------------------------------------- the front of the shop
// a self-checkout (the customer stands at +z): a body on a dark plinth with a blue band and a service door, a steel
// top with the flatbed scanner and a scanner tower, the screen on its stand (VESA plate, rear housing), a payment
// terminal with its keypad on an arm, the receipt printer, a basket shelf with a ribbed mat, the bagging platform with
// its weighing plate, back panel and bag hooks, a status light on a pole. T: the screen's lean back.
export function selfCheckout(put, T, body = 0xe6e6e4) {
  put(bev(0.36, 0.06, 0.54, 0.008), COL.DARK, PAINT, 0.2, 0, 0.03, 0);
  put(bev(0.4, 0.8, 0.6, 0.02), body, PAINT, 0.35, 0, 0.46, 0);
  put(bev(0.402, 0.05, 0.602, 0.01), COL.BLUE, PAINT, 0.4, 0, 0.78, 0);
  put(bev(0.3, 0.56, 0.008, 0.004), 0xdadad8, PAINT, 0.35, 0, 0.4, 0.3); put(rod(0.008, 0.012, 'z', 10), 0x777777, METAL, 0.6, 0.12, 0.5, 0.306);
  put(bev(0.42, 0.02, 0.62, 0.006), 0xc8ccd0, METAL, 0.6, 0, 0.87, 0);
  put(bev(0.34, 0.012, 0.3, 0.004), 0x111111, PAINT, 0.3, 0, 0.884, 0.02); put(bev(0.3, 0.006, 0.24, 0.002), 0x3a6a8a, GLAZE, 0.9, 0, 0.891, 0.02);
  put(bev(0.34, 0.13, 0.07, 0.02), 0x2a2a2a, PAINT, 0.4, 0, 0.945, -0.13); put(bev(0.26, 0.07, 0.004, 0.003), 0x0a1a24, GLAZE, 0.9, 0, 0.95, -0.094);
  put(rod(0.022, 0.42, 'y', 12), 0x666a70, METAL, 0.55, 0, 1.1, -0.18);
  put(bev(0.09, 0.09, 0.03, 0.006), 0x444448, METAL, 0.5, 0, 1.4, -0.205, [-T, 0, 0]);
  put(bev(0.3, 0.22, 0.04, 0.02), 0x1e1f22, PAINT, 0.35, 0, 1.42 - 0.035 * Math.sin(T), -0.17 - 0.035 * Math.cos(T), [-T, 0, 0]);
  put(bev(0.46, 0.34, 0.04, 0.012), COL.BLACK, PAINT, 0.45, 0, 1.42, -0.17, [-T, 0, 0]);
  // the payment terminal on its arm: body, little screen, a 4x3 keypad
  put(rod(0.012, 0.14, 'y', 8), 0x555555, METAL, 0.5, 0.14, 0.95, 0.2);
  put(bev(0.09, 0.15, 0.03, 0.01), 0x222222, PAINT, 0.4, 0.14, 1.07, 0.2, [-0.5, 0, 0]);
  put(bev(0.06, 0.035, 0.004, 0.002), 0x2a4a6a, GLAZE, 0.9, 0.14, 1.07 + 0.04 * Math.cos(0.5), 0.2 + 0.016 + 0.04 * Math.sin(0.5) * 0, [-0.5, 0, 0]);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const dy = -0.012 - r * 0.016, a = 0.5, yy = 1.07 + dy * Math.cos(a), zz = 0.2 + 0.016 - dy * Math.sin(a);
    put(bev(0.014, 0.01, 0.005, 0.002), r === 3 ? [0xc62828, 0xd8d8d8, 0x2e7d32][c] : 0x9a9ea4, PAINT, 0.4, 0.14 + (c - 1) * 0.02, yy, zz, [-a, 0, 0]); }
  put(bev(0.12, 0.03, 0.08, 0.01), 0xf0f0ee, PAINT, 0.4, 0.15, 0.895, 0.14); put(bev(0.08, 0.004, 0.01, 0.002), 0x111111, PAINT, 0.1, 0.15, 0.911, 0.14);
  // the basket shelf, its bracket and a ribbed rubber mat
  put(bev(0.42, 0.03, 0.4, 0.006), 0xb8bcc2, METAL, 0.6, -0.45, 0.615, 0.02);
  for (let i = 0; i < 8; i++) put(bev(0.012, 0.006, 0.36, 0.002), 0x2a2a2a, PAINT, 0.2, -0.62 + i * 0.048, 0.633, 0.02);
  put(bev(0.04, 0.6, 0.36, 0.008), 0x9aa0a6, METAL, 0.55, -0.65, 0.3, 0.02);
  put(bracket(0.4, 0.12, 0.01), 0x9aa0a6, METAL, 0.5, -0.24, 0.6, -0.18);
  // the bagging area: platform with its weighing plate, the back panel, bag hooks on a rail
  put(bev(0.42, 0.03, 0.4, 0.006), 0xd0d2d4, METAL, 0.5, 0.45, 0.8, 0.02); put(bev(0.38, 0.006, 0.34, 0.002), 0xb0b4b8, METAL, 0.65, 0.45, 0.818, 0.03);
  put(bev(0.42, 0.8, 0.04, 0.01), 0xc8cacc, PAINT, 0.4, 0.45, 0.4, -0.18);
  for (const lx of [0.27, 0.63]) put(rod(0.01, 0.42, 'y', 8), 0x9aa0a6, METAL, 0.6, lx, 1.0, -0.15);
  put(rod(0.01, 0.4, 'x', 8), 0x9aa0a6, METAL, 0.6, 0.45, 1.2, -0.15);
  for (const lx of [0.32, 0.58]) { put(rod(0.005, 0.09, 'z', 6), 0x9aa0a6, METAL, 0.6, lx, 1.2, -0.105); put(rod(0.005, 0.03, 'y', 6), 0x9aa0a6, METAL, 0.6, lx, 1.21, -0.062); }
  // the status light
  put(rod(0.012, 0.86, 'y', 8), 0x777b80, METAL, 0.55, 0.19, 1.31, -0.27);
  [0x2e7d32, 0xf9a825, 0xc62828].forEach((c, i) => put(rod(0.026, 0.045, 'y', 12), c, GLAZE, 0.7, 0.19, 1.765 + i * 0.047, -0.27));
  put(rod(0.028, 0.012, 'y', 12), 0x333333, PAINT, 0.4, 0.19, 1.912, -0.27);
}
// a chrome queue barrier from (x0, z0) to (x1, z1): turned posts on domed base flanges with collars and ball tops,
// round tube rails with end caps and bracket collars
// panel: a sign housing hung on the rail ({ a: where along it, w, h, y, side: which face, col }), clamped to the posts
// behind it (its print is supermarket.js's, 0.0565 out on that side)
export function queueRail(k, x0, z0, x1, z1, panel = null) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.2)), ry = Math.atan2(-(z1 - z0), x1 - x0), put = frame(k, (x0 + x1) / 2, (z0 + z1) / 2, ry);
  const POST = turned([[0.06, 0], [0.06, 0.006], [0.045, 0.014], [0.03, 0.024], [0.024, 0.03], [0.024, 0.04], [0.021, 0.05], [0.021, 0.96], [0.024, 0.97], [0.024, 0.99], [0.018, 1.0]], 14);
  for (let i = 0; i <= n; i++) { const a = -L / 2 + L * i / n;
    put(POST.clone(), COL.CHROME, METAL, 0.85, a, 0, 0); put(new THREE.SphereGeometry(0.026, 12, 8), COL.CHROME, METAL, 0.85, a, 1.012, 0);
    for (const y of [0.45, 0.98]) put(rod(0.028, 0.05, 'y', 12), 0xc8ccd0, METAL, 0.8, a, y, 0); }
  for (const y of [0.45, 0.98]) { put(rod(0.018, L, 'x', 10), COL.CHROME, METAL, 0.85, 0, y, 0);
    for (const e of [-1, 1]) put(new THREE.SphereGeometry(0.02, 10, 6), COL.CHROME, METAL, 0.85, e * L / 2, y, 0); }
  if (panel) { const { a, w, h, y, side, col } = panel, f = side * 0.04;
    put(bev(w + 0.04, h + 0.04, 0.03, 0.008), col, PAINT, 0.4, a, y, f);
    for (const e of [-1, 1]) { put(bev(w + 0.064, 0.012, 0.034, 0.004), 0xc8ccd0, METAL, 0.65, a, y + e * (h / 2 + 0.026), f);
      put(bev(0.012, h + 0.064, 0.034, 0.004), 0xc8ccd0, METAL, 0.65, a + e * (w / 2 + 0.026), y, f); }
    for (let i = 0; i <= n; i++) { const pa = -L / 2 + L * i / n; if (Math.abs(pa - a) < w / 2)
      for (const e of [-1, 1]) put(bev(0.06, 0.03, 0.05, 0.006), 0x555a60, METAL, 0.5, pa, y + e * (h / 2 - 0.04), side * 0.012); }
  }
}
// a till: the black counter with steel nosings and kick, the conveyor (belt with ribs, rollers, side guards), the
// customer divider bar in its tray, the flatbed scanner, the packing well with its lips, the cashier's swivel chair,
// the side screen, the till screen on its pole, the cash drawer, the receipt printer, the card terminal on a swivel.
// Built along z from z0 (the queue end) to z1 at x; the cashier sits at -x.
export function tillCounter(k, x, z0, z1, belt1) {
  const L = z1 - z0, zc = (z0 + z1) / 2, put = frame(k, x, zc, FACE.px);      // (lx: world -z; lz: world +x)
  const lzz = (z) => zc - z;      // (world z to lx)
  put(bev(L, 0.8, 0.8, 0.02), COL.BLACK, PAINT, 0.35, 0, 0.45, 0);
  put(bev(L - 0.02, 0.05, 0.76, 0.006), 0x3a3c40, METAL, 0.45, 0, 0.025, 0);
  for (const e of [-1, 1]) put(moulding(NOSE, L), COL.CHROME, METAL, 0.75, 0, 0.83, e * 0.4, e > 0 ? null : [0, Math.PI, 0]);
  put(bev(L, 0.012, 0.8, 0.004), 0x1f2023, PAINT, 0.45, 0, 0.856, 0);
  // the conveyor
  const bL = belt1 - z0 - 0.1, bc = lzz(z0 + 0.05 + bL / 2);
  put(bev(bL, 0.02, 0.56, 0.006), 0x141414, PAINT, 0.25, bc, 0.87, 0);
  { const g = slots(Math.floor(bL / 0.05), 1, 0.006, 0.54, 0.05, 1); g.rotateX(-Math.PI / 2); put(g, 0x262626, PAINT, 0.1, bc, 0.8805, 0); }
  for (const e of [-1, 1]) { put(rod(0.022, 0.58, 'z', 12), 0x8a8e94, METAL, 0.6, bc + e * bL / 2, 0.868, 0); put(bev(bL + 0.06, 0.035, 0.02, 0.006), 0xc8ccd0, METAL, 0.7, bc, 0.885, e * 0.3); }
  put(moulding([[0, 0], [0.025, 0], [0, 0.05]], 0.58), 0x8a8e94, PAINT, 0.4, lzz(belt1 - 0.02), 0.88, -0.29, [0, Math.PI / 2, 0]);
  // the scanner, the packing well and its lips, a pivoting divider
  put(bev(0.34, 0.01, 0.3, 0.004), 0x111111, PAINT, 0.3, lzz(belt1 + 0.06), 0.861, -0.05); put(bev(0.3, 0.004, 0.24, 0.002), 0x3a6a8a, GLAZE, 0.9, lzz(belt1 + 0.06), 0.867, -0.05);
  const pL = z1 - belt1 - 0.35, pc = lzz(z1 - 0.05 - pL / 2);
  put(bev(pL, 0.03, 0.74, 0.006), 0x8a8e94, METAL, 0.6, pc, 0.875, 0);
  for (const e of [-1, 1]) put(bev(pL, 0.05, 0.02, 0.006), 0xc8ccd0, METAL, 0.7, pc, 0.9, e * 0.37);
  put(bev(0.02, 0.05, 0.74, 0.006), 0xc8ccd0, METAL, 0.7, pc - pL / 2, 0.9, 0);
  put(rod(0.01, pL - 0.1, 'x', 8), 0xd8dce0, METAL, 0.8, pc, 0.94, 0); put(rod(0.012, 0.05, 'y', 8), 0x666666, METAL, 0.6, pc - pL / 2 + 0.05, 0.915, 0);
  // the till screen on its pole (facing the cashier's side and the queue), drawer, printer, card terminal
  const ts = lzz(belt1 - 0.05);
  put(rod(0.018, 0.2, 'y', 10), 0x555555, METAL, 0.55, ts, 0.96, -0.25);
  put(bev(0.32, 0.22, 0.05, 0.012), COL.BLACK, PAINT, 0.45, ts, 1.15, -0.25); put(bev(0.28, 0.18, 0.004, 0.003), 0x2a6ad8, GLAZE, 0.8, ts, 1.15, -0.226);
  put(bev(0.42, 0.11, 0.012, 0.004), 0x2a2c30, PAINT, 0.4, lzz(belt1 + 0.4), 0.7, -0.406); put(bev(0.12, 0.014, 0.01, 0.004), 0x888888, METAL, 0.6, lzz(belt1 + 0.4), 0.7, -0.416);
  put(bev(0.13, 0.08, 0.16, 0.012), 0x2a2a2a, PAINT, 0.4, lzz(belt1 + 0.2), 0.9, -0.3); put(bev(0.09, 0.004, 0.012, 0.002), 0xf0f0f0, PAINT, 0.2, lzz(belt1 + 0.2), 0.941, -0.3);
  put(rod(0.01, 0.16, 'y', 8), 0x555555, METAL, 0.5, lzz(belt1 + 0.25), 0.94, 0.32);
  put(bev(0.08, 0.14, 0.03, 0.01), 0x222222, PAINT, 0.4, lzz(belt1 + 0.25), 1.06, 0.32, [0, Math.PI / 2, 0.4]);
}
// the cashier's swivel chair (sitting facing +lz in the frame): five-star base on castors, gas lift, seat, back
export function swivelChair(put, col = 0x2a2c30) {
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5, c = Math.cos(a), s = Math.sin(a);
    put(bev(0.28, 0.025, 0.04, 0.008), 0x222222, PAINT, 0.4, c * 0.14, 0.07, s * 0.14, [0, -a, 0]);
    put(new THREE.SphereGeometry(0.025, 10, 6), 0x111111, PAINT, 0.3, c * 0.27, 0.028, s * 0.27); }
  put(rod(0.03, 0.06, 'y', 12), 0x222222, PAINT, 0.4, 0, 0.09, 0); put(rod(0.018, 0.26, 'y', 12), 0xb8bcc2, METAL, 0.8, 0, 0.24, 0); put(rod(0.03, 0.12, 'y', 12), 0x222222, PAINT, 0.4, 0, 0.38, 0);
  put(bev(0.44, 0.08, 0.42, 0.035), col, 2, 0.08, 0, 0.47, 0);
  put(bev(0.05, 0.3, 0.03, 0.008), 0x222222, PAINT, 0.4, 0, 0.6, -0.21);
  put(bev(0.4, 0.3, 0.06, 0.03), col, 2, 0.08, 0, 0.82, -0.22);
}
// shopping baskets stacked (n), each a tapered plastic tub with slots round its sides and two folding handles
export function basketStack(put, n, cols) {
  for (let i = 0; i < n; i++) { const y = i * 0.055, col = cols[i % cols.length], dark = new THREE.Color(col).multiplyScalar(0.75).getHex();
    put(bev(0.38, 0.012, 0.26, 0.004), col, PAINT, 0.4, 0, y + 0.006, 0);
    for (const e of [-1, 1]) { put(bev(0.44, 0.2, 0.012, 0.004), col, PAINT, 0.4, 0, y + 0.11, e * 0.15, [e * 0.14, 0, 0]); put(bev(0.012, 0.2, 0.3, 0.004), col, PAINT, 0.4, e * 0.21, y + 0.11, 0, [0, 0, -e * 0.14]); }
    for (const e of [-1, 1]) { put(bev(0.47, 0.016, 0.02, 0.006), col, PAINT, 0.45, 0, y + 0.212, e * 0.165); put(bev(0.02, 0.016, 0.34, 0.006), col, PAINT, 0.45, e * 0.235, y + 0.212, 0); }
    for (const e of [-1, 1]) for (let a = -0.15; a <= 0.151; a += 0.05) put(bev(0.03, 0.1, 0.004, 0.002), dark, PAINT, 0.2, a, y + 0.11, e * (0.15 + 0.0075), [e * 0.14, 0, 0]);
    if (i === n - 1) for (const e of [-1, 1]) { put(rod(0.008, 0.3, 'x', 8), 0x222222, PAINT, 0.4, 0, y + 0.225, e * 0.17); }
  }
}
// a shopping trolley (handle at -lz... at +lz: you push it towards -lz): chassis rails on four castors, a wire basket
// that tapers to the front, a child-seat flap, the handle bar with a blue grip; nested ones sit 0.31 apart
export function trolley(put, lz0 = 0) {
  const W2 = 0xb8bcc2, L = 0.9;
  for (const e of [-1, 1]) put(rod(0.012, 0.72, 'z', 8), 0x8a8e94, METAL, 0.6, e * 0.2, 0.12, lz0 - 0.02);
  put(rod(0.012, 0.4, 'x', 8), 0x8a8e94, METAL, 0.6, 0, 0.12, lz0 - 0.36);
  for (const a of [-1, 1]) for (const e of [-1, 1]) { const lx = a * (e > 0 ? 0.21 : 0.19), lz = lz0 + e * 0.34;
    put(rod(0.006, 0.07, 'y', 6), 0x555555, METAL, 0.5, lx, 0.085, lz); put(rod(0.05, 0.03, 'x', 14), 0x222222, PAINT, 0.25, lx, 0.05, lz); put(rod(0.015, 0.034, 'x', 8), 0xc62828, PAINT, 0.4, lx, 0.05, lz); }
  for (const e of [-1, 1]) put(rod(0.012, 0.7, 'y', 8), 0x8a8e94, METAL, 0.6, e * 0.22, 0.47, lz0 + 0.38, [e * 0.0, 0, 0]);
  // the basket: floor, sides (tapering in towards the front), front, rims
  const y0 = 0.42, y1 = 0.86, by = (y0 + y1) / 2, h = y1 - y0;
  put(bev(0.4, 0.008, L - 0.1, 0.003), W2, METAL, 0.55, 0, y0, lz0 - 0.03);
  for (const e of [-1, 1]) { put(rod(0.008, L, 'z', 8), W2, METAL, 0.6, e * 0.25, y1, lz0); put(rod(0.006, L - 0.1, 'z', 6), W2, METAL, 0.6, e * 0.21, y0, lz0 - 0.03); }
  for (let a = -L / 2 + 0.05; a <= L / 2; a += 0.05) for (const e of [-1, 1]) put(rod(0.003, h + 0.01, 'y', 4, true), W2, METAL, 0.55, e * 0.23, by, lz0 + a, [0, 0, e * 0.09]);
  for (const y of [y0 + 0.15, y0 + 0.3]) for (const e of [-1, 1]) put(rod(0.003, L, 'z', 4, true), W2, METAL, 0.55, e * (0.21 + (y - y0) / h * 0.04), y, lz0);
  for (let a = -0.22; a <= 0.221; a += 0.04) put(rod(0.003, h, 'y', 4, true), W2, METAL, 0.55, a, by, lz0 - L / 2 + 0.01, [0.12, 0, 0]);
  put(rod(0.008, 0.5, 'x', 8), W2, METAL, 0.6, 0, y1, lz0 - L / 2 + 0.03); put(rod(0.008, 0.5, 'x', 8), W2, METAL, 0.6, 0, y1, lz0 + L / 2);
  // child-seat flap at the back, the handle and its grip
  put(bev(0.4, 0.3, 0.012, 0.004), 0x1e4ea8, PAINT, 0.45, 0, y1 - 0.16, lz0 + L / 2 - 0.02, [-0.15, 0, 0]);
  for (const e of [-1, 1]) put(rod(0.01, 0.2, 'y', 8), 0x8a8e94, METAL, 0.6, e * 0.24, y1 + 0.08, lz0 + L / 2 + 0.03, [-0.35, 0, 0]);
  put(rod(0.02, 0.5, 'x', 12), 0x1e4ea8, PAINT, 0.5, 0, y1 + 0.18, lz0 + L / 2 + 0.1);
  for (const e of [-1, 1]) put(rod(0.022, 0.02, 'x', 12), 0xffd400, PAINT, 0.4, e * 0.24, y1 + 0.18, lz0 + L / 2 + 0.1);
}
// a till number on its pole (at x, z, standing on y0): a flange, the round pole, a collar, the lightbox at by in an
// aluminium frame (its print is supermarket.js's, 0.0115 either side); board: a name board ({ w, h, y, col }) clamped
// to the pole's +z side (its print 0.0435 out)
export function tillPole(k, x, z, y0, by, board = null) {
  const put = frame(k, x, z, 0), top = by - 0.25;
  put(rod(0.03, 0.008, 'y', 14), 0x8a8e94, METAL, 0.6, 0, y0 + 0.004, 0);
  put(rod(0.022, top - y0, 'y', 12), 0x9a9ea4, METAL, 0.6, 0, (y0 + top) / 2, 0);
  put(rod(0.03, 0.04, 'y', 12), 0x8a8e94, METAL, 0.6, 0, top - 0.02, 0);
  put(bev(0.46, 0.46, 0.02, 0.004), COL.BLUE, PAINT, 0.4, 0, by, 0);
  for (const e of [-1, 1]) { put(bev(0.5, 0.022, 0.034, 0.005), 0xc8ccd0, METAL, 0.65, 0, by + e * 0.241, 0);
    put(bev(0.022, 0.46, 0.034, 0.005), 0xc8ccd0, METAL, 0.65, e * 0.239, by, 0); }
  if (board) { const { w, h, y, col = COL.WHITE } = board;
    put(bev(w + 0.04, h + 0.04, 0.02, 0.006), col, PAINT, 0.4, 0, y, 0.032);
    for (const e of [-1, 1]) put(bev(w + 0.05, 0.014, 0.024, 0.004), 0xc8ccd0, METAL, 0.65, 0, y + e * (h / 2 + 0.027), 0.032);
    for (const e of [-1, 1]) put(bev(0.07, 0.03, 0.03, 0.006), 0x666a70, METAL, 0.55, 0, y + e * (h / 2 - 0.05), 0.012); }
}
// a magazine rack along x (L long), shelves on its sides (-1 / +1 in z): a plinth with brushed kick plates, the spine
// (a panel per bay and row, or a plain back), slotted uprights, decks on brackets with a wire fence along the front and a
// ticket channel under it, end panels and a rounded top capping
export function magRack(put, L, sides, levels = [0.35, 0.7, 1.05, 1.4], H = 1.55) {
  const nb = Math.max(1, Math.round(L / 0.9)), bw = L / nb, b0 = sides.includes(-1) ? -0.3 : -0.06, b1 = sides.includes(1) ? 0.3 : 0.06;
  put(bev(L, 0.09, b1 - b0 - 0.02, 0.008), COL.BLACK, PAINT, 0.3, 0, 0.045, (b0 + b1) / 2);
  for (const s of sides) put(bev(L - 0.004, 0.06, 0.012, 0.003), 0x3a3c40, METAL, 0.45, 0, 0.04, s * 0.29);
  for (const s of [-1, 1]) {
    const r = s < 0 ? [0, Math.PI, 0] : null;
    if (!sides.includes(s)) { put(bev(L - 0.03, H - 0.09, 0.02, 0.004), COL.SHELF, PAINT, 0.3, 0, 0.09 + (H - 0.09) / 2, s * 0.05); continue; }
    const rows = 3, rh = (H - 0.09) / rows;
    for (let b = 0; b < nb; b++) for (let i = 0; i < rows; i++)
      put(bev(bw - 0.05, rh - 0.008, 0.02, 0.004), COL.SHELF, PAINT, 0.3, -L / 2 + (b + 0.5) * bw, 0.09 + (i + 0.5) * rh, s * 0.05);
    for (let b = 0; b <= nb; b++) { const a = Math.min(L / 2 - 0.045, Math.max(-L / 2 + 0.045, -L / 2 + b * bw));
      put(bev(0.04, H - 0.1, 0.03, 0.006), COL.STEEL, METAL, 0.55, a, 0.09 + (H - 0.1) / 2, s * 0.045);
      put(slots(1, Math.floor((H - 0.3) / 0.05), 0.008, 0.026, 0, 0.05), COL.DARK, PAINT, 0.1, a, 0.15 + (H - 0.3) / 2, s * 0.0612, r); }
    for (const y of levels) {
      for (let b = 0; b < nb; b++) put(bev(bw - 0.012, 0.02, 0.21, 0.004), COL.LEDGE, PAINT, 0.4, -L / 2 + (b + 0.5) * bw, y, s * 0.17);
      for (let b = 0; b <= nb; b++) { const a = Math.min(L / 2 - 0.06, Math.max(-L / 2 + 0.06, -L / 2 + b * bw));
        put(bracket(0.19, 0.08, 0.008), COL.STEEL, METAL, 0.5, a, y - 0.01, s * 0.06, r); }
      put(moulding(CHANNEL, L - 0.06), COL.SHELF, METAL, 0.45, 0, y - 0.035, s * 0.275, r);
      put(rod(0.005, L - 0.06, 'x', 8), COL.CHROME, METAL, 0.8, 0, y + 0.075, s * 0.262);
      for (let a = -L / 2 + 0.06; a <= L / 2 - 0.059; a += (L - 0.12) / Math.round((L - 0.12) / 0.15)) put(rod(0.003, 0.065, 'y', 6), COL.CHROME, METAL, 0.8, a, y + 0.0425, s * 0.262);
    }
  }
  for (const e of [-1, 1]) put(bev(0.025, H + 0.06, b1 - b0, 0.008), COL.WHITE, PAINT, 0.4, e * (L / 2 - 0.0125), (H + 0.06) / 2, (b0 + b1) / 2);
  put(bev(L - 0.05, 0.05, 0.14, 0.01), COL.SHELF, PAINT, 0.35, 0, H + 0.025, 0);
  { const g = rod(0.075, L - 0.05, 'x', 12); g.scale(1, 0.35, 1); put(g, COL.WHITE, PAINT, 0.45, 0, H + 0.05, 0); }
}
// a glass screen's fittings along x (L long, H tall): a floor shoe, four posts on base flanges with ball tops, patch
// clamps holding the glass, a capping channel and a round handrail (the glass itself is supermarket.js's)
export function glassScreen(put, L, H) {
  put(bev(L, 0.07, 0.05, 0.008), 0x9aa0a6, METAL, 0.55, 0, 0.035, 0);
  put(bev(L, 0.04, 0.03, 0.006), COL.CHROME, METAL, 0.8, 0, H + 0.02, 0);
  put(rod(0.02, L + 0.05, 'x', 12), COL.CHROME, METAL, 0.85, 0, H + 0.06, 0);
  for (let i = 0; i <= 3; i++) { const a = -L / 2 + L * i / 3;
    put(rod(0.05, 0.012, 'y', 14), COL.CHROME, METAL, 0.8, a, 0.006, 0);
    put(rod(0.025, H + 0.04, 'y', 12), COL.CHROME, METAL, 0.85, a, (H + 0.04) / 2, 0);
    put(new THREE.SphereGeometry(0.03, 12, 8), COL.CHROME, METAL, 0.85, a, H + 0.08, 0);
    for (const y of [0.45, H - 0.35]) put(bev(0.1, 0.06, 0.04, 0.01), COL.CHROME, METAL, 0.85, a, y, 0); }
}
// a stepped flower stand (L long, front +z): two steel steps with slatted wooden tops and nosings, a kick recess; n
// buckets of flowers on it, alternately on the back (high) and front (low) step. Each bucket: a tapered pail with a
// rolled rim, water, a kraft-paper sleeve round the bunch, stems with leaves, and daisies, tulips or roses on top.
const BLOOMS = [0xe91e63, 0xffeb3b, 0xffffff, 0xff7043, 0x9c27b0, 0xc62828];
export function flowerStand(put, L, n) {
  for (const [lz, h] of [[-0.16, 0.3], [0.16, 0.1]]) {
    put(bev(L, h - 0.012, 0.32, 0.008), COL.BLACK, PAINT, 0.35, 0, (h - 0.012) / 2, lz);
    for (let i = 0; i < 4; i++) put(bev(L - 0.03, 0.012, 0.072, 0.003), 0x9a7048, WOOD, 0.3, 0, h - 0.006, lz - 0.12 + i * 0.08);
    put(bev(L, 0.012, 0.016, 0.003), 0x9aa0a6, METAL, 0.6, 0, h - 0.006, lz + 0.154);
  }
  put(bev(L - 0.04, 0.025, 0.01, 0.003), COL.DARK, PAINT, 0.2, 0, 0.0125, 0.326);
  const PAIL = turned([[0, 0], [0.1, 0], [0.104, 0.006], [0.128, 0.27], [0.135, 0.274], [0.135, 0.284], [0.127, 0.284], [0.122, 0.276], [0.097, 0.012], [0, 0.012]], 16);
  const SLEEVE = turned([[0.055, 0], [0.13, 0.36], [0.126, 0.36], [0.051, 0]], 12);
  const TULIP = turned([[0, 0], [0.012, 0.004], [0.022, 0.02], [0.022, 0.04], [0.016, 0.055], [0.011, 0.05], [0.015, 0.038], [0.014, 0.015], [0, 0.008]], 8);
  for (let i = 0; i < n; i++) {
    const back = i % 2 === 0, lx = -L / 2 + 0.2 + i * (L - 0.4) / (n - 1), lz = back ? -0.16 : 0.16, y = back ? 0.3 : 0.1, kind = i % 3, c0 = BLOOMS[i % BLOOMS.length], c1 = BLOOMS[(i + 2) % BLOOMS.length];
    put(PAIL.clone(), [0x2a2c30, 0x1e4ea8, 0x3a3c40][i % 3], PAINT, 0.5, lx, y, lz);
    put(rod(0.121, 0.004, 'y', 16), 0x6a8a9a, GLAZE, 0.9, lx, y + 0.2, lz);
    put(SLEEVE.clone(), 0xc9a46a, PAINT, 0.15, lx, y + 0.14, lz);
    for (let j = 0; j < 11; j++) {
      const a = j * 0.9 + i, r = j ? 0.03 + (j % 4) * 0.018 : 0, bx = lx + Math.cos(a) * r, bz = lz + Math.sin(a) * r, top = y + 0.62 + (j % 2) * 0.05, tilt = r * 2.2;
      const sx = lx + Math.cos(a) * r * 0.35, sz = lz + Math.sin(a) * r * 0.35, sl = Math.hypot(bx - sx, top - y - 0.15, bz - sz);
      const stem = rod(0.004, sl, 'y', 5); stem.rotateX(Math.sin(a) * tilt); stem.rotateZ(-Math.cos(a) * tilt);
      put(stem, 0x3a7a2a, PAINT, 0.2, (bx + sx) / 2, (top + y + 0.15) / 2, (bz + sz) / 2);
      { const lf = new THREE.SphereGeometry(0.03, 6, 4); lf.scale(0.25, 1, 0.08); lf.rotateZ(0.5); lf.rotateY(-a); put(lf, 0x4a8a32, PAINT, 0.3, (bx + sx) / 2 + Math.cos(a) * 0.012, y + 0.46, (bz + sz) / 2 + Math.sin(a) * 0.012); }
      const col = j % 2 ? c0 : c1;
      if (kind === 0) {                  // daisies: a ring of petals round a yellow middle
        put(new THREE.SphereGeometry(0.011, 8, 6), j % 2 ? 0x8a5a1a : 0xffc107, PAINT, 0.3, bx, top + 0.006, bz);
        for (let p = 0; p < 7; p++) { const pa = p * Math.PI * 2 / 7, g = new THREE.SphereGeometry(0.02, 6, 4); g.scale(1, 0.18, 0.45); g.translate(0.022, 0, 0); g.rotateZ(0.25); g.rotateY(pa); put(g, col, PAINT, 0.3, bx, top, bz); }
      } else if (kind === 1) put(TULIP.clone().scale(1.3, 1.3, 1.3), col, PAINT, 0.45, bx, top - 0.01, bz);      // tulips: a closed cup
      else { const g = new THREE.SphereGeometry(0.03, 8, 6); g.scale(1, 0.85, 1); put(g, col, PAINT, 0.35, bx, top + 0.012, bz);      // roses: a head in its sepals, rolled petals
        const g2 = new THREE.TorusGeometry(0.017, 0.006, 4, 10); g2.rotateX(Math.PI / 2); put(g2, new THREE.Color(col).multiplyScalar(0.75).getHex(), PAINT, 0.35, bx, top + 0.03, bz);
        const g3 = new THREE.ConeGeometry(0.02, 0.02, 6, 1, true); g3.rotateX(Math.PI); put(g3, 0x3a7a2a, PAINT, 0.2, bx, top - 0.01, bz); }
    }
  }
}
// an automatic door opening in a front wall (L wide, the frame turned so +z is the shop side): aluminium box-section
// jambs with rubber seals, the transom, the door operator's housing with its end caps and motion sensor, a steel
// threshold, and a framed glass side screen (sw wide) inside each jamb
export function doorFrame(put, L, sw) {
  const AL = 0x2a2c30;
  for (const e of [-1, 1]) {
    put(bev(0.08, 2.4, 0.17, 0.006), AL, METAL, 0.5, e * (L / 2 - 0.045), 1.2, 0);      // (proud of the wall, so no face lies on its)
    put(bev(0.012, 2.3, 0.03, 0.004), 0x111111, PAINT, 0.15, e * (L / 2 - 0.086), 1.16, 0);
    if (sw) { const c = e * (L / 2 - 0.08 - sw / 2);
      put(bev(sw - 0.004, 2.26, 0.012, 0.003), 0xbfe0ee, GLAZE, 0.9, c, 1.17, 0);      // (the glass set into its stiles: its edges inside them, not in the plane of their faces)
      for (const y of [0.05, 2.29]) put(bev(sw, 0.06, 0.05, 0.005), AL, METAL, 0.5, c, y, 0);
      put(bev(0.05, 2.3, 0.05, 0.005), AL, METAL, 0.5, c - e * (sw / 2 - 0.025), 1.17, 0); }
  }
  put(bev(L, 0.06, 0.2, 0.006), AL, METAL, 0.5, 0, 2.37, 0);
  put(bev(L - 0.04, 0.18, 0.16, 0.014), 0x9aa0a6, METAL, 0.55, 0, 2.25, 0.18);
  for (const e of [-1, 1]) put(bev(0.02, 0.19, 0.17, 0.006), AL, PAINT, 0.4, e * (L / 2 - 0.03), 2.25, 0.18);
  put(bev(0.12, 0.03, 0.06, 0.008), 0x222222, PAINT, 0.4, 0, 2.145, 0.2); put(rod(0.012, 0.006, 'y', 10), 0x4a1010, GLAZE, 0.9, 0, 2.128, 0.2);
  put(bev(L, 0.012, 0.2, 0.002), 0x9aa0a6, METAL, 0.6, 0, 0.006, 0);      // (12mm: any thinner and the floor, drawn pulled forward, shows through it from a few metres off)
}
// a one-way exit gate standing open: the hinge post (base flange, collars, ball top) and the leaf (a round-tube frame
// with two bars and a sprung hinge), lying along +x of the frame
export function swingGate(put, len) {
  put(rod(0.05, 0.012, 'y', 14), COL.CHROME, METAL, 0.8, 0, 0.006, 0);
  put(rod(0.025, 1.02, 'y', 12), COL.CHROME, METAL, 0.85, 0, 0.51, 0);
  put(new THREE.SphereGeometry(0.03, 12, 8), COL.CHROME, METAL, 0.85, 0, 1.04, 0);
  for (const y of [0.3, 0.9]) put(rod(0.034, 0.06, 'y', 12), 0x555a60, METAL, 0.5, 0, y, 0);
  for (const y of [0.3, 0.9]) put(rod(0.016, len - 0.04, 'x', 10), COL.CHROME, METAL, 0.85, len / 2 + 0.02, y, 0);
  put(rod(0.016, 0.62, 'y', 10), COL.CHROME, METAL, 0.85, len, 0.6, 0);
  put(rod(0.01, 0.6, 'y', 8), COL.CHROME, METAL, 0.85, len * 0.5, 0.6, 0);
  put(new THREE.SphereGeometry(0.02, 10, 6), COL.CHROME, METAL, 0.85, len, 0.92, 0);
}

// ---------------------------------------------------------------- the bakery
const OAK = 0xc49a62, OAKD = 0x8a5a2a, STEEL2 = 0xc8ccd2;
// a swivel castor under a plate at (lx, lz): the plate, the fork, the tyre (r) and its hub; the deck sits at 2r + 0.03
export function castor(put, lx, lz, r = 0.035) {
  put(bev(0.06, 0.008, 0.06, 0.003), 0x80868c, METAL, 0.5, lx, 2 * r + 0.026, lz);
  for (const s of [-1, 1]) put(bev(0.005, r + 0.02, 0.026, 0.002), 0x80868c, METAL, 0.5, lx + s * 0.015, r + 0.012, lz);
  put(rod(r, 0.022, 'x', 16), 0x222222, PAINT, 0.25, lx, r, lz); put(rod(r * 0.45, 0.026, 'x', 10), 0xb8bcc2, METAL, 0.6, lx, r, lz);
}
// a bakery bin (0.62 wide, 0.5 deep, its front at +z): a kick plinth, the base cupboard with a raised panel, oak sides
// with rounded fronts, a dark back, an oak top with a blue fascia; trays at the heights given, each on runners, with a
// rim and a perspex lip at the front (its price tag is supermarket.js's, 0.2335 out)
export function bakeryBin(put, trays) {
  put(bev(0.58, 0.07, 0.44, 0.006), COL.DARK, PAINT, 0.2, 0, 0.035, -0.02);
  put(bev(0.56, 0.23, 0.46, 0.01), OAKD, WOOD, 0.3, 0, 0.185, -0.01);
  put(bev(0.48, 0.17, 0.02, 0.012), OAK, WOOD, 0.35, 0, 0.19, 0.225);
  put(rod(0.008, 0.08, 'x', 8), COL.CHROME, METAL, 0.8, 0, 0.25, 0.245);
  for (const s of [-1, 1]) put(bev(0.03, 1.42, 0.5, 0.012), OAK, WOOD, 0.35, s * 0.295, 0.71, 0);
  put(bev(0.56, 1.42, 0.04, 0.006), OAKD, WOOD, 0.3, 0, 0.71, -0.23);
  put(bev(0.66, 0.035, 0.52, 0.012), OAK, WOOD, 0.35, 0, 1.4375, 0);
  put(bev(0.6, 0.07, 0.016, 0.004), COL.BLUE, PAINT, 0.4, 0, 1.385, 0.24);
  for (const y of trays) {
    put(bev(0.56, 0.02, 0.44, 0.004), 0xf2e6d0, PAINT, 0.4, 0, y, 0);
    for (const s of [-1, 1]) { put(bev(0.012, 0.016, 0.44, 0.003), 0xe6d8bc, PAINT, 0.4, s * 0.274, y + 0.018, 0); put(bev(0.012, 0.012, 0.46, 0.003), 0x9aa0a6, METAL, 0.5, s * 0.274, y - 0.016, 0); }
    put(bev(0.56, 0.016, 0.012, 0.003), 0xe6d8bc, PAINT, 0.4, 0, y + 0.018, -0.214);
    put(bev(0.56, 0.06, 0.012, 0.004), 0xcfe8f2, GLAZE, 0.9, 0, y + 0.04, 0.225);
  }
}
// a pair of bakery tongs lying at (lx, lz) on a surface at y, turned yaw (their grabs towards +x turned by yaw): pressed
// steel arms from a coiled hinge, the lower one flat, the upper one sprung up a little, scalloped grabs at the ends
export function tongs(put, lx, y, lz, yaw = 0, open = 0.09) {
  const c = Math.cos(yaw), s = Math.sin(yaw), L = 0.23, hx = lx - (L / 2) * c, hz = lz + (L / 2) * s, hy = y + 0.008;      // (the hinge end)
  for (const up of [0, 1]) {
    const p = up ? open : 0, cp = Math.cos(p), sp2 = Math.sin(p), arm = L - 0.04, y0 = up ? hy + 0.002 : y + 0.0016;
    const along = (d, dy = 0) => [hx + d * cp * c, y0 + d * sp2 + dy, hz - d * cp * s];
    { const [ax, ay, az] = along(0.012 + arm / 2); put(new THREE.BoxGeometry(arm, 0.0028, 0.014), COL.CHROME, METAL, 0.8, ax, ay, az, [0, yaw, p]); }
    { const [ax, ay, az] = along(L - 0.022); put(new THREE.BoxGeometry(0.044, 0.003, 0.03), COL.CHROME, METAL, 0.8, ax, ay, az, [0, yaw, p]); }      // the grab
    for (const e of [-1, 1]) { const [ax, ay, az] = along(L - 0.022, 0.0025); put(new THREE.BoxGeometry(0.044, 0.004, 0.003), COL.CHROME, METAL, 0.8, ax - s * e * 0.0135, ay, az - c * e * 0.0135, [0, yaw, p]); }      // its turned-up edges
  }
  put(rod(0.0075, 0.02, 'z', 10), 0xb8bec4, METAL, 0.7, hx, y + 0.008, hz, [0, yaw, 0]);      // the coil, across the arms
}
// paper bakery bags in a steel rack (on a bin's top at y, its back to -lz): a base, back and sides, a front lip, the
// bags stood in it as a block with the front few loose (the front one printed: supermarket.js)
export function bagRack(put, lx, y, lz) {
  const ST = 0xb8bec4, KR = 0xc8a372;
  put(new THREE.BoxGeometry(0.22, 0.004, 0.1), ST, METAL, 0.6, lx, y + 0.002, lz);
  put(new THREE.BoxGeometry(0.22, 0.2, 0.004), ST, METAL, 0.6, lx, y + 0.1, lz - 0.048);
  for (const e of [-1, 1]) put(new THREE.BoxGeometry(0.004, 0.09, 0.1), ST, METAL, 0.6, lx + e * 0.108, y + 0.045, lz);
  put(new THREE.BoxGeometry(0.22, 0.03, 0.004), ST, METAL, 0.6, lx, y + 0.015, lz + 0.048);
  put(bev(0.18, 0.262, 0.04, 0.004), KR, PAINT, 0.15, lx, y + 0.135, lz - 0.025);
  for (const [i, dx, dy] of [[0, -0.003, 0.002], [1, 0.002, -0.001], [2, -0.001, 0.001]]) put(new THREE.BoxGeometry(0.18, 0.262, 0.0016), i % 2 ? 0xcfaa7a : KR, PAINT, 0.15, lx + dx, y + 0.135 + dy, lz - 0.0035 + i * 0.002);
}
// a wicker basket (w x d, h tall, its floor at y0): woven bands (alternate shades, in and out), stakes, a rolled rim
export function wickerBasket(put, w, h, d, y0) {
  const n = Math.round(h / 0.04), bh = h / n;
  put(bev(w - 0.02, 0.02, d - 0.02, 0.005), 0x8a5a2a, WOOD, 0.2, 0, y0 + 0.01, 0);
  for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * bh, c = i % 2 ? 0xb08050 : 0x9a6a3a, o = i % 2 ? 0.004 : 0;
    for (const e of [-1, 1]) { put(bev(w, bh - 0.004, 0.014, 0.005), c, WOOD, 0.25, 0, y, e * (d / 2 - 0.007 + o));
      put(bev(0.014, bh - 0.004, d - 0.03, 0.005), c, WOOD, 0.25, e * (w / 2 - 0.007 + o), y, 0); } }
  for (const e of [-1, 1]) {
    for (let a = -w / 2 + 0.05; a < w / 2 - 0.02; a += 0.07) put(rod(0.004, h, 'y', 5), 0x7a4a22, WOOD, 0.2, a, y0 + h / 2, e * (d / 2 + 0.004));
    put(rod(0.014, w, 'x', 8), 0xa87440, WOOD, 0.3, 0, y0 + h + 0.006, e * (d / 2 - 0.004));
    put(rod(0.014, d, 'z', 8), 0xa87440, WOOD, 0.3, e * (w / 2 - 0.004), y0 + h + 0.006, 0); }
}
// the bakery's glazing along x (L long; the glass is supermarket.js's): a floor shoe and a head channel, glazing
// posts with beads, the BAKERY fascia (its print 0.11 out on +z) between aluminium trims
export function bakeryGlazing(put, L, postEvery, inset = 0) {
  const S = L - 2 * inset, n = Math.max(1, Math.round(S / postEvery));      // (stopping short of the corner pillars at either end)
  put(bev(S, 0.06, 0.06, 0.006), 0x9aa0a6, METAL, 0.55, 0, 0.03, 0);
  put(bev(S, 0.05, 0.06, 0.006), 0x9aa0a6, METAL, 0.55, 0, 2.775, 0);
  for (let j = 0; j <= n; j++) { const a = -S / 2 + S * j / n, e = j === 0 ? 1 : j === n ? -1 : 0;
    put(bev(0.06, 2.8, 0.06, 0.01), COL.CHROME, METAL, 0.8, a + e * 0.03, 1.4, 0);
    for (const s of [-1, 1]) if (s !== -e) put(bev(0.012, 2.7, 0.012, 0.003), 0x333333, PAINT, 0.2, a + e * 0.03 + s * 0.036, 1.4, 0); }
  put(bev(S, 0.42, 0.028, 0.006), COL.BLUE, PAINT, 0.4, 0, 3.0, 0.095);
  for (const e of [-1, 1]) put(bev(S, 0.014, 0.03, 0.004), 0xc8ccd0, METAL, 0.65, 0, 3.0 + e * 0.217, 0.096);
}
// a deck oven (front at +z, 1.3 wide): a stand on legs with an undershelf, the steel body, three decks each with a
// door frame round its window (the glowing window is supermarket.js's, 0.455 out), a handle on stand-offs, dividers,
// the control panel with dials and read-outs, a steam hood and its flue
export function deckOven(put) {
  for (const a of [-1, 1]) for (const e of [-1, 1]) { put(bev(0.05, 0.27, 0.05, 0.006), STEEL2, METAL, 0.55, a * 0.6, 0.145, e * 0.38); put(rod(0.03, 0.012, 'y', 10), 0x333333, PAINT, 0.3, a * 0.6, 0.006, e * 0.38); }
  put(bev(1.22, 0.02, 0.78, 0.004), 0xb8bcc2, METAL, 0.5, 0, 0.09, 0);
  put(bev(1.3, 1.62, 0.86, 0.02), STEEL2, METAL, 0.55, 0, 1.09, 0.02);
  [0.5, 1.0, 1.5].forEach((y, i) => {
    for (const e of [-1, 1]) { put(bev(1.18, 0.03, 0.02, 0.006), 0x3a3c40, METAL, 0.5, 0, y + e * 0.195, 0.46); put(bev(0.03, 0.42, 0.02, 0.006), 0x3a3c40, METAL, 0.5, e * 0.575, y, 0.46); }
    put(rod(0.012, 0.9, 'x', 10), COL.CHROME, METAL, 0.85, 0, y + 0.22, 0.5); for (const e of [-1, 1]) put(rod(0.008, 0.05, 'z', 8), COL.CHROME, METAL, 0.85, e * 0.4, y + 0.22, 0.475);
    if (i) put(bev(1.3, 0.02, 0.02, 0.004), 0x555a60, METAL, 0.5, 0, y - 0.25, 0.46);
    put(bev(0.045, 0.05, 0.012, 0.004), 0x111111, PAINT, 0.3, 0.62, y + 0.22, 0.456); put(bev(0.03, 0.02, 0.004, 0.002), 0xff5a1a, GLAZE, 0.9, 0.62, y + 0.22, 0.463);
  });
  put(bev(0.2, 0.14, 0.02, 0.006), 0x111111, PAINT, 0.3, 0.45, 1.82, 0.46);
  for (let i = 0; i < 3; i++) put(rod(0.012, 0.02, 'z', 10), 0xd8d8d8, PAINT, 0.4, 0.4 + i * 0.05, 1.79, 0.475);
  put(bev(0.1, 0.025, 0.004, 0.002), 0x3a8a3a, GLAZE, 0.9, 0.45, 1.86, 0.472);
  put(bev(1.34, 0.08, 0.9, 0.012), 0xb8bcc2, METAL, 0.55, 0, 1.94, 0.02);
  put(rod(0.06, 0.4, 'y', 14), 0x9aa0a6, METAL, 0.5, -0.4, 2.18, -0.25); put(rod(0.065, 0.03, 'y', 14), 0x80868c, METAL, 0.5, -0.4, 2.38, -0.25);
}
// a rack oven (front at +z: 1.3 wide, 1.12 deep, 2.4 tall): the body on a kick, its door (the glowing window is
// supermarket.js's, 0.5915 out) in a frame with hinges and a long handle, the control column, the hood on top
export function rackOven(put) {
  put(bev(1.3, 0.1, 1.08, 0.006), COL.DARK, PAINT, 0.2, 0, 0.05, -0.02);
  put(bev(1.3, 2.3, 1.12, 0.02), STEEL2, METAL, 0.55, 0, 1.25, 0);
  put(bev(0.9, 2.0, 0.03, 0.01), 0xb8bcc2, METAL, 0.6, -0.15, 1.1, 0.575);
  for (const e of [-1, 1]) { put(bev(0.74, 0.04, 0.012, 0.004), 0x3a3c40, METAL, 0.5, -0.15, 1.1 + e * 0.82, 0.594); put(bev(0.04, 1.68, 0.012, 0.004), 0x3a3c40, METAL, 0.5, -0.15 + e * 0.37, 1.1, 0.594); }
  for (const y of [0.4, 1.8]) put(rod(0.018, 0.12, 'y', 10), 0x80868c, METAL, 0.6, -0.61, y, 0.575);
  put(rod(0.015, 1.1, 'y', 10), COL.CHROME, METAL, 0.85, 0.24, 1.1, 0.64); for (const y of [0.6, 1.6]) put(rod(0.01, 0.06, 'z', 8), COL.CHROME, METAL, 0.85, 0.24, y, 0.61);
  put(bev(0.26, 2.1, 0.02, 0.006), 0xa8aeb6, METAL, 0.5, 0.5, 1.15, 0.57);
  put(bev(0.2, 0.3, 0.012, 0.006), 0x111111, PAINT, 0.3, 0.5, 1.6, 0.584); put(bev(0.14, 0.06, 0.004, 0.002), 0x3a8aca, GLAZE, 0.9, 0.5, 1.68, 0.591);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) put(bev(0.035, 0.025, 0.006, 0.003), [0x2e7d32, 0xd8d8d8, 0xc62828][c], PAINT, 0.4, 0.45 + c * 0.05, 1.56 - r * 0.05, 0.592);
  put(rod(0.03, 0.02, 'z', 12), 0xc62828, PAINT, 0.4, 0.5, 1.3, 0.59);
  put(bev(1.36, 0.22, 1.18, 0.02), 0xb8bcc2, METAL, 0.55, 0, 2.51, 0); put(bev(1.2, 0.012, 0.04, 0.003), COL.DARK, PAINT, 0.2, 0, 2.43, 0.59);
}
// a proving cabinet (front at +z: 0.8 wide, 0.72 deep): the body on castors, a glazed door (stiles, rails, the
// misted glass, gasket, handle, hinges), tray runners behind the glass, the control strip on top (its label is
// supermarket.js's, 0.0135 out from the strip)
export function provingCabinet(put) {
  for (const a of [-1, 1]) for (const e of [-1, 1]) castor(put, a * 0.32, e * 0.28);
  put(bev(0.8, 1.9, 0.72, 0.016), STEEL2, METAL, 0.55, 0, 1.05, 0);
  put(bev(0.66, 1.56, 0.006, 0.002), 0xcfe8f2, GLAZE, 0.9, 0, 1.0, 0.365);
  for (let i = 0; i < 9; i++) { put(bev(0.6, 0.03, 0.002, 0.001), 0x9fb2ba, GLAZE, 0.6, 0, 0.36 + i * 0.16, 0.3685); put(bev(0.5, 0.012, 0.002, 0.001), 0xe8dcc0, PAINT, 0.1, 0, 0.385 + i * 0.16, 0.3685); }      // trays of dough, misted
  for (const e of [-1, 1]) { put(bev(0.74, 0.06, 0.03, 0.008), 0xb8bcc2, METAL, 0.6, 0, 1.0 + e * 0.81, 0.372); put(bev(0.06, 1.68, 0.03, 0.008), 0xb8bcc2, METAL, 0.6, e * 0.34, 1.0, 0.372);
    put(bev(0.012, 1.58, 0.01, 0.003), 0x222222, PAINT, 0.2, e * 0.31, 1.0, 0.371); }
  put(rod(0.012, 0.5, 'y', 10), COL.CHROME, METAL, 0.85, 0.3, 1.05, 0.42); for (const y of [0.85, 1.25]) put(rod(0.008, 0.04, 'z', 8), COL.CHROME, METAL, 0.85, 0.3, y, 0.398);
  for (const y of [0.35, 1.65]) put(rod(0.014, 0.1, 'y', 10), 0x80868c, METAL, 0.6, -0.375, y, 0.37);
  put(bev(0.6, 0.14, 0.012, 0.004), 0xe8eaec, PAINT, 0.35, 0, 1.925, 0.366);
  put(bev(0.1, 0.05, 0.004, 0.002), 0xd84315, GLAZE, 0.9, 0.22, 1.925, 0.373);
}
// a rack trolley of baking trays (0.6 x 0.7): square-tube posts, runners each side, trays with rims at the heights
// given, a top frame with a push bar, castors
export function rackTrolley(put, trays) {
  for (const a of [-1, 1]) for (const e of [-1, 1]) { put(bev(0.025, 1.7, 0.025, 0.004), STEEL2, METAL, 0.6, a * 0.33, 0.95, e * 0.37); castor(put, a * 0.3, e * 0.33, 0.03); }
  for (const e of [-1, 1]) { put(bev(0.69, 0.025, 0.025, 0.004), STEEL2, METAL, 0.6, 0, 0.1, e * 0.37); put(bev(0.69, 0.025, 0.025, 0.004), STEEL2, METAL, 0.6, 0, 1.79, e * 0.37);
    put(bev(0.025, 0.025, 0.72, 0.004), STEEL2, METAL, 0.6, e * 0.33, 0.1, 0); put(bev(0.025, 0.025, 0.72, 0.004), STEEL2, METAL, 0.6, e * 0.33, 1.79, 0); }
  put(rod(0.012, 0.6, 'x', 10), COL.CHROME, METAL, 0.8, 0, 1.6, 0.4); for (const e of [-1, 1]) put(rod(0.008, 0.035, 'z', 8), COL.CHROME, METAL, 0.8, e * 0.25, 1.6, 0.385);
  for (const y of trays) {
    for (const e of [-1, 1]) put(bev(0.05, 0.01, 0.74, 0.002), 0xa8aeb6, METAL, 0.5, e * 0.31, y - 0.011, 0);
    put(bev(0.6, 0.012, 0.7, 0.003), 0x6a6e74, METAL, 0.45, 0, y, 0);
    for (const e of [-1, 1]) { put(bev(0.6, 0.018, 0.008, 0.003), 0x5a5e64, METAL, 0.45, 0, y + 0.012, e * 0.346); put(bev(0.008, 0.018, 0.69, 0.003), 0x5a5e64, METAL, 0.45, e * 0.296, y + 0.012, 0); }
  }
}
// a stainless bench (w x d, its top at 0.92): a top with a rolled front edge and an upstand at the back, round legs on
// bullet feet, cross rails and an undershelf with turned-down edges
export function bakeBench(put, w, d) {
  put(bev(w, 0.04, d, 0.008), STEEL2, METAL, 0.6, 0, 0.9, 0);
  put(rod(0.016, w, 'x', 10), STEEL2, METAL, 0.6, 0, 0.896, d / 2);
  put(bev(w, 0.08, 0.012, 0.004), STEEL2, METAL, 0.6, 0, 0.96, -d / 2 + 0.006);
  for (const a of [-1, 1]) for (const e of [-1, 1]) { put(rod(0.02, 0.86, 'y', 12), STEEL2, METAL, 0.6, a * (w / 2 - 0.05), 0.45, e * (d / 2 - 0.05));
    put(turned([[0, 0], [0.022, 0], [0.024, 0.01], [0.02, 0.04], [0, 0.04]], 10), 0x9aa0a6, METAL, 0.6, a * (w / 2 - 0.05), 0, e * (d / 2 - 0.05)); }
  put(bev(w - 0.1, 0.02, d - 0.1, 0.004), 0xb8bcc2, METAL, 0.55, 0, 0.4, 0);
  for (const e of [-1, 1]) { put(bev(w - 0.1, 0.03, 0.01, 0.003), 0xb8bcc2, METAL, 0.55, 0, 0.39, e * (d / 2 - 0.05)); put(rod(0.012, d - 0.1, 'z', 8), STEEL2, METAL, 0.6, e * (w / 2 - 0.05), 0.15, 0); }
}
// dough balls with flour round them, a rolling pin with its handles, a dough scraper (in the bench's frame, on its top)
export function benchDough(put, spots, pin, scraper) {
  for (const [lx, lz] of spots) { const g = new THREE.SphereGeometry(0.085, 14, 8); g.scale(1, 0.5, 1); put(g, 0xf4e6c8, PAINT, 0.15, lx, 0.92 + 0.0425, lz);
    put(rod(0.12, 0.002, 'y', 14), 0xfaf6ee, PAINT, 0.05, lx, 0.921, lz); }
  const [px, pz] = pin;
  put(turned([[0, 0], [0.012, 0], [0.012, 0.08], [0.008, 0.085], [0.024, 0.09], [0.026, 0.11], [0.026, 0.37], [0.024, 0.39], [0.008, 0.395], [0.012, 0.4], [0.012, 0.48], [0, 0.48]], 12), 0xc8a070, WOOD, 0.3, px + 0.24, 0.946, pz, [0, 0, Math.PI / 2]);
  const [sx, sz] = scraper; put(bev(0.12, 0.002, 0.1, 0.001), 0xd8dce0, METAL, 0.7, sx, 0.921, sz); put(bev(0.12, 0.022, 0.03, 0.006), 0x222222, PAINT, 0.3, sx, 0.931, sz - 0.065);
}
// a flour sack (front at +z): a bulging paper sack, its stitched, folded top with the ears at the corners, a blue band
export function flourSack(put) {
  put(bev(0.4, 0.5, 0.3, 0.07, 3), 0xe8dcc0, PAINT, 0.1, 0, 0.25, 0);
  put(bev(0.36, 0.08, 0.24, 0.02), 0xd8c8a8, PAINT, 0.1, 0, 0.53, 0);
  put(bev(0.36, 0.006, 0.245, 0.002), 0x8a7a5a, PAINT, 0.1, 0, 0.545, 0);
  for (const e of [-1, 1]) { const ear = new THREE.SphereGeometry(0.03, 8, 6); ear.scale(1.3, 0.6, 0.7); put(ear, 0xd8c8a8, PAINT, 0.1, e * 0.18, 0.56, 0); }
  put(bev(0.404, 0.06, 0.304, 0.07, 3), 0x1e4ea8, PAINT, 0.2, 0, 0.32, 0);
}

// ---------------------------------------------------------------- the stock room
// brown tape over a cardboard box (min/max its corners, printed from the shop's atlas): along its top the long way and
// down both ends
export function cartonTape(k, [x0, y0, z0], [x1, y1, z1]) {
  const alongX = x1 - x0 >= z1 - z0, put = frame(k, (x0 + x1) / 2, (z0 + z1) / 2, alongX ? 0 : FACE.px), L = alongX ? x1 - x0 : z1 - z0, dn = Math.min(0.08, (y1 - y0) * 0.3);
  put(bev(L + 0.003, 0.0015, 0.05, 0.0006), 0xb08a50, PAINT, 0.55, 0, y1 + 0.00075, 0);
  for (const e of [-1, 1]) put(bev(0.0015, dn, 0.05, 0.0006), 0xb08a50, PAINT, 0.55, e * (L / 2 + 0.00075), y1 - dn / 2, 0);
}
// shrink-wrapped packs on a pallet (w x d, h tall from y0): a cardboard tray under each layer, rounded packs 2 x 3 on it
export function packLoad(put, w, d, h, y0, col) {
  const n = Math.max(1, Math.round(h / 0.16)), lh = h / n, hi = new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.35).getHex();
  for (let i = 0; i < n; i++) { const y = y0 + i * lh;
    put(bev(w, 0.02, d, 0.004), 0xb8905a, PAINT, 0.15, 0, y + 0.01, 0);
    for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) { const px = -w / 4 + a * w / 2, pz = -d / 3 + b * d / 3;
      put(bev(w / 2 - 0.006, lh - 0.026, d / 3 - 0.006, 0.025, 2), col, GLAZE, 0.55, px, y + 0.02 + (lh - 0.02) / 2, pz);
      put(bev(w / 2 - 0.04, 0.004, d / 3 - 0.04, 0.002), hi, GLAZE, 0.8, px, y + lh - 0.004, pz); } }
}
// pallet racking along x (L long, D deep, its front at +z): upright frames (slotted posts on base plates, horizontal and
// diagonal bracing), box beams front and back at each level with their end connectors, wire mesh decks, a yellow
// column guard on each front post
export function palletRack(put, L, D, levels, nb, H = 3.0) {
  const bw = L / nb, BL = 0x1e4ea8, OR = 0xff8a1f;
  for (let b = 0; b <= nb; b++) { const a = Math.min(L / 2 - 0.04, Math.max(-L / 2 + 0.04, -L / 2 + b * bw));
    for (const e of [-1, 1]) { put(bev(0.08, H, 0.06, 0.006), BL, PAINT, 0.45, a, H / 2, e * (D / 2 - 0.03));
      put(slots(1, Math.floor((H - 0.2) / 0.05), 0.012, 0.03, 0, 0.05), COL.DARK, PAINT, 0.1, a, H / 2, e * (D / 2 - 0.03) + e * 0.0312, e < 0 ? [0, Math.PI, 0] : null);
      put(bev(0.14, 0.008, 0.06, 0.002), 0x777b80, METAL, 0.45, a, 0.004, e * (D / 2 - 0.03)); }
    for (let y = 0.3; y < H - 0.1; y += 0.6) put(bev(0.03, 0.03, D - 0.12, 0.004), BL, PAINT, 0.45, a, y, 0);
    for (let y = 0.3; y < H - 0.65; y += 0.6) { const g = bev(0.025, Math.hypot(0.6, D - 0.12), 0.025, 0.004); put(g, BL, PAINT, 0.45, a, y + 0.3, 0, [Math.atan2(D - 0.12, 0.6) * ((y / 0.6) % 2 < 1 ? 1 : -1), 0, 0]); }
    put(moulding([[0, 0], [0.1, 0], [0.1, 0.4], [0.09, 0.4], [0.09, 0.01], [0, 0.01]], 0.12), COL.YEL, PAINT, 0.45, a, 0, D / 2, null);
  }
  for (const y of levels) for (let b = 0; b < nb; b++) { const c = -L / 2 + (b + 0.5) * bw, bl = bw - 0.08;
    for (const e of [-1, 1]) { put(bev(bl, 0.1, 0.05, 0.006), OR, PAINT, 0.45, c, y - 0.05 + 0.025, e * (D / 2 - 0.025));
      for (const s of [-1, 1]) put(bev(0.012, 0.14, 0.058, 0.003), 0x777b80, METAL, 0.45, c + s * (bl / 2 - 0.006), y - 0.025, e * (D / 2 - 0.025)); }      // (the end plates stand 4mm proud of the beam's faces)
    if (y < 0.3) continue;
    for (let z = -D / 2 + 0.07; z <= D / 2 - 0.069; z += (D - 0.14) / 4) put(rod(0.004, bl, 'x', 4, true), 0x9aa0a6, METAL, 0.5, c, y + 0.022, z);
    for (let x = -bl / 2 + 0.05; x <= bl / 2 - 0.049; x += 0.1) put(rod(0.003, D - 0.1, 'z', 4, true), 0x9aa0a6, METAL, 0.5, c + x, y + 0.026, 0);
    for (const x of [-bl / 3, 0, bl / 3]) put(bev(0.03, 0.03, D - 0.1, 0.003), 0x8a9096, METAL, 0.45, c + x, y + 0.005, 0);
  }
}
// a hand pallet truck (its forks along +x from lx 0, 0.9 long): two forks (channels with tapered tips, load rollers, entry
// rollers), the chassis with the hydraulic pump, two steering wheels, the tiller with its loop handle and release lever
export function palletTruck(put, col = 0xc62828) {
  const FL = 0.78;
  for (const e of [-1, 1]) { const z = e * 0.17;
    put(bev(FL, 0.06, 0.16, 0.008), col, PAINT, 0.45, 0.12 + FL / 2, 0.05, z);
    put(moulding([[0, 0], [0.16, 0], [0.16, 0.02], [0, 0.06]], 0.16), col, PAINT, 0.45, 0.12 + FL, 0.02, z, [0, Math.PI / 2, 0]);
    put(rod(0.03, 0.06, 'z', 12), 0xe8e0c8, PAINT, 0.35, 0.12 + FL - 0.05, 0.03, z); put(rod(0.012, 0.064, 'z', 8), 0x777b80, METAL, 0.5, 0.12 + FL - 0.05, 0.03, z);
    put(rod(0.016, 0.14, 'z', 10), 0x333333, PAINT, 0.3, 0.2, 0.016, z); }
  put(bev(0.18, 0.12, 0.52, 0.012), col, PAINT, 0.45, 0.06, 0.1, 0);
  put(rod(0.05, 0.22, 'y', 14), 0x333333, PAINT, 0.4, -0.02, 0.26, 0); put(rod(0.035, 0.08, 'y', 12), COL.CHROME, METAL, 0.8, -0.02, 0.41, 0);
  for (const e of [-1, 1]) { put(rod(0.075, 0.05, 'z', 16), 0xe8e0c8, PAINT, 0.35, -0.04, 0.075, e * 0.06); put(rod(0.025, 0.054, 'z', 10), 0x777b80, METAL, 0.5, -0.04, 0.075, e * 0.06); }
  const T = 0.35, tl = 1.05, tx = -0.02 - Math.sin(T) * tl / 2, ty = 0.45 + Math.cos(T) * tl / 2;
  put(rod(0.016, tl, 'y', 10), col, PAINT, 0.45, tx, ty, 0, [0, 0, T]);
  const hx = -0.02 - Math.sin(T) * tl, hy = 0.45 + Math.cos(T) * tl;
  { const g = new THREE.TorusGeometry(0.09, 0.014, 8, 20); g.rotateY(Math.PI / 2); put(g, 0x222222, PAINT, 0.3, hx - Math.sin(T) * 0.09, hy + Math.cos(T) * 0.09, 0, [0, 0, T]); }
  put(bev(0.025, 0.012, 0.06, 0.004), 0x777b80, METAL, 0.5, hx + 0.01, hy - 0.02, 0, [0, 0, T]);
}
// a canteen table (w x d, its top at 0.76): a laminate top with a grey edge band, an apron, square legs on levelling feet
export function staffTable(put, w, d) {
  put(bev(w, 0.03, d, 0.004), 0xf0f0ee, PAINT, 0.35, 0, 0.745, 0);
  put(bev(w + 0.004, 0.012, d + 0.004, 0.004), 0x8a8e94, PAINT, 0.35, 0, 0.736, 0);
  for (const e of [-1, 1]) { put(bev(w - 0.12, 0.06, 0.02, 0.004), 0x8a8e94, METAL, 0.45, 0, 0.7, e * (d / 2 - 0.06)); put(bev(0.02, 0.06, d - 0.12, 0.004), 0x8a8e94, METAL, 0.45, e * (w / 2 - 0.06), 0.7, 0); }
  for (const a of [-1, 1]) for (const e of [-1, 1]) { put(bev(0.04, 0.7, 0.04, 0.005), 0x8a8e94, METAL, 0.5, a * (w / 2 - 0.05), 0.38, e * (d / 2 - 0.05));
    put(rod(0.018, 0.03, 'y', 10), 0x222222, PAINT, 0.3, a * (w / 2 - 0.05), 0.015, e * (d / 2 - 0.05)); }
}
// a mug of tea (its foot at y): a turned body, the tea in it, a handle; an empty sandwich wedge pack, its lid flipped open
export function mugAndWrapper(put, [mx, mz], [sx, sz], y) {
  put(turned([[0, 0], [0.036, 0], [0.04, 0.004], [0.04, 0.095], [0.036, 0.095], [0.036, 0.008], [0, 0.008]], 16), 0xeeeeee, GLAZE, 0.7, mx, y, mz);
  put(rod(0.036, 0.002, 'y', 16), 0x6a3a1a, GLAZE, 0.8, mx, y + 0.075, mz);
  { const g = new THREE.TorusGeometry(0.025, 0.006, 6, 12, Math.PI); g.rotateZ(-Math.PI / 2); put(g, 0xeeeeee, GLAZE, 0.7, mx + 0.04, y + 0.05, mz); }
  const W = [[0, 0], [0.13, 0], [0, 0.065]], pk = (h) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(W.map(([a, b]) => new THREE.Vector2(a, b))), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; };
  put(pk(0.065), 0xe8e8e8, GLAZE, 0.6, sx, y, sz + 0.03, [0, 0.4, 0]);
  put(pk(0.004), 0xcfe8f2, GLAZE, 0.9, sx + 0.02, y + 0.07, sz - 0.04, [0.9, 0.4, 0]);
}
// a bank of n steel lockers (each w wide, d deep, h tall, front at +z): a plinth, each body, its door with vent slots
// top and bottom, a handle and lock, hinges, and a sloping top
export function lockerBank(put, n, w, d, h) {
  const L = n * w;
  put(bev(L, 0.08, d - 0.04, 0.006), COL.DARK, PAINT, 0.2, 0, 0.04, -0.02);
  for (let i = 0; i < n; i++) { const c = -L / 2 + (i + 0.5) * w;
    put(bev(w - 0.004, h - 0.08, d, 0.006), 0x546e7a, PAINT, 0.4, c, 0.08 + (h - 0.08) / 2, 0);
    put(bev(w - 0.03, h - 0.12, 0.016, 0.006), 0x607d8b, PAINT, 0.45, c, 0.08 + (h - 0.08) / 2, d / 2 + 0.008);
    for (const y of [0.22, h - 0.12]) put(slots(1, 5, w - 0.12, 0.008, 0, 0.018), 0x263238, PAINT, 0.1, c, y, d / 2 + 0.0165);
    put(bev(0.024, 0.12, 0.02, 0.006), 0xb8bcc2, METAL, 0.7, c + w / 2 - 0.05, h * 0.52, d / 2 + 0.026); put(rod(0.012, 0.008, 'z', 10), 0xd8b040, METAL, 0.8, c + w / 2 - 0.05, h * 0.52 + 0.1, d / 2 + 0.02);
    for (const y of [0.3, h - 0.3]) put(rod(0.008, 0.06, 'y', 8), 0x80868c, METAL, 0.5, c - w / 2 + 0.018, y, d / 2 + 0.012); }
  { const g = moulding([[0, 0], [d, 0], [0, 0.12]], L); put(g, 0x546e7a, PAINT, 0.4, 0, h, -d / 2, null); }
}
// the STAFF ONLY doorway's fittings (the frame turned so +z is the shop side, the opening W wide along x between the
// wall ends): steel channel jambs with yellow buffer rails on brackets and angle guards, the head, the strip rail with
// a clip per strip, the sign box (its print 0.225 out) in its frame, the keypad (keys, screen, its LED) at kx
export function stripDoorKit(put, W, kx, ky) {
  const ST = 0xa8aeb6;
  for (const e of [-1, 1]) { const a = e * (W / 2 - 0.03);
    put(bev(0.06, 2.22, 0.24, 0.006), ST, METAL, 0.55, a, 1.11, 0);
    put(bev(0.012, 2.2, 0.2, 0.003), 0x8a9096, METAL, 0.5, a - e * 0.036, 1.1, 0);
    for (const y of [0.25, 0.75]) put(bev(0.03, 0.05, 0.06, 0.006), 0x3a3c40, METAL, 0.45, a, y, 0.145);
    put(bev(0.07, 0.8, 0.06, 0.025, 2), COL.YEL, PAINT, 0.45, a, 0.5, 0.2);
  }
  put(bev(W, 0.08, 0.26, 0.006), ST, METAL, 0.55, 0, 2.26, 0);
  put(bev(W - 0.12, 0.05, 0.08, 0.006), 0x777c84, METAL, 0.5, 0, 2.195, 0);
  for (let x = -W / 2 + 0.11; x < W / 2 - 0.1; x += 0.13) put(bev(0.03, 0.04, 0.03, 0.004), 0x9aa0a6, METAL, 0.5, x, 2.155, 0);
  put(bev(1.36, 0.36, 0.14, 0.012), 0xc62828, PAINT, 0.4, 0, 2.62, 0.15);
  for (const e of [-1, 1]) put(bev(1.38, 0.014, 0.145, 0.004), 0xc8ccd0, METAL, 0.65, 0, 2.62 + e * 0.187, 0.1525);
  put(bev(0.1, 0.16, 0.05, 0.008), 0x2a2a2a, PAINT, 0.35, kx, ky, 0.105);
  put(bev(0.07, 0.03, 0.004, 0.002), 0x445566, GLAZE, 0.9, kx, ky + 0.05, 0.131);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) put(bev(0.016, 0.014, 0.006, 0.002), 0xb8bcc2, METAL, 0.6, kx + (c - 1) * 0.022, ky + 0.01 - r * 0.02, 0.131);
}

// ---------------------------------------------------------------- the walls
// a wall's dressing along a face (L long, the frame's +z out of the wall): a kick strip with a rounded top, the bumper
// rail (a rounded grey profile with a blue insert and end caps), steel angle guards at its ends if it's long enough
export function wallDressing(put, L, guards) {
  put(moulding([[0, 0], [0.02, 0], [0.02, 0.105], [0.012, 0.117], [0, 0.12]], L), 0x6a6e74, PAINT, 0.35, 0, 0, 0);
  put(moulding([[0, 0], [0.03, 0.004], [0.042, 0.016], [0.045, 0.03], [0.045, 0.07], [0.042, 0.084], [0.03, 0.096], [0, 0.1]], L - 0.004), 0xb8bcc2, PAINT, 0.45, 0, 0.82, 0);
  put(bev(L - 0.04, 0.03, 0.006, 0.002), COL.BLUE, PAINT, 0.45, 0, 0.87, 0.0465);
  for (const e of [-1, 1]) put(bev(0.02, 0.1, 0.05, 0.009), 0x8a8e94, PAINT, 0.4, e * (L / 2 - 0.01), 0.87, 0.025);
  if (guards) for (const e of [-1, 1]) { const a = e * (L / 2 - 0.03);
    put(bev(0.06, 1.4, 0.03, 0.004), 0xc8ccd0, METAL, 0.7, a, 0.7, 0.015);
    for (const y of [0.15, 0.7, 1.25]) put(rod(0.006, 0.003, 'z', 8), 0x8a8e94, METAL, 0.6, a, y, 0.0315); }
}
// a fire point at lx (the frame's +z out of the wall): a stand with a tray and a cradle, the extinguisher (turned body,
// foot ring, the instruction label, a black band, the valve, its lever, the hose and horn), the sign board above (its
// print is supermarket.js's, 0.0125 out)
export function firePoint(put, a) {
  put(bev(0.3, 0.03, 0.26, 0.006), 0x222222, PAINT, 0.3, a, 0.015, 0.16);
  put(bev(0.03, 0.62, 0.02, 0.004), 0x222222, PAINT, 0.3, a, 0.31, 0.04);
  { const g = new THREE.TorusGeometry(0.07, 0.008, 6, 20); g.rotateX(Math.PI / 2); put(g, 0x222222, PAINT, 0.3, a, 0.42, 0.18); }
  put(bev(0.03, 0.02, 0.07, 0.004), 0x222222, PAINT, 0.3, a, 0.42, 0.085);
  put(turned([[0, 0], [0.058, 0], [0.062, 0.006], [0.062, 0.02], [0.066, 0.03], [0.066, 0.45], [0.06, 0.49], [0.04, 0.515], [0.018, 0.525], [0, 0.525]], 18), 0xd32f2f, PAINT, 0.6, a, 0.03, 0.18);
  put(rod(0.0675, 0.14, 'y', 18), 0xf4f0e0, PAINT, 0.3, a, 0.26, 0.18); put(rod(0.0675, 0.04, 'y', 18), 0x111111, PAINT, 0.4, a, 0.43, 0.18);
  put(rod(0.016, 0.03, 'y', 10), 0x777b80, METAL, 0.6, a, 0.57, 0.18); put(bev(0.05, 0.04, 0.03, 0.006), 0x222222, PAINT, 0.4, a, 0.6, 0.18);
  put(bev(0.09, 0.01, 0.02, 0.003), 0x9aa0a6, METAL, 0.6, a + 0.03, 0.63, 0.18, [0, 0, 0.25]); put(bev(0.08, 0.008, 0.02, 0.003), 0x9aa0a6, METAL, 0.6, a + 0.03, 0.61, 0.18);
  { const g = new THREE.TorusGeometry(0.1, 0.008, 6, 14, Math.PI * 0.9); g.rotateZ(-Math.PI * 0.5); put(g, 0x111111, PAINT, 0.3, a + 0.07, 0.5, 0.18); }
  put(turned([[0.008, 0], [0.012, 0.0], [0.022, 0.07], [0.018, 0.07], [0.006, 0.004]], 10), 0x111111, PAINT, 0.3, a + 0.075, 0.33, 0.18);
  put(bev(0.3, 0.3, 0.012, 0.004), 0xffffff, PAINT, 0.3, a, 1.3, 0.006);
}
// a poster's silver snap frame (the poster w x h at height y, lx a): a backing board, four rounded profile bars
export function snapFrame(put, a, y, w, h) {
  put(bev(w + 0.02, h + 0.02, 0.02, 0.003), 0xe8e8e8, PAINT, 0.3, a, y, 0.01);
  for (const e of [-1, 1]) { put(bev(w + 0.06, 0.03, 0.024, 0.009), 0xc8ccd0, METAL, 0.75, a, y + e * (h / 2 + 0.015), 0.012);
    put(bev(0.03, h, 0.024, 0.009), 0xc8ccd0, METAL, 0.75, a + e * (w / 2 + 0.015), y, 0.012); }
}
// a CCTV dome on the ceiling (y the ceiling): its base plate, a trim ring, the smoked dome
export function cctvDome(put, a, lz, y) {
  put(rod(0.1, 0.015, 'y', 18), 0xeeeeee, PAINT, 0.4, a, y - 0.0075, lz);
  { const g = new THREE.TorusGeometry(0.083, 0.008, 6, 22); g.rotateX(Math.PI / 2); put(g, 0xdddddd, PAINT, 0.4, a, y - 0.02, lz); }
  put(new THREE.SphereGeometry(0.078, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x1a1c20, GLAZE, 0.95, a, y - 0.02, lz, [Math.PI, 0, 0]);
}
// the front windows' frames (along x, centred, the frame's +z into the shop; the glass, the frame's z -0.02, is
// supermarket.js's): box-section mullions at xs with pressure caps inside and gaskets either side of the glass, the head
// with its inner trim, the sill with a sloped inner cill
export function shopWindows(put, L, xs) {
  for (const a of xs) {
    put(bev(0.08, 2.12, 0.1, 0.006), COL.BLACK, METAL, 0.45, a, 1.12, 0);
    put(bev(0.05, 2.12, 0.015, 0.004), 0x3a3c40, METAL, 0.45, a, 1.12, 0.0575);
    for (const s of [-1, 1]) for (const z of [-0.031, -0.009]) put(bev(0.006, 2.1, 0.006, 0.002), 0x111111, PAINT, 0.15, a + s * 0.043, 1.12, z);
  }
  put(bev(L, 0.08, 0.12, 0.006), COL.BLACK, METAL, 0.45, 0, 2.22, 0.01);
  put(bev(L, 0.02, 0.025, 0.004), 0x3a3c40, METAL, 0.45, 0, 2.17, 0.0575);
  put(bev(L, 0.06, 0.12, 0.006), COL.BLACK, METAL, 0.45, 0, 0.03, 0.01);
  put(moulding([[0, 0], [0.05, 0], [0.05, 0.01], [0, 0.03]], L), 0x3a3c40, METAL, 0.45, 0, 0.06, 0.02);
}
