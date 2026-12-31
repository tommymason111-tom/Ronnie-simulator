// LEWIS'S HOUSE, PART 5 OF THE REMODEL (docs/remodel/garden.md): the garage shell and the outside loo, the fences and
// trellises, the patio, the flower bed, the butterflies, the neighbours, the floors and inside walls, the hall. Same
// rules as gardenfit.js / gardenfit3.js / gardenfit4.js: every part says what it's made of (surface.js), and it all
// merges into the level's furniture (k.parts), so nothing here adds a material, a draw or a shadow caster; the few
// things repeated hundreds of times (fence boards) are one instanced shape each.
//   render:  bellBead() (the bellcast bead over a plinth), arris() (a rounded render corner), dpc(), crack(), moss()
//   roofs:   feltRoof() (mineral felt in laid strips, lap beads, drip trims, a patch, moss, the ball that went over)
//   doors:   ledgedDoor() (boarded, ledged and braced, T-hinges, a thumb latch, chipped paint), doorCasing()
//   the loo: dampSkin() (a painted wall with rising damp and a salt tide mark, blooms, mould, flaking paint),
//            joistCeiling(), cisternWorks() (bearers, the flush pipe with its clips and cone, the lever, the chain)
import * as THREE from './three.js'; import { onReseed, together } from './standin.js';
import { sp, bev, turned, WOOD, FABRIC, METAL, GLAZE, PAINT, STONE } from './surface.js';
import { put, onWall, rodG, ring, shade, mould } from './gardenfit.js';
import { canvasGone } from '../textures.js';
import { pipeRun, pipeClip, gutterRun, downpipeRun, ridgeRun, aerial } from './gardenfit3.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), XA = V3(1, 0, 0), ZA = V3(0, 0, 1);
const lath = (pts, seg = 16) => turned(pts, seg);
const rotX = (g) => g.rotateX(Math.PI / 2), rotZ = (g) => g.rotateZ(Math.PI / 2);
let _sd = 53; onReseed(() => { _sd = 53; }); const rnd = () => (_sd = (_sd * 16807) % 2147483647) / 2147483647;
export const reseed5 = (s) => { _sd = s; };
// a cheap smooth noise (for the stains and the damp): two octaves of value noise on a hashed grid
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
export const noise2 = (x, y) => vnoise(x, y) * 0.65 + vnoise(x * 2.7 + 5.1, y * 2.7 + 1.3) * 0.35;
// recolour the last part pushed, corner by corner: fn(worldPos, color) sets the colour
export function recolour(k, fn) {
  const g = k.parts[k.parts.length - 1], pa = g.attributes.position, ca = g.attributes.color, p = V3(0, 0, 0), c = new THREE.Color();
  for (let i = 0; i < pa.count; i++) { p.fromBufferAttribute(pa, i); c.setRGB(ca.getX(i), ca.getY(i), ca.getZ(i)); fn(p, c); ca.setXYZ(i, c.r, c.g, c.b); }
  ca.needsUpdate = true;
}

