// Lewis's garden props, modelled properly (real proportions, rounded tubes, tyres with spokes, soil in the pots):
// every piece is a vertex-coloured part merged into the level's furniture (no new materials, no extra draws).
import * as THREE from 'three';
import { part } from '../geo.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const P = (k, g, col, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => { k.parts.push(part(g, col, pos, rot, scl)); };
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
  rod(k, [x - 0.2, 0.92, z + 0.88], [x + 0.2, 0.92, z + 0.88], 0.018, 0x111111); rod(k, [x - 0.18, 0.88, z + 0.84], [x + 0.18, 0.88, z + 0.84], 0.009, 0xc62828);   // grip, and the safety bar
  rod(k, [x + 0.2, 0.75, z + 0.73], [x + 0.06, 0.38, z - 0.1], 0.004, 0x111111, 4);                            // the cable
  k.blockers.push({ x0: x - 0.32, x1: x + 0.32, z0: z - 0.36, z1: z + 0.95, y1: 0.45 });
}
// a plastic watering can: the body, its rounded shoulder, a long spout with the rose on the end, a handle over the top
export function wateringCan(k, x, z, col = 0x2e7d32) {
  lathe(k, [[0, 0], [0.11, 0], [0.12, 0.02], [0.12, 0.2], [0.1, 0.25], [0.04, 0.27], [0, 0.27]], col, [x, 0, z], 20);
  rod(k, [x, 0.06, z - 0.1], [x, 0.36, z - 0.42], 0.016, col, 8);
  P(k, new THREE.CylinderGeometry(0.045, 0.018, 0.05, 14), col, [x, 0.375, z - 0.44], [-0.85, 0, 0]);
  P(k, new THREE.CylinderGeometry(0.044, 0.044, 0.006, 14), 0x1b5e20, [x, 0.39, z - 0.46], [-0.85, 0, 0]);
  P(k, new THREE.TorusGeometry(0.11, 0.013, 8, 16, Math.PI), col, [x, 0.26, z + 0.01], [0, Math.PI / 2, 0]);
  rod(k, [x, 0.17, z + 0.12], [x, 0.3, z + 0.13], 0.012, col);
}
// a reclining sun lounger: a white tubular frame on four legs with little wheels at the head, a slatted seat and a
// propped-up slatted back, and a striped towel laid along it. Head toward -z. (Its top is a collider and a blocker.)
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
  // the towel: stripes, laid over the seat and up the back, a bit of hang over the foot
  for (let i = 0; i < 8; i++) P(k, new THREE.BoxGeometry(0.52, 0.012, 0.15), i % 2 ? towel : 0xffffff, [x, top + 0.03, z - 0.45 + i * 0.15]);
  for (let i = 0; i < 4; i++) P(k, new THREE.BoxGeometry(0.52, 0.012, 0.15), i % 2 ? 0xffffff : towel, [x, top + 0.07 + 0.106 * i, z - 0.6 - 0.106 * i], [0.785, 0, 0]);
  P(k, new THREE.BoxGeometry(0.52, 0.12, 0.012), towel, [x, top - 0.03, z + 0.73]);
  k.colliders.push({ min: new THREE.Vector3(x - 0.33, top - 0.03, z - 0.6), max: new THREE.Vector3(x + 0.33, top + 0.04, z + 0.95) });
  k.blockers.push({ x0: x - 0.33, x1: x + 0.33, z0: z - 1.1, z1: z + 0.95, y1: top + 0.04 });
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
  k.blockers.push({ x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3, y1: 0.86 });
}
// a garden gnome: boots, blue tunic with a belt and buckle, mittens, a white beard, a big nose, a floppy red hat
export function gnome(k, x, z, ry = 0) {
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
}
// a football: white with black pentagon patches (on the twelve points of an icosahedron)
export function football(k, x, z, R = 0.11) {
  P(k, new THREE.SphereGeometry(R, 20, 14), 0xf4f4f4, [x, R, z]);
  const ico = new THREE.IcosahedronGeometry(1, 0), pa = ico.attributes.position, seen = [];
  for (let i = 0; i < pa.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pa, i).normalize(); if (seen.some(s => s.distanceTo(v) < 0.01)) continue; seen.push(v);
    const g = new THREE.CylinderGeometry(R * 0.34, R * 0.34, 0.004, 5); g.translate(0, R + 0.0005, 0); g.applyQuaternion(_q.setFromUnitVectors(_up, v)); g.translate(x, R, z); k.parts.push(part(g, 0x111111)); }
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
