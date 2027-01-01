// LA GRANDE PORTION IN DETAIL (the restaurant remodel, docs/remodel/restaurant.md): the restaurant's fittings modelled
// properly, every part saying what it's made of (surface.js), merged into the level's furniture like everything else
// (no new materials, no extra draws). restaurant.js keeps what things do (colliders, blockers, seats, spawns, signs,
// lights); these build what you see. Local frames as gardenfit's put(): x right, -z the front, turned by ry.
//   clothTable()  a dressed table: the table under it (pedestal and cast feet, or turned legs), a linen cloth draped
//                 over it in soft folds with a hem, its chairs, places laid where people sit
//   place()       a laid place: gilt charger, rimmed plate, napkin, knife, fork, spoon, wine glass and tumbler
//   candle()      a brass candlestick with a dripping candle (returns where the flame goes)
//   and one builder per thing: rose vase, planter, dessert trolley, grand piano, lobster tank, chandelier, booths
//   the shell: wallDress() (skirting, wainscot, dado, paper, picture rail, cornice), sconce(), giltFrame(),
//   sashWindow(), cofferPlan() / cofferedCeiling()
import * as THREE from './three.js';
import { sp, bev, turned, cushion, WOOD, FABRIC, METAL, GLAZE, PAINT, STONE } from './surface.js';
import { put, rodG, ring, shade, framedFront, cabinet, onWall, faceRy, mould } from './gardenfit.js';
import { leafyHedge } from './outdoor.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), X1 = V3(1, 0, 0), Z1 = V3(0, 0, 1);
export const RC = { GILT: 0xd4af37, BRASS: 0xc9a24a, OAK: 0x4a2412, DARKOAK: 0x2e160a, LINEN: 0xf5f0e8, VELVET: 0x9a1c2c, CHAIR: 0x5a1a1e, BLACK: 0x0c0c0e, GLASS: 0xdfeef2, CHINA: 0xfbf8f2, STEEL: 0xc8ccd2, WAX: 0xfbf3df };
const lath = (pts, seg = 16) => turned(pts, seg);
// a solid volume the level knows about without a box of its own (as supermarket.js's ghost): the baked shading
// (bakeAO) darkens round it and the wall dressing stops at it, as it did for the plain boxes these replace
// what stands on a table with no collision box of its own (a glass, a candle, a bottle): no extra food spot lands in it
// (k.keepOut, the level's room.foodKeepOut: foods.js densify)
export const keepOut = (k, x, z, r, y0, y1) => (k.keepOut = k.keepOut || []).push({ min: V3(x - r, y0, z - r), max: V3(x + r, y1, z + r) });
export const ghost = (k, x0, y0, z0, x1, y1, z1) => (k.boxRec = k.boxRec || []).push({ g: {}, color: -1, off: [0, 0, 0], min: [Math.min(x0, x1), y0, Math.min(z0, z1)], max: [Math.max(x0, x1), y1, Math.max(z0, z1)] });

// ---------------------------------------------------------------------------------------------------- cloth
// a rounded rectangle's outline (w x d, corner radius r; r = w/2 = d/2 is a circle): at s (0..1 round it) the point
// and its outward normal, anticlockwise seen from above (x right, z toward you)
function outline(w, d, r) {
  const a = w / 2 - r, b = d / 2 - r, segs = [], L = [];
  const side = (x0, z0, x1, z1, nx, nz) => segs.push({ len: Math.hypot(x1 - x0, z1 - z0), at: (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, nx, nz] });
  const arc = (cx, cz, a0) => segs.push({ len: r * Math.PI / 2, at: (t) => { const q = a0 + t * Math.PI / 2; return [cx + r * Math.cos(q), cz + r * Math.sin(q), Math.cos(q), Math.sin(q)]; } });
  side(-a, -d / 2, a, -d / 2, 0, -1); arc(a, -b, -Math.PI / 2); side(w / 2, -b, w / 2, b, 1, 0); arc(a, b, 0);
  side(a, d / 2, -a, d / 2, 0, 1); arc(-a, b, Math.PI / 2); side(-w / 2, b, -w / 2, -b, -1, 0); arc(-a, -b, Math.PI);
  const tot = segs.reduce((s, g) => s + g.len, 0);
  const at = (s) => { let u = ((s % 1) + 1) % 1 * tot; for (const g of segs) { if (u <= g.len + 1e-9) return g.len ? g.at(u / g.len) : g.at(0); u -= g.len; } return segs[0].at(0); };
  at.len = tot; return at;
}
// an indexed grid surface: fn(i / nu, j / nv) -> [x, y, z]; smooth normals (u wraps round when closed)
function grid(nu, nv, fn, flip = false) {
  const P = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) P.push(...fn(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu, c = (j + 1) * nu + (i + 1) % nu, d = (j + 1) * nu + i; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// a cloth over a w x d top (corner radius r) at height h, falling `drop` in soft folds, a rolled edge over the top's
// rim and a hem: outer and inner faces (it has a thickness where you see its hem)
function drape(k, x, z, w, d, r, h, drop, col) {
  const at = outline(w, d, r), nu = Math.max(48, Math.round(at.len / 0.035)), nf = Math.max(8, Math.round(at.len / 0.16)), nd = 6;
  const rows = [[h + 0.003, -0.012, 0], [h + 0.002, 0.004, 0], [h - 0.008, 0.011, 0]];
  for (let i = 1; i <= nd; i++) { const t = i / nd; rows.push([h - 0.008 - (drop - 0.008) * t, 0.011 + 0.022 * t, Math.pow(t, 1.2)]); }
  const fold = (u) => Math.sin(u * nf * Math.PI * 2) + 0.35 * Math.sin(u * nf * Math.PI * 4 + 1.3);
  const surf = (inset) => grid(nu, rows.length - 1, (u, v) => { const [y, o, fw] = rows[Math.round(v * (rows.length - 1))], [px, pz, nx, nz] = at(u), f = fold(u) * 0.016 * fw, oo = o + f - inset;
    return [px + nx * oo, y + 0.008 * fw * Math.cos(u * nf * Math.PI * 2), pz + nz * oo]; }, inset > 0);
  k.parts.push(sp(surf(0), col, FABRIC, [x, 0, z], [0, 0, 0], { gloss: 0.12, grain: UP }));
  k.parts.push(sp(surf(0.004), shade(col, 0.9), FABRIC, [x, 0, z], [0, 0, 0], { gloss: 0.1, grain: UP }));
  // the top: a flat sheet inside the rolled edge
  const sh = new THREE.Shape(); for (let i = 0; i < nu; i += 2) { const [px, pz] = at(i / nu); i ? sh.lineTo(px, -pz) : sh.moveTo(px, -pz); }
  const top = new THREE.ShapeGeometry(sh); top.rotateX(-Math.PI / 2);
  k.parts.push(sp(top, col, FABRIC, [x, h + 0.003, z], [0, 0, 0], { gloss: 0.12, grain: X1 }));
}

// ---------------------------------------------------------------------------------------------------- tableware
// a laid place at (x, z) on a top at y; ry: the way the diner faces (as Kit.chair: local +z toward them).
// bare: no napkin (somebody's had it)
// (bare: no napkin (it's in someone's lap); wine: how full the glass is, 0..1; done: finished, the knife and fork
// together on the plate, the napkin crumpled beside it)
export function place(k, x, y, z, ry, { bare = false, wine = 0, done = false } = {}) {
  const P = put(k, x, z, ry, y);
  P(lath([[0, 0], [0.148, 0], [0.155, 0.003], [0.152, 0.008], [0.14, 0.007], [0.12, 0.004], [0, 0.004]], 24), RC.BRASS, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.75 });   // charger
  P(lath([[0, 0], [0.055, 0], [0.065, 0.004], [0.09, 0.011], [0.118, 0.015], [0.124, 0.017], [0.12, 0.018], [0.09, 0.013], [0.062, 0.007], [0, 0.007]], 24), RC.CHINA, GLAZE, 0, 0.004, 0, [0, 0, 0], { gloss: 0.85 });   // plate
  P(ring(0.121, 0.0012, 24, 3).rotateX(Math.PI / 2), RC.GILT, METAL, 0, 0.0215, 0, [0, 0, 0], { gloss: 0.8 });                                                                     // its gilt line
  if (done) P(cushion(0.12, 0.035, 0.1, 0.014, 0.014), 0x7a1626, FABRIC, -0.215, 0.018, 0.03, [0.12, 0.7, -0.15], { gloss: 0.1 });       // (crumpled)
  else if (!bare) { P(cushion(0.09, 0.016, 0.15, 0.006, 0.004), 0x7a1626, FABRIC, 0, 0.021, 0.005, [0, 0.15, 0], { gloss: 0.1, grain: Z1 });                                    // napkin, folded in three
    P(cushion(0.086, 0.012, 0.1, 0.005, 0.003), 0x8a1c2e, FABRIC, 0.004, 0.035, -0.02, [0, 0.15, 0], { gloss: 0.1, grain: Z1 }); }
  // knife (right), fork (left), dessert spoon above; or, finished, the knife and fork side by side across the plate
  if (done) for (const [ox, oz] of [[0.016, -0.006], [-0.016, 0.012]]) { const Pd = put(k, x + (ox * Math.cos(ry) + oz * Math.sin(ry)), z + (-ox * Math.sin(ry) + oz * Math.cos(ry)), ry + 0.84, y);
    Pd(bev(0.014, 0.003, 0.2, 0.0013), RC.STEEL, METAL, 0, 0.0145, 0, [0, 0, 0], { gloss: 0.9, grain: Z1 }); }
  else {
  P(bev(0.016, 0.003, 0.115, 0.0014), RC.STEEL, METAL, 0.165, 0.0015, -0.035, [0, 0, 0], { gloss: 0.9, grain: Z1 }); P(bev(0.014, 0.008, 0.09, 0.0035), RC.STEEL, METAL, 0.165, 0.004, 0.065, [0, 0, 0], { gloss: 0.9, grain: Z1 });
  P(bev(0.012, 0.004, 0.11, 0.002), RC.STEEL, METAL, -0.165, 0.002, 0.055, [0, 0, 0], { gloss: 0.9, grain: Z1 }); P(bev(0.022, 0.003, 0.03, 0.002), RC.STEEL, METAL, -0.165, 0.0016, -0.012, [0, 0, 0], { gloss: 0.9 });
  for (let i = 0; i < 4; i++) P(bev(0.0028, 0.002, 0.042, 0.0008), RC.STEEL, METAL, -0.174 + i * 0.006, 0.0014, -0.046, [0, 0, 0], { gloss: 0.9, grain: Z1 }); }
  P(bev(0.1, 0.003, 0.009, 0.0012), RC.STEEL, METAL, 0.012, 0.0015, -0.175, [0, 0, 0], { gloss: 0.9, grain: X1 }); P(new THREE.SphereGeometry(0.018, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.25, 0.65), RC.STEEL, METAL, -0.055, 0.0005, -0.175, [0, 0, 0], { gloss: 0.9 });
  // wine glass and water tumbler, top right
  P(lath([[0, 0], [0.033, 0], [0.034, 0.002], [0.008, 0.005], [0.0035, 0.015], [0.0035, 0.085], [0.01, 0.095], [0.03, 0.12], [0.037, 0.15], [0.034, 0.19], [0.0325, 0.19], [0.0355, 0.15], [0.028, 0.121], [0.009, 0.1], [0, 0.1]], 12), RC.GLASS, GLAZE, 0.13, 0, -0.2, [0, 0, 0], { gloss: 0.95 });
  P(lath([[0, 0], [0.028, 0], [0.031, 0.006], [0.034, 0.1], [0.032, 0.1], [0.029, 0.01], [0, 0.01]], 12), RC.GLASS, GLAZE, 0.215, 0, -0.12, [0, 0, 0], { gloss: 0.95 });
  for (const [lx, lz] of [[0.13, -0.2], [0.215, -0.12]]) keepOut(k, x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry), 0.04, y, y + 0.19);
  if (wine > 0) { const yw = 0.1 + Math.min(1, wine) * 0.055, r = yw < 0.121 ? 0.009 + (yw - 0.1) / 0.021 * 0.019 : 0.028 + (yw - 0.121) / 0.029 * 0.0075;      // (the red in the bowl, to just inside the glass)
    P(lath([[0, 0.1006], [0.0082, 0.1006], ...(yw > 0.121 ? [[0.0272, 0.121]] : []), [r - 0.0008, yw], [0, yw]], 12), 0x4a0812, GLAZE, 0.13, 0, -0.2, [0, 0, 0], { gloss: 0.9 }); }
}
// a brass candlestick with a dripping candle on a top at y; returns the flame's y
export function candle(k, x, y, z, ht = 0.12) {
  const P = put(k, x, z, 0, y);
  P(lath([[0, 0], [0.042, 0], [0.044, 0.004], [0.036, 0.01], [0.016, 0.018], [0.01, 0.03], [0.014, 0.036], [0.009, 0.045], [0.008, 0.07], [0.013, 0.078], [0.03, 0.084], [0.031, 0.088], [0.012, 0.09], [0, 0.09]], 16), RC.BRASS, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.8 });
  P(lath([[0, 0], [0.0105, 0], [0.0108, ht * 0.4], [0.0102, ht - 0.006], [0.007, ht], [0, ht]], 12), RC.WAX, PAINT, 0, 0.09, 0, [0, 0, 0], { gloss: 0.35 });
  for (const [a, L] of [[0.4, 0.035], [2.3, 0.05], [4.1, 0.025]]) { const g = new THREE.CapsuleGeometry(0.0028, L, 2, 6); P(g, RC.WAX, PAINT, Math.cos(a) * 0.0105, 0.09 + ht - L / 2 - 0.006, Math.sin(a) * 0.0105, [0, 0, 0], { gloss: 0.4 }); }
  P(new THREE.CylinderGeometry(0.0009, 0.0009, 0.012, 4), 0x1a1208, PAINT, 0, 0.09 + ht + 0.005, 0);
  keepOut(k, x, z, 0.08, y, y + 0.09 + ht + 0.02);      // (and food kept off under the flame)
  return y + 0.09 + ht + 0.014;
}
// a single red rose in a cut-glass bud vase, on a top at y
export function roseVase(k, x, y, z) {
  const P = put(k, x, z, 0, y); keepOut(k, x, z, 0.04, y, y + 0.3);
  P(lath([[0, 0], [0.028, 0], [0.03, 0.006], [0.032, 0.03], [0.022, 0.07], [0.011, 0.11], [0.009, 0.14], [0.014, 0.155], [0.012, 0.157], [0.007, 0.142], [0, 0.142]], 10), 0xcfe6ee, GLAZE, 0, 0, 0, [0, 0, 0], { gloss: 0.95 });
  P(rodG([0, 0.03, 0], [0.006, 0.26, 0.004], 0.0022, 5), 0x2e5a22, PAINT, 0, 0, 0, [0, 0, 0], { gloss: 0.3 });
  for (const [ly, a] of [[0.17, 0.6], [0.21, 3.6]]) { const g = new THREE.SphereGeometry(0.018, 8, 4).scale(1, 0.18, 0.5); g.translate(0.018, 0, 0); P(g, 0x2e6a2a, PAINT, 0.003, ly, 0.002, [0, a, -0.4], { gloss: 0.4 }); }
  for (let i = 0; i < 7; i++) { const t = i / 7, g = new THREE.SphereGeometry(0.014 + t * 0.01, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.62); g.scale(1, 0.9, 1);
    P(g, shade(0xc8102e, 0.75 + t * 0.25), FABRIC, 0.006 + Math.cos(i * 2.4) * 0.003 * t, 0.262 - t * 0.004, 0.004 + Math.sin(i * 2.4) * 0.003 * t, [Math.PI + 0.15 * Math.cos(i * 2.4) * t, i * 2.4, 0.15 * t], { gloss: 0.2 }); }
}