// ---------------------------------------------------------------------------------------------------- render
// the galvanised bellcast bead over a plinth: a rounded kick out from the render and a drip under it (wall axis/c,
// a0..a1 along it, at height y, d the way out of the face)
export function bellBead(k, axis, c, a0, a1, y, d, col = 0xd8d4ca) {
  const P = onWall(k, axis, c, (a0 + a1) / 2, d);
  mould(P, col, PAINT, [[0, 0], [0.006, -0.002], [0.016, -0.008], [0.022, -0.016], [0.024, -0.02], [0.02, -0.021], [0.012, -0.012], [0, -0.006]], a1 - a0, 0, y, 0, 0, { gloss: 0.3 });
  P(bev(a1 - a0, 0.004, 0.004, 0.0015), shade(col, 0.8), METAL, 0, y - 0.019, -0.022, [0, 0, 0], { gloss: 0.5 });      // (the galvanised nose)
}
// a rounded render corner (the angle bead under it shows as a crisp, slightly paler arris), y0..y1 at x, z
export function arris(k, x, z, y0, y1, col = 0xe6e0d4, r = 0.012) {
  k.parts.push(sp(new THREE.CylinderGeometry(r, r, y1 - y0, 10), col, STONE, [x, (y0 + y1) / 2, z], [0, 0, 0], { gloss: 0.1, grain: UP }));
}
// the damp-proof course: a black bitumen line peeking out of a brick plinth's mortar
export function dpc(k, axis, c, a0, a1, y, d) {
  onWall(k, axis, c, (a0 + a1) / 2, d)(bev(a1 - a0, 0.008, 0.006, 0.002), 0x141414, PAINT, 0, y, -0.002, [0, 0, 0], { gloss: 0.5 });
}
// a settlement crack in render: a jagged dark line through points [a, y] along the face (proud a hair), with a pale lip
export function crack(k, axis, c, pts, d) {
  for (let i = 1; i < pts.length; i++) { const [a, y] = pts[i - 1], [b, y2] = pts[i], m = (a + b) / 2, L = Math.hypot(b - a, y2 - y), ang = Math.atan2(y2 - y, b - a) * (axis === 'x' ? (d > 0 ? -1 : 1) : (d > 0 ? 1 : -1));
    const P = onWall(k, axis, c, m, d), w = 0.0035 * (1.3 - i / pts.length);
    P(bev(L + 0.003, w, 0.003, 0.001), 0x3a3630, STONE, 0, (y + y2) / 2, -0.0015, [0, 0, ang], { gloss: 0.05 });
    P(bev(L * 0.8, 0.002, 0.002, 0.0008), 0xeae4d8, STONE, 0, (y + y2) / 2 + w * 0.8, -0.001, [0, 0, ang], { gloss: 0.1 }); }
}
// a cushion of moss on a ledge or in a joint: a few domed lumps, darker at the heart, with sporophyte hairs
export function moss(k, x, y, z, s = 1, seed = 0) {
  let sd = 1 + Math.abs(Math.floor(seed * 9973)) % 100000; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const G = [0x3f6a2e, 0x4a7a34, 0x56862e, 0x37602a];
  for (let i = 0; i < 5; i++) { const a = rnd() * 6.28, r = rnd() * 0.022 * s, R = (0.012 + rnd() * 0.014) * s;
    const g = new THREE.SphereGeometry(R, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.55, 1);
    k.parts.push(sp(g, G[i % 4], FABRIC, [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [0, 0, 0], { gloss: 0.05 })); }
  for (let i = 0; i < 4; i++) { const a = rnd() * 6.28, r = rnd() * 0.012 * s;
    k.parts.push(sp(rodG([x + Math.cos(a) * r, y + 0.004, z + Math.sin(a) * r], [x + Math.cos(a) * (r + 0.004), y + 0.016 * s, z + Math.sin(a) * (r + 0.004)], 0.0007, 3), 0x8a6a2a, FABRIC, [0, 0, 0], [0, 0, 0], { gloss: 0.1 })); }
}

// ---------------------------------------------------------------------------------------------------- the felt roof
// a flat roof finished in green-grey mineral felt over the deck (top at y): strips laid across x in `strip` widths,
// a lap bead down each joint, a drip trim round the edges (out past the deck, `drip` edges: 'x0','x1','z0','z1'),
// a bitumen-edged patch or two, moss in the low corner, lichen spots, and the ball that went over the fence
export function feltRoof(k, { x0, x1, z0, z1, y, strip = 1.0, drip = ['x0', 'z0', 'z1'], patches = [], ball = null, seed = 7 }) {
  reseed5(seed);
  const F = 0x4a5048, o = { gloss: 0.12 }, n = Math.max(1, Math.round((x1 - x0) / strip)), sw = (x1 - x0) / n, L = z1 - z0, zm = (z0 + z1) / 2;
  for (let i = 0; i < n; i++) { const xm = x0 + sw * (i + 0.5);
    k.parts.push(sp(bev(sw - 0.002, 0.006, L, 0.002), shade(F, 0.92 + rnd() * 0.14), STONE, [xm, y + 0.003, zm], [0, 0, 0], o));
    if (i > 0) k.parts.push(sp(rotX(new THREE.CylinderGeometry(0.006, 0.006, L - 0.02, 6, 1, false, 0, Math.PI)).rotateZ(Math.PI / 2), shade(F, 0.8), STONE, [x0 + sw * i, y + 0.006, zm], [0, 0, 0], o)); }
  // drip trims: a felt-covered welt turned down over the edge, an aluminium drip under it
  const trim = (alongX, c, a0, a1, s) => { const len = a1 - a0, m = (a0 + a1) / 2, at = (out, yy, w, h, d, col, kind, oo) => k.parts.push(sp(alongX ? bev(len, h, d, 0.002) : bev(d, h, len, 0.002), col, kind, alongX ? [m, yy, c + s * out] : [c + s * out, yy, m], [0, 0, 0], oo));
    at(0.012, y - 0.02, len, 0.05, 0.024, shade(F, 0.85), STONE, o);
    at(0.03, y - 0.05, len, 0.03, 0.012, 0xb8bcc0, METAL, { gloss: 0.55 }); };
  if (drip.includes('x0')) trim(false, x0, z0, z1, -1);
  if (drip.includes('x1')) trim(false, x1, z0, z1, 1);
  if (drip.includes('z0')) trim(true, z0, x0, x1, -1);
  if (drip.includes('z1')) trim(true, z1, x0, x1, 1);
  // repairs: a square of newer felt, its edges dressed with black bitumen
  for (const [px, pz, w, d] of patches) { k.parts.push(sp(bev(w, 0.004, d, 0.0015), shade(F, 0.7), STONE, [px, y + 0.0085, pz], [0, (rnd() - 0.5) * 0.2, 0], { gloss: 0.18 }));
    k.parts.push(sp(bev(w + 0.05, 0.002, d + 0.05, 0.001), 0x161616, PAINT, [px, y + 0.0065, pz], [0, 0, 0], { gloss: 0.6 })); }
  // lichen: pale rosettes scattered over the granules
  for (let i = 0; i < 22; i++) { const g = new THREE.CircleGeometry(0.01 + rnd() * 0.022, 9); g.rotateX(-Math.PI / 2);
    k.parts.push(sp(g, [0x8a9476, 0x9a9870, 0x7a8a6a][i % 3], FABRIC, [x0 + 0.1 + rnd() * (x1 - x0 - 0.2), y + 0.0072 + (i % 3) * 0.0003, z0 + 0.1 + rnd() * (L - 0.2)], [0, 0, 0], { gloss: 0.05 })); }
  // moss along the low (x0) edge where the water sits
  for (let i = 0; i < 9; i++) moss(k, x0 + 0.06 + rnd() * 0.12, y + 0.006, z0 + 0.2 + rnd() * (L - 0.4), 1.2 + rnd() * 0.8, seed + i);
  if (ball) { const [bx, bz, col] = ball;      // (a tennis ball, its felt seam)
    k.parts.push(sp(new THREE.SphereGeometry(0.033, 14, 10), col, FABRIC, [bx, y + 0.039, bz], [0, 0, 0], { gloss: 0.05 }));
    k.parts.push(sp(ring(0.0332, 0.0022, 24, 4), 0xf4f4ec, FABRIC, [bx, y + 0.039, bz], [0.5, 0.3, 0.9], { gloss: 0.1 })); }
}

// ---------------------------------------------------------------------------------------------------- doors
// a ledged and braced boarded door (w x h, centred at lx 0 on the placer, bottom at y0): tongue-and-groove boards with
// their V joints, three ledges and two braces on the back (+z), T-hinges on the hinge edge (side: -1 / +1 local x),
// a thumb latch on the face (-z) and its bar inside, a rim lock, chipped paint, grime along the foot
export function ledgedDoor(P, w, h, { col = 0x2e5a3a, side = -1, lz = 0, y0 = 0, worn = 1, seed = 3 } = {}) {
  reseed5(seed);
  const T = 0.021, n = Math.max(4, Math.round(w / 0.105)), bw = w / n, o = { gloss: 0.32 }, IR = 0x1c1c1c;
  for (let i = 0; i < n; i++) P(bev(bw - 0.003, h, T, 0.0035), shade(col, 0.94 + rnd() * 0.1), PAINT, -w / 2 + bw * (i + 0.5), y0 + h / 2, lz, [0, 0, 0], { grain: UP, ...o });
  const LD = 0.024, lz2 = lz + T / 2 + LD / 2, ys = [0.18, h / 2, h - 0.18];
  for (const y of ys) P(bev(w - 0.05, 0.11, LD, 0.006), shade(col, 0.9), PAINT, 0, y0 + y, lz2, [0, 0, 0], { grain: XA, ...o });
  for (let j = 0; j < 2; j++) { const ya = ys[j] + 0.06, yb = ys[j + 1] - 0.06, dx = w - 0.16, len = Math.hypot(dx, yb - ya), ang = Math.atan2(yb - ya, dx) * -side;
    P(bev(len, 0.095, LD - 0.002, 0.005), shade(col, 0.88), PAINT, 0, y0 + (ya + yb) / 2, lz2, [0, 0, ang], { grain: XA, ...o }); }
  // T-hinges: a tapered strap along each top and bottom ledge, the knuckle at the edge, screws
  for (const y of [ys[0], ys[2]]) { const sx = side * (w / 2 - 0.2);
    P(bev(0.4, 0.034, 0.004, 0.0015), IR, METAL, sx, y0 + y, lz2 + LD / 2 + 0.002, [0, 0, 0], { gloss: 0.35 });
    P(new THREE.CylinderGeometry(0.009, 0.009, 0.09, 10), IR, METAL, side * (w / 2 + 0.004), y0 + y, lz2 + LD / 2 - 0.004, [0, 0, 0], { gloss: 0.35 });
    for (const t of [-0.15, -0.05, 0.05, 0.15]) P(lath([[0.005, 0], [0.003, 0.0025], [0, 0.003]], 6).rotateX(Math.PI / 2), 0x3a3a3a, METAL, sx + t, y0 + y, lz2 + LD / 2 + 0.004, [0, 0, 0], { gloss: 0.5 }); }
  // the thumb latch on the face: a bent grip between two cusps, the thumb press through the door, the bar and keep inside
  { const lx = -side * (w / 2 - 0.1), y = y0 + 1.0, fz = lz - T / 2;
    for (const dy of [-0.09, 0.09]) P(bev(0.03, 0.05, 0.004, 0.0015), IR, METAL, lx, y + dy, fz - 0.002, [0, 0, 0], { gloss: 0.35 });
    P(ring(0.075, 0.006, 12, 5, Math.PI).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 1, 0.5), IR, METAL, lx, y, fz - 0.002, [0, 0, 0], { gloss: 0.4 });
    P(bev(0.012, 0.03, 0.03, 0.003), IR, METAL, lx, y + 0.085, fz - 0.016, [0.4, 0, 0], { gloss: 0.4 });
    P(bev(0.18, 0.012, 0.006, 0.002), IR, METAL, lx + side * 0.06, y + 0.07, lz + T / 2 + 0.004, [0, 0, 0], { gloss: 0.4 });
    // a rim lock on the back, its knob, the keyhole on the face
    P(bev(0.15, 0.1, 0.022, 0.004), 0x2a2a2a, METAL, lx + side * 0.02, y - 0.12, lz + T / 2 + 0.011, [0, 0, 0], { gloss: 0.45 });
    P(lath([[0.018, 0], [0.02, 0.006], [0.016, 0.018], [0.006, 0.022], [0, 0.023]], 12).rotateX(Math.PI / 2), 0xb08a3a, METAL, lx + side * 0.04, y - 0.12, lz + T / 2 + 0.022, [0, 0, 0], { gloss: 0.8 });
    P(bev(0.006, 0.016, 0.003, 0.001), 0x0a0a0a, METAL, lx + side * 0.04, y - 0.15, fz - 0.0015); }
  // wear: chips through the paint to the grey wood, a dirty band along the foot, scuffs from feet and the wheelbarrow
  for (let i = 0; i < 9 * worn; i++) { const cw = 0.01 + rnd() * 0.035, ch = 0.006 + rnd() * 0.02;
    P(bev(cw, ch, 0.002, 0.0008), [0x9a8a72, 0xb8a888, 0x7a6a58][i % 3], WOOD, -w / 2 + 0.03 + rnd() * (w - 0.06), y0 + (i < 5 ? 0.03 + rnd() * 0.25 : 0.4 + rnd() * (h - 0.5)), lz - T / 2 - 0.0008, [0, 0, (rnd() - 0.5) * 0.6], { gloss: 0.1 }); }
  P(bev(w - 0.004, 0.12, 0.002, 0.0008), shade(col, 0.62), PAINT, 0, y0 + 0.065, lz - T / 2 - 0.0006, [0, 0, 0], { gloss: 0.12 });
  for (let i = 0; i < 3; i++) P(bev(0.06 + rnd() * 0.08, 0.008, 0.002, 0.0008), 0x3a3a34, PAINT, -w / 2 + 0.1 + rnd() * (w - 0.2), y0 + 0.14 + rnd() * 0.12, lz - T / 2 - 0.0012, [0, 0, (rnd() - 0.5) * 0.3], { gloss: 0.1 });
}
// a timber door frame in a hole (wall axis/c, a0..a1, h high, t thick, `out` the outside's way): jambs and head in the
// outer half of the reveal with stop beads on their inner edge, three butt hinges on the hinge side (hinge: -1 / +1
// local x), the latch keep, and an oak threshold across the full depth with a weather bar
export function doorCasing(k, axis, c, a0, a1, h, out, { t = 0.2, col = 0xf2f0ea, hinge = 1 } = {}) {
  const W = a1 - a0, P = onWall(k, axis, c, (a0 + a1) / 2, out), FW = 0.058, FD = 0.1, fz = -t / 2 + FD / 2, o = { gloss: 0.4 };
  for (const s of [-1, 1]) { P(bev(FW, h - 0.03, FD, 0.005), col, PAINT, s * (W / 2 - FW / 2), (h - 0.03) / 2 + 0.03, fz, [0, 0, 0], { grain: UP, ...o });
    P(bev(0.012, h - 0.09, 0.036, 0.003), shade(col, 0.95), PAINT, s * (W / 2 - FW - 0.006), (h - 0.09) / 2 + 0.03, fz + FD / 2 - 0.018, [0, 0, 0], o); }
  P(bev(W, FW, FD, 0.005), col, PAINT, 0, h - FW / 2, fz, [0, 0, 0], { grain: XA, ...o });
  P(bev(W - 2 * FW, 0.012, 0.036, 0.003), shade(col, 0.95), PAINT, 0, h - FW - 0.006, fz + FD / 2 - 0.018, [0, 0, 0], o);
  for (const y of [0.22, h / 2, h - 0.25]) { P(bev(0.004, 0.09, 0.028, 0.001), 0x2a2a2a, METAL, hinge * (W / 2 - FW - 0.002), y, fz + FD / 2 - 0.016, [0, 0, 0], { gloss: 0.5 });
    P(new THREE.CylinderGeometry(0.0065, 0.0065, 0.09, 10), 0x2a2a2a, METAL, hinge * (W / 2 - FW - 0.004), y, fz + FD / 2 + 0.002, [0, 0, 0], { gloss: 0.5 }); }
  P(bev(0.004, 0.12, 0.024, 0.001), 0x2a2a2a, METAL, -hinge * (W / 2 - FW - 0.002), 1.0, fz + FD / 2 - 0.02, [0, 0, 0], { gloss: 0.5 });
  P(bev(W - 0.004, 0.03, t + 0.03, 0.006), 0x8a6a42, WOOD, 0, 0.015, -0.015, [0, 0, 0], { gloss: 0.3, grain: XA });          // the oak threshold, nosed out over the step
  P(bev(W - 2 * FW, 0.018, 0.016, 0.004), 0x9a9a9a, METAL, 0, 0.039, fz - 0.01, [0, 0, 0], { gloss: 0.55 });                   // the weather bar
  for (let i = 0; i < 4; i++) P(bev(0.08 + rnd() * 0.15, 0.001, 0.05, 0.0005), 0x6a5236, WOOD, (rnd() - 0.5) * (W - 0.3), 0.0302, (rnd() - 0.5) * 0.08, [0, 0, 0], { gloss: 0.2 });   // (worn patches)
}

