// Lidl from outside, built from the photo of a real one: a long, low box clad in white-grey panels with a flat roof,
// the glass front along the car park side and round the corner by the doors, a deep flat canopy over it, two tall logo
// pylons standing up on the roof (and a small logo by the door), steel bollards along the paving, a trolley bay with
// railings, then a wide tarmac car park: white bays, yellow-hatched disabled bays by the doors, tall lamp posts.
// You see it through the shop's front windows (real glass now) and from any free camera. It's all outside the shop and
// nobody walks out there, so none of it collides: it's drawn as a handful of merged meshes (the parts in the shop's own
// surface material, the cladding, the tarmac).
// Coordinates are the shop's after its aisles are widened (front glass at z 14.7, the foyer corner at x 14.4).
import * as THREE from './three.js'; import { MODE, asked } from './standin.js';
import { part } from '../geo.js';
import { mergeGeometries } from './three.js';
import { canvasTex } from './kit.js';
import { car, wheelchairTex } from './carpark.js';
import { leafyHedge, leafyBall, skyDome } from './outdoor.js';
import { groundPatch } from './ground.js';
import { sp, tag, moulding, turned, meshOf, WOOD, METAL, GLAZE, PAINT, STONE } from './surface.js';
import { frame, FACE, rod, trolley, bev } from './shopfit.js';
import { BRAND } from './packaging.js';
import { late, breath } from '../breath.js';

// where the lamps, the bays and the wheel tracks are, for the light and the ground out there (roomlight.js). The same sums as below
export const lidlYard = (x0) => { const XL = x0 - 0.25, XR = 14.6, ZF = 14.78, R1 = ZF + 4.25, BL = 4.8, posts = []; for (const x of [XL + 6, XL + 21, XR + 3]) for (const z of [R1 + BL + 3.2, R1 + BL * 3 + 9]) posts.push([x, z]);
  return { posts, head: 7.85, down: { x: XL + 2, x1: XR + 2.9, y: 3.58, z: ZF + 1.4 }, bay: XL, oil: [R1 + 1.5, R1 + BL + 9.8, R1 + BL * 2 + 8.2], tracks: [25.4, 26.6, 27.6, 28.8] }; };