// ---------------------------------------------------------------------------------------------------- tables
// a dressed table (replaces Kit.table for the restaurant): the same chairs, seats, spawns, collider and blocker, with
// a real table under a draped cloth. places: true lays a place at every chair; or a list of [x, z, ry, opts]
export function clothTable(k, x, z, w, d, { h = 0.76, round = false, cloth = RC.LINEN, drop = round ? 0.32 : 0.26, chairs = 2, chairColor = RC.CHAIR, seat = null, spots = 2, places = false } = {}) {
  const P = put(k, x, z, 0), WD = RC.DARKOAK, G = 0.4;
  if (round) {
    P(lath([[0, 0], [w / 2 - 0.01, 0], [w / 2, 0.012], [w / 2 - 0.01, 0.024], [0, 0.024]], 28), WD, WOOD, 0, h - 0.025, 0, [0, 0, 0], { gloss: G, grain: X1 });
    P(lath([[0.085, 0], [0.07, 0.03], [0.045, 0.06], [0.04, 0.12], [0.05, 0.14], [0.036, 0.17], [0.034, h - 0.22], [0.044, h - 0.19], [0.06, h - 0.12], [0.11, h - 0.05], [0.11, h - 0.025]], 16), RC.BLACK, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.5 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0.05, 0.1, 0), V3(0.14, 0.05, 0), V3(0.24, 0.025, 0), V3(0.29, 0.02, 0)]), 8, 0.017, 6);
      P(g, RC.BLACK, METAL, 0, 0, 0, [0, a, 0], { gloss: 0.5 });
      P(lath([[0, 0], [0.026, 0], [0.028, 0.008], [0.016, 0.014], [0, 0.014]], 10), RC.BRASS, METAL, Math.cos(a) * 0.29, 0, -Math.sin(a) * 0.29, [0, 0, 0], { gloss: 0.8 }); }
    k.colliders.push({ min: V3(x - w / 2 * 0.7, h - 0.04, z - w / 2 * 0.7), max: V3(x + w / 2 * 0.7, h, z + w / 2 * 0.7) });
    k.blockers.push({ x0: x - w / 2, x1: x + w / 2, z0: z - w / 2, z1: z + w / 2, y1: h });
    drape(k, x, z, w, w, w / 2, h, drop, cloth);
  } else {
    P(bev(w, 0.03, d, 0.008), WD, WOOD, 0, h - 0.015, 0, [0, 0, 0], { gloss: G, grain: w >= d ? X1 : Z1 });
    const ax = w / 2 - 0.07, az = d / 2 - 0.07, LG = [[0.018, 0], [0.022, 0.015], [0.024, 0.04], [0.02, 0.06], [0.026, 0.08], [0.03, 0.3], [0.026, 0.36], [0.032, 0.4], [0.026, 0.44], [0.024, h - 0.2], [0.03, h - 0.17], [0.03, h - 0.03]];
    for (const a of [-1, 1]) for (const b of [-1, 1]) { P(lath(LG, 12), WD, WOOD, a * ax, 0, b * az, [0, 0, 0], { gloss: G, grain: UP }); P(lath([[0, 0], [0.024, 0], [0.026, 0.006], [0, 0.008]], 10), RC.BRASS, METAL, a * ax, 0, b * az, [0, 0, 0], { gloss: 0.8 }); }
    for (const s of [-1, 1]) { P(bev(w - 0.2, 0.09, 0.022, 0.004), WD, WOOD, 0, h - 0.075, s * az, [0, 0, 0], { gloss: G, grain: X1 }); P(bev(0.022, 0.09, d - 0.2, 0.004), WD, WOOD, s * ax, h - 0.075, 0, [0, 0, 0], { gloss: G, grain: Z1 }); }
    k.colliders.push({ min: V3(x - w / 2, h - 0.05, z - d / 2), max: V3(x + w / 2, h, z + d / 2) });
    k.blockers.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y1: h });
    drape(k, x, z, w, d, 0.03, h, drop, cloth);
  }
  const alongX = w >= d, len = alongX ? w : d, at = [];
  for (let i = 0; i < chairs; i++) for (const side of [-1, 1]) { const t = (i + 0.5) / chairs - 0.5, ry = alongX ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2);
    const cx = alongX ? x + t * len : x + side * (w / 2 + 0.32), cz = alongX ? z + side * (d / 2 + 0.32) : z + t * len;
    k.chair(cx, cz, ry, chairColor, seat); at.push([cx - Math.sin(ry) * 0.5, cz - Math.cos(ry) * 0.5, ry]); }
  for (const [px, pz, ry, o] of places === true ? at : places || []) place(k, px, h + 0.003, pz, ry, o);
  for (let i = 0; i < spots; i++) { const t = spots === 1 ? 0 : (i / (spots - 1) - 0.5) * 0.6; k.spawns.push(V3(alongX ? x + t * w : x, h + 0.08, alongX ? z : z + t * d)); }
}

// ---------------------------------------------------------------------------------------------------- the dining room
// a low planter screen x0..x1, z0..z1: an oak trough (recessed plinth, corner posts with brass caps, fielded panels
// all round, a moulded rim), soil, and a clipped box hedge in it
export function planter(k, x0, z0, x1, z1, top = 1.05) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, P = put(k, x, z, 0), O = RC.OAK, G = 0.4;
  P(bev(w - 0.06, 0.06, d - 0.06, 0.006), RC.DARKOAK, WOOD, 0, 0.03, 0, [0, 0, 0], { gloss: 0.3, grain: X1 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { P(bev(0.06, 0.56, 0.06, 0.008), O, WOOD, a * (w / 2 - 0.03), 0.3, b * (d / 2 - 0.03), [0, 0, 0], { gloss: G, grain: UP });
    P(lath([[0, 0], [0.026, 0], [0.026, 0.008], [0.018, 0.014], [0.02, 0.026], [0, 0.034]], 10), RC.BRASS, METAL, a * (w / 2 - 0.03), 0.6, b * (d / 2 - 0.03), [0, 0, 0], { gloss: 0.8 }); }
  for (const s of [-1, 1]) { const Pf = put(k, x, z + s * (d / 2 - 0.012), s > 0 ? Math.PI : 0), Ps = put(k, x + s * (w / 2 - 0.012), z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    const nb = Math.max(1, Math.round((w - 0.12) / 0.55)), bw = (w - 0.12) / nb;
    for (let i = 0; i < nb; i++) framedFront(Pf, O, WOOD, -w / 2 + 0.06 + (i + 0.5) * bw, 0.33, 0.012, bw, 0.46, { rail: 0.05, gloss: G });
    framedFront(Ps, O, WOOD, 0, 0.33, 0.012, d - 0.12, 0.46, { rail: 0.04, gloss: G }); }
  P(bev(w + 0.02, 0.03, d + 0.02, 0.01, 2), O, WOOD, 0, 0.585, 0, [0, 0, 0], { gloss: G, grain: X1 });              // the rim
  P(bev(w - 0.1, 0.015, d - 0.1, 0.004), 0x2a1a10, STONE, 0, 0.598, 0, [0, 0, 0], { gloss: 0.05 });               // soil
  hedgeAt(k, x0 + 0.06, z0 + 0.06, x1 - 0.06, z1 - 0.06, 0.6, top - 0.6);
  k.colliders.push({ min: V3(x0, 0, z0), max: V3(x1, 0.6, z1) });
  k.blockers.push({ x0, x1, z0, z1, y1: top }); ghost(k, x0, 0, z0, x1, 0.6, z1);
}
// outdoor.js's clipped hedge, stood up on y0 (in a planter)
function hedgeAt(k, x0, z0, x1, z1, y0, h) {
  const np = k.parts.length, nr = (k.boxRec || []).length, cards = k.cards ? [...k.cards.values()].map(l => l.length) : [], nb = k.blockers.length;
  leafyHedge(k, x0, z0, x1, z1, h, { clean: true, step: 0.16, r: 0.1 });
  for (let i = np; i < k.parts.length; i++) k.parts[i].translate(0, y0, 0);
  [...k.cards.values()].forEach((l, j) => { for (let i = cards[j] || 0; i < l.length; i++) l[i].translate(0, y0, 0); });
  for (let i = nr; i < (k.boxRec || []).length; i++) { k.boxRec[i].min[1] += y0; k.boxRec[i].max[1] += y0; }
  k.blockers.splice(nb);
}
// the dessert trolley (x0..x1 along x, z0..z1; its top at h): a brass frame on two big spoked wheels and two castors,
// marble shelves, a gallery rail round the top, a push handle, a board on the front for its sign
export function dessertTrolley(k, x0, z0, x1, z1, h = 0.85) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, P = put(k, x, z, 0), B = RC.BRASS, M = 0xf2eee6;
  for (const y of [h - 0.015, 0.3]) { P(bev(w - 0.06, 0.03, d - 0.04, 0.008, 2), M, STONE, 0, y, 0, [0, 0, 0], { gloss: 0.6 }); P(bev(w - 0.04, 0.02, d - 0.02, 0.006), B, METAL, 0, y - 0.024, 0, [0, 0, 0], { gloss: 0.8 }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { P(new THREE.CylinderGeometry(0.014, 0.014, h + 0.04 - 0.16, 10), B, METAL, a * (w / 2 - 0.02), (h + 0.04 + 0.16) / 2, b * (d / 2 - 0.01), [0, 0, 0], { gloss: 0.85 });
    P(new THREE.SphereGeometry(0.022, 10, 8), B, METAL, a * (w / 2 - 0.02), h + 0.055, b * (d / 2 - 0.01), [0, 0, 0], { gloss: 0.85 }); }
  for (const b of [-1, 1]) { P(new THREE.CylinderGeometry(0.006, 0.006, w - 0.04, 8).rotateZ(Math.PI / 2), B, METAL, 0, h + 0.05, b * (d / 2 - 0.01), [0, 0, 0], { gloss: 0.85 }); P(new THREE.CylinderGeometry(0.01, 0.01, w - 0.04, 8).rotateZ(Math.PI / 2), B, METAL, 0, 0.17, b * (d / 2 - 0.01), [0, 0, 0], { gloss: 0.85 }); }
  for (const a of [-1, 1]) { P(new THREE.CylinderGeometry(0.006, 0.006, d - 0.02, 8).rotateX(Math.PI / 2), B, METAL, a * (w / 2 - 0.02), h + 0.05, 0, [0, 0, 0], { gloss: 0.85 }); P(new THREE.CylinderGeometry(0.01, 0.01, d - 0.02, 8).rotateX(Math.PI / 2), B, METAL, a * (w / 2 - 0.02), 0.17, 0, [0, 0, 0], { gloss: 0.85 }); }
  for (let i = 1; i < 8; i++) for (const b of [-1, 1]) P(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 6), B, METAL, -w / 2 + 0.02 + i * (w - 0.04) / 8, h + 0.025, b * (d / 2 - 0.01), [0, 0, 0], { gloss: 0.85 });   // gallery spindles
  // the push handle (curved, on the left end), the wheels: two big spoked ones on the left, castors on the right
  P(new THREE.TorusGeometry(d / 2 - 0.01, 0.012, 8, 20, Math.PI).rotateX(Math.PI / 2).rotateY(-Math.PI / 2).scale(0.35, 1, 1), B, METAL, -w / 2 + 0.02, h + 0.05, 0, [0, 0, 0], { gloss: 0.85 });
  for (const b of [-1, 1]) { const zz = b * (d / 2 - 0.035);
    P(ring(0.12, 0.012, 24, 6), 0x1a1a1a, PAINT, -w / 2 + 0.16, 0.132, zz, [0, 0, 0], { gloss: 0.3 }); P(ring(0.108, 0.006, 24, 4), B, METAL, -w / 2 + 0.16, 0.132, zz, [0, 0, 0], { gloss: 0.85 });
    for (let s = 0; s < 6; s++) P(new THREE.CylinderGeometry(0.003, 0.003, 0.21, 4), B, METAL, -w / 2 + 0.16, 0.132, zz, [0, 0, s * Math.PI / 6], { gloss: 0.85 });
    P(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 10).rotateX(Math.PI / 2), B, METAL, -w / 2 + 0.16, 0.132, zz, [0, 0, 0], { gloss: 0.85 }); P(bev(0.03, 0.05, 0.02, 0.004), B, METAL, -w / 2 + 0.16, 0.15, b * (d / 2 - 0.012), [0, 0, 0], { gloss: 0.8 });
    P(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 6), B, METAL, w / 2 - 0.08, 0.135, zz, [0, 0, 0], { gloss: 0.85 }); P(bev(0.06, 0.012, 0.04, 0.003), B, METAL, w / 2 - 0.08, 0.104, zz, [0, 0, 0], { gloss: 0.8 });
    P(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 14).rotateX(Math.PI / 2), 0x1a1a1a, PAINT, w / 2 - 0.08, 0.04, zz, [0, 0, 0], { gloss: 0.3 }); P(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10).rotateX(Math.PI / 2), B, METAL, w / 2 - 0.08, 0.04, zz, [0, 0, 0], { gloss: 0.85 });
    P(bev(0.015, 0.075, 0.03, 0.004), B, METAL, w / 2 - 0.08, 0.085, zz, [0, 0, 0], { gloss: 0.8 }); }
  // the sign board on the front (its sign is restaurant.js's), in a brass frame
  P(bev(w - 0.04, 0.3, 0.012, 0.004), 0x3a0a10, PAINT, 0, 0.55, d / 2 - 0.0085, [0, 0, 0], { gloss: 0.35 });
  for (const s of [-1, 1]) { P(bev(w - 0.04, 0.012, 0.016, 0.004), B, METAL, 0, 0.55 + s * 0.156, d / 2 - 0.006, [0, 0, 0], { gloss: 0.85 }); P(bev(0.012, 0.3, 0.016, 0.004), B, METAL, s * (w / 2 - 0.074), 0.55, d / 2 - 0.006, [0, 0, 0], { gloss: 0.85 }); }
  k.colliders.push({ min: V3(x0, h - 0.04, z0), max: V3(x1, h, z1) });
  k.blockers.push({ x0, x1, z0, z1, y1: h });
}
// a grand piano: keyboard at (x, z) facing -z (the pianist sits at z - 0.3 and beyond), body behind it
export function grandPiano(k, x, z) {
  const P = put(k, x, z, 0), BL = 0x0a0a0c, G = 0.9, top = 0.94, base = 0.64;
  const sh = new THREE.Shape(); sh.moveTo(0.72, 0); sh.lineTo(0.72, 1.5); sh.splineThru([V2(0.62, 1.62), V2(0.38, 1.66), V2(0.12, 1.55), V2(-0.12, 1.28), V2(-0.4, 0.9), V2(-0.62, 0.55), V2(-0.72, 0.28)]); sh.lineTo(-0.72, 0); sh.lineTo(0.72, 0);
  const pts = sh.getSpacedPoints(120).slice(0, -1), cw = THREE.ShapeUtils.isClockWise(pts);
  const inset = (dd) => pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], tx = b.x - a.x, ty = b.y - a.y, L = Math.hypot(tx, ty) || 1, s = cw ? -1 : 1; return V2(p.x - s * ty / L * dd, p.y + s * tx / L * dd); });
  const flat = (shape, depth, y, col, kind, gloss) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }); g.rotateX(Math.PI / 2); P(g, col, kind, 0, y + depth, 0, [0, 0, 0], { gloss }); };
  const rim = new THREE.Shape(pts); rim.holes.push(new THREE.Path(inset(0.035)));
  flat(rim, top - base, base, BL, PAINT, G);                                                      // the rim
  flat(new THREE.Shape(inset(0.01)), 0.03, base, BL, PAINT, 0.5);                                  // its bottom
  flat(new THREE.Shape(inset(0.034)), 0.01, 0.78, 0xd9b77a, WOOD, 0.45);                          // spruce soundboard
  flat(new THREE.Shape(inset(0.09)), 0.012, 0.8, RC.GILT, METAL, 0.6);                            // the gilt iron frame
  for (let i = 0; i < 26; i++) { const t = i / 25, xx = 0.6 - t * 1.15, z1 = 1.45 - Math.max(0, t - 0.3) * 1.2; P(rodG([xx, 0.82, 0.12], [xx + 0.05, 0.82, Math.max(0.35, z1)], 0.0016, 3), 0xd8d8d0, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.9 }); }
  for (let i = 0; i < 18; i++) P(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 5), 0xd8d8d0, METAL, -0.6 + i * 0.07, 0.83, 0.07, [0, 0, 0], { gloss: 0.9 });   // tuning pins
  // the lid, propped open on the treble side (hinged on the straight bass side), and its prop stick
  { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.02, bevelEnabled: false, curveSegments: 6 }); g.rotateX(Math.PI / 2); g.translate(-0.72, 0.02, 0); g.rotateZ(-0.62); g.translate(0.72, 0, 0); P(g, BL, PAINT, 0, top, 0, [0, 0, 0], { gloss: G }); }
  { const lx = -0.88, ly = top + 0.88 * Math.sin(0.62) + 0.005, lxx = 0.72 + lx * Math.cos(0.62); P(rodG([-0.3, top, 0.95], [lxx, ly, 0.95], 0.009, 6), BL, PAINT, 0, 0, 0, [0, 0, 0], { gloss: 0.6 }); }
  // the keyboard: key bed, cheek blocks, 52 white keys and 36 black, the fallboard, the music desk
  P(bev(1.44, 0.1, 0.3, 0.01), BL, PAINT, 0, 0.66, -0.15, [0, 0, 0], { gloss: G });
  for (const s of [-1, 1]) P(bev(0.1, 0.12, 0.3, 0.03, 2), BL, PAINT, s * 0.67, 0.77, -0.15, [0, 0, 0], { gloss: G });
  const kw = 1.22 / 52; for (let i = 0; i < 52; i++) { const kx = -0.61 + (i + 0.5) * kw; P(bev(kw - 0.0012, 0.02, 0.15, 0.002), 0xf6f2e6, PAINT, kx, 0.72, -0.2, [0, 0, 0], { gloss: 0.7 });
    if ([0, 1, 3, 4, 5].includes((i + 5) % 7) && i < 51) P(bev(kw * 0.55, 0.014, 0.09, 0.002), 0x111111, PAINT, kx + kw / 2, 0.735, -0.17, [0, 0, 0], { gloss: 0.8 }); }
  P(bev(1.24, 0.1, 0.02, 0.005), BL, PAINT, 0, 0.79, -0.11, [0.25, 0, 0], { gloss: G });
  P(bev(0.72, 0.26, 0.016, 0.006), BL, PAINT, 0, top + 0.12, 0.12, [-0.25, 0, 0], { gloss: G }); P(bev(0.7, 0.025, 0.04, 0.005), BL, PAINT, 0, top + 0.012, 0.09, [0, 0, 0], { gloss: G });
  // three turned legs on brass castor cups, the lyre with its three pedals
  for (const [lx, lz] of [[-0.62, -0.12], [0.62, -0.12], [0.45, 1.35]]) { P(lath([[0.04, 0], [0.045, 0.04], [0.05, 0.08], [0.042, 0.12], [0.05, 0.36], [0.06, 0.48], [0.07, 0.56], [0.075, base]], 12), BL, PAINT, lx, 0, lz, [0, 0, 0], { gloss: G });
    P(lath([[0, 0], [0.04, 0], [0.046, 0.025], [0.04, 0.03], [0, 0.03]], 12), RC.BRASS, METAL, lx, 0, lz, [0, 0, 0], { gloss: 0.85 }); }
  for (const s of [-1, 1]) P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(s * 0.03, 0.06, 0.12), V3(s * 0.09, 0.25, 0.12), V3(s * 0.05, 0.45, 0.12), V3(s * 0.08, base, 0.12)]), 10, 0.014, 6), BL, PAINT, 0, 0, 0, [0, 0, 0], { gloss: G });
  P(bev(0.22, 0.04, 0.08, 0.01), BL, PAINT, 0, 0.05, 0.1, [0, 0, 0], { gloss: G });
  for (const s of [-1, 0, 1]) P(bev(0.03, 0.012, 0.09, 0.004), RC.BRASS, METAL, s * 0.05, 0.06, 0.03, [0.1, 0, 0], { gloss: 0.85 });
  k.colliders.push({ min: V3(x - 0.5, 0.7, z + 0.15), max: V3(x + 0.6, 0.8, z + 1.3) });
  k.blockers.push({ x0: x - 0.72, x1: x + 0.72, z0: z - 0.3, z1: z + 1.66, y1: top }); ghost(k, x - 0.7, base, z, x + 0.7, top, z + 1.2);
}
const V2 = (x, y) => new THREE.Vector2(x, y);
// the lobster tank on its cabinet (x0..x1, z0..z1, front toward -z): a framed tank with gravel, rocks, weed and a
// bubbling air stone in front of the printed lobsters (the back), a deep hood carrying the sign; the glass is
// restaurant.js's (one see-through sheet with the private room's)
export function lobsterTank(k, x0, z0, x1, z1, { y0 = 0.75, th = 0.7 } = {}) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, P = put(k, x, z, 0), BL = 0x111214;
  cabinet(k, { x, z, w, d, h: y0, col: RC.OAK, rows: [[0, 2, 'door']], knobCol: RC.BRASS, cornice: null });
  // the frame: bottom and top rails, corner posts (black), a brass bead along the front
  for (const s of [-1, 1]) { P(bev(w, 0.035, 0.03, 0.004), BL, PAINT, 0, y0 + 0.0175, s * (d / 2 - 0.015), [0, 0, 0], { gloss: 0.5 }); P(bev(w, 0.03, 0.03, 0.004), BL, PAINT, 0, y0 + th - 0.015, s * (d / 2 - 0.015), [0, 0, 0], { gloss: 0.5 }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) P(bev(0.025, th, 0.025, 0.003), BL, PAINT, a * (w / 2 - 0.0125), y0 + th / 2, b * (d / 2 - 0.0125), [0, 0, 0], { gloss: 0.5 });
  P(bev(w - 0.02, 0.008, 0.01, 0.002), RC.BRASS, METAL, 0, y0 + 0.04, -d / 2 + 0.003, [0, 0, 0], { gloss: 0.85 });
  // gravel (a bumpy bed), rocks, weed, the air stone and its bubbles
  { const g = new THREE.PlaneGeometry(w - 0.04, d - 0.06, 24, 6), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.012 * Math.sin(q.getX(i) * 31) * Math.cos(q.getY(i) * 47) + 0.01 * Math.sin(q.getX(i) * 9 + 1)); g.computeVertexNormals(); g.rotateX(-Math.PI / 2);
    P(g, 0xc2b080, STONE, 0, y0 + 0.055, 0.01, [0, 0, 0], { gloss: 0.1 }); }
  for (const [rx, rz, r] of [[-0.5, 0.04, 0.07], [0.42, 0.06, 0.09], [0.05, 0.08, 0.05]]) P(new THREE.IcosahedronGeometry(r, 1).scale(1.3, 0.7, 0.9), 0x6a645a, STONE, rx, y0 + 0.06 + r * 0.3, rz, [0, rx * 5, 0], { gloss: 0.15 });
  for (const [wx, n] of [[-0.66, 6], [0.62, 5], [-0.2, 4]]) for (let i = 0; i < n; i++) { const a = i * 2.4, L = 0.22 + (i % 3) * 0.08;
    P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(Math.cos(a) * 0.02, L * 0.4, Math.sin(a) * 0.02), V3(Math.cos(a) * 0.05, L, Math.sin(a) * 0.04)]), 6, 0.005, 4), 0x2e7a3a, PAINT, wx + Math.cos(a) * 0.02, y0 + 0.06, 0.05 + Math.sin(a) * 0.02, [0, 0, 0], { gloss: 0.3 }); }
  P(new THREE.CylinderGeometry(0.018, 0.02, 0.025, 10), 0x8a8a8a, STONE, 0.22, y0 + 0.07, 0.04);
  for (let i = 0; i < 5; i++) P(new THREE.SphereGeometry(0.006 + (i % 2) * 0.002, 6, 4), 0xe8f6ff, GLAZE, 0.22 + Math.sin(i * 1.7) * 0.003, y0 + 0.088 + i * 0.012, 0.04, [0, 0, 0], { gloss: 0.95 });   // (bubbles leaving it)
  P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0.22, y0 + 0.08, 0.04), V3(0.25, y0 + 0.07, 0.1), V3(0.3, y0 + 0.2, d / 2 - 0.04), V3(0.3, y0 + th + 0.02, d / 2 - 0.04)]), 16, 0.0035, 5), 0x8ab8c0, GLAZE, 0, 0, 0, [0, 0, 0], { gloss: 0.6 });   // the airline
  // the hood: a black box with a brass trim, its fascia carries the sign
  P(bev(w + 0.02, 0.3, d + 0.02, 0.008), BL, PAINT, 0, y0 + th + 0.15, 0, [0, 0, 0], { gloss: 0.55 });
  for (const yy of [y0 + th + 0.006, y0 + th + 0.296]) P(bev(w + 0.03, 0.012, d + 0.03, 0.004), RC.BRASS, METAL, 0, yy, 0, [0, 0, 0], { gloss: 0.85 });
  k.blockers.push({ x0, x1, z0, z1, y1: y0 + th + 0.3 });
  k.colliders.push({ min: V3(x0, 0, z0), max: V3(x1, y0 + th + 0.3, z1) });
}
// a brass chandelier hanging from the ceiling (ceil) to y: ceiling rose, chain, a turned stem, eight scrolled arms
// with candle sleeves and drip pans, crystal drops, a glass globe in a brass cage at the bottom. Returns the light
// spots: [[x, y, z] per candle], the globe
export function chandelier(k, x, z, y, ceil, r = 0.45) {
  const P = put(k, x, z, 0), B = RC.BRASS, out = [];
  P(lath([[0, -0.05], [0.02, -0.05], [0.06, -0.03], [0.1, -0.02], [0.12, -0.012], [0.12, 0], [0, 0]], 20), 0xe9dcb8, PAINT, 0, ceil - 0.002, 0, [0, 0, 0], { gloss: 0.3 });   // the plaster rose
  P(lath([[0, -0.08], [0.012, -0.08], [0.03, -0.06], [0.05, -0.01], [0.05, 0], [0, 0]], 12), B, METAL, 0, ceil - 0.04, 0, [0, 0, 0], { gloss: 0.8 });                 // canopy
  const c0 = ceil - 0.12, c1 = y + 0.38, nL = Math.max(2, Math.round((c0 - c1) / 0.045));
  for (let i = 0; i < nL; i++) P(new THREE.TorusGeometry(0.016, 0.004, 4, 8).scale(1, 1.6, 1), B, METAL, 0, c0 - (i + 0.5) * (c0 - c1) / nL, 0, [0, i % 2 ? Math.PI / 2 : 0, 0], { gloss: 0.8 });
  P(lath([[0, -0.2], [0.03, -0.2], [0.055, -0.17], [0.06, -0.13], [0.03, -0.09], [0.022, -0.04], [0.045, -0.01], [0.05, 0.02], [0.025, 0.05], [0.02, 0.2], [0.035, 0.26], [0.03, 0.31], [0.012, 0.36], [0.012, 0.38], [0, 0.38]], 16), B, METAL, 0, y, 0, [0, 0, 0], { gloss: 0.8 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0.03, 0.02, 0), V3(0.12, -0.07, 0), V3(0.26, -0.08, 0), V3(r - 0.04, -0.03, 0), V3(r, 0.02, 0)]), 12, 0.008, 6);
    P(g, B, METAL, 0, y, 0, [0, a, 0], { gloss: 0.8 });
    const g2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0.06, 0.1, 0), V3(0.13, 0.07, 0), V3(0.16, 0.0, 0), V3(0.13, -0.05, 0)]), 8, 0.005, 5); P(g2, B, METAL, 0, y, 0, [0, a, 0], { gloss: 0.8 });   // the scroll above it
    const cx = Math.cos(a) * r, cz = -Math.sin(a) * r;
    P(lath([[0, 0], [0.045, 0.002], [0.05, 0.008], [0.03, 0.012], [0.016, 0.03], [0, 0.03]], 12), B, METAL, cx, y + 0.02, cz, [0, 0, 0], { gloss: 0.85 });            // drip pan and cup
    P(lath([[0, 0], [0.013, 0], [0.013, 0.08], [0.011, 0.085], [0, 0.085]], 10), 0xfbf6ea, PAINT, cx, y + 0.05, cz, [0, 0, 0], { gloss: 0.35 });                  // candle sleeve
    out.push([x + cx, y + 0.15, z + cz]);
    const mx = Math.cos(a) * 0.24, mz = -Math.sin(a) * 0.24;                                                                                                         // a crystal drop under each arm
    P(new THREE.CylinderGeometry(0.0008, 0.0008, 0.05, 3), 0xe8e8e0, METAL, mx, y - 0.11, mz); P(new THREE.OctahedronGeometry(0.018).scale(0.7, 1.4, 0.7), 0xf2f8ff, GLAZE, mx, y - 0.155, mz, [0, a, 0], { gloss: 0.95 });
  }
  for (let i = 0; i < 3; i++) P(new THREE.TorusGeometry(0.09, 0.005, 5, 16, Math.PI), B, METAL, 0, y - 0.29, 0, [0, i * Math.PI / 3, Math.PI], { gloss: 0.85 });   // the globe's cage
  P(ring(0.09, 0.005, 20, 5).rotateX(Math.PI / 2), B, METAL, 0, y - 0.29, 0, [0, 0, 0], { gloss: 0.85 });                                                              // its gallery ring,
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.5; P(rodG([Math.cos(a) * 0.02, -0.19, Math.sin(a) * 0.02], [Math.cos(a) * 0.09, -0.29, Math.sin(a) * 0.09], 0.004, 5), B, METAL, 0, y, 0, [0, 0, 0], { gloss: 0.85 }); }   // hung from the stem
  P(lath([[0, -0.05], [0.016, -0.03], [0.012, -0.02], [0.018, 0], [0, 0.004]], 10), B, METAL, 0, y - 0.378, 0, [0, 0, 0], { gloss: 0.85 });                               // finial
  out.push([x, y - 0.29, z]);
  return out;
}