// ---------------------------------------------------------------------------------------------------- the loo
// a damp painted wall face (axis/c, a0..a1 along it, y0..y1, d the way into the room), one vertex-coloured sheet:
// rising damp up to a wavy tide mark with a white salt line along it, damp blooms ([a, y, r]) with their dark rings,
// grime low down, black mould spreading from the top corners (corners: the a values of the room's corners)
export function dampSkin(k, axis, c, a0, a1, y0, y1, d, { base = 0x77716a, blooms = [], tide = 0.46, corners = [], top = 2.5, seed = 1, off = 0.004 } = {}) {
  const L = a1 - a0, nx = Math.max(1, Math.ceil(L / 0.075)), ys = [];      // (a square-ish grid: tall cells streak the colour into folds)
  for (let v = 0.075; v < 2.9; v += 0.075) if (v > y0 + 0.01 && v < y1 - 0.01) ys.push(+v.toFixed(3));
  ys.unshift(y0); ys.push(y1);
  const pos = [], idx = [];
  for (let j = 0; j < ys.length; j++) for (let i = 0; i <= nx; i++) pos.push(-L / 2 + L * i / nx, ys[j], 0);
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nx; i++) { const p = j * (nx + 1) + i, q = p + nx + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.rotateY(Math.PI);      // (faces local -z: into the room)
  onWall(k, axis, c, (a0 + a1) / 2, d)(g, base, PAINT, 0, 0, -off, [0, 0, 0], { gloss: 0.06 });
  const B = new THREE.Color(base), DAMP = new THREE.Color(0x5a5244), SALT = new THREE.Color(0xd8d4c8), MOULD = new THREE.Color(0x26281e), q = new THREE.Color();
  recolour(k, (p, col) => {
    const a = axis === 'x' ? p.x : p.z, y = p.y, n = noise2(a * 1.3 + seed * 7, y * 1.3), n2 = noise2(a * 11 + seed, y * 11 + 3);
    col.copy(B).multiplyScalar(0.93 + n * 0.1);
    const tY = tide + 0.06 * Math.sin(a * 2.3 + seed) + 0.035 * Math.sin(a * 6.1 + seed * 2) + (n - 0.5) * 0.08;
    if (y < tY) col.lerp(DAMP, Math.min(1, 0.45 + (tY - y) * 0.9) * (0.75 + n * 0.25));
    else if (y < tY + 0.05) col.lerp(SALT, 0.55 * (1 - (y - tY) / 0.05) * (0.6 + n2 * 0.4));
    for (const [ba, by, r] of blooms) { const dd = Math.hypot((a - ba) / r, (y - by) / (r * 1.2)) + (n2 - 0.5) * 0.25;
      if (dd < 1) col.lerp(DAMP, 0.5 * (1 - dd * dd)); else if (dd < 1.12) col.lerp(q.copy(DAMP).multiplyScalar(0.8), 0.35); }
    if (y < 0.14) col.multiplyScalar(0.78 + y * 1.5);
    for (const ca of corners) { const f = Math.max(0, 1 - Math.hypot((a - ca) / 0.55, (top - y) / 0.5)); if (f > 0 && n2 > 0.62 - f * 0.4) col.lerp(MOULD, Math.min(0.85, f * 1.4)); }
  });
}
// flaking paint: a patch where the paint has gone and the brick shows, a curled pale rim round it (on a wall face)
export function flake(k, axis, c, a, y, d, w, h, base = 0x77716a) {
  const P = onWall(k, axis, c, a, d);
  P(bev(w, h, 0.003, 0.001), 0x8a4a34, STONE, 0, y, -0.0055, [0, 0, 0], { gloss: 0.06 });
  for (let i = 0; i < Math.round(w / 0.03); i++) P(bev(0.018, h * 0.4, 0.002, 0.0006), 0x6a6a64, STONE, -w / 2 + 0.01 + i * 0.03, y + ((i % 2) - 0.5) * h * 0.2, -0.0075, [0, 0, 0], { gloss: 0.05 });   // (the mortar lines)
  for (const s of [-1, 1]) P(bev(w + 0.012, 0.006, 0.004, 0.0015), shade(base, 1.25), PAINT, 0, y + s * h / 2, -0.007, [s * 0.4, 0, 0], { gloss: 0.1 });
  for (const s of [-1, 1]) P(bev(0.006, h + 0.006, 0.004, 0.0015), shade(base, 1.25), PAINT, s * w / 2, y, -0.007, [0, s * 0.4, 0], { gloss: 0.1 });
}
// an open ceiling: joists across (along z) every `step` from x0 to x1, the deck boards over them (top at y), a wall plate
// at each end, a few nails, and a cobweb strand or two between them
export function joistCeiling(k, x0, x1, z0, z1, y, { step = 0.4, skip = [], col = 0x6a5a48, deck = 0x7a6852 } = {}) {
  const L = z1 - z0, zm = (z0 + z1) / 2, o = { gloss: 0.15 };
  for (let x = x0 + 0.005; x < x1 - 0.015; x += 0.15) { const xe = Math.min(x + 0.146, x1 - 0.005); k.parts.push(sp(bev(xe - x, 0.018, L, 0.003), shade(deck, 0.88 + ((x * 37) % 1) * 0.2), WOOD, [(x + xe) / 2, y - 0.009, zm], [0, 0, 0], { grain: ZA, ...o })); }
  for (let x = x0 + step / 2; x < x1 - 0.1; x += step) { if (skip.some(s => Math.abs(s - x) < 0.06)) continue;
    k.parts.push(sp(bev(0.05, 0.12, L, 0.004), shade(col, 0.9 + ((x * 13) % 1) * 0.2), WOOD, [x, y - 0.018 - 0.06, zm], [0, 0, 0], { grain: ZA, ...o })); }
  for (const z of [z0 + 0.03, z1 - 0.03]) k.parts.push(sp(bev(x1 - x0 - 0.01, 0.06, 0.06, 0.004), shade(col, 0.8), WOOD, [(x0 + x1) / 2, y - 0.018 - 0.15, z], [0, 0, 0], { grain: XA, ...o }));
}
// the cistern's works: two cast bearers off the wall under it, the flush pipe down the wall in clips and into the
// back of the pan through a rubber cone, the lever arm and its pull chain (oval links, turned and alternating) with a
// china pull. Wall face at x = wx (the wall along z, the room toward -x); cx the cistern's middle (x), cz its middle
// (z), cy its bottom; pan: [x, y, z] where the pipe goes in
export function cisternWorks(k, { wx, cx, cz, cy, pan, chainZ, chainBottom = 1.42, pipeX }) {
  const IR = 0x2a2a28, o = { gloss: 0.4 };
  for (const z of [cz - 0.16, cz + 0.16]) {       // bearers: a plate on the wall, an arm under the cistern, a scroll under the arm
    k.parts.push(sp(bev(0.008, 0.16, 0.045, 0.002), IR, METAL, [wx - 0.004, cy - 0.06, z], [0, 0, 0], o));
    k.parts.push(sp(bev(wx - cx + 0.12, 0.025, 0.03, 0.004), IR, METAL, [(wx + cx - 0.12) / 2, cy - 0.0125, z], [0, 0, 0], o));
    k.parts.push(sp(ring(0.075, 0.007, 14, 4, Math.PI / 2), IR, METAL, [wx - 0.079, cy - 0.1, z], [0, 0, 0], o));
    for (const dy of [-0.11, -0.01]) k.parts.push(sp(lath([[0.006, 0], [0.004, 0.003], [0, 0.0035]], 6).rotateZ(Math.PI / 2), 0x5a5a56, METAL, [wx - 0.0115, cy - 0.06 + dy * 0.5 - 0.03, z], [0, 0, 0], { gloss: 0.5 })); }
  // the flush pipe: off the cistern's foot, down the wall, out and into the pan
  const px = pipeX, r = 0.019, PC = 0x3a3a36;
  pipeRun(k, [[px, cy + 0.01, cz], [px, pan[1] + 0.14, cz], [pan[0] + 0.04, pan[1] + 0.02, pan[2]], [pan[0], pan[1], pan[2]]], r, PC, { kind: METAL, gloss: 0.45 });
  k.parts.push(sp(lath([[r + 0.004, 0], [r + 0.01, 0.025], [r + 0.022, 0.05], [r + 0.02, 0.056], [0, 0.056]], 14).rotateZ(Math.PI / 2), 0x161616, PAINT, [pan[0] + 0.03, pan[1], pan[2]], [0, 0, 0], { gloss: 0.3 }));   // (the rubber cone)
  k.parts.push(sp(lath([[r + 0.006, 0], [r + 0.006, 0.03], [0, 0.03]], 14), PC, METAL, [px, cy - 0.015, cz], [0, 0, 0], o));     // (the cistern's outlet nut)
  for (const y of [0.85, 1.55]) pipeClip(k, 'z', wx, cz, y, -1, r, wx - px, IR);
  // the lever: a cast arm from the cistern's side, its pivot boss, out to the chain
  const lz0 = cz - 0.23, lx = cx - 0.06, ty = cy + 0.1;
  k.parts.push(sp(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 12).rotateX(Math.PI / 2), IR, METAL, [lx, ty, lz0 - 0.01], [0, 0, 0], o));
  k.parts.push(sp(rodG([lx, ty, lz0 - 0.01], [lx - 0.01, ty - 0.02, chainZ], 0.007, 8), IR, METAL, [0, 0, 0], [0, 0, 0], o));
  k.parts.push(sp(new THREE.SphereGeometry(0.01, 10, 6), IR, METAL, [lx - 0.01, ty - 0.02, chainZ], [0, 0, 0], o));
  // the chain: oval links, each turned a quarter from the last, down to the pull
  const top = ty - 0.03, step = 0.019, nL = Math.floor((top - chainBottom) / step);
  for (let i = 0; i < nL; i++) { const g = new THREE.TorusGeometry(0.0085, 0.0016, 4, 10); g.scale(0.75, 1.35, 1);
    k.parts.push(sp(g, 0x9a9a90, METAL, [lx - 0.01, top - i * step - 0.006, chainZ], [0, i % 2 ? Math.PI / 2 : 0, 0], { gloss: 0.7 })); }
  const by = top - nL * step;
  k.parts.push(sp(lath([[0, 0], [0.009, 0.004], [0.016, 0.02], [0.02, 0.05], [0.018, 0.075], [0.011, 0.088], [0.006, 0.094], [0.004, 0.1], [0, 0.102]], 14).rotateX(Math.PI), 0xf0e8d0, GLAZE, [lx - 0.01, by + 0.004, chainZ], [0, 0, 0], { gloss: 0.85 }));
  k.parts.push(sp(ring(0.016, 0.0025, 12, 4), 0x2a4a8a, GLAZE, [lx - 0.01, by - 0.04, chainZ], [Math.PI / 2, 0, 0], { gloss: 0.9 }));      // (the blue band round it)
}
// the store behind the garage, as seen through its window (in its back wall, at z0): a concrete floor, slatted shelves
// on the far wall with tins and pots, old flowerpots stacked, a sack of compost, a deckchair folded against the side
// wall, a bike wheel on a nail (x0..x1, z0..z1 inside the walls; xa..xb the part you see)
export function storeInside(k, { x0, x1, z0, z1, xa = x0 + 0.2, xb = x0 + 2.0 }) {
  reseed5(91);
  k.parts.push(sp(bev(x1 - x0 - 0.004, 0.06, z1 - z0 - 0.004, 0.004), 0x6a6862, STONE, [(x0 + x1) / 2, 0.03, (z0 + z1) / 2], [0, 0, 0], { gloss: 0.06 }));
  const sz = z1 - 0.2, o = { gloss: 0.15 };
  for (const x of [xa, xb]) k.parts.push(sp(bev(0.03, 1.6, 0.03, 0.004), 0x4a3a2a, WOOD, [x, 0.86, sz], [0, 0, 0], { grain: UP, ...o }));
  for (const y of [0.5, 1.05, 1.55]) { k.parts.push(sp(bev(xb - xa + 0.06, 0.022, 0.34, 0.004), 0x5a4a36, WOOD, [(xa + xb) / 2, y, sz], [0, 0, 0], { grain: XA, ...o }));
    for (let x = xa + 0.12; x < xb - 0.1; x += 0.16 + rnd() * 0.14) { const r = 0.05 + rnd() * 0.03, h = 0.08 + rnd() * 0.1, zz = sz - 0.06 + rnd() * 0.1;
      k.parts.push(sp(new THREE.CylinderGeometry(r, r, h, 14), [0x6a7a8a, 0x8a3a2a, 0xb8b0a0, 0x3a4a3a][Math.floor(rnd() * 4)], METAL, [x, y + 0.011 + h / 2, zz], [0, 0, 0], { gloss: 0.4 }));
      k.parts.push(sp(new THREE.CylinderGeometry(r + 0.003, r + 0.003, 0.008, 14), 0x8a8a84, METAL, [x, y + 0.011 + h + 0.004, zz], [0, 0, 0], { gloss: 0.5 })); } }
  for (let i = 0; i < 5; i++) k.parts.push(sp(lath([[0, 0], [0.07, 0], [0.095, 0.11], [0.1, 0.12], [0, 0.12]], 14), 0xa85a32, STONE, [xb + 0.35, 0.06 + i * 0.03, z0 + 0.45], [0, 0, 0], { gloss: 0.08 }));
  k.parts.push(sp(bev(0.45, 0.24, 0.32, 0.08, 2), 0x2a5a2a, FABRIC, [xb + 0.4, 0.18, sz - 0.5], [0, 0.4, 0], { gloss: 0.3 }));
  for (const s of [-1, 1]) k.parts.push(sp(bev(0.03, 1.1, 0.025, 0.006), 0x9a7a52, WOOD, [x0 + 0.07, 0.61, z0 + 0.6 + s * 0.22], [0, 0, 0.12], { grain: UP, ...o }));
  k.parts.push(sp(bev(0.01, 0.8, 0.42, 0.004), 0x3a6aa8, FABRIC, [x0 + 0.06, 0.62, z0 + 0.6], [0, 0, 0.12], { gloss: 0.1 }));
  const wz = (z0 + z1) / 2 + 0.1;
  k.parts.push(sp(new THREE.TorusGeometry(0.3, 0.018, 6, 28), 0x1a1a1a, PAINT, [x0 + 0.03, 1.45, wz], [0, Math.PI / 2, 0], { gloss: 0.3 }));
  k.parts.push(sp(new THREE.TorusGeometry(0.28, 0.006, 4, 28), 0xa8a8a8, METAL, [x0 + 0.03, 1.45, wz], [0, Math.PI / 2, 0], { gloss: 0.7 }));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.parts.push(sp(rodG([x0 + 0.03, 1.45, wz], [x0 + 0.03, 1.45 + Math.sin(a) * 0.28, wz + Math.cos(a) * 0.28], 0.0015, 4), 0xb8b8b8, METAL, [0, 0, 0], [0, 0, 0], { gloss: 0.7 })); }
  k.parts.push(sp(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 6).rotateZ(Math.PI / 2), 0x8a8a8a, METAL, [x0 + 0.04, 1.74, wz], [0, 0, 0], { gloss: 0.6 }));
}
// a fascia board along a wall's eaves (axis/c the wall face, a0..a1, d out of it): a moulded board standing `off` out
// from the face, its top at y, and a soffit strip back to the wall over s0..s1 (default the board's length)
export function fasciaBoard(k, axis, c, a0, a1, y, d, off = 0.074, col = 0x2a2a2a, s0 = a0, s1 = a1) {
  const P = onWall(k, axis, c, (a0 + a1) / 2, d), o = { gloss: 0.4 };
  mould(P, col, PAINT, [[0, 0], [0.02, 0], [0.024, 0.006], [0.024, 0.15], [0.03, 0.162], [0.03, 0.18], [0, 0.18]], a1 - a0, 0, y - 0.18, -off + 0.03, 0, o);
  if (s1 - s0 > 0.01) onWall(k, axis, c, (s0 + s1) / 2, d)(bev(s1 - s0, 0.012, off - 0.031, 0.003), shade(col, 1.1), PAINT, 0, y - 0.16, -(off - 0.031) / 2 - 0.0005, [0, 0, 0], o);
}