export async function buildLidlExterior(k, scene, { x0, logo, logoSq }) {
  const parts = [], clad = [], panes = [], ek = { parts };      // (panes: the see-through glass of the doors)
  // a part in the shop's surface material (S), a box (SB), a rounded box (SV), a turned shape (TU)
  const S = (geo, col, kind, gloss, x, y, z, rot = [0, 0, 0]) => parts.push(sp(geo, col, kind, [x, y, z], rot, { gloss }));
  const SB = (w, h, d, x, y, z, col, kind = PAINT, gloss) => S(new THREE.BoxGeometry(w, h, d), col, kind, gloss, x, y, z);
  const SV = (w, h, d, r, x, y, z, col, kind = PAINT, gloss) => S(bev(w, h, d, r), col, kind, gloss, x, y, z);
  const TU = (pts, seg, x, y, z, col, kind = METAL, gloss) => S(turned(pts, seg), col, kind, gloss, x, y, z);
  // a box of cladding panels (UVs in metres)
  const CB = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const n = f * 4 + i; uv.setXY(n, uv.getX(n) * dims[f][0] / 4, uv.getY(n) * dims[f][1] / 4); }
    g.translate(x, y, z); clad.push(g.toNonIndexed()); };
  // a frame whose parts stand on y0 (shopfit's builders work from the floor up)
  const raised = (put, y0) => { const f = (g, c, kd, gl, lx, y, lz, r) => put(g, c, kd, gl, lx, y + y0, lz, r); f.at = put.at; f.ry = put.ry; f.k = put.k; return f; };
  const XL = x0 - 0.25, XR = 14.6, ZB = -14.95, ZF = 14.78, HT = 5.2;
  const WHITE = 0xf2f4f5, GREY = 0xc4c9ce, DGREY = 0x3a3f45, STEEL = 0x9aa1a8, GLASS = 0x2c3a46, BLUE = 0x1e4ea8, LINE = 0xf2f2f0, YEL = 0xf4c20d, ALU = 0xb4b9be, PAVE = 0xb0aca6;
  const CD = 2.8, CY = 3.62, CT = 0.75, PV = 0.12;      // the canopy's depth, underside and thickness; the paving's top

  // ---------------------------------------------------------------- the box: clad walls, the flat roof, the coping, the plinth
  CB(0.14, HT, ZF - ZB, XL, HT / 2, (ZB + ZF) / 2);                         // left end
  CB(XR - XL, HT, 0.14, (XL + XR) / 2, HT / 2, ZB);                         // back
  CB(0.14, HT, 9.0 - ZB, XR, HT / 2, (ZB + 9.0) / 2);                       // right side, up to the corner glass
  CB(XR - XL + 0.14, HT - CY, 0.14, (XL + XR) / 2, (HT + CY) / 2, ZF + 0.07);      // the front above the canopy (in front of the shop's own wall)
  CB(0.14, HT - CY, ZF - 9.0, XR, (HT + CY) / 2, (9.0 + ZF) / 2);
  SB(XR - XL - 0.14, 0.1, ZF - ZB - 0.07, (XL + XR) / 2, HT - 0.12, (ZB + 0.07 + ZF) / 2, 0x8a8e92, STONE, 0.1);      // the roof, inside the parapet
  // the coping along the parapet: a rounded aluminium cap with a drip lip down each face
  for (const [w, d, x, z, ax] of [[XR - XL + 0.3, 0.3, (XL + XR) / 2, ZF + 0.07, 'x'], [XR - XL + 0.3, 0.3, (XL + XR) / 2, ZB, 'x'], [0.3, ZF - ZB, XL, (ZB + ZF) / 2, 'z'], [0.3, ZF - ZB, XR, (ZB + ZF) / 2, 'z']]) {
    SV(w, 0.1, d, 0.025, x, HT + 0.05, z, GREY, METAL, 0.5);
    for (const s of [-1, 1]) if (ax === 'x') SV(w, 0.06, 0.012, 0.004, x, HT - 0.02, z + s * (d / 2 - 0.006), GREY, METAL, 0.5); else SV(0.012, 0.06, d, 0.004, x + s * (w / 2 - 0.006), HT - 0.02, z, GREY, METAL, 0.5);
  }
  // a dark plinth along the back and the ends, with a chamfered top
  SV(XR - XL + 0.28, 0.3, 0.06, 0.012, (XL + XR) / 2, 0.15, ZB - 0.1, DGREY, PAINT, 0.25); SV(0.06, 0.3, ZF - ZB + 0.1, 0.012, XL - 0.1, 0.15, (ZB + ZF) / 2 - 0.05, DGREY, PAINT, 0.25);
  SV(0.06, 0.3, 9.0 - ZB - 0.2, 0.012, XR + 0.1, 0.15, (ZB + 9.0) / 2 - 0.1, DGREY, PAINT, 0.25);
  // folded corner flashings up the back corners, screwed on
  for (const [cx, sx] of [[XL - 0.07, -1], [XR + 0.07, 1]]) { SV(0.14, HT - 0.32, 0.008, 0.003, cx - sx * 0.06, 0.31 + (HT - 0.32) / 2, ZB - 0.075, GREY, METAL, 0.45); SV(0.008, HT - 0.32, 0.14, 0.003, cx + sx * 0.004, 0.31 + (HT - 0.32) / 2, ZB - 0.07 + 0.06, GREY, METAL, 0.45);
    for (let y = 0.6; y < HT - 0.2; y += 0.9) S(rod(0.006, 0.004, 'z', 6), 0x8a8e94, METAL, 0.6, cx - sx * 0.1, y, ZB - 0.081); }
  // rainwater downpipes: a hopper under the coping, the pipe in brackets, down into a gully at the foot
  const downpipe = (x, z, nx, nz) => {      // (n: out of the wall)
    const px = x + nx * 0.13, pz = z + nz * 0.13, ry = nx ? Math.PI / 2 : 0;
    S(bev(0.22, 0.2, 0.16, 0.015), DGREY, PAINT, 0.35, px, HT - 0.18, pz, [0, ry, 0]);
    S(rod(0.045, HT - 0.36, 'y', 12), DGREY, PAINT, 0.35, px, 0.07 + (HT - 0.36) / 2, pz);
    for (let y = 0.8; y < HT - 0.4; y += 1.2) { S(rod(0.052, 0.04, 'y', 12), DGREY, PAINT, 0.35, px, y, pz); S(bev(0.04, 0.04, 0.1, 0.006), DGREY, PAINT, 0.35, x + nx * 0.06, y, z + nz * 0.06, [0, ry, 0]); }
    const gx = x + nx * 0.21, gz = z + nz * 0.21;      // (down into a back-inlet gully with a grate)
    SV(0.3, 0.08, 0.3, 0.01, gx, 0.04, gz, 0x55585c, STONE, 0.2); for (let a = -0.09; a <= 0.091; a += 0.045) SV(nx ? 0.2 : 0.02, 0.006, nx ? 0.02 : 0.2, 0.002, gx + (nx ? 0.02 * nx : a), 0.083, gz + (nx ? a : 0.02 * nz), 0x1c1e20, METAL, 0.45);
  };
  for (const x of [XL + 3, XL + 15, XR - 3]) downpipe(x, ZB - 0.07, 0, -1);
  for (const z of [ZB + 5, ZF - 7]) downpipe(XL - 0.07, z, -1, 0);
  // extract cowls on the roof
  for (const [x, z] of [[XL + 6, -4], [XL + 14, -9], [XR - 5, -2], [XR - 8, -10]]) { SV(0.7, 0.3, 0.7, 0.03, x, HT - 0.07 + 0.15, z, 0x9aa0a6, METAL, 0.5);
    TU([[0, 0], [0.18, 0], [0.18, 0.5], [0.26, 0.56], [0.26, 0.6], [0, 0.6]], 16, x, HT + 0.08, z, 0xb0b5ba, METAL, 0.6); TU([[0, 0], [0.3, 0], [0.3, 0.03], [0.2, 0.12], [0, 0.16]], 16, x, HT + 0.67, z, 0xb0b5ba, METAL, 0.6); }

  // ---------------------------------------------------------------- the glass: the band along the front, the corner by the doors
  // (the shop's own windows are the bottom 2.2m of the front, framed by the shop; above them a dark glass band runs up to
  // the canopy, in box-section mullions with pressure caps)
  { const g0 = XL + 0.07, g1 = XR - 0.03, gz = ZF + 0.06, gh = CY - 2.24;
    SB(g1 - g0 - 0.04, gh, 0.02, (g0 + g1) / 2, 2.24 + gh / 2, gz, GLASS, GLAZE, 0.95);      // (its ends inside the end mullions)
    const n = Math.round((g1 - g0) / 2.4);
    for (let i = 0; i <= n; i++) { const x = g0 + 0.04 + i * (g1 - g0 - 0.08) / n;
      SV(0.08, gh, 0.12, 0.006, x, 2.24 + gh / 2, gz, DGREY, METAL, 0.45); SV(0.05, gh, 0.025, 0.005, x, 2.24 + gh / 2, gz + 0.0725, 0x2a2e33, METAL, 0.5); }
    SV(g1 - g0, 0.06, 0.12, 0.008, (g0 + g1) / 2, 2.21, gz, DGREY, METAL, 0.45);       // the sill rail, its sloped cill
    S(moulding([[0, 0], [0.05, 0], [0.05, 0.012], [0, 0.03]], g1 - g0), DGREY, METAL, 0.45, (g0 + g1) / 2, 2.24, gz + 0.06);
  }
  // the corner: dark glass in black box frames, the transom, the sliding doors in the middle under their operator box
  { const gx = XR + 0.02, zs = [9.04, 10.55, 13.05, ZF + 0.02], dz = 11.8, dy = 2.6;
    for (const [za, zb, y0] of [[9.04, 10.55, PV], [13.05, ZF + 0.02, PV], [10.55, 13.05, dy]]) SB(0.02, CY - y0, zb - za, gx, (y0 + CY) / 2, (za + zb) / 2, GLASS, GLAZE, 0.95);
    for (const z of zs) { SV(0.1, CY - PV, 0.08, 0.006, gx, (PV + CY) / 2, z, DGREY, METAL, 0.45); SV(0.025, CY - PV, 0.05, 0.005, gx + 0.0625, (PV + CY) / 2, z, 0x2a2e33, METAL, 0.5); }
    SV(0.12, 0.08, ZF + 0.02 - 9.04, 0.008, gx, dy, (9.04 + ZF + 0.02) / 2, DGREY, METAL, 0.45);
    // the operator box over the doors, its sensor; the leaves (aluminium frames, glass, a kick rail), a threshold plate
    SV(0.2, 0.22, 2.7, 0.02, XR + 0.17, dy + 0.11, dz, 0x2e3237, METAL, 0.5); SV(0.06, 0.04, 0.14, 0.01, XR + 0.22, dy - 0.02, dz, 0x1a1c1e, PAINT, 0.6);
    const y0 = PV + 0.012;      // (the leaves slide in front of the fixed panes, on the threshold)
    for (const s of [-1, 1]) { const za = dz, zb = dz + s * 1.25, zc = (za + zb) / 2, w = Math.abs(zb - za), lx = XR + 0.13;
      { const g = new THREE.PlaneGeometry(w - 0.1, dy - y0 - 0.2); g.rotateY(Math.PI / 2); g.translate(lx, y0 + 0.12 + (dy - y0 - 0.2) / 2, zc); panes.push(g); }      // (real glass: the foyer's behind it)
      for (const z of [za + s * 0.025, zb - s * 0.025]) SV(0.06, dy - y0, 0.05, 0.006, lx, (y0 + dy) / 2, z, ALU, METAL, 0.6);
      SV(0.06, 0.12, w - 0.1, 0.006, lx, y0 + 0.06, zc, ALU, METAL, 0.6); SV(0.06, 0.08, w - 0.1, 0.006, lx, dy - 0.04, zc, ALU, METAL, 0.6); }
    SV(0.18, 0.012, 2.42, 0.004, XR + 0.16, PV + 0.006, dz, 0x8a8e94, METAL, 0.55);
    // the small logo on a panel on the glass by the door
    SV(0.03, 0.34, 1.1, 0.006, gx + 0.025, 2.85, 9.8, BLUE, PAINT, 0.4);
  }
  if (late()) await breath(); k.label(BRAND, 1.0, 0.24, [XR + 0.0615, 2.85, 9.8], [0, Math.PI / 2, 0], { tex: logo(), glow: true });

  // ---------------------------------------------------------------- the canopy: deep and flat, along the front and round the corner
  // (a white body, the fascia with its grey band and coping, panel joints and recessed downlights underneath, steel columns)
  { const fz = ZF + CD, sx = XR + CD, CZ = ZF + 0.14, fd = CD - 0.14, sw = CD - 0.07, sl = CZ - 8.6;      // (the front part from the cladding's face, the side part from the side cladding's)
    SB(sx - XL, CT, fd, (XL + sx) / 2, CY + CT / 2, CZ + fd / 2, WHITE, PAINT, 0.35);
    SB(sw, CT, sl, XR + 0.07 + sw / 2, CY + CT / 2, 8.6 + sl / 2, WHITE, PAINT, 0.35);
    SV(sx - XL + 0.08, CT + 0.02, 0.04, 0.012, (XL + sx) / 2, CY + CT / 2, fz + 0.02, WHITE, PAINT, 0.45);
    SV(0.04, CT + 0.02, fz - 8.6, 0.012, sx + 0.02, CY + CT / 2, (8.6 + fz) / 2, WHITE, PAINT, 0.45);
    SV(0.04, CT + 0.02, fd, 0.012, XL - 0.02, CY + CT / 2, CZ + fd / 2, WHITE, PAINT, 0.45);
    SV(sw, CT + 0.02, 0.04, 0.012, XR + 0.07 + sw / 2, CY + CT / 2, 8.58, WHITE, PAINT, 0.45);
    SV(sx - XL + 0.06, CT * 0.55, 0.012, 0.004, (XL + sx) / 2, CY + CT * 0.55, fz + 0.046, GREY, METAL, 0.5);
    SV(0.012, CT * 0.55, fz - 8.62, 0.004, sx + 0.046, CY + CT * 0.55, (8.62 + fz) / 2, GREY, METAL, 0.5);
    SV(sx - XL + 0.12, 0.03, 0.1, 0.01, (XL + sx) / 2, CY + CT + 0.025, fz + 0.01, GREY, METAL, 0.5);
    SV(0.1, 0.03, fz - 8.6, 0.01, sx + 0.01, CY + CT + 0.025, (8.6 + fz) / 2, GREY, METAL, 0.5);
    for (const t of [1 / 3, 2 / 3]) { SB(sx - XL, 0.004, 0.012, (XL + sx) / 2, CY - 0.002, CZ + fd * t, 0xb8bcc0); SB(0.012, 0.004, sl, XR + 0.07 + sw * t, CY - 0.002, 8.6 + sl / 2, 0xb8bcc0); }
    for (let x = XL + 1.25; x < sx - 0.2; x += 1.5) SB(0.012, 0.006, fd, x, CY - 0.003, CZ + fd / 2, 0xb8bcc0);
    for (let z = 8.85 + 1.5; z < CZ - 0.1; z += 1.5) SB(sw - 0.05, 0.006, 0.012, XR + 0.12 + (sw - 0.05) / 2, CY - 0.003, z, 0xb8bcc0);
    const downlight = (x, z) => { S(rod(0.1, 0.012, 'y', 18), 0xdedfe0, METAL, 0.6, x, CY - 0.006, z); S(rod(0.075, 0.004, 'y', 18), 0xfff6e0, GLAZE, 0.9, x, CY - 0.014, z); k.halo(x, CY - 0.05, z, 0.5, 0xfff8e8); };
    for (let x = XL + 2; x < sx; x += 3) downlight(x, ZF + CD * 0.5);
    for (let z = 9.6; z < ZF; z += 3) downlight(XR + CD * 0.5, z);
    // slim steel columns holding the corner up: base plates bolted to the paving, cap plates under the canopy
    for (const [x, z] of [[sx - 0.2, fz - 0.2], [XL + 12, fz - 0.2], [sx - 0.2, 9.4]]) {
      SV(0.3, 0.02, 0.3, 0.004, x, PV + 0.01, z, 0x8a9096, METAL, 0.5);
      for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) S(rod(0.014, 0.02, 'y', 6), 0x6a7076, METAL, 0.6, x + a * 0.11, PV + 0.03, z + b * 0.11);
      TU([[0.11, 0], [0.11, 0.04], [0.09, 0.08], [0.09, CY - PV - 0.12], [0.1, CY - PV - 0.08], [0.1, CY - PV - 0.02], [0, CY - PV - 0.02]], 16, x, PV + 0.02, z, STEEL, METAL, 0.7);
      SV(0.26, 0.02, 0.26, 0.004, x, CY - 0.01, z, 0x8a9096, METAL, 0.5);
    }
  }

  // ---------------------------------------------------------------- the logos: two tall pylons on the roof, set back from the edge
  // (a rounded blue box in an aluminium frame, up on two steel posts with braces back to the roof)
  for (const x of [XL + 9, XR - 2.2]) { const z = ZF - 0.3, yb = HT + 0.55, yc = yb + 1.25, rt = HT - 0.07;
    SV(2.3, 2.5, 0.3, 0.04, x, yc, z, BLUE, PAINT, 0.45);
    for (const e of [-1, 1]) { SV(2.38, 0.05, 0.34, 0.015, x, yc + e * 1.265, z, ALU, METAL, 0.6); SV(0.05, 2.48, 0.34, 0.015, x + e * 1.175, yc, z, ALU, METAL, 0.6); }
    for (const e of [-1, 1]) { const px = x + e * 0.8;
      SV(0.3, 0.02, 0.3, 0.004, px, rt + 0.01, z, 0x8a9096, METAL, 0.5); SV(0.12, yb - rt + 0.01, 0.12, 0.01, px, (rt + yb) / 2 + 0.005, z, 0x6e757c, METAL, 0.5);
      SV(0.2, 0.02, 0.2, 0.004, px, rt + 0.01, z - 0.6, 0x8a9096, METAL, 0.5);
      S(rod(0.025, 0.74, 'y', 8), 0x6e757c, METAL, 0.5, px, rt + 0.27, z - 0.33, [Math.atan2(0.54, 0.5), 0, 0]); }
    for (const [dz, r] of [[0.16, 0], [-0.16, Math.PI]]) k.label(BRAND, 2.28, 2.46, [x, yc, z + dz], [0, r, 0], { tex: logoSq(), glow: true });      // (the square logo filling the face, inside the frame)
  }

  // ---------------------------------------------------------------- the paving under the canopy, its kerbs, the bollards
  const BZ = ZF + CD + 0.25, KZ = ZF + CD + 0.5, KX = XR + CD + 0.5;      // (the bollard line; the kerbs' outer edges)
  { const fx0 = XL - 0.2;
    SB(KX - fx0 - 0.15, PV, KZ - 0.15 - ZF, (fx0 + KX - 0.15) / 2, PV / 2, (ZF + KZ - 0.15) / 2, PAVE, STONE, 0.15);
    SB(KX - 0.15 - XR, PV, ZF - 9.0, (XR + KX - 0.15) / 2, PV / 2, (9.0 + ZF) / 2, PAVE, STONE, 0.15);
    // (joints between the 600 slabs: the long ones a hair lower than the cross ones)
    for (let z = ZF + 0.6; z < KZ - 0.2; z += 0.6) SB(KX - fx0 - 0.15, 0.002, 0.008, (fx0 + KX - 0.15) / 2, PV + 0.0005, z, 0x8e8a84, STONE, 0.1);
    for (let x = fx0 + 0.6; x < KX - 0.2; x += 0.6) SB(0.008, 0.003, KZ - 0.15 - ZF, x, PV + 0.001, (ZF + KZ - 0.15) / 2, 0x8e8a84, STONE, 0.1);
    for (let x = XR + 0.6; x < KX - 0.2; x += 0.6) SB(0.008, 0.002, ZF - 9.0, x, PV + 0.0005, (9.0 + ZF) / 2, 0x8e8a84, STONE, 0.1);
    for (let z = 9.0 + 0.6; z < ZF - 0.05; z += 0.6) SB(KX - 0.15 - XR, 0.003, 0.008, (XR + KX - 0.15) / 2, PV + 0.001, z, 0x8e8a84, STONE, 0.1);
    // kerbs: a half-battered profile along the front, down the side, across the end
    const KP = [[0, 0], [0.15, 0], [0.15, 0.08], [0.11, 0.125], [0, 0.125]], KC = 0xc8c4bc;
    S(moulding(KP, KX - fx0), KC, STONE, 0.15, (fx0 + KX) / 2, 0, KZ - 0.15);
    frame(ek, KX - 0.15, (9.0 + KZ - 0.15) / 2, FACE.px)(moulding(KP, KZ - 0.15 - 9.0), KC, STONE, 0.15, 0, 0, 0);
    frame(ek, (XR + 0.07 + KX - 0.15) / 2, 9.0, FACE.nz)(moulding(KP, KX - 0.22 - XR), KC, STONE, 0.15, 0, 0, 0);
    frame(ek, fx0, (ZF + KZ) / 2, FACE.nx)(moulding(KP, KZ - ZF), KC, STONE, 0.15, 0, 0, 0);
  }
  // bollards: stainless, a domed top, a reflective band, a flange bolted down
  const bollard = (x, z) => { TU([[0.1, 0], [0.1, 0.01], [0.08, 0.022], [0, 0.022]], 16, x, PV, z, 0x8a9096, METAL, 0.6);
    TU([[0.07, 0], [0.07, 0.92], [0.066, 0.955], [0.05, 0.985], [0.025, 0.998], [0, 1.0]], 16, x, PV + 0.02, z, 0xc8ccd0, METAL, 0.85);
    S(rod(0.0715, 0.05, 'y', 16), 0xeeeeea, PAINT, 0.7, x, PV + 0.84, z); S(rod(0.0712, 0.012, 'y', 16), 0x2a2c2e, PAINT, 0.4, x, PV + 0.8, z); };
  if (late()) await breath(); for (let x = XL + 1; x < XR + CD; x += 1.5) bollard(x, BZ);
  for (let z = 9.5; z < BZ; z += 1.5) bollard(XR + CD + 0.25, z);

  // ---------------------------------------------------------------- the trolley bay: rails round three sides, two rows nested up
  { const tx0 = 2.5, tx1 = 9.5, tz0 = ZF + 0.3, tz1 = ZF + CD - 0.3;
    const post = (x, z) => { TU([[0.06, 0], [0.06, 0.008], [0.03, 0.02], [0, 0.02]], 12, x, PV, z, 0x8a9096, METAL, 0.6); S(rod(0.024, 1.0 - PV, 'y', 12), 0xc0c4c8, METAL, 0.8, x, PV + (1.0 - PV) / 2, z);
      S(new THREE.SphereGeometry(0.026, 12, 6), 0xc0c4c8, METAL, 0.8, x, 1.0, z); };
    if (late()) await breath(); for (const z of [tz0, tz1]) { for (let x = tx0; x <= tx1 + 0.01; x += (tx1 - tx0) / 4) post(x, z);
      S(rod(0.024, tx1 - tx0, 'x', 12), 0xc0c4c8, METAL, 0.8, (tx0 + tx1) / 2, 1.0, z); S(rod(0.018, tx1 - tx0, 'x', 10), 0xc0c4c8, METAL, 0.8, (tx0 + tx1) / 2, 0.55, z); }
    S(rod(0.024, tz1 - tz0, 'z', 12), 0xc0c4c8, METAL, 0.8, tx0, 1.0, (tz0 + tz1) / 2); S(rod(0.018, tz1 - tz0, 'z', 10), 0xc0c4c8, METAL, 0.8, tx0, 0.55, (tz0 + tz1) / 2);
    post(tx0, (tz0 + tz1) / 2);
    if (late()) await breath(); for (const z of [tz0 + 0.55, tz1 - 0.55]) { if (late()) await breath(); const put = raised(frame(ek, tx0 + 0.62, z, FACE.px), PV); for (let i = 0; i < 12; i++) { if (late()) await breath(); trolley(put, i * 0.31); } }      // (nested, handles out: 31cm apart, so the wires of one don't lie exactly on the next one's)
    SV(0.02, 0.26, 0.96, 0.005, tx0 - 0.035, 1.16, (tz0 + tz1) / 2, BLUE, PAINT, 0.4);      // the sign's board on the end rail, on two clamps
    for (const s of [-1, 1]) SV(0.03, 0.05, 0.04, 0.006, tx0 - 0.02, 1.03, (tz0 + tz1) / 2 + s * 0.35, 0x6a7076, METAL, 0.5);
    k.label('TROLLEYS', 0.9, 0.22, [tx0 - 0.0455, 1.16, (tz0 + tz1) / 2], [0, -Math.PI / 2, 0], { bg: '#1e4ea8', fg: '#ffd400', border: null, size: 70 });
  }

  // ---------------------------------------------------------------- the car park
  const TAR = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3e4044'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 44 + Math.floor(Math.random() * 46); g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } });
  TAR.wrapS = TAR.wrapT = THREE.RepeatWrapping; TAR.repeat.set(24, 16);
  const PX0 = XL - 14, PX1 = XR + 24, PZ0 = ZB - 4, PZ1 = ZF + 34;
  { const g = new THREE.PlaneGeometry(PX1 - PX0, PZ1 - PZ0); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: TAR })); m.material.userData.rlKind = 'tar'; m.position.set((PX0 + PX1) / 2, -0.01, (PZ0 + PZ1) / 2); scene.add(m); }
  // the fields round about (ground.js: rough grass in long gentle swells, only rising, flat under the car park's edge)
  if (late()) await breath(); groundPatch(k, { x0: -200, z0: -200, x1: 200, z1: 200, y: -0.04, step: 4, amp: 0.14, bias: 0, wave: 7, seed: 51, edge: 0, kind: 'rough', tile: 1.6, flat: [{ x0: PX0, z0: PZ0, x1: PX1, z1: PZ1, pad: 6 }] });
  // painted lines (the bay lines 4mm thick, the long lines across their ends 6mm, so they don't fight where they cross)
  const line = (xa, za, xb, zb, c = LINE, w = 0.1, t = 0.004) => { const L = Math.hypot(xb - xa, zb - za), g = new THREE.BoxGeometry(w, t, L); g.rotateY(Math.atan2(xb - xa, zb - za)); g.translate((xa + xb) / 2, t / 2, (za + zb) / 2); parts.push(sp(g, c, PAINT, undefined, undefined, { gloss: 0.3 })); };
  // rows of bays: the first along the front (disabled bays by the doors), then back-to-back rows over the aisle
  const R1 = BZ + 1.2, BL = 4.8, BW = 2.5, dx0 = XR - 9.5, dx1 = dx0 + 3 * 3.7 - 1.2;
  if (late()) await breath(); for (let x = XL; x <= XR + 10; x += BW) if (x < dx0 - 0.1 || x > dx1 + 0.1) line(x, R1, x, R1 + BL);
  for (const z0 of [R1 + BL + 6.5, R1 + BL * 2 + 6.5]) { for (let x = XL; x <= XR + 10; x += BW) line(x, z0 + 0.05, x, z0 + BL - 0.05); line(XL - 0.05, z0, XR + 10.05, z0, LINE, 0.1, 0.006); }
  line(XL - 0.05, R1 + BL * 3 + 6.5, XR + 10.05, R1 + BL * 3 + 6.5, LINE, 0.1, 0.006);
  // the disabled bays: yellow boxes with hatched gaps between, a wheelchair painted in each
  { const hatch = canvasTex(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#f4c20d'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.lineWidth = 6; for (let y = -w; y < h; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + w); g.stroke(); } });
    const hm = new THREE.MeshLambertMaterial({ map: hatch, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    for (let i = 0; i < 3; i++) { const x = dx0 + i * 3.7;
      line(x, R1, x, R1 + BL - 0.06, YEL, 0.12); line(x + 2.5, R1, x + 2.5, R1 + BL - 0.06, YEL, 0.12); line(x - 0.06, R1 + BL, x + 2.56, R1 + BL, YEL, 0.12, 0.006);
      k.label('wheelchair', 1.3, 1.3, [x + 1.25, 0.012, R1 + BL * 0.55], [-Math.PI / 2, 0, 0], { tex: wheelchairTex('#f4c20d'), see: true });
      if (i < 2) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, BL), hm); m.rotation.x = -Math.PI / 2; m.position.set(x + 3.1, 0.008, R1 + BL / 2); scene.add(m); } }
    // the walkway across to the doors, hatched too
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 6.2), hm); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(XR + 4.5, 0.008, R1 + BL + 2.0); scene.add(m);
  }
  // arrows painted in the aisle, gully grates by the kerb
  { const sh = new THREE.Shape([[-0.12, -1.2], [0.12, -1.2], [0.12, 0.2], [0.4, 0.2], [0, 1.2], [-0.4, 0.2], [-0.12, 0.2]].map(([a, b]) => new THREE.Vector2(a, b)));
    for (const [x, z, r] of [[XL + 12, R1 + BL + 1.6, -Math.PI / 2], [XL + 28, R1 + BL + 4.9, Math.PI / 2]]) { const b = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false }); b.rotateX(-Math.PI / 2); b.rotateY(r); b.translate(x, 0, z); parts.push(sp(b, LINE, PAINT, undefined, undefined, { gloss: 0.3 })); }
    for (const x of [XL + 4, XL + 16.5, XR - 1.5]) { SV(0.5, 0.012, 0.36, 0.004, x, 0.002, KZ + 0.3, 0x2a2c2e, METAL, 0.4);
      for (let a = -0.18; a <= 0.181; a += 0.06) SB(0.03, 0.006, 0.28, x + a, 0.009, KZ + 0.3, 0x1c1e20, METAL, 0.45); }
  }
  // tall lamp posts: a concrete collar, a tapered pole with a base shroud and an access door, two curved arms, the lanterns
  for (const x of [XL + 6, XL + 21, XR + 3]) for (const z of [R1 + BL + 3.2, R1 + BL * 3 + 9]) {
    TU([[0.32, 0], [0.32, 0.05], [0.28, 0.1], [0, 0.1]], 18, x, -0.01, z, 0xa8a49c, STONE, 0.15);
    TU([[0.2, 0], [0.2, 0.03], [0.16, 0.08], [0.13, 0.62], [0.12, 0.66], [0, 0.66]], 18, x, 0.09, z, 0x7e848a, METAL, 0.5);
    TU([[0.11, 0], [0.105, 3], [0.085, 6], [0.07, 7.55], [0.075, 7.6], [0.075, 7.66], [0, 7.7]], 14, x, 0.09, z, 0x8a9096, METAL, 0.55);
    SV(0.07, 0.3, 0.012, 0.005, x, 1.1, z + 0.105, 0x7e848a, METAL, 0.5);
    k.nightPool(x, 0.012, z, 15, 0xffe6b0);      // (the light on the tarmac under each post at night: a baked decal, no real light)
    for (const s of [-1, 1]) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 7.45, 0), new THREE.Vector3(s * 0.15, 7.98, 0), new THREE.Vector3(s * 0.85, 7.98, 0));
      S(new THREE.TubeGeometry(c, 12, 0.035, 8), 0x8a9096, METAL, 0.55, x, 0, z);
      SV(0.62, 0.1, 0.3, 0.035, x + s * 1.12, 7.96, z, DGREY, METAL, 0.45); SV(0.5, 0.012, 0.22, 0.004, x + s * 1.12, 7.905, z, 0xfff4d0, GLAZE, 0.9);
      SV(0.08, 0.05, 0.08, 0.01, x + s * 0.83, 7.98, z, DGREY, METAL, 0.45);
      k.halo(x + s * 1.12, 7.8, z, 1.3, 0xfff0c0); }
  }
  // cars in some of the bays (no plates and nothing solid out here: a stand-in kit and scene for the car builder; the
  // nearest is 6.5m from the glass, so built without the bits too fine to see from there: carpark.js car's far)
  let paint = 0;      // (this car's own colour: what's what on it goes by colour, so the paint and glass can have the sky in them)
  const MADE = { 0x1a2430: [GLAZE, 0.95], 0xc8ccd2: [METAL, 0.85], 0xe0e4e8: [GLAZE, 0.8], 0xe8ecf2: [METAL, 0.9], 0x9aa0a6: [METAL, 0.7], 0xb8bcc2: [METAL, 0.75], 0xc0141c: [GLAZE, 0.8], 0xf0a020: [GLAZE, 0.8] };
  const P = (geo, col, m) => { if (m) geo.applyMatrix4(m); const g = part(geo, col), w = col === paint ? [PAINT, 0.9] : MADE[col] || [PAINT, 0.2]; parts.push(tag(g, w[0], w[1])); }, none = { blockers: [], colliders: [], label() {}, halo() {} }, noScene = { add() {} };
  const cols = [0xb8bcc2, 0x2a5aa8, 0x1a1a1c, 0xf2f2f0, 0x8a1a24, 0x5a5e64, 0x2e5a3a, 0xc8c8c4];
  if (late()) await breath(); [[0, 'hatch'], [2, 'saloon'], [3, 'suv'], [6, 'estate'], [9, 'hatch'], [11, 'saloon']].forEach(([i, kind], n) => { paint = cols[n]; car(none, noScene, { x: XL + BW * (i + 0.5), z: R1 + BL / 2, ry: 0, col: cols[n], kind, far: true }, P); });
  if (late()) await breath(); [[1, 'saloon'], [4, 'hatch'], [5, 'suv'], [8, 'hatch'], [12, 'estate']].forEach(([i, kind], n) => { paint = cols[(n + 3) % 8]; car(none, noScene, { x: XL + BW * (i + 0.5), z: R1 + BL * 1.5 + 6.5, ry: Math.PI, col: cols[(n + 3) % 8], kind, far: true }, P); });
  if (late()) await breath(); [[2, 'hatch'], [7, 'saloon'], [10, 'suv']].forEach(([i, kind], n) => { paint = cols[(n + 5) % 8]; car(none, noScene, { x: XL + BW * (i + 0.5), z: R1 + BL * 2.5 + 6.5, ry: 0, col: cols[(n + 5) % 8], kind, far: true }, P); });
  // a hedge and trees round the edge (trees staked and tied), a green weldmesh fence beyond
  if (late()) await breath(); leafyHedge(k, PX0 + 1, PZ1 - 2.2, PX1 - 1, PZ1 - 1, 1.6);
  const tree = (x, z, ht) => { TU([[0.24, 0], [0.19, 0.06], [0.15, 0.25], [0.13, 1.6], [0.11, ht - 1.0], [0.06, ht], [0, ht + 0.1]], 10, x, 0, z, 0x4a3524, WOOD, 0.15);
    for (const [a, l] of [[0.7, 1.3], [-0.8, 1.1], [2.4, 1.2]]) S(rod(0.045, l, 'y', 6), 0x4a3524, WOOD, 0.15, x + Math.cos(a) * 0.3, ht - 0.7, z + Math.sin(a) * 0.3, [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7]);
    for (const s of [-1, 1]) S(rod(0.03, 1.5, 'y', 8), 0x8a6a48, WOOD, 0.1, x + s * 0.38, 0.75, z);
    SV(0.84, 0.05, 0.03, 0.008, x, 1.3, z + 0.045, 0x8a6a48, WOOD, 0.1); SV(0.16, 0.05, 0.3, 0.01, x, 1.3, z, 0x1a1a1a, PAINT, 0.2); };
  if (late()) await breath(); for (const x of [PX0 + 4, PX0 + 16, PX1 - 12, PX1 - 3]) { tree(x, PZ1 - 3.5, 4.2); leafyBall(k, x, 4.6, PZ1 - 3.5, 1.6, { n: 30, r: 0.18 }); }
  if (late()) await breath(); for (const z of [ZB, ZF + 10]) { tree(PX1 - 3, z, 4.0); leafyBall(k, PX1 - 3, 4.4, z, 1.5, { n: 30, r: 0.18 }); }
  { const fz = PZ1 - 0.4, FG = 0x2e5a3a, n = Math.round((PX1 - PX0 - 1) / 2.5), pw = (PX1 - PX0 - 1) / n;
    if (late()) await breath(); for (let i = 0; i <= n; i++) { if (late()) await breath(); const x = PX0 + 0.5 + i * pw; SV(0.06, 1.9, 0.06, 0.006, x, 0.95, fz, FG, PAINT, 0.4); SV(0.07, 0.02, 0.07, 0.006, x, 1.91, fz, FG, PAINT, 0.4); }
    for (let i = 0; i < n; i++) { const x0p = PX0 + 0.5 + i * pw + 0.04, x1p = x0p + pw - 0.08;
      for (const y of [0.1, 0.62, 0.64, 1.2, 1.78]) S(rod(0.0035, x1p - x0p, 'x', 4, true), FG, PAINT, 0.4, (x0p + x1p) / 2, y, fz + 0.035);
      for (let x = x0p + 0.1; x < x1p - 0.05; x += 0.2) S(rod(0.003, 1.7, 'y', 4, true), FG, PAINT, 0.4, x, 0.95, fz + 0.04);
      for (const y of [0.3, 1.0, 1.6]) SV(0.03, 0.04, 0.03, 0.005, x0p - 0.02, y, fz + 0.035, 0x1a1a1a, METAL, 0.4); }
  }

  // ---------------------------------------------------------------- finish: one mesh of parts, one of cladding, the sky
  // (in 12m squares of the ground, each its own mesh: what's behind you or off to one side isn't drawn. It was one
  // mesh of 380k triangles, drawn whenever any bit of it was in view: from almost anywhere in the shop)
  { const any = parts.some(g => g.attributes.surf), cells = new Map(), c = new THREE.Vector3();
    const ready = MODE.on === 2;      // (standin.js: which square each was in is in the file: only how many squares there were matters)
    if (late()) await breath(); if (!ready) for (const g of parts) { if (any && !g.attributes.surf) g.setAttribute('surf', new THREE.BufferAttribute(new Int8Array(g.attributes.position.count * 4), 4, true));      // (all in the same material as before)
      if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getCenter(c); const key = Math.floor(c.x / 12) + ',' + Math.floor(c.z / 12); (cells.get(key) || cells.set(key, []).get(key)).push(g); }
    const n = asked(() => cells.size); if (ready) for (let i = 0; i < n; i++) cells.set(i, [parts.find(g => g.isStandIn && (!any || g.attributes.surf))]);
    if (late()) await breath(); for (const list of cells.values()) { if (late()) await breath(); scene.add(meshOf(list)); } }
  { const m = new THREE.Mesh(mergeGeometries(panes, false), new THREE.MeshLambertMaterial({ color: 0xd8f0f8, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); m.material.userData.rlKind = 'glass'; m.renderOrder = 3; scene.add(m); }
  const CLAD = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e6e9eb'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) { g.fillStyle = r % 2 ? '#e0e3e6' : '#eceef0'; g.fillRect(0, r * 64 + 2, w, 60); g.fillStyle = 'rgba(120,128,136,0.55)'; g.fillRect(0, r * 64, w, 2); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, r * 64 + 2, w, 3);
      g.fillStyle = 'rgba(120,128,136,0.4)'; for (let x = (r % 2) * 64; x < w; x += 128) g.fillRect(x, r * 64, 2, 64); } });
  CLAD.wrapS = CLAD.wrapT = THREE.RepeatWrapping;
  scene.add(new THREE.Mesh(mergeGeometries(clad, false), new THREE.MeshLambertMaterial({ map: CLAD })));
  return skyDome(scene, [0.5, 0.55, 0.6]);
}
