// The front of Lewis's house and the street, built from the photo: it's the right-hand end of a terrace. White render,
// white uPVC windows with top-hung openers (net curtains behind), a flat porch canopy along the ground floor, a white
// front door with an arched fanlight and a hanging basket either side, a round bush and a lawn, a red fence with a
// lattice top on concrete posts along the pavement, a wooden side gate and fence, a block-paved drive and a brown
// garage on the right, a lamp post at the kerb, and the neighbours attached on the left (white next door, then red
// brick). Two brick chimneys on the ridge. No number and no street name (it's a real house).
// You can't get round the front (the house and the side passage block it): you see it out of the living room window
// and from any free camera, so nothing here collides. Everything is in the level's merged furniture (k.parts, each
// part saying what it's made of: surface.js), apart from a few textured meshes (the brick end house and its chimneys,
// the drive's block paving, the window glass) and the parked car.
// The remodel (2.31.189, docs/remodel/garden.md): beaded uPVC windows with trickle vents and friction stays, a panelled
// door with a moulded fanlight, a felted canopy on gallows brackets with its own gutter, wire baskets, downpipes with
// clips and gullies, a GRP meter box, chimneys with flaunching and turned pots, feather-edge and lattice fencing on
// slotted concrete posts, a wrought-iron gate, close-board side fences, a prefab garage with a ribbed up-and-over door
// and a corrugated roof, a slabbed pavement, kerbs in lengths, a road gully, and a lamp post with a swan neck.
import * as THREE from 'three';
import { part } from '../geo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, brickTex } from './kit.js';
import { car } from './carpark.js';
import { leafyBall, leafyHedge } from './outdoor.js';
import { groundPatch } from './ground.js';
import { sp, bev, turned, moulding, WOOD, FABRIC, METAL, GLAZE, PAINT, STONE } from './surface.js';
import { rodG, ring, shade, grassClump } from './gardenfit.js';
import { gutterRun, downpipeRun, pipeRun, pipeClip } from './gardenfit3.js';
import { pavingSlab } from './gardenfit4.js';
import { wheelieBin } from './furniture.js';
import { late, breath } from '../breath.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), XA = V3(1, 0, 0), ZA = V3(0, 0, 1);
const lath = (pts, seg = 16) => turned(pts, seg);