// ---------------------------------------------------------------------------------------------------- textured faces
// a textured sheet on a wall face (pebbledash, a brick plinth) with its own colour at every corner, multiplied into the
// picture: rain streaks, algae, splash-back dirt drawn into it (colour(a, y, c) sets c). axis/c the face's plane, a0..a1
// along it, y0..y1, d the way it faces, holes [[s0, s1, y0, y1]] left out, `tile` the picture's size, step/ystep the
// grid. One mesh in world coordinates at the origin (so the level's own merge joins it to the others with its material)
export function tintedSheet(k, mat, { axis, c, a0, a1, y0, y1, d, holes = [], tile = 0.8, step = 0.04, ystep = 0.06, colour = null }) {
  const cuts = (lo, hi, st, extra) => { const v = new Set([lo, hi]); for (let t = lo + st; t < hi - st * 0.3; t += st) v.add(+t.toFixed(4)); for (const e of extra) if (e > lo && e < hi) v.add(e); return [...v].sort((p, q) => p - q); };
  const A = cuts(a0, a1, step, holes.flatMap(h => [h[0], h[1]])), Y = cuts(y0, y1, ystep, holes.flatMap(h => [h[2], h[3]]));
  const pos = [], uv = [], col = [], idx = [], C = new THREE.Color();
  for (const y of Y) for (const a of A) { pos.push(axis === 'x' ? a : c, y, axis === 'x' ? c : a); uv.push(a / tile, y / tile); C.setRGB(1, 1, 1); if (colour) colour(a, y, C); col.push(C.r, C.g, C.b); }
  const n = A.length, flip = (axis === 'x') === (d > 0);
  for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const am = (A[i] + A[i + 1]) / 2, ym = (Y[j] + Y[j + 1]) / 2; if (holes.some(h => am > h[0] && am < h[1] && ym > h[2] && ym < h[3])) continue;
    const p = j * n + i, q = p + n; if (flip) idx.push(p, p + 1, q, p + 1, q + 1, q); else idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.planar = { axis, tile };      // (how it's mapped: the garden's stretch maps it again where it moved)
  const m = new THREE.Mesh(g, mat); k.scene.add(m); (k.texMeshes = k.texMeshes || []).push(m);
  return m;
}
// the colour of weathered render at (a, y): mottled, rain streaks down from `top` under each [a, len, w], green algae
// round each downpipe shoe (shoes: a), splash-back dirt over the plinth, dirty runs under sill ends (sills: [a, y])
export function weathering({ streaks = [], top = 2.4, shoes = [], sills = [], plinth = 0.25, seed = 1 } = {}) {
  const G = new THREE.Color(0.62, 0.7, 0.5), D = new THREE.Color(0.55, 0.53, 0.48);
  return (a, y, c) => {
    const n = noise2(a * 2.3 + seed, y * 2.3), n2 = noise2(a * 9 + seed * 3, y * 9);
    c.multiplyScalar(0.94 + n * 0.1);
    for (const [sa, len, w] of streaks) { const dx = Math.abs(a - sa) / (w / 2 * (0.75 + 0.5 * noise2(y * 5 + sa * 3, sa))), t = (y - (top - len)) / len;
      if (dx < 1 && t > 0 && y < top) c.lerp(D, 0.55 * (1 - dx * dx) * Math.pow(Math.min(1, t), 0.6)); }
    for (const [sa, sy] of sills) { const dx = Math.abs(a - sa) / (0.035 * (0.7 + n2 * 0.6)), t = (y - (sy - 0.55)) / 0.55;
      if (dx < 1 && t > 0 && y < sy) c.lerp(D, 0.5 * (1 - dx) * t); }
    for (const sa of shoes) { const f = 1 - Math.hypot((a - sa) / 0.4, (y - plinth * 0.5) / 0.55) - (n2 - 0.5) * 0.3; if (f > 0) c.lerp(G, Math.min(0.6, f * 0.9)); }
    if (y > plinth - 0.01 && y < plinth + 0.3) c.multiplyScalar(1 - 0.12 * (1 - (y - plinth) / 0.3) * (0.6 + n2 * 0.6));
    if (y < plinth) { c.multiplyScalar(0.86 + y / plinth * 0.12); if (n2 > 0.66) c.lerp(G, (n2 - 0.66) * 1.6); }
  };
}