// ---------------------------------------------------------------------------------------------------- booths
// the velvet banquette along the back wall (x0..x1, its front at zf, the wall at zb): a recessed plinth, a seat front,
// buttoned seat cushions between the dividers, a channel-tufted back, an oak shell with a moulded cap and a gilt bead
export function banquette(k, x0, x1, zf, zb, dividers) {
  const x = (x0 + x1) / 2, L = x1 - x0, P = put(k, x, 0, 0), V = RC.VELVET, O = RC.OAK, G = 0.4;
  P(bev(L, 0.08, zb - zf - 0.06, 0.006), RC.DARKOAK, WOOD, 0, 0.04, (zf + zb) / 2 + 0.03, [0, 0, 0], { gloss: 0.3, grain: X1 });
  P(bev(L, 0.3, 0.03, 0.006), O, WOOD, 0, 0.23, zf + 0.015, [0, 0, 0], { gloss: G, grain: X1 });
  P(bev(L, 0.02, 0.035, 0.008, 2), RC.GILT, METAL, 0, 0.385, zf + 0.012, [0, 0, 0], { gloss: 0.8 });
  const bays = []; let a = x0; for (const dx of [...dividers, x1]) { bays.push([a, Math.min(dx, x1)]); a = dx; }
  const sd = 0.56, sz = zf + sd / 2 + 0.01;
  const bz = zf + 0.67;
  for (const [b0, b1] of bays) { const l0 = b0 + (b0 > x0 ? 0.065 : 0.01), l1 = b1 - (b1 < x1 ? 0.065 : 0.01), bw = l1 - l0, bx = (l0 + l1) / 2; if (bw < 0.3) continue;
    P(cushion(bw, 0.1, sd, 0.03, 0.02), V, FABRIC, bx - x, 0.44, sz, [0, 0, 0], { gloss: 0.15, grain: X1 });
    const nb = Math.max(2, Math.round(bw / 0.3)); for (let i = 0; i < nb; i++) for (const zz of [-0.12, 0.12]) P(new THREE.SphereGeometry(0.009, 6, 4), shade(V, 0.6), FABRIC, bx - x - bw / 2 + (i + 0.5) * bw / nb, 0.5, sz + zz, [0, 0, 0], { gloss: 0.2 });
    const nc = Math.max(3, Math.round(bw / 0.16)), cw = bw / nc;
    for (let i = 0; i < nc; i++) P(cushion(cw - 0.006, 0.6, 0.1, 0.035, 0.0), V, FABRIC, bx - x - bw / 2 + (i + 0.5) * cw, 0.82, bz, [0.1, 0, 0], { gloss: 0.15, grain: UP }); }
  const Ds = zb - bz - 0.05, sc = bz + 0.05 + Ds / 2;
  P(bev(L, 1.15, Ds, 0.01), O, WOOD, 0, 0.575, sc, [0, 0, 0], { gloss: G, grain: X1 });                                                // the shell
  P(bev(L, 0.05, Ds + 0.06, 0.015, 2), O, WOOD, 0, 1.175, sc - 0.03, [0, 0, 0], { gloss: G, grain: X1 });                             // its cap
  P(new THREE.CylinderGeometry(0.008, 0.008, L, 8).rotateZ(Math.PI / 2), RC.GILT, METAL, 0, 1.16, bz - 0.015, [0, 0, 0], { gloss: 0.85 });
  k.blockers.push({ x0, x1, z0: zf + 0.55, z1: zb, y1: 1.15 }, { x0, x1, z0: zf, z1: zb, y1: 0.45 });
  ghost(k, x0, 0, zf + 0.6, x1, 1.15, zb); ghost(k, x0, 0, zf, x1, 0.45, zb);
}
// a booth divider at x (z0..z1, h tall): an oak frame (posts, rails, a moulded cap, a turned brass finial on the
// aisle post), a fielded panel low and a buttoned velvet panel high on each face, a brass coat hook
export function boothDivider(k, x, z0, z1, h = 1.5) {
  const z = (z0 + z1) / 2, L = z1 - z0, P = put(k, x, z, Math.PI / 2), O = RC.OAK, G = 0.4, t = 0.12;
  for (const s of [-1, 1]) P(bev(0.07, h, t, 0.01), O, WOOD, s * (L / 2 - 0.035), h / 2, 0, [0, 0, 0], { gloss: G, grain: UP });
  for (const yy of [0.06, 0.95, h - 0.04]) P(bev(L - 0.1, yy === 0.06 ? 0.12 : 0.06, t - 0.02, 0.006), O, WOOD, 0, yy, 0, [0, 0, 0], { gloss: G, grain: X1 });
  P(bev(L + 0.04, 0.035, t + 0.04, 0.012, 2), O, WOOD, 0, h + 0.0175, 0, [0, 0, 0], { gloss: G, grain: X1 });
  P(lath([[0, 0], [0.03, 0], [0.03, 0.01], [0.015, 0.02], [0.012, 0.04], [0.03, 0.07], [0.012, 0.1], [0, 0.105]], 12), RC.BRASS, METAL, L / 2 - 0.035, h + 0.035, 0, [0, 0, 0], { gloss: 0.85 });
  for (const s of [-1, 1]) { const Pf = put(k, x + s * t / 2, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    framedFront(Pf, O, WOOD, 0, 0.51, 0, L - 0.14, 0.8, { rail: 0.06, gloss: G });
    P(cushion(L - 0.16, 0.34, 0.03, 0.02, 0.008), RC.VELVET, FABRIC, 0, 1.2, s * (t / 2 + 0.01), [0, 0, 0], { gloss: 0.15 });
    for (let i = 0; i < 6; i++) P(new THREE.SphereGeometry(0.008, 6, 4), shade(RC.VELVET, 0.6), FABRIC, -L / 2 + 0.2 + i * (L - 0.4) / 5, 1.2 + (i % 2 ? 0.07 : -0.07), s * (t / 2 + 0.026), [0, 0, 0], { gloss: 0.2 });
    P(new THREE.TorusGeometry(0.03, 0.005, 5, 10, Math.PI * 1.2), RC.BRASS, METAL, L / 2 - 0.12, 1.3, s * (t / 2 + 0.03), [0, Math.PI / 2, -Math.PI / 2], { gloss: 0.85 }); }
  k.blockers.push({ x0: x - t / 2, x1: x + t / 2, z0, z1, y1: h }); ghost(k, x - t / 2, 0, z0, x + t / 2, h, z1);
}

// ---------------------------------------------------------------------------------------------------- the pass and the kitchen
// the pass (x0..x1, z0..z1, top at h; the dining room on +z): a stainless counter (brushed panels, kick, a raised marine
// edge on the top), a chrome gantry on two posts with the heat lamps hung under it, a ticket rail with orders on it
export function pass(k, x0, x1, z0, z1, h, lampsAt, gantry = 1.86) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, P = put(k, x, z, 0), S = 0xc0c4ca, C = 0xd8dce0;
  P(bev(w - 0.02, 0.1, d - 0.06, 0.006), 0x3a3c40, METAL, 0, 0.05, 0, [0, 0, 0], { gloss: 0.4 });
  P(bev(w - 0.02, h - 0.1, d - 0.024, 0.004), S, METAL, 0, 0.08 + (h - 0.1) / 2, 0, [0, 0, 0], { gloss: 0.5 });
  for (const s of [-1, 1]) { const n = Math.round(w / 0.5); for (let i = 0; i < n; i++) P(bev(w / n - 0.006, h - 0.16, 0.012, 0.003), S, METAL, -w / 2 + (i + 0.5) * w / n, 0.1 + (h - 0.16) / 2, s * (d / 2 - 0.006), [0, 0, 0], { gloss: 0.6, grain: UP }); }
  P(bev(w, 0.04, d, 0.006), C, METAL, 0, h - 0.02, 0, [0, 0, 0], { gloss: 0.75, grain: X1 });
  for (const s of [-1, 1]) P(bev(w, 0.012, 0.012, 0.004), C, METAL, 0, h + 0.006, s * (d / 2 - 0.006), [0, 0, 0], { gloss: 0.8 });
  for (const s of [-1, 1]) { P(new THREE.CylinderGeometry(0.02, 0.02, gantry - h, 12), C, METAL, s * (w / 2 - 0.04), (h + gantry) / 2, 0, [0, 0, 0], { gloss: 0.85 });
    P(lath([[0, 0], [0.04, 0], [0.04, 0.006], [0.022, 0.016], [0, 0.016]], 12), C, METAL, s * (w / 2 - 0.04), h, 0, [0, 0, 0], { gloss: 0.85 }); }
  P(bev(w - 0.02, 0.03, d - 0.08, 0.008), C, METAL, 0, gantry + 0.015, 0, [0, 0, 0], { gloss: 0.8, grain: X1 });              // the gantry shelf
  P(bev(w - 0.06, 0.02, 0.02, 0.005), C, METAL, 0, gantry - 0.01, d / 2 - 0.05, [0, 0, 0], { gloss: 0.8 });                    // the ticket rail
  for (let i = 0; i < 7; i++) P(bev(0.075, 0.1, 0.002, 0.0005), 0xfaf8f0, PAINT, -w / 2 + 0.3 + i * (w - 0.6) / 6, gantry - 0.06, d / 2 - 0.038, [0.05 * Math.sin(i * 3), 0, 0.06 * Math.cos(i * 2)], { gloss: 0.1 });
  for (const lx of lampsAt) { P(bev(0.34, 0.07, 0.24, 0.012), 0x2a2a2c, PAINT, lx - x, gantry - 0.035, 0, [0, 0, 0], { gloss: 0.6 });   // heat-lamp housings
    P(bev(0.3, 0.012, 0.2, 0.003), 0xb8b8b0, METAL, lx - x, gantry - 0.072, 0, [0, 0, 0], { gloss: 0.9 }); }
  k.colliders.push({ min: V3(x0, 0, z0), max: V3(x1, h, z1) }); k.blockers.push({ x0, x1, z0, z1, y1: h }); ghost(k, x0, 0, z0, x1, h, z1);
}
// a plate waiting on the pass (rimmed white china with a gilt line)
export function passPlate(k, x, y, z) {
  const P = put(k, x, z, 0, y);
  P(lath([[0, 0], [0.06, 0], [0.07, 0.004], [0.1, 0.012], [0.128, 0.016], [0.132, 0.019], [0.127, 0.02], [0.098, 0.014], [0.066, 0.008], [0, 0.008]], 24), RC.CHINA, GLAZE, 0, 0, 0, [0, 0, 0], { gloss: 0.85 });
  P(ring(0.129, 0.0012, 24, 3).rotateX(Math.PI / 2), RC.GILT, METAL, 0, 0.0195, 0, [0, 0, 0], { gloss: 0.8 });
}
// the kitchen's range run along a wall (x0..x1, its back at zb, d deep toward +z, top at h): stainless base units
// (doors with bar handles, ovens with windows), a thick top with an upstand, burners with cast pan supports and
// caps, control knobs, stock pots with lids, and the extraction canopy above with its baffle filters
export function kitchenRange(k, x0, x1, zb, d, h, burnersAt) {
  const x = (x0 + x1) / 2, w = x1 - x0, zc = zb + d / 2, P = put(k, x, zc, Math.PI), S = 0xb8bcc2, C = 0xd0d4da, BL = 0x1a1a1c;
  P(bev(w, 0.1, d - 0.08, 0.006), 0x3a3c40, METAL, 0, 0.05, 0.04, [0, 0, 0], { gloss: 0.4 });
  const n = Math.round(w / 0.6), uw = w / n;
  P(bev(w - 0.02, h - 0.12, d - 0.02, 0.004), S, METAL, 0, 0.1 + (h - 0.12) / 2 - 0.02, 0.01, [0, 0, 0], { gloss: 0.5 });
  for (let i = 0; i < n; i++) { const lx = -w / 2 + (i + 0.5) * uw, oven = i % 3 === 1;
    P(bev(uw - 0.006, h - 0.17, 0.02, 0.004), S, METAL, lx, 0.1 + (h - 0.17) / 2, -d / 2 + 0.01, [0, 0, 0], { gloss: 0.6, grain: UP });
    if (oven) { P(bev(uw - 0.14, 0.26, 0.006, 0.003), BL, GLAZE, lx, 0.48, -d / 2 - 0.002, [0, 0, 0], { gloss: 0.9 }); P(new THREE.CylinderGeometry(0.009, 0.009, uw - 0.16, 8).rotateZ(Math.PI / 2), C, METAL, lx, 0.7, -d / 2 - 0.04, [0, 0, 0], { gloss: 0.9 });
      for (const t of [-1, 1]) P(bev(0.012, 0.012, 0.04, 0.003), C, METAL, lx + t * (uw / 2 - 0.09), 0.7, -d / 2 - 0.02, [0, 0, 0], { gloss: 0.9 }); }
    else { P(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 8), C, METAL, lx + uw / 2 - 0.06, 0.55, -d / 2 - 0.035, [0, 0, 0], { gloss: 0.9 }); for (const t of [-1, 1]) P(bev(0.012, 0.012, 0.035, 0.003), C, METAL, lx + uw / 2 - 0.06, 0.55 + t * 0.085, -d / 2 - 0.018, [0, 0, 0], { gloss: 0.9 }); }
    for (const t of [-1, 1]) P(lath([[0, 0], [0.018, 0], [0.018, 0.012], [0.012, 0.02], [0, 0.022]], 10).rotateX(-Math.PI / 2), BL, PAINT, lx + t * 0.12, h - 0.1, -d / 2, [0, 0, 0], { gloss: 0.5 }); }
  P(bev(w, 0.05, d, 0.008), C, METAL, 0, h - 0.025, 0, [0, 0, 0], { gloss: 0.7, grain: X1 });
  P(bev(w, 0.12, 0.02, 0.005), C, METAL, 0, h + 0.06, d / 2 - 0.01, [0, 0, 0], { gloss: 0.7 });
  for (const bx of burnersAt) for (const dx of [0, 0.5]) { const lx = -(bx + dx - x);
    P(bev(0.4, 0.01, 0.4, 0.004), BL, METAL, lx, h + 0.005, 0, [0, 0, 0], { gloss: 0.3 });
    for (const r of [0, Math.PI / 2]) for (const o of [-0.06, 0.06]) P(bev(0.34, 0.016, 0.012, 0.003), BL, METAL, lx + (r ? o : 0), h + 0.018, r ? 0 : o, [0, r, 0], { gloss: 0.35 });
    P(lath([[0, 0], [0.05, 0], [0.05, 0.012], [0.035, 0.02], [0, 0.022]], 14), 0x2a2a2a, METAL, lx, h + 0.01, 0, [0, 0, 0], { gloss: 0.5 }); }
  for (const bx of burnersAt) { const lx = -(bx - x);      // a stock pot on every other burner: body, rim, handles, lid with a knob
    P(lath([[0, 0], [0.12, 0], [0.122, 0.004], [0.122, 0.18], [0.126, 0.184], [0.12, 0.186], [0.116, 0.004], [0, 0.004]], 20), 0x9aa0a8, METAL, lx, h + 0.026, 0, [0, 0, 0], { gloss: 0.8 });
    P(lath([[0, 0.01], [0.122, -0.006], [0.122, 0], [0.06, 0.016], [0, 0.02]], 20), 0x9aa0a8, METAL, lx, h + 0.212, 0, [0, 0, 0], { gloss: 0.8 });
    P(lath([[0, 0], [0.014, 0], [0.018, 0.012], [0.008, 0.02], [0, 0.022]], 8), BL, PAINT, lx, h + 0.23, 0, [0, 0, 0], { gloss: 0.4 });
    for (const t of [-1, 1]) P(new THREE.TorusGeometry(0.025, 0.006, 5, 10, Math.PI), 0x9aa0a8, METAL, lx + t * 0.135, h + 0.18, 0, [0, 0, t * Math.PI / 2], { gloss: 0.8 });
    k.colliders.push({ min: V3(bx - 0.1, h, zc - 0.1), max: V3(bx + 0.1, h + 0.225, zc + 0.1) }); }      // (food lands on its lid, and never turns up inside it)
  // the canopy: a sloped front, a lip, baffle filters inside
  const cy = 2.2; P(bev(w, 0.42, 0.04, 0.006), S, METAL, 0, cy + 0.21, d / 2, [0, 0, 0], { gloss: 0.6 });
  { const sh = new THREE.Shape([V2(0, 0), V2(0.9, 0), V2(0.9, 0.08), V2(0.4, 0.42), V2(0, 0.42)]), g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-w / 2, 0, 0); g.translate(0, 0, d / 2);
    P(g, S, METAL, 0, cy, 0, [0, 0, 0], { gloss: 0.6, grain: X1 }); }
  for (let i = 0; i < Math.floor(w / 0.5); i++) { P(bev(0.48, 0.012, 0.42, 0.003), 0x8a9098, METAL, -w / 2 + 0.25 + i * 0.5, cy - 0.006, d / 2 - 0.4, [0, 0, 0], { gloss: 0.7, grain: X1 });
    for (let j = 0; j < 5; j++) P(bev(0.46, 0.006, 0.012, 0.002), 0x6a7078, METAL, -w / 2 + 0.25 + i * 0.5, cy - 0.015, d / 2 - 0.56 + j * 0.08, [0, 0, 0], { gloss: 0.6 }); }
  k.colliders.push({ min: V3(x0, 0, zb), max: V3(x1, h, zb + d) }); k.blockers.push({ x0, x1, z0: zb, z1: zb + d, y1: h }); ghost(k, x0, 0, zb, x1, h, zb + d);
}
// a stainless prep table (x0..x1, z0..z1, top at h): the top, round legs on bullet feet, an undershelf, chopping
// boards and a knife block on it
export function prepTable(k, x0, z0, x1, z1, h) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, P = put(k, x, z, 0), C = 0xc8ccd2;
  P(bev(w, 0.04, d, 0.008), C, METAL, 0, h - 0.02, 0, [0, 0, 0], { gloss: 0.7, grain: X1 });
  P(bev(w - 0.1, 0.025, d - 0.1, 0.006), C, METAL, 0, 0.2, 0, [0, 0, 0], { gloss: 0.6, grain: X1 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { P(new THREE.CylinderGeometry(0.02, 0.02, h - 0.08, 10), C, METAL, a * (w / 2 - 0.06), (h - 0.08) / 2 + 0.04, b * (d / 2 - 0.06), [0, 0, 0], { gloss: 0.8 });
    P(lath([[0, 0], [0.022, 0], [0.025, 0.02], [0.02, 0.04], [0, 0.04]], 10), C, METAL, a * (w / 2 - 0.06), 0, b * (d / 2 - 0.06), [0, 0, 0], { gloss: 0.8 }); }
  for (const [lx, c] of [[-1.2, 0xf4f4f0], [-0.5, 0x2e7d32], [0.4, 0xc62828]]) { if (Math.abs(lx) > w / 2 - 0.3) continue; P(bev(0.45, 0.018, 0.3, 0.006), c, PAINT, lx, h + 0.009, 0, [0, 0.05 * lx, 0], { gloss: 0.3 }); }
  if (w > 1.5) { const kx = w / 2 - 0.25; P(bev(0.12, 0.2, 0.1, 0.01), RC.OAK, WOOD, kx, h + 0.1, -d / 4, [-0.3, 0, 0], { gloss: 0.4 });
    for (let i = 0; i < 4; i++) P(bev(0.016, 0.1, 0.022, 0.004), 0x1a1a1a, PAINT, kx - 0.04 + i * 0.027, h + 0.22, -d / 4 + 0.03, [-0.3, 0, 0], { gloss: 0.5 }); }
  k.colliders.push({ min: V3(x0, 0, z0), max: V3(x1, h, z1) }); k.blockers.push({ x0, x1, z0, z1, y1: h }); ghost(k, x0, 0, z0, x1, h, z1);
}
// a swing door leaf (w x hh) hinged at (x, z), turned to ry (the leaf runs along local +x from the hinge): a framed
// leaf with panels, a kick plate, a porthole window in a chrome ring, a push plate, three hinges
export function swingDoor(k, x, z, ry, w = 0.9, hh = 2.0, col = 0x8a6a4a) {
  const P = put(k, x, z, ry), t = 0.045;
  for (const s of [-1, 1]) P(bev(0.08, hh, t, 0.006), col, WOOD, s > 0 ? w - 0.04 : 0.04, hh / 2, 0, [0, 0, 0], { gloss: 0.4, grain: UP });
  for (const [yy, rh] of [[0.06, 0.12], [hh - 0.05, 0.1], [0.95, 0.1]]) P(bev(w - 0.16, rh, t, 0.006), col, WOOD, w / 2, yy, 0, [0, 0, 0], { gloss: 0.4, grain: X1 });
  for (const [y0, y1] of [[0.12, 0.9], [1.0, hh - 0.1]]) P(bev(w - 0.16, y1 - y0, t - 0.016, 0.004), shade(col, 0.9), WOOD, w / 2, (y0 + y1) / 2, 0, [0, 0, 0], { gloss: 0.35, grain: UP });
  for (const s of [-1, 1]) { P(bev(w - 0.04, 0.25, 0.003, 0.001), 0xc8ccd2, METAL, w / 2, 0.14, s * (t / 2 + 0.0015), [0, 0, 0], { gloss: 0.8, grain: X1 });
    P(ring(0.16, 0.014, 24, 6), 0xd0d4da, METAL, w / 2, 1.5, s * (t / 2 - 0.004), [0, 0, 0], { gloss: 0.85 });
    P(new THREE.CircleGeometry(0.15, 20), 0x9ab0b8, GLAZE, w / 2, 1.5, s * 0.004, [0, s > 0 ? 0 : Math.PI, 0], { gloss: 0.95 });
    P(bev(0.1, 0.3, 0.003, 0.001), 0xd0d4da, METAL, w - 0.14, 1.12, s * (t / 2 + 0.0015), [0, 0, 0], { gloss: 0.85 }); }
  for (const yy of [0.25, 1.0, hh - 0.25]) P(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 8), 0xa8862e, METAL, 0, yy, 0, [0, 0, 0], { gloss: 0.8 });
}

