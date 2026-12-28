// Lewis's garden props, modelled properly (real proportions, rounded tubes, tyres with spokes, soil in the pots):
// every piece is a vertex-coloured part merged into the level's furniture (no new materials, no extra draws).
import * as THREE from './three.js'; import { whole } from './standin.js';
import { part } from '../geo.js';
import { sp, FABRIC } from './surface.js';
import { RoundedBoxGeometry } from './roundbox.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const P = (k, g, col, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => { k.parts.push(part(g, col, pos, rot, scl)); };
const shadeOf = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();
// a round tube from a to b
export function rod(k, a, b, r, col, seg = 8) {
  _a.set(...a); _b.set(...b); const d = _b.clone().sub(_a), L = d.length(); if (L < 1e-4) return;
  const g = new THREE.CylinderGeometry(r, r, L, seg); g.applyQuaternion(_q.setFromUnitVectors(_up, d.normalize())); g.translate((_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2);
  k.parts.push(part(g, col));
}
// a turned shape (profile [[radius, y], ...]) about a vertical axis
const lathe = (k, prof, col, pos, seg = 20, rot = [0, 0, 0], scl = [1, 1, 1]) => P(k, new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg), col, pos, rot, scl);
// turn a part's faces inside out (seen from inside: a tray's inner walls)
function inward(g) { const pa = g.attributes.position.array, na = g.attributes.normal.array;
  for (let i = 0; i < pa.length; i += 9) for (let j = 0; j < 3; j++) { let t = pa[i + 3 + j]; pa[i + 3 + j] = pa[i + 6 + j]; pa[i + 6 + j] = t; t = na[i + 3 + j]; na[i + 3 + j] = na[i + 6 + j]; na[i + 6 + j] = t; }
  for (let i = 0; i < na.length; i++) na[i] = -na[i]; return g; }
// a tyre on a hub with spokes, its axle along x
function wheel(k, x, y, z, R, w, { tyre = 0x1a1a1a, hub = 0x9a9ea4, spokes = 0 } = {}) {
  P(k, new THREE.TorusGeometry(R - w * 0.45, w * 0.5, 10, 24), tyre, [x, y, z], [0, Math.PI / 2, 0]);
  P(k, new THREE.CylinderGeometry(R * 0.62, R * 0.62, w * 0.6, 20), hub, [x, y, z], [0, 0, Math.PI / 2]);
  P(k, new THREE.CylinderGeometry(R * 0.18, R * 0.18, w * 1.1, 12), 0x5a5e64, [x, y, z], [0, 0, Math.PI / 2]);
  for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2; rod(k, [x, y, z], [x, y + Math.cos(a) * R * 0.6, z + Math.sin(a) * R * 0.6], 0.006, 0x7a7e84, 5); }
}

// the wheelbarrow: a green pressed-steel tray (sloped sides, a rolled rim) half full of earth, a pneumatic tyre on a
// spoked rim, tubular handles with black grips, a pair of legs. Wheel toward -z.
export function wheelbarrow(k, wx, wz) {
  const G = 0x2e7d32, T = 0x3a3e44, y0 = 0.42;
  { const o = new THREE.CylinderGeometry(0.5, 0.3, 0.3, 4, 1, true); o.rotateY(Math.PI / 4); o.scale(0.72, 1, 1.0); P(k, o, G, [wx, y0 + 0.15, wz - 0.05]);
    const i2 = inward(part(new THREE.CylinderGeometry(0.48, 0.285, 0.29, 4, 1, true).rotateY(Math.PI / 4).scale(0.72, 1, 1.0), 0x276b2a, [wx, y0 + 0.155, wz - 0.05])); k.parts.push(i2);
    P(k, new THREE.BoxGeometry(0.29, 0.02, 0.41), 0x276b2a, [wx, y0 + 0.01, wz - 0.05]);
    const rr = 0.5 * Math.SQRT1_2 + 0.01;   // the rolled rim round the top
    for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) rod(k, [wx + ax * rr * 0.72, y0 + 0.3, wz - 0.05 + az * rr], [wx + bx * rr * 0.72, y0 + 0.3, wz - 0.05 + bz * rr], 0.016, G, 8);
    P(k, new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x4a3424, [wx, y0 + 0.17, wz - 0.05], [0, 0, 0], [0.95, 0.35, 1.3]); }   // the earth in it
  // the wheel out front, in a fork
  const wz0 = wz - 0.62; wheel(k, wx, 0.19, wz0, 0.19, 0.09, { hub: 0xc8102e, spokes: 0 });
  for (const s of [-1, 1]) { rod(k, [wx + s * 0.07, 0.19, wz0], [wx + s * 0.16, y0 + 0.02, wz - 0.3], 0.013, T); }
  rod(k, [wx - 0.08, 0.19, wz0], [wx + 0.08, 0.19, wz0], 0.008, 0x8a8e94);
  // handles: under the tray from the wheel, out the back, with grips; legs down to feet
  for (const s of [-1, 1]) { const hx = wx + s * 0.25;
    rod(k, [wx + s * 0.16, y0 + 0.02, wz - 0.3], [hx, y0 - 0.02, wz + 0.3], 0.017, T); rod(k, [hx, y0 - 0.02, wz + 0.3], [wx + s * 0.29, 0.62, wz + 0.75], 0.017, T);
    rod(k, [wx + s * 0.29, 0.62, wz + 0.75], [wx + s * 0.3, 0.66, wz + 0.92], 0.024, 0x111111);
    rod(k, [hx, y0 - 0.02, wz + 0.22], [wx + s * 0.27, 0.02, wz + 0.28], 0.014, T); P(k, new THREE.BoxGeometry(0.05, 0.015, 0.1), T, [wx + s * 0.27, 0.008, wz + 0.29]); }
  rod(k, [wx - 0.24, y0 - 0.03, wz + 0.25], [wx + 0.24, y0 - 0.03, wz + 0.25], 0.012, T);
  // the fine bits: tread blocks round the tyre and its valve, bolt heads at the fork, ribbed grips, rust at the rim's corners
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; P(k, new THREE.BoxGeometry(0.07, 0.012, 0.018), 0x141414, [wx, 0.19 + Math.cos(a) * 0.196, wz0 + Math.sin(a) * 0.196], [a, 0, 0]); }
  P(k, new THREE.CylinderGeometry(0.004, 0.004, 0.025, 6), 0x2a2a2a, [wx + 0.027, 0.315, wz0], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) { P(k, new THREE.SphereGeometry(0.018, 8, 6), 0x5a5e64, [wx + s * 0.16, y0 + 0.02, wz - 0.3]);
    for (const t of [0.25, 0.5, 0.75]) P(k, new THREE.TorusGeometry(0.025, 0.003, 4, 14), 0x050505, [wx + s * (0.29 + 0.01 * t), 0.62 + 0.04 * t, wz + 0.75 + 0.17 * t], [-0.23, 0, 0]); }
  { const rr = 0.5 * Math.SQRT1_2 + 0.01; for (const [ax, az] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P(k, new THREE.SphereGeometry(0.019, 8, 6), 0x8a5a32, [wx + ax * rr * 0.72, y0 + 0.3, wz - 0.05 + az * rr], [0, 0, 0], [1, 0.8, 1]); }
  k.blockers.push({ x0: wx - 0.38, x1: wx + 0.38, z0: wz - 0.82, z1: wz + 0.95, y1: 0.75 });
}