// ---------------------------------------------------------------------------------------------------- fences (batch 2)
// a place on a run: axis 'x' runs along x at z = c, 'z' along z at x = c; `off` is across it (+z or +x), and a box's
// local x lies along the run
const runAt = (axis, c, a, y, off) => axis === 'x' ? [a, y, c + off] : [c + off, y, a];
const runRy = (axis) => axis === 'x' ? 0 : Math.PI / 2;
const along = (axis, p) => axis === 'x' ? p.x : p.z;
// a weathered timber post (0.1 square): checks in the grain, a darker foot where the wet gets in, the pyramid cap
export function timberPost(k, axis, c, a, { h = 1.95, col = 0x4a2e1a, seed = 0, side = 1, cap = true } = {}) {
  const ry = runRy(axis);
  k.parts.push(sp(bev(0.1, h, 0.1, 0.006), col, WOOD, runAt(axis, c, a, h / 2, 0), [0, ry, 0], { gloss: 0.12 }));
  recolour(k, (p, cl) => { const n = noise2(p.y * 3 + seed, seed * 0.7); cl.multiplyScalar(0.84 + n * 0.22 + (p.y < 0.25 ? -0.14 * (1 - p.y / 0.25) : 0)); });
  { const s = (seed * 7) % 5;      // (a check, the split down a post as it dries, on the garden face)
    k.parts.push(sp(new THREE.BoxGeometry(0.003, 0.35 + s * 0.08, 0.002), shade(col, 0.45), WOOD, runAt(axis, c, a + (s - 2) * 0.01, 0.6 + s * 0.17, side * 0.0505), [0, runRy(axis), 0], { gloss: 0.05 })); }
  if (!cap) return;
  k.parts.push(sp(bev(0.13, 0.02, 0.13, 0.005), col, WOOD, runAt(axis, c, a, h + 0.01, 0), [0, 0, 0], { gloss: 0.2 }));
  k.parts.push(sp(new THREE.ConeGeometry(0.094, 0.05, 4, 1).rotateY(Math.PI / 4), col, WOOD, runAt(axis, c, a, h + 0.045, 0), [0, 0, 0], { gloss: 0.2 }));
}
// a slotted concrete post (the kind the panels drop into): two cheeks either side of the slot and the web between,
// a weathered top, lichen up there and a rust run where the reinforcing shows; a trellis drops in above the panel
export function concretePost(k, axis, c, a, { h = 2.35, col = 0x8c8c84, seed = 0, side = 1 } = {}) {
  const ry = runRy(axis), lich = new THREE.Color(0x9a9a5a), rec = () => recolour(k, (p, cl) => { const n = noise2(p.y * 4 + seed, along(axis, p) * 9 + seed);
    cl.multiplyScalar(0.86 + n * 0.2); if (p.y > h - 0.25 && n > 0.55) cl.lerp(lich, (n - 0.55) * 1.4); if (p.y < 0.2) cl.multiplyScalar(0.85 + p.y * 0.6); });
  for (const s of [-1, 1]) { k.parts.push(sp(bev(0.1, h, 0.0275, 0.004), col, STONE, runAt(axis, c, a, h / 2, s * 0.03625), [0, ry, 0], { gloss: 0.06 })); rec(); }
  k.parts.push(sp(new THREE.BoxGeometry(0.044, h, 0.045), shade(col, 0.82), STONE, runAt(axis, c, a, h / 2, 0), [0, ry, 0], { gloss: 0.05 })); rec();
  k.parts.push(sp(new THREE.CylinderGeometry(0.035, 0.0705, 0.035, 4, 1).rotateY(Math.PI / 4), col, STONE, runAt(axis, c, a, h + 0.0175, 0), [0, ry, 0], { gloss: 0.06 })); rec();   // (the weathered top)
  k.parts.push(sp(new THREE.BoxGeometry(0.012, 0.16, 0.002), 0x8a5a3a, STONE, runAt(axis, c, a + 0.015, h - 0.4, side * 0.0505), [0, ry, 0], { gloss: 0.05 }));      // (a rust run)
}
const EDGE = { t: 0.05, l: 0.05, c: 0.022, w: 0 };      // (how far a panel stops short of a post: a slotted one takes it in; 'w' a wall)
// closeboard panels between the posts: feather-edge boards (each lapped over the next), the rails behind them on the
// garden side, the capping and its counter batten on top, the concrete gravel board at the foot. posts =
// [[a, kind], ...] in order along the run (kind 't' timber, 'l' a low timber one, 'c' slotted concrete, 'w' a wall
// it stops at); side: the garden's way across
export function fencePanels(k, axis, c, posts, { side = 1, gravel = true, top = 1.8, col = 0x6e4a2c, seed = 1 } = {}) {
  const ry = runRy(axis), dir = side, TILT = 0.09, W = 0.1, T = 0.014, PITCH = 0.084;
  let sd = seed * 977 + 13; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const foot = gravel ? 0.15 : 0.04, grey = new THREE.Color(0x8a8278), algae = new THREE.Color(0x4a5a2a), wet = new THREE.Color(0x3a2618);
  for (let i = 0; i + 1 < posts.length; i++) {
    const [pa, ka] = posts[i], [pb, kb] = posts[i + 1], lo = pa + EDGE[ka], hi = pb - EDGE[kb];
    const rlo = pa + (ka === 'w' ? 0 : 0.05), rhi = pb - (kb === 'w' ? 0 : 0.05), L = hi - lo; if (L < 0.2) continue;
    // the gravel board: concrete, between the posts (in the slots of concrete ones)
    if (gravel) { k.parts.push(sp(bev(L - 0.004, 0.15, 0.04, 0.006), 0x9e9a90, STONE, runAt(axis, c, (lo + hi) / 2, 0.075, 0), [0, ry, 0], { gloss: 0.08 }));
      recolour(k, (p, cl) => { const n = noise2(along(axis, p) * 2 + seed, p.y * 6); cl.multiplyScalar(0.84 + n * 0.22); if (p.y < 0.05 + n * 0.05) cl.lerp(algae, 0.35); }); }
    // the boards (each a slightly different brown; some gone silver; green and dark at the foot where the rain splashes)
    const n = Math.max(2, Math.round((L - W) / PITCH) + 1), step = (L - W) / (n - 1);
    for (let j = 0; j < n; j++) { const a = lo + W / 2 + j * step, bh = top - foot - 0.02 - r() * 0.012, base = new THREE.Color(col).multiplyScalar(0.86 + r() * 0.26), g = r() < 0.12 ? 0.18 + r() * 0.22 : 0;
      if (g) base.lerp(grey, g);
      k.parts.push(sp(new THREE.BoxGeometry(W - 0.003, bh, T), base.getHex(), WOOD, runAt(axis, c, a, foot + bh / 2, -dir * 0.004), [0, ry + TILT, 0], { gloss: 0.08, grain: UP }));
      recolour(k, (p, cl) => { if (p.y < foot + 0.3) cl.lerp(p.y < foot + 0.12 ? algae : wet, (1 - (p.y - foot) / 0.3) * 0.45); else if (p.y > top - 0.12) cl.multiplyScalar(0.9); }); }
    // the rails on the garden side (bottom, middle, top) and the panel's end battens
    for (const y of [0.42, 1.0, top - 0.24]) k.parts.push(sp(bev(rhi - rlo, 0.07, 0.022, 0.004), shade(col, 0.92), WOOD, runAt(axis, c, (rlo + rhi) / 2, y, dir * 0.0185), [0, ry, 0], { gloss: 0.1 }));
    // nails through the rails (every other board, the heads gone rusty)
    for (const y of [0.42, 1.0, top - 0.24]) for (let j = 1; j < n - 1; j += 2) k.parts.push(sp(new THREE.CylinderGeometry(0.0035, 0.0035, 0.002, 6).rotateX(Math.PI / 2), 0x5a4a3a, METAL, runAt(axis, c, lo + W / 2 + j * step, y + 0.015, dir * 0.0305), [0, ry, 0], { gloss: 0.2 }));
    // the capping on top, with the counter batten under its nose on the neighbours' side
    k.parts.push(sp(bev(rhi - rlo, 0.022, 0.085, 0.005), shade(col, 0.8), WOOD, runAt(axis, c, (rlo + rhi) / 2, top + 0.011, 0), [0, ry, 0], { gloss: 0.1 }));
    recolour(k, (p, cl) => { const q = noise2(along(axis, p) * 3 + seed, 1.7); if (q > 0.6) cl.lerp(algae, (q - 0.6) * 1.2); });
    k.parts.push(sp(new THREE.BoxGeometry(rhi - rlo, 0.045, 0.016), shade(col, 0.85), WOOD, runAt(axis, c, (rlo + rhi) / 2, top - 0.0225, -dir * 0.0195), [0, ry, 0], { gloss: 0.08 }));
  }
}
// a timber trellis panel: a frame (rails and stiles) and square laths through it, the uprights on one face and the
// cross laths on the other, the stain gone patchy (axis/c as fencePanels, a0..a1 along it, y0..y1)
export function trellisPanel(k, axis, c, a0, a1, y0, y1, { step = 0.15, col = 0x8a6a48, seed = 2, frame = 0.035 } = {}) {
  const ry = runRy(axis), L = a1 - a0, H = y1 - y0, m = (a0 + a1) / 2, F2 = frame;
  const tint = () => recolour(k, (p, cl) => { const n = noise2(along(axis, p) * 4 + seed, p.y * 4); cl.multiplyScalar(0.82 + n * 0.3); });
  for (const y of [y0 + F2 / 2, y1 - F2 / 2]) { k.parts.push(sp(bev(L, F2, 0.03, 0.004), col, WOOD, runAt(axis, c, m, y, 0), [0, ry, 0], { gloss: 0.1 })); tint(); }
  for (const a of [a0 + F2 / 2, a1 - F2 / 2]) { k.parts.push(sp(bev(F2, H - 2 * F2, 0.03, 0.004), col, WOOD, runAt(axis, c, a, (y0 + y1) / 2, 0), [0, ry, 0], { gloss: 0.1 })); tint(); }
  const nu = Math.max(1, Math.round((L - 2 * F2) / step)), su = (L - 2 * F2) / nu, nv = Math.max(1, Math.round((H - 2 * F2) / step)), sv = (H - 2 * F2) / nv;
  for (let i = 1; i < nu; i++) { k.parts.push(sp(new THREE.BoxGeometry(0.022, H - 2 * F2, 0.008), shade(col, 1.04), WOOD, runAt(axis, c, a0 + F2 + i * su, (y0 + y1) / 2, 0.006), [0, ry, 0], { gloss: 0.08, grain: UP })); tint(); }
  for (let i = 1; i < nv; i++) { k.parts.push(sp(new THREE.BoxGeometry(L - 2 * F2, 0.022, 0.008), shade(col, 0.98), WOOD, runAt(axis, c, m, y0 + F2 + i * sv, -0.006), [0, ry, 0], { gloss: 0.08 })); tint(); }
}