// ---------------------------------------------------------------------------------------------------- the private dining room
// the glass screen on the wall line x (z0..z1): a panelled dado wall each side with a moulded oak capping and gilt beads,
// the gilt glazing bars and rails up to top (the glass is restaurant.js's), a fluted gilt pilaster (the door post) at
// zp, and a gilt architrave round the doorway (zp..zd, dh tall) both sides
export function glassScreen(k, x, z0, z1, top, zp, zd, dh = 2.3) {
  const zc = (z0 + z1) / 2, L = z1 - z0, O = RC.OAK, G = RC.GILT;
  for (const s of [-1, 1]) { const Pf = put(k, x + s * 0.1, zc, s > 0 ? -Math.PI / 2 : Math.PI / 2), n = Math.round(L / 0.8);
    for (let i = 0; i < n; i++) framedFront(Pf, 0x8a2a30, PAINT, -L / 2 + (i + 0.5) * L / n, 0.48, 0, L / n - 0.02, 0.72, { rail: 0.06, gloss: 0.35 });
    Pf(bev(L, 0.1, 0.02, 0.004), 0x3a1c10, WOOD, 0, 0.05, -0.01, [0, 0, 0], { gloss: 0.4, grain: X1 }); }
  const P = put(k, x, zc, Math.PI / 2);
  P(bev(L + 0.04, 0.05, 0.28, 0.015, 2), O, WOOD, 0, 0.925, 0, [0, 0, 0], { gloss: 0.45, grain: X1 });                            // the capping
  for (const s of [-1, 1]) P(new THREE.CylinderGeometry(0.01, 0.01, L, 8).rotateZ(Math.PI / 2), G, METAL, 0, 0.905, s * 0.13, [0, 0, 0], { gloss: 0.85 });
  const gh = top - 0.95;
  for (let i = 0; i <= 4; i++) { const lz = -L / 2 + i * L / 4; P(bev(0.06, gh, 0.07, 0.012, 2), G, METAL, Math.max(-L / 2 + 0.03, Math.min(L / 2 - 0.03, lz)), 0.95 + gh / 2, 0, [0, 0, 0], { gloss: 0.7 }); }
  for (const yy of [2.3, top - 0.035]) P(bev(L, 0.07, 0.08, 0.012, 2), G, METAL, 0, yy, 0, [0, 0, 0], { gloss: 0.7 });
  // the pilaster (door post): base, a fluted shaft, a moulded cap
  const Pp = put(k, x, zp, 0);
  Pp(bev(0.24, 0.2, 0.2, 0.01), G, METAL, 0, 0.1, 0, [0, 0, 0], { gloss: 0.7 });
  Pp(bev(0.18, top - 0.45, 0.15, 0.01), G, METAL, 0, 0.2 + (top - 0.45) / 2, 0, [0, 0, 0], { gloss: 0.7 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) Pp(new THREE.CylinderGeometry(0.012, 0.012, top - 0.55, 6), shade(G, 0.8), METAL, s * 0.084, 0.25 + (top - 0.55) / 2, -0.05 + i * 0.033, [0, 0, 0], { gloss: 0.6 });
  Pp(bev(0.24, 0.25, 0.2, 0.012, 2), G, METAL, 0, top - 0.125, 0, [0, 0, 0], { gloss: 0.7 });
  // the doorway's head trim (both faces of the header, from the pilaster to the wall) and a bead under it
  { const za = zp + Math.sign(zd - zp) * 0.075, w = Math.abs(zd - za), Pa = put(k, x, (za + zd) / 2, Math.PI / 2);
    for (const s of [-1, 1]) Pa(bev(w, 0.09, 0.02, 0.006, 2), G, METAL, 0, dh + 0.045, s * 0.06, [0, 0, 0], { gloss: 0.7 });
    Pa(new THREE.CylinderGeometry(0.008, 0.008, w, 8).rotateZ(Math.PI / 2), G, METAL, 0, dh + 0.006, 0, [0, 0, 0], { gloss: 0.85 }); }
}
// a pendant over a table: a ceiling rose, a brass rod with a ball joint, a pleated silk drum shade with brass rims on
// a spider; returns the bulb's y (the glow sits in the shade)
export function pendant(k, x, z, y, ceil, R = 0.32, col = 0xf3d9a0) {
  const P = put(k, x, z, 0);
  P(lath([[0, -0.04], [0.02, -0.04], [0.06, -0.025], [0.1, -0.01], [0.1, 0], [0, 0]], 16), 0xe9dcb8, PAINT, 0, ceil - 0.002, 0, [0, 0, 0], { gloss: 0.3 });
  P(new THREE.CylinderGeometry(0.008, 0.008, ceil - y - 0.2, 8), RC.BRASS, METAL, 0, (ceil + y + 0.2) / 2 - 0.02, 0, [0, 0, 0], { gloss: 0.85 });
  P(new THREE.SphereGeometry(0.02, 10, 8), RC.BRASS, METAL, 0, y + 0.2, 0, [0, 0, 0], { gloss: 0.85 });
  for (let i = 0; i < 4; i++) P(new THREE.CylinderGeometry(0.003, 0.003, R - 0.01, 5).rotateZ(Math.PI / 2).translate(R / 2, 0, 0), RC.BRASS, METAL, 0, y + 0.2, 0, [0, i * Math.PI / 2, 0], { gloss: 0.85 });
  const n = 40, g = new THREE.CylinderGeometry(R, R, 0.24, n * 2, 1, true), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), f = 1 + 0.02 * Math.cos(a * n); q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f); } g.computeVertexNormals();
  P(g, col, FABRIC, 0, y + 0.1, 0, [0, 0, 0], { gloss: 0.1 });
  const g2 = g.clone().scale(0.985, 1, 0.985); g2.setIndex(Array.from(g2.index.array).reverse()); g2.computeVertexNormals(); P(g2, shade(col, 1.05), FABRIC, 0, y + 0.1, 0, [0, 0, 0], { gloss: 0.1 });
  for (const yy of [y - 0.02, y + 0.22]) P(ring(R * 1.02 + 0.002, 0.005, 40, 4).rotateX(Math.PI / 2), RC.BRASS, METAL, 0, yy, 0, [0, 0, 0], { gloss: 0.85 });
  return y + 0.06;
}
// a three-tier birthday cake on a silver stand: iced tiers, piped borders and swags, sugar roses and candles; returns
// the candle flames
export function cake(k, x, y, z) {
  const P = put(k, x, z, 0, y), out = [];
  P(lath([[0, 0], [0.12, 0], [0.12, 0.008], [0.03, 0.02], [0.025, 0.08], [0.04, 0.09], [0.27, 0.095], [0.272, 0.103], [0, 0.105]], 24), 0xd8dce0, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.85 });
  let yy = 0.105;
  for (const [r, th] of [[0.22, 0.12], [0.16, 0.12], [0.1, 0.11]]) {
    P(lath([[0, 0], [r, 0], [r + 0.004, 0.01], [r + 0.004, th - 0.01], [r - 0.004, th], [0, th]], 32), 0xfff0f5, PAINT, 0, yy, 0, [0, 0, 0], { gloss: 0.35 });
    for (const by of [0.006, th - 0.004]) { const nb = Math.round(r * 90); for (let i = 0; i < nb; i++) { const a = i / nb * Math.PI * 2; P(new THREE.SphereGeometry(0.009, 6, 4), 0xffffff, PAINT, Math.cos(a) * (r + 0.004), yy + by, Math.sin(a) * (r + 0.004), [0, 0, 0], { gloss: 0.4 }); } }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P(new THREE.TorusGeometry(0.04, 0.004, 4, 10, Math.PI).rotateX(Math.PI).rotateY(-a + Math.PI / 2), 0xf8bbd0, PAINT, Math.cos(a) * (r + 0.005), yy + th * 0.7, Math.sin(a) * (r + 0.005), [0, 0, 0], { gloss: 0.35 }); }
    yy += th;
  }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, rx = Math.cos(a) * 0.06, rz = Math.sin(a) * 0.06;
    P(new THREE.CylinderGeometry(0.005, 0.005, 0.07, 6), [0xff8fb1, 0x81d4fa, 0xfff59d][i % 3], PAINT, rx, yy + 0.035, rz, [0, 0, 0], { gloss: 0.4 }); out.push([x + rx, y + yy + 0.08, z + rz]); }
  for (const [a, c] of [[0.5, 0xc2185b], [2.6, 0xe91e63], [4.4, 0xad1457]]) for (let j = 0; j < 4; j++) P(new THREE.SphereGeometry(0.014 - j * 0.002, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.6), shade(c, 0.85 + j * 0.06), PAINT, Math.cos(a) * 0.03, yy + 0.002 + j * 0.004, Math.sin(a) * 0.03, [0, j * 1.3, 0], { gloss: 0.3 });
  return out;
}