export async function buildLewisFront(k, scene, { HX1, HZ1, TOP, roofMat, roofEnd }) {
  let _s = 77; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
  const parts = [], WHITE = 0xf4f4f0, RENDER = 0xfaf6ec, CONC = 0x9e9c94, GLASS = 0x34404a, NET = 0xe6e6de, BRICKC = 0x8a4632, BK = 0x1a1a1a;
  const S = (geo, col, kind, x, y, z, rot = [0, 0, 0], o = {}) => k.parts.push(sp(geo, col, kind, [x, y, z], rot, o));
  const Bx = (w, h, d, x, y, z, col, kind = PAINT, o = {}, r = 0.006) => S(bev(w, h, d, r), col, kind, x, y, z, [0, 0, 0], o);
  const strut = (a, b, w, d, col, kind, o = {}) => { const A = V3(...a), Bv = V3(...b), g = bev(w, A.distanceTo(Bv), d, 0.005);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, Bv.clone().sub(A).normalize())); g.translate((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2); k.parts.push(sp(g, col, kind, [0, 0, 0], [0, 0, 0], o)); };
  const FZ = HZ1 + 0.1;                                    // Lewis's front face
  const refl = [];      // (the glass over every window's nets: one see-through mesh that reflects the sky)

  // ---------------------------------------------------------------- a white uPVC window on a front face (z = fz, facing +z)
  // the render surround standing proud (or a brick soldier course), the outer frame with its transom and mullions, glazing
  // beads and black gaskets round each light, pleated nets behind, top-hung openers tipped out on friction stays, trickle
  // vents in the head, a sill with end caps and a drip groove, rain streaks off the sill's ends
  const win = (x0, x1, y0, y1, fz, panes = 2, nets = true, brick = false) => {
    const sb = nets === null ? 0.04 : 0, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, ro = { gloss: 0.12 }, o = { gloss: 0.45 };
    if (brick) { Bx(w + 0.2, 0.075, 0.03, cx, y1 + 0.0725, fz + 0.015, 0x7a3a28, STONE, ro, 0.004);
      for (let x = x0 - 0.1 + 0.066; x < x1 + 0.1 - 0.03; x += 0.066) Bx(0.004, 0.071, 0.002, x, y1 + 0.0725, fz + 0.031, 0xb8a890, STONE, ro, 0.001); }   // (soldier course: brick on end)
    else { Bx(w + 0.27, 0.1, 0.054, cx, y1 + 0.085, fz + 0.027, RENDER, STONE, ro, 0.008);
      for (const x of [x0 - 0.085, x1 + 0.085]) Bx(0.1, h + 0.06 - sb, 0.054, x, cy + 0.005 + sb / 2, fz + 0.027, RENDER, STONE, ro, 0.008); }
    for (const x of [x0 - 0.1, x1 + 0.1]) Bx(0.035, 0.22, 0.002, x, y0 - 0.19, fz + 0.002, brick ? 0x6a3424 : 0xdcd8cc, STONE, ro, 0.0008);   // (rain streaks off the sill's ends)
    if (nets === null) return;
    const tz = y1 - h * 0.3;
    if (nets !== null) { const g = new THREE.PlaneGeometry(w - 0.04, h - 0.04); g.translate(cx, cy, fz + 0.03); refl.push(g); }
    { const nw = w - 0.03, nh = tz - y0 - 0.03, g = new THREE.PlaneGeometry(nw, nh, Math.max(8, Math.round(nw * 40)), 1), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) q.setZ(i, 0.005 * Math.sin(q.getX(i) * Math.PI * 2 / 0.05));
      g.computeVertexNormals(); S(g, nets ? NET : GLASS, FABRIC, cx, y0 + 0.015 + nh / 2, fz + 0.012, [0, 0, 0], { gloss: 0.05 }); }   // (the nets, pleated)
    Bx(w - 0.03, y1 - tz - 0.03, 0.006, cx, (tz + y1) / 2, fz + 0.012, 0x20262c, GLAZE, { gloss: 0.6 }, 0.002);                       // (the dark room behind the openers)
    for (const [ww, hh, xx, yy] of [[w + 0.08, 0.07, cx, y1], [w + 0.08, 0.07, cx, y0], [0.07, h, x0, cy], [0.07, h, x1, cy], [w, 0.05, cx, tz]]) Bx(ww, hh, 0.07, xx, yy, fz + 0.035, WHITE, PAINT, o);
    for (let i = 1; i < panes; i++) Bx(0.06, h, 0.07, x0 + i * w / panes, cy, fz + 0.035, WHITE, PAINT, o);
    for (let i = 0; i < panes; i++) {
      const l = i === 0 ? x0 + 0.035 : x0 + i * w / panes + 0.03, r = i === panes - 1 ? x1 - 0.035 : x0 + (i + 1) * w / panes - 0.03, b = y0 + 0.035, t = tz - 0.025, lw = r - l, lh = t - b, mx = (l + r) / 2, my = (b + t) / 2;
      for (const [bw, bh, bx, by] of [[lw, 0.016, mx, b + 0.008], [lw, 0.016, mx, t - 0.008], [0.016, lh - 0.032, l + 0.008, my], [0.016, lh - 0.032, r - 0.008, my]]) Bx(bw, bh, 0.014, bx, by, fz + 0.056, shade(WHITE, 0.97), PAINT, o, 0.004);
      for (const [bw, bh, bx, by] of [[lw - 0.032, 0.004, mx, b + 0.018], [lw - 0.032, 0.004, mx, t - 0.018], [0.004, lh - 0.04, l + 0.018, my], [0.004, lh - 0.04, r - 0.018, my]]) Bx(bw, bh, 0.006, bx, by, fz + 0.052, 0x1e1e1e, FABRIC, { gloss: 0.2 }, 0.0015);
      // the top-hung opener over this light, tipped out on its friction stays
      const sx = x0 + (i + 0.5) * w / panes, sw = w / panes - 0.1, sh = y1 - tz - 0.06, hy = y1 - 0.035, hz = fz + 0.06, tilt = -0.32;
      const SA = (g, col, kind, lx, ly, lz, oo = o) => { g.translate(lx, ly, lz); g.rotateX(tilt); g.translate(sx, hy, hz); k.parts.push(sp(g, col, kind, [0, 0, 0], [0, 0, 0], oo)); };
      for (const [bw, bh, bx, by] of [[sw, 0.05, 0, -0.025], [sw, 0.05, 0, -sh + 0.025], [0.05, sh - 0.1, -sw / 2 + 0.025, -sh / 2], [0.05, sh - 0.1, sw / 2 - 0.025, -sh / 2]]) SA(bev(bw, bh, 0.045, 0.006), WHITE, PAINT, bx, by, 0);
      SA(bev(sw - 0.1, sh - 0.1, 0.006, 0.002), 0x2a343c, GLAZE, 0, -sh / 2, 0, { gloss: 0.9 });
      SA(bev(sw - 0.06, 0.012, 0.012, 0.004), shade(WHITE, 0.95), PAINT, 0, -sh + 0.006, 0.026);             // (the drip bar on the opener's foot)
      for (const s of [-1, 1]) { const p = V3(s * (sw / 2 - 0.012), -sh * 0.55, -0.02).applyAxisAngle(XA, tilt).add(V3(sx, hy, hz));
        S(rodG([sx + s * (sw / 2 - 0.012), hy - sh * 0.55, hz - 0.012], [p.x, p.y, p.z], 0.004, 6), 0xb8bcc0, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.8 }); }
      Bx(sw * 0.6, 0.016, 0.006, sx, y1, fz + 0.072, 0xe6e6e2, PAINT, o, 0.002); Bx(sw * 0.55, 0.004, 0.002, sx, y1, fz + 0.0755, 0x3a3a3a, PAINT, o, 0.0008);   // (trickle vent)
    }
    Bx(w + 0.27, 0.05, 0.12, cx, y0 - 0.05, fz + 0.06, WHITE, PAINT, o, 0.01);
    for (const s of [-1, 1]) Bx(0.008, 0.056, 0.124, cx + s * (w / 2 + 0.139), y0 - 0.05, fz + 0.062, shade(WHITE, 0.94), PAINT, o, 0.003);
    Bx(w + 0.2, 0.004, 0.006, cx, y0 - 0.077, fz + 0.1, 0xb8b8b4, PAINT, o, 0.0015);
  };

  // ---------------------------------------------------------------- a front door (W wide over its frame, centred cx, on face fz)
  // the uPVC frame, the threshold on the step, a leaf with two fielded panels, a letterbox in the lock rail, a lever on a
  // long backplate with its cylinder, butt hinges, and either an arched fanlight (moulded, with radial bars) or two lights
  const door = (cx, fz, W, { arch = true, step = true } = {}) => {
    const o = { gloss: 0.45 }, BRS = 0xc9a24a, y0 = step ? 0.12 : 0.02, H = 2.05, lw = W - 0.14, lh = H - 0.035 - y0;
    for (const s of [-1, 1]) Bx(0.07, H - y0 + 0.02, 0.07, cx + s * (W / 2 - 0.035), (H + y0 - 0.02) / 2 + 0.01, fz + 0.035, WHITE, PAINT, o);
    Bx(W, 0.07, 0.07, cx, H + 0.0, fz + 0.035, WHITE, PAINT, o);
    Bx(lw, 0.022, 0.09, cx, y0 - 0.011, fz + 0.045, 0xa8acb0, METAL, { gloss: 0.6 }, 0.004);                 // (the threshold)
    const ly = y0 + lh / 2, f = fz + 0.06;
    Bx(lw, lh, 0.05, cx, ly, fz + 0.035, WHITE, PAINT, o);
    const panel = (py, ph) => { Bx(lw - 0.28, ph, 0.012, cx, py, f + 0.004, shade(WHITE, 0.98), PAINT, o, 0.005);
      for (const [bw, bh, bx, by] of [[lw - 0.26, 0.012, cx, py + ph / 2], [lw - 0.26, 0.012, cx, py - ph / 2], [0.012, ph, cx - (lw - 0.26) / 2, py], [0.012, ph, cx + (lw - 0.26) / 2, py]]) Bx(bw, bh, 0.008, bx, by, f + 0.003, shade(WHITE, 0.93), PAINT, o, 0.003); };
    panel(y0 + 0.43, 0.5); panel(y0 + 1.06, 0.5);
    if (arch) { const ay = y0 + 1.42, R = Math.min(0.28, (lw - 0.3) / 2);
      { const g = new THREE.CircleGeometry(R, 24, 0, Math.PI); g.translate(cx, ay, f + 0.001); parts.push(part(g, GLASS)); }
      S(ring(R + 0.008, 0.012, 24, 6, Math.PI), shade(WHITE, 0.96), PAINT, cx, ay, f + 0.004, [0, 0, 0], o);
      Bx(2 * R + 0.04, 0.03, 0.016, cx, ay - 0.004, f + 0.006, shade(WHITE, 0.96), PAINT, o, 0.004);
      for (const a of [0.6, 1.57, 2.5]) { const g = bev(0.014, R - 0.02, 0.01, 0.003); g.translate(0, (R - 0.02) / 2 + 0.01, 0); g.rotateZ(a - Math.PI / 2); S(g, WHITE, PAINT, cx, ay, f + 0.006, [0, 0, 0], o); } }
    else for (const s of [-1, 1]) { Bx((lw - 0.34) / 2, 0.34, 0.006, cx + s * (lw - 0.14) / 4, y0 + 1.5, f + 0.001, GLASS, GLAZE, { gloss: 0.9 }, 0.002);
      for (const [bw, bh, by] of [[(lw - 0.34) / 2 + 0.02, 0.012, y0 + 1.67], [(lw - 0.34) / 2 + 0.02, 0.012, y0 + 1.33]]) Bx(bw, bh, 0.008, cx + s * (lw - 0.14) / 4, by, f + 0.003, shade(WHITE, 0.93), PAINT, o, 0.003); }
    // the letterbox in the lock rail, the lever on its backplate, the cylinder, the knuckles of the hinges
    Bx(0.3, 0.064, 0.01, cx, y0 + 0.78, f + 0.005, BRS, METAL, { gloss: 0.85 }, 0.004); Bx(0.25, 0.028, 0.005, cx, y0 + 0.78, f + 0.012, shade(BRS, 0.82), METAL, { gloss: 0.8 }, 0.002);
    const hx = cx + (lw / 2 - 0.07);
    Bx(0.038, 0.24, 0.01, hx, y0 + 0.9, f + 0.005, BRS, METAL, { gloss: 0.85 }, 0.005);
    S(lath([[0.011, 0], [0.012, 0.006], [0.009, 0.014], [0, 0.016]], 10).rotateX(Math.PI / 2), BRS, METAL, hx, y0 + 0.96, f + 0.009, [0, 0, 0], { gloss: 0.85 });
    Bx(0.12, 0.018, 0.02, hx - 0.05, y0 + 0.96, f + 0.03, BRS, METAL, { gloss: 0.85 }, 0.008);
    S(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 12).rotateX(Math.PI / 2), 0xd8c070, METAL, hx, y0 + 0.84, f + 0.013, [0, 0, 0], { gloss: 0.9 });
    Bx(0.004, 0.012, 0.002, hx, y0 + 0.84, f + 0.0175, 0x2a2a2a, METAL, {}, 0.0008);
    for (const y of [0.25, lh / 2, lh - 0.25]) S(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 10), 0xd8d8d4, METAL, cx - lw / 2, y0 + y, f, [0, 0, 0], { gloss: 0.8 });
  };

  // ---------------------------------------------------------------- a flat porch canopy (x0..x1, D deep, its soffit at yS)
  // the soffit with round vents, the end boards, a felted deck with raised laps, the lead flashing up the wall, the drip
  // trim, the fascia, a half-round gutter, and timber gallows brackets with their bolts
  const canopy = (x0, x1, fz, D, yS, brackets, outlets = []) => {
    const L = x1 - x0, xm = (x0 + x1) / 2, o = { gloss: 0.45 }, FELT = 0x3e3e3c, LEAD = 0x7a7e80;
    Bx(L, 0.02, D, xm, yS + 0.01, fz + D / 2, WHITE, PAINT, o, 0.004);
    for (let x = x0 + 0.6; x < x1 - 0.3; x += 1.2) S(new THREE.CylinderGeometry(0.035, 0.035, 0.004, 14), 0xe2e2de, PAINT, x, yS - 0.002, fz + D * 0.55, [0, 0, 0], o);
    for (const x of [x0 - 0.015, x1 + 0.015]) Bx(0.03, 0.15, D + 0.03, x, yS + 0.07, fz + (D + 0.03) / 2, WHITE, PAINT, o, 0.005);
    Bx(L, 0.13, 0.03, xm, yS + 0.075, fz + D - 0.015, shade(WHITE, 0.9), WOOD, { gloss: 0.2 }, 0.004);          // (the header joist behind the fascia)
    Bx(L, 0.04, D, xm, yS + 0.13, fz + D / 2, FELT, FABRIC, { gloss: 0.15 }, 0.006);
    for (let x = x0 + 0.95; x < x1 - 0.2; x += 0.95) Bx(0.05, 0.005, D - 0.02, x, yS + 0.1515, fz + D / 2, shade(FELT, 1.12), FABRIC, { gloss: 0.2 }, 0.002);
    Bx(L, 0.11, 0.004, xm, yS + 0.205, fz + 0.002, LEAD, METAL, { gloss: 0.3 }, 0.0015); Bx(L, 0.004, 0.06, xm, yS + 0.152, fz + 0.03, LEAD, METAL, { gloss: 0.3 }, 0.0015);
    Bx(L + 0.06, 0.15, 0.03, xm, yS + 0.07, fz + D + 0.015, WHITE, PAINT, o, 0.006);
    Bx(L + 0.06, 0.012, 0.045, xm, yS + 0.156, fz + D + 0.008, 0x9a9ea2, METAL, { gloss: 0.6 }, 0.003);
    gutterRun(k, 'x', fz, x0, x1, yS + 0.12, 1, D + 0.03, outlets.map((a) => 2 * xm - a), WHITE);
    for (const x of brackets) { const W2 = 0.06;
      Bx(W2, 0.5, 0.05, x, yS - 0.25, fz + 0.025, WHITE, WOOD, { gloss: 0.3 }, 0.006);
      Bx(W2, 0.06, D - 0.08, x, yS - 0.03, fz + (D - 0.08) / 2 + 0.02, WHITE, WOOD, { gloss: 0.3 }, 0.006);
      strut([x, yS - 0.42, fz + 0.03], [x, yS - 0.05, fz + 0.5], W2 * 0.8, 0.05, WHITE, WOOD, { gloss: 0.3 });
      for (const y of [yS - 0.12, yS - 0.38]) S(lath([[0.012, 0], [0.012, 0.004], [0.006, 0.008], [0, 0.009]], 8).rotateX(Math.PI / 2), 0x8a8a8a, METAL, x, y, fz + 0.05, [0, 0, 0], { gloss: 0.6 }); }
  };

  // ---------------------------------------------------------------- a hanging basket on a scrolled bracket (wall face fz)
  const basket = (x, fz, seed) => { let sd = seed; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const y = 2.05, bz = fz + 0.34, by = 1.83, R = 0.16, mo = { gloss: 0.4 };
    Bx(0.05, 0.14, 0.012, x, y - 0.03, fz + 0.006, BK, METAL, mo, 0.003); for (const dy of [0.04, -0.1]) S(lath([[0.006, 0], [0, 0.004]], 8).rotateX(Math.PI / 2), 0x6a6a6a, METAL, x, y + dy, fz + 0.012, [0, 0, 0], mo);
    Bx(0.018, 0.018, 0.36, x, y, fz + 0.18, BK, METAL, mo, 0.004);
    S(ring(0.07, 0.006, 14, 4, Math.PI * 1.5).rotateY(Math.PI / 2), BK, METAL, x, y - 0.075, fz + 0.1, [0, 0, 0], mo);
    S(ring(0.018, 0.004, 10, 4, Math.PI * 1.6).rotateY(Math.PI / 2), BK, METAL, x, y - 0.02, bz, [0, 0, 0], mo);           // (the hook)
    for (const a of [0, 2.1, 4.2]) S(rodG([x + Math.cos(a) * R, by + 0.02, bz + Math.sin(a) * R], [x, y - 0.036, bz], 0.0025, 4), BK, METAL, 0, 0, 0, [0, 0, 0], mo);
    S(new THREE.SphereGeometry(R, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x6a4a2a, FABRIC, x, by + 0.02, bz, [0, 0, 0], { gloss: 0.05 });   // (the coir liner)
    for (const t of [0.0, 0.5, 0.85]) { const rr = R * Math.cos(Math.asin(t)) + 0.004; S(ring(rr, 0.003, 18, 4).rotateX(Math.PI / 2), BK, METAL, x, by + 0.02 - t * R, bz, [0, 0, 0], mo); }
    for (let i = 0; i < 6; i++) { const g = ring(R + 0.004, 0.0025, 10, 4, Math.PI / 2); g.rotateZ(-Math.PI / 2); g.rotateY(i * Math.PI / 3); S(g, BK, METAL, x, by + 0.02, bz, [0, 0, 0], mo); }
    S(new THREE.CircleGeometry(R - 0.01, 14).rotateX(-Math.PI / 2), 0x3a2a1a, STONE, x, by + 0.018, bz, [0, 0, 0], { gloss: 0.05 });
    const BL = [0xf2c418, 0xe8457a, 0x7a4ad8, 0xf4f4f4, 0xd83a3a];
    for (let i = 0; i < 16; i++) { const a = i * 2.4 + r(), d = 0.04 + r() * 0.1, g = new THREE.IcosahedronGeometry(0.03 + r() * 0.015, 0); g.scale(1, 0.6, 1);
      S(g, i % 3 ? 0x3f8a32 : 0x2e6e26, FABRIC, x + Math.cos(a) * d, by + 0.04 + r() * 0.05, bz + Math.sin(a) * d, [r(), r(), 0], { gloss: 0.2 }); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + r() * 0.3, p0 = [x + Math.cos(a) * (R - 0.01), by + 0.02, bz + Math.sin(a) * (R - 0.01)], L = 0.12 + r() * 0.22, p1 = [p0[0] + Math.cos(a) * 0.05, p0[1] - L, p0[2] + Math.sin(a) * 0.05];
      S(rodG(p0, p1, 0.0035, 4), 0x4a8a32, FABRIC, 0, 0, 0, [0, 0, 0], { gloss: 0.2 });                       // (trailing stems, lobelia down them)
      for (let j = 1; j <= 3; j++) { const t = j / 3.2; S(new THREE.IcosahedronGeometry(0.014, 0), BL[(i + j) % 5], FABRIC, p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t, [0, 0, 0], { gloss: 0.2 }); } }
    for (let i = 0; i < 10; i++) { const a = i * 2.4 + r(), d = r() * 0.11; S(new THREE.IcosahedronGeometry(0.024, 0), BL[i % 5], FABRIC, x + Math.cos(a) * d, by + 0.08 + r() * 0.04, bz + Math.sin(a) * d, [0, 0, 0], { gloss: 0.2 }); }
  };

  // ---------------------------------------------------------------- Lewis's front: windows, door, porch canopy, baskets
  win(-5.6, -3.4, 0.9, 2.15, FZ, 3, null);                 // (the living room's real window: just its surround, you see in and out)
  if (late()) await breath();
  win(-5.2, -3.6, 3.3, 4.45, FZ); win(-1.7, -0.3, 3.3, 4.45, FZ); win(2.75, 3.55, 3.3, 4.45, FZ, 1);
  if (late()) await breath();
  win(-1.0, -0.2, 1.3, 2.1, FZ, 1);                       // the little hall window
  if (late()) await breath();
  door(2.1, FZ, 1.1);                                      // the white front door (the house's own, at x 1.6..2.6)
  { const sx = 2.1, sz = FZ + 0.175, SC = 0xa8a49a;       // the step: bullnosed, worn in the middle, a chip off a corner
    Bx(1.3, 0.1, 0.35, sx, 0.05, sz, SC, STONE, { gloss: 0.08 }, 0.02); Bx(0.6, 0.002, 0.18, sx, 0.1005, sz + 0.02, shade(SC, 0.9), STONE, { gloss: 0.12 }, 0.0008);
    S(new THREE.TetrahedronGeometry(0.025), shade(SC, 0.78), STONE, sx + 0.63, 0.085, sz + 0.16, [0.4, 0.3, 0.2], { gloss: 0.08 }); }
  const yS = 2.285;
  if (late()) await breath();
  canopy(-6.1, 3.5, FZ, 0.75, yS, [-5.95, -2.4, 0.75], [3.3]);
  if (late()) await breath();
  downpipeRun(k, 'x', FZ, 3.3, yS + 0.12 - 0.058 - 0.04, 1, 0.75 + 0.03 + 0.066, { col: WHITE });       // the canopy's downpipe
  if (late()) await breath();
  for (const [x, s] of [[1.25, 311], [2.95, 523]]) basket(x, FZ, s);
  // downpipes off the roof's gutter: the right one to a gully, the left one onto the canopy (a shoe on the felt)
  { const top = roofEnd.y0 - 0.04 - 0.058 - 0.04, out = 0.26 + 0.058 + 0.008;
    if (late()) await breath();
    downpipeRun(k, 'x', FZ, HX1 - 0.15, top, 1, out, { col: WHITE });
    const x = -3.0, w = (lz, y) => [x, y, FZ + lz];
    pipeRun(k, [w(out, top), w(out, top - 0.08), w(0.07, top - 0.3), w(0.07, yS + 0.36)], 0.034, WHITE);
    for (const y of [top - 0.55, yS + 1.2]) pipeClip(k, 'x', FZ, x, y, 1, 0.034, 0.07, WHITE);
    S(new THREE.CylinderGeometry(0.039, 0.039, 0.07, 14), WHITE, PAINT, x, top - 0.36, FZ + 0.07, [0, 0, 0], { gloss: 0.5 });
    const sh = new THREE.CylinderGeometry(0.034, 0.04, 0.14, 14); sh.rotateX(0.7); S(sh, WHITE, PAINT, x, yS + 0.31, FZ + 0.1, [0, 0, 0], { gloss: 0.5 }); }
  // the meter box (GRP, cream): its door with the reading window, the triangular key lock, a louvre, the hinge
  { const x = -6.08, y = 0.545, z = FZ, mo = { gloss: 0.35 };
    Bx(0.5, 0.4, 0.14, x, y + 0.2, z + 0.07, 0xe2ddd0, PAINT, mo, 0.02); Bx(0.44, 0.34, 0.012, x, y + 0.2, z + 0.146, 0xd8d3c6, PAINT, mo, 0.006);
    S(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 3).rotateX(Math.PI / 2), 0x2a2a2a, METAL, x + 0.17, y + 0.2, z + 0.155, [0, 0, 0], { gloss: 0.6 });
    Bx(0.12, 0.06, 0.004, x - 0.06, y + 0.29, z + 0.153, 0x8a98a0, GLAZE, { gloss: 0.9 }, 0.0015);
    for (let i = 0; i < 4; i++) Bx(0.14, 0.006, 0.004, x - 0.06, y + 0.06 + i * 0.018, z + 0.153, shade(0xd8d3c6, 0.85), PAINT, mo, 0.0015);
    Bx(0.008, 0.3, 0.008, x - 0.226, y + 0.2, z + 0.148, shade(0xd8d3c6, 0.9), PAINT, mo, 0.003); }

  // ---------------------------------------------------------------- the neighbours: white next door, then red brick
  { const fz = HZ1 + 0.002;   // (on the wall: 0.01 left everything 1cm off it)
    if (late()) await breath();
    win(-11.6, -9.6, 0.9, 2.15, fz, 3); win(-11.3, -9.8, 3.3, 4.45, fz); win(-8.6, -7.4, 3.3, 4.45, fz); win(-8.38, -7.58, 1.3, 2.1, fz, 1);      // (its surround meets the door frame)
    if (late()) await breath();
    door(-7.02, fz, 0.84, { arch: false, step: false });       // (clear of Lewis's wall, which stands 10cm proud)
    if (late()) await breath();
    canopy(-12.4, -6.8, fz, 0.7, yS, [-12.25, -9.0]);
    // the red brick house on the end (its own walls, roof running on from the terrace), the chimneys in the same brick
    const X0 = -18.6, X1 = -12.6, D = HZ1 - 2;
    const bt = brickTex(); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set((X1 - X0) / 1.2, TOP / 1.2);
    const brickBox = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0] / (X1 - X0), uv.getY(j) * dims[f][1] / TOP); }
      g.translate(x, y, z); return g; };
    const bricks = [new THREE.BoxGeometry(X1 - X0, TOP, D).translate((X0 + X1) / 2, TOP / 2, HZ1 - D / 2)];
    if (late()) await breath();
    win(-17.8, -16.0, 0.9, 2.15, HZ1 + 0.01, 2, true, true); win(-17.6, -16.2, 3.3, 4.45, HZ1 + 0.01, 2, true, true); win(-15.0, -14.0, 3.3, 4.45, HZ1 + 0.01, 1, true, true);
    if (late()) await breath();
    door(-14.2, HZ1 + 0.002, 1.0, { arch: false, step: false });
    // its roof: the terrace's two slopes carried on (sitting a hair above the old hipped end so it covers it), a hip at the far end
    const { za, zb, y0, R2, xa, hip } = roofEnd, mz = (za + zb) / 2, xe = X0 - 0.35, xi = xa + hip + 0.2, up = 0.025;
    const P = [[xe, y0 + up, za], [xi, y0 + up, za], [xi, y0 + R2 + up, mz], [xe + hip, y0 + R2 + up, mz], [xi, y0 + up, zb], [xe, y0 + up, zb]];
    const tri = [[0, 1, 2], [0, 2, 3], [5, 3, 2], [5, 2, 4], [5, 0, 3]], pos = [], uv = [];
    for (const t of tri) { const [A, B, C] = t.map(v => P[v]), e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];      // (each face mapped flat: across it along the eaves, up it
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(n[0], n[2]) || 1, tu = [n[2] / L, 0, -n[0] / L];      //  the slope: the tile rows run round the hips too, never smeared)
      const nl = Math.hypot(...n), tv = [(n[1] * tu[2] - n[2] * tu[1]) / nl, (n[2] * tu[0] - n[0] * tu[2]) / nl, (n[0] * tu[1] - n[1] * tu[0]) / nl];
      for (const q of [A, B, C]) { pos.push(...q); uv.push((q[0] * tu[0] + q[2] * tu[2]) / 1.2, (q[0] * tv[0] + q[1] * tv[1] + q[2] * tv[2]) * 1.46); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, roofMat));
    // the fascia with its soffit, a black half-round gutter, the ridge and hip tiles
    Bx(xi - xe, 0.18, 0.03, (xe + xi) / 2, y0 - 0.09, zb + 0.015, 0x2a2420, PAINT, { gloss: 0.4 }, 0.006);
    Bx(xi - xe, 0.012, zb - HZ1, (xe + xi) / 2, y0 - 0.174, (zb + HZ1) / 2, 0x2a2420, PAINT, { gloss: 0.4 }, 0.003);
    gutterRun(k, 'x', HZ1, xe, xi, y0 - 0.04, 1, zb + 0.03 - HZ1, [], BK);
    ridgeTiles([xe + hip, y0 + R2 + up, mz], [X1 - 0.31, y0 + R2 + up, mz]);
    if (late()) await breath();
    for (const z of [za, zb]) ridgeTiles([xe + hip * 0.05, y0 + up + R2 * 0.05, z + (mz - z) * 0.05], [xe + hip, y0 + R2 + up, mz]);
    // the chimneys: brick stacks on the ridge at the party walls, an oversailing course, cement flaunching, lead aprons, two
    // turned clay pots each
    const roofY = (z) => y0 + up + R2 * (1 - Math.abs(z - mz) / ((zb - za) / 2)), slope = Math.atan2(R2, (zb - za) / 2);
    for (const x of [-6.62, -12.6]) { const cy = y0 + R2 + 0.35;
      bricks.push(brickBox(0.62, 1.1, 0.95, x, cy, mz), brickBox(0.7, 0.075, 1.02, x, cy + 0.5875, mz), brickBox(0.66, 0.075, 0.98, x, cy + 0.5125, mz));
      const fy = cy + 0.625; S(lath([[0.5, 0], [0.5, 0.02], [0.2, 0.07], [0, 0.07]], 4).rotateY(Math.PI / 4).scale(1, 1, 1.42), 0x9a968c, STONE, x, fy, mz, [0, 0, 0], { gloss: 0.08 });
      for (const dz of [-0.22, 0.22]) { S(lath([[0.11, 0], [0.105, 0.04], [0.088, 0.07], [0.082, 0.24], [0.094, 0.27], [0.1, 0.3], [0.07, 0.3]], 14), 0xa0583a, STONE, x, fy + 0.04, mz + dz, [0, 0, 0], { gloss: 0.15 });
        S(new THREE.CircleGeometry(0.068, 12).rotateX(-Math.PI / 2), 0x1a1612, STONE, x, fy + 0.335, mz + dz, [0, 0, 0], { gloss: 0.05 }); }
      for (const s of [-1, 1]) { const z = mz + s * 0.5, ay = roofY(z) + 0.03; const g = bev(0.68, 0.004, 0.14, 0.0015); g.rotateX(s * slope); S(g, 0x6e7274, METAL, x, ay, z + s * 0.04, [0, 0, 0], { gloss: 0.3 });
        Bx(0.66, 0.1, 0.004, x, ay + 0.05, mz + s * 0.477, 0x6e7274, METAL, { gloss: 0.3 }, 0.0015); } }
    { const m = new THREE.Mesh(mergeGeometries(bricks, false), new THREE.MeshLambertMaterial({ map: bt })); scene.add(m); }
  }
  // ridge (and hip) tiles: half-round, laid in lengths with mortar between
  function ridgeTiles(a, b) { const A = V3(...a), Bv = V3(...b), d = Bv.clone().sub(A), n = Math.max(1, Math.round(d.length() / 0.45)), u = d.clone().normalize();
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, p = A.clone().addScaledVector(d, (t0 + t1) / 2), L = d.length() / n - 0.012;
      const g = new THREE.CylinderGeometry(0.11, 0.11, L, 12, 1, true, -Math.PI / 2, Math.PI); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, u)); g.translate(p.x, p.y, p.z);
      k.parts.push(sp(g, 0x6a4434, STONE, [0, 0, 0], [0, 0, 0], { gloss: 0.15 })); } }

  // ---------------------------------------------------------------- the front gardens, the fence, the pavement, the road
  const FEN = HZ1 + 5.0, KERB = FEN + 1.8;
  // the lawns (ground.js: gentle rises and dips, flat at the house, the fence, the slabs, the path and round the bushes)
  if (late()) await breath();
  groundPatch(k, { x0: -18.6, z0: FZ, x1: HX1 + 0.1, z1: FEN, y: 0.012, amp: 0.05, seed: 9, edge: 0.3, tile: 1.4, stripes: 0.6, worn: [[2.1, (FZ + FEN) / 2, 0.9]],
    flat: [{ x0: 1.55, z0: FZ, x1: 2.65, z1: FEN, pad: 0.25 }, { x0: -7.1, z0: FZ, x1: -6.1, z1: FZ + 0.45, pad: 0.25 }, { x: -6.0, z: HZ1 + 1.7, r: 0.6, pad: 0.3 }, { x: -14.5, z: HZ1 + 1.4, r: 0.45, pad: 0.3 }, { x0: 3.1, z0: FZ, x1: 3.5, z1: FZ + 0.5, pad: 0.1 }, { x0: 4.2, z0: FZ, x1: 4.6, z1: FZ + 0.5, pad: 0.1 }] });
  if (late()) await breath();
  { let i = 0; for (let z = FZ + 0.6; z < FEN - 0.3; z += 0.75, i++) pavingSlab(k, 2.1 + ((z * 7) % 1 - 0.5) * 0.15, z, 0.75, 0.55, shade(0xa8a49a, 0.94 + (i % 3) * 0.04), i); }   // stepping slabs to the door
  { const px = -6.6, pz = FZ + 0.25;                                                                         // the gravel strip along the front, timber edging
    Bx(1.0, 0.03, 0.35, px, 0.015, pz, 0x5a5650, STONE, { gloss: 0.05 }, 0.004);
    for (let i = 0; i < 26; i++) S(new THREE.IcosahedronGeometry(0.012 + rnd() * 0.01, 0), shade(0x8a8478, 0.8 + rnd() * 0.4), STONE, px - 0.47 + rnd() * 0.94, 0.032, pz - 0.15 + rnd() * 0.3, [rnd() * 3, rnd() * 3, 0], { gloss: 0.1 });
    for (const s of [-1, 1]) Bx(1.0, 0.06, 0.02, px, 0.03, pz + s * 0.185, 0x6a4a2a, WOOD, { gloss: 0.12 }, 0.004); }
  if (late()) await breath();
  leafyBall(k, -6.0, 0.65, HZ1 + 1.7, 0.7, { n: 40, r: 0.14 });                                             // the round bush
  if (late()) await breath();
  leafyBall(k, -14.5, 0.5, HZ1 + 1.4, 0.5, { n: 28, r: 0.12 });
  // the fence: slotted concrete posts with weathered caps, a concrete gravel board, red feather-edge boards, two rails, a
  // diamond lattice of laths between them (a gap for the path, with a little wrought-iron gate in it)
  const BOARD = 0x9a4232, RAIL = 0x86382a, LATC = 0xa04634;
  for (const [a, b] of [[-18.6, 1.55], [2.65, HX1 + 0.1]]) {
    const n = Math.max(1, Math.round((b - a) / 1.8)), step = (b - a) / n, posts = [];
    for (let i = 0; i <= n; i++) { const x = a + i * step, c = shade(CONC, 0.92 + rnd() * 0.1); posts.push(x);
      Bx(0.1, 1.25, 0.1, x, 0.625, FEN, c, STONE, { gloss: 0.08 }, 0.008);
      S(lath([[0.075, 0], [0.075, 0.015], [0.02, 0.05], [0, 0.055]], 4).rotateY(Math.PI / 4), c, STONE, x, 1.25, FEN, [0, 0, 0], { gloss: 0.08 });
      for (const s of [-1, 1]) if ((s < 0 && i > 0) || (s > 0 && i < n)) Bx(0.004, 1.1, 0.026, x + s * 0.051, 0.62, FEN, shade(c, 0.6), STONE, { gloss: 0.05 }, 0.001); }   // (the slot)
    for (let i = 0; i < n; i++) { if (late()) await breath(); const xa = posts[i] + 0.05, xb = posts[i + 1] - 0.05, L = xb - xa, xm = (xa + xb) / 2;
      Bx(L, 0.15, 0.04, xm, 0.075, FEN, shade(CONC, 0.9), STONE, { gloss: 0.08 }, 0.006);
      const nb = Math.round(L / 0.1), bw = L / nb;
      for (let j = 0; j < nb; j++) { if (late()) await breath(); Bx(bw + 0.012, 0.52 - (j % 3) * 0.004, 0.016, xa + bw * (j + 0.5), 0.15 + (0.52 - (j % 3) * 0.004) / 2, FEN + (j % 2 ? 0.007 : -0.007), shade(BOARD, 0.92 + rnd() * 0.14), WOOD, { gloss: 0.15, grain: UP }, 0.003); }
      for (const y of [0.69, 1.1]) Bx(L, 0.05, 0.05, xm, y, FEN, RAIL, WOOD, { gloss: 0.2 }, 0.006);
      const yb = 0.715, h = 1.075 - yb;
      for (let c = xa - h; c < xb; c += 0.11) for (const dir of [1, -1]) { const x0 = Math.max(c, xa), x1 = Math.min(c + h, xb); if (x1 - x0 < 0.03) continue;
        const ya = dir > 0 ? yb + (x0 - c) : yb + h - (x0 - c), yc = dir > 0 ? yb + (x1 - c) : yb + h - (x1 - c), g = new THREE.BoxGeometry(Math.hypot(x1 - x0, yc - ya), 0.022, 0.008);
        g.rotateZ(dir * Math.PI / 4); S(g, shade(LATC, 0.94 + rnd() * 0.1), WOOD, (x0 + x1) / 2, (ya + yc) / 2, FEN + dir * 0.004, [0, 0, 0], { gloss: 0.15 }); } }
  }
  { const ga = 1.6, gb = 2.6, IR = 0x1e1e1e, io = { gloss: 0.35 };       // the little gate: rails, stiles, spear-topped bars, scrolls, hinges, a latch
    for (const y of [0.2, 0.95]) Bx(gb - ga - 0.04, 0.035, 0.02, (ga + gb) / 2, y, FEN, IR, METAL, io, 0.004);
    for (const x of [ga + 0.035, gb - 0.035]) Bx(0.03, 0.85, 0.025, x, 0.6, FEN, IR, METAL, io, 0.004);
    for (let x = ga + 0.13; x < gb - 0.08; x += 0.1) { S(new THREE.CylinderGeometry(0.009, 0.009, 0.8, 8), IR, METAL, x, 0.58, FEN, [0, 0, 0], io); S(lath([[0.016, 0], [0.006, 0.05], [0, 0.07]], 8), IR, METAL, x, 0.975, FEN, [0, 0, 0], io); }
    for (let x = ga + 0.18; x < gb - 0.1; x += 0.2) S(ring(0.04, 0.005, 14, 4, Math.PI * 1.6), IR, METAL, x, 0.27, FEN, [0, 0, Math.PI * 0.2], io);
    for (const y of [0.3, 0.85]) Bx(0.036, 0.03, 0.03, ga + 0.018, y, FEN, IR, METAL, io, 0.004);
    Bx(0.08, 0.02, 0.02, gb - 0.04, 0.8, FEN + 0.02, IR, METAL, io, 0.004); S(ring(0.025, 0.004, 12, 4), IR, METAL, gb - 0.1, 0.8, FEN + 0.025, [0, 0, 0], io); }

  // a close-board run: boards on the face of two rails (out of `side`), a concrete gravel board, a capping, posts behind
  const closeboard = (axis, c, a0, a1, h, side, col = 0x7a5434, postsAt = null) => {
    const L = a1 - a0, am = (a0 + a1) / 2, at = (along, out, y, w, hh, d, cc, kind, o, r) => axis === 'x' ? Bx(w, hh, d, along, y, c + out, cc, kind, o, r) : Bx(d, hh, w, c + out, y, along, cc, kind, o, r);
    const n = Math.max(2, Math.round(L / 0.1)), bw = L / n;
    for (let i = 0; i < n; i++) { const hh = h - 0.15 - (i % 3) * 0.006; at(a0 + bw * (i + 0.5), side * 0.03, 0.15 + hh / 2, bw - 0.004, hh, 0.018, shade(col, 0.92 + rnd() * 0.14), WOOD, { gloss: 0.15, grain: UP }, 0.003); }
    at(am, side * 0.03, 0.075, L, 0.15, 0.03, shade(CONC, 0.9), STONE, { gloss: 0.08 }, 0.006);
    for (const y of [0.4, h - 0.3]) at(am, 0, y, L, 0.09, 0.045, shade(col, 0.85), WOOD, { gloss: 0.15 }, 0.006);
    at(am, side * 0.02, h + 0.01, L, 0.02, 0.08, shade(col, 0.8), WOOD, { gloss: 0.15 }, 0.005);
    for (const a of postsAt ?? [a0, a1]) at(a, -side * 0.025, (h + 0.1) / 2, 0.1, h + 0.1, 0.1, shade(col, 0.75), WOOD, { gloss: 0.12, grain: UP }, 0.008);
  };
  // the wooden side gate between the house and the drive: ledged, braced and boarded, T-hinges and a Suffolk latch, and a
  // close-board panel on to the post; the side fence down to the pavement
  { const x0 = HX1 + 0.12, x1 = HX1 + 2.0, z = HZ1 - 0.3, gx1 = x0 + 0.98, GC = 0x7a5434;
    const n = 9, bw = (gx1 - x0 - 0.02) / n;
    for (let i = 0; i < n; i++) Bx(bw - 0.004, 1.76 - (i % 3) * 0.004, 0.022, x0 + 0.01 + bw * (i + 0.5), 0.92, z + 0.03, shade(GC, 0.92 + rnd() * 0.14), WOOD, { gloss: 0.15, grain: UP }, 0.003);
    for (const y of [0.3, 1.5]) Bx(gx1 - x0 - 0.06, 0.1, 0.03, (x0 + gx1) / 2, y, z + 0.004, shade(GC, 0.85), WOOD, { gloss: 0.15 }, 0.006);
    strut([x0 + 0.08, 0.36, z + 0.004], [gx1 - 0.08, 1.44, z + 0.004], 0.09, 0.03, shade(GC, 0.85), WOOD, { gloss: 0.15 });
    for (const y of [0.3, 1.5]) { Bx(0.32, 0.03, 0.004, x0 + 0.17, y, z + 0.043, BK, METAL, { gloss: 0.4 }, 0.0015); S(new THREE.CylinderGeometry(0.009, 0.009, 0.07, 8), BK, METAL, x0 + 0.012, y, z + 0.044, [0, 0, 0], { gloss: 0.4 }); }
    { const lx = gx1 - 0.12; Bx(0.014, 0.16, 0.014, lx, 1.0, z + 0.077, BK, METAL, { gloss: 0.4 }, 0.005);
      for (const dy of [-0.07, 0.07]) Bx(0.014, 0.014, 0.034, lx, 1.0 + dy, z + 0.058, BK, METAL, { gloss: 0.4 }, 0.004);
      Bx(0.025, 0.06, 0.004, lx, 1.12, z + 0.043, BK, METAL, { gloss: 0.4 }, 0.0015); }
    Bx(0.07, 1.9, 0.08, x0 - 0.005, 0.95, z + 0.0, shade(GC, 0.75), WOOD, { gloss: 0.12, grain: UP }, 0.008);    // (the post fixed to the wall)
    closeboard('x', z, gx1 + 0.06, x1, 1.8, 1, GC, [gx1 + 0.06]);          // (on to the garden's own fence)
    if (late()) await breath();
    closeboard('z', x1 + 0.02, HZ1, FEN - 0.05, 1.8, 1, GC, [HZ1 + 1.7, HZ1 + 3.4, FEN - 0.1]); }   // (on from the end of the garden's fence)

  // ---------------------------------------------------------------- the block-paved drive and the brown garage on the right
  { const BL = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6a5a52'; g.fillRect(0, 0, w, h); const cols = ['#a87a62', '#9a6e58', '#b4866c', '#8e6450', '#a0745e'];
      for (let r = 0; r < 8; r++) for (let x = -(r % 2) * 32; x < w; x += 64) { g.fillStyle = cols[Math.floor(Math.random() * cols.length)]; g.fillRect(x + 2, r * 32 + 2, 60, 28); } });
    BL.wrapS = BL.wrapT = THREE.RepeatWrapping; BL.repeat.set(3.4 / 2, (KERB - HZ1 + 4) / 2);
    const d = new THREE.Mesh(new THREE.PlaneGeometry(3.4, KERB - HZ1 + 4), new THREE.MeshLambertMaterial({ map: BL })); d.rotation.x = -Math.PI / 2; d.position.set(HX1 + 3.9, 0.012, (HZ1 - 4 + KERB) / 2); scene.add(d);
    const gx0 = HX1 + 2.3, gx1 = HX1 + 4.9, gz0 = HZ1 - 9, gz1 = HZ1 - 3.2, GB = 0x8a5a3c, gm = (gx0 + gx1) / 2;
    // the drive: a concrete edging kerb, an oil stain, weeds in the joints
    Bx(0.08, 0.05, FEN - gz1, HX1 + 2.24, 0.025, (gz1 + FEN) / 2, CONC, STONE, { gloss: 0.08 }, 0.006);
    S(new THREE.CircleGeometry(0.4, 18).rotateX(-Math.PI / 2), 0x3e3430, STONE, gm - 0.3, 0.0135, gz1 + 3.2, [0, 0.5, 0], { gloss: 0.3, scl: [1, 1, 0.6] });
    if (late()) await breath();
    for (let i = 0; i < 7; i++) grassClump(k, HX1 + 2.35 + rnd() * 3.0, gz1 + 0.4 + rnd() * (FEN - gz1 - 0.8), 0.06 + rnd() * 0.05, 0.012, i * 0.37 + 0.11);
    // the garage: prefab panels with cover strips at the joints, piers each side of the door, a corrugated roof on a fascia
    Bx(gx1 - gx0, 2.3, gz1 - gz0, gm, 1.15, (gz0 + gz1) / 2, GB, STONE, { gloss: 0.1 }, 0.01);
    for (let z = gz0 + 0.6; z < gz1 - 0.1; z += 0.6) for (const [x, s] of [[gx0, -1], [gx1, 1]]) Bx(0.012, 2.26, 0.05, x + s * 0.006, 1.14, z, shade(GB, 0.88), STONE, { gloss: 0.1 }, 0.003);
    for (const s of [-1, 1]) { Bx(0.2, 2.3, 0.02, gm + s * (gx1 - gx0 - 0.2) / 2, 1.15, gz1 + 0.01, shade(GB, 0.95), STONE, { gloss: 0.1 }, 0.004);
      Bx(0.06, 0.7, 0.002, gm + s * (gx1 - gx0 - 0.2) / 2, 1.9, gz1 + 0.021, shade(GB, 0.72), STONE, { gloss: 0.05 }, 0.0008); }        // (rain streaks)
    Bx(gx1 - gx0 + 0.2, 0.06, gz1 - gz0 + 0.2, gm, 2.33, (gz0 + gz1) / 2, 0x3a3430, WOOD, { gloss: 0.1 }, 0.006);
    for (let x = gx0 - 0.07; x <= gx1 + 0.07; x += 0.076) S(new THREE.CylinderGeometry(0.03, 0.03, gz1 - gz0 + 0.2, 6, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), 0x7a7670, STONE, x, 2.36, (gz0 + gz1) / 2, [0, 0, 0], { gloss: 0.12 });
    for (let i = 0; i < 6; i++) { const g = new THREE.SphereGeometry(0.06 + rnd() * 0.05, 8, 5); g.scale(1, 0.3, 1); S(g, shade(0x5a6a34, 0.85 + rnd() * 0.3), FABRIC, gx0 + 0.2 + rnd() * (gx1 - gx0 - 0.4), 2.385, gz0 + 0.5 + rnd() * (gz1 - gz0 - 1), [0, 0, 0], { gloss: 0.05 }); }   // (moss)
    Bx(gx1 - gx0 + 0.24, 0.12, 0.03, gm, 2.32, gz1 + 0.115, 0x2a2420, WOOD, { gloss: 0.2 }, 0.005);
    // the up-and-over door: its steel frame, the leaf with vertical ribs, a T-handle and lock, the rubber seal, a dent
    const dw = gx1 - gx0 - 0.4, DC = 0x9a6844;
    for (const s of [-1, 1]) Bx(0.05, 2.02, 0.06, gm + s * (dw / 2 + 0.025), 1.01, gz1 + 0.03, shade(DC, 0.8), METAL, { gloss: 0.4 }, 0.004);
    Bx(dw + 0.1, 0.06, 0.06, gm, 2.05, gz1 + 0.03, shade(DC, 0.8), METAL, { gloss: 0.4 }, 0.004);
    Bx(dw, 1.99, 0.03, gm, 1.015, gz1 + 0.025, DC, METAL, { gloss: 0.35 }, 0.004);
    for (let x = gm - dw / 2 + 0.06; x < gm + dw / 2 - 0.03; x += 0.1) Bx(0.026, 1.95, 0.012, x, 1.015, gz1 + 0.046, shade(DC, 1.05), METAL, { gloss: 0.35 }, 0.004);
    Bx(dw, 0.025, 0.035, gm, 0.0125, gz1 + 0.03, 0x1a1a1a, FABRIC, { gloss: 0.2 }, 0.006);
    S(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 14).rotateX(Math.PI / 2), 0xa8acb0, METAL, gm, 1.0, gz1 + 0.052, [0, 0, 0], { gloss: 0.7 });
    Bx(0.16, 0.022, 0.022, gm, 1.0, gz1 + 0.072, 0xa8acb0, METAL, { gloss: 0.7 }, 0.008); S(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 10).rotateX(Math.PI / 2), 0x6a6a6a, METAL, gm, 0.94, gz1 + 0.047, [0, 0, 0], { gloss: 0.6 });
    S(new THREE.SphereGeometry(0.09, 10, 6).scale(1.4, 1, 0.12), shade(DC, 0.85), METAL, gm + 0.55, 0.45, gz1 + 0.041, [0, 0, 0], { gloss: 0.3 });
    if (late()) await breath();
    closeboard('z', HX1 + 5.05, gz1 + 0.05, FEN - 0.05, 1.2, -1, 0x7a5434, [gz1 + 0.1, gz1 + 2.0, gz1 + 4.0, gz1 + 6.0, FEN - 0.1]); }
  // the pavement, the kerb, the road, the lamp post, a car parked outside
  { const PV = 0xa8a49c;
    if (late()) await breath();
    Bx(60, 0.09, KERB - FEN - 0.05, -4, 0.045, (FEN + 0.05 + KERB) / 2, 0x7a766e, STONE, { gloss: 0.05 }, 0.004);             // (the bedding showing in the joints)
    const rows = 3, sd = (KERB - FEN - 0.05) / rows;
    if (late()) await breath();
    for (let x = -33.55; x < 25.6; x += 0.9) for (let r = 0; r < rows; r++) Bx(0.894, 0.012, sd - 0.006, x + 0.45, 0.096, FEN + 0.05 + sd * (r + 0.5), shade(PV, 0.93 + rnd() * 0.1), STONE, { gloss: 0.08 }, 0.003);
    const prof = [[-0.075, 0], [0.075, 0], [0.075, 0.1], [0.045, 0.14], [-0.075, 0.14]];
    if (late()) await breath();
    for (let x = -33.5; x < 26; x += 0.915) S(moulding(prof, 0.909), shade(0x8a8680, 0.94 + rnd() * 0.08), STONE, x + 0.4575, 0, KERB, [0, 0, 0], { gloss: 0.08, grain: XA });
    Bx(60, 0.02, 8, -4, 0.0, KERB + 4.08, 0x3c3e42, STONE, { gloss: 0.1 }, 0.004);
    for (let x = -32; x < 26; x += 3) Bx(1.6, 0.004, 0.1, x, 0.012, KERB + 4.1, 0xf2f2f0, PAINT, { gloss: 0.3 }, 0.0015);
    // a road gully by the kerb, a cover in the pavement
    { const gx = 0.4, gz = KERB + 0.3; Bx(0.5, 0.008, 0.34, gx, 0.014, gz, 0x2a2a2a, METAL, { gloss: 0.4 }, 0.003);
      for (let i = -5; i <= 5; i++) Bx(0.012, 0.006, 0.28, gx + i * 0.04, 0.019, gz, 0x111111, METAL, { gloss: 0.35 }, 0.002); }
    { const cx = -9.2, cz = FEN + 0.9; Bx(0.62, 0.006, 0.62, cx, 0.1, cz, 0x4a4a48, METAL, { gloss: 0.35 }, 0.003);
      for (let i = -4; i <= 4; i++) { Bx(0.56, 0.004, 0.012, cx, 0.104, cz + i * 0.06, 0x5a5a58, METAL, { gloss: 0.35 }, 0.0015); Bx(0.012, 0.004, 0.56, cx + i * 0.06, 0.104, cz, 0x5a5a58, METAL, { gloss: 0.35 }, 0.0015); } } }
  // the lamp post: a flared base with its access door, a tapering column, a collar, a swan-neck arm, the lantern
  { const lx = -5.0, lz = KERB - 0.35, G = 0x8a8e92, lo = { gloss: 0.5 };
    S(lath([[0.13, 0], [0.13, 0.55], [0.11, 0.6], [0.095, 0.64], [0.075, 6.0], [0.06, 6.0], [0, 6.0]], 16), G, METAL, lx, 0.1, lz, [0, 0, 0], lo);
    Bx(0.09, 0.3, 0.01, lx, 0.38, lz - 0.128, shade(G, 0.92), METAL, lo, 0.003); S(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 3).rotateX(Math.PI / 2), 0x2a2a2a, METAL, lx, 0.38, lz - 0.135, [0, 0, 0], lo);
    if (late()) await breath();
    S(ring(0.088, 0.012, 16, 6).rotateX(Math.PI / 2), shade(G, 0.9), METAL, lx, 2.6, lz, [0, 0, 0], lo);
    S(lath([[0.06, 0], [0.04, 0.04], [0, 0.06]], 12), G, METAL, lx, 6.1, lz, [0, 0, 0], lo);
    pipeRun(k, [[lx, 5.6, lz], [lx, 5.95, lz + 0.1], [lx, 6.05, lz + 0.4], [lx, 5.98, lz + 0.66]], 0.035, G, { kind: METAL, gloss: 0.5 });
    Bx(0.3, 0.1, 0.5, lx, 5.95, lz + 0.72, 0x5a5e62, METAL, lo, 0.02); Bx(0.26, 0.04, 0.44, lx, 5.885, lz + 0.72, 0xfff4d0, GLAZE, { gloss: 0.9 }, 0.015);
    k.halo(lx, 5.84, lz + 0.72, 1.0, 0xfff0c0); }
  const PC = (geo, col, m) => { if (m) geo.applyMatrix4(m); parts.push(part(geo, col)); };
  if (late()) await breath();
  car({ blockers: [], colliders: [] }, { add() {} }, { x: -3.2, z: KERB + 1.1, ry: Math.PI / 2, col: 0xeeeeee, kind: 'hatch' }, PC);
  // hedges along the far side of the road, so there's no edge
  if (late()) await breath();
  leafyHedge(k, -30, KERB + 8.4, 24, KERB + 9.4, 1.8);

  // street-level dressing: a painted plinth along the foot of the houses (green algae low down), the wheelie bins on the drive
  if (late()) await breath();
  for (const [a, b, z] of [[-6.6, 1.55, FZ], [2.65, 3.25, FZ], [3.35, HX1 - 0.2, FZ], [HX1 - 0.1, HX1 + 0.1, FZ], [-12.6, -7.55, HZ1 + 0.01], [-6.45, -6.6, HZ1 + 0.01]]) if (b > a) {
    Bx(b - a, 0.32, 0.05, (a + b) / 2, 0.16, z + 0.025, 0x6e6c66, STONE, { gloss: 0.1 }, 0.004); Bx(b - a, 0.03, 0.07, (a + b) / 2, 0.33, z + 0.035, 0x8a8880, STONE, { gloss: 0.15 }, 0.008);
    for (let x = a + 0.4; x < b - 0.3; x += 1.1 + rnd() * 0.8) Bx(0.12 + rnd() * 0.2, 0.1, 0.002, x, 0.06, z + 0.052, 0x55604a, STONE, { gloss: 0.05 }, 0.0008); }
  if (late()) await breath();
  for (const [i, x] of [HX1 + 2.9, HX1 + 3.6, HX1 + 4.3].entries()) { if (late()) await breath(); wheelieBin(k, { x, z: HZ1 + 0.9, ry: Math.PI, col: 0x2a2c2e, lidCol: [0x2e6a3a, 0x1f4f9f, 0x5a4a3a][i] }); }

  scene.add(new THREE.Mesh(mergeGeometries(parts, false), new THREE.MeshLambertMaterial({ vertexColors: true })));
  // the glass: a soft sky gradient with a diagonal sheen, half see-through so the nets still show behind
  const RT = canvasTex(128, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dfeaf4'); gr.addColorStop(0.45, '#9fb4c6'); gr.addColorStop(1, '#4a5a68'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(w * 0.15, h); g.lineTo(w * 0.45, h); g.lineTo(w * 0.95, 0); g.lineTo(w * 0.65, 0); g.fill(); });
  scene.add(new THREE.Mesh(mergeGeometries(refl, false), new THREE.MeshLambertMaterial({ map: RT, emissive: 0x4a5866, emissiveMap: RT, transparent: true, opacity: 0.55, depthWrite: false })));
}