// ---------------------------------------------------------------------------------------------------- iron and hangings
// a curve in the plane x = x (points [z, y]) as a round iron bar
const bar = (x, pts, r, seg = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([z, y]) => V3(x, y, z))), seg, r, 5, false);
const spiral = (cz, cy, r0, r1, a0, a1, n = 14) => { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, r = r0 + (r1 - r0) * t; out.push([cz + Math.cos(a) * r, cy + Math.sin(a) * r]); } return out; };
// a wrought-iron scroll bracket on a post face at x0 (it reaches along +z from z0, the arm's top at y): the wall plate
// with two screws, the flat-bar arm with its end curled down, the scroll under it, an S-hook at each of `hooks`
export function scrollBracket(k, x0, y, z0, { reach = 0.5, col = 0x1a1a1a, hooks = [] } = {}) {
  const xm = x0 + 0.01, o = { gloss: 0.35 };
  k.parts.push(sp(new THREE.BoxGeometry(0.006, 0.26, 0.035), col, METAL, [x0 + 0.003, y - 0.12, z0], [0, 0, 0], o));          // (the plate)
  for (const sy of [y - 0.22, y - 0.03]) k.parts.push(sp(new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 8).rotateZ(Math.PI / 2), 0x3a3a38, METAL, [x0 + 0.0075, sy, z0], [0, 0, 0], o));
  k.parts.push(sp(new THREE.BoxGeometry(0.008, 0.025, reach + 0.0175), col, METAL, [xm, y - 0.0125, z0 + (reach - 0.0175) / 2], [0, 0, 0], o));      // (the arm)
  k.parts.push(sp(bar(xm, spiral(z0 + reach - 0.002, y - 0.04, 0.028, 0.008, Math.PI / 2 - 0.1, -Math.PI * 1.6), 0.005, 30), col, METAL, [0, 0, 0], [0, 0, 0], o));     // (the curl at its end)
  // the scroll: a tight curl by the plate opening out and sweeping up to meet the arm
  const sc = spiral(z0 + 0.075, y - 0.16, 0.012, 0.055, Math.PI * 2.6, Math.PI * 0.9, 16);
  k.parts.push(sp(bar(xm, [...sc, [z0 + 0.06, y - 0.2], [z0 + 0.025, y - 0.2]], 0.0055, 40), col, METAL, [0, 0, 0], [0, 0, 0], o));
  k.parts.push(sp(bar(xm, [[z0 + 0.11, y - 0.15], [z0 + 0.19, y - 0.11], [z0 + 0.27, y - 0.06], [z0 + 0.32, y - 0.031]], 0.0055, 20), col, METAL, [0, 0, 0], [0, 0, 0], o));
  for (const h of hooks) { const z = z0 + h, top = y - 0.025;      // (an S-hook: from over the arm, down, and curled up to hold a ring)
    k.parts.push(sp(bar(xm, [[z + 0.006, top + 0.008], [z + 0.011, top - 0.006], [z + 0.007, top - 0.018], [z, top - 0.024], [z - 0.008, top - 0.032], [z - 0.009, top - 0.045], [z - 0.002, top - 0.052], [z + 0.007, top - 0.047]], 0.0022, 20), 0x2a2a28, METAL, [0, 0, 0], [0, 0, 0], o)); }
}
// a solar lantern hung on a ring (its top at y): the cap with the solar cell in it, four little posts round a frosted
// glass, the base
export function solarLantern(k, x, y, z, col = 0x2a2a2a) {
  const o = { gloss: 0.4 };
  k.parts.push(sp(new THREE.TorusGeometry(0.012, 0.0025, 5, 12), col, METAL, [x, y - 0.012, z], [0, Math.PI / 2, 0], o));
  k.parts.push(sp(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 6), col, METAL, [x, y - 0.049, z], [0, 0, 0], o));
  k.parts.push(sp(new THREE.CylinderGeometry(0.012, 0.072, 0.045, 12), col, PAINT, [x, y - 0.096, z], [0, 0, 0], o));            // (the cap)
  k.parts.push(sp(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 4).rotateY(Math.PI / 4), 0x1a2438, GLAZE, [x, y - 0.0745, z], [0, 0, 0.0], { gloss: 0.8 }));   // (the solar cell)
  k.parts.push(sp(new THREE.CylinderGeometry(0.075, 0.075, 0.008, 12), col, PAINT, [x, y - 0.122, z], [0, 0, 0], o));
  k.parts.push(sp(new THREE.CylinderGeometry(0.041, 0.038, 0.088, 12), 0xe8eef0, GLAZE, [x, y - 0.17, z], [0, 0, 0], { gloss: 0.5 }));   // (the frosted glass)
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; k.parts.push(sp(new THREE.BoxGeometry(0.006, 0.088, 0.006), col, METAL, [x + Math.cos(a) * 0.044, y - 0.17, z + Math.sin(a) * 0.044], [0, -a, 0], o)); }
  k.parts.push(sp(new THREE.CylinderGeometry(0.05, 0.046, 0.012, 12), col, PAINT, [x, y - 0.22, z], [0, 0, 0], o));
}
// a hanging basket's wire frame round its liner (rim at y, radius r): the rim ring, a lower ring, the ribs down to
// the bottom, three chains up to a ring on the hook (at `hook` [x, y, z])
export function basketFrame(k, x, y, z, r, hook, col = 0x2a2a28) {
  const o = { gloss: 0.4 }, R = r + 0.002;
  k.parts.push(sp(new THREE.TorusGeometry(R, 0.003, 4, 28).rotateX(Math.PI / 2), col, METAL, [x, y + 0.002, z], [0, 0, 0], o));
  k.parts.push(sp(new THREE.TorusGeometry(R * 0.72, 0.0022, 4, 24).rotateX(Math.PI / 2), col, METAL, [x, y - R * 0.69, z], [0, 0, 0], o));
  for (let i = 0; i < 6; i++) k.parts.push(sp(new THREE.TorusGeometry(R, 0.002, 4, 10, Math.PI / 2), col, METAL, [x, y, z], [0, i * Math.PI / 3, -Math.PI / 2], o));
  const ring = V3(hook[0], hook[1], hook[2]);
  k.parts.push(sp(new THREE.TorusGeometry(0.014, 0.0028, 5, 12), col, METAL, [ring.x, ring.y, ring.z], [0, Math.PI / 2, 0], o));
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.3, p = V3(x + Math.cos(a) * R, y + 0.002, z + Math.sin(a) * R), q = ring.clone().add(V3(0, -0.012, 0)), d = q.clone().sub(p), L = d.length(), n = Math.ceil(L / 0.022);
    for (let j = 0; j < n; j++) { const c = p.clone().addScaledVector(d, (j + 0.5) / n), g = new THREE.TorusGeometry(0.008, 0.0015, 4, 8).scale(1, 1.6, 1);
      if (j % 2) g.rotateY(Math.PI / 2);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())).translate(c.x - x, c.y - y, c.z - z);
      k.parts.push(sp(g, col, METAL, [x, y, z], [0, 0, 0], o)); } }
}