// ---------------------------------------------------------------------------------------------------- the wine bar and the lounge
// the bar counter (x0..x1 deep, z0..z1 long, h tall; the customers on -x): a panelled oak front (fielded panels
// between pilasters), a recessed plinth, a brass foot rail on brackets, a thick mahogany top with an arm-rest roll and
// a gilt bead under it
export function barCounter(k, x0, x1, z0, z1, h) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, L = z1 - z0, d = x1 - x0, P = put(k, x, z, Math.PI / 2), O = RC.OAK, M = 0x3a140a, G = 0.45;
  P(bev(L - 0.04, 0.1, d - 0.12, 0.006), RC.DARKOAK, WOOD, 0, 0.05, 0.05, [0, 0, 0], { gloss: 0.3, grain: X1 });
  P(bev(L - 0.02, h - 0.15, d - 0.04, 0.006), O, WOOD, 0, 0.1 + (h - 0.15) / 2, 0, [0, 0, 0], { gloss: G, grain: UP });
  const n = Math.round(L / 0.9), bw = L / n;
  for (let i = 0; i < n; i++) framedFront(P, O, WOOD, -L / 2 + (i + 0.5) * bw, 0.1 + (h - 0.15) / 2, -d / 2 + 0.02, bw - 0.1, h - 0.3, { rail: 0.07, gloss: G });
  for (let i = 0; i <= n; i++) P(bev(0.08, h - 0.15, 0.03, 0.008, 2), shade(O, 0.85), WOOD, -L / 2 + i * bw + (i === 0 ? 0.04 : i === n ? -0.04 : 0), 0.1 + (h - 0.15) / 2, -d / 2 + 0.005, [0, 0, 0], { gloss: G, grain: UP });
  P(bev(L + 0.12, 0.05, d + 0.16, 0.02, 2), M, WOOD, 0, h - 0.025, -0.02, [0, 0, 0], { gloss: 0.6, grain: X1 });
  P(new THREE.CylinderGeometry(0.035, 0.035, L + 0.1, 14).rotateZ(Math.PI / 2), M, WOOD, 0, h - 0.025, -d / 2 - 0.08, [0, 0, 0], { gloss: 0.6, grain: X1 });                  // arm-rest roll
  P(new THREE.CylinderGeometry(0.006, 0.006, L, 8).rotateZ(Math.PI / 2), RC.GILT, METAL, 0, h - 0.056, -d / 2 - 0.006, [0, 0, 0], { gloss: 0.85 });
  P(new THREE.CylinderGeometry(0.025, 0.025, L - 0.2, 14).rotateZ(Math.PI / 2), RC.BRASS, METAL, 0, 0.2, -d / 2 - 0.16, [0, 0, 0], { gloss: 0.9 });                          // foot rail
  for (let i = 0; i <= n; i++) { const lx = -L / 2 + 0.1 + i * (L - 0.2) / n; P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0.2, -0.16), V3(0, 0.24, -0.1), V3(0, 0.28, 0.003)]), 6, 0.012, 6), RC.BRASS, METAL, lx, 0, -d / 2, [0, 0, 0], { gloss: 0.9 });
    P(lath([[0, 0], [0.03, 0], [0.03, 0.01], [0, 0.012]], 10).rotateX(-Math.PI / 2), RC.BRASS, METAL, lx, 0.28, -d / 2 + 0.004, [0, 0, 0], { gloss: 0.9 }); }
  k.colliders.push({ min: V3(x0 - 0.1, h - 0.05, z0 - 0.06), max: V3(x1 + 0.1, h, z1 + 0.06) }); k.blockers.push({ x0, x1, z0, z1, y1: h }); ghost(k, x0, 0, z0, x1, h, z1);
}
// the wine wall: an oak rack against the wall at x (facing -x), z0..z1, y0..y1: a dark back, shelves and dividers
// making cubbies, a bottle lying in each with its neck and foil out, side pilasters, a cornice and a plinth
export function wineWall(k, x, z0, z1, y0, y1, cell = 0.12) {
  const zc = (z0 + z1) / 2, L = z1 - z0, H = y1 - y0, D = 0.3, P = put(k, x - D, zc, Math.PI / 2), O = 0x5a2e16;      // (local z: 0 the front, D the wall)
  P(bev(L, H, 0.02, 0.004), 0x1e0e06, WOOD, 0, y0 + H / 2, D - 0.01, [0, 0, 0], { gloss: 0.3, grain: UP });
  const nc = Math.round(L / cell), nr = Math.round(H / cell), cw = L / nc, ch = H / nr;
  for (let j = 0; j <= nr; j++) P(bev(L, 0.012, D - 0.02, 0.003), O, WOOD, 0, y0 + j * ch, D / 2 - 0.01, [0, 0, 0], { gloss: 0.35, grain: X1 });
  for (let i = 0; i <= nc; i++) P(bev(0.012, H, D - 0.02, 0.003), O, WOOD, -L / 2 + i * cw, y0 + H / 2, D / 2 - 0.01, [0, 0, 0], { gloss: 0.35, grain: UP });
  for (const s of [-1, 1]) P(bev(0.07, H + 0.1, 0.04, 0.008, 2), O, WOOD, s * (L / 2 + 0.03), y0 + H / 2, 0.0, [0, 0, 0], { gloss: 0.4, grain: UP });
  P(bev(L + 0.2, 0.08, D + 0.06, 0.012, 2), O, WOOD, 0, y1 + 0.04, D / 2 - 0.03, [0, 0, 0], { gloss: 0.4, grain: X1 });
  P(bev(L + 0.12, 0.05, D, 0.008), O, WOOD, 0, y0 - 0.025, D / 2, [0, 0, 0], { gloss: 0.4, grain: X1 });
  const GL = [0x1f3a1c, 0x2a1a10, 0x16301e, 0x3a2410], FOIL = [0x7a1020, 0xc9a24a, 0x1a1a1a, 0x5a0f18, 0xe0d8c0];
  const bottle = lath([[0.0, -0.1], [0.036, -0.1], [0.036, 0.02], [0.03, 0.05], [0.015, 0.075], [0.013, 0.12], [0.014, 0.13], [0, 0.13]], 7); bottle.rotateX(-Math.PI / 2);
  const foil = lath([[0.0, 0.085], [0.0145, 0.085], [0.0145, 0.132], [0, 0.132]], 7); foil.rotateX(-Math.PI / 2);
  let r = 7;
  for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) { r = (r * 16807) % 2147483647; if (r % 23 === 0) continue;      // (a few gaps: drunk)
    const lx = -L / 2 + (i + 0.5) * cw, ly = y0 + j * ch + 0.006 + 0.037, gz = D - 0.13;
    P(bottle.clone(), GL[r % 4], GLAZE, lx, ly, gz, [0, 0, 0], { gloss: 0.85 }); P(foil.clone().scale(1.002, 1.002, 1), FOIL[(r >> 3) % 5], METAL, lx, ly, gz - 0.0005, [0, 0, 0], { gloss: 0.7 }); }
  ghost(k, x - D, y0, z0, x, y1, z1);
}
// a velvet club chair at (x, z), its back toward ry (as restaurant.js's seats): turned bun feet, a piped base, a
// buttoned seat cushion, rolled arms with piped ends, a deep-buttoned back with a rolled top
export function clubChair(k, x, z, ry, col = RC.VELVET) {
  const P = put(k, x, z, ry), dk = shade(col, 0.7);
  for (const a of [-1, 1]) for (const b of [-1, 1]) P(lath([[0, 0], [0.025, 0], [0.035, 0.02], [0.03, 0.045], [0.02, 0.05], [0, 0.05]], 10), RC.DARKOAK, WOOD, a * 0.3, 0, b * 0.3, [0, 0, 0], { gloss: 0.5 });
  P(cushion(0.76, 0.24, 0.76, 0.05, 0.0), col, FABRIC, 0, 0.17, 0, [0, 0, 0], { gloss: 0.15 });
  P(cushion(0.5, 0.12, 0.56, 0.04, 0.025), col, FABRIC, 0, 0.35, -0.06, [0, 0, 0], { gloss: 0.15 });
  for (const s of [-1, 1]) { P(cushion(0.13, 0.34, 0.72, 0.05, 0.0), col, FABRIC, s * 0.315, 0.45, 0, [0, 0, 0], { gloss: 0.15 });
    P(new THREE.CylinderGeometry(0.075, 0.075, 0.72, 16).rotateX(Math.PI / 2), col, FABRIC, s * 0.32, 0.62, 0, [0, 0, 0], { gloss: 0.15 });
    P(new THREE.CircleGeometry(0.075, 16), dk, FABRIC, s * 0.32, 0.62, -0.361, [0, Math.PI, 0], { gloss: 0.2 }); }
  P(cushion(0.76, 0.6, 0.16, 0.05, 0.0).rotateX(0.08), col, FABRIC, 0, 0.6, 0.3, [0, 0, 0], { gloss: 0.15 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) P(new THREE.SphereGeometry(0.01, 6, 4), dk, FABRIC, -0.18 + i * 0.12 + (j ? 0.06 : 0), 0.56 + j * 0.13, 0.225 + j * 0.01, [0, 0, 0], { gloss: 0.25 });
  P(new THREE.CylinderGeometry(0.06, 0.06, 0.76, 16).rotateZ(Math.PI / 2), col, FABRIC, 0, 0.88, 0.33, [0, 0, 0], { gloss: 0.15 });
}
// a low pedestal table: a marble top with a brass edge band, a turned oak column, three scrolled feet
export function pedestalTable(k, x, z, r = 0.4, h = 0.475) {
  const P = put(k, x, z, 0);
  P(lath([[0, 0], [r - 0.01, 0], [r, 0.01], [r, 0.03], [r - 0.01, 0.04], [0, 0.04]], 36), 0xefe8dc, STONE, 0, h - 0.04, 0, [0, 0, 0], { gloss: 0.6 });
  P(ring(r + 0.002, 0.006, 40, 4).rotateX(Math.PI / 2), RC.BRASS, METAL, 0, h - 0.02, 0, [0, 0, 0], { gloss: 0.85 });
  P(lath([[0.05, 0], [0.06, 0.03], [0.04, 0.06], [0.035, 0.14], [0.05, 0.18], [0.04, 0.22], [0.035, h - 0.12], [0.05, h - 0.09], [0.09, h - 0.05], [0.12, h - 0.04]], 14), RC.DARKOAK, WOOD, 0, 0, 0, [0, 0, 0], { gloss: 0.5 });
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0.04, 0.08, 0), V3(0.12, 0.05, 0), V3(0.2, 0.025, 0), V3(0.24, 0.03, 0)]), 8, 0.02, 6), RC.DARKOAK, WOOD, 0, 0, 0, [0, a, 0], { gloss: 0.5 });
    P(lath([[0, 0], [0.022, 0], [0.024, 0.012], [0, 0.014]], 8), RC.BRASS, METAL, Math.cos(a) * 0.24, 0, -Math.sin(a) * 0.24, [0, 0, 0], { gloss: 0.85 }); }
  k.colliders.push({ min: V3(x - r * 0.7, h - 0.05, z - r * 0.7), max: V3(x + r * 0.7, h, z + r * 0.7) }); k.blockers.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, y1: h });
}