// a petrol rotary mower: a rounded red deck, the engine with its black cowl and fuel cap, four wheels, a grass box at
// the back and a folded steel handle with a grip bar and the cable. Handle toward +z.
export function lawnmower(k, x, z) {
  const RED = 0xc62828;
  P(k, new RoundedBoxGeometry(0.46, 0.1, 0.5, 3, 0.04), RED, [x, 0.17, z - 0.05]);
  P(k, new THREE.CylinderGeometry(0.15, 0.17, 0.06, 18), RED, [x, 0.24, z - 0.08]);
  P(k, new RoundedBoxGeometry(0.2, 0.14, 0.18, 2, 0.04), 0x1e1e1e, [x, 0.33, z - 0.1]);                        // engine cowl
  P(k, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), 0xf0c000, [x + 0.06, 0.415, z - 0.05]);              // fuel cap
  P(k, new THREE.CylinderGeometry(0.03, 0.03, 0.08, 10), 0x2a2a2a, [x - 0.08, 0.36, z - 0.2], [Math.PI / 2, 0, 0]);   // the air filter
  for (const [dx, dz] of [[-0.25, -0.24], [0.25, -0.24], [-0.25, 0.2], [0.25, 0.2]]) wheel(k, x + dx, 0.085, z + dz, 0.085, 0.045, { hub: 0x9a9ea4 });
  P(k, new RoundedBoxGeometry(0.36, 0.22, 0.3, 2, 0.03), 0x3a3e44, [x, 0.25, z + 0.34]);                      // grass box
  P(k, new THREE.BoxGeometry(0.3, 0.01, 0.24), 0x5a5e64, [x, 0.365, z + 0.34]);
  for (const s of [-1, 1]) { rod(k, [x + s * 0.2, 0.2, z + 0.2], [x + s * 0.2, 0.62, z + 0.62], 0.013, 0x3a3a3a); rod(k, [x + s * 0.2, 0.62, z + 0.62], [x + s * 0.2, 0.92, z + 0.88], 0.013, 0x3a3a3a); }
  rod(k, [x - 0.2, 0.92, z + 0.88], [x + 0.2, 0.92, z + 0.88], 0.018, 0x111111); rod(k, [x - 0.192, 0.88, z + 0.84], [x + 0.192, 0.88, z + 0.84], 0.009, 0xc62828);   // grip, and the safety bar
  rod(k, [x + 0.2, 0.75, z + 0.73], [x + 0.06, 0.38, z - 0.1], 0.004, 0x111111, 4);                            // the cable
  // the fine bits: a pull-start cord to its grip on the handle, height levers and hubcaps at the wheels, folding knobs,
  // vents in the deck
  rod(k, [x - 0.06, 0.36, z - 0.015], [x - 0.2, 0.55, z + 0.55], 0.0025, 0xd8d8d0, 4); P(k, new RoundedBoxGeometry(0.03, 0.03, 0.09, 2, 0.01), 0x111111, [x - 0.2, 0.55, z + 0.55], [0.8, 0, 0]);
  for (const [dx, dz] of [[-0.25, -0.24], [0.25, -0.24], [-0.25, 0.2], [0.25, 0.2]]) { const s = Math.sign(dx);
    P(k, new THREE.CylinderGeometry(0.03, 0.03, 0.006, 14), 0xc8ccd0, [x + dx + s * 0.0165, 0.085, z + dz], [0, 0, Math.PI / 2]);
    rod(k, [x + s * 0.222, 0.2, z + dz + 0.04], [x + s * 0.235, 0.29, z + dz + 0.08], 0.006, 0x3a3a3a, 6); P(k, new THREE.SphereGeometry(0.013, 8, 6), 0x111111, [x + s * 0.235, 0.29, z + dz + 0.08]); }
  for (const s of [-1, 1]) P(k, new THREE.CylinderGeometry(0.022, 0.022, 0.02, 8), 0x111111, [x + s * 0.22, 0.62, z + 0.62], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 4; i++) P(k, new THREE.BoxGeometry(0.06, 0.004, 0.012), 0x5a1212, [x - 0.15 + (i % 2) * 0.3, 0.221, z - 0.24 + Math.floor(i / 2) * 0.03]);
  k.blockers.push({ x0: x - 0.32, x1: x + 0.32, z0: z - 0.36, z1: z + 0.95, y1: 0.95 });      // (up to the handle's grip)
}
// a plastic watering can: the body, its rounded shoulder, a long spout with the rose on the end, a handle over the top
export function wateringCan(k, x, z, col = 0x2e7d32) {
  lathe(k, [[0, 0], [0.11, 0], [0.12, 0.02], [0.12, 0.2], [0.1, 0.25], [0.04, 0.27], [0, 0.27]], col, [x, 0, z], 20);
  rod(k, [x, 0.06, z - 0.1], [x, 0.36, z - 0.42], 0.016, col, 8);
  P(k, new THREE.CylinderGeometry(0.045, 0.018, 0.05, 14), col, [x, 0.375, z - 0.44], [-0.85, 0, 0]);
  P(k, new THREE.CylinderGeometry(0.044, 0.044, 0.006, 14), 0x1b5e20, [x, 0.39, z - 0.46], [-0.85, 0, 0]);
  P(k, new THREE.TorusGeometry(0.11, 0.013, 8, 16, Math.PI), col, [x, 0.26, z + 0.01], [0, Math.PI / 2, 0]);
  rod(k, [x, 0.17, z + 0.12], [x, 0.3, z + 0.13], 0.012, col);
  // the fine bits: the rose's holes, the stay to the spout, moulding lines round the body, a rim round the filler
  { const th = -0.85, ax = new THREE.Vector3(0, Math.cos(th), Math.sin(th)), pp = new THREE.Vector3(0, -Math.sin(th), Math.cos(th)), c = new THREE.Vector3(x, 0.39, z - 0.46).addScaledVector(ax, 0.003);
    for (let i = 0; i < 9; i++) { const r = i === 0 ? 0 : i < 4 ? 0.014 : 0.028, a = i * 2.1; const q = c.clone().addScaledVector(pp, Math.sin(a) * r); q.x += Math.cos(a) * r; P(k, new THREE.SphereGeometry(0.0035, 6, 4), 0x0f3d12, [q.x, q.y, q.z]); } }
  rod(k, [x, 0.2, z - 0.115], [x, 0.21, z - 0.262], 0.006, col, 6);
  for (const y of [0.06, 0.16]) P(k, new THREE.TorusGeometry(0.1205, 0.003, 4, 24), shadeOf(col, 0.8), [x, y, z], [Math.PI / 2, 0, 0]);
  P(k, new THREE.TorusGeometry(0.04, 0.006, 6, 16), shadeOf(col, 0.85), [x, 0.272, z], [Math.PI / 2, 0, 0]);
}
// a reclining sun lounger: a white tubular frame on four legs with little wheels at the head, a slatted seat and a
// propped-up slatted back, and a striped towel laid along it (loungerTowel). Head toward -z. (Its top is a collider and a blocker.)
export function lounger(k, x, z, towel) {
  const W = 0xf2f2f0, top = 0.33;
  for (const s of [-1, 1]) { rod(k, [x + s * 0.3, top, z - 0.55], [x + s * 0.3, top, z + 0.95], 0.016, W);       // side rails
    rod(k, [x + s * 0.3, top, z + 0.85], [x + s * 0.3, 0.02, z + 0.85], 0.016, W); rod(k, [x + s * 0.3, top, z - 0.45], [x + s * 0.3, 0.07, z - 0.45], 0.016, W);
    wheel(k, x + s * 0.3, 0.06, z - 0.45, 0.06, 0.03, { hub: 0xdcdcdc });
    rod(k, [x + s * 0.3, top, z - 0.55], [x + s * 0.3, 0.86, z - 1.08], 0.016, W);                               // the back's frame, propped up
    rod(k, [x + s * 0.3, top + 0.02, z - 0.25], [x + s * 0.3, 0.62, z - 0.8], 0.011, 0xcfcfcf); }               // its prop
  for (let i = 0; i < 12; i++) P(k, new RoundedBoxGeometry(0.6, 0.02, 0.1, 1, 0.008), W, [x, top + 0.01, z - 0.5 + i * 0.125]);           // seat slats
  for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; P(k, new RoundedBoxGeometry(0.6, 0.02, 0.1, 1, 0.008), W, [x, top + 0.02 + (0.53) * t, z - 0.55 - 0.53 * t], [0.785, 0, 0]); }
  rod(k, [x - 0.3, 0.86, z - 1.08], [x + 0.3, 0.86, z - 1.08], 0.016, W); rod(k, [x - 0.3, top, z + 0.95], [x + 0.3, top, z + 0.95], 0.016, W);
  loungerTowel(k, x, z, top, towel, x * 3.1 + z);      // (the towel laid along it: below)
  // the fine bits: rubber feet, rivets at the joints, the notched rack the prop sits in
  for (const s of [-1, 1]) { P(k, new THREE.CylinderGeometry(0.02, 0.02, 0.025, 10), 0x3a3a3a, [x + s * 0.3, 0.0125, z + 0.85]);
    for (const zz of [-0.55, -0.45, 0.85]) P(k, new THREE.SphereGeometry(0.02, 8, 6), 0xd8d8d8, [x + s * 0.3, top, z + zz]);
    for (let i = 0; i < 4; i++) P(k, new THREE.BoxGeometry(0.012, 0.025, 0.012), 0xcfcfcf, [x + s * 0.3, top - 0.022, z - 0.32 + i * 0.05]); }
  k.colliders.push({ min: new THREE.Vector3(x - 0.33, top - 0.03, z - 0.6), max: new THREE.Vector3(x + 0.33, top + 0.03, z + 0.95) });      // (food rests on the towel)
  k.blockers.push({ x0: x - 0.33, x1: x + 0.33, z0: z - 1.1, z1: z + 0.95, y1: top + 0.04 });
}
// the towel laid on a lounger: one soft cloth from near the top of the back, bridging the crease in a soft curve and
// along the seat, stopping short of the foot. Flat where it lies on the slats, loose ripples lifting off them, the
// last corner turned up; banded across in its colour and white, a darker hem down the sides, a fringe at both ends.
// (Its top is about where the old one's was, so people lying on it and food on it sit as they did)
function loungerTowel(k, x, z, top, col, seed = 0) {
  const HW = 0.26, T = 0.006, R2 = Math.SQRT1_2, ys = top + 0.021, zc = z - 0.536;      // (the slats' tops + 1mm; the crease)
  const LB = 0.6, LS = 1.15, RF = 0.08, f = RF * Math.tan(Math.PI / 8), ARC = RF * Math.PI / 4;
  const L1 = LB - f, L = L1 + ARC + LS - f;
  // the centreline (z, y) and its outward normal at s (0 at the top end)
  const at = (s) => {
    if (s < L1) { const d = LB - s; return [zc - d * R2, ys + d * R2, R2, R2]; }
    if (s < L1 + ARC) { const p = (s - L1) / RF, a = Math.PI / 4 - p; return [zc + f - RF * Math.sin(a), ys + RF - RF * Math.cos(a), Math.sin(a), Math.cos(a)]; }
    return [zc + f + (s - L1 - ARC), ys, 0, 1];
  };
  // loose ripples rising off the slats (never into them), the end corner turned up
  const lift = (s, u) => { const g = Math.sin(s * 10.5 + u * 7 + seed) + 0.7 * Math.sin(s * 4.3 - u * 11 + seed * 2.3);
    let r = 0.007 * Math.pow(Math.max(0, g - 0.75) / 0.95, 1.6);
    const e = (s - (L - 0.11)) / 0.11; if (e > 0 && u > 0.06) r += 0.03 * e * e * ((u - 0.06) / (HW - 0.06));
    return r; };
  // rows: every 2cm, and both sides of each band's edge so the bands are crisp
  const B = 0.15, B0 = 0.07, rows = new Set();
  for (let s = 0; s < L; s += 0.02) rows.add(+s.toFixed(4)); rows.add(+L.toFixed(4));
  for (let b = B0; b < L; b += B) { rows.add(+(b - 0.0015).toFixed(4)); rows.add(+(b + 0.0015).toFixed(4)); }
  const S = [...rows].sort((a, b) => a - b), NU = 10, NV = S.length;
  const band = (s) => s < B0 ? 0 : 1 + Math.floor((s - B0) / B);
  const base = new THREE.Color(col), white = new THREE.Color(0xf6f4ee), c = new THREE.Color();
  const pos = [], cols = [], idx = [];
  // two sheets (top, then underneath) of NV x (NU + 1) corners
  for (const side of [1, 0]) for (let i = 0; i < NV; i++) { const s = S[i], [zz, yy, nz, ny] = at(s);
    for (let j = 0; j <= NU; j++) { const u = -HW + 2 * HW * j / NU, r = lift(s, u) + side * T;
      pos.push(x + u, yy + ny * r, zz + nz * r);
      c.copy(band(s) % 2 ? white : base).multiplyScalar((j === 0 || j === NU ? 0.9 : 1) * (0.95 + 0.06 * Math.sin(s * 53 + u * 37 + seed) * Math.sin(s * 19 - u * 61)) * (side ? 1 : 0.8));
      cols.push(c.r, c.g, c.b); } }
  const V = (side, i, j) => side * NV * (NU + 1) + i * (NU + 1) + j;      // (side 0: the top sheet, 1: underneath)
  for (let i = 0; i + 1 < NV; i++) for (let j = 0; j < NU; j++) {
    const a = V(0, i, j), b = V(0, i, j + 1), c2 = V(0, i + 1, j), d = V(0, i + 1, j + 1); idx.push(a, c2, b, b, c2, d);
    const e = V(1, i, j), g = V(1, i, j + 1), h = V(1, i + 1, j), m = V(1, i + 1, j + 1); idx.push(e, g, h, g, m, h); }
  // the hems down the sides and across the ends
  for (let i = 0; i + 1 < NV; i++) { for (const [j, w] of [[0, 1], [NU, 0]]) { const a = V(0, i, j), b = V(0, i + 1, j), c2 = V(1, i, j), d = V(1, i + 1, j);
    if (w) idx.push(a, c2, b, b, c2, d); else idx.push(a, b, c2, b, d, c2); } }
  for (const [i, w] of [[0, 1], [NV - 1, 0]]) for (let j = 0; j < NU; j++) { const a = V(0, i, j), b = V(0, i, j + 1), c2 = V(1, i, j), d = V(1, i, j + 1);
    if (w) idx.push(a, b, c2, b, d, c2); else idx.push(a, c2, b, b, c2, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const g = sp(geo, 0xffffff, FABRIC, [0, 0, 0], [0, 0, 0], { gloss: 0.04, grain: new THREE.Vector3(0, 0, 1) }), oc = g.attributes.color;
  for (let i = 0; i < oc.count; i++) { const v = idx[i]; oc.setXYZ(i, cols[v * 3], cols[v * 3 + 1], cols[v * 3 + 2]); }
  k.parts.push(g);
  // the fringe: short tassels carrying on past each end, lying on the slats (or curling up with the turned corner)
  for (const [s0, dir] of [[0, -1], [L, 1]]) { const tc = band(s0) % 2 ? 0xf6f4ee : col;
    for (let j = 0; j < 13; j++) { const u = -HW + 0.02 + j * (2 * HW - 0.04) / 12, len = 0.028 + 0.008 * Math.sin(j * 2.7 + seed), w = 0.004 * Math.sin(j * 1.9);
      const end = (q, du) => { const [zz, yy, nz, ny] = at(q), r = lift(q, u + du) + 0.0026; return [x + u + du, yy + ny * r, zz + nz * r]; };
      const a = end(s0, 0), b = end(s0 + dir * len, w); _a.set(...a); _b.set(...b); const d = _b.clone().sub(_a), l = d.length();
      const cg = new THREE.CylinderGeometry(0.0024, 0.0024, l, 5); cg.applyQuaternion(_q.setFromUnitVectors(_up, d.normalize())); cg.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      k.parts.push(sp(cg, tc, FABRIC, [0, 0, 0], [0, 0, 0], { gloss: 0.04 })); } }
}
// a stone bird bath: a moulded pedestal and a scalloped bowl with water in it, a little robin on the rim
export function birdBath(k, x, z) {
  const S = 0xc8c2b4;
  lathe(k, [[0, 0], [0.2, 0], [0.2, 0.05], [0.15, 0.08], [0.09, 0.14], [0.07, 0.4], [0.085, 0.6], [0.12, 0.7], [0, 0.7]], S, [x, 0, z], 18);
  lathe(k, [[0, 0.68], [0.12, 0.68], [0.3, 0.76], [0.34, 0.84], [0.33, 0.86], [0.29, 0.83], [0.12, 0.77], [0, 0.77]], S, [x, 0, z], 24);
  P(k, new THREE.CylinderGeometry(0.29, 0.29, 0.005, 24), 0x7ab8d8, [x, 0.82, z]);
  // a robin: round body, red breast, head, beak, tail, on the rim
  const bx = x + 0.3, by = 0.88;
  P(k, new THREE.SphereGeometry(0.04, 10, 8), 0x6a4a32, [bx, by, z], [0, 0, 0], [1.3, 1, 1]); P(k, new THREE.SphereGeometry(0.03, 8, 6), 0xd8582a, [bx + 0.02, by - 0.005, z], [0, 0, 0], [1, 1.1, 1]);
  P(k, new THREE.SphereGeometry(0.026, 8, 6), 0x6a4a32, [bx + 0.04, by + 0.035, z]); P(k, new THREE.ConeGeometry(0.007, 0.022, 6), 0x2a2a2a, [bx + 0.07, by + 0.035, z], [0, 0, -Math.PI / 2]);
  P(k, new THREE.BoxGeometry(0.05, 0.008, 0.03), 0x4a3424, [bx - 0.06, by + 0.01, z], [0, 0, 0.4]);
  for (const s of [-1, 1]) rod(k, [bx, by - 0.03, z + s * 0.01], [bx, by - 0.055, z + s * 0.012], 0.003, 0x3a2a1a, 4);
  // the fine bits: moss round the foot and the rim, a ring on the water and a leaf floating, a moulding under the
  // bowl, the robin's eye and wing
  for (let i = 0; i < 5; i++) { const a = i * 1.37; P(k, new THREE.SphereGeometry(0.03, 8, 5), [0x5a7a2a, 0x6a8a32, 0x4a6a24][i % 3], [x + Math.cos(a) * 0.17, 0.062, z + Math.sin(a) * 0.17], [0, a, 0], [1.3, 0.3, 0.9]); }
  for (let i = 0; i < 3; i++) { const a = 2 + i * 1.9; P(k, new THREE.SphereGeometry(0.025, 8, 5), 0x5a7a2a, [x + Math.cos(a) * 0.32, 0.85, z + Math.sin(a) * 0.32], [0, a, 0], [1.2, 0.3, 0.8]); }
  P(k, new THREE.TorusGeometry(0.15, 0.002, 4, 32), 0x9ad0e8, [x, 0.8235, z], [Math.PI / 2, 0, 0]); P(k, new THREE.SphereGeometry(0.02, 8, 4), 0x8a6a2a, [x - 0.1, 0.823, z + 0.05], [0, 0.5, 0], [1.4, 0.12, 0.7]);
  P(k, new THREE.TorusGeometry(0.115, 0.01, 6, 24), S, [x, 0.69, z], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) P(k, new THREE.SphereGeometry(0.005, 6, 4), 0x050505, [bx + 0.055, by + 0.045, z + s * 0.022]);
  P(k, new THREE.SphereGeometry(0.03, 8, 6), 0x4a3424, [bx - 0.01, by + 0.005, z + 0.03], [0, 0, 0.3], [1.3, 0.7, 0.35]);
  k.blockers.push({ x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3, y1: 0.86 });
}
// a garden gnome: boots, blue tunic with a belt and buckle, mittens, a white beard, a big nose, a floppy red hat
export function gnome(k, x, z, ry = 0) {
  k.blockers.push({ x0: x - 0.12, x1: x + 0.12, z0: z - 0.12, z1: z + 0.12, y1: 0.5 });      // (you walk round him)
  const at = (dx, y, dz) => [x + dx * Math.cos(ry) + dz * Math.sin(ry), y, z - dx * Math.sin(ry) + dz * Math.cos(ry)];
  P(k, new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16), 0x7a7a72, at(0, 0.015, 0));
  for (const s of [-1, 1]) P(k, new THREE.SphereGeometry(0.035, 10, 6), 0x2a1e18, at(s * 0.035, 0.045, 0.02), [0, ry, 0], [1, 0.8, 1.5]);
  lathe(k, [[0, 0.05], [0.075, 0.05], [0.08, 0.1], [0.07, 0.17], [0.05, 0.21], [0, 0.22]], 0x1e5aa8, at(0, 0, 0), 16);
  P(k, new THREE.TorusGeometry(0.073, 0.01, 6, 18), 0x3a2416, at(0, 0.11, 0), [Math.PI / 2, 0, 0]); P(k, new THREE.BoxGeometry(0.03, 0.025, 0.01), 0xe0b84a, at(0, 0.11, 0.073), [0, ry, 0]);
  for (const s of [-1, 1]) { rod(k, at(s * 0.07, 0.19, 0), at(s * 0.06, 0.13, 0.05), 0.02, 0x1e5aa8); P(k, new THREE.SphereGeometry(0.022, 8, 6), 0xc8a030, at(s * 0.055, 0.12, 0.06)); }
  P(k, new THREE.SphereGeometry(0.058, 14, 10), 0xf0c8a0, at(0, 0.26, 0));
  P(k, new THREE.SphereGeometry(0.018, 8, 6), 0xe89a80, at(0, 0.26, 0.058));
  P(k, new THREE.ConeGeometry(0.055, 0.12, 12), 0xffffff, at(0, 0.19, 0.04), [Math.PI, ry, 0]);                  // beard
  for (const s of [-1, 1]) P(k, new THREE.SphereGeometry(0.008, 6, 4), 0x1a1a1a, at(s * 0.022, 0.285, 0.05));
  P(k, new THREE.ConeGeometry(0.065, 0.14, 16), 0xd32f2f, at(0, 0.36, -0.005)); P(k, new THREE.ConeGeometry(0.03, 0.08, 12), 0xd32f2f, at(0, 0.45, -0.035), [-0.6, ry, 0]);
  P(k, new THREE.TorusGeometry(0.06, 0.008, 6, 18), 0xb02020, at(0, 0.3, 0), [Math.PI / 2, 0, 0]);
  // the fine bits: buttons down the tunic, rosy cheeks, eyebrows, thumbs on the mittens, chips in the paint, moss on the base
  for (const y of [0.14, 0.165, 0.19]) { const r = 0.08 - (y - 0.1) / 0.07 * 0.01; P(k, new THREE.SphereGeometry(0.007, 6, 4), 0x1a1a1a, at(0, y, r - 0.002)); }
  for (const s of [-1, 1]) { P(k, new THREE.SphereGeometry(0.015, 8, 6), 0xf09a8a, at(s * 0.032, 0.25, 0.043));
    P(k, new THREE.BoxGeometry(0.022, 0.006, 0.008), 0xf4f4f4, at(s * 0.022, 0.3, 0.05), [0, ry, -s * 0.2]);
    P(k, new THREE.SphereGeometry(0.009, 6, 4), 0xc8a030, at(s * 0.045, 0.13, 0.075)); }
  for (const [dx, y, dz] of [[0.03, 0.34, 0.045], [-0.04, 0.37, 0.025]]) P(k, new THREE.SphereGeometry(0.008, 6, 4), 0xe8d8c8, at(dx, y, dz), [0, 0, 0], [1, 1, 0.4]);
  P(k, new THREE.SphereGeometry(0.03, 8, 5), 0x5a7a2a, at(0.07, 0.03, -0.04), [0, 0, 0], [1.2, 0.25, 0.9]);
}
// a football: white with black pentagon patches (on the twelve points of an icosahedron)
export function football(k, x, z, R = 0.11) {
  P(k, new THREE.SphereGeometry(R, 20, 14), 0xf4f4f4, [x, R, z]);
  const ico = whole(() => new THREE.IcosahedronGeometry(1, 0))(), pa = ico.attributes.position, seen = [];
  for (let i = 0; i < pa.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pa, i).normalize(); if (seen.some(s => s.distanceTo(v) < 0.01)) continue; seen.push(v);
    const g = new THREE.CylinderGeometry(R * 0.34, R * 0.34, 0.004, 5); g.translate(0, R + 0.0005, 0); g.applyQuaternion(_q.setFromUnitVectors(_up, v)); g.translate(x, R, z); k.parts.push(part(g, 0x111111)); }
  // the fine bits: a stitched seam round every patch, the valve, a grass stain
  for (const v of seen) { const g = new THREE.TorusGeometry(R * 0.37, 0.0012, 3, 20); g.rotateX(Math.PI / 2); g.translate(0, Math.sqrt(R * R - (R * 0.37) ** 2) + 0.0006, 0); g.applyQuaternion(_q.setFromUnitVectors(_up, v)); g.translate(x, R, z); k.parts.push(part(g, 0x8a8a8a)); }
  P(k, new THREE.CylinderGeometry(0.004, 0.004, 0.004, 8), 0x2a2a2a, [x + R * 0.6, R + R * 0.8, z], [0, 0, -0.64]);
  P(k, new THREE.SphereGeometry(0.03, 8, 5), 0x7a9a4a, [x - R * 0.7, R * 0.3, z + R * 0.68], [0, 0.8, 0], [1, 1, 0.2]);
}
// garden tools leant against a wall (at x = wx, leaning into it): spade, fork, rake, each with a turned ash shaft,
// a D-handle or a knob, and a proper steel head
export function gardenTools(k, wx, zs) {
  const ASH = 0x9a6a3a, STEEL = 0x8a9098, lean = 0.16;
  const shaft = (z, top) => { const b = [wx - 0.32, 0.05, z], t = [wx - 0.32 + Math.sin(lean) * 1.15, 1.18, z]; rod(k, [b[0], 0.28, z], t, 0.016, ASH); return { b, t }; };
  { const z = zs[0], { t } = shaft(z); // spade: D-handle, a treaded blade
    P(k, new THREE.TorusGeometry(0.06, 0.01, 6, 14, Math.PI), 0x111111, [t[0] + 0.01, t[1] + 0.02, z], [0, Math.PI / 2, 0]); rod(k, [t[0] + 0.01, t[1] + 0.06, z - 0.06], [t[0] + 0.01, t[1] + 0.06, z + 0.06], 0.012, 0x111111);
    P(k, new RoundedBoxGeometry(0.012, 0.26, 0.18, 2, 0.005), STEEL, [wx - 0.33, 0.15, z]); P(k, new THREE.BoxGeometry(0.03, 0.012, 0.18), STEEL, [wx - 0.33, 0.28, z]);
    P(k, new THREE.CylinderGeometry(0.022, 0.016, 0.08, 10), STEEL, [wx - 0.325, 0.32, z]); }
  { const z = zs[1], { t } = shaft(z); // fork: four square tines
    P(k, new THREE.SphereGeometry(0.03, 10, 8), 0x111111, [t[0] + 0.01, t[1] + 0.02, z]);
    P(k, new THREE.BoxGeometry(0.02, 0.03, 0.18), STEEL, [wx - 0.33, 0.28, z]); P(k, new THREE.CylinderGeometry(0.022, 0.016, 0.08, 10), STEEL, [wx - 0.325, 0.32, z]);
    for (let i = 0; i < 4; i++) { const tz = z - 0.075 + i * 0.05; rod(k, [wx - 0.33, 0.27, tz], [wx - 0.335, 0.02, tz], 0.006, STEEL, 4); } }
  { const z = zs[2], { t } = shaft(z); // rake: head bar and twelve teeth
    P(k, new THREE.SphereGeometry(0.02, 8, 6), ASH, [t[0] + 0.01, t[1] + 0.01, z]);
    P(k, new THREE.BoxGeometry(0.03, 0.025, 0.4), STEEL, [wx - 0.35, 0.09, z]); rod(k, [wx - 0.33, 0.28, z], [wx - 0.35, 0.1, z - 0.12], 0.006, STEEL, 4); rod(k, [wx - 0.33, 0.28, z], [wx - 0.35, 0.1, z + 0.12], 0.006, STEEL, 4);
    for (let i = 0; i < 12; i++) rod(k, [wx - 0.35, 0.08, z - 0.18 + i * 0.033], [wx - 0.36, 0.01, z - 0.18 + i * 0.033], 0.004, STEEL, 4); }
  // the fine bits: rivets through the sockets, mud on the spade and the fork, a dark worn band where the hand goes
  for (const z of zs.slice(0, 2)) { for (const s of [-1, 1]) P(k, new THREE.SphereGeometry(0.005, 6, 4), 0x6a7078, [wx - 0.325, 0.33, z + s * 0.019]);
    const t = (0.85 - 0.28) / (1.18 - 0.28); rod(k, [wx - 0.32 + Math.sin(lean) * 1.15 * t, 0.28 + 0.9 * t, z], [wx - 0.32 + Math.sin(lean) * 1.15 * (t + 0.12), 0.28 + 0.9 * (t + 0.12), z], 0.0168, 0x7a4a24, 8); }
  for (const dz of [-0.05, 0.04]) P(k, new THREE.SphereGeometry(0.03, 8, 5), 0x4a3424, [wx - 0.33, 0.05, zs[0] + dz], [0, 0, 0], [0.5, 0.6, 1]);
  for (let i = 0; i < 4; i++) P(k, new THREE.SphereGeometry(0.011, 6, 4), 0x4a3424, [wx - 0.334, 0.04, zs[1] - 0.075 + i * 0.05]);
}
// a hose reel: a green drum between two wheels on a frame with a handle, the hose wound round it (rings of tube) and
// its end with the spray gun hanging off. Axle along x.
export function hoseReel(k, x, y, z) {
  for (const s of [-1, 1]) { P(k, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 24), 0x2e7d32, [x + s * 0.13, y, z], [0, 0, Math.PI / 2]);
    rod(k, [x + s * 0.15, y, z], [x + s * 0.17, 0.01, z - 0.18], 0.012, 0x1b5e20); rod(k, [x + s * 0.15, y, z], [x + s * 0.17, 0.01, z + 0.18], 0.012, 0x1b5e20); }
  P(k, new THREE.CylinderGeometry(0.07, 0.07, 0.26, 14), 0x1b5e20, [x, y, z], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) P(k, new THREE.TorusGeometry(0.1 + j * 0.022, 0.011, 6, 22), 0x3a8a3a, [x - 0.1 + i * 0.04, y, z], [0, Math.PI / 2, 0]);
  rod(k, [x + 0.15, y, z], [x + 0.24, y + 0.05, z], 0.01, 0x1b5e20); rod(k, [x + 0.24, y + 0.05, z], [x + 0.24, y + 0.16, z], 0.014, 0xf0c000);   // the crank
  rod(k, [x - 0.06, y - 0.12, z - 0.02], [x - 0.15, 0.02, z - 0.35], 0.011, 0x3a8a3a);
  P(k, new RoundedBoxGeometry(0.05, 0.16, 0.04, 2, 0.012), 0xf0c000, [x - 0.17, 0.05, z - 0.4], [1.4, 0, 0]);   // spray gun
  // the fine bits: caps on the drum's hubs, rubber feet, a brass connector where the hose comes off, the gun's nozzle and trigger
  for (const s of [-1, 1]) { P(k, new THREE.CylinderGeometry(0.03, 0.03, 0.01, 14), 0xf0c000, [x + s * 0.145, y, z], [0, 0, Math.PI / 2]);
    for (const dz of [-0.18, 0.18]) P(k, new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8), 0x111111, [x + s * 0.17, 0.01, z + dz]); }
  P(k, new THREE.CylinderGeometry(0.016, 0.016, 0.03, 10), 0xc8a040, [x - 0.06, y - 0.12, z - 0.02], [-0.3, 0, 0.4]);
  P(k, new THREE.CylinderGeometry(0.012, 0.016, 0.03, 10), 0x1a1a1a, [x - 0.17, 0.05 - 0.016, z - 0.4 - 0.094], [1.4, 0, 0]);
  P(k, new THREE.BoxGeometry(0.015, 0.02, 0.05), 0x1a1a1a, [x - 0.17, 0.075, z - 0.4]);
}
// soil in the top of a pot (radius r at height y): dark earth with a bit of a mound and a few bits of bark
export function potSoil(k, x, y, z, r) {
  P(k, new THREE.CylinderGeometry(r, r, 0.012, 18), 0x3a2a1c, [x, y, z]);
  P(k, new THREE.SphereGeometry(r * 0.9, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x4a3424, [x, y, z], [0, 0, 0], [1, 0.18, 1]);
}
// a spiky plant (a cordyline / spider plant): tapered strap leaves arching out of the soil
export function spikyPlant(k, x, y, z, s = 1, cols = [0x3f8a2e, 0x4a9a34, 0x5aa83a, 0x356a26]) {
  for (let i = 0; i < 16; i++) { const a = i * 2.39996, tilt = 0.25 + (i % 4) * 0.18, L = (0.28 + (i % 3) * 0.06) * s;
    const g = new THREE.ConeGeometry(0.018 * s, L, 3); g.scale(1, 1, 0.25); g.translate(0, L / 2, 0); g.rotateZ(-tilt); g.rotateY(a);
    g.translate(x, y, z); k.parts.push(part(g, cols[i % cols.length])); }
}