// ---------------------------------------------------------------------------------------------------- the patio, the beds, the butterflies (batch 3)
const grid = (w, d, cell) => new THREE.PlaneGeometry(w, d, Math.max(1, Math.round(w / cell)), Math.max(1, Math.round(d / cell))).rotateX(-Math.PI / 2);
// old poured concrete in bays (along x or z), its top at y: each bay a fine grid so its colour carries the wear (the
// mottle, the tamp lines, damp along the house, algae by the lawn, stains: [x, z, r, colour, ring?]), dark expansion
// joints between the bays with weeds in them, hairline cracks (polylines [[x, z], ...])
export function concreteBays(k, x0, z0, x1, z1, { y = 0.006, bay = 2.2, axis = 'x', col = 0xa4a49e, house = null, lawn = null, stains = [], cracks = [], seed = 3, weeds = 10, avoid = [] } = {}) {
  const A0 = axis === 'x' ? x0 : z0, long = axis === 'x' ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(long / bay)), L = long / n, J = 0.012;
  let sd = seed * 131 + 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const base = new THREE.Color(col), damp = new THREE.Color(0x6a6a62), algae = new THREE.Color(0x5a6a3a), C = new THREE.Color();
  const dist = (spec, p) => Math.abs((spec[0] === 'z' ? p.z : p.x) - spec[1]);
  for (let i = 0; i < n; i++) {
    const a0 = A0 + i * L + (i ? J / 2 : 0), a1 = A0 + (i + 1) * L - (i < n - 1 ? J / 2 : 0);
    const bx0 = axis === 'x' ? a0 : x0, bx1 = axis === 'x' ? a1 : x1, bz0 = axis === 'x' ? z0 : a0, bz1 = axis === 'x' ? z1 : a1, ph = r() * 10, tone = 0.95 + r() * 0.1;
    k.parts.push(sp(grid(bx1 - bx0, bz1 - bz0, 0.07), col, STONE, [(bx0 + bx1) / 2, y, (bz0 + bz1) / 2], [0, 0, 0], { gloss: 0.06 }));
    recolour(k, (p, c) => {
      const n1 = noise2(p.x * 1.3 + ph, p.z * 1.3), n2 = noise2(p.x * 6 + 3, p.z * 6 + ph), across = axis === 'x' ? p.z : p.x;
      c.copy(base).multiplyScalar(tone * (0.86 + n1 * 0.16 + n2 * 0.08 + Math.sin(across * 70 + n1 * 3) * 0.015));      // (the mottle and the tamp lines)
      if (house) { const d = dist(house, p); if (d < 0.4) c.lerp(damp, (1 - d / 0.4) * 0.35 * (0.6 + n2 * 0.6)); }
      if (lawn) { const d = dist(lawn, p); if (d < 0.3) c.lerp(algae, Math.min(1, (1 - d / 0.3) * 0.5 * n1 * 1.4)); }
      for (const [sx, sz, sr, scol, ring] of stains) { const d = Math.hypot(p.x - sx, p.z - sz), f = ring ? Math.max(0, 1 - Math.abs(d - sr) / 0.03) : Math.max(0, 1 - d / sr);
        if (f > 0) c.lerp(C.set(scol), Math.min(1, f * 1.3) * (0.45 + n2 * 0.5)); }
    });
  }
  for (let i = 1; i < n; i++) { const a = A0 + i * L;      // (the joints: bitumen strips, a touch sunk)
    k.parts.push(sp(new THREE.BoxGeometry(axis === 'x' ? J : x1 - x0, 0.006, axis === 'x' ? z1 - z0 : J), 0x55504a, STONE, axis === 'x' ? [a, y - 0.004, (z0 + z1) / 2] : [(x0 + x1) / 2, y - 0.004, a], [0, 0, 0], { gloss: 0.05 })); }
  for (const pts of cracks) for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az);
    k.parts.push(sp(new THREE.BoxGeometry(len + 0.003, 0.002, 0.0035), 0x3a3832, STONE, [(ax + bx) / 2, y, (az + bz) / 2], [0, -Math.atan2(bz - az, bx - ax), 0], { gloss: 0.03 })); }
  // weeds: little tufts of grass and a dandelion rosette in the joints and along the edges
  for (let w = 0; w < weeds; w++) { const j = 1 + Math.floor(r() * Math.max(1, n - 1)), t = r(), a = n > 1 ? A0 + j * L : A0 + t * long, b = (axis === 'x' ? z0 : x0) + 0.05 + t * ((axis === 'x' ? z1 - z0 : x1 - x0) - 0.1);
    const wx = axis === 'x' ? a : b, wz = axis === 'x' ? b : a; if (avoid.some(([ax, az, ar]) => Math.hypot(wx - ax, wz - az) < ar)) continue;
    if (w % 3 === 2) { for (let q = 0; q < 6; q++) { const ang = q * 1.05 + r() * 0.3; k.parts.push(sp(new THREE.SphereGeometry(0.026, 6, 3), 0x5a9a3a, FABRIC, [wx + Math.cos(ang) * 0.024, y + 0.002 + q * 0.0004, wz + Math.sin(ang) * 0.024], [0, -ang, 0.06], { gloss: 0.15, scl: [1, 0.08, 0.32] })); } continue; }
    for (let q = 0; q < 5; q++) { const h = 0.035 + r() * 0.05, ang = r() * 6.28, lean = 0.15 + r() * 0.35;
      k.parts.push(sp(new THREE.ConeGeometry(0.0035, h, 3), [0x4a8a34, 0x5a9a3a, 0x6aa040][q % 3], FABRIC, [wx + Math.cos(ang) * (0.004 + h * 0.5 * Math.sin(lean)), y - 0.002 + h / 2 * Math.cos(lean), wz + Math.sin(ang) * (0.004 + h * 0.5 * Math.sin(lean))], [Math.sin(ang) * lean, 0, -Math.cos(ang) * lean], { gloss: 0.15 })); } }
}
// a planted bed's soil (on top of the bed's soil box, its top at y): crumbs and clods, bark chips, a few flints, and
// timber edging boards along the open sides (edges: any of 'x0', 'x1', 'z0', 'z1')
export function soilTop(k, x0, z0, x1, z1, { y = 0.06, seed = 5, edges = [], chips = 30, clods = 24 } = {}) {
  let sd = seed * 211 + 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const W = x1 - x0, D = z1 - z0, at = () => [x0 + 0.04 + r() * (W - 0.08), z0 + 0.04 + r() * (D - 0.08)];
  for (let i = 0; i < clods; i++) { const [x, z] = at(), s = 0.012 + r() * 0.02; k.parts.push(sp(new THREE.IcosahedronGeometry(s, 0), [0x3a2618, 0x4a3020, 0x2e1e12][i % 3], STONE, [x, y + s * 0.25, z], [r() * 3, r() * 3, 0], { gloss: 0.04, scl: [1, 0.55, 1] })); }
  for (let i = 0; i < chips; i++) { const [x, z] = at(); k.parts.push(sp(new THREE.BoxGeometry(0.03 + r() * 0.03, 0.004, 0.012 + r() * 0.012), [0x7a4a2a, 0x8a5a32, 0x6a3e22][i % 3], WOOD, [x, y + 0.002, z], [0, r() * 6.28, (r() - 0.5) * 0.2], { gloss: 0.08 })); }
  for (let i = 0; i < 5; i++) { const [x, z] = at(), s = 0.015 + r() * 0.015; k.parts.push(sp(new THREE.DodecahedronGeometry(s, 0), [0xb8b0a0, 0x8a8478, 0xd0c8b8][i % 3], STONE, [x, y + s * 0.3, z], [r() * 3, r() * 3, r() * 3], { gloss: 0.2, scl: [1.2, 0.6, 1] })); }
  for (const e of edges) { const alongX = e[0] === 'z', len = alongX ? W : D, c = { x0, x1, z0, z1 }[e], out = (e[1] === '0' ? -1 : 1) * 0.0125;
    k.parts.push(sp(bev(len + (alongX ? 0.05 : 0), 0.1, 0.025, 0.004), 0x6a5a3a, WOOD, alongX ? [(x0 + x1) / 2, 0.05, c + out] : [c + out, 0.05, (z0 + z1) / 2], [0, alongX ? 0 : Math.PI / 2, 0], { gloss: 0.08 }));
    recolour(k, (p, cl) => { const q = noise2(p.x * 3 + p.z * 3, p.y * 10); cl.multiplyScalar(0.82 + q * 0.3); if (p.y < 0.03) cl.lerp(new THREE.Color(0x3a3a22), 0.3); }); }
}
// a garden flower, rooted at (x, 0..ground) up to h: the stem with two leaves, then by kind a daisy (white or coloured
// petals round a yellow eye), a tulip cup, or a geranium's ball of florets; c the flower's colour
export function flower(k, x, z, h, c, { ground = 0.06, kind = 0, size = 0.045, seed = 0 } = {}) {
  const lean = ((seed * 37) % 7 - 3) * 0.02;
  k.parts.push(sp(new THREE.CylinderGeometry(0.0035, 0.005, h - ground, 5), 0x3f7a2e, FABRIC, [x + lean * (h - ground) / 2, (h + ground) / 2, z], [0, 0, -lean], { gloss: 0.2 }));
  for (const s of [-1, 1]) k.parts.push(sp(new THREE.SphereGeometry(0.02, 6, 3), 0x3f8a2e, FABRIC, [x + s * 0.016 + lean * 0.3, ground + (h - ground) * (s > 0 ? 0.3 : 0.45), z], [0, s * 0.7 + seed, s * 0.5], { gloss: 0.25, scl: [1.6, 0.18, 0.55] }));
  const tx = x + lean * (h - ground), ty = h;
  if (kind === 0) {      // a daisy: petals round the eye, the head tipped to the light
    const n = 9; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + seed; k.parts.push(sp(new THREE.SphereGeometry(size * 0.5, 6, 3), c, FABRIC, [tx + Math.cos(a) * size * 0.55, ty + 0.004, z + Math.sin(a) * size * 0.55], [0, -a, 0.12], { gloss: 0.2, scl: [1, 0.12, 0.38] })); }
    k.parts.push(sp(new THREE.SphereGeometry(size * 0.3, 8, 5), 0xf0c020, FABRIC, [tx, ty + 0.008, z], [0, 0, 0], { gloss: 0.2, scl: [1, 0.55, 1] }));
  } else if (kind === 1) {      // a tulip: a cup of six petals
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + seed, rr = i % 2 ? 0.55 : 0.45; k.parts.push(sp(new THREE.SphereGeometry(size * 0.55, 8, 6, 0, Math.PI), c, FABRIC, [tx + Math.cos(a) * size * 0.25 * rr, ty + size * 0.55, z + Math.sin(a) * size * 0.25 * rr], [0, -a - Math.PI / 2, 0.15], { gloss: 0.35, scl: [0.6, 1.3, 0.35] })); }
  } else {      // a geranium: a ball of five-petalled florets
    for (let i = 0; i < 9; i++) { const u = i / 9 * 6.283 + seed, v = (i % 3) * 0.45 + 0.3, px = Math.cos(u) * Math.sin(v), py = Math.cos(v), pz = Math.sin(u) * Math.sin(v);
      k.parts.push(sp(new THREE.SphereGeometry(size * 0.3, 5, 3), c, FABRIC, [tx + px * size * 0.55, ty + size * 0.45 + py * size * 0.5, z + pz * size * 0.55], [u, 0, v], { gloss: 0.2, scl: [1, 0.45, 1] })); }
    k.parts.push(sp(new THREE.SphereGeometry(size * 0.55, 6, 4), shade(c, 0.6), FABRIC, [tx, ty + size * 0.4, z], [0, 0, 0], { gloss: 0.15 }));
  }
}
// the butterflies' wings: one picture with four kinds painted on it (cabbage white, brimstone, comma, common blue),
// each wing a fore- and hind-wing outline cut to fit (so a butterfly is still two flapping wings: two draws), the
// body merged into one wing along the hinge (it turns about its own length as the wing flaps, so it looks still)
let _wingTex = null;
export function wingTex() {
  if (_wingTex && !canvasGone(_wingTex)) return _wingTex;
  const S = 128, cv = document.createElement('canvas'); cv.width = S * 4; cv.height = S; const g = cv.getContext('2d');
  const kinds = [['#f4f2ea', '#2a2a2a', 'white'], ['#e8e04a', '#c8a020', 'brim'], ['#d8782a', '#3a1a0a', 'comma'], ['#7aa4f0', '#f0f0f0', 'blue']];
  kinds.forEach(([bg, mk, name], i) => { const ox = i * S;
    g.fillStyle = bg; g.fillRect(ox, 0, S, S);
    const grd = g.createLinearGradient(ox, 0, ox + S, 0); grd.addColorStop(0, 'rgba(0,0,0,0.25)'); grd.addColorStop(0.35, 'rgba(0,0,0,0)'); g.fillStyle = grd; g.fillRect(ox, 0, S, S);
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1.2; for (let v = 0; v < 6; v++) { g.beginPath(); g.moveTo(ox + 4, S * 0.5); g.lineTo(ox + S * (0.4 + v * 0.11), S * (0.08 + v * 0.17)); g.stroke(); }
    g.fillStyle = mk;
    if (name === 'white') { g.fillRect(ox + S * 0.78, 0, S * 0.22, S * 0.2); g.beginPath(); g.arc(ox + S * 0.6, S * 0.32, S * 0.06, 0, 6.3); g.fill(); g.beginPath(); g.arc(ox + S * 0.62, S * 0.7, S * 0.05, 0, 6.3); g.fill(); }
    if (name === 'brim') { g.beginPath(); g.arc(ox + S * 0.55, S * 0.3, S * 0.035, 0, 6.3); g.fill(); g.beginPath(); g.arc(ox + S * 0.5, S * 0.72, S * 0.04, 0, 6.3); g.fill(); }
    if (name === 'comma') { for (const [u, v, rr] of [[0.45, 0.22, 0.06], [0.62, 0.3, 0.05], [0.38, 0.4, 0.05], [0.55, 0.68, 0.05], [0.4, 0.8, 0.045]]) { g.beginPath(); g.arc(ox + S * u, S * v, S * rr, 0, 6.3); g.fill(); }
      g.fillStyle = '#5a2a10'; g.fillRect(ox + S * 0.9, 0, S * 0.1, S); }
    if (name === 'blue') { g.fillStyle = '#3a3a4a'; g.fillRect(ox + S * 0.93, 0, S * 0.07, S); g.fillStyle = '#f8f8f8'; g.fillRect(ox + S * 0.97, 0, S * 0.03, S); }
  });
  _wingTex = new THREE.CanvasTexture(cv); _wingTex.colorSpace = THREE.SRGBColorSpace; return _wingTex;
}
// one wing (fore and hind) in the xy plane, hinged on the y axis and out along +x, mapped onto kind's quarter of
// wingTex; body: also the body, antennae and all, along the hinge
export function wingGeo(kind, body = false) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0.004); sh.bezierCurveTo(0.012, 0.03, 0.04, 0.032, 0.048, 0.022); sh.bezierCurveTo(0.05, 0.012, 0.03, 0.004, 0.02, 0.0);
  sh.bezierCurveTo(0.036, -0.006, 0.04, -0.022, 0.028, -0.028); sh.bezierCurveTo(0.016, -0.03, 0.004, -0.018, 0, -0.012); sh.lineTo(0, 0.004);
  const g = new THREE.ShapeGeometry(sh, 6), pa = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pa.count; i++) uv.setXY(i, (kind + Math.min(1, pa.getX(i) / 0.05)) / 4, (pa.getY(i) + 0.03) / 0.064);
  if (!body) return g;
  const parts = [g, new THREE.CylinderGeometry(0.0028, 0.002, 0.03, 6).translate(0, -0.008, 0), new THREE.SphereGeometry(0.0034, 6, 4).translate(0, 0.009, 0)];
  for (const s of [-1, 1]) parts.push(rodG([0, 0.011, 0], [s * 0.006, 0.026, 0.002], 0.0006, 3));
  for (const p of parts) { if (!p.attributes.uv) continue; const u = p.attributes.uv; if (p !== g) for (let i = 0; i < u.count; i++) u.setXY(i, (kind + 0.02) / 4, 0.5); }
  for (const p of parts) if (p.index) { const q = p.toNonIndexed(); parts[parts.indexOf(p)] = q; }
  return mergeAll(parts);
}
const mergeAll = (list) => together(list, () => mergedUp(list));      // (standin.js)
function mergedUp(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of list) { const p = g.attributes.position, nn = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.set([p.getX(i), p.getY(i), p.getZ(i)], (o + i) * 3); nor.set([nn.getX(i), nn.getY(i), nn.getZ(i)], (o + i) * 3); uv.set(u ? [u.getX(i), u.getY(i)] : [0, 0], (o + i) * 2); }
    o += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