// ---------------------------------------------------------------------------------------------------- the foyer
// the maître d's lectern at (x, z): a panelled oak body on a plinth, a sloped desk falling toward +z (the book on it is
// restaurant.js's label) with a brass book stop, a pen ledge at the top with a brass bell on it
export function lectern(k, x, z, w = 0.6, d = 0.5, h = 1.0) {
  const P = put(k, x, z, 0), O = RC.OAK;
  P(bev(w + 0.04, 0.08, d + 0.04, 0.008), RC.DARKOAK, WOOD, 0, 0.04, 0, [0, 0, 0], { gloss: 0.4, grain: X1 });
  P(bev(w, h - 0.1, d, 0.008), O, WOOD, 0, 0.08 + (h - 0.1) / 2, 0, [0, 0, 0], { gloss: 0.45, grain: UP });
  for (const s of [-1, 1]) framedFront(put(k, x, z + s * d / 2, s > 0 ? Math.PI : 0), O, WOOD, 0, 0.55, 0, w - 0.1, 0.7, { rail: 0.06, gloss: 0.45 });
  { const sh = new THREE.Shape([V2(-d / 2 - 0.03, 0), V2(d / 2 + 0.06, 0), V2(d / 2 + 0.06, 0.03), V2(-d / 2 - 0.03, 0.03 + (d + 0.09) * Math.tan(0.35))]), g = new THREE.ExtrudeGeometry(sh, { depth: w + 0.06, bevelEnabled: false });
    g.rotateY(-Math.PI / 2); g.translate((w + 0.06) / 2, 0, 0); P(g, shade(O, 1.1), WOOD, 0, h - 0.02, 0, [0, 0, 0], { gloss: 0.5, grain: X1 }); }
  P(bev(w + 0.06, 0.03, 0.012, 0.004), RC.BRASS, METAL, 0, h + 0.02, d / 2 + 0.066, [0, 0, 0], { gloss: 0.85 });
  { const yb = h + 0.01 + (d + 0.09) * Math.tan(0.35); P(bev(w + 0.06, 0.02, 0.07, 0.006), shade(O, 1.1), WOOD, 0, yb + 0.01, -d / 2 - 0.0, [0, 0, 0], { gloss: 0.5, grain: X1 });   // the pen ledge at the top, a brass bell on it
    P(lath([[0, 0], [0.03, 0], [0.03, 0.006], [0.026, 0.01], [0.024, 0.03], [0.012, 0.042], [0.004, 0.044], [0.004, 0.054], [0, 0.056]], 14), RC.BRASS, METAL, w / 2 - 0.07, yb + 0.02, -d / 2, [0, 0, 0], { gloss: 0.9 }); }
  k.blockers.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y1: h }); ghost(k, x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
}
// a rope stanchion: weighted domed base, turned column, a ball top with a ring for the rope hooks
export function stanchion(k, x, z, h = 0.95) {
  const P = put(k, x, z, 0), B = RC.BRASS;
  P(lath([[0, 0], [0.16, 0], [0.16, 0.012], [0.12, 0.03], [0.05, 0.05], [0.03, 0.06], [0, 0.06]], 24), B, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.85 });
  P(lath([[0.025, 0.05], [0.03, 0.09], [0.022, 0.12], [0.02, h - 0.1], [0.026, h - 0.08], [0.02, h - 0.06], [0.03, h - 0.04], [0, h - 0.03]], 14), B, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.85 });
  P(new THREE.SphereGeometry(0.04, 14, 10), B, METAL, 0, h, 0, [0, 0, 0], { gloss: 0.9 });
  P(ring(0.03, 0.006, 14, 5).rotateX(Math.PI / 2), B, METAL, 0, h - 0.07, 0, [0, 0, 0], { gloss: 0.9 });
}
// a velvet rope between two stanchions at a and b ([x, z]): it sags, brass snap hooks on the stanchions' rings
export function rope(k, a, b, y, sag = 0.13) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, pts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12, s = 0.07 + t * (L - 0.14); pts.push(V3(a[0] + ux * s, y - sag * 4 * t * (1 - t), a[1] + uz * s)); }
  k.parts.push(sp(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.018, 8), RC.VELVET, FABRIC, [0, 0, 0], [0, 0, 0], { gloss: 0.15 }));
  for (const [p, s] of [[a, 1], [b, -1]]) { const ex = p[0] + s * ux * 0.055, ez = p[1] + s * uz * 0.055;
    k.parts.push(sp(new THREE.CylinderGeometry(0.021, 0.021, 0.04, 10).rotateZ(Math.PI / 2).rotateY(-Math.atan2(uz, ux)), RC.BRASS, METAL, [ex + s * ux * 0.01, y, ez + s * uz * 0.01], [0, 0, 0], { gloss: 0.85 }));
    k.parts.push(sp(rodG([ex - s * ux * 0.01, y, ez - s * uz * 0.01], [p[0] + s * ux * 0.03, y + 0.01, p[1] + s * uz * 0.03], 0.006, 6), RC.BRASS, METAL, [0, 0, 0], [0, 0, 0], { gloss: 0.85 })); }
}
// the waiting bench along the wall (x0..x1 deep, z0..z1 long; the seat faces -x): turned legs, an oak rail, a
// buttoned velvet seat, a buttoned back panel in an oak frame against the wall
export function waitingBench(k, x0, x1, z0, z1) {
  const zc = (z0 + z1) / 2, L = z1 - z0, d = x1 - x0, P = put(k, (x0 + x1) / 2, zc, Math.PI / 2), V = RC.VELVET;
  for (const a of [-1, 1]) for (const b of [-1, 0, 1]) P(lath([[0.018, 0], [0.024, 0.03], [0.02, 0.08], [0.028, 0.18], [0.022, 0.24], [0.026, 0.3], [0.026, 0.32]], 10), RC.DARKOAK, WOOD, b * (L / 2 - 0.08), 0, a * (d / 2 - 0.1), [0, 0, 0], { gloss: 0.5 });
  P(bev(L - 0.04, 0.08, d - 0.04, 0.008), RC.OAK, WOOD, 0, 0.32 + 0.04, 0, [0, 0, 0], { gloss: 0.45, grain: X1 });
  P(cushion(L - 0.06, 0.08, d - 0.06, 0.03, 0.02), V, FABRIC, 0, 0.44, -0.01, [0, 0, 0], { gloss: 0.15, grain: X1 });
  for (let i = 0; i < Math.round(L / 0.3); i++) P(new THREE.SphereGeometry(0.009, 6, 4), shade(V, 0.6), FABRIC, -L / 2 + 0.15 + i * 0.3, 0.484, -0.01, [0, 0, 0], { gloss: 0.2 });
  P(bev(L, 0.62, 0.04, 0.01), RC.OAK, WOOD, 0, 0.78, d / 2 - 0.03, [0, 0, 0], { gloss: 0.45 });
  P(cushion(L - 0.1, 0.5, 0.06, 0.03, 0.0), V, FABRIC, 0, 0.78, d / 2 - 0.08, [0, 0, 0], { gloss: 0.15 });
  for (let i = 0; i < Math.round(L / 0.25); i++) for (let j = 0; j < 2; j++) P(new THREE.SphereGeometry(0.009, 6, 4), shade(V, 0.6), FABRIC, -L / 2 + 0.15 + i * 0.25 + (j ? 0.125 : 0), 0.68 + j * 0.2, d / 2 - 0.11, [0, 0, 0], { gloss: 0.2 });
  k.blockers.push({ x0, x1, z0, z1, y1: 0.45 }); ghost(k, x0, 0, z0, x1, 0.45, z1); ghost(k, x1 - 0.05, 0.45, z0, x1, 1.09, z1);
}
// the cloakroom: an open oak wardrobe at x0..x1, z0..z1 (open toward +x): sides, back, plinth, a cornice, a hat shelf
// with a bowler on it, a brass rail with coats on wooden hangers
export function cloakroom(k, x0, x1, z0, z1, h, coats) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, L = z1 - z0, d = x1 - x0, P = put(k, x, z, -Math.PI / 2), O = 0x3a2416;
  for (const s of [-1, 1]) P(bev(0.03, h - 0.1, d, 0.006), O, WOOD, s * (L / 2 - 0.015), 0.1 + (h - 0.1) / 2, 0, [0, 0, 0], { gloss: 0.4, grain: UP });
  P(bev(L - 0.06, h - 0.1, 0.02, 0.004), shade(O, 0.85), WOOD, 0, 0.1 + (h - 0.1) / 2, d / 2 - 0.01, [0, 0, 0], { gloss: 0.35, grain: UP });
  P(bev(L, 0.1, d - 0.03, 0.006), shade(O, 0.8), WOOD, 0, 0.05, 0.015, [0, 0, 0], { gloss: 0.35 });
  P(bev(L - 0.06, 0.02, d - 0.02, 0.004), O, WOOD, 0, 0.11, 0, [0, 0, 0], { gloss: 0.4 });
  P(bev(L + 0.06, 0.05, d + 0.04, 0.01, 2), O, WOOD, 0, h + 0.025, -0.02, [0, 0, 0], { gloss: 0.45, grain: X1 });
  P(bev(L - 0.06, 0.022, d - 0.04, 0.004), O, WOOD, 0, h - 0.25, 0.0, [0, 0, 0], { gloss: 0.4, grain: X1 });
  P(new THREE.CylinderGeometry(0.012, 0.012, L - 0.06, 10).rotateZ(Math.PI / 2), RC.BRASS, METAL, 0, h - 0.35, 0.02, [0, 0, 0], { gloss: 0.85 });
  P(lath([[0, 0], [0.16, 0], [0.165, 0.008], [0.15, 0.012], [0.1, 0.014], [0.1, 0.06], [0.085, 0.1], [0.04, 0.12], [0, 0.122]], 20), 0x141414, FABRIC, -L / 4, h - 0.239, 0, [0, 0, 0], { gloss: 0.25 });   // a bowler hat
  coats.forEach((col, i) => { const lx = -L / 2 + 0.17 + i * (L - 0.34) / Math.max(1, coats.length - 1), yt = h - 0.37;
    P(new THREE.TorusGeometry(0.02, 0.003, 4, 8, Math.PI * 1.5), 0xc0c0c0, METAL, lx, yt + 0.02, 0.02, [0, Math.PI / 2, 0], { gloss: 0.85 });
    P(bev(0.4, 0.025, 0.015, 0.006), 0x8a5a2b, WOOD, lx, yt - 0.01, 0.02, [0, 0, 0], { gloss: 0.5 });
    const g = new THREE.CylinderGeometry(0.17, 0.22, 0.95, 12, 4), q = g.attributes.position; for (let j = 0; j < q.count; j++) q.setZ(j, q.getZ(j) * 0.35 + 0.006 * Math.sin(q.getX(j) * 40)); g.computeVertexNormals();
    P(g, col, FABRIC, lx, yt - 0.49, 0.02, [0, 0, 0], { gloss: 0.1 });
    P(new THREE.CylinderGeometry(0.06, 0.075, 0.06, 10).scale(1, 1, 0.6), col, FABRIC, lx, yt, 0.02, [0, 0, 0], { gloss: 0.1 }); });
  k.blockers.push({ x0, x1, z0, z1, y1: h }); ghost(k, x0, 0, z0, x1, h, z1);
}