// ---------------------------------------------------------------------------------------------------- the neighbours' houses
// a window on a house's +z face (its centre x, y; the face at zf): white uPVC frame and mullion, a top opener, the
// glass with the sky in its top half and the curtains (or a blind) seen through it, a sill
function farWindow(k, x, y, zf, w, ht, { frame = 0xf0f0ea, curtain = 0x8a3a3a, blind = false, seed = 0 } = {}) {
  const o = { gloss: 0.35 }, fd = 0.05, b = 0.055, sky = new THREE.Color(0x9ab4c8), dark = new THREE.Color(0x26323c), cur = new THREE.Color(curtain), bl = new THREE.Color(0xe8dcc0);
  k.parts.push(sp(new THREE.BoxGeometry(w - 2 * b, ht - 2 * b, 0.004, 8, 6, 1), 0x34485a, GLAZE, [x, y, zf + 0.012], [0, 0, 0], { gloss: 0.8 }));
  recolour(k, (p, c) => { const u = (p.x - x) / (w / 2 - b), v = (p.y - y) / (ht / 2 - b), cw = 0.32 + ((seed * 13) % 5) * 0.04;
    c.copy(dark).lerp(sky, Math.max(0, v) * 0.55);
    if (blind) { if (v > 0.2) c.copy(bl).multiplyScalar(0.8 + 0.1 * Math.sin(p.y * 90)); }
    else if (Math.abs(u) > 1 - cw) c.copy(cur).multiplyScalar(0.75 + 0.25 * Math.sin(p.x * 60)); });
  for (const s of [-1, 1]) { k.parts.push(sp(bev(w, b, fd, 0.008), frame, PAINT, [x, y + s * (ht - b) / 2, zf + fd / 2], [0, 0, 0], o)); k.parts.push(sp(bev(b, ht - 2 * b, fd, 0.008), frame, PAINT, [x + s * (w - b) / 2, y, zf + fd / 2], [0, 0, 0], o)); }
  k.parts.push(sp(bev(0.045, ht - 2 * b, fd * 0.9, 0.006), frame, PAINT, [x, y, zf + fd * 0.45], [0, 0, 0], o));                     // (the mullion)
  k.parts.push(sp(bev(w - 2 * b, 0.04, fd * 0.9, 0.006), frame, PAINT, [x, y + ht * 0.22, zf + fd * 0.45], [0, 0, 0], o));        // (the opener's transom)
  k.parts.push(sp(bev(w + 0.12, 0.05, 0.13, 0.008), 0xd8d4c8, STONE, [x, y - ht / 2 - 0.025, zf + 0.055], [0, 0, 0], { gloss: 0.1 }));     // (the sill)
}
// a house over the fence (x, z its middle; w wide, h to the eaves, 5 deep, the back toward +z): walls with the
// weather in them, the gables, a tiled roof (courses, the ridge), fascia and soffit, the gutter and a downpipe, a
// chimney with its flashing and pots, windows, a TV aerial
export function farHouse(k, { x, z, w, h, c, rise = 1.6, seed = 0, curtain = 0x8a3a3a, blinds = [], aerialOn = false, roof = 0x4a3a3a }) {
  const D = 5, half = 2.75, ang = Math.atan2(rise, 2.5), sl = half / Math.cos(ang), zf = z + D / 2;
  k.parts.push(sp(new THREE.BoxGeometry(w, h, D, Math.ceil(w / 0.5), Math.ceil(h / 0.5), Math.ceil(D / 0.5)), c, STONE, [x, h / 2, z], [0, 0, 0], { gloss: 0.05 }));
  recolour(k, (p, cl) => { const n = noise2(p.x * 0.7 + seed, p.y * 0.9 + p.z * 0.3); cl.multiplyScalar(0.88 + n * 0.18); if (p.y < 0.45) cl.multiplyScalar(0.78 + p.y * 0.45); if (p.y > h - 0.5) cl.multiplyScalar(0.9 + (h - p.y) * 0.2); });
  const gs = new THREE.Shape([new THREE.Vector2(-2.5, 0), new THREE.Vector2(2.5, 0), new THREE.Vector2(0, rise)]);
  for (const sx of [-1, 1]) { k.parts.push(sp(new THREE.ShapeGeometry(gs), c, STONE, [x + sx * w / 2, h, z], [0, sx * Math.PI / 2, 0], { gloss: 0.05 })); recolour(k, (p, cl) => cl.multiplyScalar(0.9 + noise2(p.z + seed, p.y) * 0.15)); }
  // the roof: each slope a deck with courses of tiles across it, a few tiles darker; the ridge tiles along the top
  const yc = h + rise / 2 - 0.05;
  for (const sd of [-1, 1]) { const zc = z + sd * half / 2;
    k.parts.push(sp(new THREE.BoxGeometry(w + 0.3, 0.12, sl, 1, 1, 1).rotateX(sd * ang).translate(x, yc, zc), roof, STONE, [0, 0, 0], [0, 0, 0], { gloss: 0.08 }));
    for (let t = -sl / 2 + 0.14; t < sl / 2 - 0.05; t += 0.27) { k.parts.push(sp(new THREE.BoxGeometry(w + 0.3, 0.018, 0.035).translate(0, 0.065, t).rotateX(sd * ang).translate(x, yc, zc), shade(roof, 0.72), STONE, [0, 0, 0], [0, 0, 0], { gloss: 0.06 }));
      recolour(k, (p, cl) => cl.multiplyScalar(0.85 + noise2(p.x * 2 + seed, t * 5) * 0.3)); } }
  ridgeRun(k, [x - w / 2 - 0.135, h + rise + 0.02, z], [x + w / 2 + 0.135, h + rise + 0.02, z], { R: 0.12, L: 0.45, col: shade(roof, 1.15) });
  // the fascia and soffit along both eaves, the gutter and a downpipe on the back
  for (const sd of [-1, 1]) { k.parts.push(sp(new THREE.BoxGeometry(w + 0.292, 0.2, 0.025), 0xf0f0ea, PAINT, [x, h - 0.12, z + sd * (half + 0.0125)], [0, 0, 0], { gloss: 0.3 }));
    k.parts.push(sp(new THREE.BoxGeometry(w + 0.284, 0.02, 0.25), 0xe8e8e0, PAINT, [x, h - 0.21, z + sd * (D / 2 + 0.125)], [0, 0, 0], { gloss: 0.2 })); }
  gutterRun(k, 'x', zf, x - w / 2 - 0.15, x + w / 2 + 0.15, h - 0.03, 1, half - D / 2 + 0.025, [x + w / 2 - 0.45]);
  downpipeRun(k, 'x', zf, x + w / 2 - 0.45, h - 0.1, 1, half - D / 2 + 0.085, { gully: false });
  // the chimney stack: brick, a lead flashing where it meets the roof, the oversailing course, two pots
  { const cx = x + w * 0.25, top = h + rise + 0.6;
    k.parts.push(sp(new THREE.BoxGeometry(0.6, top - (h + rise * 0.4), 0.6, 2, 6, 2), 0x7a4030, STONE, [cx, (top + h + rise * 0.4) / 2, z], [0, 0, 0], { gloss: 0.05 }));
    recolour(k, (p, cl) => { cl.multiplyScalar(0.85 + noise2(p.y * 3, p.x * 3 + seed) * 0.2); if (p.y > top - 0.3) cl.lerp(new THREE.Color(0x2a2420), (p.y - top + 0.3) * 1.2); });
    k.parts.push(sp(bev(0.7, 0.08, 0.7, 0.01), 0x6a3828, STONE, [cx, top - 0.12, z], [0, 0, 0], { gloss: 0.05 }));
    k.parts.push(sp(bev(0.64, 0.05, 0.64, 0.01), 0x8a8880, STONE, [cx, top + 0.025, z], [0, 0, 0], { gloss: 0.05 }));
    for (const s of [-1, 1]) k.parts.push(sp(turned([[0.0, 0], [0.09, 0], [0.085, 0.05], [0.07, 0.28], [0.08, 0.3], [0.06, 0.3]], 10), 0xa05a38, GLAZE, [cx + s * 0.15, top + 0.05, z], [0, 0, 0], { gloss: 0.3 }));
    k.parts.push(sp(new THREE.BoxGeometry(0.66, 0.05, 0.66), 0x8a8a8a, METAL, [cx, h + rise * 0.4 + 0.33, z], [0, 0, 0], { gloss: 0.3 }));      // (the flashing)
    if (aerialOn) aerial(k, cx - 0.25, top + 0.05, z, 1.4, seed); }
  // the windows on the back: upstairs and down, the curtains different in each house
  for (let i = 0; i < Math.floor(w / 2.2); i++) for (const [j, yy] of [1.5, 3.6].entries()) farWindow(k, x - w / 2 + 1.2 + i * 2.2, yy, zf, 0.9, 1.0, { curtain, blind: blinds.includes(i * 2 + j), seed: seed + i * 3 + j });
}

// a conifer over the fences (x, z, scale s): a barked trunk with a root flare, then tiers of branches, each a cone
// with its rim cut into drooping sprays (the light catches the tips, the inside is dark), a leader at the top
export function conifer(k, x, z, s, seed = 0) {
  let sd = seed * 97 + 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  k.parts.push(sp(new THREE.CylinderGeometry(0.14 * s, 0.3 * s, 3.4 * s, 10, 6), 0x5a3a20, WOOD, [x, 1.7 * s, z], [0, 0, 0], { gloss: 0.05 }));
  recolour(k, (p, c) => { const n = noise2(Math.atan2(p.z - z, p.x - x) * 3, p.y * 4 + seed); c.multiplyScalar(0.7 + n * 0.45); if (p.y < 0.4 * s) c.multiplyScalar(0.8); });
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); k.parts.push(sp(new THREE.ConeGeometry(0.1 * s, 0.5 * s, 5), 0x4a3018, WOOD, [x + Math.cos(a) * 0.24 * s, 0.12 * s, z + Math.sin(a) * 0.24 * s], [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2], { gloss: 0.05 })); }   // (the root flare)
  const deep = new THREE.Color(0x1e3a1a), tip = new THREE.Color(0x5a8a3a);
  for (let i = 0; i < 7; i++) { const t = i / 6, y = (2.0 + t * 4.0) * s, R = (2.0 - t * 1.6) * s, H = (1.3 - t * 0.45) * s, SEG = 18, rot = r() * 6.28;
    const g = new THREE.ConeGeometry(R, H, SEG, 3), pa = g.attributes.position;
    for (let v = 0; v < pa.count; v++) { const px = pa.getX(v), py = pa.getY(v), pz = pa.getZ(v), rr = Math.hypot(px, pz); if (rr < 1e-4) continue;
      const seg = Math.round((Math.atan2(pz, px) + Math.PI) / (Math.PI * 2) * SEG), jag = seg % 2 ? 1.1 : 0.84, f = (H / 2 - py) / H;      // (f: 0 at the top, 1 at the rim)
      const k2 = 1 + (jag - 1) * f; pa.setX(v, px * k2); pa.setZ(v, pz * k2); if (seg % 2) pa.setY(v, py - f * f * 0.22 * s); }
    g.computeVertexNormals();
    k.parts.push(sp(g, 0x2e5a26, FABRIC, [x, y, z], [0, rot, 0], { gloss: 0.12 }));
    recolour(k, (p, c) => { const d = Math.hypot(p.x - x, p.z - z) / R, n = noise2(p.x * 2 + seed, p.z * 2 + i); c.copy(deep).lerp(tip, Math.min(1, d * 0.75 + n * 0.3 - (p.y < y - H * 0.45 ? 0.25 : 0))); });
  }
  k.parts.push(sp(new THREE.ConeGeometry(0.05 * s, 0.7 * s, 6), 0x4a7a32, FABRIC, [x, 6.6 * s, z], [0, 0, 0], { gloss: 0.12 }));      // (the leader)
}