// ---------------------------------------------------------------------------------------------------- the room's shell
// a profile swept round a w x h rectangle in the local x-y plane, facing -z (a picture frame, a window casing, a
// coffer's moulding, a raised field): prof [[inset, out]] from the back of the outer edge over the face (inset in from
// the outer edge, out toward -z); the corners come out mitred. A point given twice makes a crisp edge there. fill:
// close the middle with a flat at the last point
export function rectSweep(w, h, prof, { fill = false } = {}) {
  const P = [], I = [];
  const rows = prof.map(([ins, out]) => { const a = w / 2 - ins, b = h / 2 - ins; return [[-a, -b, -out], [a, -b, -out], [a, b, -out], [-a, b, -out]]; });
  for (let s = 0; s < 4; s++) {
    const base = P.length / 3;
    for (let i = 0; i < prof.length; i++) P.push(...rows[i][s], ...rows[i][(s + 1) % 4]);
    for (let i = 0; i < prof.length - 1; i++) { const A = base + i * 2, B = A + 1, A2 = A + 2, B2 = A + 3; I.push(A, B2, B, A, A2, B2); }
  }
  if (fill) { const r = rows[prof.length - 1], base = P.length / 3; for (const v of r) P.push(...v); I.push(base, base + 2, base + 1, base, base + 3, base + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// a wall's frame (gardenfit's onWall: axis the wall runs along, c its face, a along it, d the way it faces): the placer
// (local x along the wall, y up, -z into the room) and where a local point is in the world
const wallFrame = (k, axis, c, a, d) => { const ry = faceRy(axis, d), x = axis === 'x' ? a : c, z = axis === 'x' ? c : a, cs = Math.cos(ry), sn = Math.sin(ry);
  return [onWall(k, axis, c, a, d), (lx, y, lz) => [x + lx * cs + lz * sn, y, z - lx * sn + lz * cs]]; };
const PAPER = 0.0045;      // (the damask paper's face: what's fixed to the wall sits on it)
const SKIRT = [[0, 0], [0.024, 0], [0.024, 0], [0.024, 0.13], [0.022, 0.138], [0.017, 0.142], [0.017, 0.15], [0.02, 0.158], [0.02, 0.166], [0.014, 0.176], [0.01, 0.188], [0.006, 0.196], [0.006, 0.2], [0, 0.2]];
const DADO = [[0, 0], [0.01, 0], [0.016, 0.006], [0.018, 0.014], [0.026, 0.022], [0.03, 0.034], [0.028, 0.046], [0.02, 0.054], [0.02, 0.06], [0.014, 0.066], [0, 0.07]];
const PRAIL = [[0, 0], [0.008, 0], [0.012, 0.004], [0.02, 0.012], [0.022, 0.022], [0.016, 0.03], [0.016, 0.036], [0, 0.04]];
const CORNICE = [[0, 0], [0.012, 0], [0.016, 0.005], [0.018, 0.012], [0.022, 0.02], [0.022, 0.03], [0.022, 0.075], [0.05, 0.075], [0.056, 0.08], [0.058, 0.085], [0.058, 0.085], [0.058, 0.12],
  [0.062, 0.124], [0.07, 0.132], [0.085, 0.15], [0.1, 0.172], [0.115, 0.195], [0.125, 0.214], [0.132, 0.228], [0.136, 0.236], [0.136, 0.24], [0, 0.24]];
const PANEL_MOULD = [[0, 0], [0, 0.004], [0.004, 0.01], [0.009, 0.013], [0.014, 0.012], [0.018, 0.008], [0.02, 0.004], [0.02, 0]];
const FIELD = [[0, 0], [0, 0.004], [0.004, 0.006], [0.004, 0.006], [0.04, 0.015], [0.04, 0.015], [0.044, 0.017]];
// the dressing on one wall face (kit.wallFaces' face: axis its normal): a moulded oak skirting, fielded wainscot
// panels (stiles, rails, raised fields in moulded frames) to a gilt moulded dado rail, the damask paper, a moulded
// picture rail, a dentilled cornice with a gilt bead. Behind anything standing against the wall from the floor to over
// the dado (a banquette, the sideboard) the wainscot stops.
export function wallDress(k, f, H, paper, { tile = 0.7, cream = 0xeadcbc, dado = 0.92, rail = 2.9 } = {}) {
  const axis = f.axis === 'x' ? 'z' : 'x', CR = 0xf2e6c8, B = 0.004;
  // each band stops where something stands in it (a banquette, the sideboard, the pass counter, a doorway's header)
  const n = f.axis === 'x' ? 0 : 2, al = f.axis === 'x' ? 2 : 0;
  const items = (k.boxRec || []).filter(o => f.dir > 0 ? (o.max[n] > f.c + 0.002 && o.min[n] < f.c + 0.15) : (o.min[n] < f.c - 0.002 && o.max[n] > f.c - 0.15));
  const runsFor = (y0, y1, dep, low = 0) => { let r = [[f.a0, f.a1]];      // (low: something whose top is less than this into the band, a bench's back, doesn't stop it: it runs on behind)
    for (const o of items) { if (o.max[1] <= y0 + low + 1e-6 || o.min[1] >= y1 - 1e-6 || (f.dir > 0 ? o.min[n] - f.c : f.c - o.max[n]) >= dep) continue; const u = o.min[al], v = o.max[al];
      r = r.flatMap(([p, q]) => (v <= p || u >= q) ? [[p, q]] : [[p, u], [v, q]].filter(([s2, t]) => t - s2 > 0.05)); }
    return r; };
  const along = (r0, r1) => wallFrame(k, axis, f.c, (r0 + r1) / 2, f.dir)[0];
  for (const [r0, r1] of runsFor(0, dado + 0.07, 0.045)) {
    const rl = r1 - r0, Q = along(r0, r1);
    Q(new THREE.BoxGeometry(rl, dado + 0.07, 0.012), cream, PAINT, 0, (dado + 0.07) / 2, -0.006, [0, 0, 0], { gloss: 0.35 });            // the boarding behind the panels
    mould(Q, 0x3a1c10, WOOD, SKIRT, rl, 0, 0, -0.012, 0, { gloss: 0.45 });                                                           // the skirting
    Q(bev(rl, 0.1, 0.02, 0.004), cream, PAINT, 0, 0.25, -0.022, [0, 0, 0], { gloss: 0.4, grain: X1 });                                  // bottom rail
    Q(bev(rl, 0.1, 0.02, 0.004), cream, PAINT, 0, dado - 0.05, -0.022, [0, 0, 0], { gloss: 0.4, grain: X1 });                           // top rail
    const np = Math.max(1, Math.round(rl / 0.62)), bay = rl / np, sw = 0.08, ph = dado - 0.4;
    for (let i = 0; i <= np; i++) { const sx = -rl / 2 + i * bay + (i === 0 ? sw / 2 : i === np ? -sw / 2 : 0);
      Q(bev(sw, ph + 0.002, 0.02, 0.004), cream, PAINT, sx, 0.3 + ph / 2, -0.022, [0, 0, 0], { gloss: 0.4, grain: UP }); }          // stiles
    for (let i = 0; i < np; i++) { const pw = bay - sw, px = -rl / 2 + (i + 0.5) * bay, py = 0.3 + ph / 2;
      if (pw < 0.12) continue;
      Q(rectSweep(pw, ph, PANEL_MOULD), shade(cream, 1.04), PAINT, px, py, -0.012, [0, 0, 0], { gloss: 0.4 });                        // the panel's moulding
      Q(rectSweep(pw - 0.05, ph - 0.05, FIELD, { fill: true }), cream, PAINT, px, py, -0.012, [0, 0, 0], { gloss: 0.4 }); }          // the raised field
    mould(Q, RC.GILT, METAL, DADO, rl, 0, dado, -0.012, 0, { gloss: 0.75 });                                                           // the dado rail
  }
  // the damask paper. Over a door, a booth divider or anything else that stops short of the cornice it carries on above
  // it; its pattern is set out on the wall itself, so it runs on unbroken from piece to piece
  const p0 = dado + 0.07, p1 = H - 0.24, nx = f.axis === 'x' ? f.dir : 0, nz = f.axis === 'x' ? 0 : f.dir;
  const lv = [p0, ...[...new Set(items.filter(o => o.max[1] > p0 + 0.15 && o.max[1] < p1 - 0.05 && (f.dir > 0 ? o.min[n] - f.c : f.c - o.max[n]) < 0.005).map(o => o.max[1]))].sort((a, b) => a - b), p1];
  for (let j = 0; j + 1 < lv.length; j++) { const ya = lv[j], yb = lv[j + 1], hh = yb - ya, py = (ya + yb) / 2;
    if (hh < 0.004) continue;
    for (const [r0, r1] of runsFor(ya, yb, 0.005, j ? 0 : 0.15)) { const l2 = r1 - r0, m2 = (r0 + r1) / 2;
      const m = f.axis === 'x' ? k.texBox(B, hh, l2, f.c + f.dir * B / 2, py, m2, paper, { tile }) : k.texBox(l2, hh, B, m2, py, f.c + f.dir * B / 2, paper, { tile });
      const q = m.geometry.attributes.position, uv = m.geometry.attributes.uv, nr = m.geometry.attributes.normal;
      for (let i = 0; i < q.count; i++) if (Math.abs(nr.getX(i) * nx + nr.getZ(i) * nz) > 0.5) uv.setXY(i, ((q.getX(i) + m.position.x) * nz - (q.getZ(i) + m.position.z) * nx) / tile, (q.getY(i) + py) / tile); } }
  for (const [r0, r1] of runsFor(rail, rail + 0.04, 0.03)) mould(along(r0, r1), CR, PAINT, PRAIL, r1 - r0, 0, rail, -B, 0, { gloss: 0.35 });   // the picture rail
  for (const [r0, r1] of runsFor(H - 0.24, H, 0.14)) { const Q = along(r0, r1), l2 = r1 - r0;
    mould(Q, CR, PAINT, CORNICE, l2, 0, H - 0.24, 0, 0, { gloss: 0.25 });                                                                    // the cornice
    Q(new THREE.CylinderGeometry(0.006, 0.006, l2, 8).rotateZ(Math.PI / 2), RC.GILT, METAL, 0, H - 0.122, -0.057, [0, 0, 0], { gloss: 0.8 });   // its gilt bead
    const nd = Math.floor((l2 - 0.02) / 0.05);
    for (let i = 0; i < nd; i++) Q(new THREE.BoxGeometry(0.024, 0.042, 0.028), CR, PAINT, -l2 / 2 + 0.035 + i * (l2 - 0.07) / Math.max(1, nd - 1), H - 0.187, -0.036, [0, 0, 0], { gloss: 0.25 }); }   // the dentils
}
// a brass wall light (onWall's axis/c/a/d; y the back plate's centre): a cast oval plate with a beaded rim, a knop
// above and a drop below, one or two scrolled arms (a curl under each) to a drip pan and a candle sleeve, a pleated silk
// shade with brass rims on a carrier and a finial. Returns the bulbs (world)
export function sconce(k, axis, c, a, y, d, { arms = 1, span = 0.2, out = 0.15, silk = 0xf6dcb0 } = {}) {
  const [P, W] = wallFrame(k, axis, c, a, d), Bc = RC.BRASS, o = { gloss: 0.85 }, bulbs = [];
  P(lath([[0, 0], [0.048, 0], [0.048, 0.004], [0.042, 0.01], [0.03, 0.016], [0.014, 0.02], [0, 0.021]], 20).rotateX(-Math.PI / 2).scale(1, 1.75, 1), Bc, METAL, 0, y, -PAPER, [0, 0, 0], o);
  for (let i = 0; i < 18; i++) { const t = i / 18 * Math.PI * 2; P(new THREE.SphereGeometry(0.0045, 6, 4), shade(Bc, 1.08), METAL, Math.cos(t) * 0.046, y + Math.sin(t) * 0.0805, -PAPER - 0.004, [0, 0, 0], o); }
  P(lath([[0, 0], [0.008, 0], [0.012, 0.008], [0.006, 0.016], [0.01, 0.024], [0.004, 0.032], [0, 0.036]], 10), Bc, METAL, 0, y + 0.07, -PAPER - 0.012, [0, 0, 0], o);
  P(lath([[0, 0], [0.008, 0], [0.012, 0.01], [0.006, 0.02], [0.009, 0.03], [0, 0.046]], 10).rotateX(Math.PI), Bc, METAL, 0, y - 0.07, -PAPER - 0.012, [0, 0, 0], o);
  P(lath([[0.018, 0], [0.02, 0.006], [0.014, 0.014], [0.012, 0.02], [0, 0.02]], 12).rotateX(-Math.PI / 2), Bc, METAL, 0, y, -PAPER - 0.016, [0, 0, 0], o);      // the arm's collar
  for (const s of arms === 2 ? [-1, 1] : [0]) {
    const ex = s * span, cy = y + 0.035, cz = -out;
    const cv = new THREE.CatmullRomCurve3([V3(0, y, -0.028), V3(ex * 0.25, y - 0.045, -out * 0.35), V3(ex * 0.7, y - 0.055, -out * 0.75), V3(ex, y - 0.02, cz), V3(ex, cy - 0.004, cz)]);
    P(new THREE.TubeGeometry(cv, 20, 0.0075, 7), Bc, METAL, 0, 0, 0, [0, 0, 0], o);
    { const p = cv.getPoint(0.45); P(new THREE.TorusGeometry(0.016, 0.0035, 5, 12, Math.PI * 1.5), Bc, METAL, p.x, p.y - 0.018, p.z, [0, s ? Math.atan2(-out, ex) : Math.PI / 2, 0], o); }   // the curl under it
    P(lath([[0.006, 0], [0.03, 0.004], [0.034, 0.011], [0.028, 0.013], [0.016, 0.015], [0.013, 0.024], [0.013, 0.026], [0, 0.026]], 16), Bc, METAL, ex, cy, cz, [0, 0, 0], o);    // drip pan
    P(new THREE.CylinderGeometry(0.0115, 0.0115, 0.07, 10), RC.WAX, PAINT, ex, cy + 0.06, cz, [0, 0, 0], { gloss: 0.3 });                         // candle sleeve
    const sy = cy + 0.075, n = 22, g = new THREE.CylinderGeometry(0.046, 0.078, 0.11, n * 2, 1, true), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const t = Math.atan2(q.getZ(i), q.getX(i)), f2 = 1 + 0.035 * Math.cos(t * n); q.setX(i, q.getX(i) * f2); q.setZ(i, q.getZ(i) * f2); } g.computeVertexNormals();
    P(g, silk, FABRIC, ex, sy + 0.055, cz, [0, 0, 0], { gloss: 0.1 });
    const g2 = g.clone().scale(0.975, 1, 0.975); g2.setIndex(Array.from(g2.index.array).reverse()); g2.computeVertexNormals(); P(g2, shade(silk, 1.05), FABRIC, ex, sy + 0.055, cz, [0, 0, 0], { gloss: 0.1 });
    P(ring(0.081, 0.003, 32, 4).rotateX(Math.PI / 2), Bc, METAL, ex, sy, cz, [0, 0, 0], o); P(ring(0.048, 0.003, 24, 4).rotateX(Math.PI / 2), Bc, METAL, ex, sy + 0.11, cz, [0, 0, 0], o);
    for (let i = 0; i < 3; i++) P(new THREE.CylinderGeometry(0.002, 0.002, 0.046, 4).rotateZ(Math.PI / 2).translate(0.023, 0, 0), Bc, METAL, ex, sy + 0.108, cz, [0, i * Math.PI * 2 / 3, 0], o);   // the carrier
    P(lath([[0, 0], [0.008, 0], [0.01, 0.008], [0.004, 0.016], [0, 0.022]], 10), Bc, METAL, ex, sy + 0.108, cz, [0, 0, 0], o);                     // its finial
    bulbs.push(W(ex, cy + 0.11, cz));
  }
  return bulbs;
}
// a gilt picture frame (onWall's axis/c/a/d; y the picture's centre, w x h the picture): a swept moulding (an outer
// bead, a scotia, a raised ogee, a hollow, a sight bead) with pearls round the sight, shells on the corners, a cartouche
// crest, a brass title plate; hung by two cords from a hook on the picture rail. light: a brass picture light over it
// (returns its bulbs). The canvas goes CANVAS_OUT off the wall, behind the sight bead
export const CANVAS_OUT = 0.024;
export function giltFrame(k, axis, c, a, y, w, h, d, { rail = 2.9, light = false } = {}) {
  const [P, W] = wallFrame(k, axis, c, a, d), G = RC.GILT, o = { gloss: 0.75 }, Bw = 0.09, ow = w + 2 * Bw, oh = h + 2 * Bw, out = [];
  P(rectSweep(ow, oh, [[0, 0], [0, 0], [0, 0.03], [0.006, 0.038], [0.014, 0.042], [0.02, 0.04], [0.026, 0.034], [0.034, 0.036], [0.044, 0.048], [0.054, 0.054], [0.062, 0.05], [0.07, 0.04], [0.076, 0.034], [0.082, 0.036], [0.086, 0.032], [0.09, 0.026], [0.09, 0.026], [0.09, 0.0]]),
    G, METAL, 0, y, -PAPER, [0, 0, 0], o);
  for (const [L2, horiz] of [[w + 0.016, true], [h + 0.016, false]]) { const nn = Math.round(L2 / 0.024);      // pearls round the sight
    for (const s of [-1, 1]) for (let i = 0; i < nn; i++) { const t = -L2 / 2 + (i + 0.5) * L2 / nn;
      P(new THREE.SphereGeometry(0.0055, 6, 4), shade(G, 1.1), METAL, horiz ? t : s * (w / 2 + 0.012), horiz ? y + s * (h / 2 + 0.012) : y + t, -PAPER - 0.035, [0, 0, 0], o); } }
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const cx = sx * (ow / 2 - 0.04), cy = y + sy * (oh / 2 - 0.04), base = Math.atan2(-sy, -sx);      // shells on the corners
    for (let i = -3; i <= 3; i++) { const t = base + i * 0.3; P(new THREE.SphereGeometry(0.008, 6, 4).scale(1, 3.2, 0.9), shade(G, 1.04), METAL, cx + Math.cos(t) * 0.022, cy + Math.sin(t) * 0.022, -PAPER - 0.05, [0, 0, t - Math.PI / 2], o); }
    P(new THREE.SphereGeometry(0.012, 8, 6).scale(1, 1, 0.7), G, METAL, cx, cy, -PAPER - 0.052, [0, 0, 0], o); }
  { const cy = y + oh / 2 + 0.03;      // the crest: an oval cartouche with leaves either side
    P(lath([[0, 0], [0.05, 0], [0.05, 0.006], [0.042, 0.014], [0.026, 0.02], [0, 0.022]], 18).rotateX(-Math.PI / 2).scale(1, 0.75, 1), G, METAL, 0, cy, -PAPER - 0.02, [0, 0, 0], o);
    P(ring(0.05, 0.005, 24, 5).scale(1, 0.75, 1), shade(G, 1.08), METAL, 0, cy, -PAPER - 0.022, [0, 0, 0], o);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P(new THREE.SphereGeometry(0.009, 6, 4).scale(1, 2.8, 0.8), shade(G, 1.03), METAL, s * (0.065 + i * 0.03), cy - 0.012 - i * 0.004, -PAPER - 0.03, [0, 0, s * (1.2 + i * 0.12)], o); }
  P(bev(0.16, 0.03, 0.004, 0.0015), RC.BRASS, METAL, 0, y - oh / 2 + 0.045, -PAPER - 0.05, [0, 0, 0], { gloss: 0.9 });                   // the title plate
  const hy = rail + 0.03, ty = y + oh / 2 - 0.03;      // the hook on the picture rail, the cords down behind the frame
  P(new THREE.TorusGeometry(0.014, 0.003, 5, 10, Math.PI * 1.3), RC.BRASS, METAL, 0, hy, -PAPER - 0.024, [0, Math.PI / 2, Math.PI * 0.35], { gloss: 0.85 });
  P(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 5), RC.BRASS, METAL, 0, hy - 0.035, -PAPER - 0.032, [0, 0, 0], { gloss: 0.85 });
  for (const s of [-1, 1]) k.parts.push(sp(rodG(W(0, hy - 0.06, -PAPER - 0.032), W(s * (w / 2 + 0.02), ty, -PAPER - 0.01), 0.0022, 5), 0xb8a070, FABRIC, [0, 0, 0], [0, 0, 0], { gloss: 0.3 }));
  if (light) {      // a brass picture light: a round plate, a curved arm, a long hood with the bulbs under it
    const ly = y + oh / 2 + 0.16, hl = Math.min(0.8, w * 0.55);
    P(lath([[0, 0], [0.03, 0], [0.03, 0.006], [0.018, 0.014], [0, 0.016]], 16).rotateX(-Math.PI / 2), RC.BRASS, METAL, 0.12, ly, -PAPER, [0, 0, 0], o);
    const cv = new THREE.CatmullRomCurve3([V3(0.12, ly, -0.012), V3(0.12, ly + 0.04, -0.07), V3(0.12, ly + 0.03, -0.15), V3(0.12, ly - 0.005, -0.19)]);
    P(new THREE.TubeGeometry(cv, 14, 0.006, 6), RC.BRASS, METAL, 0, 0, 0, [0, 0, 0], o);
    const hd = new THREE.CylinderGeometry(0.04, 0.04, hl, 18, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-0.5);      // (tipped toward the picture in its own frame:
    P(hd, RC.BRASS, METAL, 0, ly - 0.02, -0.2, [0, 0, 0], o);      //  P's x turn is the world's, and faced the room on the far wall)
    const hd2 = hd.clone(); hd2.setIndex(Array.from(hd2.index.array).reverse()); hd2.computeVertexNormals(); P(hd2, 0xf3e6c0, PAINT, 0, ly - 0.02, -0.2, [0, 0, 0], { gloss: 0.5 });
    for (const s of [-1, 1]) P(new THREE.CircleGeometry(0.04, 12, 0, Math.PI).rotateY(s * Math.PI / 2).rotateX(-0.5), RC.BRASS, METAL, s * hl / 2, ly - 0.02, -0.2, [0, 0, 0], o);
    for (const t of [-0.3, 0, 0.3]) out.push(W(t * hl, ly - 0.035, -0.205));
  }
  return out;
}
// a box sash window (onWall's axis/c/a/d; the opening centred at y, w x h; the street a picture behind it): a deep
// moulded casing with a gilt bead, an oak window board with a bullnose on two turned brackets, the two sashes (stiles,
// rails, meeting rails, glazing bars, the top sash's horns), a brass fastener and sash lifts. Returns each sash's pane
// as [w, h, x, y, z, ry] (world) for the see-through sheet
export function sashWindow(k, axis, c, a, y, w, h, d, { paint = 0xf2ead8 } = {}) {
  const [P, W] = wallFrame(k, axis, c, a, d), o = { gloss: 0.45 }, y0 = y - h / 2, y1 = y + h / 2, ry = faceRy(axis, d), glass = [];
  const CB = 0.1, CAS = [[0, 0], [0, 0.02], [0.006, 0.026], [0.012, 0.026], [0.012, 0.026], [0.016, 0.03], [0.02, 0.04], [0.03, 0.05], [0.045, 0.058], [0.06, 0.062], [0.075, 0.064], [0.086, 0.065], [0.09, 0.06], [0.094, 0.066], [0.1, 0.066], [0.1, 0.066], [0.1, 0]];
  P(rectSweep(w + 2 * CB, h + 2 * CB, CAS), paint, PAINT, 0, y, -PAPER, [0, 0, 0], o);
  for (const [L2, hz] of [[w + 0.12, true], [h + 0.12, false]]) for (const s of [-1, 1]) {      // the gilt bead round the casing
    const g = new THREE.CylinderGeometry(0.005, 0.005, L2, 8); if (hz) g.rotateZ(Math.PI / 2);
    P(g, RC.GILT, METAL, hz ? 0 : s * (w / 2 + 0.06), hz ? y + s * (h / 2 + 0.06) : y, -PAPER - 0.062, [0, 0, 0], { gloss: 0.8 }); }
  const bw = w + 2 * CB + 0.08, by = y0 - 0.018;      // the window board, two turned brackets under its horns
  P(bev(bw, 0.03, 0.096, 0.012, 2), RC.OAK, WOOD, 0, by, -PAPER - 0.048, [0, 0, 0], { gloss: 0.5, grain: X1 });
  for (const s of [-1, 1]) P(lath([[0, 0], [0.018, 0], [0.024, 0.014], [0.016, 0.03], [0.02, 0.05], [0.01, 0.07], [0, 0.075]], 10).scale(0.9, 1, 0.75).rotateX(Math.PI), RC.OAK, WOOD, s * (w / 2 + CB - 0.01), by - 0.015, -PAPER - 0.03, [0, 0, 0], { gloss: 0.45 });
  const mid = y + 0.01, sash = (sy0, sy1, lz, top) => {      // a sash: the top one behind, the bottom one in front; three panes over two
    const sw2 = 0.045, tr = top ? 0.05 : 0.03, br = top ? 0.03 : 0.07, sh2 = sy1 - sy0, cy = (sy0 + sy1) / 2, dz = 0.03;
    for (const s of [-1, 1]) P(bev(sw2, sh2 + (top ? 0.045 : 0), dz, 0.004), paint, PAINT, s * (w / 2 - sw2 / 2), cy - (top ? 0.0225 : 0), lz, [0, 0, 0], { ...o, grain: UP });
    P(bev(w - 2 * sw2 + 0.002, tr, dz, 0.004), paint, PAINT, 0, sy1 - tr / 2, lz, [0, 0, 0], { ...o, grain: X1 });
    P(bev(w - 2 * sw2 + 0.002, br, dz + (top ? 0 : 0.004), 0.004), paint, PAINT, 0, sy0 + br / 2, lz, [0, 0, 0], { ...o, grain: X1 });
    const gx0 = -w / 2 + sw2, gx1 = w / 2 - sw2, gy0 = sy0 + br, gy1 = sy1 - tr;
    for (const t of [1 / 3, 2 / 3]) P(bev(0.016, gy1 - gy0 + 0.002, 0.022, 0.003), paint, PAINT, gx0 + (gx1 - gx0) * t, (gy0 + gy1) / 2, lz, [0, 0, 0], { ...o, grain: UP });
    P(bev(gx1 - gx0 + 0.002, 0.016, 0.022, 0.003), paint, PAINT, 0, (gy0 + gy1) / 2, lz, [0, 0, 0], { ...o, grain: X1 });
    if (top) for (const s of [-1, 1]) P(lath([[0, 0], [0.014, 0], [0.02, 0.012], [0.014, 0.024], [0, 0.03]], 8).scale(1, 1, 0.7).rotateX(Math.PI), paint, PAINT, s * (w / 2 - sw2 / 2), sy0 - 0.045, lz, [0, 0, 0], o);   // the horns
    const [gx, gy, gz] = W(0, (gy0 + gy1) / 2, lz); glass.push([gx1 - gx0, gy1 - gy0, gx, gy, gz, ry]);
  };
  sash(mid - 0.016, y1, -PAPER - 0.02, true); sash(y0, mid + 0.016, -PAPER - 0.052, false);
  P(bev(0.05, 0.006, 0.026, 0.002), RC.BRASS, METAL, -0.02, mid + 0.019, -PAPER - 0.052, [0, 0, 0], { gloss: 0.9 });                   // the fastener on the meeting rail
  P(new THREE.TorusGeometry(0.016, 0.0035, 5, 10, Math.PI).rotateX(-Math.PI / 2), RC.BRASS, METAL, -0.02, mid + 0.023, -PAPER - 0.052, [0, 0, 0], { gloss: 0.9 });
  for (const s of [-1, 1]) P(new THREE.TorusGeometry(0.014, 0.003, 5, 10, Math.PI).rotateX(-Math.PI / 2), RC.BRASS, METAL, s * w / 4, y0 + 0.035, -PAPER - 0.0735, [0, 0, 0], { gloss: 0.9 });   // the lifts
  return glass;
}
// a coffered ceiling: a grid of cells (cell metres square, nx x nz from x0, z0), a cell coffered where it keeps m clear
// of every wall (walls: [x0, z0, x1, z1] boxes that reach the ceiling). plan.at(x, z): the ceiling a fitting there
// hangs from (under a beam or a boss: their soffit)
export function cofferPlan(H, { x0, z0, nx, nz, cell, walls, m = 0.15 }) {
  const hit = (a0, b0, a1, b1) => walls.some(([u0, v0, u1, v1]) => a0 < u1 && a1 > u0 && b0 < v1 && b1 > v0), on = [];
  for (let i = 0; i < nx; i++) { on[i] = []; for (let j = 0; j < nz; j++) { const cx0 = x0 + i * cell, cz0 = z0 + j * cell; on[i][j] = !hit(cx0 - m, cz0 - m, cx0 + cell + m, cz0 + cell + m); } }
  const In = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && on[i][j], D = 0.16, DB = 0.18, hw = 0.14;
  const segX = [], segZ = [], nodes = new Map();      // beams along x (grid line j, cell i), along z (grid line i, cell j); where they cross
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) if (In(i, j) || In(i, j - 1)) segX.push([i, j]);
  for (let i = 0; i <= nx; i++) for (let j = 0; j < nz; j++) if (In(i, j) || In(i - 1, j)) segZ.push([i, j]);
  for (const [i, j] of segX) { nodes.set(i + ',' + j, [i, j]); nodes.set(i + 1 + ',' + j, [i + 1, j]); } for (const [i, j] of segZ) { nodes.set(i + ',' + j, [i, j]); nodes.set(i + ',' + (j + 1), [i, j + 1]); }
  const X = (i) => x0 + i * cell, Z = (j) => z0 + j * cell;
  const at = (x, z, r = 0.13) => {
    for (const [i, j] of nodes.values()) if (Math.abs(X(i) - x) < hw + r && Math.abs(Z(j) - z) < hw + r) return H - DB;
    for (const [i, j] of segX) if (Math.abs(Z(j) - z) < hw + r && x > X(i) - 0.01 && x < X(i + 1) + 0.01) return H - D;
    for (const [i, j] of segZ) if (Math.abs(X(i) - x) < hw + r && z > Z(j) - 0.01 && z < Z(j + 1) + 0.01) return H - D;
    return H; };
  return { H, nx, nz, cell, In, segX, segZ, nodes, X, Z, at, D, DB };
}
const BEAM = [[-0.14, 0], [-0.12, -0.004], [-0.108, -0.012], [-0.102, -0.024], [-0.1, -0.036], [-0.1, -0.036], [-0.1, -0.13], [-0.1, -0.13], [-0.094, -0.14], [-0.086, -0.146], [-0.084, -0.152], [-0.076, -0.158], [-0.07, -0.16], [-0.07, -0.16],
  [0.07, -0.16], [0.07, -0.16], [0.076, -0.158], [0.084, -0.152], [0.086, -0.146], [0.094, -0.14], [0.1, -0.13], [0.1, -0.13], [0.1, -0.036], [0.1, -0.036], [0.102, -0.024], [0.108, -0.012], [0.12, -0.004], [0.14, 0]];
const COFFER = [[0, 0], [0, 0], [0, 0.012], [0.006, 0.018], [0.012, 0.03], [0.02, 0.038], [0.03, 0.042], [0.04, 0.042], [0.046, 0.036], [0.05, 0.03], [0.05, 0.03], [0.06, 0.014], [0.068, 0.008], [0.07, 0]];
// build it: moulded beams with gilt beads along every cell edge (the outer ones are the border), a boss with a gilt
// rosette where they cross, in each coffer a moulded frame with a gilt bead and a rosette (none where a fitting hangs)
export function cofferedCeiling(k, plan, fixtures = [], { col = 0xe8d6a8, frame = 0xf0e2bc } = {}) {
  const { H, cell, segX, segZ, nodes, X, Z, In, nx, nz } = plan, G = RC.GILT, o = { gloss: 0.3 }, P = put(k, 0, 0, 0);
  const shp = new THREE.Shape(BEAM.map(([u, v]) => new THREE.Vector2(u, v)));
  const beam = (L) => { const g = new THREE.ExtrudeGeometry(shp, { depth: L, bevelEnabled: false, curveSegments: 2 }); g.deleteAttribute('uv'); g.translate(0, 0, -L / 2); return g; };   // (its section in x-y, its length along z)
  const runs = (segs, key, along) => { const by = new Map(); for (const s of segs) { if (!by.has(s[key])) by.set(s[key], []); by.get(s[key]).push(s[along]); }
    const out = []; for (const [line, list] of by) { list.sort((p, q) => p - q); let s0 = list[0], p = list[0];
      for (const v of [...list.slice(1), Infinity]) { if (v === p + 1) { p = v; continue; } out.push([line, s0, p + 1]); s0 = v; p = v; } } return out; };
  for (const [j, i0, i1] of runs(segX, 1, 0)) { const a = X(i0) - 0.1, b = X(i1) + 0.1, L = b - a, z = Z(j);
    P(beam(L).rotateY(Math.PI / 2), col, PAINT, (a + b) / 2, H, z, [0, 0, 0], o);
    for (const s of [-1, 1]) P(new THREE.CylinderGeometry(0.007, 0.007, L - 0.02, 8).rotateZ(Math.PI / 2), G, METAL, (a + b) / 2, H - 0.13, z + s * 0.1, [0, 0, 0], { gloss: 0.8 }); }
  for (const [i, j0, j1] of runs(segZ, 0, 1)) { const a = Z(j0) - 0.1, b = Z(j1) + 0.1, L = b - a, x = X(i);
    P(beam(L), col, PAINT, x, H, (a + b) / 2, [0, 0, 0], o);
    for (const s of [-1, 1]) P(new THREE.CylinderGeometry(0.007, 0.007, L - 0.02, 8).rotateX(Math.PI / 2), G, METAL, x + s * 0.1, H - 0.13, (a + b) / 2, [0, 0, 0], { gloss: 0.8 }); }
  const near = (x, z, r) => fixtures.some(([fx, fz]) => Math.hypot(fx - x, fz - z) < r);
  const rosette = (x, y, z, r) => { P(lath([[0, -0.034], [r * 0.3, -0.03], [r * 0.45, -0.02], [r * 0.8, -0.014], [r, -0.006], [r, 0]], 16), G, METAL, x, y, z, [0, 0, 0], { gloss: 0.75 });
    for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2; P(new THREE.SphereGeometry(r * 0.28, 6, 4).scale(1, 0.35, 2.2), shade(G, 1.06), METAL, x + Math.sin(t) * r * 0.62, y - 0.012, z + Math.cos(t) * r * 0.62, [0, t, 0], { gloss: 0.75 }); } };
  for (const [i, j] of nodes.values()) { const x = X(i), z = Z(j);
    P(bev(0.26, 0.04, 0.26, 0.008, 2), col, PAINT, x, H - plan.D, z, [0, 0, 0], o);
    if (!near(x, z, 0.3)) rosette(x, H - plan.DB, z, 0.08); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (!In(i, j)) continue; const cx = X(i) + cell / 2, cz = Z(j) + cell / 2, iw = cell - 0.28;
    P(rectSweep(iw, iw, COFFER).rotateX(-Math.PI / 2), frame, PAINT, cx, H, cz, [0, 0, 0], o);
    P(rectSweep(iw - 0.14, iw - 0.14, [[0, 0], [0, 0.006], [0.006, 0.012], [0.012, 0.006], [0.012, 0]]).rotateX(-Math.PI / 2), G, METAL, cx, H, cz, [0, 0, 0], { gloss: 0.8 });
    if (!near(cx, cz, 0.55)) rosette(cx, H, cz, 0.12); }
}
