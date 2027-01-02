// THE OYSTERFLEET: Ronnie's local and workplace, laid out from the floor plan (every room where it's
// labelled, every doorway where the plan has one). The plan is drawn in pixels; P(x, y) turns a point
// on it into metres (x east, z south, 0.024 m per pixel):
//   top:    Men's toilets, Disabled toilet, the little corridor to them, Women's toilets, the Entrance
//           booking area (front doors on its angled corner), the bar's back room
//   middle: the main pub floor: a RAISED seating area top-left (booths along the wall), the DJ booth,
//           a brick pillar with a fruit machine, tables everywhere, booth partitions; the long angled
//           BAR down the right with stools all along it; staff room, a corridor and the back room
//           (beer kegs) behind it
//   left:   the Kitchen and the restaurant's own entrance
//   bottom: the Conservatory (booths and tables, glass roof), a passage out to the beer garden, and
//           the Gambling room full of fruit machines
// Look kept from the old pub: cream tongue-and-groove bulkheads, red-brick pillar with up/down lights,
// dark wood posts and beams, burgundy carpet, honey-oak bar with brass rails and burgundy stools,
// wheelback chairs, iron chandeliers, amber pendants, street-view windows with curtains.
import * as THREE from './three.js';
import { mergeGeometries, cyl as CYL } from './three.js';
import { part, merge, vcLambert, sealSolid } from '../geo.js';
import { RoundedBoxGeometry } from './roundbox.js';
import { streetViewTex } from './kit.js';
import { Dormant, standing } from './dormant.js';
import { NEW_ON, footOf, displayParts, sceneryParts } from '../newitems.js';
import { canGeo, canMat, CAN_R, CAN_H } from '../energycan.js';
import { meshOf, sp, tag, tagAll, guessKind, reliefFromMaps, bev, moulding, turned as lathe, cushion, WOOD as KW, FABRIC as KF, LEATHER as KL, METAL as KM, GLAZE as KG, PAINT as KP, STONE as KS } from './surface.js';
import { skyDome, waterMaterial, updateOutdoor, leafyHedge, leafyBall, pottedPlant, figTree, terrace, HAZE, grassTufts } from './outdoor.js';
import { REST, REST_BOUNDS, REST_H, inRestaurant, inNewArea, buildRestaurant } from './oysterRestaurant.js';
import { buildCarPark, inCarPark } from './carpark.js';
import { groundPatch } from './ground.js';
import { buildExterior } from './oysterExterior.js';
import { sightlines } from './sightlines.js';
import { walkersBag } from '../brands.js';
import { seeded, dressTable, stockShelf, fridgeMood, FRIDGE_THEMES, fridgeGlass, barTopWear, floorWear, poster, socket, lightSwitch, radiator, extinguisher, callPoint, dartboard, framedShirt, fontBadge, pumpClipFace, barRunner, RUNNER_BRANDS } from './pubDress.js';
import { Kit, carpetTex, tileTex, canvasTex, canvasGone, FONT, brickTex, booksWallTex, tngTex, oakPanelTex, woodTex } from './kit.js';
import { late, breath } from '../breath.js';
import { asked, onReseed, turnedInto } from './standin.js';

const H = 3.0;
const S = 0.024;
// tiny labels (a fridge's 3°C, a FIRE plate, the bar's cards) drawn at 4096px a metre: as sharp as a headset shows them
// from 35cm. At kit.label's least (512 across) they were 5000-8500 a metre: 10MB more of sign sheet, all of it never seen
const LABEL_PPM = 4096;
const X = (px) => (px - 600) * S, Z = (py) => (py - 975) * S;
// what the pub's own colours are made of (anything else is guessed from its colour: surface.js guessKind)
const KNOWN = new Map([[0xfbfbfb, [5, 0.85]], [0xf8f8f6, [5, 0.75]], [0x7a1f2a, [3, 0.5]], [0x7a1f24, [3, 0.5]], [0xd8b07a, [3, 0.45]], [0xb88e5a, [3, 0.4]],
  [0xeee6d6, [6, 0.12]], [0xf2ecdf, [6, 0.12]], [0xe9dcc6, [6, 0.12]], [0x1a1a1a, [6, 0.35]], [0x111111, [6, 0.35]], [0x222222, [6, 0.35]], [0x161616, [6, 0.4]],
  [0xb8bcc2, [4, 0.6]], [0x8a9098, [4, 0.55]], [0xc8ccd2, [4, 0.65]], [0xd8dce0, [4, 0.8]], [0xc8ccd0, [4, 0.7]], [0x9aa0a6, [4, 0.55]], [0xc9a24a, [4, 0.7]], [0xb87333, [4, 0.6]], [0xd4af37, [4, 0.7]]]);
const KIND = (hex) => guessKind(hex, KNOWN);      // (what a piece nobody tagged is made of, by its colour)
const GZ = Z(1645), GZ1 = GZ + 26, GX0 = -10, GX1 = X(1045);          // the beer garden behind the pub (metres)
const CONS_WIN = [-6.85, -4.1, -1.35, 1.4], WIN_Y0 = 0.75, WIN_Y1 = 2.45;   // the conservatory's windows (centres, sill, head)
const LANTERN = [-7.9, 8.55, 2.35, 15.5], LANTERN_UP = 0.28, LANTERN_RISE = 1.25;   // the conservatory's glass roof lantern: the hole in the ceiling [x0, z0, x1, z1], its upstand, and the pitch up to the ridge
// a corridor down the left of the conservatory, from the pub to a back door out on to the deck
const COR_X0 = -9.72, COR_X1 = -8.32, PIL2_X = COR_X1 + 0.08 + 0.28, BDOOR = [-9.45, -8.55], BDOOR_H = 2.2;
// every opening in the back wall of the conservatory + corridor: [x0, x1, bottom, top]
const BACK_HOLES = [[BDOOR[0], BDOOR[1], 0, BDOOR_H], ...CONS_WIN.map(c => [c - 1.1, c + 1.1, WIN_Y0, WIN_Y1])];
const DW = 1.0;                                                         // the deck outside the back door was widened by this much (everything beyond moved back)
const B = { x0: REST_BOUNDS.x0, x1: X(1045) + 7, z0: REST_BOUNDS.z0, z1: GZ1 + DW };          // (out to the left for the restaurant)
// the walkable rooms on the plan (pixels); everything else inside the bounds is solid
const INSIDE = [
  [[175, 305], [415, 305], [415, 465], [175, 465]],                                    // men's
  [[215, 465], [355, 465], [355, 605], [215, 605]],                                    // disabled
  [[355, 465], [415, 465], [415, 605], [355, 605]],                                    // corridor to the toilets
  [[415, 345], [615, 345], [615, 605], [415, 605]],                                    // women's
  [[615, 465], [695, 385], [775, 385], [835, 425], [835, 505], [755, 605], [615, 605]], // entrance booking area
  [[195, 605], [855, 605], [855, 1305], [195, 1305]],                                  // pub floor + the bar
  [[835, 925], [895, 925], [895, 1305], [835, 1305]],                                  // corridor behind the bar
  [[855, 690], [1045, 690], [1045, 975], [855, 975]],                                  // staff room
  [[895, 975], [1045, 975], [1045, 1305], [895, 1305]],                                // back room
  [[195, 1305], [795, 1305], [795, 1645], [195, 1645]],                                // conservatory + passage to the garden
  [[795, 1305], [975, 1305], [975, 1620], [795, 1620]],                                // gambling room
  [[0, 605], [195, 605], [195, 1060], [0, 1060]],                                      // kitchen (widened west into the restaurant's back-bar aisle)
  [[0, 1060], [195, 1060], [195, 1190], [0, 1190]],                                    // restaurant entrance
].map(poly => poly.map(([x, y]) => [X(x), Z(y)]));
INSIDE.push([[GX0, GZ], [GX1, GZ], [GX1, GZ1 + DW], [GX0, GZ1 + DW]]);                   // the beer garden
for (const poly of Object.values(REST)) INSIDE.push(poly);                          // the restaurant, its side room, toilets, the kitchen extension
const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const pi = poly[i], pj = poly[j], xi = pi[0], zi = pi[1], xj = pj[0], zj = pj[1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const inside = (x, z) => { for (let i = 0; i < INSIDE.length; i++) if (inPoly(INSIDE[i], x, z)) return true; return false; };      // (no closure or array made per point: it's asked ~millions of times while the level's lit)
// the raised seating area (top left of the pub floor), and the two steps up into it
const RAISE = 0.2;
const BRIDGES = [5.4, -6.4];                                                        // the garden's two footbridges (their left edge, 1.6m wide, in the garden's mirrored x)
const RAISED = [[195, 605], [355, 605], [355, 685], [455, 785], [455, 965], [195, 965]].map(([x, y]) => [X(x), Z(y)]);
export function pubFloorAt(x, z) {
  if (inPoly(RAISED, x, z)) return RAISE;
  if (x > X(300) && x < X(370) && z > Z(965) && z < Z(965) + 0.32) return RAISE / 2;    // the step
  const mx = GX0 + GX1 - x;                                                              // (the garden is built mirrored)
  { const dx = Math.abs(mx + 1.2), dz = Math.abs(z - 31.4 - DW), a = 3.45 * Math.cos(Math.PI / 8); if (dx < a && dz < a && dx + dz < a * Math.SQRT2) return 0.15; }   // the garden bar's octagonal platform (outdoorBar)
  if (BRIDGES.some(b => mx > b && mx < b + 1.6) && z > 19.4 + DW && z < 22.9 + DW) return 0.2 * Math.sin(Math.PI * (z - 19.4 - DW) / 3.5);   // the bridges over the stream
  if (mx > 7.6 && mx < GX1 && z > 22.6 + DW && z < GZ1 - 2 + DW) return 0.3;                      // the raised deck along the river
  if (mx > 7.3 && mx < 7.6 && z > 22.6 + DW && z < GZ1 - 2 + DW) return 0.15;                    // its step
  return 0;
}

export async function buildPub(scene) {
  const sceneStart = scene.children.length; let patio = null;
  const k = new Kit(scene, { ...B, y1: REST_H });                      // (the restaurant's dining room is the tallest room)
  k.bakeIn = (x, z) => (z < GZ - 0.02 && inside(x, z)) || inNewArea(x, z) || Math.hypot(x + 1.2, z - 31.4) < 3.7 || Math.hypot(x - (GX0 + GX1 + 1.2), z - (31.4 + DW)) < 3.7;   // (the garden bar: where it's built, and where it ends up once the garden is shifted and mirrored, when the light is baked)   // (baked lamp light: the rooms, and under the garden bar's roof)
  // (the same said as shapes, for the workers that do the sums: crew.js, bakecore.js area(). Change one, change both)
  k.bakeSpec = { polys: INSIDE.map(p => ({ p, z1: GZ - 0.02 })).concat(Object.values(REST).map(p => ({ p }))), rounds: [[-1.2, 31.4, 3.7], [GX0 + GX1 + 1.2, 31.4 + DW, 3.7]] };
  const WALL = 0xeee6d6, PLASTER = 0xf2ecdf, DARKWOOD = 0x3a2416, WOOD = 0x4a2c18, REDLEATHER = 0x7a1f2a, BRASS = 0xc9a24a, CREAM = 0xe8dcc0, LIGHTWOOD = 0xc89a5a;
  const CHROME = 0xd8dce0, STEEL = 0xb8bcc2, DSTEEL = 0x8a9098, WHITE = 0xf8f8f6, PORCELAIN = 0xfbfbfb;
  if (late()) await breath(); const BRICK = oldBrickTex(), BOOKS = booksWallTex(), TNG = tngTex(), OAK = oakPanelTex();
  if (late()) await breath(); const WTILE = tileTex('#f6f6f3', '#efefec', '#c9c9c4', 32), GTILE = tileTex('#dfe9ee', '#d4e0e6', '#a9b6bc', 32), KTILE = tileTex('#ffffff', '#f2f2f2', '#c0c0c0', 32);
  const R = (x0, z0, x1, z1, h, y, color, opts) => k.box(Math.abs(x1 - x0), h, Math.abs(z1 - z0), (x0 + x1) / 2, y ?? h / 2, (z0 + z1) / 2, color, opts);
  const XA = new THREE.Vector3(1, 0, 0), YA = new THREE.Vector3(0, 1, 0), ZA = new THREE.Vector3(0, 0, 1);
  const Pt = (g, c, kd, gl, x, y, z, rot = [0, 0, 0], grain = null) => k.parts.push(sp(g, c, kd, [x, y, z], rot, { gloss: gl, grain }));   // a part with its material, placed
  const darkPost = (x, z, w, h, col) => { Pt(bev(w - 0.024, h - 0.3, w - 0.024, 0.012, 1), col, KW, 0.3, x, 0.18 + (h - 0.3) / 2, z, [0, 0, 0], YA); k.blockers.push({ x0: x - w / 2, x1: x + w / 2, z0: z - w / 2, z1: z + w / 2, y1: h });
    Pt(bev(w, 0.16, w, 0.012, 2), col, KW, 0.3, x, 0.08, z, [0, 0, 0], YA); Pt(bev(w - 0.01, 0.025, w - 0.01, 0.01, 2), col, KW, 0.35, x, 0.1725, z);
    Pt(bev(w, 0.07, w, 0.012, 2), col, KW, 0.35, x, h - 0.035, z, [0, 0, 0], YA); Pt(bev(w - 0.01, 0.06, w - 0.01, 0.01, 2), col, KW, 0.35, x, h - 0.1, z); };
  // ---- THE SHELL'S JOINERY (2.31.157): mouldings run along a wall (a profile [[out, up], ...] swept along a straight
  // line), frames cut from one outline with a rounded edge all round (the mitres come with it), and the profiles the
  // pub's walls use. runSeg: from (ax, az) to (bx, bz), standing out along (nx, nz) from `off` in front of the line.
  const runSeg = (ax, az, bx, bz, nx, nz, y, prof, color, kind, gloss, off = 0) => { { const L0 = Math.hypot(bx - ax, bz - az), e = Math.min(0.0015, L0 / 4) / (L0 || 1), dx = (bx - ax) * e, dz = (bz - az) * e; ax += dx; az += dz; bx -= dx; bz -= dz; }
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.01) return;
    for (let i = 0, n = Math.ceil(L / 2.0); i < n; i++) {      // (in pieces of 2m at most: the baked light needs corners to land on)
      const t0 = i / n, t1 = (i + 1) / n, cx = ax + (bx - ax) * (t0 + t1) / 2 + nx * off, cz = az + (bz - az) * (t0 + t1) / 2 + nz * off;
      k.parts.push(sp(moulding(prof, L / n + 0.0005), color, kind, [cx, y, cz], [0, Math.atan2(nx, nz), 0], { gloss, grain: XA })); }
  };
  // along a wall face as wallFaces() gives it ({ axis, dir, c }), from a0 to a1
  const runFace = (f, a0, a1, y, prof, color, kind, gloss, off = 0) => f.axis === 'z' ? runSeg(a0, f.c, a1, f.c, 0, f.dir, y, prof, color, kind, gloss, off) : runSeg(f.c, a0, f.c, a1, f.dir, 0, y, prof, color, kind, gloss, off);
  // a flat outline (a Shape, in its own x/y) given a thickness with a rounded edge, stood up facing (nx, nz) with its back at (x, y, z)
  const slabShape = (shape, th, r, color, kind, gloss, x, y, z, nx, nz) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, th - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 6 });
    g.translate(0, 0, r); g.deleteAttribute('uv'); k.parts.push(sp(g, color, kind, [x, y, z], [0, Math.atan2(nx, nz), 0], { gloss, grain: YA }));
  };
  const rectPath = (x0, y0, x1, y1, P = THREE.Shape) => { const s = new P(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.lineTo(x0, y0); return s; };
  // a moulded picture frame (gilt), a fillet inside it, a card mount, the picture, hung on two chains from the picture
  // rail (hooks on the rail), a brass picture light over it on a swan-neck arm; (x, z) on the wall face, (nx, nz) out
  const PROF = {
    skirt: [[0, 0], [0.02, 0], [0.02, 0.1], [0.016, 0.108], [0.016, 0.114], [0.021, 0.121], [0.022, 0.13], [0.016, 0.139], [0.008, 0.146], [0, 0.15]],
    dado: [[0, 0], [0.012, 0], [0.018, 0.008], [0.03, 0.016], [0.034, 0.03], [0.03, 0.046], [0.02, 0.056], [0.012, 0.064], [0.012, 0.07], [0, 0.07]],
    rail: [[0, 0], [0.008, 0], [0.019, 0.007], [0.022, 0.018], [0.017, 0.028], [0.007, 0.033], [0, 0.034]],
    cornice: [[0, 0], [0.012, 0], [0.012, 0.012], [0.019, 0.019], [0.023, 0.03], [0.03, 0.044], [0.044, 0.072], [0.06, 0.097], [0.073, 0.118], [0.079, 0.131], [0.08, 0.15], [0, 0.15]],
    cap: [[-0.075, 0], [0.075, 0], [0.075, 0.012], [0.09, 0.022], [0.094, 0.034], [0.09, 0.046], [0.07, 0.054], [-0.07, 0.054], [-0.09, 0.046], [-0.094, 0.034], [-0.09, 0.022], [-0.075, 0.012]],
  };
  const pictureAt = (x, y, z, nx, nz, w, h, tex, railY = 2.33) => {
    const ry = Math.atan2(nx, nz), ux = nz, uz = -nx, at = (s, d) => [x + ux * s + nx * d, z + uz * s + nz * d], xyz = (s, d) => { const [px, pz] = at(s, d); return [px, y, pz]; };
    slabShape((() => { const s = rectPath(-w / 2 - 0.07, -h / 2 - 0.07, w / 2 + 0.07, h / 2 + 0.07); s.holes.push(rectPath(-w / 2 - 0.012, -h / 2 - 0.012, w / 2 + 0.012, h / 2 + 0.012, THREE.Path)); return s; })(), 0.036, 0.01, 0xb8923a, KM, 0.55, ...xyz(0, 0.001), nx, nz);   // the gilt frame
    slabShape((() => { const s = rectPath(-w / 2 - 0.016, -h / 2 - 0.016, w / 2 + 0.016, h / 2 + 0.016); s.holes.push(rectPath(-w / 2 + 0.004, -h / 2 + 0.004, w / 2 - 0.004, h / 2 - 0.004, THREE.Path)); return s; })(), 0.03, 0.004, 0xe0c068, KM, 0.7, ...xyz(0, 0.002), nx, nz);   // a fillet inside it
    const [lx, lz] = at(0, 0.0295); k.label('painting', w - 0.008, h - 0.008, [lx, y, lz], [0, ry, 0], { tex });      // (just the frame's opening: under its lip, the picture, pulled forward, was drawn over the lip from a metre off)
    // the chains: from a hook on the rail to a ring at each top corner of the frame
    for (const e of [-1, 1]) { const s0 = e * (w / 2 - 0.02), top = y + h / 2 + 0.06, [hx, hz] = at(e * 0.08, 0.016), [fx, fz] = at(s0, 0.012), dy = railY - 0.01 - top, ds = s0 - e * 0.08, L = Math.hypot(dy, ds);
      Pt(new THREE.CylinderGeometry(0.0022, 0.0022, L, 4), 0xb8923a, KM, 0.7, (hx + fx) / 2, (railY - 0.01 + top) / 2, (hz + fz) / 2, [0, ry, Math.atan2(ds, dy)]);
      Pt(new THREE.TorusGeometry(0.008, 0.002, 4, 8), 0xb8923a, KM, 0.7, fx, top, fz, [0, ry, 0]);
      const [kx, kz] = at(e * 0.08, 0.02); Pt(lathe([[0.004, 0], [0.006, 0.006], [0.004, 0.014], [0.0015, 0.018]], 6).rotateX(Math.PI), 0xc9a24a, KM, 0.8, kx, railY + 0.012, kz); }
    // the picture light: a turned backplate over the frame, a swan-neck arm out, a long brass hood lit underneath
    { const ly = y + h / 2 + 0.13, [bx, bz] = at(0, 0.004); Pt(lathe([[0.03, 0], [0.03, 0.006], [0.02, 0.012], [0.012, 0.016]], 12).rotateX(Math.PI / 2), 0xc9a24a, KM, 0.75, bx, ly, bz, [0, ry, 0]);
      const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0.018), new THREE.Vector3(0, 0.06, 0.06), new THREE.Vector3(0, 0.02, 0.13)), arm = new THREE.TubeGeometry(cv, 8, 0.006, 6);
      Pt(arm, 0xc9a24a, KM, 0.75, bx, ly, bz, [0, ry, 0]);
      const hl = Math.min(0.42, w * 0.7), hs = new THREE.Shape(); hs.absarc(0, 0, 0.042, 0, Math.PI, false); hs.absarc(0, 0, 0.039, Math.PI, 0, true);
      const hd = new THREE.ExtrudeGeometry(hs, { depth: hl, bevelEnabled: false, curveSegments: 14 }); hd.deleteAttribute('uv'); hd.translate(0, 0, -hl / 2); hd.rotateY(Math.PI / 2); hd.rotateX(-0.5);
      const [hx, hz] = at(0, 0.135); Pt(hd, 0xc9a24a, KM, 0.75, hx, ly + 0.02, hz, [0, ry, 0]);
      for (const e of [-1, 1]) { const [cx, cz] = at(e * Math.min(0.21, w * 0.35), 0.135); Pt(new THREE.CylinderGeometry(0.042, 0.042, 0.004, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-0.5), 0xb8923a, KM, 0.75, cx, ly + 0.02, cz, [0, ry, 0]); }
      const [qx, qz] = at(0, 0.14); k.lamp(qx, ly + 0.012, qz, 0xffe0a8, 0.012, false); }
  };
  const T2 = 0.08;
  const blk = (x0, z0, x1, z1, y1 = H) => k.blockers.push({ x0, x1, z0, z1, y1 });
  // straight walls, in plan pixels: along x at y, or along y at x, with door gaps (also pixels) and dark wood door frames
  // a doorway: the wall over it, a dark oak lining (jambs and head, flush with the papered wall), moulded architraves
  // round both faces (one piece with its mitres) on plinth blocks, a brass threshold strip across the floor
  const lintels = [], downAt = [];
  const lintel = (alongX, c, a0, a1) => {
    if (alongX) R(a0, c - T2, a1, c + T2, H - 2.2, 2.2 + (H - 2.2) / 2, PLASTER); else R(c - T2, a0, c + T2, a1, H - 2.2, 2.2 + (H - 2.2) / 2, PLASTER);
    lintels.push({ alongX, c, a0, a1 });
    const m = (a0 + a1) / 2, hw = (a1 - a0) / 2, P = (g, col, kd, gl, s, y, d, grain = YA) => Pt(g, col, kd, gl, alongX ? m + s : c + d, y, alongX ? c + d : m + s, [0, alongX ? 0 : Math.PI / 2, 0], grain);
    for (const e of [-1, 1]) P(bev(0.08, 2.26, 0.172, 0.006), DARKWOOD, KW, 0.35, e * (hw - 0.0), 1.13, 0);       // the jambs
    P(bev(a1 - a0 - 0.08, 0.06, 0.172, 0.006), DARKWOOD, KW, 0.35, 0, 2.2, 0, XA);                                 // the head
    const U = new THREE.Shape(); U.moveTo(-hw - 0.05, 0.2); U.lineTo(-hw - 0.05, 2.32); U.lineTo(hw + 0.05, 2.32); U.lineTo(hw + 0.05, 0.2); U.lineTo(hw - 0.04, 0.2); U.lineTo(hw - 0.04, 2.17); U.lineTo(-hw + 0.04, 2.17); U.lineTo(-hw + 0.04, 0.2); U.lineTo(-hw - 0.05, 0.2);
    for (const sd of [-1, 1]) {
      const po = inNewArea(alongX ? m : c + sd * 0.4, alongX ? c + sd * 0.4 : m) ? 0.025 : 0;
      const nx = alongX ? 0 : sd, nz = alongX ? sd : 0, bx = alongX ? m : c + sd * (0.085 + po), bz = alongX ? c + sd * (0.085 + po) : m;
      slabShape(U, 0.024, 0.008, DARKWOOD, KW, 0.4, bx, 0, bz, nx, nz);                                            // the architrave
      for (const e of [-1, 1]) P(bev(0.1, 0.2, 0.034, 0.006, 2), DARKWOOD, KW, 0.35, e * (hw + 0.005), 0.1, sd * (0.102 + po));   // its plinth blocks
    }
    P(bev(a1 - a0 - 0.08, 0.012, 0.045, 0.003), 0xa8823a, KM, 0.55, 0, 0.006, 0, XA);                               // the threshold strip (12mm: any lower and the floors either side, pulled forward, were drawn over it from a few metres off)
    for (const e of [-1, 0, 1]) P(new THREE.CylinderGeometry(0.004, 0.004, 0.002, 6), 0x7a5a22, KM, 0.6, e * (hw - 0.12), 0.0125, 0);   // its screws
  };
  const WX = (py, px0, px1, gaps = [], color = PLASTER, h = H) => {      // wall along x
    const z = Z(py); let a = X(px0);
    for (const [g0, g1] of gaps) { if (X(g0) > a) R(a - T2, z - T2, X(g0), z + T2, h, h / 2, color, { collide: true, block: true }); if (h >= H) lintel(true, z, X(g0), X(g1)); a = X(g1); }
    if (X(px1) > a) R(a, z - T2, X(px1) + T2, z + T2, h, h / 2, color, { collide: true, block: true });
  };
  const WZ = (px, py0, py1, gaps = [], color = PLASTER, h = H) => {      // wall along z
    const x = X(px); let a = Z(py0);
    for (const [g0, g1] of gaps) { if (Z(g0) > a) R(x - T2, a - T2, x + T2, Z(g0), h, h / 2, color, { collide: true, block: true }); if (h >= H) lintel(false, x, Z(g0), Z(g1)); a = Z(g1); }
    if (Z(py1) > a) R(x - T2, a, x + T2, Z(py1) + T2, h, h / 2, color, { collide: true, block: true });
  };
  // an angled wall (or half wall), pixels
  const diag = [];
  const WD = (ax, ay, bx, by, color = PLASTER, h = H, t = 0.16) => {
    const x0 = X(ax), z0 = Z(ay), x1 = X(bx), z1 = Z(by), dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx); diag.push([x0, z0, x1, z1]);
    k.box(L + t, h, t, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, color, { rot: [0, ry, 0] });
    for (let s = 0; s <= L; s += 0.18) { const x = x0 + dx * s / L, z = z0 + dz * s / L; blk(x - 0.1, z - 0.1, x + 0.1, z + 0.1, h); }
    return { x0, z0, x1, z1, L, ry, ux: dx / L, uz: dz / L };
  };
  const clad = (x0, z0, x1, z1, tex, h = H, tile = 1, y0 = 0) => k.texBox(Math.max(Math.abs(x1 - x0), 0.02), h, Math.max(Math.abs(z1 - z0), 0.02), (x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2, tex, { tile });
  // anything built inside raise() sits on the raised floor
  const tvs = [], regTV = (label, w, h) => { const ry = label.rotation.y; tvs.push({ label, c: label.position.clone(), n: new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), u: new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry)), w, h }); return label; };
  const dorm = new Dormant();          // things that look built-in but can be picked up (chairs, bottles, sauces, beer mats)
  const raise = (fn) => {
    const p0 = k.parts.length, c0 = k.colliders.length, s0 = k.spawns.length, o0 = scene.children.length, d0 = dorm.entries.length, b0 = k.blockers.length;
    fn();
    for (let i = b0; i < k.blockers.length; i++) if ((k.blockers[i].y1 ?? 1) <= RAISE + 0.25) k.blockers[i].y1 += RAISE;      // (a bench seat up here would read as a step up from the raised floor: you'd walk into it)
    for (let i = d0; i < dorm.entries.length; i++) { const e = dorm.entries[i]; e.pos.y += RAISE; if (e.surf !== undefined) { e.surf += RAISE; e.top += RAISE; } }
    for (let i = p0; i < k.parts.length; i++) k.parts[i].translate(0, RAISE, 0);
    for (let i = c0; i < k.colliders.length; i++) { k.colliders[i].min.y += RAISE; k.colliders[i].max.y += RAISE; }
    for (let i = s0; i < k.spawns.length; i++) k.spawns[i].y += RAISE;
    for (let i = o0; i < scene.children.length; i++) scene.children[i].position.y += RAISE;
  };

  // ================================================================ floors + ceiling
  if (late()) await breath(); const carpet = weaveCarpetTex(), tiles = tileTex('#8f8574', '#837a69', '#5e574b', 85);
  k.floor(X(195), Z(605), X(855), Z(1305), carpet, 0.002, 1.2);                          // the pub floor
  k.floor(X(615), Z(385), X(835), Z(605), tiles, 0.003, 1.0);                            // entrance (tiled)
  { const st = tileTex('#b8b4aa', '#aca89e', '#8a867c', 48); k.floor(X(855), Z(690), X(1045), Z(925), st, 0.004, 0.9); k.floor(X(895), Z(925), X(1045), Z(975), st, 0.004, 0.9); }   // staff room (less its cut-back corner)
  k.floor(X(895), Z(925), X(1045), Z(1305), tileTex('#9a9a96', '#8e8e8a', '#6e6e6a', 64), 0.005, 1.5);  // back room (concrete) — not under the bar: the quarry tiles and slate there would fight with it and flicker
  if (late()) await breath(); k.floor(X(195), Z(1305), X(795), Z(1645), tileTex('#d8c8a8', '#ccbc9c', '#a89878', 72), 0.003, 1.0);  // conservatory (stone tiles)
  k.floor(X(795), Z(1305), X(975), Z(1620), carpetTex('#2a3a5a', '#1a2440', '#c9a24a'), 0.003, 1.2);   // gambling room
  // (the kitchen's floor is its remodel's red quarry tiles, laid with the kitchen: a second floor under them flickered through)
  k.floor(X(0), Z(1060), X(195), Z(1190), tiles, 0.003, 1.0);                          // restaurant entrance
  if (late()) await breath(); k.floor(X(175), Z(305), X(415), Z(605), tileTex('#d8d8d8', '#cfcfcf', '#9a9a9a', 40), 0.003, 0.6);   // men's, disabled, corridor
  k.floor(X(415), Z(345), X(615), Z(605), tileTex('#e8dfe4', '#ddd3d8', '#b0a4aa', 40), 0.003, 0.6);   // women's
  const ROOF = [[B.x0, B.z0], [-16.7, B.z0], [-16.7, -14.45], [-10.2, -14.45], [-10.2, -16.08], [-4.44, -16.08], [-4.44, -15.12], [0.36, -15.12], [0.36, -12.24], [2.28, -14.16], [4.2, -14.16], [5.64, -13.2], [5.64, -11.28], [3.72, -8.88], [6.12, -8.88], [6.12, -6.84], [X(1045), -6.84], [X(1045), GZ], [B.x0, GZ]];   // (the building: out the front is open sky)
  // (west of the pub the outline above takes in the whole width out to the restaurant: the restaurant's rooms have their
  // own outlines, so a ceiling there would hang out over the lawn beside them)
  const PUBX = X(0), LOW = ['side', 'hall', 'ladies', 'gents'];
  const clipX = (P, keepEast) => { const out = [], inS = (q) => keepEast ? q[0] >= PUBX : q[0] <= PUBX;
    for (let i = 0; i < P.length; i++) { const a2 = P[i], b2 = P[(i + 1) % P.length], ia = inS(a2), ib = inS(b2); if (ia) out.push(a2); if (ia !== ib) { const t = (PUBX - a2[0]) / (b2[0] - a2[0]); out.push([PUBX, a2[1] + t * (b2[1] - a2[1])]); } } return out; };
  const PUB_ROOF = clipX(ROOF, true), KITCHEN_W = clipX(REST.kitchen, false);
  const underRoof = (x, z) => inPoly(PUB_ROOF, x, z) || LOW.some(n => inPoly(REST[n], x, z)) || (KITCHEN_W.length > 2 && inPoly(KITCHEN_W, x, z));
  // (the ceiling covers the rooms themselves, not the whole roof outline: the outline takes in gaps between the rooms
  // and the outside walls, east of the gambling room and west of the conservatory, where it hung out over the brick
  // walls like a slab of ceiling outside the building; ceiling.test.mjs)
  const CEIL = [...INSIDE.slice(0, 13), clipX(REST.main, true), clipX(REST.kitchen, true)].filter(P => P.length > 2);
  { const shapes = [INSIDE[9], ...CEIL.filter(P => P !== INSIDE[9]), ...LOW.map(n => REST[n]), ...(KITCHEN_W.length > 2 ? [KITCHEN_W] : [])].map(P => new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, z))));
    { const [a, b, c, d] = LANTERN; shapes[0].holes.push(new THREE.Path([new THREE.Vector2(a, b), new THREE.Vector2(c, b), new THREE.Vector2(c, d), new THREE.Vector2(a, d)])); }   // ceiling (the building only: sky over the garden;
    const g = mergeGeometries(shapes.map(sh => new THREE.ShapeGeometry(sh)), false); g.rotateX(Math.PI / 2);      // (its uv: metres across the plan)
    const ct = plasterTex(); ct.repeat.set(1 / 1.2, 1 / 1.2);      // (a stippled plaster finish with a fan of swirls: its own relief, surface.js reliefFromMaps)
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xf2ede2, emissive: 0x968e7e, map: ct, emissiveMap: ct })); m.position.y = H; scene.add(m);      // (with the conservatory's lantern cut out of it: see the glass roof further down)
    // and a solid ceiling at 3m everywhere but the dining room, so thrown food bounces off it
    const inMain = (x, z) => { let c = false; const P = REST.main; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    if (late()) await breath(); for (let z = B.z0; z < GZ; z += 1) { let a0 = null; for (let x = B.x0; x <= X(1045) + 1; x += 1) { const solid = x < X(1045) && underRoof(x + 0.5, z + 0.5) && !inMain(x + 0.5, z + 0.5) && !inMain(x, z) && !inMain(x + 1, z + 1) && !inMain(x + 1, z) && !inMain(x, z + 1);
      if (solid && a0 === null) a0 = x; if (!solid && a0 !== null) { k.colliders.push({ min: new THREE.Vector3(a0, H, z), max: new THREE.Vector3(Math.min(x, X(1045)), H + 0.3, Math.min(z + 1, GZ)) }); a0 = null; } } }
  }
  // everything outside the rooms is solid (merged into strips so it stays cheap)
  { const C = 0.3; let prev = null;
    for (let z = B.z0; z < B.z1 - 1e-6; z += C) { if (late()) await breath();
      const runs = []; let s = null;
      for (let x = B.x0; x < B.x1 + C; x += C) { const solid = x < B.x1 && !inside(x + C / 2, z + C / 2) && !inCarPark(x + C / 2, z + C / 2); if (solid && s === null) s = x; if (!solid && s !== null) { runs.push([s, x]); s = null; } }
      for (const [a, b] of runs) blk(a, z, Math.min(b, B.x1), Math.min(z + C, B.z1));
    }
  }

  // ================================================================ walls (straight from the plan)
  // men's toilets
  WX(305, 175, 415, [], WALL); WZ(175, 305, 465, [], WALL); WZ(415, 305, 605);
  if (late()) await breath(); WX(465, 175, 415, [[365, 410]]);                                   // men's door (into the corridor)
  // disabled toilet
  if (late()) await breath(); WZ(215, 465, 605); WZ(355, 465, 605, [[475, 525]]);                // its door off the corridor
  // the top wall of the pub floor: the corridor opening, the women's door
  if (late()) await breath(); WX(605, 195, 615, [[362, 410], [427, 469]]);
  // women's
  WX(345, 415, 615, [], WALL); WZ(615, 345, 605); WZ(615, 605, 710, [], DARKWOOD, 1.1);   // (low beside the DJ booth, full height from the entrance)
  // entrance booking area (the front doors are on the angled top-right corner)
  WD(615, 465, 695, 385, WALL); WX(385, 695, 775, [], WALL);
  const door = (() => { const x0 = X(775), z0 = Z(385), x1 = X(835), z1 = Z(425), dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);      // the front doorway: wide open (no wall across it), just the wall over the top
    k.box(L + 0.1, H - 2.4, 0.13, (x0 + x1) / 2 + dz / L * 0.015, (2.4 + H) / 2, (z0 + z1) / 2 - dx / L * 0.015, PLASTER, { rot: [0, ry, 0] }); return { x0, z0, x1, z1, L, ry, ux: dx / L, uz: dz / L }; })();
  WZ(835, 425, 505, [], WALL); WD(835, 505, 755, 605, WALL);
  // the bar: top wall, back wall of the back bar, the corridor behind
  WX(605, 695, 855); WZ(855, 605, 925); WX(925, 835, 855);      // (a doorway from the corridor in behind the bar)      // (a door from behind the bar into the staff room)
  // staff room, back room, gambling room
  if (late()) await breath(); WX(690, 855, 1045, [], WALL); WZ(1045, 690, 1305, [], WALL); WX(975, 895, 1045); WX(925, 855, 895); WZ(895, 925, 975, [[928, 972]]);      // (the staff room's corner set back: the passage behind the bar runs full width to its door)      // (the staff room's door is on its side now, off the end of the bar)
  WZ(895, 975, 1305, [[1235, 1300]]);
  WX(1305, 790, 1045);
  if (late()) await breath(); WZ(795, 1305, 1645, [[1335, 1400]]);   // (right down to the back wall: no gap beside the garden door)
  WZ(975, 1305, 1620, [], WALL); WX(1620, 795, 975, [], WALL);      // the gambling room's outside wall and its back wall (these had got lost inside the comment above: you could see out)
  // the pub's left wall: kitchen door, restaurant entrance
  if (late()) await breath(); WZ(195, 605, 1645, [[990, 1035], [1090, 1145]], WALL);
  // kitchen + restaurant entrance
  if (late()) await breath(); WX(605, 0, 195, [[95, 143]], WALL); WZ(0, 605, 1060, [], WALL); WX(1060, 0, 195); WX(1190, 0, 195, [], WALL);   // (a door up into the kitchen extension; the corridor opens into the restaurant)
  R(X(0) - T2, Z(1060), X(0) + T2, Z(1190), H - 2.35, 2.35 + (H - 2.35) / 2, PLASTER); R(X(0) - 0.1, Z(1060), X(0) + 0.1, Z(1190), 0.08, 2.39, DARKWOOD);   // the header over the way into the restaurant
  // conservatory + the passage to the beer garden
  WZ(715, 1305, 1645);
  // the corridor down the left of the conservatory: its wall (papered both sides by the wall dressing further down),
  // open to the pub at the top end, the back door to the garden at the bottom
  R(COR_X1 - T2, Z(1305) - T2, COR_X1 + T2, Z(1645), H, H / 2, PLASTER, { collide: true, block: true }); WX(1645, 715, 795, [[722, 788]], WALL);
  // the conservatory's back wall, with four real window openings looking out on to the beer garden
  { const z = Z(1645); let a = X(195) + T2;
    for (const [o0, o1, y0, y1] of BACK_HOLES) { R(a, z - T2, o0, z + T2, H, H / 2, WALL, { collide: true, block: true }); if (y0 > 0) R(o0, z - T2, o1, z + T2, y0, y0 / 2, WALL, { collide: true, block: true }); R(o0, z - T2, o1, z + T2, H - y1, (H + y1) / 2, WALL); a = o1; }
    R(a, z - T2, X(715) + T2, z + T2, H, H / 2, WALL, { collide: true, block: true }); }   // (the rest of the conservatory wall: windows and the brick cubby, further down)
  // DJ booth (half walls) and the raised area's edge (half walls with a brass rail on top)
  const HALF = 1.1;
  WZ(475, 605 + 0.08 / S, 665, [], DARKWOOD, HALF); WD(475, 665, 515, 705, DARKWOOD, HALF); WX(705, 515, 535, [], DARKWOOD, HALF);
  if (late()) await breath(); WD(355, 685, 455, 785, 0x5a3420, HALF);
  WZ(355, 605 + 0.08 / S, 685, [], 0x5a3420, HALF); WZ(455, 785, 965, [], 0x5a3420, HALF); WX(965, 195 + 0.08 / S, 300, [], 0x5a3420, HALF); WX(965, 370, 455, [], 0x5a3420, HALF);
  const halfDress = (list, col, rail) => { for (const [a, b, c, d] of list) {
    const x0 = X(a), z0 = Z(b), x1 = X(c), z1 = Z(d), L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux, ry = Math.atan2(nx, nz);
    const at = (t, o) => [x0 + ux * t + nx * o, z0 + uz * t + nz * o];
    runSeg(x0 - ux * 0.02, z0 - uz * 0.02, x1 + ux * 0.02, z1 + uz * 0.02, nx, nz, HALF, PROF.cap, 0x3a2012, KW, 0.5);                   // the capping, over both faces
    if (Math.abs(ux) < 1e-6 || Math.abs(uz) < 1e-6) { const ex = Math.abs(ux) > 0.5 ? 0.02 : 0.09, ez = Math.abs(ux) > 0.5 ? 0.09 : 0.02;      // (food lands on the capping, not 5cm down inside it)
      k.colliders.push({ min: new THREE.Vector3(Math.min(x0, x1) - ex, HALF - 0.01, Math.min(z0, z1) - ez), max: new THREE.Vector3(Math.max(x0, x1) + ex, HALF + 0.054, Math.max(z0, z1) + ez) }); }
    for (const sd of [-1, 1]) {
      { const [p0x, p0z] = at(0, 0), [p1x, p1z] = at(L, 0); runSeg(p0x, p0z, p1x, p1z, nx * sd, nz * sd, 0, PROF.skirt, 0x24140a, KW, 0.45, 0.08); }   // the skirting
      const np = Math.max(1, Math.round((L - 0.2) / 0.62)), pw = (L - 0.2) / np;
      for (let i = 0; i < np; i++) { const t = 0.1 + (i + 0.5) * pw, [px, pz] = at(t, sd * 0.08);
        Pt(bev(pw - 0.12, 0.6, 0.012, 0.005, 2), col, KW, 0.4, px + nx * sd * 0.006, 0.53, pz + nz * sd * 0.006, [0, ry, 0], YA);                  // the fielded panel
        const fr = rectPath(-(pw - 0.06) / 2, -0.33, (pw - 0.06) / 2, 0.33); fr.holes.push(rectPath(-(pw - 0.12) / 2, -0.3, (pw - 0.12) / 2, 0.3, THREE.Path));
        slabShape(fr, 0.016, 0.005, 0x3a2012, KW, 0.45, px, 0.53, pz, nx * sd, nz * sd); }                                                     // its moulded frame
    }
    if (!rail) continue;
    const ns = Math.max(2, Math.round((L - 0.24) / 0.85) + 1), y0 = HALF + 0.054, yr = HALF + 0.2;
    for (let i = 0; i < ns; i++) { const [sx, sz] = at(0.12 + (L - 0.24) * i / (ns - 1), 0);                                                  // the stanchions
      Pt(lathe([[0.03, 0], [0.03, 0.006], [0.016, 0.014], [0.011, 0.03], [0.011, 0.12], [0.015, 0.128], [0.026, 0.14], [0.026, 0.146]], 12), BRASS, KM, 0.75, sx, y0, sz); }
    const rl = new THREE.CylinderGeometry(0.021, 0.021, L - 0.2, 14); rl.rotateZ(Math.PI / 2); { const [mx, mz] = at(L / 2, 0); Pt(rl, BRASS, KM, 0.8, mx, yr, mz, [0, Math.atan2(-uz, ux), 0], XA); }   // the rail
    for (const t of [0.1, L - 0.1]) { const [bx, bz] = at(t, 0); Pt(new THREE.SphereGeometry(0.03, 12, 8), BRASS, KM, 0.8, bx + ux * (t < 1 ? -0.012 : 0.012), yr, bz + uz * (t < 1 ? -0.012 : 0.012)); }
  } };
  if (late()) await breath(); halfDress([[355, 605, 355, 685], [355, 685, 455, 785], [455, 785, 455, 965], [195, 965, 300, 965], [370, 965, 455, 965]], 0x4a2a16, true);
  if (late()) await breath(); halfDress([[475, 605, 475, 665], [475, 665, 515, 705], [515, 705, 535, 705], [615, 605, 615, 710]], 0x2e1c10, false);
  // booth partitions in the main room
  // the low grey-cream tongue-and-groove panelled walls (as in the photo): capping rail, skirting, a dark post at the end
  // carrying a cream bulkhead; the one behind is lower still, with a glazed screen (a window) above it
  // a cream tongue-and-groove bulkhead boxed in under the ceiling: its dark oak beam under it (rounded, a bead along both
  // bottom edges), a little cove where it meets the ceiling either side. Axis-aligned, from (x0, z0) to (x1, z1), D deep
  const COVE = [[0, 0], [0.004, 0], [0.012, 0.012], [0.022, 0.021], [0.03, 0.026], [0.03, 0.03], [0, 0.03]];
  const bulkhead = (x0, z0, x1, z1, hb = 0.42, beam = 0x2a1a10) => {
    const alongX = Math.abs(x1 - x0) >= Math.abs(z1 - z0), L = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0), D = alongX ? Math.abs(z1 - z0) : Math.abs(x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rot = [0, alongX ? 0 : Math.PI / 2, 0];
    k.texBox(alongX ? L : D, hb, alongX ? D : L, cx, H - hb / 2, cz, TNG, { tile: 0.5 });
    Pt(bev(L, 0.08, D + 0.02, 0.012, 2), beam, KW, 0.4, cx, H - hb - 0.03, cz, rot, XA);
    for (const sd of [-1, 1]) { const o = sd * (D / 2 + 0.006);
      Pt(new THREE.CylinderGeometry(0.009, 0.009, L - 0.01, 8).rotateZ(Math.PI / 2), beam, KW, 0.45, cx + (alongX ? 0 : o), H - hb - 0.066, cz + (alongX ? o : 0), rot, XA);
      if (alongX) runSeg(x0, cz + sd * D / 2, x1, cz + sd * D / 2, 0, sd, H - 0.03, COVE, 0xf2ede0, KP, 0.25); else runSeg(cx + sd * D / 2, z0, cx + sd * D / 2, z1, sd, 0, H - 0.03, COVE, 0xf2ede0, KP, 0.25); }
  };
  const panelWall = (x0, z0, x1, z1, h, windowAbove = false) => {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = alongX ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    k.texBox(alongX ? L : 0.12, h, alongX ? 0.12 : L, cx, h / 2, cz, TNG, { tile: 0.6, collide: true, block: true, color: 0xe2ded2 });
    if (alongX) runSeg(x0 - 0.03, cz, x1 + 0.03, cz, 0, 1, h, PROF.cap, 0xeeeae0, KP, 0.35); else runSeg(cx, z0 - 0.03, cx, z1 + 0.03, 1, 0, h, PROF.cap, 0xeeeae0, KP, 0.35);   // a moulded capping
    k.colliders.push(alongX ? { min: new THREE.Vector3(x0 - 0.03, h - 0.01, cz - 0.09), max: new THREE.Vector3(x1 + 0.03, h + 0.054, cz + 0.09) } : { min: new THREE.Vector3(cx - 0.09, h - 0.01, z0 - 0.03), max: new THREE.Vector3(cx + 0.09, h + 0.054, z1 + 0.03) });      // (food lands on the capping, not inside it)
    for (const sd of [-1, 1]) if (alongX) runSeg(x0, cz, x1, cz, 0, sd, 0, PROF.skirt, 0xcfcabd, KP, 0.3, 0.06); else runSeg(cx, z0, cx, z1, sd, 0, 0, PROF.skirt, 0xcfcabd, KP, 0.3, 0.06);   // skirtings
    for (const [px, pz] of [[x0, z0], [x1, z1]]) darkPost(px, pz, 0.14, H - 0.45, 0x2a1a10);   // dark posts up to the bulkhead
    if (alongX) bulkhead(x0 - 0.07, cz - 0.1, x1 + 0.07, cz + 0.1); else bulkhead(cx - 0.1, z0 - 0.07, cx + 0.1, Math.min(z1 + 0.07, Z(1305) - 0.1));
    if (windowAbove) {                                                                                                          // the glazed screen above
      const top = H - 0.49, gh = top - h - 0.05, gy = h + 0.05 + gh / 2;
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.1, gh), new THREE.MeshLambertMaterial({ color: 0xdff0f4, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
      gl.position.set(cx, gy, cz); gl.rotation.y = alongX ? 0 : Math.PI / 2; scene.add(gl);
      const n = Math.max(2, Math.round(L / 0.55));
      for (let i = 0; i <= n; i++) { const t = -L / 2 + 0.05 + (L - 0.1) * i / n; k.box(alongX ? 0.05 : 0.06, gh, alongX ? 0.06 : 0.05, alongX ? cx + t : cx, gy, alongX ? cz : cz + t, 0xf4f2ec); }
      for (const y of [h + 0.07, h + 0.05 + gh * 0.62, top - 0.02]) k.box(alongX ? L : 0.07, 0.05, alongX ? 0.07 : L, cx, y, cz, 0xf4f2ec);
      const lead = leadedTex(); for (let i = 0; i < n; i++) { const t = -L / 2 + 0.05 + (L - 0.1) * (i + 0.5) / n, w = (L - 0.1) / n - 0.06, hh = gh * 0.38 - 0.06;   // leaded lights in the top row
        for (const sd of [-1, 1]) k.label('lead', w, hh, [alongX ? cx + t : cx + sd * 0.012, h + 0.05 + gh * 0.62 + gh * 0.19, alongX ? cz + sd * 0.012 : cz + t], [0, (alongX ? 0 : Math.PI / 2) + (sd < 0 ? Math.PI : 0), 0], { tex: lead }); }
      blk(Math.min(x0, x1) - 0.08, Math.min(z0, z1) - 0.08, Math.max(x0, x1) + 0.08, Math.max(z0, z1) + 0.08, H);
    }
  };
  if (late()) await breath(); panelWall(X(330), Z(1065), X(480) - 0.28, Z(1065), 1.05);   // (to the pillar's brick)
  if (late()) await breath(); panelWall(X(455), Z(1165), X(455), Z(1305) - 0.1, 0.95, true);

  // ================================================================ the raised seating area
  { const sh = new THREE.Shape(RAISED.map(([x, z]) => new THREE.Vector2(x, z)));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(Math.PI / 2);
    const uv = g.attributes.uv, pa = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pa.getX(i) / 1.2, pa.getZ(i) / 1.2);
    const t = woodTex('#6a3c1e'); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); m.position.y = RAISE + 0.004; scene.add(m);
    // solid underneath (for food landing on it), the riser along the open front, and the two steps
    for (let x = X(195); x < X(455); x += 0.3) for (let z = Z(605); z < Z(965); z += 0.3) if (inPoly(RAISED, x + 0.15, z + 0.15)) k.colliders.push({ min: new THREE.Vector3(x, 0, z), max: new THREE.Vector3(x + 0.3, RAISE, z + 0.3) });
    Pt(bev(X(370) - X(300) - T2, RAISE - 0.02, 0.04, 0.006), DARKWOOD, KW, 0.35, (X(300) + T2 + X(370)) / 2, (RAISE - 0.02) / 2, Z(965) - 0.02, [0, 0, 0], XA);       // the riser board
    if (late()) await breath(); Pt(new THREE.CylinderGeometry(0.018, 0.018, X(370) - X(300) - T2, 12).rotateZ(Math.PI / 2), 0x5a3420, KW, 0.45, (X(300) + T2 + X(370)) / 2, RAISE - 0.018, Z(965) + 0.002, [0, 0, 0], XA);                     // the raised floor's bullnosed edge, in the gap
    { const sx = (X(300) + T2 + X(370)) / 2, sw = X(370) - X(300) - T2;
      Pt(bev(sw, RAISE / 2 - 0.004, 0.3, 0.008, 2), 0x5a3420, KW, 0.35, sx, (RAISE / 2 - 0.004) / 2, Z(965) + 0.16, [0, 0, 0], XA);                 // the tread
      k.colliders.push({ min: new THREE.Vector3(X(300), 0, Z(965)), max: new THREE.Vector3(X(370), RAISE / 2, Z(965) + 0.32) });
      Pt(bev(sw - 0.04, 0.006, 0.05, 0.002), BRASS, KM, 0.65, sx, RAISE / 2 - 0.001, Z(965) + 0.29, [0, 0, 0], XA); Pt(bev(sw - 0.04, 0.03, 0.006, 0.002), BRASS, KM, 0.65, sx, RAISE / 2 - 0.016, Z(965) + 0.317, [0, 0, 0], XA);   // the brass nosing
      for (const dz of [0.275, 0.29, 0.305]) Pt(bev(sw - 0.08, 0.002, 0.004, 0.001), 0x2a2018, KP, 0.2, sx, RAISE / 2 + 0.002, Z(965) + dz, [0, 0, 0], XA);
      for (const e of [-1, 1]) Pt(new THREE.CylinderGeometry(0.004, 0.004, 0.002, 6), 0x7a5a22, KM, 0.6, sx + e * (sw / 2 - 0.06), RAISE / 2 + 0.002, Z(965) + 0.29); }
    k.label('MIND THE STEP (RONNIE: THE STEP MINDS YOU)', 0.9, 0.2, [X(250), 0.72, Z(965) + 0.098], [0, 0, 0], { bg: '#ffd400', fg: '#111', border: null, size: 40 });   // on the half wall by the step
  }
  // ---- furniture, from the photo: honey-pine farmhouse chairs (turned legs, H stretchers, spindles or a carved
  // splat, a wide curved top rail) round dark oak tables with red beer mats, salt & pepper and a cutlery pot
  const PINE = [0xd49a52, 0xcc9048, 0xd8a25c], PINE_D = 0xb07a38, OAKTOP = 0x4a2412, OAKEDGE = 0x3a1a0c;
  const put = (geo, color, x, z, ry, lx, y, lz, rx = 0, rz = 0, ry0 = 0) => { geo.rotateZ(rz); geo.rotateX(rx); geo.rotateY(ry0); geo.translate(lx, y, lz); geo.rotateY(ry); geo.translate(x, 0, z); k.parts.push(part(geo, color)); };
  // ...and says what it's made of (surface.js): the grain along the shape's longest side as made, turned with it
  const putS = (geo, color, kind, gloss, x, z, ry, lx, y, lz, rx = 0, rz = 0, ry0 = 0, grain = null) => { if (geo.isStandIn) { put(geo, color, x, z, ry, lx, y, lz, rx, rz, ry0); tag(k.parts[k.parts.length - 1], kind); return; } geo.computeBoundingBox(); const sz = geo.boundingBox.getSize(new THREE.Vector3());
    const g = (grain || (sz.x >= sz.y && sz.x >= sz.z ? XA : sz.y >= sz.z ? YA : ZA)).clone().applyAxisAngle(ZA, rz).applyAxisAngle(XA, rx).applyAxisAngle(YA, ry0 + ry);
    put(geo, color, x, z, ry, lx, y, lz, rx, rz, ry0); tag(k.parts[k.parts.length - 1], kind, gloss, g); };
  const rodX = (r, L, seg = 8) => { const g = new THREE.CylinderGeometry(r, r, L, seg); g.rotateZ(Math.PI / 2); return g; }, rodZ = (r, L, seg = 8) => { const g = new THREE.CylinderGeometry(r, r, L, seg); g.rotateX(Math.PI / 2); return g; };
  const turned = (h, r) => new THREE.LatheGeometry([[0, 0], [r * 0.8, 0], [r * 0.9, h * 0.06], [r * 0.8, h * 0.14], [r * 1.1, h * 0.2], [r * 0.85, h * 0.27], [r * 0.95, h * 0.45], [r * 1.12, h * 0.52], [r * 0.9, h * 0.58], [r * 0.95, h * 0.9], [r * 1.0, h], [0, h]].map(([a, b]) => new THREE.Vector2(a, b)), 7);
  const bent = (w, h, d, bend) => { const g = new THREE.BoxGeometry(w, h, d, 6, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2); p.setZ(i, p.getZ(i) + bend * x * x); } g.computeVertexNormals(); return g; };
  let chairN = 0; const chairsAt = [], barSpots = [];
  // the bar stools: the owner's wooden one with its burgundy cushion when the new models are on (newitems.js), standing
  // and blocking just as the turned one does
  const stools = [], stoolModel = sceneryParts('wooden_stool'), stoolModel2 = sceneryParts('wooden_stool_cream');      // (every other one has the cream cushion)
  const barStool = (x, z) => { if (!stoolModel) return k.stool(x, z, 0x7a1f2a, BRASS); stools.push([x, 0, z, 0]); k.blockers.push({ x0: x - 0.18, x1: x + 0.18, z0: z - 0.18, z1: z + 0.18, y1: 0.78 }); };
  // the honey-pine wheelback chairs: real things you can pick up and throw (drawn as one batch until you do)
  const pubChair = (x, z, ry) => {
    if (chairsAt.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < 0.45)) return;      // (two tables' chairs on the same spot: just the one, nobody can sit in a chair inside another)
    // (the AAA pass) never quite square to its table: pulled out a little (someone just got up), or tucked right in, and
    // turned a touch. Where it'd go is only settled once the whole floor is laid out (shiftChairs, below): it's only pulled
    // out where there's room behind it, so no way between the tables is narrowed
    const r = seeded(x, z, 5), out = r() < 0.22 ? -0.04 : r() * 0.15, side = (r() - 0.5) * 0.07, turn = (r() - 0.5) * (r() < 0.3 ? 0.45 : 0.14);
    const v = chairN % 3; chairN++;
    const blk2 = { x0: x - 0.24, x1: x + 0.24, z0: z - 0.24, z1: z + 0.24, y1: 0.5, pad: 0.2 }; k.blockers.push(blk2); const seat = [x, z, ry]; chairsAt.push(seat); const st = { x, z, yaw: ry + Math.PI, h: 0.48 }; k.seats.push(st);      // (pad: the squad's paths keep a body's width off it, nav.js; the full margin closed the gaps between chairs, and the far chair at a table was only got into across it)
    const e = dorm.add('chair', x, 0.3, z, ry, v, 0, 0, { r: 0.38, onWake: () => { const i = chairsAt.indexOf(seat); if (i >= 0) chairsAt.splice(i, 1); k.room && k.room.takenBlocker && k.room.takenBlocker(blk2); },
      onBack: () => { if (seat.n !== undefined && !chairsAt.includes(seat)) { const i = chairsAt.findIndex(s => s.n > seat.n); chairsAt.splice(i < 0 ? chairsAt.length : i, 0, seat); } k.room && k.room.backBlocker && k.room.backBlocker(blk2); } });
    chairMoves.push({ blk2, seat, st, e, ry, turn, to: [x + Math.sin(ry) * out + Math.cos(ry) * side, z + Math.cos(ry) * out - Math.sin(ry) * side] });
  };
  const chairMoves = [];
  const shiftChairs = () => {      // (each chair: moved if that leaves every gap round it as wide as it was, or a good two paces still)
    const gap = (a, b) => Math.hypot(Math.max(0, b.x0 - a.x1, a.x0 - b.x1), Math.max(0, b.z0 - a.z1, a.z0 - b.z1)), f = (cx, cz, h) => ({ x0: cx - h, x1: cx + h, z0: cz - h, z1: cz + h });
    for (const m of chairMoves) {
      const { blk2, seat, st, e } = m, [nx, nz] = m.to, was = f(seat[0], seat[1], 0.24), now = f(nx, nz, 0.27), now2 = f(nx, nz, 0.24);
      const fl = pubFloorAt(seat[0], seat[1]), flat = [[now2.x0, now2.z0], [now2.x1, now2.z0], [now2.x0, now2.z1], [now2.x1, now2.z1]].every(([cx, cz]) => pubFloorAt(cx, cz) === fl);      // (not off the edge of the raised floor)
      const ok = flat && !k.blockers.some(b => { if (b === blk2) return false; const p = 0.2 + (b.pad ?? 0.28), g0 = gap(was, b) - p, g1 = gap(now2, b) - p;
        return (gap(was, b) > 0 && gap(now, b) === 0) || (g0 >= 0 && g1 < Math.min(g0, 0.6)); });      // (not into anything; no way past it made narrower)
      const ry = m.ry + (ok ? m.turn : m.turn * 0.3);
      if (ok) { Object.assign(blk2, now2); seat[0] = st.x = nx; seat[1] = st.z = nz; e.pos.x = nx; e.pos.z = nz; }      // (its height kept: up on the raised floor it's been lifted)
      seat[2] = ry; st.yaw = ry + Math.PI; e.rot[1] = ry; }
  };
  const tableTop = (x, z, w, d, y = 0.76) => {
    // the top: thick oak, its edges rounded, varnished (the grain along its length), a cove moulding under the edge
    putS(bev(w, 0.04, d, 0.014, 2), OAKTOP, KW, 0.5, x, z, 0, 0, y - 0.02, 0, 0, 0, 0, w >= d ? XA : ZA);
    putS(bev(w - 0.03, 0.014, d - 0.03, 0.006, 1), OAKEDGE, KW, 0.4, x, z, 0, 0, y - 0.045, 0, 0, 0, 0, w >= d ? XA : ZA);
    // the apron: four rails (a bead along the bottom of each), set in from the edge, joined at the legs
    for (const sd of [-1, 1]) { putS(bev(w - 0.16, 0.075, 0.022, 0.004), OAKEDGE, KW, 0.35, x, z, 0, 0, y - 0.09, sd * (d / 2 - 0.08)); putS(rodX(0.006, w - 0.18, 6), OAKTOP, KW, 0.4, x, z, 0, 0, y - 0.128, sd * (d / 2 - 0.08 + 0.008));
      putS(bev(0.022, 0.075, d - 0.16, 0.004), OAKEDGE, KW, 0.35, x, z, 0, sd * (w / 2 - 0.08), y - 0.09, 0); putS(rodZ(0.006, d - 0.18, 6), OAKTOP, KW, 0.4, x, z, 0, sd * (w / 2 - 0.08 + 0.008), y - 0.128, 0); }
    k.colliders.push({ min: new THREE.Vector3(x - w / 2, y - 0.05, z - d / 2), max: new THREE.Vector3(x + w / 2, y, z + d / 2) });
    k.blockers.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y1: y });
    // a red beer mat or two, salt & pepper, a little cutlery pot
    // beer mats scattered about (2 to 5 of them, all different, some square, some round, a few hanging over the edge)
    const MATS = [[0xc8202a, 0xffffff], [0x1e6a32, 0xffffff], [0x1f4fbf, 0xffd400], [0x111111, 0xd4af37], [0xf2e8d0, 0x7a1f24], [0xffd400, 0xc8202a]];
    // (seeded by where the table stands, as dressTable's things are: a room's players tell each other which mat, bottle or
    //  chair was taken by its number in dorm.entries (mpsync.js 'wake'), so every game has to lay out the same ones)
    const rm = seeded(x, z, 71);
    const nm = 2 + Math.floor(rm() * 4), used = [];
    // do two mats (a square one 9.5cm across turned by a, or a round one 5cm in radius) really overlap? (by 2mm or more)
    const matsTouch = (p, q) => { if (p.round && q.round) return Math.hypot(p.x - q.x, p.z - q.z) < 0.098;
      const sq = p.round ? q : p, o = p.round ? p : q, c = Math.cos(sq.a), sn = Math.sin(sq.a), H = 0.0475;
      const loc = (x, z) => [(x - sq.x) * c - (z - sq.z) * sn, (x - sq.x) * sn + (z - sq.z) * c];      // (into the square's own frame)
      if (o.round) { const [lx, lz] = loc(o.x, o.z); return Math.hypot(lx - Math.max(-H, Math.min(H, lx)), lz - Math.max(-H, Math.min(H, lz))) < 0.048; }
      const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]], oc = Math.cos(o.a), os = Math.sin(o.a);
      const P1 = cs.map(([u, v]) => [u * H, v * H]), P2 = cs.map(([u, v]) => loc(o.x + u * H * oc + v * H * os, o.z - u * H * os + v * H * oc));
      const ax = [[1, 0], [0, 1], [P2[1][0] - P2[0][0], P2[1][1] - P2[0][1]], [P2[3][0] - P2[0][0], P2[3][1] - P2[0][1]]];
      return ax.every(([ex, ez]) => { const l = Math.hypot(ex, ez), pr = (P) => P.map(([x, z]) => (x * ex + z * ez) / l); const A = pr(P1), B = pr(P2); return Math.min(Math.max(...A), Math.max(...B)) - Math.max(Math.min(...A), Math.min(...B)) > 0.002; }); };
    for (let i = 0; i < nm; i++) {
      let mx, mz, tries = 0;
      do { mx = x + (rm() - 0.5) * (w - 0.06); mz = z + (rm() - 0.5) * (d - 0.06); tries++; } while (tries < 20 && (Math.hypot(mx - x, mz - z) < 0.16 || used.some(u => Math.hypot(mx - u.x, mz - u.z) < 0.08)));
      // (2.31.182) one lying over another sits on top of it, clear of all its layers (no z-fight); one beside it stays on the table
      const [c1, c2] = MATS[Math.floor(rm() * MATS.length)], a = rm() * Math.PI * 2, round = rm() < 0.3, me = { x: mx, z: mz, round, a };
      const b0 = Math.max(y + 0.0008, ...used.filter(u => matsTouch(u, me)).map(u => u.top + 0.0002)), yy = b0 + 0.0015;
      me.top = b0 + 0.0047; used.push(me);
      if (round) { put(CYL(0.05, 0.05, 0.003, 16), c1, mx, mz, 0, 0, yy, 0); put(CYL(0.038, 0.038, 0.002, 16), c2, mx, mz, 0, 0, yy + 0.0015, 0); put(CYL(0.03, 0.03, 0.0025, 16), c1, mx, mz, 0, 0, yy + 0.002, 0); }
      else { const mv = MATS.findIndex(m => m[0] === c1 && m[1] === c2), nf = NEW_ON && footOf('beermat', mv);
        if (nf) { const s0 = Math.max(y, ...used.filter(u => u !== me && u.topN !== undefined && matsTouch(u, me)).map(u => u.topN)); me.topN = s0 + nf.h; me.top = Math.max(me.top, me.topN);      // (a new mat: flat on the table, or on the mat it lies over)
          dorm.add('beermat', mx, 0, mz, a, mv, 0, 0, { r: 0.08, surf: s0 }); }
        else dorm.add('beermat', mx, yy + 0.0015, mz, a, mv, 0, 0, { r: 0.08 }); }
    }
    dorm.add('condiment', x - 0.03, y + 0.0375, z, 0, 3, 0, 0, { r: 0.07 }); dorm.add('condiment', x + 0.03, y + 0.0375, z, 0, 4, 0, 0, { r: 0.07 });       // salt and pepper
    { const r3 = rm(); if (r3 < 0.6) dorm.add('condiment', x + 0.09, y + 0.035, z - 0.06, rm() * 6.28, r3 < 0.3 ? 0 : r3 < 0.45 ? 1 : 2, 0, 0, { r: 0.08, surf: y }); }   // ketchup, brown sauce or vinegar
    tentCard(x - 0.12, y, z - 0.06, 0.3 + (x * 7) % 1);
    put(new RoundedBoxGeometry(0.1, 0.07, 0.06, 1, 0.006), 0x8a5a2a, x, z + 0.08, 0, 0, y + 0.035, 0); for (let i = 0; i < 4; i++) put(CYL(0.003, 0.003, 0.12, 4), 0xc8ccd0, x - 0.03 + i * 0.02, z + 0.08, 0, 0, y + 0.1, 0);
    k.spawns.push(new THREE.Vector3(x + w * 0.22, y + 0.08, z), new THREE.Vector3(x - w * 0.24, y + 0.08, z + 0.04));
    // (the AAA pass) and the table's own state: just wiped, set, just left or still going (pubDress.js), clear of all the above
    dressTable(k, { x, z, w, d, y, dorm, taken: [...used.map(u => ({ x: u.x, z: u.z, r: 0.055 })), { x: x - 0.12, z: z - 0.06, r: 0.08 }, { x: x - 0.03, z, r: 0.04 }, { x: x + 0.03, z, r: 0.04 },
      { x: x + 0.09, z: z - 0.06, r: 0.05 }, { x, z: z + 0.08, r: 0.07 }, { x: x + w * 0.22, z, r: 0.1 }, { x: x - w * 0.24, z: z + 0.04, r: 0.1 }] });
  };
  const table = (x, z, w = 1.2, d = 0.8, chairs = 1) => {
    tableTop(x, z, w, d);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = bev(0.066, 0.62, 0.066, 0.008, 1), q = g.attributes.position;      // square legs, tapering to the foot, the arrises chamfered
      for (let j = 0; j < q.count; j++) { const t = (0.31 - q.getY(j)) / 0.62; q.setX(j, q.getX(j) * (1 - 0.28 * t)); q.setZ(j, q.getZ(j) * (1 - 0.28 * t)); } g.computeVertexNormals();
      putS(g, OAKEDGE, KW, 0.35, x, z, 0, sx * (w / 2 - 0.09), 0.36, sz * (d / 2 - 0.09));
      putS(bev(0.072, 0.06, 0.072, 0.01, 1), OAKEDGE, KW, 0.4, x, z, 0, sx * (w / 2 - 0.09), 0.695, sz * (d / 2 - 0.09)); }      // the square block at the top, into the apron
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) putS(CYL(0.026, 0.024, 0.05, 10), 0x2a1408, KP, 0.3, x, z, 0, sx * (w / 2 - 0.09), 0.025, sz * (d / 2 - 0.09));      // the foot, a glide under it
    const alongX = w >= d, len = alongX ? w : d;
    for (let i = 0; i < chairs; i++) for (const side of [-1, 1]) { const t = (i + 0.5) / chairs - 0.5;
      pubChair(alongX ? x + t * len : x + side * (w / 2 + 0.3), alongX ? z + side * (d / 2 + 0.3) : z + t * len, alongX ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2)); }
  };
  // tall poseur tables (dark round top on a black turned pedestal) with cream leather button-back bar chairs (photo)
  const LEATHER = 0xd8b07a, LEATHER_D = 0xb88e5a, BLACKW = 0x4a382c;      // (dark stained wood: near-black paint is a hole in the picture, whatever the light)
 
  // the bar chair: four tapering black legs on brass ferrules, an iron footrest, a buttoned seat cushion with a welt round
  // it, the curved diamond-tufted back (deep dimples at the buttons) on a black shell and two black stays
  const BLEG = [[0.016, 0], [0.019, 0.03], [0.023, 0.1], [0.022, 0.35], [0.019, 0.65], [0.02, 0.72], [0.02, 0.74]];
  const barChair = (x, z, ry) => {
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { putS(lathe(BLEG, 10), BLACKW, KP, 0.45, x, z, ry, sx * 0.19, 0, sz * 0.19, sz * 0.05, -sx * 0.05);
      putS(new THREE.CylinderGeometry(0.0175, 0.019, 0.035, 10), BRASS, KM, 0.75, x, z, ry, sx * 0.19, 0.0175, sz * 0.19); }
    for (const [g, lx, lz] of [[rodX(0.011, 0.4), 0, -0.2], [rodX(0.011, 0.4), 0, 0.2], [rodZ(0.011, 0.4), -0.2, 0], [rodZ(0.011, 0.4), 0.2, 0]]) putS(g, 0x2a2420, KM, 0.5, x, z, ry, lx, 0.3, lz);   // the footrest
    putS(cushion(0.49, 0.1, 0.47, 0.04, 0.016), LEATHER, KL, 0.5, x, z, ry, 0, 0.79, -0.01, 0, 0, 0, XA);                    // padded seat
    for (const [g, lx, lz] of [[rodX(0.006, 0.42, 6), 0, -0.245], [rodX(0.006, 0.42, 6), 0, 0.225], [rodZ(0.006, 0.4, 6), -0.245, -0.01], [rodZ(0.006, 0.4, 6), 0.245, -0.01]]) putS(g, LEATHER_D, KL, 0.4, x, z, ry, lx, 0.81, lz);   // the welt
    putS(bev(0.47, 0.03, 0.45, 0.008), BLACKW, KP, 0.4, x, z, ry, 0, 0.73, 0);
    const BTN = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const bx = -0.165 + c * 0.11 + (r % 2) * 0.055; if (Math.abs(bx) <= 0.2) BTN.push([bx, -0.12 + r * 0.12]); }
    const back = new THREE.BoxGeometry(0.5, 0.48, 0.09, 26, 16, 1), bp = back.attributes.position;                                // curved and diamond-tufted (dimpled in at every button)
    for (let i = 0; i < bp.count; i++) { const bx = bp.getX(i), by = bp.getY(i), xx = bx / 0.25; let zz = bp.getZ(i);
      if (zz < 0) { let d = 0; for (const [ux, uy] of BTN) d = Math.max(d, Math.exp(-((bx - ux) ** 2 + (by - uy) ** 2) / 0.0012)); const ex = Math.min(1, (0.25 - Math.abs(bx)) / 0.03, (0.24 - Math.abs(by)) / 0.03); zz += 0.022 * d + 0.012 * (1 - Math.max(0, ex)); }
      bp.setZ(i, zz + 0.05 * xx * xx); } back.computeVertexNormals();
    putS(back, LEATHER, KL, 0.5, x, z, ry, 0, 1.12, 0.22, -0.12, 0, 0, XA);
    { const sh = new THREE.BoxGeometry(0.506, 0.486, 0.015, 16, 1, 1), q = sh.attributes.position;      // (a touch bigger than the cushion: it wraps it)
      for (let i = 0; i < q.count; i++) { const xx = q.getX(i) / 0.25; q.setZ(i, q.getZ(i) + 0.05 * xx * xx); } sh.computeVertexNormals();
      putS(sh, BLACKW, KP, 0.4, x, z, ry, 0, 1.12, 0.262, -0.12, 0, 0, XA); }                                                     // the black shell behind
    for (const sx of [-1, 1]) putS(bev(0.035, 0.32, 0.03, 0.008), BLACKW, KP, 0.45, x, z, ry, sx * 0.2, 0.92, 0.215, -0.12);      // the stays
    for (const [bx, by] of BTN) { const yy = 1.12 + by, zb = 0.22 - 0.045 + 0.022 + 0.05 * (bx / 0.25) ** 2 - by * 0.12; putS(new THREE.SphereGeometry(0.01, 8, 6), LEATHER_D, KL, 0.6, x, z, ry, bx, yy, zb); }
    { const c = Math.cos(ry), sn = Math.sin(ry), C = [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.3], [0.25, 0.3]].map(([lx, lz]) => [x + lx * c + lz * sn, z - lx * sn + lz * c]);      // (the seat and its curved back, turned)
      k.blockers.push({ x0: Math.min(...C.map(q => q[0])), x1: Math.max(...C.map(q => q[0])), z0: Math.min(...C.map(q => q[1])), z1: Math.max(...C.map(q => q[1])), y1: 0.85 }); }
  };
  if (late()) await breath(); const menuCard = (() => { const t = canvasTex(128, 192, (g, w, h) => { g.fillStyle = '#141414'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#e8d8b0'; g.font = '700 30px Georgia, serif'; g.textAlign = 'center'; g.fillText('BAR', w / 2, 70); g.fillText('FOOD', w / 2, 104); g.font = '400 14px Georgia, serif'; g.fillText('MENU', w / 2, 130); g.font = '400 11px Georgia, serif'; g.fillText('ask about pies', w / 2, 168); }); return t; })();
  const tentCard = (x, y, z, ry) => { const c = Math.cos(ry), s3 = Math.sin(ry);
    put(new THREE.BoxGeometry(0.12, 0.17, 0.004), 0x141414, x, z, ry, 0, y + 0.085, 0);
    for (const sd of [1, -1]) k.label('menu', 0.11, 0.16, [x + s3 * sd * 0.003, y + 0.085, z + c * sd * 0.003], [0, ry + (sd < 0 ? Math.PI : 0), 0], { tex: menuCard }); };
  const tallTable = (x, z) => {
    putS(lathe([[0, 0], [0.3, 0], [0.315, 0.004], [0.322, 0.015], [0.322, 0.026], [0.315, 0.036], [0.3, 0.04], [0, 0.04]], 32), 0x6a4026, KW, 0.8, x, z, 0, 0, 1.02, 0, 0, 0, 0, XA);   // the top, its edge rounded
    putS(lathe([[0, 0], [0.24, 0], [0.29, 0.012], [0.31, 0.03], [0, 0.03]], 28), 0x452a1a, KW, 0.4, x, z, 0, 0, 0.99, 0, 0, 0, 0, XA);
    const col = new THREE.LatheGeometry([[0, 0.06], [0.05, 0.06], [0.045, 0.12], [0.06, 0.18], [0.04, 0.26], [0.045, 0.6], [0.06, 0.66], [0.04, 0.72], [0.045, 0.94], [0.07, 0.97], [0.07, 0.99], [0, 0.99]].map(([a, b]) => new THREE.Vector2(a, b)), 12);
    putS(col, 0x3c3834, KP, 0.45, x, z, 0, 0, 0, 0); putS(lathe([[0, 0], [0.28, 0], [0.28, 0.012], [0.25, 0.03], [0.14, 0.055], [0.06, 0.065], [0, 0.065]], 28), 0x3c3834, KP, 0.5, x, z, 0, 0, 0, 0);
    for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + Math.PI / 4; putS(CYL(0.02, 0.02, 0.008, 8), 0x3c3834, KP, 0.2, x + Math.sin(a) * 0.24, z + Math.cos(a) * 0.24, 0, 0, 0.004, 0); }
    k.colliders.push({ min: new THREE.Vector3(x - 0.3, 1.0, z - 0.3), max: new THREE.Vector3(x + 0.3, 1.06, z + 0.3) });
    k.blockers.push({ x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3, y1: 1.06 });
    put(new THREE.BoxGeometry(0.095, 0.003, 0.095), 0xc8202a, x, z, 0.4, 0.12, 1.062, -0.08); put(new THREE.BoxGeometry(0.07, 0.003, 0.07), 0xffffff, x, z, 0.4, 0.12, 1.064, -0.08);
    tentCard(x - 0.08, 1.06, z + 0.06, 0.5);
    k.spawns.push(new THREE.Vector3(x + 0.1, 1.14, z));
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.4; barChair(x + Math.sin(a) * 0.62, z + Math.cos(a) * 0.62, a); }      // (facing in)
    // (and what's on it, as on the other tables: pubDress.js; in the square inside the round top, clear of the mat, the card and the food spot)
    dressTable(k, { x, z, w: 0.42, d: 0.42, y: 1.06, salt: 3, dorm, taken: [{ x: x + 0.079, z: z - 0.12, r: 0.07 }, { x: x - 0.08, z: z + 0.06, r: 0.06 }, { x: x + 0.1, z, r: 0.1 }],
      seats: [0, 1, 2].map(i => { const a = i / 3 * Math.PI * 2 + 0.4; return [x + Math.sin(a) * 0.15, z + Math.cos(a) * 0.15]; }) });
    k.pool(x, 1.05, z, 1.0, 0xffd090);
  };
  // a small two-seater on a black pedestal (cross foot), as along the panelled wall in the photo
  const smallTable = (x, z, alongX) => {
    tableTop(x, z, 0.7, 0.7);
    putS(lathe([[0.045, 0], [0.05, 0.03], [0.034, 0.08], [0.03, 0.2], [0.038, 0.26], [0.03, 0.32], [0.028, 0.56], [0.036, 0.62], [0.04, 0.66]], 12), 0x161616, KP, 0.45, x, z, 0, 0, 0.03, 0);
    putS(lathe([[0.04, 0], [0.09, 0.005], [0.09, 0.03], [0.05, 0.04]], 16), 0x161616, KP, 0.45, x, z, 0, 0, 0.68, 0);
    for (const a of [0, Math.PI / 2]) { const g = bev(0.62, 0.04, 0.055, 0.012, 1), q = g.attributes.position; for (let j = 0; j < q.count; j++) { const t = Math.abs(q.getX(j)) / 0.31; q.setY(j, q.getY(j) * (1 - 0.4 * t) + 0.025 * (1 - t * t)); } g.computeVertexNormals();
      putS(g, 0x161616, KP, 0.45, x, z, a, 0, 0.022, 0); for (const e of [-1, 1]) putS(CYL(0.03, 0.032, 0.012, 10), 0x2a2a2a, KP, 0.2, x, z, a, e * 0.29, 0.006, 0); }
    for (const side of [-1, 1]) pubChair(alongX ? x + side * 0.62 : x, alongX ? z : z + side * 0.62, alongX ? (side > 0 ? Math.PI / 2 : -Math.PI / 2) : (side > 0 ? 0 : Math.PI));
    candles.push([x, z]);
  };
  const candles = [];
  // a leather booth bench against a wall: along z at x (dir = which way it faces), or along x at z
  // a leather booth bench against a wall: along z at x = c (dir = which way it faces), or along x at z = c. A dark oak base
  // on a recessed kick with a bead along its top, seat cushions (rounded, a welt along the front), the back in vertical
  // channels (fluted rolls) on a dark frame, a moulded oak capping rail on top, oak end panels
  const bench = (alongZ, c, a0, a1, dir) => {
    const o = alongZ ? [dir, 0] : [0, dir], ry = Math.atan2(o[0], o[1]), u = [Math.cos(ry), -Math.sin(ry)], mid = (a0 + a1) / 2, L = a1 - a0, b0 = alongZ ? [c, mid] : [mid, c];
    const P = (geo, col, kind, gloss, sA, y, d, rx = 0, grain = null) => { const px = b0[0] + u[0] * sA + o[0] * d, pz = b0[1] + u[1] * sA + o[1] * d; k.parts.push(sp(geo, col, kind, [px, y, pz], [rx, ry, 0], { gloss, grain })); };
    const lo = c + dir * 0.48, [q0, q1] = [Math.min(c, lo), Math.max(c, lo)], [w0, w1] = [Math.min(c, c + dir * 0.12), Math.max(c, c + dir * 0.12)];
    if (alongZ) { k.blockers.push({ x0: q0, x1: q1, z0: a0, z1: a1, y1: 0.45 }, { x0: w0, x1: w1, z0: a0, z1: a1, y1: 0.95 }); } else { k.blockers.push({ x0: a0, x1: a1, z0: q0, z1: q1, y1: 0.45 }, { x0: a0, x1: a1, z0: w0, z1: w1, y1: 0.95 }); }
    P(bev(L, 0.07, 0.4, 0.004), 0x1a0e08, KP, 0.25, 0, 0.035, 0.2);                                                            // the kick, set back
    P(bev(L, 0.38, 0.44, 0.012, 2), DARKWOOD, KW, 0.35, 0, 0.26, 0.22);                                                         // the oak base
    { const g = new THREE.CylinderGeometry(0.009, 0.009, L - 0.02, 8); g.rotateZ(Math.PI / 2); P(g, 0x2a180c, KW, 0.4, 0, 0.43, 0.44); }   // its bead
    const n = Math.max(1, Math.round(L / 0.62)), sw = L / n;
    for (let i = 0; i < n; i++) { const sA = -L / 2 + sw * (i + 0.5);
      P(cushion(sw - 0.014, 0.1, 0.44, 0.035, 0.014), REDLEATHER, KL, 0.5, sA, 0.5, 0.25, 0, XA);                          // seat cushion
      const g = new THREE.CylinderGeometry(0.006, 0.006, sw - 0.06, 6); g.rotateZ(Math.PI / 2); P(g, 0x5a1520, KL, 0.45, sA, 0.535, 0.468); }   // the welt along its front
    P(bev(L, 0.44, 0.06, 0.01), DARKWOOD, KW, 0.3, 0, 0.76, 0.03);                                                               // the frame behind the back
    const m = Math.max(2, Math.round(L / 0.17)), fw = L / m;
    for (let i = 0; i < m; i++) P(bev(fw - 0.008, 0.4, 0.1, 0.04, 1), REDLEATHER, KL, 0.5, -L / 2 + fw * (i + 0.5), 0.76, 0.1, -0.1, YA);   // channels
    P(bev(L + 0.02, 0.045, 0.15, 0.018, 2), DARKWOOD, KW, 0.45, 0, 0.975, 0.07);                                                // capping rail
    for (const e of [-1, 1]) P(bev(0.035, 0.97, 0.47, 0.01), DARKWOOD, KW, 0.35, e * (L / 2 - 0.0175), 0.485, 0.24, 0, YA);   // end panels
  };
  // a booth table: table against the bench, chairs on the open side facing in
  const boothTable = (x, z, alongZ, dir) => {
    if (alongZ) { table(x, z, 0.75, 1.1, 0); for (const dz of [-0.26, 0.26]) pubChair(x + dir * 0.68, z + dz, dir > 0 ? Math.PI / 2 : -Math.PI / 2); }
    else { table(x, z, 1.1, 0.75, 0); for (const dx of [-0.26, 0.26]) pubChair(x + dx, z + dir * 0.68, dir > 0 ? 0 : Math.PI); }
    candles.push([x, z]);
  };
  const freeTable = (x, z, alongZ = false) => { if (alongZ) table(x, z, 0.8, 1.2, 2); else table(x, z, 1.2, 0.8, 2); candles.push([x, z]); };
  if (late()) await breath(); raise(() => {
    bench(true, X(195) + 0.1, Z(605) + 0.1, Z(945), 1);                                 // "Table with booth" along the wall, right up to the end wall
    for (const py of [658, 745, 845, 930]) boothTable(X(195) + 0.95, Z(py), true, 1);
    smallTable(X(355) - 0.45, Z(655), false);                                          // a two-seater against the half wall
    smallTable(X(400) - 0.5, Z(760), false);                                         // a two-seater against the angled half wall
    freeTable(X(405), Z(818)); freeTable(X(405), Z(905));
  });
  // (the snug's chairs backing onto the half wall: only got to by pulling one out, so nobody's sent to sit in them)
  if (late()) await breath(); { const wedged = (cx, cz) => Math.abs(cx - (X(405) + 0.3)) < 0.1 && cz > Z(818) - 0.8 && cz < Z(905) + 0.8;
    for (let i = chairsAt.length - 1; i >= 0; i--) if (wedged(chairsAt[i][0], chairsAt[i][1])) chairsAt.splice(i, 1);
    for (let i = k.seats.length - 1; i >= 0; i--) if (wedged(k.seats[i].x, k.seats[i].z)) k.seats.splice(i, 1); }
  // ================================================================ the main pub floor
  if (late()) await breath(); freeTable(X(515), Z(925), true); tallTable(X(605), Z(908));
  if (late()) await breath(); tallTable(X(596), Z(1053)); tallTable(X(596), Z(1150));                                 // two tall tables in the open floor between the pillars and the bar
  if (late()) await breath(); smallTable(X(370), Z(1065) - 0.5, true); smallTable(X(430), Z(1065) - 0.5, true); { const tx = X(370), tz = Z(1065) + 0.07 + 0.42; table(tx, tz, 1.2, 0.8, 0); for (const dx of [-0.3, 0.3]) { if (late()) await breath(); pubChair(tx + dx, tz + 0.7, 0); } candles.push([tx, tz]); }   // against the panelled wall tallTable(X(573), Z(1090)); freeTable(X(612), Z(1162));
  if (late()) await breath(); { const x = -4.4, z = 7.25; table(x, z, 1.2, 0.8, 0); candles.push([x, z]);              // (moved over: the corridor to the back door runs down past it)
    for (const dx of [-0.3, 0.3]) pubChair(x + dx, z - 0.7, Math.PI); }   // a window table, up to the sill, its chairs looking out (chairs on the window side were boxed in by the fern and the partition: nobody could get to them)
  if (late()) await breath(); bench(true, X(455) + 0.08, Z(1165) + 0.05, Z(1305) - 0.1, 1);                          // "Table booth" against the partition
  if (late()) await breath(); boothTable(X(455) + 0.95, Z(1200), true, 1);
  if (late()) await breath(); bench(false, Z(1305) - 0.1, X(575), X(712), -1);                                      // "Table booth" under the windows into the conservatory
  if (late()) await breath(); boothTable(X(612), Z(1305) - 0.95, false, -1); boothTable(X(680), Z(1305) - 0.95, false, -1);
  // the pillar in the middle, opposite the bar, with a fruit machine on its right
  const pillar = (x, z) => {
    k.texBox(0.56, H - 0.42, 0.56, x, (H - 0.42) / 2, z, BRICK, { tile: 0.75, collide: true, block: true });       // old red brick, floor to the capital
    const SQ = Math.SQRT2, sq = (pts) => { const g = lathe(pts.map(([r, y]) => [r * SQ, y]), 4).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals(); return g; };   // (flat faces: a square moulding)
    Pt(sq([[0.27, 0], [0.31, 0], [0.31, 0.03], [0.325, 0.04], [0.33, 0.06], [0.33, 0.1], [0.36, 0.13], [0.39, 0.16], [0.4, 0.2], [0.42, 0.22], [0.42, 0.26], [0.4, 0.27], [0.4, 0.3], [0.38, 0.31], [0.38, 0.38], [0.39, 0.4], [0.39, 0.42], [0, 0.42]]), 0xf0ebdf, KP, 0.3, x, H - 0.42, z);   // cream moulded capital
    Pt(sq([[0.3, 0], [0.3, 0.06], [0.315, 0.07], [0.3, 0.085], [0.29, 0.1], [0.27, 0.11], [0, 0.11]]), 0x8a3a28, KS, 0.25, x, 0, z);                    // a moulded stone plinth
    for (const [dx, dz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { const ry = Math.atan2(dx, dz), ox = Math.sign(dx), oz = Math.sign(dz);
      Pt(bev(0.09, 0.16, 0.014, 0.005, 2), 0xc9a24a, KM, 0.7, x + ox * 0.287, 2.1, z + oz * 0.287, [0, ry, 0]);                                     // the backplate on the brick
      Pt(rodZ(0.01, 0.06, 8), 0x1a1a1a, KM, 0.5, x + ox * 0.32, 2.1, z + oz * 0.32, [0, ry, 0]);                                                 // the arm
      Pt(lathe([[0.03, 0], [0.042, 0.004], [0.042, 0.11], [0.036, 0.114], [0.03, 0.114]], 14), 0x1a1a1a, KM, 0.5, x + ox * 0.385, 2.045, z + oz * 0.385);   // the drum, open top and bottom
      for (const yy of [2.045, 2.159]) Pt(new THREE.TorusGeometry(0.04, 0.004, 5, 14).rotateX(Math.PI / 2), 0xc9a24a, KM, 0.7, x + ox * 0.385, yy, z + oz * 0.385);
      Pt(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 14), 0xfff1d0, KG, 0.9, x + ox * 0.385, 2.05, z + oz * 0.385);                              // the lens
      sconceGlow(k, x + dx * 1.3, 2.1, z + dz * 1.3, x, z); }
  };
  const PX = X(540), PZ = Z(830);
  if (late()) await breath(); pillar(PX, PZ);
  if (late()) await breath(); pillar(X(480), Z(1065));                                                                // a matching pillar at the end of the panelled half wall
  if (late()) await breath(); pillar(X(455), Z(1165) - 0.35); pillar(PIL2_X, Z(1305) - 0.35);                  // the two along the walkway on the left (photo); the second right up against the end of the corridor wall (no gap)
  // dark wood posts where the plan's walls end in the open room
  if (late()) await breath(); for (const [x, z] of [[X(355), Z(605)], [X(715), Z(1305)], [X(790), Z(1305)]]) darkPost(x, z, 0.16, H - 0.5, DARKWOOD);
  // dark posts at every corner of the DJ booth's half walls, floor to ceiling
  if (late()) await breath(); for (const [x, z] of [[X(615), Z(710)], [X(475), Z(605) + 0.16], [X(475), Z(665)], [X(515), Z(705)], [X(535), Z(705)]]) { darkPost(x, z, 0.16, H, DARKWOOD); k.box(0.2, 0.06, 0.2, x, 1.13, z, 0x2a1a10); }
  // DJ booth (2.31.182, the remodel): the console (a black carcass on a recessed plinth with aluminium corner trims, a
  // pink LED strip along the kick, a brushed top with an aluminium edge), two turntables (feet, platter with strobe dots,
  // a grooved record and label, the S tone arm on its pivot with a counterweight, headshell and cartridge, the arm
  // rest, start button, speed buttons, the target light, the pitch fader), the mixer (faceplate, knobs with pointers,
  // channel faders in slots, the crossfader, LED meters), headphones on the desk; a pair of monitor speakers (rounded
  // cabinets, steel corner caps, two woofers with trim rings and screws, a horn tweeter, a port, rubber feet); a light
  // truss hung from the ceiling on wires (two chords and zigzag lacing) with par cans in yokes
  const djBooth = () => { const x0 = X(475), x1 = X(615), z0 = Z(605), dx0 = X(495), dx1 = X(600), zb = z0 + 0.1, zf = z0 + 0.75, mx = (dx0 + dx1) / 2, mz = (zb + zf) / 2, DW = dx1 - dx0, DD = zf - zb;
    const D = (g, c, kd, gl, x, y, z, rot = [0, 0, 0], grain = null) => k.parts.push(sp(g, c, kd, [x, y, z], rot, { gloss: gl, grain }));
    const BLK = 0x161616, ALU = 0x9aa0a8, ALU2 = 0xc4c8ce;
    // the console
    D(bev(DW - 0.08, 0.08, DD - 0.06, 0.004), 0x0c0c0c, KP, 0.2, mx, 0.04, mz - 0.01, [0, 0, 0], XA);                            // the plinth, set back
    D(bev(DW - 0.1, 0.008, 0.006, 0.002), 0xff4fa3, KG, 0.95, mx, 0.07, zf - 0.04);                                             // its LED strip
    for (const x of [dx0 + 0.015, dx1 - 0.015]) D(bev(0.03, 0.86, DD, 0.006), BLK, KP, 0.3, x, 0.08 + 0.43, mz, [0, 0, 0], YA);   // the sides
    D(bev(DW - 0.03, 0.86, 0.02, 0.004), BLK, KP, 0.3, mx, 0.51, zb + 0.01);                                                    // the back
    D(bev(DW - 0.03, 0.8, 0.02, 0.004), 0x121212, KP, 0.35, mx, 0.48, zf - 0.012);                                              // the front
    for (const x of [dx0 + 0.01, dx1 - 0.01]) D(bev(0.024, 0.88, 0.024, 0.006), ALU, KM, 0.7, x, 0.08 + 0.44, zf - 0.01, [0, 0, 0], YA);   // aluminium corner trims
    D(bev(DW + 0.01, 0.03, DD + 0.01, 0.006, 2), 0x1e1e1e, KM, 0.35, mx, 0.935, mz);                                            // the top
    D(bev(DW + 0.02, 0.03, 0.04, 0.012, 2), ALU, KM, 0.7, mx, 0.94, zf);                                                          // an aluminium edge along the front
    k.colliders.push({ min: new THREE.Vector3(dx0, 0, zb), max: new THREE.Vector3(dx1, 0.95, zf + 0.02) }); blk(dx0, zb, dx1, zf + 0.02, 0.95);
    // the turntables
    const T = 0.95;
    for (const dx of [-0.45, 0.45]) { const tx = mx + dx, tz = z0 + 0.42, px = tx - 0.04, py = T + 0.062;
      for (const fx of [-0.19, 0.19]) for (const fz of [-0.15, 0.15]) D(lathe([[0, 0], [0.024, 0], [0.026, 0.006], [0.022, 0.013], [0, 0.013]], 12), 0x111111, KP, 0.3, tx + fx, T, tz + fz);   // feet
      D(bev(0.45, 0.05, 0.36, 0.01, 2), 0x2a2a2a, KP, 0.5, tx, T + 0.037, tz);                                                       // the plinth...
      D(bev(0.44, 0.004, 0.35, 0.002), 0x3a3c40, KM, 0.55, tx, T + 0.062, tz);                                                       // ...its brushed top plate
      D(lathe([[0, 0], [0.15, 0], [0.152, 0.004], [0.152, 0.014], [0.148, 0.018], [0, 0.018]], 40), 0xb8bcc2, KM, 0.75, px, py, tz);   // the platter
      for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; D(bev(0.004, 0.004, 0.0015, 0.0005), 0xe8ecf0, KM, 0.9, px + Math.cos(a) * 0.1525, py + 0.009, tz + Math.sin(a) * 0.1525, [0, -a, 0]); }   // strobe dots
      D(lathe([[0, 0], [0.146, 0], [0.146, 0.002], [0.12, 0.0025], [0.119, 0.002], [0.1, 0.0025], [0.099, 0.002], [0.08, 0.0025], [0.079, 0.002], [0.05, 0.0025], [0, 0.0025]], 40), 0x0c0c0c, KG, 0.85, px, py + 0.018, tz);   // the record (grooves)
      D(new THREE.CylinderGeometry(0.045, 0.045, 0.002, 24), dx < 0 ? 0xc8102e : 0x1f4fbf, KP, 0.3, px, py + 0.0205, tz);           // its label
      D(lathe([[0, 0], [0.004, 0], [0.004, 0.02], [0.002, 0.024], [0, 0.024]], 8), 0xd0d0d0, KM, 0.9, px, py + 0.018, tz);          // the spindle
      // the tone arm: base, pivot, the S arm (two straight bits), counterweight, headshell with the cartridge, the arm rest
      const ax = tx + 0.16, az = tz - 0.12, ay = T + 0.064;
      D(lathe([[0, 0], [0.032, 0], [0.032, 0.006], [0.02, 0.01], [0.018, 0.022], [0.012, 0.028], [0.012, 0.036], [0, 0.036]], 16), 0x9aa0a6, KM, 0.8, ax, ay, az);
      const arm = (x, z, L, ang) => { const g = new THREE.CylinderGeometry(0.0045, 0.0045, L, 8); g.rotateZ(Math.PI / 2); D(g, 0xd0d0d0, KM, 0.9, x, ay + 0.034, z, [0, ang, 0]); };
      const a1 = -2.0, u1 = [Math.cos(a1), -Math.sin(a1)], p1 = [ax + u1[0] * 0.12, az + u1[1] * 0.12];
      arm(ax + u1[0] * 0.03, az + u1[1] * 0.03, 0.18, a1);
      const a2 = -2.455, u2 = [Math.cos(a2), -Math.sin(a2)], p2 = [p1[0] + u2[0] * 0.065, p1[1] + u2[1] * 0.065];
      arm((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, 0.067, a2);
      D(lathe([[0, 0], [0.016, 0], [0.018, 0.004], [0.018, 0.024], [0.016, 0.028], [0, 0.028]], 14).rotateZ(Math.PI / 2), 0x2a2a2a, KM, 0.6, ax - u1[0] * 0.05, ay + 0.034, az - u1[1] * 0.05, [0, a1, 0]);   // counterweight
      D(bev(0.035, 0.006, 0.018, 0.002), 0x1a1a1a, KP, 0.5, p2[0], ay + 0.032, p2[1], [0, a2, 0]);             // headshell
      D(bev(0.016, 0.012, 0.012, 0.002), 0xc8102e, KP, 0.5, p2[0] + u2[0] * 0.008, ay + 0.024, p2[1] + u2[1] * 0.008, [0, a2, 0]);             // cartridge
      D(lathe([[0, 0], [0.006, 0], [0.006, 0.03], [0, 0.03]], 8), 0x9aa0a6, KM, 0.8, tx + 0.19, ay, tz - 0.02);                      // arm rest
      D(bev(0.03, 0.006, 0.012, 0.002), 0x111111, KP, 0.4, tx + 0.19, ay + 0.03, tz - 0.02);
      // buttons, the target light, the pitch fader in its slot
      D(bev(0.04, 0.008, 0.04, 0.003), 0x777b80, KM, 0.6, tx - 0.18, ay + 0.002, tz + 0.14);                                       // start/stop
      for (const bx of [-0.125, -0.095]) D(bev(0.02, 0.006, 0.012, 0.002), 0x333333, KP, 0.5, tx + bx, ay + 0.002, tz + 0.15);   // 33/45
      D(lathe([[0, 0], [0.008, 0], [0.008, 0.012], [0.006, 0.018], [0, 0.018]], 10), 0xd0d0d0, KM, 0.85, tx - 0.2, ay, tz - 0.155);   // target light
      D(new THREE.SphereGeometry(0.004, 8, 6), 0xfff2c0, KG, 0.95, tx - 0.2, ay + 0.018, tz - 0.155);
      D(bev(0.012, 0.002, 0.13, 0.001), 0x050505, KP, 0.2, tx + 0.19, ay + 0.001, tz + 0.08);                                       // pitch slot...
      D(bev(0.022, 0.012, 0.014, 0.003), 0xd0d0d0, KM, 0.7, tx + 0.19, ay + 0.007, tz + 0.08); }                                    // ...and fader
    // the mixer: body, faceplate, knobs with pointers, faders, crossfader, LED meters
    { const mz2 = z0 + 0.425, my = T + 0.05;
      D(bev(0.3, 0.05, 0.35, 0.01, 2), 0x222222, KP, 0.5, mx, T + 0.025, mz2);
      D(bev(0.29, 0.003, 0.34, 0.002), 0x2c2e32, KM, 0.5, mx, my, mz2);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const kx = mx - 0.08 + c * 0.08, kz = z0 + 0.29 + r * 0.045;
        D(lathe([[0, 0], [0.011, 0], [0.011, 0.003], [0.009, 0.004], [0.008, 0.014], [0.006, 0.017], [0, 0.017]], 12), 0x111111, KP, 0.5, kx, my, kz);
        D(bev(0.002, 0.002, 0.007, 0.0005), 0xf0f0f0, KP, 0.3, kx, my + 0.017, kz - 0.003, [0, (r * 3 + c) * 0.7, 0]); }
      for (const c of [-0.08, 0, 0.08]) { D(bev(0.006, 0.003, 0.08, 0.001), 0x050505, KP, 0.2, mx + c, my + 0.001, z0 + 0.49); D(bev(0.018, 0.012, 0.01, 0.003), 0xd0d0d0, KM, 0.7, mx + c, my + 0.007, z0 + 0.5); }
      D(bev(0.08, 0.003, 0.006, 0.001), 0x050505, KP, 0.2, mx, my + 0.001, z0 + 0.57); D(bev(0.012, 0.012, 0.02, 0.003), 0xd0d0d0, KM, 0.7, mx + 0.01, my + 0.007, z0 + 0.57);
      for (const c of [-0.04, 0.04]) for (let i = 0; i < 8; i++) D(bev(0.008, 0.003, 0.005, 0.001), i > 5 ? 0xff3a2a : i > 3 ? 0xffb020 : 0x39ff14, KG, 0.9, mx + c, my + 0.002, z0 + 0.4 - i * 0.012); }
    // headphones lying on the desk: the band, two cups with pads, the cable
    { const hx = mx + 0.26, hz = z0 + 0.66;
      D(new THREE.TorusGeometry(0.075, 0.008, 6, 20, Math.PI).rotateX(-Math.PI / 2), 0x1a1a1a, KL, 0.4, hx, T + 0.03, hz);
      for (const s of [-1, 1]) { D(lathe([[0, 0], [0.04, 0], [0.042, 0.01], [0.038, 0.03], [0, 0.03]], 16), 0x222222, KP, 0.5, hx + s * 0.075, T, hz);
        D(lathe([[0, 0], [0.036, 0], [0.036, 0.006], [0, 0.006]], 16), 0x111111, KL, 0.25, hx + s * 0.075, T + 0.03, hz); }
      D(new THREE.TorusGeometry(0.06, 0.003, 4, 16, Math.PI * 1.2).rotateX(-Math.PI / 2), 0x111111, KP, 0.3, hx - 0.03, T + 0.003, hz - 0.08); }
    // the monitor speakers
    for (const x of [x0 + 0.24, x1 - 0.22]) { const SW = 0.27, SD = 0.38, SH = 1.26, sz = z0 + 0.1 + SD / 2, fz = z0 + 0.1 + SD, cy = 0.02 + SH / 2;
      for (const fx of [-0.09, 0.09]) for (const fz2 of [-0.13, 0.13]) D(lathe([[0, 0], [0.018, 0], [0.018, 0.02], [0, 0.02]], 10), 0x0c0c0c, KP, 0.2, x + fx, 0, sz + fz2);   // rubber feet
      D(bev(SW, SH, SD, 0.025, 3), 0x111111, KP, 0.15, x, cy, sz, [0, 0, 0], YA);                                                    // the cabinet
      D(bev(SW - 0.04, SH - 0.04, 0.012, 0.006), 0x1c1c1c, KP, 0.35, x, cy, fz - 0.002);                                              // the baffle
      for (const ex of [-1, 1]) for (const ey of [-1, 1]) for (const ez of [fz - 0.022, z0 + 0.122]) D(bev(0.05, 0.05, 0.05, 0.012, 2), 0x8a9098, KM, 0.6, x + ex * (SW / 2 - 0.022), cy + ey * (SH / 2 - 0.022), ez);   // steel corner caps
      for (const y of [0.4, 0.86]) {                                                                                                // the woofers
        D(new THREE.TorusGeometry(0.104, 0.009, 6, 28), 0x8a9098, KM, 0.7, x, y, fz + 0.008);                                       // trim ring
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5; D(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 6).rotateX(Math.PI / 2), 0x2a2a2a, KM, 0.6, x + Math.cos(a) * 0.104, y + Math.sin(a) * 0.104, fz + 0.016); }
        D(new THREE.TorusGeometry(0.088, 0.01, 6, 28), 0x1a1a1a, KL, 0.3, x, y, fz + 0.004);                                       // the surround
        D(lathe([[0.08, 0.004], [0.05, -0.012], [0.025, -0.024], [0, -0.024]], 24).rotateX(Math.PI / 2), 0x2a2a2a, KF, 0.1, x, y, fz + 0.004);   // the cone
        D(new THREE.SphereGeometry(0.028, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), 0x333333, KP, 0.5, x, y, fz - 0.016); }   // dust cap
      { const g = lathe([[0.062, 0.004], [0.06, 0], [0.04, -0.008], [0.02, -0.02], [0.012, -0.03]], 20); g.rotateX(Math.PI / 2); g.scale(1.6, 1, 1);   // the horn tweeter
        D(g, 0x1a1a1a, KP, 0.5, x, 1.12, fz + 0.002); D(new THREE.SphereGeometry(0.012, 10, 6).scale(1, 1, 0.5), 0x8a9098, KM, 0.7, x, 1.12, fz - 0.022); }
      D(lathe([[0.032, 0], [0.038, 0], [0.038, 0.006], [0.032, 0.006]], 16).rotateX(Math.PI / 2), 0x222222, KP, 0.4, x, 0.14, fz - 0.002);   // the port
      D(new THREE.CircleGeometry(0.032, 16), 0x050505, KP, 0.1, x, 0.14, fz - 0.004);
      D(bev(0.06, 0.012, 0.003, 0.001), 0x8a9098, KM, 0.7, x, 1.21, fz + 0.002);                                                    // a plain badge
      k.colliders.push({ min: new THREE.Vector3(x - SW / 2, 0, z0 + 0.1), max: new THREE.Vector3(x + SW / 2, SH + 0.02, fz) }); blk(x - SW / 2, z0 + 0.1, x + SW / 2, fz, SH + 0.02); }
    // the light truss: two aluminium chords with zigzag lacing, hung on wires from ceiling plates, par cans in yokes under it
    { const tx0 = x0 + 0.15, tx1 = x1 - 0.15, ty = H - 0.3, tz = z0 + 0.4, L = tx1 - tx0, tc = (tx0 + tx1) / 2;
      for (const dz of [-0.09, 0.09]) D(rodX(0.014, L, 10), ALU2, KM, 0.8, tc, ty, tz + dz, [0, 0, 0], XA);
      for (let i = 0, n = Math.round(L / 0.18); i < n; i++) { const xa = tx0 + i * L / n, xb = tx0 + (i + 1) * L / n, s = i % 2 ? 1 : -1;
        const g = new THREE.CylinderGeometry(0.006, 0.006, Math.hypot(xb - xa, 0.18), 6); g.rotateZ(Math.PI / 2); D(g, ALU2, KM, 0.8, (xa + xb) / 2, ty, tz, [0, s * Math.atan2(0.18, xb - xa), 0]); }
      for (const x of [tx0, tx1]) D(rodZ(0.008, 0.18, 6), ALU2, KM, 0.8, x, ty, tz);
      for (const x of [tx0 + 0.3, tx1 - 0.3]) { D(new THREE.CylinderGeometry(0.003, 0.003, H - ty, 4), 0x9aa0a6, KM, 0.8, x, (H + ty) / 2, tz);   // the wires
        D(lathe([[0, 0], [0.04, 0], [0.04, -0.008], [0.01, -0.012], [0, -0.012]], 12), 0xd8d8d0, KP, 0.3, x, H + 0.003, tz);        // ceiling plates (3mm up into it: not level with it)
        D(bev(0.03, 0.03, 0.2, 0.004), 0x2a2a2a, KM, 0.5, x, ty, tz); }                                                             // the clamps
      for (let i = 0; i < 6; i++) { const lx = x0 + 0.4 + i * 0.5, ly = ty - 0.16, col = [0xff2a6a, 0x2a8aff, 0x39ff14, 0xffd400, 0xff2a6a, 0x2a8aff][i];
        D(bev(0.02, 0.04, 0.2, 0.004), 0x222222, KM, 0.5, lx, ty - 0.02, tz);                                                       // hook clamp
        D(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8), 0x1a1a1a, KM, 0.5, lx, ty - 0.0625, tz);                                // its stem
        D(new THREE.TorusGeometry(0.075, 0.008, 6, 14, Math.PI), 0x1a1a1a, KM, 0.5, lx, ly, tz);                                    // the yoke
        for (const s of [-1, 1]) D(rodX(0.012, 0.02, 10), 0x2a2a2a, KM, 0.5, lx + s * 0.075, ly, tz);                              // its pivot knobs
        const can = lathe([[0, -0.11], [0.05, -0.11], [0.06, -0.09], [0.062, 0.06], [0.066, 0.065], [0.066, 0.08], [0, 0.08]], 16); can.rotateX(-0.5);
        D(can, 0x161616, KM, 0.45, lx, ly, tz);
        const lens = new THREE.CylinderGeometry(0.058, 0.058, 0.004, 16); lens.translate(0, -0.112, 0); lens.rotateX(-0.5);
        D(lens, col, KG, 0.95, lx, ly, tz); k.lamp(lx, ly - 0.1, tz + 0.055, col, 0.06); } }
    k.label('DJ BOOTH — NO REQUESTS FOR "THE PIE SONG"', 1.4, 0.3, [mx, 0.55, zf + 0.006], [0, 0, 0], { bg: '#111', fg: '#ff4fa3', border: '#ff4fa3', size: 40, glow: true });   // on the front of the DJ desk
    k.spawns.push(new THREE.Vector3(mx, 1.05, z0 + 0.65));
  };
  if (late()) await breath(); djBooth();
  // ================================================================ the bar, from the photo of the real one
  // oak counter with raised and fielded panels, a polished top with a rounded nosing, green drip mats, chrome
  // fonts and hand pumps, a foot rail on little posts; one open space behind it (in at the right-hand end,
  // through the flap), a tiled back bar with optics under cream arched panelling, globe lights on the canopy
  const OAK1 = 0x8a5a30, OAK2 = 0x9a6a3a, OAKD = 0x5a3418, TOPC = 0x5a3216, CHROMEC = 0xd8dce0, RAILC = 0x6a5a3a;
  const underBottles = [];          // every bottle in the underbar (speed rail, fridges): drawn together at the end
  if (late()) await breath(); const PINT = lathe([[0, 0], [0.026, 0], [0.028, 0.008], [0.033, 0.11], [0.036, 0.122], [0.035, 0.14], [0.032, 0.14], [0.03, 0.122], [0.026, 0.012], [0, 0.012]], 12);   // a nonic pint glass, 14cm
  const UTOP = 0.935;      // the underbar's steel top
  const counter = (ax, ay, bx, by, depth = 0.55, side = 1, balls = [1, 1]) => {
    const x0 = X(ax), z0 = Z(ay), x1 = X(bx), z1 = Z(by), dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, ry = Math.atan2(-dz, dx);
    const nx = -uz * side, nz = ux * side;      // into the bar
    const at = (s2, o) => [x0 + ux * s2 + nx * o, z0 + uz * s2 + nz * o];
    const pS = (geo, col, kind, gloss, s2, y, o, grain = null, rx = 0) => { const [px, pz] = at(s2, o); k.parts.push(sp(geo, col, kind, [px, y, pz], [rx, ry, 0], { gloss, grain })); };
    const bx2 = (w, h, d, s2, y, o, col) => { const [px, pz] = at(s2, o); k.box(w, h, d, px, y, pz, col, { rot: [0, ry, 0] }); };
    bx2(L, 1.02, depth, L / 2, 0.51, depth / 2, OAK1);                                                         // the carcass
    bx2(L, 0.1, 0.03, L / 2, 0.06, -0.005, OAKD);                                                              // plinth
    // raised & fielded panels: stiles, rails, a bevelled field in each
    const n = Math.max(1, Math.round(L / 0.62)), pw = L / n;
    const field = (w, h, t, m) => { const g = new THREE.BoxGeometry(w, h, t, 1, 1, 1), q = g.attributes.position;       // a raised field: its faces shrunk in by m (the wide bevels)
      for (let j = 0; j < q.count; j++) if (Math.abs(q.getZ(j)) > t / 4) { q.setX(j, q.getX(j) - Math.sign(q.getX(j)) * m); q.setY(j, q.getY(j) - Math.sign(q.getY(j)) * m); } g.computeVertexNormals(); return g; };
    for (let i = 0; i <= n; i++) pS(bev(0.07, 0.86, 0.035, 0.006), OAK2, KW, 0.45, i * pw, 0.55, -0.012, YA);
    for (const y of [0.15, 0.95]) pS(bev(L, 0.08, 0.035, 0.006), OAK2, KW, 0.45, L / 2, y, -0.012, XA);
    for (let i = 0; i < n; i++) { const cx = (i + 0.5) * pw, fw = pw - 0.07, fh = 0.72;
      pS(bev(fw, fh, 0.016, 0.003), OAK1, KW, 0.4, cx, 0.55, -0.006, YA);                                                  // the panel's flat margin
      pS(field(pw - 0.17, 0.6, 0.03, 0.045), 0x93623a, KW, 0.45, cx, 0.55, -0.014, YA);                                   // the raised field
      for (const sy of [-1, 1]) pS(rodX(0.006, fw, 6), OAK2, KW, 0.5, cx, 0.55 + sy * fh / 2, -0.03 + 0.0, XA);            // ovolo moulding round it
      for (const sx of [-1, 1]) pS(rodX(0.006, fh, 6).rotateZ(Math.PI / 2), OAK2, KW, 0.5, cx + sx * fw / 2, 0.55, -0.03, YA); }
    // the top: polished, a rounded nosing along the front, a lip on the staff side
    bx2(L + 0.02, 0.05, depth + 0.08, L / 2, 1.055, depth / 2 - 0.04, TOPC);
    pS(rodX(0.03, L + 0.02, 16), TOPC, KW, 0.75, L / 2, 1.055, -0.07, XA);                                               // the rounded nosing, French-polished
    pS(moulding([[0, 0], [0.022, 0], [0.022, 0.004], [0.012, 0.01], [0.006, 0.02], [0.004, 0.03], [0, 0.03]], L), OAKD, KW, 0.55, L / 2, 0.995, -0.0, XA);   // a cove under it

    // green rubber drip mats along it
    const mats = []; for (let s2 = 0.3, i = Math.round(Math.abs(x0 * 7 + z0 * 3)); s2 < L - 0.5; s2 += 1.0, i++) { bx2(0.6, 0.008, 0.2, s2 + 0.3, 1.084, depth * 0.55, 0x1a1a1a); mats.push([s2, s2 + 0.6]);
      const [rx, rz] = at(s2 + 0.3, depth * 0.55); barRunner(k, rx, 1.088, rz, ry + (side > 0 ? Math.PI : 0), RUNNER_BRANDS[i % RUNNER_BRANDS.length]); }      // (each a brand's: pubDress.js, read from the customers' side)
    barTopWear(k, { at, L, ry, y: 1.08, mats, rnd: seeded(x0, z0, 51) });      // (the varnish rubbed pale along the front, rings between the mats: pubDress.js)
    // foot rail on short posts with brackets
    // (the brass foot rail itself is drawn once the corners are known: drawRail, from rail[0] to rail[1] along the run)
    const rail = [0.03, L - 0.03], drawRail = () => { pS(rodX(0.022, rail[1] - rail[0], 14), 0xb8964a, KM, 0.75, (rail[0] + rail[1]) / 2, 0.14, -0.2, XA);
      for (const i of [0, 1]) if (balls[i]) pS(new THREE.SphereGeometry(0.026, 12, 8), 0xb8964a, KM, 0.8, rail[i], 0.14, -0.2);
      for (let s2 = 0.3; s2 < L; s2 += 0.9) if (s2 > rail[0] && s2 < rail[1]) pS(rodX(0.027, 0.03, 14), 0xa8863a, KM, 0.8, s2, 0.14, -0.2, XA); };   // a collar round the rail at each post       // ball ends (not where the rail goes on round a corner)
    for (let s2 = 0.3; s2 < L; s2 += 0.9) { pS(lathe([[0.03, 0], [0.03, 0.008], [0.014, 0.016], [0.012, 0.1], [0.016, 0.12]], 10), 0xa8863a, KM, 0.7, s2, 0, -0.2);   // posts on floor flanges
      const br = new THREE.TorusGeometry(0.09, 0.009, 6, 10, Math.PI / 2); br.rotateY(-Math.PI / 2); pS(br, 0xa8863a, KM, 0.7, s2, 0.05, -0.11); }   // the curved bracket back to the counter
    for (let s2 = 0; s2 <= L; s2 += 0.18) { const [x, z] = at(s2, depth / 2); blk(x - depth / 2, z - depth / 2, x + depth / 2, z + depth / 2, 1.1); k.colliders.push({ min: new THREE.Vector3(x - 0.15, 1.0, z - 0.15), max: new THREE.Vector3(x + 0.15, 1.08, z + 0.15) }); }      // (the top's at 1.08: food floated 4cm over it)
    const food = []; for (let s2 = 0.6; s2 < L - 0.3; s2 += 1.3) { const [x, z] = at(s2, 0.25); food.push({ i: k.spawns.length, s2 }); k.spawns.push(new THREE.Vector3(x, 1.2, z)); }
    // the UNDERBAR: the staff side of the counter fitted out like a real one (nothing loose, nothing floating): a dark
    // carcass with a stainless top, glass-door fridges with real bottles in, open bays with the beer kegs (their lines
    // running up into the counter), a sink with a mixer tap, an ice well, a speed rail of spirits and racks of glasses
    { const U0 = depth, UD = 0.42, uc = U0 + UD / 2, UT = 0.92, face = U0 + UD;
      const glass = fridgeGlass('bottom', 0.16), steel = 0xc8ccd2;      // (fingerprints along the bottom, where the handle is)
      bx2(L - 0.16, 0.06, UD, L / 2, 0.03, uc, 0x2e2018); bx2(L - 0.16, UT - 0.02, 0.03, L / 2, (UT - 0.02) / 2, U0 + 0.015, 0x2e2018);      // floor and back (bays are built one by one)
      pS(bev(L - 0.12, 0.03, UD + 0.01, 0.006), steel, KM, 0.7, L / 2, UT, uc, XA);                                     // the brushed steel top with a raised marine edge
      pS(bev(L - 0.12, 0.012, 0.012, 0.005), steel, KM, 0.75, L / 2, UT + 0.018, face - 0.004, XA);
      const door = (sc, w, hd) => { pS(bev(w, 0.72, 0.02, 0.006), 0x4a3020, KW, 0.35, sc, 0.45, face + 0.008, YA);          // a door: frame, raised panel with a bevel, a bar handle on stand-offs
        pS(bev(w - 0.1, 0.6, 0.012, 0.012, 2), 0x5a3a26, KW, 0.4, sc, 0.45, face + 0.02, YA); pS(bev(w - 0.16, 0.54, 0.006, 0.004), 0x4e3220, KW, 0.35, sc, 0.45, face + 0.026, YA);
        { const hs = sc + (Math.round(sc * 7) % 2 ? 1 : -1) * (w / 2 - 0.05); pS(new THREE.CylinderGeometry(0.006, 0.006, hd, 10), CHROMEC, KM, 0.9, hs, 0.4, face + 0.05); for (const e of [-1, 1]) pS(new THREE.CylinderGeometry(0.005, 0.005, 0.03, 8).rotateX(Math.PI / 2), CHROMEC, KM, 0.9, hs, 0.4 + e * (hd / 2 - 0.01), face + 0.032); } };
      bx2(L - 0.16, 0.08, 0.02, L / 2, 0.04, face + 0.005, 0x161616);
      for (let s2 = 0.08; s2 <= L - 0.08; s2 += 0.18) { const [x, z] = at(s2, uc); blk(x - UD / 2, z - UD / 2, x + UD / 2, z + UD / 2, 0.96); }
      const bays = Math.max(1, Math.floor((L - 0.2) / 0.62)), bw = (L - 0.2) / bays, KINDS = ['fridge', 'kegs', 'sink', 'fridge', 'cupboard', 'ice', 'kegs', 'fridge'];
      for (let i = 0; i < bays; i++) {
        const sc = 0.1 + (i + 0.5) * bw, kind = KINDS[(i + (L > 4 ? 0 : 3)) % KINDS.length], dw = bw - 0.06;
        bx2(0.03, UT - 0.062, UD, sc - bw / 2 + 0.015, (UT - 0.062) / 2 + 0.04, uc, 0x1a120c);                                   // the uprights between bays
        if (kind !== 'fridge' && kind !== 'kegs') bx2(bw - 0.03, UT - 0.08, UD - 0.02, sc, (UT - 0.08) / 2 + 0.05, uc, 0x2e2018);   // a solid cupboard
        if (kind === 'fridge') {
          bx2(dw, 0.62, 0.012, sc, 0.43, U0 + 0.04, 0xcfe6ff); bx2(dw, 0.02, UD - 0.04, sc, 0.76, uc, 0x0c0e10);           // the lit back of it, the top inside
          for (const y of [0.16, 0.45]) bx2(dw, 0.012, UD - 0.055, sc, y, uc + 0.0225, 0xd8e8f0);                        // shelves, from the lit back to the door (the last bottle of a row is right at the back)
          { const [fx, fz] = at(sc, face), rf = seeded(fx, fz, 21), theme = ['lager', 'ale', 'mixer'][Math.floor(rf() * 3)], mood = fridgeMood(rf);      // (each stocked its own way, pubDress.js: nothing taller than a beer bottle under these shelves)
            for (const y of [0.16, 0.45]) { const slots = []; for (let s3 = sc - dw / 2 + 0.05; s3 < sc + dw / 2 - 0.03; s3 += 0.072) { const [x, z] = at(s3, face - 0.06); slots.push([x, y + 0.006, z]); }
              stockShelf(underBottles, rf, theme, mood, slots, [-nx * 0.28, -nz * 0.28], Math.atan2(nx, nz)); } }
          const [gx, gz] = at(sc, face + 0.008); const gd = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.008, 0.64, 0.008), glass); gd.position.set(gx, 0.43, gz); gd.rotation.y = ry; gd.renderOrder = 3; scene.add(gd);
          for (const y of [0.11, 0.75]) pS(bev(dw - 0.006, 0.03, 0.02, 0.006), 0x111111, KP, 0.5, sc, y, face + 0.01, XA); for (const sd of [-1, 1]) pS(bev(0.02, 0.67, 0.02, 0.006), 0x111111, KP, 0.5, sc + sd * (dw / 2 - 0.013), 0.43, face + 0.01, YA);   // the door frame
          pS(rodX(0.007, 0.26, 10), CHROMEC, KM, 0.9, sc, 0.11, face + 0.05); for (const e of [-0.12, 0.12]) pS(new THREE.CylinderGeometry(0.005, 0.005, 0.03, 8).rotateX(Math.PI / 2), CHROMEC, KM, 0.9, sc + e, 0.11, face + 0.034);
        } else if (kind === 'kegs') {
          bx2(dw, 0.8, 0.012, sc, 0.42, U0 + 0.02, 0x181210);                                                             // open bay: dark inside
          for (const o of dw > 0.5 ? [-0.14, 0.14] : [0]) { const [x, z] = at(sc + o, uc + 0.02);      // a keg: chimes, rolling rings, the coupler, its beer line
            pS(lathe([[0.09, 0], [0.12, 0], [0.126, 0.015], [0.12, 0.03], [0.12, 0.1], [0.126, 0.11], [0.12, 0.12], [0.12, 0.42], [0.126, 0.43], [0.12, 0.44], [0.12, 0.54], [0.126, 0.56], [0.12, 0.575], [0.1, 0.575], [0.08, 0.545], [0, 0.54]], 20), 0xb8bcc2, KM, 0.7, sc + o, 0.035, uc + 0.02, YA);
            k.cyl(0.035, 0.035, 0.05, x, 0.6, z, 0x1f4fbf, 10); pS(bev(0.09, 0.015, 0.02, 0.006), 0x222222, KP, 0.4, sc + o + 0.04, 0.63, uc + 0.02);
            k.cyl(0.008, 0.008, 0.26, x, 0.77, z, 0x222222, 6); }
        } else if (kind === 'sink') {
          pS(bev(dw - 0.1, 0.012, UD - 0.12, 0.004), 0x7a8088, KM, 0.6, sc, UT + 0.012, uc); pS(bev(dw - 0.06, 0.006, UD - 0.08, 0.003), 0xb8bcc2, KM, 0.8, sc, UT + 0.017, uc);   // the basin with its rolled rim, a strainer
          pS(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 16), 0xd8dce0, KM, 0.9, sc, UT + 0.02, uc);
          pS(lathe([[0.025, 0], [0.025, 0.012], [0.012, 0.02], [0.011, 0.25], [0.014, 0.26]], 12), CHROMEC, KM, 0.9, sc, UT + 0.015, U0 + 0.06);   // the swan-neck tap and its lever
          { const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.05, 0.1), new THREE.Vector3(0, -0.04, 0.13)); pS(new THREE.TubeGeometry(cv, 10, 0.01, 8), CHROMEC, KM, 0.9, sc, UT + 0.27, U0 + 0.06); }
          pS(bev(0.012, 0.012, 0.09, 0.004), CHROMEC, KM, 0.9, sc + 0.03, UT + 0.2, U0 + 0.06, null, -0.4);
          door(sc, dw, 0.12);
        } else if (kind === 'ice') {
          const [x, z] = at(sc, uc); k.box(dw - 0.1, 0.02, UD - 0.12, x, UT + 0.02, z, 0xf4fbff, { rot: [0, ry, 0] }); for (let n = 0; n < 14; n++) { const [ix, iz] = at(sc - dw / 2 + 0.1 + (n % 7) * (dw - 0.2) / 6, uc - 0.06 + Math.floor(n / 7) * 0.12); k.box(0.03, 0.03, 0.03, ix, UT + 0.04, iz, 0xe8f6fa); }
          door(sc, dw, 0.12);
        } else door(sc, dw, 0.14);
      }
      // the speed rail (spirits, standing in a steel trough on the front, on the first stretch), glasses racked on the top
      const r0 = 0.2, r1 = Math.min(L - 0.2, 0.2 + Math.max(0.6, L * 0.3));
      { const so = face + 0.075, rc = (r0 + r1) / 2;                                                                       // (a steel trough: a floor, lips, ends, on two brackets)
        pS(bev(r1 - r0, 0.006, 0.084, 0.002), steel, KM, 0.7, rc, 0.597, so, XA);
        for (const e of [-1, 1]) { pS(bev(r1 - r0, 0.06, 0.004, 0.0015), steel, KM, 0.7, rc, 0.624, so + e * 0.04, XA); pS(bev(0.004, 0.06, 0.084, 0.0015), steel, KM, 0.7, rc + e * (r1 - r0) / 2, 0.624, so); }
        for (const e of [r0 + 0.12, r1 - 0.12]) pS(bev(0.025, 0.05, 0.018, 0.003), steel, KM, 0.7, e, 0.6, face + 0.027); }
      for (let s2 = r0 + 0.04; s2 < r1 - 0.03; s2 += 0.075) { const [x, z] = at(s2, face + 0.075); underBottles.push([x, 0.6, z, [0x6a1a1a, 0xd4a017, 0xe8e8e8, 0x2e5a2a, 0x8a4a1a, 0x1f3f8a][Math.floor(s2 * 13.3) % 6], { turn: Math.atan2(nx, nz) + (Math.floor(s2 * 29) % 5 - 2) * 0.25, label: [0xf0e8d0, 0x1a1a1a, 0xf4f4f4, 0xe8d8a8][Math.floor(s2 * 17) % 4], cap: [0xc9a24a, 0x1a1a1a, 0x7a1a24][Math.floor(s2 * 11) % 3] }]); }      // (labels to the bartender, more or less)
      for (let s2 = Math.max(r1 + 0.2, L * 0.55); s2 < L - 0.2; s2 += 0.09) for (const o of [uc - 0.09, uc + 0.09]) pS(PINT.clone().rotateX(Math.PI), 0xd8eef2, KG, 0.95, s2, UT + 0.163, o);   // (upside down, draining)
      { const s0 = Math.max(r1 + 0.15, L * 0.55) - 0.06, s1 = L - 0.15; if (s1 > s0) bx2(s1 - s0, 0.008, 0.36, (s0 + s1) / 2, UT + 0.019, uc, 0x1e5a32); }
    }
    return { x0, z0, ux, uz, nx, nz, L, ry, at, depth, rail, drawRail, food };
  };
  if (late()) await breath(); const bar1 = counter(695, 605 + 0.08 / S, 695, 845, 0.55, -1, [1, 0]);      // (starting at the top wall's face)
  if (late()) await breath(); const bar2 = counter(695, 845, 735, 965, 0.55, -1, [0, 0]);
  if (late()) await breath(); const bar3 = counter(735, 965, 795, 985, 0.55, -1, [0, 0]);
  if (late()) await breath(); const bar4 = counter(795, 985, 795, 1230, 0.36, -1, [0, 1]);
  // where two straight runs of the bar meet at an angle, the wedge between them (and the ends the underbar stops short
  // of) is filled: the oak carcass, the polished top, the staff-side cupboard and its steel worktop, all carried round
  // the corner so there's no gap to see into
  const joint = (A, B) => {
    const px = A.x0 + A.ux * A.L, pz = A.z0 + A.uz * A.L;
    const fill = (oA0, oA1, oB0, oB1, y0, y1, col, ext = 0.1, kind = KW, gloss = 0.4) => {
      // (the corner on each side: a chamfer between the two runs' edges, or where it's the inside of the turn, the one point
      // where those edges cross: the chamfer there folded the outline over itself and turned part of the piece inside out)
      const corner = (oA, oB) => { const ax = px + A.nx * oA, az = pz + A.nz * oA, bx = px + B.nx * oB, bz = pz + B.nz * oB, den = A.ux * B.uz - A.uz * B.ux;
        const t = Math.abs(den) < 1e-6 ? 0 : ((bx - ax) * B.uz - (bz - az) * B.ux) / den; return t < 0 ? [[ax + A.ux * t, az + A.uz * t]] : [[ax, az], [bx, bz]]; };
      const pts = [[px - A.ux * ext + A.nx * oA0, pz - A.uz * ext + A.nz * oA0], [px - A.ux * ext + A.nx * oA1, pz - A.uz * ext + A.nz * oA1], ...corner(oA1, oB1),
        [px + B.ux * ext + B.nx * oB1, pz + B.uz * ext + B.nz * oB1], [px + B.ux * ext + B.nx * oB0, pz + B.uz * ext + B.nz * oB0], ...corner(oA0, oB0).reverse()];
      const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false }); g.deleteAttribute('uv'); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); k.parts.push(sp(g, col, kind, [0, 0, 0], [0, 0, 0], { gloss, grain: YA })); };
    const UD = 0.42, UT = 0.92;
    fill(0.022, A.depth - 0.002, 0.022, B.depth - 0.002, 0.002, 1.025, OAK1, 0.02);                                                   // the oak carcass
    fill(-0.07, A.depth + 0.04, -0.07, B.depth + 0.04, 1.03, 1.08, TOPC, 0.04, KW, 0.75);                     // the top
    fill(A.depth, A.depth + UD - 0.004, B.depth, B.depth + UD - 0.004, 0, UT - 0.015, 0x2e2018, 0.098);          // the staff-side cupboard (a hair behind the bays' fronts it runs into: level with them, they flickered)
    fill(A.depth, A.depth + UD + 0.025, B.depth, B.depth + UD + 0.025, UT - 0.015, UT + 0.015, 0xc8ccd2, 0.08, KM, 0.75);   // its steel worktop
    fill(A.depth + UD - 0.005, A.depth + UD + 0.01, B.depth + UD - 0.005, B.depth + UD + 0.01, 0, 0.08, 0x161616, 0.1, KP, 0.3);   // the kick strip
    fill(-0.018, 0.012, -0.018, 0.012, 0, 0.105, OAKD, 0.03);                                                  // the plinth carried round
    // (2.31.175) the corner itself: the brass foot rail runs on to where the two runs' rails meet (their offset lines
    // cross at P + o (nA + nB) / (1 + nA.nB)), bent round there on a post
    const cor = (o) => { const d = 1 + A.nx * B.nx + A.nz * B.nz; return [px + o * (A.nx + B.nx) / d, pz + o * (A.nz + B.nz) / d]; };
    const bis = Math.atan2(-(A.uz + B.uz), A.ux + B.ux);      // (the turn of a part laid along the corner's mean direction)
    { const [cx, cz] = cor(-0.2); A.rail[1] = (cx - A.x0) * A.ux + (cz - A.z0) * A.uz; B.rail[0] = (cx - B.x0) * B.ux + (cz - B.z0) * B.uz;
      Pt(new THREE.SphereGeometry(0.0222, 14, 10), 0xb8964a, KM, 0.75, cx, 0.14, cz);
      Pt(lathe([[0.03, 0], [0.03, 0.008], [0.014, 0.016], [0.012, 0.1], [0.016, 0.12]], 10), 0xa8863a, KM, 0.7, cx, 0, cz); Pt(rodX(0.027, 0.03, 14).rotateY(bis), 0xa8863a, KM, 0.8, cx, 0.14, cz); }
    for (let o = A.depth; o <= A.depth + UD; o += 0.18) { const x = px + (A.nx + B.nx) * 0.5 * o, z = pz + (A.nz + B.nz) * 0.5 * o; blk(x - 0.15, z - 0.15, x + 0.15, z + 0.15, 0.96); }
  };
  if (late()) await breath(); joint(bar1, bar2); joint(bar2, bar3); joint(bar3, bar4); for (const b of [bar1, bar2, bar3, bar4]) b.drawRail();
  // (all the underbar's bottles, and the back-bar fridges' too: one instanced body, shoulder and neck each, standing upright)
  // (each bottle [x, y, z, glass, { turn, s, label, cap }]: turned in its row, a mixer shorter and slimmer, its own label
  // and cap colours; the labels a big one on the front, a little one on the back and one round the neck, so a bottle
  // turned in its row shows it: pubDress.js stocks the fridges)
  const drawBottles = (list) => { if (!list.length) return; const m4 = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
    const BT = (pts, seg, a0 = 0, da = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, yy]) => new THREE.Vector2(r, yy)), seg, a0, da);
    // (the three labels are one printed skin on the glass, not solids: one sheet, so nothing reads a strip of it as a block)
    const LBL = (() => { const m = mergeGeometries([BT([[0.0305, 0], [0.0305, 0.07]], 8, -1.1, 2.2), BT([[0.0305, 0.012], [0.0305, 0.052]], 4, Math.PI - 0.6, 1.2), BT([[0.0118, 0.17], [0.0118, 0.19]], 6, -0.9, 1.8)]);
      return turnedInto(m, () => { const g = new THREE.BufferGeometry();
      for (const n in m.attributes) g.setAttribute(n, m.attributes[n]); g.setIndex(m.index); return g; }); })();
    for (const [geo, y0, which] of [[BT([[0, 0], [0.026, 0], [0.03, 0.006], [0.03, 0.17], [0.027, 0.185], [0.015, 0.215], [0.011, 0.23], [0.011, 0.265], [0.013, 0.27], [0, 0.27]], 12), 0, 0],
      [LBL, 0.06, 1], [BT([[0.0135, 0], [0.0135, 0.02], [0, 0.022]], 10), 0.262, 2]]) {
      const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), list.length);
      list.forEach(([x, y, z, c, o = {}], i) => { const s = o.s || 1, w = s < 0.8 ? 0.84 : 1; q.setFromAxisAngle(UP, o.turn || 0); m4.compose(P3.set(x, y + y0 * s, z), q, S3.set(w, s, w)); im.setMatrixAt(i, m4);
        im.setColorAt(i, col.setHex(which === 0 ? c : which === 1 ? o.label ?? 0xf0e8d0 : o.cap ?? 0xc9a24a)); });
      im.instanceMatrix.needsUpdate = true; im.userData.static = true; scene.add(im); } };
  // the fonts: chrome T-bars with round blue and white badges, and a few hand pumps with clips
  // a T-bar font: a flanged base, a column with collars, the bar with ball ends, three taps (body, nozzle, a tall black
  // handle with a chrome ferrule), lit badges on the front, and a grilled drip tray under them
  const PC = (b, geo, col, kind, gloss, s2, y, o, grain = null) => { const [px, pz] = b.at(s2, o); k.parts.push(sp(geo, col, kind, [px, y, pz], [0, b.ry, 0], { gloss, grain })); };
  // a solid block on a counter (s2 along it, o out from its line): food knocks against it, and no food spot is put in it
  const solidOn = (b, s2, o, ha, hd, y0, y1) => { const P4 = [b.at(s2 - ha, o - hd), b.at(s2 + ha, o - hd), b.at(s2 - ha, o + hd), b.at(s2 + ha, o + hd)];
    k.colliders.push({ min: new THREE.Vector3(Math.min(...P4.map(q => q[0])), y0, Math.min(...P4.map(q => q[1]))), max: new THREE.Vector3(Math.max(...P4.map(q => q[0])), y1, Math.max(...P4.map(q => q[1]))) }); };
  const font = (b, s2, brands) => { const O = 0.3; solidOn(b, s2, O, 0.05, 0.05, 1.08, 1.47);
    PC(b, lathe([[0.05, 0], [0.05, 0.008], [0.04, 0.014], [0.03, 0.03], [0.024, 0.045], [0.026, 0.05]], 16), CHROMEC, KM, 0.85, s2, 1.08, O);
    PC(b, lathe([[0.022, 0], [0.022, 0.3], [0.026, 0.31], [0.026, 0.33], [0.022, 0.34]], 12), CHROMEC, KM, 0.85, s2, 1.12, O);
    PC(b, lathe([[0.026, 0], [0.028, 0.012], [0.026, 0.024]], 12), CHROMEC, KM, 0.85, s2, 1.2, O);
    PC(b, rodX(0.02, 0.26, 14), CHROMEC, KM, 0.85, s2, 1.44, O, XA);
    for (const e of [-0.13, 0.13]) PC(b, new THREE.SphereGeometry(0.021, 12, 8), CHROMEC, KM, 0.9, s2 + e, 1.44, O);
    for (const o of [-0.1, 0, 0.1]) { const c = 0x1a1a1a, [bx, bz] = b.at(s2 + o, O - 0.0315);
      PC(b, lathe([[0.006, 0], [0.012, 0.01], [0.013, 0.05], [0.017, 0.06], [0.017, 0.075]], 10), CHROMEC, KM, 0.85, s2 + o, 1.355, O + 0.01);   // tap body and nozzle
      PC(b, lathe([[0.012, 0], [0.012, 0.015], [0.009, 0.02], [0.011, 0.05], [0.015, 0.1], [0.012, 0.11], [0, 0.112]], 10), 0x141414, KP, 0.5, s2 + o, 1.462, O + 0.012);   // the handle
      PC(b, lathe([[0.012, 0], [0.013, 0.008], [0.012, 0.012]], 10), CHROMEC, KM, 0.9, s2 + o, 1.455, O + 0.012);
      const bd = new THREE.CylinderGeometry(0.035, 0.035, 0.012, 20); bd.rotateX(Math.PI / 2); PC(b, bd, c, KG, 0.8, s2 + o, 1.5, O - 0.025, ZA);   // the badge
      const rim = new THREE.TorusGeometry(0.035, 0.004, 6, 20); PC(b, rim, CHROMEC, KM, 0.9, s2 + o, 1.5, O - 0.032);
      fontBadge(k, [bx, 1.5, bz], Math.atan2(-b.nx, -b.nz), brands[Math.round(o * 10 + 1)]); }      // (the brand on it, lit: pubDress.js)
    PC(b, bev(0.36, 0.018, 0.13, 0.004), CHROMEC, KM, 0.75, s2, 1.089, O + 0.02, XA);                                    // the drip tray
    for (let g = -0.16; g <= 0.161; g += 0.02) PC(b, bev(0.006, 0.006, 0.11, 0.0015), 0x9aa0a6, KM, 0.7, s2 + g, 1.1, O + 0.02, ZA); };
  // a hand pump: a brass flange and collar, the pivot block, a long turned handle with its clip, the swan neck
  const pump = (b, s2, clip, brand) => { const O = 0.3; solidOn(b, s2, O, 0.045, 0.045, 1.08, 1.2);
    PC(b, lathe([[0.045, 0], [0.045, 0.01], [0.036, 0.018], [0.03, 0.04], [0.034, 0.05]], 16), 0xc9a24a, KM, 0.8, s2, 1.08, O);
    PC(b, bev(0.05, 0.05, 0.06, 0.008), 0xc9a24a, KM, 0.75, s2, 1.15, O);
    PC(b, lathe([[0.014, 0], [0.018, 0.03], [0.016, 0.12], [0.02, 0.2], [0.024, 0.3], [0.026, 0.33], [0.016, 0.35], [0.022, 0.37], [0, 0.39]], 12), 0x3a1a0c, KW, 0.6, s2, 1.17, O, YA);   // the handle
    PC(b, bev(0.072, 0.095, 0.01, 0.004), clip, KG, 0.6, s2, 1.37, O - 0.03, YA);                                       // the pump clip
    { const [cx, cz] = b.at(s2, O - 0.0355); pumpClipFace(k, [cx, 1.37, cz], Math.atan2(-b.nx, -b.nz), brand); }      // (its brewery's clip: pubDress.js)
    const sn = new THREE.TorusGeometry(0.05, 0.007, 6, 12, Math.PI); sn.rotateY(Math.PI / 2); PC(b, sn, CHROMEC, KM, 0.85, s2, 1.12, O + 0.06);   // the swan neck
    PC(b, lathe([[0.007, 0], [0.009, 0.02]], 8), CHROMEC, KM, 0.85, s2, 1.1, O + 0.11); };
  // what's on (real brands, the owner's call): lagers, a stout, ciders on the fonts; cask ales on the pumps
  if (late()) await breath(); [['guinness', 'carling', 'strongbow'], ['stella', 'peroni', 'madri'], ['coors', 'guinness', 'thatchers'], ['moretti', 'heineken', 'darkfruit']].forEach((br, i) => font(bar1, [0.9, 2.1, 3.6, 4.8][i], br));
  if (late()) await breath(); for (const [s2, c, br] of [[1.5, 0x0f2a5a, 'doombar'], [2.7, 0x13325e, 'gkipa'], [3.0, 0xa51e22, 'londonpride']]) pump(bar1, s2, c, br);
  if (late()) await breath(); [['carling', 'amstel', 'strongbow'], ['guinness', 'sanmiguel', 'johnsmiths'], ['coors', 'stella', 'thatchers']].forEach((br, i) => font(bar4, [0.8, 2.6, 4.4][i], br)); pump(bar4, 1.7, 0xeef4f8, 'ghostship');
  // the food spots along each bar, moved clear of the fonts and pumps (two were inside one)
  const clearTaps = (b, taps) => { const done = [];
    for (const f of b.food) { let best = f.s2, bd = Infinity;
      for (let s = 0.4; s <= b.L - 0.4; s += 0.05) if (taps.every(t => Math.abs(t - s) >= 0.32) && done.every(d => Math.abs(d - s) >= 0.6) && Math.abs(s - f.s2) < bd) { bd = Math.abs(s - f.s2); best = s; }
      done.push(best); const [x, z] = b.at(best, 0.25); k.spawns[f.i].set(x, 1.2, z); } };
  if (late()) await breath(); clearTaps(bar1, [0.9, 2.1, 3.6, 4.8, 1.5, 2.7, 3.0, 5.4]);      // (and the till)
  clearTaps(bar4, [0.8, 2.6, 4.4, 1.7]);
  { const b = bar1; solidOn(b, 5.4, 0.3, 0.19, 0.18, 1.08, 1.18); PC(b, bev(0.38, 0.1, 0.36, 0.01), 0x1c1c1c, KP, 0.4, 5.4, 1.13, 0.3); PC(b, bev(0.3, 0.012, 0.004, 0.002), 0x333333, KP, 0.3, 5.4, 1.15, 0.481);   // the cash drawer
    PC(b, lathe([[0.07, 0], [0.07, 0.01], [0.02, 0.02], [0.016, 0.12]], 14), 0x222222, KP, 0.4, 5.4, 1.18, 0.33);        // the stand
    const sc = bev(0.3, 0.21, 0.025, 0.008); PC(b, sc, 0x161616, KP, 0.6, 5.4, 1.38, 0.33); PC(b, new THREE.PlaneGeometry(0.27, 0.18).rotateY(Math.PI), 0x2a6ad8, KG, 0.9, 5.4, 1.38, 0.3435);   // the touchscreen
    PC(b, bev(0.12, 0.09, 0.14, 0.012), 0xe8e8e4, KP, 0.35, 5.25, 1.225, 0.38); PC(b, bev(0.07, 0.004, 0.03, 0.001), 0xffffff, KP, 0.1, 5.25, 1.27, 0.32); }      // the receipt printer
  // the floor at the bar: one smooth sweep of diagonal slate along the front (following the counter round its
  // bends, curving out to meet the walkway), and terracotta quarry tiles all through the space behind the bar
  { const flr = (pts, tex, scale, rot, order) => {
      const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))), 24); g.rotateX(Math.PI / 2);
      const uv = g.attributes.uv, pa = g.attributes.position, c = Math.cos(rot), s2 = Math.sin(rot);
      for (let i = 0; i < uv.count; i++) { const x = pa.getX(i), z = pa.getZ(i); uv.setXY(i, (x * c - z * s2) / scale, (x * s2 + z * c) / scale); }
      const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
      m.position.y = order === 30 ? 0.013 : 0.011; scene.add(m); };     // (well clear of the carpet and the staff room floor underneath, so they never flicker through)
    // the counter's customer face, as a smooth curve
    const path = new THREE.CatmullRomCurve3([[695, 605], [695, 800], [705, 880], [735, 955], [775, 982], [795, 1010], [795, 1245]].map(([x, z]) => new THREE.Vector3(X(x), 0, Z(z))), false, 'centripetal').getPoints(60);
    // the outer edge: 1.5m out from the counter, with a gentle wave, sweeping round at the ends
    const outer = path.map((p, i) => { const q = path[Math.min(path.length - 1, i + 1)], r = path[Math.max(0, i - 1)], dx = q.x - r.x, dz = q.z - r.z, L = Math.hypot(dx, dz) || 1;
      const w = 1.5 + 0.18 * Math.sin(i * 0.35); return [p.x - (dz / L) * w, p.z + (dx / L) * w]; });
    const front = path.map(p => [p.x, p.z]);
    // places to stand at the bar (customers' side, facing the counter): for free roam and the punters
    for (let i = 2; i < path.length - 2; i += 6) { const p = path[i], q = path[i + 1], r2 = path[i - 1], dx = q.x - r2.x, dz = q.z - r2.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      barSpots.push({ x: p.x + nx * 0.62, z: p.z + nz * 0.62, yaw: Math.atan2(-nx, -nz) }); }
    // (the walkway at the end of the bar is slate too)
    flr([...front.slice().reverse(), ...outer.map(([x, z]) => [x, z])], tileTex('#3e3c3a', '#383634', '#262422', 72), 0.9, Math.PI / 4, 30);
    flr([[X(795) - 1.6, Z(1245)], [X(895), Z(1245)], [X(895), Z(1305)], [X(735), Z(1305)], [X(735), Z(1290)]], tileTex('#3e3c3a', '#383634', '#262422', 72), 0.9, Math.PI / 4, 30);
    flr([...front, [X(895), Z(1245)], [X(895), Z(925)], [X(855), Z(925)], [X(855), Z(605)]], tileTex('#a8583a', '#9c5034', '#6e3422', 56), 0.45, 0, 31);
  }
  // stools along the bar (the AAA pass), never in a neat row: most tucked up to the foot rail, one pulled out (someone just got
  // off it), now and then a gap where one's been taken to a table; the same on every device (seeded by where it stands). None
  // where someone stands at the bar (the bar spots, above: room for them at the counter), and the squad's paths keep a little
  // margin round each (pad, as for the chairs: the full one shut the way along the bar)
  for (const [b, list] of [[bar1, [2.0, 2.72, 3.45, 4.2, 4.92, 5.62]], [bar4, [0.75, 1.5, 2.3, 3.05, 3.85, 4.6]]]) for (const s2 of list) {
    const r = seeded(b.x0 + s2, b.z0, 61), o = -(0.4 + (r() < 0.2 ? 0.24 : r() * 0.1)); if (r() < 0.12) continue;
    const [x, z] = b.at(s2 + (r() - 0.5) * 0.12, o); if (barSpots.some(p => Math.hypot(p.x - x, p.z - z) < 0.55)) continue;
    barStool(x, z); k.blockers[k.blockers.length - 1].pad = 0.2; }
  // the back bar: along the back wall (with the staff-room door in it) and the shallow run behind the long bit
  // the optics: real spirits (the owner's call), each [its glass with what's in it, the label, the foil, the neck label]: Smirnoff,
  // Gordon's, Bacardi, Captain Morgan, Jack Daniel's, Jägermeister, Bell's, Jameson, Malibu
  const OPT = [[0xdfe8ea, 0xc8102e, 0xc8102e, 0xf4f4f4], [0x2e6a3a, 0xf2e6b0, 0xc8102e, 0xf2e6b0], [0xe8eef0, 0xf4f4f4, 0x1a1a1a, 0xc8102e], [0x5a2a0a, 0xe8d8a8, 0x1a1a1a, 0xc8102e],
    [0x6a3410, 0x111111, 0x111111, 0xf4f4f4], [0x1a3a1a, 0xe87a1a, 0xe87a1a, 0xe87a1a], [0x9a5a1a, 0xe2c06a, 0xc9a24a, 0x7a1a24], [0x1f5a2a, 0xf0e8d0, 0xc9a24a, 0x1e6a32], [0xf4f4f4, 0xf4f4f4, 0x1a1a1a, 0xf2d21c]];
  const metro = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#c8ccc8'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = -1; c < 4; c++) { const x = c * 32 + (r % 2) * 16, y = r * 16; g.fillStyle = '#f6f7f4'; g.fillRect(x + 1, y + 1, 30, 14); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x + 2, y + 2, 26, 3); } });
  // the fit-out on the second back bar's top (at 0.92): cordials and mixers with speed pourers, a rack of clean glasses,
  // bar towels (folded, and one over the edge), the EPOS till with its cash drawer and printer, and a bottle bin
  const backBarKit = (W, z0) => { const TOP = 0.92;
    // cordials: shouldered bottles, a printed label, a chrome speed pourer each
    [0x7ac83a, 0xd32f2f, 0xff9800, 0xf4f0e0, 0x5d4037, 0xffd54a].forEach((c, i) => { const x = W - 0.14, z = z0 + 2.55 + i * 0.085;
      Pt(lathe([[0, 0], [0.029, 0], [0.032, 0.005], [0.032, 0.15], [0.028, 0.172], [0.014, 0.2], [0.012, 0.225], [0.013, 0.23], [0, 0.23]], 12), c, KG, 0.85, x, TOP, z);
      Pt(lathe([[0, 0], [0.0326, 0], [0.033, 0.004], [0.033, 0.076], [0.0326, 0.08], [0, 0.08]], 12), i % 2 ? 0xf4f0e0 : 0x1a1a1a, KP, 0.3, x, TOP + 0.04, z);
      Pt(lathe([[0, 0], [0.015, 0], [0.016, 0.004], [0.016, 0.02], [0.012, 0.024], [0, 0.026]], 10), 0x1a1a1a, KP, 0.5, x, TOP + 0.226, z);   // the pourer's collar
      Pt(new THREE.CylinderGeometry(0.003, 0.004, 0.07, 6), CHROMEC, KM, 0.9, x - 0.02, TOP + 0.27, z, [0, 0, 0.7]); });                  // its spout
    // a rack of clean glasses: a grey crate with slotted sides, pints upside down in it
    { const x = W - 0.33, z = z0 + 3.6, RW = 0.44;
      k.colliders.push({ min: new THREE.Vector3(x - RW / 2, TOP, z - RW / 2), max: new THREE.Vector3(x + RW / 2, TOP + 0.157, z + RW / 2) });      // (solid, so no food spot is put in among the glasses)
      Pt(bev(RW, 0.012, RW, 0.004), 0x3a3e42, KP, 0.4, x, TOP + 0.006, z);
      for (let g = -4; g <= 4; g++) { Pt(bev(RW, 0.01, 0.008, 0.002), 0x464a4e, KP, 0.4, x, TOP + 0.017, z + g * RW / 9); Pt(bev(0.008, 0.01, RW, 0.002), 0x464a4e, KP, 0.4, x + g * RW / 9, TOP + 0.017, z); }
      for (const s of [-1, 1]) { Pt(bev(RW, 0.1, 0.012, 0.004), 0x3a3e42, KP, 0.4, x, TOP + 0.062, z + s * (RW / 2 - 0.006), [0, 0, 0], XA); Pt(bev(0.012, 0.1, RW, 0.004), 0x3a3e42, KP, 0.4, x + s * (RW / 2 - 0.006), TOP + 0.062, z, [0, 0, 0], ZA);
        for (let h = -1; h <= 1; h++) { Pt(bev(0.08, 0.025, 0.014, 0.008), 0x1e2124, KP, 0.3, x + h * 0.13, TOP + 0.085, z + s * (RW / 2 - 0.006)); Pt(bev(0.014, 0.025, 0.08, 0.008), 0x1e2124, KP, 0.3, x + s * (RW / 2 - 0.006), TOP + 0.085, z + h * 0.13); } }   // hand holds
      for (let i = 0; i < 16; i++) Pt(PINT.clone().rotateX(Math.PI), 0xe4f2f6, KG, 0.95, x - 0.165 + (i % 4) * 0.11, TOP + 0.162, z - 0.165 + Math.floor(i / 4) * 0.11); }
    // bar towels: a folded stack by the sink, and one over the edge (a striped cotton, a fringe)
    { const x = W - 0.3, z = z0 + 0.01; for (let i = 0; i < 3; i++) { Pt(bev(0.2, 0.012, 0.12, 0.005), 0xf4f0e6, KF, 0.05, x, TOP + 0.006 + i * 0.012, z);
        for (const dx of [-0.06, 0.06]) Pt(bev(0.012, 0.0125, 0.121, 0.003), [0x2e6a9a, 0x7a1f24, 0x2e6a9a][i], KF, 0.05, x + dx, TOP + 0.006 + i * 0.012, z); } }
    { const z = z0 + 3.12, x = W - 0.6; Pt(bev(0.12, 0.004, 0.11, 0.002), 0xf4f0e6, KF, 0.05, x + 0.06, TOP + 0.002, z);
      Pt(new THREE.CylinderGeometry(0.023, 0.023, 0.11, 10, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2), 0xf4f0e6, KF, 0.05, x, 0.9, z);   // over the bullnose
      Pt(bev(0.004, 0.2, 0.11, 0.002), 0xf4f0e6, KF, 0.05, x - 0.024, 0.8, z);
      for (const y of [0.76, 0.84]) Pt(bev(0.0045, 0.012, 0.111, 0.001), 0x2e6a9a, KF, 0.05, x - 0.024, y, z);
      for (let i = 0; i < 9; i++) Pt(bev(0.002, 0.016, 0.004, 0.0008), 0xf4f0e6, KF, 0.05, x - 0.024, 0.692, z - 0.05 + i * 0.0125); }
    // the till: a cash drawer, the touch screen on a stand, a card reader, a receipt printer with a roll
    { const x = W - 0.33, z = z0 + 4.38;
      k.colliders.push({ min: new THREE.Vector3(x - 0.2, TOP, z - 0.2), max: new THREE.Vector3(x + 0.2, TOP + 0.1, z + 0.2) });      // (the till's drawer: solid)
      Pt(bev(0.4, 0.1, 0.4, 0.01, 2), 0x1e1e20, KP, 0.45, x, TOP + 0.05, z); Pt(bev(0.012, 0.07, 0.34, 0.004), 0x2a2a2c, KP, 0.45, x - 0.2, TOP + 0.05, z); Pt(bev(0.01, 0.012, 0.08, 0.004), 0x8a8a8a, KM, 0.6, x - 0.208, TOP + 0.05, z);   // the drawer, its front, the key
      Pt(lathe([[0, 0], [0.07, 0], [0.07, 0.01], [0.02, 0.02], [0.018, 0.14], [0, 0.14]], 14), 0x2a2a2c, KP, 0.5, x + 0.05, TOP + 0.1, z);   // the stand
      Pt(bev(0.03, 0.24, 0.34, 0.01, 2), 0x161616, KP, 0.6, x - 0.0, TOP + 0.33, z, [0, 0, 0.25]); Pt(new THREE.PlaneGeometry(0.31, 0.2).rotateY(-Math.PI / 2), 0x2a6ad8, KG, 0.9, x - 0.0185, TOP + 0.331, z, [0, 0, 0.25]);   // the screen
      Pt(bev(0.12, 0.09, 0.13, 0.012), 0xe8e8e4, KP, 0.35, x + 0.04, TOP + 0.045, z + 0.27); Pt(bev(0.03, 0.004, 0.07, 0.001), 0xffffff, KP, 0.1, x - 0.025, TOP + 0.09, z + 0.27);   // the printer, a receipt
      Pt(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 12).rotateX(Math.PI / 2), 0xf8f8f4, KP, 0.2, x + 0.05, TOP + 0.09, z + 0.27);
      Pt(bev(0.08, 0.02, 0.15, 0.01), 0x2a2a2c, KP, 0.5, x - 0.06, TOP + 0.032, z - 0.27, [0, 0, 0.3]); Pt(bev(0.002, 0.012, 0.05, 0.001), 0x7ac8ff, KG, 0.9, x - 0.075, TOP + 0.05, z - 0.27, [0, 0, 0.3]);   // the card reader
      Pt(bev(0.12, 0.012, 0.15, 0.006), 0x1e1e20, KP, 0.45, x - 0.06, TOP + 0.006, z - 0.27); }
    // a bottle bin on the floor: a ribbed blue drum on a rim, the lid with its hole, empties poking out (in the corner past
    // the end of the back bar, against the wall: in the aisle it shut the only way behind the bar and into the staff room)
    { const x = W - 0.3, z = z0 + 5.33;
      Pt(lathe([[0, 0], [0.13, 0], [0.135, 0.01], [0.14, 0.02], [0.155, 0.45], [0.16, 0.46], [0, 0.46]], 18), 0x1a4a8a, KP, 0.4, x, 0, z);
      for (const y of [0.1, 0.22, 0.34]) Pt(new THREE.TorusGeometry(0.147 + y * 0.03, 0.006, 4, 22).rotateX(Math.PI / 2), 0x16407a, KP, 0.4, x, y, z);
      Pt(lathe([[0.07, 0.03], [0.07, 0], [0.165, 0], [0.168, 0.012], [0.16, 0.03], [0.07, 0.03]], 22), 0x163c70, KP, 0.45, x, 0.46, z);
      Pt(lathe([[0, 0], [0.07, 0], [0.07, 0.005], [0, 0.005]], 16), 0x0a1424, KP, 0.2, x, 0.462, z);
      for (let i = 0; i < 5; i++) Pt(lathe([[0, 0], [0.013, 0], [0.012, 0.12], [0.014, 0.125], [0, 0.127]], 8), [0x1e5a24, 0x6a3a12, 0xdfeef2][i % 3], KG, 0.85, x - 0.035 + (i % 3) * 0.035, 0.36, z - 0.02 + Math.floor(i / 3) * 0.04, [0.15 * (i - 2), 0, 0.1 * (i - 2)]);
      blk(x - 0.17, z - 0.17, x + 0.17, z + 0.17, 0.5); }
  };
  // ---- THE BACK BAR (2.31.175, the remodel): along the back wall (at x = W, facing -x). An oak carcass on a recessed
  // plinth: glass-door bottle fridges (moulded frames, handles on stand-offs, hinges, a louvred kick grille, wire
  // shelves, a lit back with an LED strip, a temperature read-out), raised-and-fielded cupboard doors with brass knobs
  // between them, a polished top with a bullnose and a cove under it (cut round the sink and ice wells); white metro
  // tiles with chrome trims, an oak optics rail, the optics (bottles upside down in clips over clear measures, chrome
  // valves and push bars), cream panelling in moulded elliptical arches with keystones, a shelf of spirits on scrolled
  // brackets in each arch under a brass spotlight, brick piers with stone caps and bases
  const BOTTLE = [[0.0, 0], [0.03, 0], [0.035, 0.006], [0.035, 0.19], [0.032, 0.21], [0.02, 0.235], [0.0125, 0.25], [0.012, 0.3], [0.014, 0.305], [0.014, 0.31], [0.0, 0.31]];
  const bottle = (x, y, z, [col, lab, foil, neck], W) => {      // an optic: hung upside down, its neck in a clear measure; clipped to the wall
    const Pb = (g, c, kd, gl, yy, xx = 0) => k.parts.push(sp(g, c, kd, [x + xx, y - yy, z], [Math.PI, 0, 0], { gloss: gl, grain: YA }));
    Pb(lathe(BOTTLE, 12), col, KG, 0.9, 0);                                                                // the glass
    Pb(lathe([[0, 0], [0.0355, 0], [0.0358, 0.004], [0.0358, 0.071], [0.0355, 0.075], [0, 0.075]], 12), lab, KP, 0.25, 0.05);   // the label
    Pb(lathe([[0, 0], [0.0362, 0], [0.0362, 0.008], [0, 0.008]], 12), foil, KM, 0.6, 0.13);      // a foil band above it
    Pb(lathe([[0, 0], [0.0128, 0], [0.0133, 0.012], [0, 0.012]], 10), neck, KP, 0.4, 0.27);       // the neck label
    Pb(lathe([[0, 0], [0.016, 0.015], [0.022, 0.025], [0.022, 0.075], [0.026, 0.085], [0.026, 0.1], [0.012, 0.115], [0.012, 0.13], [0, 0.13]], 12), 0xe8f4f8, KG, 0.92, 0.31);   // the measure
    Pb(lathe([[0, 0], [0.024, 0], [0.027, 0.005], [0.027, 0.02], [0.024, 0.025], [0, 0.025]], 12), CHROMEC, KM, 0.85, 0.4);              // its chrome collar
    Pb(lathe([[0, 0], [0.008, 0], [0.008, 0.02], [0.005, 0.03], [0, 0.03]], 8), CHROMEC, KM, 0.85, 0.425);                              // the valve nozzle
    Pb(bev(0.05, 0.008, 0.022, 0.003), CHROMEC, KM, 0.8, 0.455, -0.012); Pb(bev(0.008, 0.04, 0.022, 0.003), CHROMEC, KM, 0.8, 0.44, -0.034);   // the push bar on its arm
    Pb(bev(W - 0.035 - x - 0.02, 0.02, 0.028, 0.004), CHROMEC, KM, 0.8, 0.4125, (W - 0.035 - x) / 2 + 0.01);                            // the bracket back to the rail
    Pb(new THREE.TorusGeometry(0.0365, 0.004, 5, 14).rotateX(Math.PI / 2), CHROMEC, KM, 0.8, 0.1);                                      // the clip round the bottle...
    Pb(bev(W - x - 0.036, 0.016, 0.02, 0.004), CHROMEC, KM, 0.8, 0.1, (W - x) / 2 + 0.018);                                            // ...on its strap to the wall
  };
  const solid = (x0, z0, x1, z1, y0, y1, block = true) => { k.colliders.push({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1) }); if (block) blk(x0, z0, x1, z1, y1); };
  const fieldG = (w, h, t, m) => { const g = new THREE.BoxGeometry(t, h, w, 1, 1, 1), q = g.attributes.position;      // a raised field (facing x): its faces shrunk in by m
    m = Math.min(m, (w - 0.01) / 2, (h - 0.01) / 2);      // (never past its own middle: on a narrow door that turned it inside out)
    for (let j = 0; j < q.count; j++) if (Math.abs(q.getX(j)) > t / 4) { q.setZ(j, q.getZ(j) - Math.sign(q.getZ(j)) * m); q.setY(j, q.getY(j) - Math.sign(q.getY(j)) * m); } g.computeVertexNormals(); return g; };
  const OAKB = 0x4a2c18, OAKB2 = 0x5a3820, TOPB = 0x6a4a2a, FBLK = 0x101214, STEELT = 0xd0d4da;
  const KNOB = () => lathe([[0, 0], [0.012, 0], [0.013, 0.005], [0.007, 0.011], [0.007, 0.014], [0.015, 0.022], [0.014, 0.03], [0, 0.032]], 10).rotateZ(Math.PI / 2);   // a turned knob pointing -x
  // a raised-and-fielded oak door on a front at x (facing -x), its knob on the side away from `hinge`
  const fieldDoor = (x, zc, w, h, yc, hinge = -1) => {
    const fr = rectPath(-w / 2, -h / 2, w / 2, h / 2); fr.holes.push(rectPath(-w / 2 + 0.055, -h / 2 + 0.055, w / 2 - 0.055, h / 2 - 0.055, THREE.Path));
    slabShape(fr, 0.022, 0.005, OAKB2, KW, 0.45, x, yc, zc, -1, 0);                                              // stiles and rails, a rounded edge all round
    Pt(bev(0.012, h - 0.1, w - 0.1, 0.003), OAKB, KW, 0.4, x - 0.006, yc, zc, [0, 0, 0], YA);                   // the flat round the field
    Pt(fieldG(w - 0.15, h - 0.15, 0.024, 0.03), 0x5e3a1e, KW, 0.45, x - 0.01, yc, zc, [0, 0, 0], YA);           // the raised field
    for (const s of [-1, 1]) { Pt(rodZ(0.005, w - 0.11, 6), OAKB2, KW, 0.5, x - 0.02, yc + s * (h / 2 - 0.055), zc, [0, 0, 0], ZA); Pt(new THREE.CylinderGeometry(0.005, 0.005, h - 0.11, 6), OAKB2, KW, 0.5, x - 0.02, yc, zc + s * (w / 2 - 0.055)); }   // the ovolo round it
    Pt(KNOB(), 0xc9a24a, KM, 0.8, x - 0.022, yc + h * 0.3, zc - hinge * (w / 2 - 0.05));
    for (const s of [-1, 1]) Pt(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 8), 0xc9a24a, KM, 0.75, x - 0.022, yc + s * (h / 2 - 0.1), zc + hinge * (w / 2 - 0.006));   // knuckles of the hinges
  };
  const fglass = fridgeGlass('right', 0.14);      // (a sheen, fingerprints by the handle, a mist along the bottom: pubDress.js)
  let fridgeN = 0;      // (the fridges in a row, each stocked with something else)
  // a bottle fridge, its door at x0 = W - 0.6 (facing -x), centred on zc, 0.62 wide, standing on the plinth (0.1 to 0.86)
  const bottleFridge = (W, zc) => {
    const x0 = W - 0.6, Y0 = 0.1, Y1 = 0.86, yc = (Y0 + Y1) / 2, D = 0.56, xc = W - 0.04 - D / 2;
    const rf = seeded(W, zc, 23), theme = FRIDGE_THEMES[fridgeN++ % FRIDGE_THEMES.length], mood = fridgeMood(rf);
    for (const y of [Y0 + 0.01, Y1 - 0.01]) Pt(bev(D, 0.02, 0.62, 0.004), FBLK, KP, 0.4, xc, y, zc, [0, 0, 0], ZA);                 // the cabinet: floor and roof
    for (const s of [-1, 1]) Pt(bev(D, Y1 - Y0, 0.02, 0.004), FBLK, KP, 0.4, xc, yc, zc + s * 0.3, [0, 0, 0], YA);                 // its sides
    Pt(bev(0.012, Y1 - Y0 - 0.04, 0.58, 0.003), 0xcfe6ff, KG, 0.6, W - 0.046, yc, zc);                                                // the lit back
    Pt(bev(0.012, 0.006, 0.5, 0.002), 0xf4fbff, KG, 0.9, x0 + 0.05, Y1 - 0.023, zc, [0, 0, 0], ZA);                                    // the LED strip under the roof
    for (const y of [0.124, 0.47]) { Pt(bev(D - 0.03, 0.006, 0.58, 0.002), 0xd8e8f0, KM, 0.6, xc, y - 0.003, zc, [0, 0, 0], XA);     // wire shelves: the deck...
      Pt(rodZ(0.004, 0.58, 6), 0xe8f0f4, KM, 0.8, x0 + 0.035, y + 0.004, zc, [0, 0, 0], ZA);                                             // ...a lip along the front...
      for (let dz = -0.25; dz <= 0.251; dz += 0.05) Pt(rodX(0.002, D - 0.06, 4), 0xc8d4dc, KM, 0.7, xc, y + 0.001, zc + dz, [0, 0, 0], XA);   // ...and its wires
      const slots = []; for (let dz = -0.22; dz <= 0.23; dz += 0.074) slots.push([x0 + 0.1, y + 0.003, zc + dz]);
      stockShelf(underBottles, rf, theme, mood, slots, [0.34, 0], -Math.PI / 2); }
    // the door: a moulded frame round the glass, the gasket, a bar handle on stand-offs, hinges; a read-out on the top rail
    { const fr = rectPath(-0.31, -(Y1 - Y0) / 2, 0.31, (Y1 - Y0) / 2); fr.holes.push(rectPath(-0.25, -(Y1 - Y0) / 2 + 0.07, 0.25, (Y1 - Y0) / 2 - 0.07, THREE.Path));
      slabShape(fr, 0.03, 0.008, 0x16181a, KP, 0.55, x0, yc, zc, -1, 0); }
    const gd = new THREE.Mesh(new THREE.PlaneGeometry(0.52, Y1 - Y0 - 0.12), fglass); gd.position.set(x0 - 0.014, yc, zc); gd.rotation.y = -Math.PI / 2; gd.renderOrder = 3; scene.add(gd);
    for (const s of [-1, 1]) Pt(bev(0.006, Y1 - Y0 - 0.13, 0.012, 0.002), 0x2a2c2e, KP, 0.3, x0 - 0.026, yc, zc + s * 0.255);          // the gasket's edges
    Pt(new THREE.CylinderGeometry(0.009, 0.009, 0.4, 10), CHROMEC, KM, 0.9, x0 - 0.062, yc + 0.02, zc + 0.27);                          // the bar handle
    for (const e of [-0.17, 0.21]) { Pt(rodX(0.006, 0.034, 8), CHROMEC, KM, 0.9, x0 - 0.045, yc + e, zc + 0.27); Pt(new THREE.SphereGeometry(0.0095, 8, 6), CHROMEC, KM, 0.9, x0 - 0.062, yc + e, zc + 0.27); }
    for (const y of [Y0 + 0.08, Y1 - 0.08]) Pt(bev(0.016, 0.05, 0.016, 0.004), 0x9aa0a6, KM, 0.7, x0 - 0.012, y, zc - 0.312);           // hinges
    Pt(bev(0.006, 0.022, 0.07, 0.002), 0x0a0a0a, KP, 0.5, x0 - 0.032, Y1 - 0.035, zc - 0.17); Pt(bev(0.002, 0.012, 0.04, 0.001), 0x39d0ff, KG, 0.95, x0 - 0.036, Y1 - 0.035, zc - 0.17);   // the read-out
    // the kick: a louvred grille on the plinth
    Pt(bev(0.02, 0.1, 0.62, 0.003), 0x161616, KP, 0.3, x0 + 0.01, 0.05, zc, [0, 0, 0], ZA);
    for (let i = 0; i < 5; i++) Pt(bev(0.012, 0.006, 0.56, 0.002), 0x2a2a2a, KP, 0.35, x0 - 0.004, 0.022 + i * 0.015, zc, [0, 0, 0.35], ZA);
  };
  // a steel well let into the top (a sink of two bowls, or the ice well): a drop-in rim, bowls, wastes, the mixer tap
  const well = (W, a, b, kind) => {
    const x0 = W - 0.6, x1 = W - 0.04, dep = kind === 'ice' ? 0.24 : 0.2, top = 0.92, y0 = top - dep, n = kind === 'sink' ? 2 : 1;
    const bx0 = x0 + 0.06, bx1 = x1 - 0.1, bw = (b - a - 0.06 - (n - 1) * 0.04) / n, bx = (bx0 + bx1) / 2, BW = bx1 - bx0;
    for (const [px0, px1, pz0, pz1] of [[x0, bx0, a, b], [bx1, W, a, b], [bx0, bx1, a, a + 0.03], [bx0, bx1, b - 0.03, b], ...(n > 1 ? [[bx0, bx1, a + 0.03 + bw, a + 0.07 + bw]] : [])])
      Pt(bev(px1 - px0, 0.014, pz1 - pz0, 0.004), STEELT, KM, 0.75, (px0 + px1) / 2, top - 0.005, (pz0 + pz1) / 2, [0, 0, 0], XA);      // the rim
    Pt(bev(0.016, 0.016, b - a, 0.006), STEELT, KM, 0.8, x0 - 0.004, top - 0.008, (a + b) / 2, [0, 0, 0], ZA);                           // its rolled front edge
    { const nd = Math.max(1, Math.round((b - a) / 0.55)), dw = (b - a) / nd; for (let i = 0; i < nd; i++) fieldDoor(W - 0.58, a + (i + 0.5) * dw, dw - 0.008, 0.7, 0.48, i % 2 ? 1 : -1); }   // the cupboard under it
    for (let i = 0; i < n; i++) { const cz = a + 0.03 + i * (bw + 0.04) + bw / 2;
      Pt(bev(BW, 0.008, bw, 0.003), 0xb8bcc2, KM, 0.65, bx, y0 + 0.004, cz, [0, 0, 0], XA);                                              // the bowl: its floor...
      for (const s of [-1, 1]) { Pt(bev(0.006, dep - 0.012, bw, 0.002), 0xc0c4ca, KM, 0.65, bx + s * (BW / 2 - 0.003), y0 + (dep - 0.012) / 2, cz, [0, 0, 0], YA);   // ...and four sides
        Pt(bev(BW, dep - 0.012, 0.006, 0.002), 0xc0c4ca, KM, 0.65, bx, y0 + (dep - 0.012) / 2, cz + s * (bw / 2 - 0.003), [0, 0, 0], YA); }
      if (kind === 'sink') { Pt(lathe([[0, 0], [0.03, 0], [0.032, 0.004], [0.02, 0.006], [0, 0.006]], 14), 0xd8dce0, KM, 0.85, bx, y0 + 0.008, cz);   // the waste and its strainer
        for (let g = -1; g <= 1; g++) Pt(bev(0.026, 0.002, 0.003, 0.001), 0x6a7078, KM, 0.5, bx, y0 + 0.0145, cz + g * 0.008); }
      else { Pt(bev(BW - 0.014, 0.16, bw - 0.014, 0.02, 2), 0xeaf6fb, KG, 0.9, bx, y0 + 0.088, cz);                                       // the ice...
        for (let j = 0; j < 22; j++) { const u = ((j * 37) % 11) / 11 - 0.5, w2 = ((j * 53) % 13) / 13 - 0.5; Pt(bev(0.032, 0.03, 0.032, 0.006), 0xf2fbfe, KG, 0.95, bx + u * (BW - 0.06), y0 + 0.175, cz + w2 * (bw - 0.06), [j, j * 2, j * 3]); }   // ...cubes on top
        Pt(lathe([[0, 0], [0.035, 0], [0.04, 0.05], [0.04, 0.09], [0, 0.09]], 12).rotateZ(Math.PI / 2 - 0.3), 0xd8dce0, KM, 0.85, bx + 0.02, y0 + 0.2, cz - 0.05);   // the scoop
        Pt(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 8).rotateZ(Math.PI / 2 - 0.3), 0x111111, KP, 0.4, bx - 0.075, y0 + 0.225, cz - 0.05); }
      Pt(bev(0.54, y0 - 0.1, bw + 0.02, 0.006), OAKB, KW, 0.3, W - 0.31, 0.1 + (y0 - 0.1) / 2, cz, [0, 0, 0], YA); }                       // the carcass under the bowl
    if (kind === 'sink') { const tz = (a + b) / 2, tx = x1 + 0.0;                                                                        // a mixer tap on the back rim
      Pt(lathe([[0, 0], [0.026, 0], [0.026, 0.008], [0.016, 0.016], [0.015, 0.06], [0.017, 0.07], [0, 0.07]], 14), CHROMEC, KM, 0.9, tx, top + 0.002, tz);
      const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.26, 0), new THREE.Vector3(-0.2, 0.2, 0)); Pt(new THREE.TubeGeometry(cv, 12, 0.011, 8), CHROMEC, KM, 0.9, tx, top + 0.06, tz);   // the swan neck
      Pt(lathe([[0, 0], [0.011, 0], [0.013, 0.02], [0, 0.022]], 8).rotateX(Math.PI), CHROMEC, KM, 0.9, tx - 0.2, top + 0.262, tz);
      Pt(rodX(0.007, 0.1, 8), CHROMEC, KM, 0.9, tx - 0.04, top + 0.06, tz + 0.025, [0, 0.4, 0.3]); }                                      // the lever
  };
  // the built-in glass washer in the carcass front (steel door with a window, a display, a handle on stand-offs)
  const washerFront = (W, a, b) => { const x0 = W - 0.6, zc = (a + b) / 2, w = b - a;
    for (const y of [0.11, 0.85]) Pt(bev(0.56, 0.02, w, 0.004), 0x6a7078, KM, 0.6, W - 0.32, y, zc, [0, 0, 0], ZA);                    // the machine: its top and floor...
    for (const s of [-1, 1]) Pt(bev(0.56, 0.86, 0.02, 0.004), 0x6a7078, KM, 0.6, W - 0.32, 0.43, zc + s * (w / 2 - 0.01), [0, 0, 0], YA);   // ...sides (on the floor)...
    Pt(bev(0.02, 0.72, w - 0.04, 0.004), 0x3a4048, KM, 0.5, W - 0.05, 0.48, zc);                                                        // ...and back
    Pt(bev(0.02, 0.62, w - 0.04, 0.008, 2), 0x9aa0a6, KM, 0.65, x0 - 0.01, 0.42, zc, [0, 0, 0], YA); Pt(bev(0.01, 0.3, w - 0.16, 0.008, 2), 0x1c2a36, KG, 0.95, x0 - 0.022, 0.46, zc);   // the door, its window
    for (let i = 0; i < 4; i++) Pt(PINT.clone().rotateX(Math.PI), 0xdfeef4, KG, 0.95, x0 + 0.1, 0.5, zc - 0.15 + i * 0.1);                 // racked glasses behind it
    Pt(bev(0.3, 0.012, w - 0.04, 0.003), 0x8a9098, KM, 0.6, x0 + 0.16, 0.354, zc);
    Pt(bev(0.02, 0.09, w - 0.04, 0.006), 0x7a8088, KM, 0.6, x0 - 0.01, 0.79, zc, [0, 0, 0], ZA);                                         // the control strip
    Pt(bev(0.01, 0.05, 0.14, 0.004), 0x111111, KP, 0.5, x0 - 0.024, 0.79, zc - 0.15); Pt(bev(0.003, 0.025, 0.1, 0.001), 0x39ff14, KG, 0.9, x0 - 0.03, 0.79, zc - 0.15);
    for (const [bz, bc] of [[0.02, 0x2e9a3a], [0.08, 0xd32f2f]]) Pt(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 12).rotateZ(Math.PI / 2), bc, KP, 0.6, x0 - 0.024, 0.79, zc + bz);
    Pt(rodZ(0.009, w - 0.2, 10), CHROMEC, KM, 0.9, x0 - 0.052, 0.66, zc); for (const e of [-1, 1]) Pt(rodX(0.006, 0.032, 8), CHROMEC, KM, 0.9, x0 - 0.034, 0.66, zc + e * (w / 2 - 0.12));   // the handle
    Pt(bev(0.02, 0.1, w, 0.003), 0x161616, KP, 0.3, x0 + 0.01, 0.05, zc, [0, 0, 0], ZA); };
  const backBar = (W, za, zb, { skip = [], wells = [], washer = null, tileEnd = 0, clear = [] } = {}) => {      // along z against a wall at x = W, facing -x
    const zc = (za + zb) / 2, len = zb - za;
    solid(W - 0.62, za, W, zb, 0, 0.92);
    // the fridges, and the spans between them (cupboards, the washer, the carcass under the wells)
    const fr = []; for (let z = za + 0.05; z < zb - 0.6; z += 0.66) if (!skip.some(([a, b]) => z + 0.62 > a && z < b)) fr.push([z, z + 0.62]);
    for (const [a] of fr) bottleFridge(W, a + 0.31);
    const free = []; { let z = za; for (const [a, b] of [...fr, [zb, zb]]) { if (a - z > 0.005) free.push([z, a]); z = b; } }
    const busy = [...wells.map(([a, b]) => [a, b]), ...(washer ? [washer] : [])].sort((p, q) => p[0] - q[0]);
    for (const [a, b] of free) {
      const parts = []; { let z = a; for (const [c, d] of busy.filter(([c, d]) => d > a && c < b)) { if (c - z > 0.005) parts.push([z, c]); z = Math.max(z, d); } if (b - z > 0.005) parts.push([z, b]); }
      for (const [c, d] of parts) { const w = d - c;
        Pt(bev(0.56, 0.76, w, 0.006), OAKB, KW, 0.35, W - 0.3, 0.48, (c + d) / 2, [0, 0, 0], YA);                                       // the carcass
        if (w < 0.2) continue;
        const nd = Math.max(1, Math.round(w / 0.55)), dw = w / nd;
        for (let i = 0; i < nd; i++) fieldDoor(W - 0.58, c + (i + 0.5) * dw, dw - 0.008, 0.7, 0.48, i % 2 ? 1 : -1); }
      Pt(bev(0.03, 0.1, b - a, 0.004), 0x161616, KP, 0.3, W - 0.575, 0.05, (a + b) / 2, [0, 0, 0], ZA); }                               // the plinth, set back
    for (const [a, b, kind] of wells) well(W, a, b, kind);
    if (washer) washerFront(W, washer[0], washer[1]);
    // the top, cut round the wells: polished, a bullnose, a carcass rail and a cove under it, end panels
    { let z = za; for (const [c, d] of [...wells.map(([c, d]) => [c, d]), [zb, zb]]) { if (c - z > 0.005) Pt(bev(0.6, 0.04, c - z, 0.008, 2), TOPB, KW, 0.65, W - 0.3, 0.901, (z + c) / 2, [0, 0, 0], ZA); z = d; } }
    { let z = za; for (const [c, d] of [...wells.map(([c, d]) => [c, d]), [zb, zb]]) { if (c - z > 0.005) Pt(rodZ(0.02, c - z, 14), TOPB, KW, 0.7, W - 0.6, 0.9, (z + c) / 2, [0, 0, 0], ZA); z = d; } }
    Pt(bev(0.02, 0.02, len, 0.004), OAKB2, KW, 0.45, W - 0.59, 0.87, zc, [0, 0, 0], ZA);
    runSeg(W - 0.6, za, W - 0.6, zb, -1, 0, 0.86, [[0, 0], [0.016, 0], [0.016, 0.003], [0.009, 0.008], [0.004, 0.015], [0.003, 0.02], [0, 0.02]], OAKB2, KW, 0.5);
    for (const z of [za, zb]) Pt(bev(0.6, 0.86, 0.02, 0.006), OAKB2, KW, 0.4, W - 0.3, 0.43, z + (z === za ? 0.01 : -0.01), [0, 0, 0], YA);
    for (let z = za + 0.2; z < zb - 0.1; z += 0.5) if (!wells.some(([a, b]) => z > a - 0.05 && z < b + 0.05) && !clear.some(([a, b]) => z > a - 0.1 && z < b + 0.1)) k.spawns.push(new THREE.Vector3(W - 0.3, 0.98, z));      // (clear: where the kit on the top stands)
    // the tiles: white metro, chrome quadrant trims along the top and down the ends
    k.texBox(0.02, 0.58, len + tileEnd, W - 0.01, 1.21, zc + tileEnd / 2, metro, { tile: 0.3 });
    Pt(rodZ(0.008, len + 0.016 + tileEnd, 8), CHROMEC, KM, 0.85, W - 0.02, 1.5, zc + tileEnd / 2, [0, 0, 0], ZA);
    for (const z of [za, zb + tileEnd]) Pt(new THREE.CylinderGeometry(0.008, 0.008, 0.58, 8), CHROMEC, KM, 0.85, W - 0.02, 1.21, z);
    // the optics rail: oak, moulded, on the wall at the measures; the optics along it (none in front of the piers)
    const bays = Math.max(1, Math.round(len / 1.3)), bw = len / bays, piers = [], brackets = []; for (let b = 1; b < bays; b++) piers.push(za + b * bw);
    for (let b = 0; b < bays; b++) for (const e of [-1, 1]) brackets.push(za + (b + 0.5) * bw + e * ((bw - 0.3) / 2 - 0.12));
    Pt(bev(0.03, 0.07, len, 0.008, 2), 0x4a2c18, KW, 0.5, W - 0.035, 1.545, zc, [0, 0, 0], ZA);
    for (const y of [1.512, 1.578]) Pt(rodZ(0.008, len, 8), 0x5a3820, KW, 0.55, W - 0.05, y, zc, [0, 0, 0], ZA);
    for (let z = za + 0.08, i = 0; z < zb - 0.05; z += 0.13, i++) if (!piers.some(pz => Math.abs(z - pz) < 0.2) && !brackets.some(bz => Math.abs(z - bz) < 0.05)) bottle(W - 0.09, 1.975, z, OPT[i % OPT.length], W);
    // cream arched panelling above, a shelf of bottles in each arch, a spotlight, brick piers between
    for (let b = 0; b < bays; b++) {
      const z0 = za + b * bw, z1 = z0 + bw, mz = (z0 + z1) / 2, pw = bw - 0.3, rx = pw / 2, ys = 2.3, rise = 0.22;
      k.texBox(0.03, 0.6, pw, W - 0.015, 2.25, mz, TNG, { tile: 0.4 });
      { const s = new THREE.Shape(); s.moveTo(-rx, 2.02); s.lineTo(-rx, ys); s.absellipse(0, ys, rx, rise, Math.PI, 0, true); s.lineTo(rx, 2.02); s.lineTo(rx - 0.05, 2.02); s.lineTo(rx - 0.05, ys);
        s.absellipse(0, ys, rx - 0.05, rise - 0.04, 0, Math.PI, false); s.lineTo(-rx + 0.05, 2.02); s.lineTo(-rx, 2.02);
        slabShape(s, 0.022, 0.006, 0xf4efe2, KP, 0.4, W - 0.03, 0, mz, -1, 0); }                                                         // the moulded arch
      Pt(bev(0.03, 0.075, 0.06, 0.006), 0xece4d0, KP, 0.4, W - 0.06, ys + rise - 0.02, mz);                                               // its keystone
      Pt(bev(0.2, 0.03, pw - 0.1, 0.006, 2), 0xf4efe2, KP, 0.4, W - 0.13, 2.0, mz, [0, 0, 0], ZA); solid(W - 0.23, mz - pw / 2 + 0.05, W - 0.03, mz + pw / 2 - 0.05, 1.985, 2.015, false);   // the shelf...
      Pt(rodZ(0.015, pw - 0.1, 10), 0xf4efe2, KP, 0.45, W - 0.23, 2.0, mz, [0, 0, 0], ZA);                                                 // ...its rounded edge
      for (const e of [-1, 1]) { const cs = new THREE.Shape(); cs.moveTo(0, 0); cs.lineTo(0.16, 0); cs.quadraticCurveTo(0.15, -0.05, 0.08, -0.07); cs.quadraticCurveTo(0.02, -0.09, 0, -0.15); cs.lineTo(0, 0);
        const g = new THREE.ExtrudeGeometry(cs, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 5 }); g.deleteAttribute('uv'); g.translate(-0.16, 0, -0.012);
        Pt(g, 0xece4d0, KP, 0.4, W - 0.03, 1.985, mz + e * (pw / 2 - 0.12)); }                                                            // scrolled brackets under it
      for (let z = z0 + 0.25, i = b; z < z1 - 0.2; z += 0.11, i++) dorm.add('spirit', W - 0.1, 2.015 + 0.12, z, Math.PI / 2, (i * 5 + b) % 6, 0, 0, { r: 0.08, surf: 2.015 });   // (bottles you can take down)
      // the spotlight: a turned backplate, an arm, a brass shade with a lens, lighting the shelf
      Pt(lathe([[0.026, 0], [0.026, 0.006], [0.016, 0.012], [0.008, 0.014], [0, 0.014]], 12).rotateZ(Math.PI / 2), 0xc9a24a, KM, 0.75, W - 0.03, ys + 0.1, mz);
      Pt(rodX(0.005, 0.07, 6), 0xc9a24a, KM, 0.75, W - 0.075, ys + 0.1, mz);
      Pt(lathe([[0, 0], [0.026, 0], [0.03, 0.006], [0.026, 0.012], [0.016, 0.05], [0.012, 0.06], [0, 0.062]], 12), 0xb8923a, KM, 0.7, W - 0.11, ys + 0.04, mz, [0, 0, -0.5]);
      Pt(new THREE.CylinderGeometry(0.024, 0.024, 0.003, 12), 0xfff2d0, KG, 0.95, W - 0.111, ys + 0.039, mz, [0, 0, -0.5]);
      k.lamp(W - 0.115, ys + 0.03, mz, 0xffe0b0, 0.05);
      if (b > 0) { k.texBox(0.06, 0.93, 0.3, W - 0.03, 2.075, z0, BRICK, { tile: 0.6 });                                                // the pier...
        Pt(bev(0.075, 0.04, 0.33, 0.006), 0xd8d0c0, KS, 0.25, W - 0.0375, 1.59, z0, [0, 0, 0], ZA);                                         // ...its stone base
        Pt(bev(0.085, 0.03, 0.345, 0.006), 0xd8d0c0, KS, 0.25, W - 0.0425, 2.555, z0, [0, 0, 0], ZA); Pt(bev(0.072, 0.025, 0.32, 0.004), 0xcfc6b4, KS, 0.25, W - 0.036, 2.5275, z0, [0, 0, 0], ZA); }   // ...and moulded cap
    }
  };
  if (late()) await breath(); backBar(X(855) - 0.08, Z(605) + 0.625, Z(920), { skip: [[Z(600), Z(640)]], tileEnd: 0.04 });                                 // one long back bar (the staff room's way in is from the far end)
  // the second, behind the long run, fitted out like a real bar: a double sink with a mixer tap and the glass washer
  // built in under the top, an ice well, mixers and cordials, a rack of clean glasses, bar towels, the till, a bottle bin
  { const W = X(895) - 0.08, z0 = Z(1015);
    if (late()) await breath(); backBar(W, Z(1012), Z(1228), { skip: [[z0, z0 + 1.95]], wells: [[z0 + 0.08, z0 + 0.64, 'sink'], [z0 + 1.38, z0 + 1.9, 'ice']], washer: [z0 + 0.68, z0 + 1.34], clear: [[z0 + 3.38, z0 + 3.82], [z0 + 4.04, z0 + 4.72]] });      // (the glass rack, the till)
    if (late()) await breath(); backBarKit(W, z0);
    k.spawns.push(new THREE.Vector3(W - 0.3, 0.98, z0 + 2.9));
  }
  // the working side of the counter: a speed rail of spirits, shakers, a garnish tray (lemons, limes), a stack of trays,
  // boxes of crisps and nuts, a glass-washer basket, bar blades, a radio, a pint glass tower, under-counter fridges
  // ---- the GLASS WASHER, in the back room: a stainless worktop against the wall with the washer built in under it
  // (a door with a window onto a rack of glasses, a green display, steam), dirty-glass trays on one side, clean
  // racks on the other, and a big sign so you can't miss it
  { const wx = X(1045) - 0.08 - 0.33, wz = 3.5, WL = 1.6;      // (against the wall's face)
    if (late()) await breath(); R(wx - 0.33, wz - WL / 2, wx + 0.33, wz + WL / 2, 0.88, 0.44, 0x9aa0a6, { collide: true, block: true }); k.colliders.push({ min: new THREE.Vector3(wx - 0.35, 0.87, wz - WL / 2 - 0.02), max: new THREE.Vector3(wx + 0.33, 0.92, wz + WL / 2 + 0.02) });      // (and the steel top's surface, 0.92)
    { const W2 = (g, c, kd, gl, x, y, z, rot = [0, 0, 0], grain = null) => Pt(g, c, kd, gl, x, y, z, rot, grain), F = wx - 0.33;
      W2(bev(0.7, 0.04, WL + 0.04, 0.008), 0xd0d4da, KM, 0.75, wx, 0.9, wz, [0, 0, 0], ZA); W2(bev(0.02, 0.1, WL + 0.04, 0.006), 0xd0d4da, KM, 0.75, wx + 0.34, 0.97, wz, [0, 0, 0], ZA);   // the steel top, an upstand at the back
      W2(bev(0.012, 0.012, WL + 0.04, 0.005), 0xd0d4da, KM, 0.8, F - 0.015, 0.925, wz, [0, 0, 0], ZA);                                                   // its marine edge
      W2(bev(0.02, 0.7, 0.66, 0.01, 2), 0x6a7078, KM, 0.6, F - 0.012, 0.42, wz, [0, 0, 0], YA); W2(bev(0.012, 0.36, 0.5, 0.01, 2), 0x1c2a36, KG, 0.95, F - 0.022, 0.5, wz);   // the washer door, its window
      for (let i = 0; i < 6; i++) W2(PINT.clone().rotateX(Math.PI), 0xdfeef4, KG, 0.95, wx - 0.2, 0.55, wz - 0.2 + i * 0.08);                                // glasses inside, upside down on the rack
      W2(bev(0.3, 0.012, 0.5, 0.003), 0x8a9098, KM, 0.6, wx - 0.2, 0.4, wz);
      W2(bev(0.02, 0.09, 0.66, 0.008), 0x7a8088, KM, 0.6, F - 0.01, 0.815, wz, [0, 0, 0], ZA);      // the control strip
      W2(bev(0.012, 0.06, 0.18, 0.006), 0x111111, KP, 0.5, F - 0.024, 0.8, wz - 0.21); W2(bev(0.004, 0.03, 0.12, 0.001), 0x39ff14, KG, 0.9, F - 0.032, 0.8, wz - 0.21);   // the display: WASHING
      for (const [bz, bc] of [[0.02, 0x2e9a3a], [0.08, 0xd32f2f], [0.14, 0x888888]]) W2(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 12).rotateZ(Math.PI / 2), bc, KP, 0.6, F - 0.026, 0.8, wz + bz);
      W2(rodZ(0.01, 0.5, 10), 0xc8ccd0, KM, 0.9, F - 0.05, 0.12, wz); for (const e of [-0.23, 0.23]) W2(rodX(0.007, 0.04, 8), 0xc8ccd0, KM, 0.9, F - 0.033, 0.12, wz + e);   // the handle
      for (const dz of [-0.55, 0.55]) { W2(bev(0.016, 0.76, 0.4, 0.006), 0x9aa0a6, KM, 0.6, F - 0.01, 0.46, wz + dz * 1.018, [0, 0, 0], YA); W2(rodZ(0.006, 0.12, 8), 0xc8ccd0, KM, 0.9, F - 0.03, 0.78, wz + dz); }   // cupboards either side
      for (let i = 0; i < 12; i++) W2(PINT.clone().rotateX(Math.PI), 0xd8eef2, KG, 0.95, wx - 0.15 + (i % 3) * 0.09, 1.085, wz + 0.42 + Math.floor(i / 3) * 0.09);   // clean, racked upside down
      W2(bev(0.3, 0.02, 0.4, 0.004), 0x2a2a2a, KP, 0.3, wx - 0.1, 0.93, wz + 0.555); for (let g = 0; g < 9; g++) W2(bev(0.3, 0.006, 0.006, 0.002), 0x3a3a3a, KP, 0.3, wx - 0.1, 0.942, wz + 0.375 + g * 0.045);   // on a ribbed rubber mat
      W2(bev(0.4, 0.02, 0.35, 0.004), 0x2a2a2a, KP, 0.3, wx - 0.1, 0.93, wz - 0.575); for (let i = 0; i < 5; i++) W2(PINT.clone(), 0xc9b890, KG, 0.85, wx - 0.2 + (i % 3) * 0.08, 0.94, wz - 0.65 + Math.floor(i / 3) * 0.12);   // dirty ones waiting (dregs)
    }
    for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.SphereGeometry(0.05 + i * 0.015, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false })); st.position.set(wx - 0.3, 1.0 + i * 0.12, wz - 0.02 * i); scene.add(st); }
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#0b2a4a'; g.beginPath(); g.roundRect(6, 6, 500, 148, 24); g.fill(); g.lineWidth = 8; g.strokeStyle = '#7fd3ff'; g.stroke();
    // (the words sized to sit inside the border, a pint glass drawn beside them: 2.31.272's sign-fit test found the words
    // running off the picture, after an icon only some phones have a font for)
    if (late()) await breath(); let f = 64; do { g.font = `900 ${f}px Arial Black, Arial`; f -= 2; } while (g.measureText('GLASS WASHER').width > 380 && f > 20);
    const tw = g.measureText('GLASS WASHER').width, gx = 256 - (tw + 56) / 2;
    g.beginPath(); g.moveTo(gx, 44); g.lineTo(gx + 36, 44); g.lineTo(gx + 30, 100); g.lineTo(gx + 6, 100); g.closePath();
    g.fillStyle = 'rgba(159,224,255,0.35)'; g.fill(); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.stroke();
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('GLASS WASHER', gx + 56, 72);
    g.textAlign = 'center'; g.font = '700 26px Arial'; g.fillStyle = '#9fe0ff'; g.fillText('EMPTIES IN HERE · 65°C', 256, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.44), new THREE.MeshBasicMaterial({ map: t })); sg.position.set(X(1045) - 0.085, 1.75, wz); sg.rotation.y = -Math.PI / 2; scene.add(sg);
    k.room_glassWasher = new THREE.Vector3(wx - 0.85, 0, wz); }
  if (late()) await breath(); drawBottles(underBottles);
  // the working side of the counter (2.31.175, the remodel): a garnish tray (six wells, a smoked lid propped open on
  // its hinge, lemon and lime slices: rind, pith and segments), a Boston shaker (the tin with its rolled rim, the
  // mixing glass upside down in it) and a Hawthorne strainer (its spring, its handle) lying by it
  const garnish = (b, s2, o) => { const T = 1.08, G = (geo, col, kind, gloss, du, y, dn) => PC(b, geo, col, kind, gloss, s2 + du, y, o + dn);
    G(bev(0.3, 0.01, 0.16, 0.003), 0x1a1a1a, KP, 0.45, 0, T + 0.005, 0);
    for (const e of [-1, 1]) { G(bev(0.3, 0.035, 0.006, 0.002), 0x1a1a1a, KP, 0.45, 0, T + 0.0175, e * 0.077); G(bev(0.006, 0.035, 0.16, 0.002), 0x1a1a1a, KP, 0.45, e * 0.147, T + 0.0175, 0);
      G(bev(0.004, 0.03, 0.15, 0.0015), 0x222222, KP, 0.45, e * 0.05, T + 0.015, 0); }
    G(bev(0.29, 0.03, 0.004, 0.0015), 0x222222, KP, 0.45, 0, T + 0.015, 0);
    { const g = bev(0.3, 0.006, 0.16, 0.002); g.translate(0, 0, 0.08); g.rotateX(-1.75); G(g, 0x4a4e52, KG, 0.9, 0, T + 0.035, 0.08); }    // the lid, propped open
    for (let w = 0; w < 6; w++) { const du = (w % 3 - 1) * 0.1, dn = (w < 3 ? -1 : 1) * 0.038, lime = w % 3 === 1;
      for (let j = 0; j < 2; j++) { const lean = (j ? 0.35 : 0.1), turn = w * 1.3 + j, ox = (j - 0.5) * 0.018;
        const sl = (r, h, col, y) => { const g = new THREE.CylinderGeometry(r, r, h, 14); g.rotateX(lean); g.rotateY(turn); G(g, col, KG, 0.6, du + ox, T + y, dn); };
        sl(0.024, 0.007, lime ? 0x4a8a22 : 0xf2cf2a, 0.016 + j * 0.006); sl(0.0215, 0.0078, lime ? 0xb8dc6a : 0xf8ec9a, 0.016 + j * 0.006);
        for (let q = 0; q < 3; q++) { const g = bev(0.04, 0.008, 0.0016, 0.0005); g.rotateY(q * Math.PI / 3); g.rotateX(lean); g.rotateY(turn); G(g, 0xfcf8e8, KP, 0.3, du + ox, T + 0.0162 + j * 0.006, dn); } } }
    // the Boston shaker
    G(lathe([[0, 0], [0.04, 0], [0.042, 0.005], [0.05, 0.16], [0.052, 0.164], [0.05, 0.168], [0, 0.166]], 18), 0xc8ccd0, KM, 0.85, 0.25, T, 0);
    G(lathe([[0, 0], [0.03, 0], [0.043, 0.14], [0.045, 0.146], [0, 0.146]], 16).rotateX(Math.PI), 0xe8f4f8, KG, 0.95, 0.25, T + 0.27, 0);
    // the strainer: a perforated disc, the spring round it, a handle, lying flat
    G(lathe([[0, 0], [0.04, 0], [0.042, 0.004], [0, 0.004]], 18), 0xc8ccd0, KM, 0.8, 0.25, T, 0.11 - 0.06);
    G(new THREE.TorusGeometry(0.036, 0.004, 4, 24).rotateX(Math.PI / 2), 0xb8bcc2, KM, 0.8, 0.25, T + 0.004, 0.05);
    G(bev(0.11, 0.004, 0.022, 0.002), 0xc8ccd0, KM, 0.8, 0.355, T + 0.002, 0.05);
  };
  for (const b of [bar1, bar4]) { if (late()) await breath();
    // (the speed rail is part of the underbar now)
    if (late()) await breath(); for (let s2 = 0.9; s2 < b.L - 0.6; s2 += 1.6) { if (late()) await breath(); garnish(b, s2, b.depth > 0.45 ? 0.48 : 0.25); }
    { const [x, z] = b.at(0.5, 0.42); for (let i = 0; i < 5; i++) Pt(PINT.clone().scale(1.25, 1.0, 1.25), 0xe8f4f8, KG, 0.95, x, (b.depth > 0.45 ? 1.08 : UTOP) + i * 0.1, z); }       // a tower of pint glasses, stacked inside each other
  }
  // on the back bar by the MONSTER fridge: three open display boxes of crisps and nuts, a stack of round trays, a radio.
  // (on the counter top itself: it runs from the wall at X(855) - 0.08 out 0.55, its top at 0.88)
  if (late()) await breath(); barSnacks(k, R, X(855) - 0.08, [Z(640), Z(662), Z(684)], Z(708), Z(728));
  // under the counter on the staff side: drip trays, a second sink, a bin, more glasses
  // along the top wall: the MONSTER fridge and the coffee machine, a chalkboard
  // the MONSTER fridge behind the bar (2.31.175, the remodel): a black cabinet on levelling feet with a louvred kick
  // grille, glowing green inside, four wire shelves with price strips packed with cans (necked, rolled rims, ring
  // pulls), two glass doors in moulded frames with gaskets, bar handles on stand-offs and hinge pins, a lit header box
  // with a chrome trim
  const monsterFridge = () => { const fx0 = X(760), fx1 = X(830), fz0 = Z(605) + 0.08, fz1 = Z(605) + 0.62, FH = 1.95, fxc = (fx0 + fx1) / 2, fzc = (fz0 + fz1) / 2, FW = fx1 - fx0, D = fz1 - fz0, BL = 0x121314;
    Pt(bev(FW, 0.04, D, 0.006), BL, KP, 0.45, fxc, 0.1, fzc, [0, 0, 0], XA);                                                           // the floor of the cabinet
    Pt(bev(FW, 0.05, D, 0.01, 2), BL, KP, 0.45, fxc, FH - 0.025, fzc, [0, 0, 0], XA);                                                  // its roof
    for (const x of [fx0 + 0.03, fx1 - 0.03]) Pt(bev(0.06, FH - 0.08, D, 0.01, 2), BL, KP, 0.45, x, 0.08 + (FH - 0.08) / 2, fzc, [0, 0, 0], YA);   // sides
    Pt(bev(FW - 0.12, FH - 0.2, 0.04, 0.004), 0x0e2a12, KG, 0.5, fxc, 0.12 + (FH - 0.2) / 2, fz0 + 0.02);                              // the lit back
    for (const x of [fx0 + 0.09, fx1 - 0.09]) Pt(bev(0.012, FH - 0.25, 0.012, 0.003), 0xb8ffb0, KG, 0.95, x, 0.12 + (FH - 0.2) / 2, fz1 - 0.06);   // LED strips up the sides
    Pt(bev(FW - 0.02, 0.08, 0.03, 0.004), 0x161616, KP, 0.3, fxc, 0.04 + 0.02, fz1 - 0.04, [0, 0, 0], XA);                              // the kick, louvred
    for (let i = 0; i < 4; i++) Pt(bev(FW - 0.1, 0.006, 0.012, 0.002), 0x2e2e2e, KP, 0.35, fxc, 0.035 + i * 0.016, fz1 - 0.023, [-0.35, 0, 0], XA);
    for (const x of [fx0 + 0.05, fx1 - 0.05]) for (const z of [fz0 + 0.05, fz1 - 0.07]) Pt(lathe([[0, 0], [0.022, 0], [0.022, 0.006], [0.01, 0.012], [0.01, 0.02], [0.016, 0.02], [0.016, 0.03], [0, 0.03]], 10), 0x2a2a2a, KP, 0.5, x, 0, z);   // levelling feet
    // the shelves: wire decks, a white price strip with tags, rows of cans
    // the cans (MONSTER ENERGY's three, energycan.js, one instanced draw each): a flavour runs along two or three lanes,
    // two deep; it's been a busy night (pubDress.js's way with the bottles): a lane taken from the front with its last can
    // at the back, one pulled to the front, a lane gone (the shelf at eye height first), one put back in the wrong lane,
    // cans turned a little every way, one on its side (laid down lengthways in its lane, its middle where it stood)
    const CANM = [[], [], []], rc = seeded(fxc, fzc, 31), LIE = new THREE.Matrix4().makeRotationZ(Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(0, -CAN_H / 2, 0)); let lying = false;
    const can = (x, y, z, v, t, side) => CANM[v].push(side ? new THREE.Matrix4().makeTranslation(x, y + CAN_R, z).multiply(new THREE.Matrix4().makeRotationY(t)).multiply(LIE) : new THREE.Matrix4().makeRotationY(t).setPosition(x, y, z));
    [0.16, 0.58, 1.0, 1.42].forEach((y, li) => {
      Pt(bev(FW - 0.12, 0.008, D - 0.1, 0.002), 0x9aa0a6, KM, 0.6, fxc, y, fzc + 0.01, [0, 0, 0], XA); k.colliders.push({ min: new THREE.Vector3(fx0 + 0.06, y - 0.01, fz0 + 0.06), max: new THREE.Vector3(fx1 - 0.06, y + 0.01, fz1 - 0.04) });
      for (let x = fx0 + 0.1; x < fx1 - 0.08; x += 0.06) Pt(rodZ(0.002, D - 0.12, 4), 0xb8bec4, KM, 0.7, x, y + 0.005, fzc + 0.01, [0, 0, 0], ZA);
      Pt(bev(FW - 0.12, 0.035, 0.008, 0.002), 0xf4f4f0, KP, 0.3, fxc, y - 0.006, fz1 - 0.052, [0, 0, 0], XA);                           // the price strip...
      for (let x = fx0 + 0.16; x < fx1 - 0.1; x += 0.3) Pt(bev(0.05, 0.022, 0.003, 0.001), li % 2 ? 0xffd400 : 0xff3a3a, KP, 0.3, x, y - 0.006, fz1 - 0.046);   // ...its tags
      let f = Math.floor(rc() * 3), run = 2 + Math.floor(rc() * 2);
      for (let x = fx0 + 0.12; x < fx1 - 0.1; x += 0.075) {
        if (run-- <= 0) { f = (f + 1 + Math.floor(rc() * 2)) % 3; run = 1 + Math.floor(rc() * 2); }
        const r = rc(), eye = li === 2, n = r < (eye ? 0.2 : 0.06) ? 0 : r < (eye ? 0.55 : 0.28) ? 1 : 2;
        for (let j = 0; j < n; j++) { const front = n === 2 ? j === 1 : rc() < 0.25;
          can(x + (rc() - 0.5) * 0.01, y + 0.004, fz0 + (front ? 0.36 : 0.21) + (rc() - 0.5) * 0.016, rc() < 0.05 ? Math.floor(rc() * 3) : f, (rc() - 0.5) * (front ? 1.0 : 0.5), false); }
        if (!n && !lying && li === 3 && Math.abs(x - fxc) > 0.15) { lying = true; can(x, y + 0.004, fz0 + 0.3, f, Math.PI / 2 + rc() * 0.2 - 0.1, true); } }
      k.spawns.push(new THREE.Vector3(fxc, y + 0.1, fz1 - 0.1)); (k.keepOut = k.keepOut || []).push(new THREE.Box3(new THREE.Vector3(fx0 + 0.06, y, fz0 + 0.1), new THREE.Vector3(fx1 - 0.06, y + 0.18, fz0 + 0.42))); });      // (in front of the cans, not dropped in among them)
    CANM.forEach((ms, v) => { const np = NEW_ON && displayParts('can', v), nf = np && footOf('can', v);
      if (nf) { const up = new THREE.Matrix4().makeTranslation(0, nf.foot, 0);      // (the new models, when they're on: newitems.js; stood on the deck by their own foot)
        for (const [geo, mat] of np) { const im = new THREE.InstancedMesh(geo, mat, ms.length); ms.forEach((m, i) => im.setMatrixAt(i, m.clone().multiply(up))); im.computeBoundingSphere(); im.receiveShadow = true; scene.add(im); } return; }
      const im = new THREE.InstancedMesh(canGeo(true, 16, 1), canMat(v), ms.length); ms.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); im.receiveShadow = true; scene.add(im); });
    for (const y of [0.45, 0.87, 1.29, 1.71]) k.lamp(fxc, y, fz0 + 0.1, 0x6aff4a, 0.05, false);
    // the doors: a glass pane each in a moulded frame, gasket, a bar handle on stand-offs by the middle, hinge pins
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(FW - 0.1, FH - 0.25), fridgeGlass('middle', 0.16, THREE.DoubleSide));      // (fingerprints by the handles)
    gl.position.set(fxc, 0.12 + (FH - 0.25) / 2, fz1 + 0.012); gl.renderOrder = 3; scene.add(gl);
    for (const s of [-1, 1]) { const dc = fxc + s * FW / 4, dw = FW / 2 - 0.006, dh = FH - 0.2;
      const fr = rectPath(-dw / 2, -dh / 2, dw / 2, dh / 2); fr.holes.push(rectPath(-dw / 2 + 0.05, -dh / 2 + 0.08, dw / 2 - 0.05, dh / 2 - 0.06, THREE.Path));
      slabShape(fr, 0.03, 0.008, 0x161616, KP, 0.55, dc, 0.12 + dh / 2, fz1, 0, 1);
      for (const e of [-1, 1]) Pt(bev(0.006, dh - 0.15, 0.008, 0.002), 0x2a2c2e, KP, 0.3, dc + e * (dw / 2 - 0.052), 0.12 + dh / 2 + 0.01, fz1 + 0.02);   // the gasket
      const hx = fxc + s * 0.07; Pt(new THREE.CylinderGeometry(0.011, 0.011, 0.6, 10), CHROMEC, KM, 0.9, hx, 1.05, fz1 + 0.075);           // the handle
      for (const e of [-0.24, 0.24]) { Pt(rodZ(0.007, 0.045, 8), CHROMEC, KM, 0.9, hx, 1.05 + e, fz1 + 0.052); Pt(new THREE.SphereGeometry(0.012, 8, 6), CHROMEC, KM, 0.9, hx, 1.05 + e, fz1 + 0.075); }
      for (const y of [0.12, 0.12 + dh]) Pt(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 8), 0x9aa0a6, KM, 0.75, fxc + s * (FW / 2 - 0.02), y, fz1 + 0.01); }   // hinge pins
    // the header: a lit box on the roof with a chrome trim
    Pt(bev(FW, 0.28, 0.06, 0.012, 2), 0x111111, KP, 0.5, fxc, FH + 0.1, fz1 - 0.01, [0, 0, 0], XA);
    for (const y of [FH - 0.035, FH + 0.235]) Pt(rodX(0.006, FW - 0.02, 8), CHROMEC, KM, 0.85, fxc, y, fz1 + 0.022, [0, 0, 0], XA);
    const hdr = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, w, h); g.fillStyle = '#39ff14'; g.font = '900 64px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MONSTER', w / 2, h / 2 + 2); g.strokeStyle = '#39ff14'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); });
    k.label('MONSTER', FW - 0.1, 0.24, [fxc, FH + 0.1, fz1 + 0.022], [0, 0, 0], { tex: hdr, glow: true });
    k.pool(fxc, 0, fz1 + 0.6, 1.8, 0x9fffb0); blk(fx0, fz0, fx1, fz1 + 0.06, FH + 0.2);
  };
  if (late()) await breath(); monsterFridge();
  // the coffee counter: an oak cabinet on a plinth, two fielded doors with brass knobs, a polished top with a bullnose
  { const x0 = 3.37, x1 = X(760) - 0.005, z0 = Z(605) + 0.13, z1 = Z(605) + 0.62, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, w = x1 - x0;
    if (late()) await breath(); solid(x0, z0, x1, z1, 0, 0.935);
    Pt(bev(w - 0.04, 0.795, z1 - z0 - 0.04, 0.006), OAKB, KW, 0.35, xc, 0.4975, zc - 0.01, [0, 0, 0], YA);
    Pt(bev(w - 0.08, 0.1, 0.03, 0.004), 0x161616, KP, 0.3, xc, 0.05, z1 - 0.06, [0, 0, 0], XA);
    for (const s of [-1, 1]) { const dc = xc + s * (w / 4 - 0.01), dw = w / 2 - 0.03, dh = 0.68, yc = 0.48;
      const fr = rectPath(-dw / 2, -dh / 2, dw / 2, dh / 2); fr.holes.push(rectPath(-dw / 2 + 0.055, -dh / 2 + 0.055, dw / 2 - 0.055, dh / 2 - 0.055, THREE.Path));
      slabShape(fr, 0.022, 0.005, OAKB2, KW, 0.45, dc, yc, z1 - 0.03, 0, 1);
      Pt(bev(dw - 0.1, dh - 0.1, 0.012, 0.003), OAKB, KW, 0.4, dc, yc, z1 - 0.024);
      Pt(fieldG(dw - 0.15, dh - 0.15, 0.024, 0.03).rotateY(Math.PI / 2), 0x5e3a1e, KW, 0.45, dc, yc, z1 - 0.02, [0, 0, 0], YA);
      Pt(KNOB().rotateY(Math.PI / 2), 0xc9a24a, KM, 0.8, dc - s * (dw / 2 - 0.05), yc + 0.2, z1 - 0.008); }
    Pt(bev(w + 0.02, 0.04, z1 - z0 + 0.02, 0.008, 2), TOPB, KW, 0.65, xc, 0.915, zc, [0, 0, 0], XA);
    Pt(rodX(0.02, w + 0.02, 14), TOPB, KW, 0.7, xc, 0.915, z1 + 0.01, [0, 0, 0], XA);
    for (const x of [x0 + 0.01, x1 - 0.01]) Pt(bev(0.02, 0.895, z1 - z0, 0.006), OAKB2, KW, 0.4, x, 0.4475, zc, [0, 0, 0], YA); }
  // the coffee machine: a two-group espresso machine, black with a steel front, group heads with their handles in, a
  // grilled drip tray, a steam wand, knobs and a gauge, a cup rail on top with cups warming
  { const cx = 3.6, cz = Z(605) + 0.37, P = (g, c, kd, gl, x, y, z, rot = [0, 0, 0], grain = null) => k.parts.push(sp(g, c, kd, [cx + x, y, cz + z], rot, { gloss: gl, grain }));
    P(bev(0.46, 0.3, 0.34, 0.025, 2), 0x2a2a2a, KP, 0.55, 0, 1.2, 0); P(bev(0.46, 0.03, 0.12, 0.01), 0x2a2a2a, KP, 0.55, 0, 0.95, 0.1);   // the body, the base under the cups
    P(bev(0.44, 0.116, 0.2, 0.01), 0x222222, KP, 0.5, 0, 0.993, -0.065);                                                    // the plinth it stands on
    P(bev(0.44, 0.13, 0.012, 0.004), 0xc8ccd0, KM, 0.75, 0, 1.25, 0.17, [0, 0, 0], XA);                                   // the steel front panel
    for (const gx of [-0.1, 0.1]) { P(lathe([[0.04, 0], [0.045, 0.02], [0.03, 0.05], [0.032, 0.06]], 14).rotateX(Math.PI), CHROMEC, KM, 0.85, gx, 1.1, 0.14);   // group head
      P(lathe([[0.035, 0], [0.037, 0.03], [0.03, 0.035]], 14).rotateX(Math.PI), 0xb8bcc2, KM, 0.75, gx, 1.04, 0.14);       // the handle's basket
      P(lathe([[0.01, 0], [0.013, 0.08], [0.012, 0.1], [0, 0.1]], 8), 0x111111, KP, 0.5, gx, 1.03, 0.172, [Math.PI / 2 - 0.25, 0, 0]);   // the handle
      P(lathe([[0.012, 0], [0.016, 0.03], [0.02, 0.06], [0.018, 0.07]], 10), 0xf4f4f0, KG, 0.8, gx, 0.97, 0.15);          // a cup under it
      P(lathe([[0.008, 0], [0.012, 0.012], [0.012, 0.024], [0.008, 0.03]], 10), 0x111111, KP, 0.5, gx, 1.3, 0.175, [Math.PI / 2, 0, 0]); }   // its knob
    P(bev(0.42, 0.02, 0.13, 0.004), 0xc8ccd0, KM, 0.75, 0, 0.975, 0.11, [0, 0, 0], XA);
    for (let g = -0.19; g <= 0.191; g += 0.025) P(bev(0.006, 0.006, 0.11, 0.0015), 0x9aa0a6, KM, 0.7, g, 0.987, 0.11, [0, 0, 0], ZA);   // the grill
    P(new THREE.CylinderGeometry(0.005, 0.005, 0.18, 6), CHROMEC, KM, 0.85, 0.2, 1.08, 0.19, [0.3, 0, 0.15]);              // the steam wand
    P(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 18).rotateX(Math.PI / 2), CHROMEC, KM, 0.85, 0, 1.3, 0.176); P(new THREE.CylinderGeometry(0.025, 0.025, 0.004, 18).rotateX(Math.PI / 2), 0xf4f4f0, KG, 0.8, 0, 1.3, 0.183);   // the gauge
    for (const [w, d, x, z] of [[0.44, 0.01, 0, 0.16], [0.44, 0.01, 0, -0.16], [0.01, 0.32, -0.22, 0], [0.01, 0.32, 0.22, 0]]) P(bev(w, 0.01, d, 0.003), CHROMEC, KM, 0.85, x, 1.39, z);   // the cup rail on its posts
    if (late()) await breath(); for (const [x, z] of [[-0.22, -0.16], [0.22, -0.16], [-0.22, 0.16], [0.22, 0.16]]) P(new THREE.CylinderGeometry(0.006, 0.006, 0.045, 8), CHROMEC, KM, 0.85, x, 1.37, z);
    for (let i = 0; i < 6; i++) P(lathe([[0.012, 0], [0.016, 0.03], [0.02, 0.06], [0.018, 0.07]], 10).rotateX(Math.PI), 0xf4f4f0, KG, 0.8, -0.15 + (i % 3) * 0.15, 1.42, -0.06 + Math.floor(i / 3) * 0.12); }
  k.label('COFFEES\u00a0—\u00a0CAPPUCCINO\u00a0· LATTE\u00a0· AMERICANO (RONNIE: ONE OF EACH)', 0.7, 0.45, [3.45, 1.75, Z(605) + 0.1], [0, 0, 0], { bg: '#1f3f8a', fg: '#fff', border: '#fff', size: 34 });
  k.label("THE OYSTERFLEET", 1.46, 0.3, [X(695) - 0.155, 2.796, (Z(605) + Z(845)) / 2], [0, -Math.PI / 2, 0], { tex: pubSignTex(), glow: true });   // on the canopy front, over the bar (between its rail and its cornice: the floor above used to hide the cornice, and the sign's top with it)
  // the ale board (2.31.175): a blackboard in a moulded oak frame with a chalk ledge (and chalk), bolted by a brass plate
  // to a turned oak post on a cast-iron foot
  { const b = bar1, s2 = 5.0, o = -0.3, G = (geo, col, kind, gloss, y, dn, du = 0) => PC(b, geo, col, kind, gloss, s2 + du, y, o + dn);
    G(lathe([[0, 0], [0.17, 0], [0.17, 0.012], [0.15, 0.024], [0.07, 0.05], [0.045, 0.09], [0.04, 0.12], [0, 0.12]], 18), 0x1e1e1e, KM, 0.35, 0, 0.04);
    G(lathe([[0, 0], [0.032, 0], [0.034, 0.02], [0.026, 0.04], [0.024, 0.5], [0.03, 0.52], [0.03, 0.55], [0.022, 0.58], [0.022, 1.3], [0.026, 1.32], [0.02, 1.36], [0, 1.37]], 12), 0x3a2416, KW, 0.45, 0.12, 0.04, 0);
    { const fr = rectPath(-0.3, -0.5, 0.3, 0.5); fr.holes.push(rectPath(-0.255, -0.455, 0.255, 0.455, THREE.Path));
      const g = new THREE.ExtrudeGeometry(fr, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 4 }); g.deleteAttribute('uv'); g.translate(0, 0, 0.006);
      G(g, 0x5a3a20, KW, 0.5, 1.55, 0.008, 0); }
    G(bev(0.52, 0.92, 0.014, 0.003), 0x1c1e1c, KP, 0.15, 1.55, -0.014);                                                 // the board
    G(bev(0.56, 0.016, 0.05, 0.005, 2), 0x5a3a20, KW, 0.5, 1.06, -0.045);                                                // the chalk ledge...
    for (const [du, c] of [[-0.12, 0xf4f4f0], [-0.06, 0xf2d24a], [0.15, 0xf4f4f0]]) G(rodX(0.005, 0.07, 6), c, KP, 0.1, 1.073, -0.05, du);   // ...and its chalk
    G(bev(0.07, 0.08, 0.01, 0.003), 0xc9a24a, KM, 0.75, 1.46, 0.012); for (const e of [-1, 1]) for (const f of [-1, 1]) G(new THREE.SphereGeometry(0.006, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), 0xc9a24a, KM, 0.8, 1.46 + f * 0.025, 0.017, e * 0.022);
    const [x, z] = b.at(s2, o); k.blockers.push({ x0: x - 0.18, x1: x + 0.18, z0: z - 0.18, z1: z + 0.18, y1: 2.0 });      // (it stands on the floor: solid)
    k.label("TODAY'S ALES: OYSTER STOUT · RONNIE'S RUIN · PIE & PINT £9.99", 0.44, 0.62, [x - b.nx * 0.0215, 1.55, z - b.nz * 0.0215], [0, b.ry, 0], { bg: '#1c1e1c', fg: '#f5f0e6', border: null, size: 34 }); }
  // the canopy over the bar: cream tongue-and-groove with a grey trim, ribbed glass globe lights hanging off it
  const CY = 2.62;
  for (const [x0, z0, x1, z1] of [[X(695) - 0.25, Z(605) + 0.08, X(855) - 0.08, Z(925) - 0.08], [X(695) - 0.25, Z(845), X(835), Z(985) + 0.3], [X(795) - 0.25, Z(985), X(895) - 0.08, Z(1245)], [X(835), Z(925) + 0.08, X(895) - 0.08, Z(985)]]) R(x0, z0, x1, z1, 0.05, CY, 0xf4efe2);   // (stopping at the walls' faces)
  // its fascia (2.31.175): the cream boarding, an oak capping along the bottom with a bead under its edge, a coved
  // cornice where it meets the ceiling, and scrolled brackets under the capping every metre or so
  const fascia = (cx, cz, L, ry, nx, nz) => {      // (centred on (cx, cz), along ry, its outer face towards (nx, nz))
    const ux = Math.cos(ry), uz = -Math.sin(ry), ax = cx - ux * L / 2, az = cz - uz * L / 2, bx = cx + ux * L / 2, bz = cz + uz * L / 2;
    Pt(bev(L + 0.12, 0.045, 0.11, 0.012, 2), 0x5a3418, KW, 0.45, cx, CY - 0.005, cz, [0, ry, 0], XA);
    Pt(rodX(0.011, L + 0.1, 8), 0x5a3418, KW, 0.5, cx + nx * 0.05, CY - 0.034, cz + nz * 0.05, [0, ry, 0], XA);
    runSeg(ax + nx * 0.03, az + nz * 0.03, bx + nx * 0.03, bz + nz * 0.03, nx, nz, H - 0.045, [[0, 0], [0.006, 0], [0.006, 0.006], [0.016, 0.014], [0.026, 0.026], [0.034, 0.04], [0.036, 0.045], [0, 0.045]], 0xf4efe2, KP, 0.35);
    const n = Math.max(1, Math.round(L / 1.1));
    for (let i = 0; i <= n; i++) { const t = -L / 2 + 0.06 + i * (L - 0.12) / n, cs = new THREE.Shape(); cs.moveTo(0, 0); cs.lineTo(0.07, 0); cs.quadraticCurveTo(0.065, -0.03, 0.035, -0.045); cs.quadraticCurveTo(0.008, -0.06, 0, -0.1); cs.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(cs, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 5 }); g.deleteAttribute('uv'); g.scale(0.6, 1, 1); g.translate(0, 0, -0.013);
      Pt(g, 0x5a3418, KW, 0.45, cx + ux * t + nx * 0.03, CY - 0.0275, cz + uz * t + nz * 0.03, [0, Math.atan2(-nz, nx), 0]); } };
  for (const b of [bar1, bar2, bar4]) { const [px, pz] = b.at(b.L / 2, -0.12);
    if (Math.abs(b.uz) > 0.95) k.texBox(0.06, H - CY, b.L + 0.1, px, CY + (H - CY) / 2, pz, TNG, { tile: 0.5 }); else k.box(b.L + 0.1, H - CY, 0.06, px, CY + (H - CY) / 2, pz, 0xf1e9d6, { rot: [0, b.ry, 0] });
    fascia(px, pz, b.L, b.ry, -b.nx, -b.nz); }
  { const ry3 = Math.atan2(-(Z(985) - Z(965)), X(795) - X(735)), b3 = Math.hypot(X(795) - X(735), Z(985) - Z(965)), cx = (X(735) + X(795)) / 2 - 0.04, cz = (Z(965) + Z(985)) / 2 + 0.11;
    k.box(b3, H - CY, 0.06, cx, CY + (H - CY) / 2, cz, 0xf1e9d6, { rot: [0, ry3, 0] }); fascia(cx, cz, b3 - 0.12, ry3, -bar3.nx, -bar3.nz); }
  const globe = (x, z) => {
    // a ceiling rose, the braided flex, a spun copper gallery with a beaded rim, the ribbed glass globe (ribs, an
    // equator band and a little finial under it)
    Pt(lathe([[0.05, 0], [0.05, 0.008], [0.035, 0.018], [0.02, 0.022]], 16).rotateX(Math.PI), 0xb87333, KM, 0.6, x, CY, z);
    Pt(new THREE.CylinderGeometry(0.004, 0.004, 0.4, 6), 0x2a2018, KF, 0.2, x, CY - 0.21, z);
    Pt(lathe([[0.008, 0], [0.012, 0.012], [0.03, 0.02], [0.044, 0.05], [0.047, 0.062], [0.042, 0.066]], 14).rotateX(Math.PI), 0xb87333, KM, 0.7, x, CY - 0.41, z);
    Pt(new THREE.TorusGeometry(0.044, 0.004, 5, 18).rotateX(Math.PI / 2), 0xd08a48, KM, 0.75, x, CY - 0.475, z);
    for (let i = 0; i < 8; i++) { const r = new THREE.TorusGeometry(0.11, 0.0045, 4, 18); r.rotateY(i / 8 * Math.PI); Pt(r, 0xf0e6c8, KG, 0.85, x, CY - 0.58, z); }   // the ribs
    Pt(new THREE.TorusGeometry(0.111, 0.004, 4, 24).rotateX(Math.PI / 2), 0xf4ecd4, KG, 0.85, x, CY - 0.58, z);
    Pt(lathe([[0.012, 0], [0.008, 0.012], [0.0, 0.02]], 10).rotateX(Math.PI), 0xb87333, KM, 0.7, x, CY - 0.69, z);
    k.lamp(x, CY - 0.58, z, 0xffe2a8, 0.1); k.pool(x, 1.1, z, 0.9, 0xffc070); k.pool(x, 0, z, 1.4, 0xffb060);
  };
  if (late()) await breath(); for (const b of [bar1, bar4]) for (let s2 = 0.6; s2 < b.L; s2 += 1.3) { if (late()) await breath(); const [x, z] = b.at(s2, 0.2); globe(x, z); }
  { const [x, z] = bar2.at(bar2.L / 2, 0.2); globe(x, z); }
  for (let z = Z(640); z < Z(920); z += 1.1) k.lamp(X(800), CY - 0.02, z, 0xfffbe8, 0.035, true, 'down');
  // the cream bulkhead over the raised area's edge
  bulkhead(X(195) + 0.1, Z(965) - 0.15, X(455) - 0.1, Z(965) + 0.15, 0.45, DARKWOOD);
  k.label("TIP JAR: RONNIE'S PASTY FUND", 0.4, 0.2, [X(695) - 0.05, 0.85, Z(770)], [0, -Math.PI / 2, 0], { bg: '#fff', fg: '#111', size: 40 });

  // ================================================================ fruit machines (they WORK: tap one, it pays out in food)
  const machines = []; let idleScreen = null;
  const machine = (x, z, ry) => {
    const nx = Math.sin(ry), nz = Math.cos(ry), cx = x - nx * 0.25, cz = z - nz * 0.25;
    { const MP = (g, c, kd, gl, px, y, pz, grain = null) => k.parts.push(sp(g, c, kd, [px, y, pz], [0, ry, 0], { gloss: gl, grain }));
      MP(bev(0.75, 1.7, 0.5, 0.03, 2), 0x222244, KP, 0.55, cx, 0.85, cz, YA);                                    // the cabinet, its edges rounded
      for (const sd of [-1, 1]) MP(bev(0.012, 1.2, 0.36, 0.004), 0x2c2c5a, KP, 0.5, cx + Math.cos(ry) * sd * 0.378, 0.85, cz - Math.sin(ry) * sd * 0.378, YA); }   // inset side panels
    k.parts.push(sp(bev(0.6, 0.06, 0.12, 0.018, 2), 0xc9a24a, KM, [x + nx * 0.05, 0.62, z + nz * 0.05], [0, ry, 0], { gloss: 0.8 }));                       // payout tray, polished brass
    k.parts.push(sp(new THREE.CylinderGeometry(0.012, 0.014, 0.3, 10), 0xd8dce0, KM, [x - nz * 0.4, 1.25, z + nx * 0.4], [0, 0, 0], { gloss: 0.9 })); k.parts.push(sp(lathe([[0.03, 0], [0.03, 0.02], [0.014, 0.04]], 12), 0xd8dce0, KM, [x - nz * 0.4, 1.1, z + nx * 0.4], [0, 0, 0], { gloss: 0.9 }));   // the chrome lever in its boss
    k.parts.push(sp(bev(0.78, 0.2, 0.52, 0.03, 2), 0xffd400, KP, [cx, 1.78, cz], [0, ry, 0], { gloss: 0.6 }));
    // the detail: a plinth, chrome trim up the corners, side flashes, a row of lit hold buttons, the coin slot and note
    // reader, the lever's red ball, the bulbs round the top sign
    { const L = (a, b2) => [cx + Math.cos(ry) * a + nx * b2, cz - Math.sin(ry) * a + nz * b2];      // (a: across the front, b2: out from the middle)
      k.box(0.8, 0.08, 0.55, cx, 0.04, cz, 0x111111, { rot: [0, ry, 0] });
      for (const a2 of [-0.37, 0.37]) { const [px2, pz2] = L(a2, 0.25); k.box(0.03, 1.66, 0.03, px2, 0.85, pz2, 0xd8dce0, { rot: [0, ry, 0] }); }
      for (const a2 of [-0.376, 0.376]) for (const yy of [0.5, 1.45]) { const [px2, pz2] = L(a2, 0); k.box(0.006, 0.12, 0.4, px2, yy, pz2, 0xffd400, { rot: [0, ry, 0] }); }
      [0xd81b2a, 0xffd400, 0x39ff14, 0x2a6df4, 0xffffff].forEach((col, i) => { const [px2, pz2] = L(-0.2 + i * 0.1, 0.27); k.box(0.07, 0.03, 0.05, px2, 0.7, pz2, col, { rot: [0, ry, 0] }); });
      { const [px2, pz2] = L(0.24, 0.26); k.box(0.05, 0.1, 0.02, px2, 0.82, pz2, 0x222222, { rot: [0, ry, 0] }); k.box(0.012, 0.05, 0.022, px2, 0.84, pz2, 0xc9a24a, { rot: [0, ry, 0] }); }
      { const [px2, pz2] = L(-0.26, 0.26); k.box(0.09, 0.05, 0.02, px2, 0.82, pz2, 0x333333, { rot: [0, ry, 0] }); }
      k.cyl(0.04, 0.04, 0.08, x - nz * 0.4, 1.42, z + nx * 0.4, 0xd32f2f, 12);
      for (let i = 0; i < 8; i++) { const [px2, pz2] = L(-0.35 + i * 0.1, 0.27); k.cyl(0.016, 0.016, 0.02, px2, 1.88, pz2, i % 2 ? 0xffffff : 0xff5252, 8); } }
    // (its screen: until it's first played, the one TOUCH TO PLAY picture all the machines share; its own once it spins)
    if (!idleScreen) { idleScreen = { cv: document.createElement('canvas'), reels: [0, 1, 2], win: null }; idleScreen.cv.width = 256; idleScreen.cv.height = 320;
      idleScreen.tex = new THREE.CanvasTexture(idleScreen.cv); idleScreen.tex.colorSpace = THREE.SRGBColorSpace; drawMachine(idleScreen, 0); }
    const mesh = k.label('THE CHIP MACHINE', 0.66, 0.82, [x + nx * 0.01, 1.12, z + nz * 0.01], [0, ry, 0], { tex: idleScreen.tex, glow: true }); mesh.userData.live = true;      // (its screen is drawn on as it plays: not packed onto a sheet, perf.js)
    const m = { z, screen: new THREE.Vector3(x, 1.12, z), front: new THREE.Vector3(x + nx * 0.4, 1.0, z + nz * 0.4), tray: new THREE.Vector3(x + nx * 0.2, 0.75, z + nz * 0.2), cv: null, tex: idleScreen.tex, mesh, t: -1, reels: [0, 1, 2], win: null, cool: 0 };
    m.spin = () => { if (m.t >= 0 || m.cool > 0) return false;
      if (!m.cv) { m.cv = document.createElement('canvas'); m.cv.width = 256; m.cv.height = 320; m.tex = new THREE.CanvasTexture(m.cv); m.tex.colorSpace = THREE.SRGBColorSpace; m.mesh.material.map = m.tex; }
      m.t = 0; m.win = MACHINE_SYMS[Math.floor(Math.random() * MACHINE_SYMS.length)]; return true; };
    machines.push(m);
    k.halo(x + nx * 0.1, 1.1, z + nz * 0.1, 1.0, 0xffd400);
    blk(cx - 0.4, cz - 0.4, cx + 0.4, cz + 0.4, 1.8);
  };
  if (late()) await breath(); machine(PX + 0.31 + 0.5, PZ, Math.PI / 2);                                              // by the pillar, facing the bar
  if (late()) await breath(); barChair(PX + 0.81 + 0.72, PZ, Math.PI / 2);                                            // a tall chair to sit at it
  // a tall leafy fig in a pot on the machine's right
  if (late()) await breath(); figTree(k, PX + 0.62, PZ - 0.8, { h: 2.15 });
  // the gambling room: machines down both walls and along the end, stools in front
  if (late()) await breath(); for (let z = Z(1430); z < Z(1600); z += 0.9) machine(X(795) + 0.08 + 0.5, z, Math.PI / 2);
  if (late()) await breath(); for (let z = Z(1330); z < Z(1600); z += 0.9) { if (late()) await breath(); machine(X(975) - 0.08 - 0.5, z, -Math.PI / 2); }
  for (const x of [X(850), X(920)]) machine(x, Z(1620) - 0.58, Math.PI);
  if (late()) await breath(); for (let z = Z(1430); z < Z(1600); z += 0.9) barStool(X(795) + 1.25, z);
  if (late()) await breath(); k.label('THE GAMBLING ROOM — NO RONNIES BEYOND THIS POINT (HE WILL EAT THE CHIPS)', 2.2, 0.4, [X(795) - 0.1, 2.45, Z(1368)], [0, -Math.PI / 2, 0], { bg: '#111', fg: '#ffd400', border: '#ffd400', size: 36 });
  if (late()) await breath(); k.label('FRUIT MACHINE PAYOUT: CHIPS. RONNIE HAS WON 900 TIMES. THE MACHINE IS EMPTY.', 1.0, 0.45, [X(885), 2.1, Z(1620) - 0.1], [0, Math.PI, 0], { bg: '#1a1a3a', fg: '#ffd400', border: '#ffd400', size: 34 });
  k.light(X(885), 2.3, Z(1460), 0xffe0a0, 4, 6);

  // ================================================================ staff room + back room (beer kegs)
  { const x0 = X(855), x1 = X(1045), z0 = Z(690), z1 = Z(975);
    { const tx = x0 + 2.1, tz = z0 + 2.1;      // the staff table: a white laminate top with a grey edge band, two steel pedestals on splayed feet
      Pt(bev(1.4, 0.03, 1.0, 0.012, 2), 0xe0e0e0, KP, 0.55, tx, 0.745, tz); Pt(bev(1.404, 0.012, 1.004, 0.005), 0x9aa0a6, KP, 0.4, tx, 0.727, tz);
      k.colliders.push({ min: new THREE.Vector3(x0 + 1.4, 0.72, z0 + 1.6), max: new THREE.Vector3(x0 + 2.8, 0.76, z0 + 2.6) });
      for (const dx of [-0.35, 0.35]) { Pt(bev(0.3, 0.02, 0.3, 0.006), 0x333333, KM, 0.5, tx + dx, 0.71, tz); Pt(lathe([[0.03, 0], [0.03, 0.66], [0.04, 0.68], [0.04, 0.7]], 14), 0x333333, KM, 0.6, tx + dx, 0.01, tz, [0, 0, 0], YA);
        for (const a of [0.785, 2.356, 3.927, 5.498]) { Pt(bev(0.36, 0.03, 0.05, 0.012, 2), 0x333333, KM, 0.6, tx + dx + Math.cos(a) * 0.17, 0.03, tz + Math.sin(a) * 0.17, [0, -a, 0]); Pt(new THREE.CylinderGeometry(0.02, 0.022, 0.012, 10), 0x111111, KL, 0.2, tx + dx + Math.cos(a) * 0.33, 0.006, tz + Math.sin(a) * 0.33); } } }
    blk(x0 + 1.4, z0 + 1.6, x0 + 2.8, z0 + 2.6, 0.76);
    if (late()) await breath(); k.chair(x0 + 1.75, z0 + 1.25, Math.PI, 0x1e4ea8); k.chair(x0 + 2.45, z0 + 1.25, Math.PI, 0x1e4ea8); k.chair(x0 + 1.75, z0 + 2.95, 0, 0x1e4ea8); k.chair(x0 + 2.45, z0 + 2.95, 0, 0x1e4ea8);
    k.spawns.push(new THREE.Vector3(x0 + 1.8, 0.84, z0 + 2.1), new THREE.Vector3(x0 + 2.4, 0.84, z0 + 2.1));
    for (let z = z0 + 0.2; z < z0 + 2.2; z += 0.45) {      // lockers: a steel carcass, a door with vents, a number, a handle and a padlock, on a plinth
      if (late()) await breath(); const fx = x1 - 0.45, zc = z + 0.215; Pt(bev(0.37, 1.8, 0.43, 0.008), 0x607d8b, KP, 0.5, x1 - 0.265, 1.0, zc); k.blockers.push({ x0: fx, x1: x1 - 0.08, z0: z, z1: z + 0.43, y1: 1.9 });
      Pt(bev(0.36, 0.1, 0.41, 0.006), 0x37474f, KP, 0.4, x1 - 0.265, 0.05, zc);
      Pt(bev(0.016, 1.7, 0.4, 0.006), 0x6d8d9c, KP, 0.55, fx - 0.004, 1.0, zc);
      for (let v = 0; v < 5; v++) for (const vy of [1.72, 0.3]) Pt(bev(0.006, 0.012, 0.22, 0.004), 0x263238, KP, 0.2, fx - 0.012, vy + v * 0.025, zc);
      Pt(bev(0.006, 0.04, 0.07, 0.002), 0xd0c8a0, KM, 0.7, fx - 0.013, 1.55, zc); Pt(bev(0.02, 0.12, 0.03, 0.008), 0xb0b8c0, KM, 0.85, fx - 0.02, 1.05, zc + 0.15);
      Pt(lathe([[0.012, 0], [0.012, 0.012], [0.008, 0.02], [0.004, 0.026], [0, 0.026]], 10).rotateZ(Math.PI / 2), 0xc9a24a, KM, 0.8, fx - 0.03, 1.0, zc + 0.15); }
    // the kettle counter: cupboards with doors and handles under a wood-effect worktop; a kettle, mugs, the coffee jar
    k.colliders.push({ min: new THREE.Vector3(x0 + 0.1, 0, z0 + 0.08), max: new THREE.Vector3(x0 + 1.9, 0.92, z0 + 0.6) }); k.blockers.push({ x0: x0 + 0.1, x1: x0 + 1.9, z0: z0 + 0.08, z1: z0 + 0.6, y1: 0.92 });
    Pt(bev(1.8, 0.82, 0.5, 0.008), 0xd8d8d8, KP, 0.45, x0 + 1.0, 0.43, z0 + 0.33); Pt(bev(1.84, 0.04, 0.55, 0.012, 2), 0xb08a5a, KW, 0.45, x0 + 1.0, 0.903, z0 + 0.335, [0, 0, 0], XA);
    Pt(bev(1.76, 0.08, 0.46, 0.006), 0x555555, KP, 0.3, x0 + 1.0, 0.04, z0 + 0.31);
    for (let i = 0; i < 4; i++) { const dx = x0 + 0.1 + 0.225 + i * 0.45; Pt(bev(0.44, 0.7, 0.018, 0.005), 0xe8e8e6, KP, 0.55, dx, 0.47, z0 + 0.587); Pt(bev(0.012, 0.11, 0.02, 0.005), 0xb0b8c0, KM, 0.85, dx + (i % 2 ? -0.17 : 0.17), 0.7, z0 + 0.61); }
    Pt(lathe([[0.0, 0], [0.075, 0], [0.08, 0.01], [0.08, 0.18], [0.07, 0.21], [0.03, 0.225], [0.0, 0.225]], 18), 0xeeeeee, KG, 0.75, x0 + 0.5, 0.92, z0 + 0.3);      // the kettle on its base
    Pt(new THREE.CylinderGeometry(0.09, 0.09, 0.015, 18), 0x333333, KP, 0.4, x0 + 0.5, 0.927, z0 + 0.3); Pt(new THREE.TorusGeometry(0.07, 0.014, 6, 14, Math.PI).rotateZ(-Math.PI / 2), 0x333333, KP, 0.4, x0 + 0.58, 1.04, z0 + 0.3);
    Pt(new THREE.CylinderGeometry(0.012, 0.02, 0.07, 8).rotateZ(1.0), 0xeeeeee, KG, 0.75, x0 + 0.415, 1.07, z0 + 0.3); Pt(bev(0.02, 0.03, 0.006, 0.003), 0x5ab0ff, KG, 0.9, x0 + 0.5, 0.99, z0 + 0.38);
    for (const [mx, mc] of [[0.85, 0xd32f2f], [1.0, 0xffffff], [1.12, 0x1e4ea8]]) { Pt(lathe([[0, 0], [0.038, 0], [0.04, 0.095], [0.036, 0.095], [0.034, 0.008], [0, 0.008]], 16), mc, KG, 0.8, x0 + mx, 0.92, z0 + 0.32); Pt(new THREE.TorusGeometry(0.025, 0.007, 6, 12, Math.PI).rotateZ(-Math.PI / 2), mc, KG, 0.8, x0 + mx + 0.04, 0.968, z0 + 0.32); }
    Pt(lathe([[0, 0], [0.05, 0], [0.05, 0.14], [0.045, 0.15], [0.045, 0.16], [0, 0.16]], 16), 0x3a2414, KG, 0.85, x0 + 1.35, 0.92, z0 + 0.3); Pt(lathe([[0.05, 0], [0.05, 0.03], [0, 0.035]], 16), 0xc9a24a, KM, 0.7, x0 + 1.35, 1.075, z0 + 0.3);
    k.spawns.push(new THREE.Vector3(x0 + 1.2, 1.0, z0 + 0.35));
    { const sx = (x1 - 2.4 + x1 - 0.6) / 2, L = 1.8;      // the battered sofa: a plinth, three saggy seat cushions, back cushions, rolled arms, stubby feet
      k.blockers.push({ x0: x1 - 2.4, x1: x1 - 0.6, z0: z1 - 0.9, z1: z1 - 0.1, y1: 0.45 });
      Pt(bev(L - 0.3, 0.2, 0.75, 0.03, 2), 0x2e3c44, KF, 0.1, sx, 0.2, z1 - 0.5); Pt(bev(L, 0.62, 0.2, 0.05, 2), 0x37474f, KF, 0.1, sx, 0.47, z1 - 0.2);
      for (let i = 0; i < 3; i++) { const cx = sx - 0.5 + i * 0.5; Pt(cushion(0.49, 0.14, 0.58, 0.05, 0.02 + i * 0.008), 0x3b4d57, KF, 0.12, cx, 0.36, z1 - 0.6); Pt(cushion(0.49, 0.4, 0.14, 0.06, 0.03), 0x3b4d57, KF, 0.12, cx, 0.64, z1 - 0.36, [-0.18, 0, 0]); }
      for (const sd of [-1, 1]) { Pt(bev(0.15, 0.48, 0.8, 0.05, 2), 0x37474f, KF, 0.1, sx + sd * (L / 2 - 0.075), 0.35, z1 - 0.5); Pt(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 16).rotateX(Math.PI / 2), 0x37474f, KF, 0.1, sx + sd * (L / 2 - 0.075), 0.6, z1 - 0.5); }
      for (const fx of [-L / 2 + 0.08, L / 2 - 0.08]) for (const fz of [z1 - 0.84, z1 - 0.16]) Pt(lathe([[0.025, 0], [0.03, 0.06], [0.035, 0.1]], 10), 0x3a2414, KW, 0.5, sx + fx, 0, fz); }
    if (late()) await breath(); k.label("STAFF FOOD ALLOWANCE: ONE (1) BAG OF CRISPS. RONNIE THIS MEANS YOU. — THE GAFFER", 1.3, 0.7, [x0 + 1.0, 1.6, z0 + 0.09], [0, 0, 0], { bg: '#fff', fg: '#111' });
    if (late()) await breath(); k.label('STAFF ROOM', 0.9, 0.2, [X(895) - 0.09, 2.45, Z(950)], [0, -Math.PI / 2, 0], { bg: '#1b3a2a', fg: '#d4af37', border: null, size: 60 });
    k.lamp((x0 + x1) / 2, H - 0.02, (z0 + z1) / 2, 0xffffff, 0.12);
  }
  { const x0 = X(895), x1 = X(1045), z0 = Z(975), z1 = Z(1305);
    const KEG = [[0.15, 0], [0.205, 0.0], [0.212, 0.02], [0.2, 0.04], [0.2, 0.14], [0.215, 0.15], [0.215, 0.17], [0.2, 0.18], [0.2, 0.42], [0.215, 0.43], [0.215, 0.45], [0.2, 0.46], [0.2, 0.56], [0.212, 0.58], [0.205, 0.6], [0.16, 0.6], [0.14, 0.55], [0.05, 0.545], [0, 0.545]];
    for (let i = 0; i < 12; i++) { if (late()) await breath(); const x = x1 - 0.4 - (i % 3) * 0.55, z = z0 + 0.6 + Math.floor(i / 3) * 0.7;
      Pt(lathe(KEG, 24), 0xb8bcc2, KM, 0.7, x, 0, z, [0, 0, 0], YA); k.colliders.push({ min: new THREE.Vector3(x - 0.22, 0, z - 0.22), max: new THREE.Vector3(x + 0.22, 0.6, z + 0.22) }); k.blockers.push({ x0: x - 0.22, x1: x + 0.22, z0: z - 0.22, z1: z + 0.22, y1: 0.6 });
      for (const a of [0.6, 2.2]) Pt(bev(0.09, 0.025, 0.03, 0.01), 0xa0a4aa, KM, 0.6, x + Math.cos(a) * 0.17, 0.585, z + Math.sin(a) * 0.17, [0, -a, 0]);   // handle cut-outs in the top chime
      Pt(lathe([[0.05, 0], [0.05, 0.05], [0.04, 0.06], [0.04, 0.09], [0.0, 0.09]], 14), 0x333333, KP, 0.4, x, 0.545, z); Pt(bev(0.14, 0.02, 0.025, 0.008), 0x222222, KP, 0.4, x + 0.07, 0.62, z); }   // beer kegs
    // the cellar: racking of cases and crates down the side, gas lines from every keg up to a panel of regulators, the
    // cellar cooler on the wall, stacks of empty kegs, a pallet truck, cases of crisps and wine, a mop sink, the log sheet
    // (2.31.182, the remodel) the racking: orange uprights on base plates with a tie to the wall, blue box beams, wire
    // mesh decks; on it plastic bottle crates (slotted walls, hand holds, a divider grid, bottles with crown caps),
    // taped cardboard cases (flaps, a printed panel, a hand hole), cases of crisps and wine
    const racking = () => { const ra = x0 + 0.1, rb = x0 + 0.6, za = z0 + 1.6, zb = z0 + 5.4, rc = (ra + rb) / 2, zc = (za + zb) / 2, OR = 0xff8a1f, BL = 0x2e6ab8;
      for (const z of [za, z0 + 3.5, zb]) for (const x of [ra, rb]) { Pt(bev(0.05, 2.2, 0.05, 0.004), OR, KP, 0.45, x, 1.1, z, [0, 0, 0], YA);   // uprights...
        for (let y = 0.2; y < 2.15; y += 0.1) Pt(bev(0.052, 0.025, 0.012, 0.002), 0x3a2a1a, KP, 0.2, x, y, z);                       // ...their punched slots
        Pt(bev(0.1, 0.012, 0.1, 0.002), 0x777b80, KM, 0.5, x, 0.006, z); }                                                     // base plates
      for (const z of [za, z0 + 3.5, zb]) { for (const y of [0.45, 1.1, 1.75]) Pt(bev(rb - ra, 0.03, 0.02, 0.003), OR, KP, 0.45, rc, y, z, [0, 0, 0], XA);   // the frame's cross braces
        Pt(bev(ra - x0 - 0.08, 0.04, 0.03, 0.003), 0x777b80, KM, 0.5, (x0 + 0.08 + ra) / 2, 2.1, z, [0, 0, 0], XA); }                // a tie to the wall
      for (const y of [0.1, 0.75, 1.4, 2.05]) { for (const x of [ra, rb]) Pt(bev(0.04, 0.06, zb - za, 0.004), BL, KP, 0.5, x + (x === ra ? 0.045 : -0.045), y - 0.01, zc, [0, 0, 0], ZA);   // box beams
        Pt(bev(rb - ra - 0.1, 0.006, zb - za - 0.04, 0.002), 0x9aa0a6, KM, 0.55, rc, y + 0.017, zc, [0, 0, 0], ZA);                // the mesh deck...
        for (let x = ra + 0.08; x < rb - 0.05; x += 0.05) Pt(rodZ(0.003, zb - za - 0.04, 4), 0xb8bec4, KM, 0.6, x, y + 0.023, zc, [0, 0, 0], ZA);   // ...its wires
        k.colliders.push({ min: new THREE.Vector3(ra, y - 0.02, za), max: new THREE.Vector3(rb, y + 0.02, zb) }); }
      blk(x0 + 0.08, za - 0.02, rb + 0.03, zb + 0.02, 2.2);
      const BOT = lathe([[0, 0], [0.028, 0], [0.03, 0.005], [0.03, 0.13], [0.022, 0.16], [0.012, 0.19], [0.012, 0.225], [0.014, 0.228], [0.014, 0.234], [0, 0.236]], 10);
      const box = (z, y, w, h, col, tape, panel) => { const bx = rc;                                                             // a cardboard case
        Pt(bev(0.42, h, w, 0.006), col, KP, 0.15, bx, y + h / 2, z + w / 2, [0, 0, 0], XA);
        Pt(bev(0.425, 0.002, 0.004, 0.001), 0x3a2a1a, KP, 0.1, bx, y + h, z + w / 2);                                          // the seam between the flaps
        Pt(bev(0.43, 0.004, 0.05, 0.001), tape, KP, 0.5, bx, y + h + 0.0005, z + w / 2, [0, 0, 0], XA);                         // the tape over it...
        for (const e of [-1, 1]) Pt(bev(0.004, 0.08, 0.05, 0.001), tape, KP, 0.5, bx + e * 0.211, y + h - 0.04, z + w / 2);        // ...down the ends
        Pt(bev(0.004, h * 0.45, w * 0.6, 0.002), panel, KP, 0.2, bx - 0.212, y + h * 0.45, z + w / 2);                         // a printed panel on the end
        Pt(bev(0.004, 0.03, 0.09, 0.012), 0x2a1a0a, KP, 0.1, bx - 0.211, y + h - 0.06, z + w / 2); };                          // a hand hole
      let ci = 0; for (const y0 of [0.12, 0.77, 1.42]) for (let z = z0 + 1.7; z < z0 + 5.2; z += 0.42, ci++) { const t = ci % 4, y = y0 + 0.008;
        if (t === 0) { const CG = 0x1e6a32, h = 0.26;                                                                          // a crate of bottles
          Pt(bev(0.4, 0.02, 0.34, 0.004), CG, KP, 0.35, rc, y + 0.01, z + 0.18);
          for (const e of [-1, 1]) { Pt(bev(0.015, h, 0.36, 0.004), CG, KP, 0.35, rc + e * 0.2, y + h / 2, z + 0.18); Pt(bev(0.42, h, 0.015, 0.004), CG, KP, 0.35, rc, y + h / 2, z + 0.18 + e * 0.173);
            Pt(bev(0.017, 0.03, 0.12, 0.01), 0x0c2a14, KP, 0.2, rc + e * 0.2, y + h - 0.045, z + 0.18);                       // hand holds
            for (let s = 0; s < 3; s++) Pt(bev(0.12, 0.1, 0.017, 0.006), 0x0c2a14, KP, 0.2, rc - 0.13 + s * 0.13, y + 0.1, z + 0.18 + e * 0.173); }   // slots
          for (const dx of [-0.067, 0.067]) Pt(bev(0.006, 0.17, 0.33, 0.002), CG, KP, 0.35, rc + dx, y + 0.105, z + 0.18);         // the divider grid
          Pt(bev(0.39, 0.17, 0.006, 0.002), CG, KP, 0.35, rc, y + 0.105, z + 0.18);
          for (let i = 0; i < 6; i++) { const bx = rc - 0.133 + (i % 3) * 0.133, bz = z + 0.095 + Math.floor(i / 3) * 0.17;
            Pt(BOT.clone(), 0x2a4a1e, KG, 0.85, bx, y + 0.02, bz); Pt(lathe([[0, 0], [0.0145, 0], [0.0145, 0.008], [0, 0.009]], 10), 0xc9a24a, KM, 0.7, bx, y + 0.252, bz); } }   // bottles, crown caps
        else if (t === 1) box(z, y, 0.36, 0.3, 0xc8a070, 0xd8c8a0, 0xf0e8d0);                                                   // cases
        else if (t === 2) box(z, y, 0.36, 0.28, 0xd8202a, 0xe8e8e8, 0xffd400);                                                   // crisps
        else box(z, y, 0.36, 0.32, 0x7a1a2a, 0xd8c8a0, 0xf0e8d0); } };                                                           // wine
    if (late()) await breath(); racking();
    // the gas: a white board on stand-offs carrying the regulators (bodies, gauges with dials, knobs, outlets on a
    // manifold), a line to each keg in a steel tray along the ceiling
    const gasPanel = () => { const px = x1 - 0.08, pz0 = z0 + 0.1, pz1 = z0 + 1.4, pc = (pz0 + pz1) / 2;
      Pt(bev(0.02, 0.8, pz1 - pz0, 0.004), 0xe8e8e8, KP, 0.4, px - 0.03, 1.7, pc, [0, 0, 0], ZA);                                   // the board...
      for (const y of [1.36, 2.04]) for (const z of [pz0 + 0.05, pz1 - 0.05]) Pt(rodX(0.008, 0.02, 8), 0x9aa0a6, KM, 0.7, px - 0.01, y, z);   // ...on stand-offs
      Pt(rodZ(0.012, pz1 - pz0 - 0.1, 10), 0xc9a24a, KM, 0.75, px - 0.07, 1.6, pc, [0, 0, 0], ZA);                                 // the manifold
      for (let i = 0; i < 6; i++) { const z = z0 + 0.25 + i * 0.2;
        Pt(rodX(0.016, 0.06, 10), 0xc9a24a, KM, 0.75, px - 0.07, 1.78, z);                                                     // a regulator body...
        Pt(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 8), 0xc9a24a, KM, 0.75, px - 0.07, 1.69, z);                         // ...down to the manifold
        Pt(lathe([[0, 0], [0.035, 0], [0.04, 0.005], [0.04, 0.03], [0, 0.03]], 16).rotateZ(Math.PI / 2), 0xc8ccd0, KM, 0.8, px - 0.07, 1.835, z);   // the gauge...
        Pt(new THREE.CircleGeometry(0.034, 16).rotateY(-Math.PI / 2), 0xffffff, KG, 0.6, px - 0.101, 1.835, z);                // ...its dial
        Pt(bev(0.002, 0.026, 0.003, 0.001), 0xd32f2f, KP, 0.4, px - 0.102, 1.845, z + 0.005, [0.5, 0, 0]);                     // ...its needle
        Pt(lathe([[0, 0], [0.018, 0], [0.018, 0.02], [0.012, 0.026], [0, 0.026]], 12).rotateZ(Math.PI / 2), 0x222222, KP, 0.4, px - 0.1, 1.78, z); }   // the knob
      k.colliders.push({ min: new THREE.Vector3(px - 0.14, 1.3, pz0), max: new THREE.Vector3(px, 2.1, pz1) });
      // the tray along the ceiling, over the keg rows to the board
      Pt(bev(x1 - 0.08 - (x1 - 1.6), 0.008, 0.2, 0.002), 0x9aa0a6, KM, 0.55, (x1 - 0.08 + x1 - 1.6) / 2, H - 0.2, z0 + 1.2, [0, 0, 0], XA);
      for (const e of [-1, 1]) Pt(bev(x1 - 0.08 - (x1 - 1.6), 0.05, 0.006, 0.002), 0x9aa0a6, KM, 0.55, (x1 - 0.08 + x1 - 1.6) / 2, H - 0.18, z0 + 1.2 + e * 0.097, [0, 0, 0], XA);
      for (const x of [x1 - 1.4, x1 - 0.7]) Pt(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 6), 0x777b80, KM, 0.6, x, H - 0.1, z0 + 1.2);   // its hangers
      Pt(bev(0.006, H - 0.2 - 2.05, 0.2, 0.002), 0x9aa0a6, KM, 0.55, px - 0.02, (H - 0.2 + 2.05) / 2, z0 + 1.2 - 0.3);           // and down the wall to the board
      for (let i = 0; i < 12; i++) { const kx = x1 - 0.4 - (i % 3) * 0.55, kz = z0 + 0.6 + Math.floor(i / 3) * 0.7, col = [0x1e88e5, 0xd32f2f, 0xffd400, 0x2e7d32][i % 4];
        Pt(new THREE.CylinderGeometry(0.008, 0.008, H - 0.2 - 0.63, 6), col, KP, 0.6, kx + 0.04, (0.63 + H - 0.2) / 2, kz);     // up from the coupler...
        const dz = z0 + 1.2 - 0.08 + (i % 6) * 0.03 - kz; Pt(rodZ(0.008, Math.abs(dz) + 0.016, 6), col, KP, 0.6, kx + 0.04, H - 0.2, kz + dz / 2); }   // ...and over into the tray
    };
    if (late()) await breath(); gasPanel();
    // the cellar cooler, a thermometer, the log sheet on a clipboard
    R(x1 - 0.5, z1 - 1.6, x1 - 0.08, z1 - 0.6, 0.6, H - 0.4, 0xd8dce0); for (let i = 0; i < 8; i++) R(x1 - 0.51, z1 - 1.55 + i * 0.12, x1 - 0.5, z1 - 1.5 + i * 0.12, 0.45, H - 0.4, 0x8a9098);
    k.box(0.02, 0.2, 0.06, x1 - 0.09, 1.5, z1 - 2.0, 0xffffff); k.box(0.005, 0.15, 0.01, x1 - 0.102, 1.5, z1 - 2.0, 0xd32f2f);
    k.box(0.02, 0.32, 0.24, x1 - 0.09, 1.3, z1 - 2.5, 0x8a5a2a); k.label('CELLAR LOG: 11°C. LINES CLEANED. RONNIE FOUND ASLEEP ON KEG 4.', 0.2, 0.24, [x1 - 0.1015, 1.28, z1 - 2.5], [0, -Math.PI / 2, 0], { bg: '#fff', fg: '#111', border: null, size: 92 });
    // empty kegs stacked on their sides by the door out, a pallet truck, a mop sink, a hose reel, a bin of empties
    for (let i = 0; i < 4; i++) { const g = lathe(KEG, 24); g.translate(0, -0.3, 0); g.rotateZ(Math.PI / 2); Pt(g, 0x9aa0a6, KM, 0.6, x1 - 0.7, 0.215 + Math.floor(i / 2) * 0.43, z1 - 0.3 - (i % 2) * 0.46, [0, 0, 0], XA); }
    blk(x1 - 1.02, z1 - 0.8, x1 - 0.38, z1 - 0.05, 0.9);
    R(x0 + 1.2, z1 - 0.8, x0 + 1.6, z1 - 0.2, 0.1, 0.06, 0xd32f2f); R(x0 + 1.2, z1 - 0.8, x0 + 1.26, z1 - 0.2, 1.1, 0.55, 0xd32f2f); blk(x0 + 1.2, z1 - 0.8, x0 + 1.6, z1 - 0.2, 1.1);   // pallet truck
    R(x0 + 0.1, z0 + 0.9, x0 + 0.6, z0 + 1.4, 0.45, 0.225, 0xc8ccd0, { block: true }); k.cyl(0.012, 0.012, 0.3, x0 + 0.15, 0.6, z0 + 1.15, 0xd0d0d0, 6);   // mop sink
    { const hr = new THREE.TorusGeometry(0.16, 0.03, 6, 16); hr.rotateY(Math.PI / 2); k.parts.push(part(hr, 0x2e7d32, [x0 + 0.04, 1.3, z0 + 1.15])); }
    k.cyl(0.2, 0.18, 0.6, x1 - 2.3, 0.3, z0 + 0.35, 0x37474f, 12, { block: true }); for (let i = 0; i < 6; i++) k.cyl(0.025, 0.025, 0.2, x1 - 2.36 + (i % 3) * 0.06, 0.66, z0 + 0.3 + Math.floor(i / 3) * 0.08, 0x1e5a24, 6);
    k.light((x0 + x1) / 2, 2.6, (z0 + z1) / 2, 0xf4f8ff, 2.5, 7);
    for (let i = 0; i < 3; i++) { const gx = x0 + 0.35 + i * 0.3, gz = z0 + 0.4;     // gas cylinders: domed shoulder, a neck ring, the valve and its handwheel
      Pt(lathe([[0.11, 0], [0.12, 0.02], [0.12, 0.78], [0.1, 0.84], [0.05, 0.88], [0.035, 0.9]], 18), 0x1565c0, KP, 0.55, gx, 0, gz); k.blockers.push({ x0: gx - 0.12, x1: gx + 0.12, z0: gz - 0.12, z1: gz + 0.12, y1: 0.9 });
      Pt(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 12), 0x9aa0a6, KM, 0.6, gx, 0.9, gz); Pt(lathe([[0.016, 0], [0.016, 0.06], [0.01, 0.07]], 10), 0xc9a24a, KM, 0.8, gx, 0.91, gz);
      Pt(new THREE.TorusGeometry(0.028, 0.005, 5, 14).rotateX(Math.PI / 2), 0x222222, KP, 0.4, gx, 0.98, gz); Pt(rodX(0.009, 0.05, 8), 0xc9a24a, KM, 0.8, gx + 0.03, 0.95, gz); }
    if (late()) await breath(); k.label('BEER KEGS — RONNIE IS NOT A KEG. STOP LYING DOWN IN HERE.', 1.4, 0.4, [x1 - 0.1, 1.8, (z0 + z1) / 2], [0, -Math.PI / 2, 0], { bg: '#fff', fg: '#111', border: '#c0392b', size: 36 });
    k.label('BACK ROOM', 0.9, 0.25, [x0 - 0.1, 2.4, Z(1268)], [0, -Math.PI / 2, 0], { bg: '#1b3a2a', fg: '#d4af37', border: null, size: 60 });
    k.lamp((x0 + x1) / 2, H - 0.02, (z0 + z1) / 2, 0xffffff, 0.1);
  }

  // ================================================================ kitchen: a proper working pub kitchen
  // (2.31.188, the remodel): brushed-steel catering units on square legs with bullet feet, worktops with a rolled
  // marine edge and an upstand, pressed door fronts with pull handles on stand-offs; the range (cast-iron pan
  // supports, burner crowns and enamel caps, ribbed knobs with pointers, an oven door with its window and a towel-bar
  // handle), a griddle with splash guards and a fat trough, a chargrill, twin fryers (wire baskets, a hanger bar, the
  // thermostat), a bain-marie of gastronorm pots with ladles, a baffle-filter canopy with sealed lights and its duct;
  // a sink unit with two bowls, a pre-rinse arm on its spring, a pass-through dishwasher, a hand basin with knee
  // valve, soap and towels; upright fridges with gaskets, hinges and bar handles, a chest freezer; the pass with
  // heat lamps, under-counter fridges, the ticket rail; wire racking; the island with its undershelf and pan rack
  { const x0 = X(0) + 0.08, x1 = X(195) - 0.08, z0 = Z(605) + 0.08, z1 = Z(1060) - 0.08, SS = 0xc8ccd2, SSD = 0x9aa0a8, SSL = 0xdfe2e6;
    const doorZ0 = Z(990), doorZ1 = Z(1035), IRON = 0x1c1c1c, BLKP = 0x161616, CAP = 0x2a2a2a;
    const glowM = new Map(), glow = (g, x, y, z, col) => { if (!glowM.has(col)) glowM.set(col, []); g.translate(x, y, z); glowM.get(col).push(g); };
    // a bevelled box by its extents (steel unless told), rods along x / y / z, a turned part standing up
    const SB = (a0, b0, a1, b1, y0, y1, c = SS, gl = 0.65, r = 0.004, kd = KM) => Pt(bev(a1 - a0, y1 - y0, b1 - b0, r), c, kd, gl, (a0 + a1) / 2, (y0 + y1) / 2, (b0 + b1) / 2);
    const RX = (r, a0, a1, y, z, c = SSL, gl = 0.75, seg = 8, kd = KM) => Pt(rodX(r, a1 - a0, seg), c, kd, gl, (a0 + a1) / 2, y, z, [0, 0, 0], XA);
    const RY = (r, y0, y1, x, z, c = SSL, gl = 0.75, seg = 8, kd = KM) => Pt(new THREE.CylinderGeometry(r, r, y1 - y0, seg), c, kd, gl, x, (y0 + y1) / 2, z, [0, 0, 0], YA);
    const RZ = (r, b0, b1, x, y, c = SSL, gl = 0.75, seg = 8, kd = KM) => Pt(rodZ(r, b1 - b0, seg), c, kd, gl, x, y, (b0 + b1) / 2, [0, 0, 0], ZA);
    const TU = (pts, seg, c, kd, gl, x, y, z, rot = [0, 0, 0]) => Pt(lathe(pts, seg), c, kd, gl, x, y, z, rot);
    // a square steel leg on a bullet foot (adjustable), up to y1
    const leg = (x, z, y1, c = SSD) => { SB(x - 0.018, z - 0.018, x + 0.018, z + 0.018, 0.045, y1, c, 0.6, 0.004); TU([[0, 0], [0.012, 0], [0.024, 0.03], [0.022, 0.045], [0, 0.045]], 10, SSL, KM, 0.75, x, 0, z); };
    // a ribbed control knob on a front facing dir (+1: +x, -1: -x), its pointer turned to `a`
    const knob = (x, y, z, dir, a = 0.6, col = BLKP) => { const r = [0, 0, -dir * Math.PI / 2];
      Pt(lathe([[0, 0], [0.026, 0], [0.027, 0.004], [0.022, 0.01], [0.018, 0.014], [0.018, 0.03], [0.016, 0.034], [0, 0.035]], 12), col, KP, 0.55, x, y, z, r);
      Pt(lathe([[0.03, 0], [0.034, 0.002], [0.034, 0.004], [0.03, 0.005]], 16), SSL, KM, 0.8, x, y, z, r);                           // the chrome bezel ring on the panel
      Pt(bev(0.006, 0.028, 0.006, 0.002), 0xf2f2f2, KP, 0.4, x + dir * 0.036, y + Math.cos(a) * 0.006, z + Math.sin(a) * 0.006, [a, 0, 0]); };
    // a pull handle on two stand-offs, upright (along y) or along z, on a front facing dir
    const pullY = (x, z, ya, yb, dir, c = SSL) => { RY(0.008, ya, yb, x + dir * 0.034, z, c, 0.85, 10); for (const y of [ya + 0.02, yb - 0.02]) Pt(rodX(0.006, 0.034, 8), c, KM, 0.85, x + dir * 0.017, y, z); for (const y of [ya, yb]) Pt(new THREE.SphereGeometry(0.009, 8, 6), c, KM, 0.85, x + dir * 0.034, y, z); };
    const pullZ = (x, y, za, zb, dir, c = SSL) => { RZ(0.008, za, zb, x + dir * 0.034, y, c, 0.85, 10); for (const z of [za + 0.02, zb - 0.02]) Pt(rodX(0.006, 0.034, 8), c, KM, 0.85, x + dir * 0.017, y, z); for (const z of [za, zb]) Pt(new THREE.SphereGeometry(0.009, 8, 6), c, KM, 0.85, x + dir * 0.034, y, z); };
    // a pressed steel door on a front at x facing dir: the leaf with a rounded edge, a pressed panel in it, hinge pins, its pull
    const sDoor = (x, za, zb, ya, yb, dir, hinge = -1, pull = true) => { SB(Math.min(x, x + dir * 0.018), za + 0.004, Math.max(x, x + dir * 0.018), zb - 0.004, ya, yb, SSL, 0.7, 0.006);
      SB(Math.min(x + dir * 0.018, x + dir * 0.021), za + 0.05, Math.max(x + dir * 0.018, x + dir * 0.021), zb - 0.05, ya + 0.05, yb - 0.05, SS, 0.6, 0.006);
      const hz = hinge < 0 ? za + 0.008 : zb - 0.008; for (const y of [ya + 0.06, yb - 0.06]) RY(0.006, y - 0.03, y + 0.03, x + dir * 0.01, hz, SSD, 0.7, 8);
      if (pull) pullY(x + dir * 0.018, hinge < 0 ? zb - 0.05 : za + 0.05, (ya + yb) / 2 - 0.12, (ya + yb) / 2 + 0.12, dir); };
    // a catering unit along the outside wall (x0), front at x0 + d: carcass on legs, a worktop with a rolled marine edge
    // and an upstand against the wall; collides as one block
    const unit = (za, zb, h = 0.9, d = 0.72, upstand = 0.12, top = true) => { const T = h + 0.03, fx = x0 + d;
      solid(x0, za, fx + 0.02, zb, 0, T);
      if (top) SB(x0, za + 0.002, fx + 0.02, zb - 0.002, T - 0.03, T, SSL, 0.75, 0.006);
      RZ(0.009, za + 0.006, zb - 0.006, fx + 0.011, T - 0.004, SSL, 0.85, 10);
      if (upstand) SB(x0, za + 0.002, x0 + 0.018, zb - 0.002, T - 0.005, T + upstand, SSL, 0.75, 0.004);
      SB(x0 + 0.01, za + 0.006, fx - 0.004, zb - 0.006, 0.16, top ? T - 0.03 : T - 0.13, SS, 0.6, 0.006);
      for (const z of [za + 0.035, zb - 0.035]) for (const x of [x0 + 0.06, fx - 0.035]) leg(x, z, 0.165);
      return { T, fx }; };
    // red quarry tiles, white tiles to 1.8m on every wall (a steel-capped edge along their top), a coved steel kick
    // strip round the floor, batten lights with opal diffusers
    k.floor(x0 - 0.08, z0 - 0.08, x1 + 0.08, z1 + 0.08, tileTex('#a04a32', '#94442e', '#6a2e1e', 48), 0.004, 0.5);
    clad(x0, z0, X(95), z0 + 0.02, KTILE, 1.8, 0.3); clad(X(143), z0, x1, z0 + 0.02, KTILE, 1.8, 0.3); clad(x0, z0, x0 + 0.02, z1, KTILE, 1.8, 0.3); clad(x0, z1 - 0.02, x1, z1, KTILE, 1.8, 0.3);
    clad(x1 - 0.02, z0, x1, doorZ0 - 0.1, KTILE, 1.8, 0.3); clad(x1 - 0.02, doorZ1 + 0.1, x1, z1, KTILE, 1.8, 0.3);
    for (const [a, b] of [[x0, X(95) - 0.04], [X(143) + 0.04, x1]]) { SB(a, z0 + 0.02, b, z0 + 0.035, 1.79, 1.815, SSL, 0.75, 0.004); SB(a, z0, b, z0 + 0.03, 0.02, 0.1, SSD, 0.6, 0.004); RX(0.012, a, b, 0.012, z0 + 0.03, SSD, 0.6, 6); }
    { SB(x0 + 0.02, z0, x0 + 0.035, z1, 1.79, 1.815, SSL, 0.75, 0.004); SB(x0, z0, x0 + 0.03, z1, 0.02, 0.1, SSD, 0.6, 0.004); RZ(0.012, z0, z1, x0 + 0.03, 0.012, SSD, 0.6, 6);
      SB(x0, z1 - 0.035, x1, z1 - 0.02, 1.79, 1.815, SSL, 0.75, 0.004); SB(x0, z1 - 0.03, x1, z1, 0.02, 0.1, SSD, 0.6, 0.004); RX(0.012, x0, x1, 0.012, z1 - 0.03, SSD, 0.6, 6);
      for (const [a, b] of [[z0, doorZ0 - 0.1], [doorZ1 + 0.1, z1]]) SB(x1 - 0.035, a, x1 - 0.02, b, 1.79, 1.815, SSL, 0.75, 0.004); }
    for (let z = z0 + 1.2; z < z1; z += 2.4) { const cx = (x0 + x1) / 2;
      SB(cx - 0.06, z - 0.66, cx + 0.06, z + 0.66, H - 0.05, H, 0xf2f2f0, 0.5, 0.008, KP);                                      // the batten
      if (late()) await breath(); Pt(new THREE.CylinderGeometry(0.06, 0.06, 1.24, 12, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), 0xfafaf8, KG, 0.6, cx, H - 0.05, z);   // the opal diffuser
      for (const e of [-1, 1]) Pt(bev(0.13, 0.065, 0.02, 0.006), 0xe8e8e6, KP, 0.5, cx, H - 0.05, z + e * 0.63);
      k.lamp(cx, H - 0.08, z, 0xf4fbff, 0.09, false); }
    k.pool((x0 + x1) / 2, 0, (z0 + z1) / 2, 5, 0xf4fbff); k.light((x0 + x1) / 2, 2.6, (z0 + z1) / 2, 0xf8fbff, 3, 9);
    // ---- the cook line down the outside wall, under a big steel canopy
    // the 6-burner range, an oven under it
    { const { T, fx } = unit(z0, z0 + 1.0);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const bx = x0 + 0.2 + c * 0.32, bz = z0 + 0.18 + r * 0.32;
        TU([[0.1, 0], [0.1, 0.004], [0.06, 0.004], [0.055, -0.01], [0, -0.01]], 16, 0x3a3a3a, KM, 0.4, bx, T, bz);              // the spillage bowl, sunk in the top
        TU([[0, 0], [0.05, 0], [0.05, 0.012], [0.046, 0.016], [0.04, 0.016], [0.038, 0.02], [0, 0.02]], 16, 0x5a4a3a, KM, 0.35, bx, T, bz);   // the brass burner crown
        for (let p = 0; p < 12; p++) { const a = p / 12 * Math.PI * 2; Pt(new THREE.BoxGeometry(0.006, 0.006, 0.006), 0x0a0a0a, KP, 0.2, bx + Math.cos(a) * 0.05, T + 0.008, bz + Math.sin(a) * 0.05); }   // its flame ports
        TU([[0, 0], [0.042, 0], [0.044, 0.004], [0.036, 0.01], [0, 0.012]], 16, CAP, KG, 0.75, bx, T + 0.02, bz);              // the enamel cap
        // the cast-iron pan support: a square frame on four little feet, four fingers in to the burner
        for (const s of [-1, 1]) { SB(bx - 0.145, bz + s * 0.145 - 0.009, bx + 0.145, bz + s * 0.145 + 0.009, T + 0.03, T + 0.045, IRON, 0.25, 0.004); SB(bx + s * 0.145 - 0.009, bz - 0.136, bx + s * 0.145 + 0.009, bz + 0.136, T + 0.03, T + 0.045, IRON, 0.25, 0.004); }
        for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2, cx2 = bx + Math.cos(a) * 0.105, cz2 = bz + Math.sin(a) * 0.105; Pt(bev(0.08, 0.014, 0.012, 0.004), IRON, KM, 0.25, cx2, T + 0.052, cz2, [0, -a, 0]);
          Pt(bev(0.012, 0.03, 0.012, 0.003), IRON, KM, 0.25, bx + Math.cos(a) * 0.145, T + 0.015, bz + Math.sin(a) * 0.145); } }
      // the control panel along the front: six ribbed knobs, a pilot light; the oven door with its window and towel-bar handle
      SB(fx - 0.004, z0 + 0.01, fx + 0.012, z0 + 0.99, 0.78, T - 0.035, SSL, 0.7, 0.004);
      for (let i = 0; i < 6; i++) knob(fx + 0.012, 0.85, z0 + 0.12 + i * 0.15, 1, 0.4 + i * 0.5);
      Pt(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8).rotateZ(Math.PI / 2), 0xff6a20, KG, 0.9, fx + 0.018, 0.85, z0 + 0.93);
      sDoor(fx, z0 + 0.06, z0 + 0.94, 0.2, 0.74, 1, -1, false);
      SB(fx + 0.02, z0 + 0.25, fx + 0.024, z0 + 0.75, 0.36, 0.6, 0x1a2228, 0.95, 0.01, KG);                                   // the window
      Pt(rodZ(0.011, 0.66, 12), SSL, KM, 0.85, fx + 0.07, 0.69, z0 + 0.5); for (const e of [-0.3, 0.3]) Pt(rodX(0.008, 0.05, 8), SSL, KM, 0.85, fx + 0.045, 0.69, z0 + 0.5 + e);   // the towel bar
      // pots and pans on the hobs: a stock pot of gravy, a pan of chips water, beans in a frying pan
      for (const [c, r, col, hh, fill] of [[0, 0, 0xb8bcc2, 0.22, 0x6a3a1a], [1, 1, 0xb8bcc2, 0.16, 0xe8e0c8], [0, 2, 0x2a2a2a, 0.05, 0xd06a20]]) { const bx = x0 + 0.2 + c * 0.32, bz = z0 + 0.18 + r * 0.32, y = T + 0.06, R2 = hh > 0.1 ? 0.13 : 0.12;
        TU([[0, 0], [R2 - 0.01, 0], [R2, 0.01], [R2, hh - 0.006], [R2 + 0.006, hh], [R2 - 0.004, hh], [R2 - 0.006, hh - 0.01], [R2 - 0.006, 0.012], [0, 0.012]], 20, col, KM, 0.7, bx, y, bz);
        TU([[0, 0], [R2 - 0.007, 0], [R2 - 0.007, 0.004], [0, 0.004]], 20, fill, KG, 0.6, bx, y + hh - 0.03, bz);
        if (hh > 0.1) for (const s of [-1, 1]) { Pt(new THREE.TorusGeometry(0.03, 0.006, 6, 10, Math.PI).rotateZ(-Math.PI / 2), col, KM, 0.7, bx, y + hh - 0.035, bz + s * (R2 + 0.002), [0, s > 0 ? 0 : Math.PI, 0]); }
        else { Pt(bev(0.22, 0.018, 0.03, 0.007), BLKP, KP, 0.4, bx + 0.22, y + hh - 0.01, bz, [0, 0, 0.12]); for (const e of [-0.008, 0.008]) Pt(new THREE.SphereGeometry(0.006, 6, 4), SSL, KM, 0.8, bx + R2 + 0.006, y + hh - 0.02, bz + e); } }
      // the backguard and flue riser
      SB(x0 + 0.018, z0 + 0.01, x0 + 0.06, z0 + 0.99, T, T + 0.3, SS, 0.6, 0.006); for (let i = 0; i < 8; i++) SB(x0 + 0.06, z0 + 0.08 + i * 0.11, x0 + 0.064, z0 + 0.14 + i * 0.11, T + 0.24, T + 0.26, 0x111111, 0.2, 0.003, KP); }
    // the griddle (splash guards, a fat trough and its drawer) and the chargrill, burgers and a steak cooking
    { const { T, fx } = unit(z0 + 1.0, z0 + 1.9, 0.9, 0.72, 0);
      SB(x0 + 0.06, z0 + 1.04, x0 + 0.62, z0 + 1.44, T, T + 0.018, 0x2e2e30, 0.55, 0.004);                                     // the griddle plate
      SB(x0 + 0.018, z0 + 1.02, x0 + 0.06, z0 + 1.88, T, T + 0.32, SS, 0.6, 0.006);                                            // the back splash
      for (const z of [z0 + 1.02, z0 + 1.46]) SB(x0 + 0.06, z - 0.01, x0 + 0.62, z + 0.01, T, T + 0.1, SSL, 0.7, 0.004);   // its side guards
      SB(x0 + 0.62, z0 + 1.04, x0 + 0.68, z0 + 1.44, T - 0.01, T + 0.012, SSD, 0.6, 0.004); SB(x0 + 0.63, z0 + 1.06, x0 + 0.67, z0 + 1.42, T + 0.012, T + 0.013, 0x1a1a1a, 0.3, 0.001);   // the fat trough
      SB(fx, z0 + 1.1, fx + 0.03, z0 + 1.38, 0.66, 0.74, SSL, 0.7, 0.006); pullZ(fx + 0.03, 0.7, z0 + 1.18, z0 + 1.3, 1);             // the fat drawer
      for (let i = 0; i < 6; i++) { const px = x0 + 0.2 + (i % 3) * 0.17, pz = z0 + 1.15 + Math.floor(i / 3) * 0.17;
        TU([[0, 0], [0.048, 0], [0.052, 0.006], [0.05, 0.014], [0.044, 0.018], [0, 0.019]], 14, 0x5a2e14, KF, 0.35, px, T + 0.018, pz); }   // burgers
      Pt(bev(0.12, 0.003, 0.1, 0.001), SSL, KM, 0.8, x0 + 0.38, T + 0.022, z0 + 1.6 - 0.24, [0, 0.4, 0]); Pt(bev(0.2, 0.016, 0.03, 0.007), 0x2a1a10, KW, 0.4, x0 + 0.5, T + 0.03, z0 + 1.37, [0, 0.4, 0.12]);   // the spatula
      // the chargrill: cast bars over the radiants, guards, a trough, the coals glowing up through
      for (let i = 0; i < 9; i++) SB(x0 + 0.08, z0 + 1.5 + i * 0.04, x0 + 0.66, z0 + 1.52 + i * 0.04, T + 0.004, T + 0.02, IRON, 0.3, 0.004);
      for (const z of [z0 + 1.48, z0 + 1.88]) SB(x0 + 0.06, z - 0.01, x0 + 0.66, z + 0.01, T, T + 0.08, SSL, 0.7, 0.004);
      SB(x0 + 0.66, z0 + 1.48, x0 + 0.7, z0 + 1.88, T - 0.008, T + 0.012, SSD, 0.6, 0.004);
      glow(new THREE.BoxGeometry(0.56, 0.006, 0.34), x0 + 0.37, T - 0.002, z0 + 1.68, 0xff4a10);
      for (let i = 0; i < 7; i++) glow(new THREE.ConeGeometry(0.015, 0.06, 5), x0 + 0.14 + i * 0.075, T + 0.04, z0 + 1.56 + (i % 3) * 0.1, i % 2 ? 0xffb020 : 0xff6a10);
      k.lamp(x0 + 0.37, 1.0, z0 + 1.68, 0xff5a20, 0.05);
      if (late()) await breath(); Pt(bev(0.18, 0.02, 0.1, 0.008), 0x6a2a14, KF, 0.35, x0 + 0.27, T + 0.03, z0 + 1.61); for (let i = 0; i < 3; i++) SB(x0 + 0.19 + i * 0.06, z0 + 1.57, x0 + 0.2 + i * 0.06, z0 + 1.65, T + 0.04, T + 0.041, 0x1a0a04, 0.2, 0.0004, KF);   // the steak and its bar marks
      for (const z of [z0 + 1.72, z0 + 1.8]) TU([[0, 0], [0.044, 0], [0.047, 0.006], [0.045, 0.014], [0, 0.016]], 14, 0x5a2e14, KF, 0.35, x0 + 0.5, T + 0.02, z);
      for (let i = 0; i < 4; i++) knob(fx + 0.012, 0.85, z0 + 1.1 + i * 0.22, 1, 1.0 + i * 0.4);
      SB(fx - 0.004, z0 + 1.01, fx + 0.012, z0 + 1.89, 0.78, T - 0.035, SSL, 0.7, 0.004); sDoor(fx, z0 + 1.02, z0 + 1.45, 0.2, 0.74, 1, -1); sDoor(fx, z0 + 1.45, z0 + 1.88, 0.2, 0.74, 1, 1);
      k.label('CHARGRILL', 0.22, 0.05, [fx + 0.025, 0.86, z0 + 1.45], [0, Math.PI / 2, 0], { bg: '#222', fg: '#ff8a40', border: null, size: 84 }); }
    // twin deep-fat fryers: the oil in the tanks, wire baskets (one up draining, one down), the hanger bar, thermostats
    { const { T, fx } = unit(z0 + 1.9, z0 + 2.75, 0.95, 0.72, 0, false);
      { const c = k.colliders[k.colliders.length - 1]; c.max.y = T - 0.065;      // (the fryer: food dropped in lands on the oil, not on the air over it; the top round the tanks stays solid)
        for (const [a, b, z1, z2] of [[x0, x0 + 0.1, z0 + 1.902, z0 + 2.748], [x0 + 0.62, fx + 0.02, z0 + 1.902, z0 + 2.748], [x0 + 0.1, x0 + 0.62, z0 + 1.902, z0 + 1.94], [x0 + 0.1, x0 + 0.62, z0 + 2.26, z0 + 2.36], [x0 + 0.1, x0 + 0.62, z0 + 2.68, z0 + 2.748]])
          k.colliders.push({ min: new THREE.Vector3(a, T - 0.13, z1), max: new THREE.Vector3(b, T, z2) }); }
      SB(x0, z0 + 1.902, x0 + 0.1, z0 + 2.748, T - 0.13, T, SSL, 0.75, 0.006); SB(x0 + 0.62, z0 + 1.902, fx + 0.02, z0 + 2.748, T - 0.13, T, SSL, 0.75, 0.006);   // the top, round the two tanks
      for (const [a, b] of [[z0 + 1.902, z0 + 1.94], [z0 + 2.26, z0 + 2.36], [z0 + 2.68, z0 + 2.748]]) SB(x0 + 0.1, a, x0 + 0.62, b, T - 0.13, T, SSL, 0.75, 0.004);
      SB(x0 + 0.018, z0 + 1.91, x0 + 0.08, z0 + 2.74, T, T + 0.36, SS, 0.6, 0.006);                                            // the flue box at the back
      for (let i = 0; i < 6; i++) SB(x0 + 0.08, z0 + 1.98 + i * 0.12, x0 + 0.084, z0 + 2.04 + i * 0.12, T + 0.3, T + 0.32, 0x111111, 0.2, 0.003, KP);
      RZ(0.009, z0 + 1.93, z0 + 2.72, x0 + 0.1, T + 0.26, SSL, 0.85); for (const z of [z0 + 1.93, z0 + 2.72]) Pt(rodX(0.007, 0.03, 8), SSL, KM, 0.85, x0 + 0.085, T + 0.26, z);   // the basket hanger
      for (const [dz, up] of [[0.2, true], [0.62, false]]) { const zc = z0 + 1.9 + dz;
        for (const s of [-1, 1]) SB(x0 + 0.1, zc + s * 0.16 - 0.012, x0 + 0.62, zc + s * 0.16 + 0.012, T - 0.002, T + 0.01, SSL, 0.75, 0.004);   // the tank's rim
        for (const x of [x0 + 0.1, x0 + 0.62]) SB(x - 0.012, zc - 0.148, x + 0.012, zc + 0.148, T - 0.002, T + 0.01, SSL, 0.75, 0.004);
        SB(x0 + 0.112, zc - 0.148, x0 + 0.608, zc + 0.148, T - 0.07, T - 0.06, 0xd09a30, 0.9, 0.002, KG); for (const s of [-1, 1]) SB(x0 + 0.1, zc + s * 0.154 - 0.006, x0 + 0.62, zc + s * 0.154 + 0.006, T - 0.12, T, SS, 0.6, 0.002); for (const x of [x0 + 0.106, x0 + 0.614]) SB(x - 0.006, zc - 0.16, x + 0.006, zc + 0.16, T - 0.12, T, SS, 0.6, 0.002);                       // the oil
        // a wire basket: its rim, the mesh walls (a frame, wires), the handle with its grip and the hook at the back
        const by = up ? T + 0.16 : T - 0.05, bx0 = x0 + 0.16, bx1 = x0 + 0.5;
        for (const s of [-1, 1]) { RX(0.004, bx0, bx1, by + 0.06, zc + s * 0.115, SSL, 0.8, 5); RX(0.003, bx0, bx1, by - 0.06, zc + s * 0.115, SSL, 0.8, 5); }
        for (const x of [bx0, bx1]) { RZ(0.004, zc - 0.115, zc + 0.115, x, by + 0.06, SSL, 0.8, 5); RZ(0.003, zc - 0.115, zc + 0.115, x, by - 0.06, SSL, 0.8, 5); }
        for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) RY(0.0018, by - 0.06, by + 0.06, bx0 + (bx1 - bx0) * i / 6, zc + s * 0.115, 0xb8bcc2, 0.7, 4);
        for (let i = 1; i < 4; i++) for (const x of [bx0, bx1]) RY(0.0018, by - 0.06, by + 0.06, x, zc - 0.115 + 0.23 * i / 4, 0xb8bcc2, 0.7, 4);
        SB(bx0, zc - 0.113, bx1, zc + 0.113, by - 0.062, by - 0.058, 0x9aa0a8, 0.6, 0.001);                                    // its mesh floor
        RX(0.007, bx1, x0 + 0.76, by + 0.06, zc, SSL, 0.85, 8); Pt(bev(0.12, 0.028, 0.028, 0.01), 0x1a1a1a, KP, 0.4, x0 + 0.76, by + 0.06, zc, [0, 0, 0], XA);   // the handle and grip
        if (late()) await breath(); if (up) { Pt(new THREE.TorusGeometry(0.02, 0.004, 5, 10, Math.PI), SSL, KM, 0.8, x0 + 0.13, T + 0.24, zc, [0, Math.PI / 2, 0]); RY(0.003, by + 0.06, T + 0.24, bx0 - 0.01, zc, SSL, 0.8, 5);
          for (let i = 0; i < 16; i++) Pt(bev(0.011, 0.011, 0.07 + (i % 3) * 0.01, 0.003), [0xf2c24a, 0xe8b23a, 0xf6d060][i % 3], KF, 0.3, bx0 + 0.03 + (i % 5) * 0.06, by - 0.045 + Math.floor(i / 5) * 0.012, zc - 0.07 + ((i * 7) % 5) * 0.035, [0, i * 0.7, 0.2]); }   // chips draining
        knob(fx + 0.012, 0.88, zc, 1, up ? 1.2 : 0.3); Pt(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 8).rotateZ(Math.PI / 2), up ? 0x40ff60 : 0xff4020, KG, 0.9, fx + 0.018, 0.88, zc + 0.08); }
      SB(fx - 0.004, z0 + 1.91, fx + 0.012, z0 + 2.74, 0.8, T - 0.035, SSL, 0.7, 0.004);
      sDoor(fx, z0 + 1.92, z0 + 2.325, 0.2, 0.76, 1, -1); sDoor(fx, z0 + 2.325, z0 + 2.73, 0.2, 0.76, 1, 1); }
    // the bain-marie: four gastronorm pots in the hot well (gravy, curry, mash, peas), a ladle in each, the control
    { const { T, fx } = unit(z0 + 2.75, z0 + 3.6);
      SB(x0 + 0.08, z0 + 2.79, x0 + 0.66, z0 + 3.56, T - 0.004, T + 0.004, SSD, 0.6, 0.003);
      for (let i = 0; i < 4; i++) { const cx = x0 + 0.24 + (i % 2) * 0.28, cz = z0 + 2.97 + Math.floor(i / 2) * 0.36;
        SB(cx - 0.135, cz - 0.165, cx + 0.135, cz + 0.165, T, T + 0.012, SSL, 0.8, 0.004);                                     // the pot's flange
        SB(cx - 0.115, cz - 0.145, cx + 0.115, cz + 0.145, T + 0.006, T + 0.008, [0x6a3a1a, 0xd06a20, 0xf2e0b0, 0x3a7a2a][i], 0.55, 0.002, KG);   // what's in it
        RY(0.006, T + 0.01, T + 0.24, cx + 0.06, cz, SSL, 0.85, 6); Pt(new THREE.SphereGeometry(0.035, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), SSL, KM, 0.85, cx + 0.06, T + 0.02, cz);   // the ladle
        Pt(new THREE.TorusGeometry(0.012, 0.003, 4, 8), SSL, KM, 0.85, cx + 0.06, T + 0.25, cz, [0, Math.PI / 2, 0]); }
      knob(fx + 0.012, 0.85, z0 + 3.0, 1, 0.9); Pt(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 8).rotateZ(Math.PI / 2), 0xff8a20, KG, 0.9, fx + 0.018, 0.85, z0 + 3.1);
      SB(fx - 0.004, z0 + 2.76, fx + 0.012, z0 + 3.59, 0.78, T - 0.035, SSL, 0.7, 0.004); sDoor(fx, z0 + 2.77, z0 + 3.58, 0.2, 0.74, 1, 1); }
    // the canopy over the whole line: a hood with a raked front and a grease gutter, baffle filters, sealed lights, the
    // extract duct up to the ceiling, the fire-suppression pipe with its nozzles and the red pull station
    { const cx1 = x0 + 1.0, cy0 = 2.0, cy1 = 2.5;
      SB(x0, z0, cx1, z0 + 3.6, cy1 - 0.02, cy1, SS, 0.6, 0.006);                                                              // the top
      for (const z of [z0 + 0.01, z0 + 3.59]) SB(x0, z - 0.01, cx1, z + 0.01, cy0, cy1, SS, 0.6, 0.004);                       // its cheeks
      { const g = bev(0.03, 0.42, 3.6, 0.006); Pt(g, SS, KM, 0.6, cx1 - 0.07, (cy0 + cy1) / 2 + 0.03, z0 + 1.8, [0, 0, -0.3]); }   // the raked front
      SB(cx1 - 0.08, z0 + 0.02, cx1, z0 + 3.58, cy0 - 0.04, cy0, SSD, 0.6, 0.006); RZ(0.008, z0 + 0.02, z0 + 3.58, cx1 - 0.005, cy0 - 0.03, SSL, 0.8);   // the grease gutter and its lip
      for (let z = z0 + 0.15; z < z0 + 3.5; z += 0.45) { const zc = z + 0.2;                                                    // baffle filters
        SB(x0 + 0.1, z, x0 + 0.85, z + 0.4, cy0 + 0.02, cy0 + 0.05, 0x9aa0a8, 0.6, 0.006);
        for (let j = 1; j < 6; j++) SB(x0 + 0.12, z + j * 0.0667 - 0.012, x0 + 0.83, z + j * 0.0667 + 0.012, cy0 + 0.0, cy0 + 0.022, 0x8a8e94, 0.55, 0.004);
        Pt(bev(0.06, 0.02, 0.02, 0.006), SSL, KM, 0.8, x0 + 0.78, cy0 - 0.005, zc); }
      for (let z = z0 + 0.6; z < z0 + 3.6; z += 1.0) { SB(x0 + 0.38, z - 0.15, x0 + 0.62, z + 0.15, cy0 - 0.012, cy0, SSL, 0.8, 0.006); SB(x0 + 0.4, z - 0.13, x0 + 0.6, z + 0.13, cy0 - 0.016, cy0 - 0.012, 0xfaf6e8, 0.6, 0.004, KG);   // sealed lights
        for (const s of [-1, 1]) for (const e of [-1, 1]) Pt(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 6), SSD, KM, 0.7, x0 + 0.5 + s * 0.1, cy0 - 0.014, z + e * 0.13);
        k.lamp(x0 + 0.5, 1.98, z, 0xfff4d8, 0.05, false); k.pool(x0 + 0.4, 0.94, z, 1.2, 0xfff0d0); }
      SB(x0 + 0.1, z0 + 1.4, x0 + 0.6, z0 + 1.9, cy1, 2.76, SSD, 0.55, 0.006); for (let y = cy1 + 0.1; y < 2.74; y += 0.2) SB(x0 + 0.095, z0 + 1.395, x0 + 0.605, z0 + 1.905, y, y + 0.015, SSL, 0.6, 0.004);   // the duct and its joints
      RZ(0.012, z0 + 0.05, z0 + 3.55, x0 + 0.2, cy0 + 0.12, 0x9aa0a8, 0.6); for (let z = z0 + 0.3; z < z0 + 3.5; z += 0.6) { RY(0.006, cy0 + 0.0, cy0 + 0.12, x0 + 0.2, z, 0x9aa0a8, 0.6, 6); TU([[0, 0], [0.012, 0], [0.014, 0.012], [0, 0.014]], 8, 0xc9a24a, KM, 0.7, x0 + 0.2, cy0 - 0.012, z); }
      SB(x0 + 1.12, z0 + 0.02, x0 + 1.38, z0 + 0.07, 1.51, 1.69, 0xd32f2f, 0.5, 0.008, KP); Pt(bev(0.12, 0.05, 0.02, 0.008), 0xf2f2f2, KP, 0.4, x0 + 1.25, 1.53, z0 + 0.08);   // the pull station and its handle
      k.label('KITCHEN FIRE SUPPRESSION: PULL', 0.22, 0.14, [x0 + 1.25, 1.6, z0 + 0.073], [0, 0, 0], { bg: '#d32f2f', fg: '#fff', border: null, size: 84 }); }
    // ---- the wash-up end: a sink unit with two bowls and a drainer, the pre-rinse arm on its spring, a mixer tap, a
    // pass-through dishwasher with its hood up and racks, the outlet table, a hand basin
    { const za = z0 + 3.9, zb = z0 + 6.0, T = 0.93, fx = x0 + 0.72;
      solid(x0, za, fx + 0.02, zb, 0, T);
      const bowls = [[za + 0.08, za + 0.52], [za + 0.63, za + 1.07]];
      // the top, cut round the bowls: strips front and back, between and either side; the drainer ribbed
      SB(x0, za + 0.002, x0 + 0.12, zb - 0.002, T - 0.03, T, SSL, 0.75, 0.004); SB(x0 + 0.6, za + 0.002, fx + 0.02, zb - 0.002, T - 0.03, T, SSL, 0.75, 0.004);
      for (const [a, b] of [[za + 0.002, bowls[0][0]], [bowls[0][1], bowls[1][0]], [bowls[1][1], zb - 0.002]]) SB(x0 + 0.12, a, x0 + 0.6, b, T - 0.03, T, SSL, 0.75, 0.004);
      if (late()) await breath(); for (let z = bowls[1][1] + 0.08; z < zb - 0.08; z += 0.05) SB(x0 + 0.14, z - 0.006, x0 + 0.58, z + 0.006, T, T + 0.004, SSL, 0.8, 0.002);
      RZ(0.009, za + 0.006, zb - 0.006, fx + 0.011, T - 0.004, SSL, 0.85, 10); SB(x0, za + 0.002, x0 + 0.018, zb - 0.002, T - 0.005, T + 0.25, SSL, 0.75, 0.004);
      for (const [a, b] of bowls) { SB(x0 + 0.12, a, x0 + 0.6, b, T - 0.33, T - 0.31, SS, 0.6, 0.004);                          // each bowl: floor and walls
        for (const x of [x0 + 0.12, x0 + 0.6]) SB(x - 0.008, a, x + 0.008, b, T - 0.33, T - 0.02, SS, 0.6, 0.003);
        for (const z of [a, b]) SB(x0 + 0.12, z - 0.008, x0 + 0.6, z + 0.008, T - 0.33, T - 0.02, SS, 0.6, 0.003);
        TU([[0, 0], [0.03, 0], [0.03, 0.004], [0, 0.004]], 12, 0x555b62, KM, 0.6, x0 + 0.36, T - 0.31, (a + b) / 2);           // the waste
        RY(0.02, T - 0.6, T - 0.33, x0 + 0.36, (a + b) / 2, 0xe8e8e6, 0.4, 10, KP); }
      SB(x0 + 0.13, bowls[0][0] + 0.01, x0 + 0.59, bowls[0][1] - 0.01, T - 0.12, T - 0.118, 0x8aa4b0, 0.95, 0.002, KG);        // grey water in the first
      for (let i = 0; i < 6; i++) TU([[0, 0], [0.1, 0], [0.11, 0.012], [0.112, 0.014], [0.09, 0.012], [0, 0.01]], 18, 0xffffff, KG, 0.85, x0 + 0.36, T + 0.004 + i * 0.014, za + 1.6);   // dirty plates waiting
      for (const z of [za + 0.035, zb - 0.035, za + 1.1]) for (const x of [x0 + 0.06, fx - 0.035]) leg(x, z, T - 0.03);
      SB(x0 + 0.02, za + 0.02, fx - 0.02, zb - 0.02, 0.18, 0.2, SS, 0.6, 0.004);                                               // the undershelf
      TU([[0, 0], [0.2, 0], [0.205, 0.01], [0.2, 0.41], [0.212, 0.42], [0.196, 0.425], [0.19, 0.42], [0.19, 0.02], [0, 0.02]], 24, 0x9aa0a8, KM, 0.7, x0 + 0.35, 0.2, za + 1.6);   // a big stock pot under it
      for (const s of [-1, 1]) Pt(new THREE.TorusGeometry(0.04, 0.008, 6, 10, Math.PI), 0x9aa0a8, KM, 0.7, x0 + 0.35, 0.55, za + 1.6 + s * 0.205, [0, s > 0 ? Math.PI / 2 : -Math.PI / 2, -Math.PI / 2]);
      // the pre-rinse: a riser off the back, the spring round its top, the hose down to the spray head, a wall bracket; a mixer tap
      const rz = za + 0.55, rx = x0 + 0.1; RY(0.013, T, 1.75, rx, rz, 0xd0d4d8, 0.85, 10); Pt(rodX(0.01, 0.08, 8), 0xd0d4d8, KM, 0.85, x0 + 0.06, 1.6, rz);
      { const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 18; pts.push(new THREE.Vector3(Math.cos(a) * 0.018, 1.36 + i / 60 * 0.36, Math.sin(a) * 0.018)); }
        Pt(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.003, 4), 0xd8dce0, KM, 0.85, rx, 0, rz); }
      { const cv = new THREE.CatmullRomCurve3([[0, 1.75, 0], [0.12, 1.8, 0], [0.24, 1.6, -0.04], [0.26, 1.25, -0.08]].map(([a, b, c]) => new THREE.Vector3(a, b, c)));
        Pt(new THREE.TubeGeometry(cv, 16, 0.01, 6), 0x2a2a2a, KP, 0.35, rx, 0, rz); }
      TU([[0, 0], [0.018, 0], [0.022, -0.05], [0.03, -0.09], [0.026, -0.1], [0, -0.1]], 10, 0x2a2a2a, KP, 0.4, rx + 0.26, 1.25, rz - 0.08);   // the spray head
      RX(0.012, rx, rx + 0.12, 1.75, rz, 0xd0d4d8, 0.85, 8);
      { const tz = za + 0.575; TU([[0, 0], [0.03, 0], [0.03, 0.012], [0.02, 0.02], [0, 0.02]], 12, 0xd0d4d8, KM, 0.85, x0 + 0.05, T, tz);
        const cv = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.22, 0], [0.08, 0.3, 0], [0.18, 0.24, 0]].map(([a, b, c]) => new THREE.Vector3(a, b, c)));
        if (late()) await breath(); Pt(new THREE.TubeGeometry(cv, 12, 0.012, 8), 0xd0d4d8, KM, 0.85, x0 + 0.05, T + 0.02, tz);
        for (const s of [-1, 1]) { Pt(rodZ(0.012, 0.06, 8), 0xd0d4d8, KM, 0.85, x0 + 0.05, T + 0.12, tz + s * 0.05); Pt(bev(0.09, 0.01, 0.016, 0.004), 0xd0d4d8, KM, 0.85, x0 + 0.09, T + 0.13, tz + s * 0.08, [0, 0, 0.3]); } }
      // the dishwasher: a cabinet with its panel and buttons, the hood up on its handle, the wash arm inside, a rack going in
      const da = zb, db = z0 + 6.8; solid(x0, da, fx, db, 0, 1.5);
      SB(x0 + 0.02, da + 0.01, fx, db - 0.01, 0.16, 0.86, SS, 0.6, 0.006); for (const z of [da + 0.04, db - 0.04]) for (const x of [x0 + 0.06, fx - 0.035]) leg(x, z, 0.165);
      SB(fx, da + 0.03, fx + 0.012, db - 0.03, 0.22, 0.8, SSL, 0.65, 0.004); SB(fx + 0.012, da + 0.1, fx + 0.016, db - 0.1, 0.62, 0.74, 0x263238, 0.6, 0.004, KP);
      Pt(new THREE.BoxGeometry(0.004, 0.03, 0.08), 0x40c4ff, KG, 0.9, fx + 0.018, 0.7, da + 0.5); for (let i = 0; i < 3; i++) Pt(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 10).rotateZ(Math.PI / 2), [0x2e7d32, 0x37474f, 0xd32f2f][i], KP, 0.5, fx + 0.02, 0.66, da + 0.18 + i * 0.07);
      SB(x0 + 0.04, da + 0.04, fx - 0.04, db - 0.04, 0.86, 0.9, SSD, 0.6, 0.004);                                                  // the tub's rim
      SB(x0 + 0.03, da + 0.03, fx - 0.03, db - 0.03, 1.34, 1.5, SS, 0.6, 0.01); for (const z of [da + 0.03, db - 0.03]) SB(x0 + 0.03, z - 0.01, fx - 0.03, z + 0.01, 1.0, 1.34, SS, 0.6, 0.006);   // the hood, up
      SB(fx - 0.04, da + 0.03, fx - 0.02, db - 0.03, 1.0, 1.34, SS, 0.6, 0.006);
      RZ(0.012, da + 0.08, db - 0.08, fx + 0.02, 1.05, SSL, 0.85, 10); for (const z of [da + 0.1, db - 0.1]) Pt(rodX(0.009, 0.05, 8), SSL, KM, 0.85, fx - 0.005, 1.05, z);   // its lift handle
      for (const z of [da + 0.06, db - 0.06]) RY(0.02, 0.9, 1.6, x0 + 0.02, z, SSD, 0.65, 10); SB(x0, da + 0.04, x0 + 0.06, db - 0.04, 1.5, 1.6, SSD, 0.6, 0.004);   // the columns the hood rides on, the header
      k.box(0.02, 0.03, 0.03, fx - 0.01, 1.2, (da + db) / 2, 0x4caf50);
      // the outlet table: racks of washed glasses, a rack of plates
      const { T: T2o } = unit(db, z0 + 7.4, 0.9, 0.72, 0.12);
      const rack = (y, zc, glasses) => { SB(x0 + 0.04, zc - 0.25, x0 + 0.54, zc + 0.25, y, y + 0.012, 0x3a6aa8, 0.4, 0.004, KP);
        for (const s of [-1, 1]) { SB(x0 + 0.04, zc + s * 0.25 - 0.008, x0 + 0.54, zc + s * 0.25 + 0.008, y, y + 0.06, 0x3a6aa8, 0.4, 0.004, KP); SB(x0 + 0.29 + s * 0.25 - 0.008, zc - 0.25, x0 + 0.29 + s * 0.25 + 0.008, zc + 0.25, y, y + 0.06, 0x3a6aa8, 0.4, 0.004, KP); }
        for (let i = 1; i < 4; i++) SB(x0 + 0.04, zc - 0.25 + i * 0.125 - 0.003, x0 + 0.54, zc - 0.25 + i * 0.125 + 0.003, y, y + 0.04, 0x2e5a90, 0.4, 0.001, KP);
        if (glasses) for (let i = 0; i < 9; i++) TU([[0, 0], [0.028, 0], [0.03, 0.006], [0.034, 0.1], [0.032, 0.1], [0.028, 0.008], [0, 0.008]], 12, 0xd8eef2, KG, 0.9, x0 + 0.12 + (i % 3) * 0.16, y + 0.012, zc - 0.16 + Math.floor(i / 3) * 0.16);
        else for (let i = 0; i < 7; i++) Pt(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 18).rotateX(Math.PI / 2), 0xfafafa, KG, 0.85, x0 + 0.29, y + 0.12, zc - 0.18 + i * 0.06); };
      rack(T2o, z0 + 7.1, true); rack(0.9, (da + db) / 2, false); }
    // the hand basin: wall-hung, a knee valve under it, a gooseneck spout, the soap and the towel dispensers
    { const bz = z0 + 7.75, by = 0.85;
      TU([[0, 0], [0.12, 0.0], [0.18, 0.08], [0.19, 0.1], [0.185, 0.11], [0.17, 0.1], [0.11, 0.025], [0, 0.02]], 20, 0xf4f4f2, KG, 0.85, x0 + 0.2, by - 0.05, bz, [0, 0, 0]);
      SB(x0, bz - 0.19, x0 + 0.05, bz + 0.19, by - 0.06, by + 0.06, 0xf4f4f2, 0.8, 0.01, KG);
      SB(x0 + 0.02, bz - 0.08, x0 + 0.14, bz + 0.08, by - 0.36, by - 0.2, SS, 0.6, 0.008); Pt(bev(0.02, 0.1, 0.12, 0.006), SSL, KM, 0.7, x0 + 0.17, by - 0.3, bz, [0, 0, 0.3]);   // the knee valve
      { const cv = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.18, 0], [0.06, 0.24, 0], [0.13, 0.18, 0]].map(([a, b, c]) => new THREE.Vector3(a, b, c))); Pt(new THREE.TubeGeometry(cv, 12, 0.01, 8), 0xd0d4d8, KM, 0.85, x0 + 0.05, by + 0.06, bz); }
      Pt(bev(0.1, 0.2, 0.12, 0.02, 2), 0xffffff, KP, 0.55, x0 + 0.05, 1.25, z0 + 7.52); Pt(bev(0.006, 0.06, 0.05, 0.003), 0x9fd4e8, KG, 0.9, x0 + 0.1, 1.27, z0 + 7.52); Pt(bev(0.03, 0.03, 0.06, 0.01), 0xd0d4d8, KM, 0.85, x0 + 0.105, 1.15, z0 + 7.52);
      SB(x0, z0 + 7.8, x0 + 0.13, z0 + 8.05, 1.14, 1.46, 0xe8e8e8, 0.5, 0.02, KP); SB(x0 + 0.13, z0 + 7.84, x0 + 0.134, z0 + 8.01, 1.3, 1.42, 0x9fb4c0, 0.8, 0.004, KG);
      SB(x0 + 0.06, z0 + 7.86, x0 + 0.1, z0 + 7.99, 1.04, 1.15, 0xfafaf6, 0.2, 0.002, KF);                                       // a towel hanging out
      k.label('NOW WASH YOUR HANDS (RONNIE: BEFORE, NOT AFTER)', 0.4, 0.22, [x0 + 0.03, 1.62, z0 + 7.85], [0, Math.PI / 2, 0], { bg: '#fff', fg: '#1f4fbf', border: '#1f4fbf', size: 36 }); }
    // two proper upright fridges: a solid steel MEAT fridge and a glass-door DAIRY & VEG one, lit inside with what's on its
    // wire shelves showing through: a carcass on bullet feet, a louvred kick, the controller with its read-out, a gasket
    // round the door, hinges, a bar handle on stand-offs
    { const glassM = new THREE.MeshLambertMaterial({ color: 0xdff0f4, transparent: true, opacity: 0.18, depthWrite: false });
      const fridge = (z, lbl, glassy) => { const fx = x0 + 0.72;
        if (glassy) { SB(x0, z - 0.35, x0 + 0.04, z + 0.35, 0.08, 2.0, SSL, 0.7, 0.006); for (const dz of [-0.33, 0.33]) SB(x0, z + dz - 0.02, fx - 0.02, z + dz + 0.02, 0.08, 2.0, SSL, 0.7, 0.006);   // hollow: back, sides,
          SB(x0, z - 0.35, fx - 0.02, z + 0.35, 0.08, 0.28, SSL, 0.7, 0.006); SB(x0, z - 0.35, fx - 0.02, z + 0.35, 1.88, 2.0, SSL, 0.7, 0.006);   // plinth and top
          solid(x0, z - 0.35, fx, z + 0.35, 0.08, 2.0); }
        else { SB(x0, z - 0.35, fx - 0.02, z + 0.35, 0.08, 2.0, SSL, 0.7, 0.008); solid(x0, z - 0.35, fx, z + 0.35, 0.08, 2.0); }   // the carcass
        for (const dz of [-0.3, 0.3]) for (const dx of [0.08, 0.62]) TU([[0, 0], [0.014, 0], [0.026, 0.05], [0.024, 0.08], [0, 0.08]], 10, SSL, KM, 0.75, x0 + dx, 0, z + dz);   // feet
        SB(fx - 0.03, z - 0.33, fx - 0.015, z + 0.33, 0.08, 0.24, 0x555b62, 0.5, 0.004); for (let i = 0; i < 9; i++) SB(fx - 0.015, z - 0.3 + i * 0.07, fx - 0.01, z - 0.27 + i * 0.07, 0.1, 0.22, 0x2a2e33, 0.3, 0.002, KP);   // the louvred kick
        SB(fx - 0.03, z - 0.345, fx + 0.005, z + 0.345, 1.88, 2.0, 0x37474f, 0.4, 0.006, KP);                                  // the controller at the top
        for (let i = 0; i < 3; i++) Pt(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 8).rotateZ(Math.PI / 2), 0xd8dce0, KM, 0.7, fx + 0.008, 1.94, z + 0.1 + i * 0.025);
        k.label(lbl, 0.3, 0.075, [fx + 0.007, 1.94, z - 0.12], [0, Math.PI / 2, 0], { bg: '#37474f', fg: '#fff', border: null, size: 50 });
        k.label(glassy ? '3°C' : '1°C', 0.06, 0.04, [fx + 0.007, 1.94, z + 0.2], [0, Math.PI / 2, 0], { bg: '#071a0a', fg: '#39ff14', border: null, size: 300, ppm: LABEL_PPM });
        // the door: a frame (solid, or round the glass), its gasket, hinges on the left, the bar handle on the right
        const dx0 = fx - 0.025, dx1 = fx + 0.015;
        if (glassy) { for (const [a, b] of [[z - 0.335, z - 0.27], [z + 0.27, z + 0.335]]) SB(dx0, a, dx1, b, 0.25, 1.86, 0x222222, 0.45, 0.006, KP);
          for (const [a, b] of [[0.25, 0.32], [1.79, 1.86]]) SB(dx0, z - 0.27, dx1, z + 0.27, a, b, 0x222222, 0.45, 0.006, KP);
          const gd = new THREE.Mesh(new THREE.BoxGeometry(0.008, 1.47, 0.54), glassM); gd.position.set(fx - 0.005, 1.055, z); gd.renderOrder = 3; scene.add(gd); }
        else { SB(dx0, z - 0.335, dx1, z + 0.335, 0.25, 1.86, SS, 0.65, 0.01); SB(dx1, z - 0.29, dx1 + 0.004, z + 0.29, 0.32, 1.79, SSL, 0.7, 0.012);   // the solid door, a pressed panel
          k.label('RAW MEAT ONLY\u00a0—\u00a0BOTTOM SHELF', 0.3, 0.1, [dx1 + 0.006, 1.62, z - 0.08], [0, Math.PI / 2, 0], { bg: '#c62828', fg: '#fff', border: null, size: 40 }); }
        for (const [a, b] of [[z - 0.345, z - 0.335], [z + 0.335, z + 0.345]]) SB(dx0 - 0.002, a, dx0 + 0.03, b, 0.25, 1.86, 0x111111, 0.2, 0.002, KP);   // the gasket
        for (const y of [0.38, 1.73]) { RY(0.008, y - 0.04, y + 0.04, dx1, z - 0.34, 0xb8bcc2, 0.8, 8); }
        pullY(dx1, z + 0.26, 0.7, 1.5, 1);
        if (!glassy) return;
        // inside: a lit back, wire shelves, then milk, tubs with lids, peppers, onions and limes, eggs in trays, a cheese, herbs
        SB(x0 + 0.04, z - 0.3, x0 + 0.06, z + 0.3, 0.3, 1.86, 0xf4fbff, 0.4, 0.002, KP); k.lamp(fx - 0.06, 1.8, z, 0xeaf6ff, 0.06); k.pool(fx - 0.3, 0.98, z, 0.6, 0xeaf6ff);
        for (const y of [0.3, 0.65, 1.0, 1.35, 1.7]) { RZ(0.004, z - 0.3, z + 0.3, fx - 0.06, y, 0xc0c4c8, 0.7, 5); RZ(0.004, z - 0.3, z + 0.3, x0 + 0.07, y, 0xc0c4c8, 0.7, 5); for (let i = 0; i < 9; i++) RX(0.0025, x0 + 0.06, fx - 0.05, y, z - 0.28 + i * 0.07, 0x9aa0a8, 0.7, 4); }
        let n = 0; for (const y of [0.3, 0.65, 1.0, 1.35]) for (let zz = z - 0.22; zz < z + 0.25; zz += 0.15, n++) { const t = n % 6, cx = x0 + 0.38, y0 = y + 0.004;
          if (t === 0) { TU([[0, 0], [0.04, 0], [0.042, 0.01], [0.042, 0.16], [0.03, 0.21], [0.018, 0.23], [0.018, 0.24], [0, 0.24]], 12, 0xfafafa, KP, 0.5, cx, y0, zz); TU([[0, 0], [0.021, 0], [0.021, 0.025], [0, 0.026]], 10, [0x1565c0, 0x2e7d32, 0xc62828][n % 3], KP, 0.5, cx, y0 + 0.236, zz); }   // milk
          else if (t === 1) { SB(cx - 0.11, zz - 0.06, cx + 0.11, zz + 0.06, y0, y0 + 0.1, 0xf4f4f4, 0.5, 0.012, KP); SB(cx - 0.115, zz - 0.065, cx + 0.115, zz + 0.065, y0 + 0.1, y0 + 0.115, [0xd32f2f, 0x1e88e5, 0xffd400][n % 3], 0.5, 0.006, KP); }   // tubs
          else if (t === 2) for (let e = 0; e < 3; e++) Pt(new THREE.SphereGeometry(0.03, 10, 8), [0xd84315, 0xc89a5a, 0x7cb342][e], KG, 0.6, cx - 0.06 + e * 0.065, y0 + 0.03, zz);   // peppers, onions, limes
          else if (t === 3) { SB(cx - 0.1, zz - 0.055, cx + 0.1, zz + 0.055, y0, y0 + 0.03, 0xc8a878, 0.2, 0.006, KF); for (let e = 0; e < 6; e++) Pt(new THREE.SphereGeometry(0.02, 8, 6).scale(1, 1.25, 1), 0xf2e8d8, KP, 0.4, cx - 0.06 + (e % 3) * 0.06, y0 + 0.045, zz - 0.025 + Math.floor(e / 3) * 0.05); }   // eggs
          else if (t === 4) TU([[0, 0], [0.065, 0], [0.072, 0.008], [0.072, 0.06], [0.065, 0.068], [0, 0.068]], 18, 0xf2c94c, KP, 0.4, cx, y0, zz);   // a cheese
          else for (let e = 0; e < 4; e++) TU([[0, 0], [0.012, 0], [0.03, 0.08], [0.02, 0.1], [0, 0.1]], 6, 0x43a047, KF, 0.3, cx - 0.08 + e * 0.05, y0, zz); } };   // herbs
      if (late()) await breath(); fridge(z1 - 1.9, 'MEAT', false); fridge(z1 - 1.15, 'DAIRY & VEG', true); }
    // Ronnie's shelf: a white chest freezer (a lid with a handle recess and a lock, the hinge line, a vent grille, castors)
    { const fa = x0, fb = x0 + 1.2, za = z1 - 0.72, zb = z1, zc = (za + zb) / 2; solid(fa, za, fb, zb, 0, 0.87);
      if (late()) await breath(); SB(fa + 0.01, za + 0.02, fb - 0.01, zb - 0.01, 0.06, 0.82, 0xf4f4f4, 0.6, 0.03, KP);
      SB(fa, za, fb, zb, 0.82, 0.87, 0xf6f6f6, 0.65, 0.02, KP); SB(fa + 0.02, za - 0.004, fb - 0.02, za + 0.02, 0.8, 0.82, 0x9aa0a8, 0.3, 0.004, KP);   // the lid, the gasket line
      SB(fa + 0.45, za - 0.012, fa + 0.75, za + 0.01, 0.78, 0.83, 0xd8d8d8, 0.4, 0.008, KP); TU([[0, 0], [0.01, 0], [0.01, 0.008], [0, 0.008]], 8, 0xd8dce0, KM, 0.8, fa + 0.85, 0.75, za + 0.02, [-Math.PI / 2, 0, 0]);
      for (let i = 0; i < 8; i++) SB(fb - 0.012, za + 0.12 + i * 0.06, fb - 0.004, za + 0.15 + i * 0.06, 0.12, 0.3, 0x9aa0a8, 0.3, 0.002, KP);
      for (const x of [fa + 0.08, fb - 0.08]) for (const z of [za + 0.08, zb - 0.08]) { TU([[0, 0], [0.025, 0], [0.025, 0.04], [0, 0.04]], 10, 0x222222, KP, 0.3, x, 0.0, z, [0, 0, 0]); }
      Pt(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 8).rotateX(Math.PI / 2), 0x40ff60, KG, 0.9, fa + 0.15, 0.7, za + 0.012);
      k.label("RONNIE'S SHELF (EMPTY)", 0.9, 0.3, [x0 + 0.6, 1.3, z1 - 0.025], [0, Math.PI, 0], { bg: '#fff', fg: '#c0392b', border: null, size: 40 }); void zc; }
    // ---- the far wall (by the pub): the pass (under-counter fridges along its front), heat lamps on their flex, the
    // ticket rail, stacks of plates, the bell, a cutlery caddy and the ticket printer
    const px0 = x1 - 0.7;
    { const T = 0.95; solid(px0 - 0.02, z0 + 0.6, x1, z0 + 3.8, 0, T);
      SB(px0 - 0.02, z0 + 0.6, x1, z0 + 3.8, T - 0.03, T, SSL, 0.75, 0.006); RZ(0.009, z0 + 0.606, z0 + 3.794, px0 - 0.012, T - 0.004, SSL, 0.85, 10);
      SB(px0 + 0.01, z0 + 0.61, x1 - 0.004, z0 + 3.79, 0.16, T - 0.03, SS, 0.6, 0.006);
      for (const z of [z0 + 0.64, z0 + 2.2, z0 + 3.76]) for (const x of [px0 + 0.04, x1 - 0.04]) leg(x, z, 0.165);
      for (let i = 0; i < 4; i++) { const zc = z0 + 1.0 + i * 0.8; sDoor(px0 + 0.01, zc - 0.37, zc + 0.37, 0.24, 0.86, -1, i % 2 ? 1 : -1);
        SB(px0 - 0.004, zc - 0.36, px0 + 0.01, zc + 0.36, 0.17, 0.23, 0x3a3e44, 0.4, 0.004); for (let j = 0; j < 8; j++) SB(px0 - 0.008, zc - 0.32 + j * 0.085, px0 - 0.004, zc - 0.29 + j * 0.085, 0.18, 0.22, 0x1a1c1f, 0.3, 0.002, KP); }
      k.label('2°C', 0.06, 0.035, [px0 - 0.003, 0.9, z0 + 2.6], [0, -Math.PI / 2, 0], { bg: '#071a0a', fg: '#39ff14', border: null, size: 300, ppm: LABEL_PPM }); }
    for (const z of [z0 + 1.0, z0 + 1.8, z0 + 2.6, z0 + 3.4]) { const lx = x1 - 0.35;
      TU([[0.03, 0], [0.04, 0.0], [0.04, 0.012], [0.006, 0.02], [0, 0.02]], 12, 0xf2f2f0, KP, 0.5, lx, H - 0.02, z);             // the ceiling cup
      RY(0.004, H - 0.86, H - 0.01, lx, z, 0x1a1a1a, 0.3, 5, KF);
      Pt(sealSolid(lathe([[0.012, 0], [0.03, -0.01], [0.09, -0.07], [0.13, -0.15], [0.135, -0.16], [0.126, -0.16], [0.084, -0.074], [0.026, -0.016], [0.012, -0.012]], 18)), 0x2a2a2a, KM, 0.6, lx, H - 0.86, z);   // the shade (open at the flex: given a back, so you can't see through it from under it)
      TU([[0, 0], [0.008, 0.002], [0.008, -0.03], [0.02, -0.04], [0.02, -0.07], [0, -0.09]], 10, 0xc9a24a, KM, 0.7, lx, H - 0.86, z);
      glow(new THREE.SphereGeometry(0.055, 12, 8).scale(1, 0.8, 1), lx, H - 0.99, z, 0xff4a10);
      k.lamp(lx, H - 0.9, z, 0xff6a20, 0.07); k.pool(lx, 0.94, z, 0.9, 0xff8a40); k.spawns.push(new THREE.Vector3(lx, 1.02, z)); }
    { SB(x1 - 0.05, z0 + 0.7, x1, z0 + 3.7, 1.57, 1.63, 0xb8bcc2, 0.7, 0.006); SB(x1 - 0.052, z0 + 0.7, x1 - 0.044, z0 + 3.7, 1.585, 1.615, 0x2a2a2a, 0.3, 0.002, KP);   // the ticket rail
      for (const z of [z0 + 0.65, z0 + 3.75]) SB(x1 - 0.06, z - 0.03, x1, z + 0.03, 1.56, 1.64, 0x9aa0a8, 0.6, 0.004);
      if (late()) await breath(); for (let z = z0 + 0.8; z < z0 + 3.6; z += 0.22) { SB(x1 - 0.057, z - 0.055, x1 - 0.053, z + 0.055, 1.38, 1.6, 0xfbfbf6, 0.15, 0.001, KF); for (let l = 0; l < 4; l++) SB(x1 - 0.058, z - 0.045, x1 - 0.057, z + 0.03, 1.545 - l * 0.035, 1.551 - l * 0.035, 0x555555, 0.2, 0.0004, KP); } }
    for (const z of [z0 + 0.8, z0 + 3.6]) { for (let i = 0; i < 8; i++) TU([[0, 0], [0.08, 0], [0.09, 0.004], [0.125, 0.012], [0.13, 0.016], [0.12, 0.016], [0.088, 0.01], [0, 0.008]], 20, 0xffffff, KG, 0.85, px0 + 0.2, 0.95 + i * 0.016, z);   // stacks of plates
      k.colliders.push({ min: new THREE.Vector3(px0 + 0.2 - 0.12, 0.95, z - 0.12), max: new THREE.Vector3(px0 + 0.2 + 0.12, 0.95 + 8 * 0.016, z + 0.12) }); }      // (solid: no food spot dropped into a stack)
    TU([[0, 0], [0.06, 0], [0.06, 0.008], [0.05, 0.012], [0.05, 0.02], [0.03, 0.04], [0.008, 0.048], [0.006, 0.07], [0.012, 0.072], [0, 0.076]], 16, 0xd4af37, KM, 0.85, x1 - 0.15, 0.95, z0 + 2.2);   // the bell
    if (late()) await breath(); k.label('SERVICE! (RONNIE: THAT DOES NOT MEAN YOU)', 0.9, 0.22, [x1 - 0.025, 2.1, z0 + 2.2], [0, -Math.PI / 2, 0], { bg: '#222', fg: '#ffd400', border: null, size: 40 });
    { const cc = [px0 + 0.16, z0 + 2.75];      // the cutlery caddy: four steel pots of knives, forks, spoons and steak knives; napkins; the ticket printer
      for (let i = 0; i < 4; i++) { const x = cc[0] + (i % 2) * 0.1, z = cc[1] + Math.floor(i / 2) * 0.1; TU([[0, 0], [0.034, 0], [0.036, 0.004], [0.04, 0.11], [0.043, 0.115], [0.038, 0.118], [0.035, 0.112], [0.031, 0.008], [0, 0.008]], 14, 0xb8bcc2, KM, 0.75, x, 0.95, z);
        for (let c = 0; c < 6; c++) { const a = c * 1.05, ox = Math.cos(a) * 0.018, oz = Math.sin(a) * 0.018; Pt(bev(0.006, 0.17, 0.012, 0.002), 0xdfe2e6, KM, 0.85, x + ox, 1.045, z + oz, [oz * 6, 0, -ox * 6]);
          if (i === 1) Pt(bev(0.02, 0.03, 0.004, 0.0015), 0xdfe2e6, KM, 0.85, x + ox * 1.3, 1.14, z + oz * 1.3); else if (i === 2) Pt(new THREE.SphereGeometry(0.013, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1.4), 0xdfe2e6, KM, 0.85, x + ox * 1.3, 1.135, z + oz * 1.3); else if (i === 3) Pt(bev(0.01, 0.06, 0.016, 0.004), 0x2a1a10, KW, 0.4, x + ox, 1.13, z + oz); } }
      for (let i = 0; i < 6; i++) SB(cc[0] - 0.08, cc[1] - 0.32, cc[0] + 0.08, cc[1] - 0.16, 0.95 + i * 0.012, 0.962 + i * 0.012, i % 2 ? 0xfdfdfb : 0xf2f2ee, 0.1, 0.002, KF);
      SB(x1 - 0.3, z0 + 3.4, x1 - 0.12, z0 + 3.62, 0.95, 1.07, 0x263238, 0.4, 0.015, KP); SB(x1 - 0.302, z0 + 3.45, x1 - 0.26, z0 + 3.57, 1.055, 1.075, 0x111111, 0.3, 0.004, KP);   // the ticket printer
      Pt(bev(0.004, 0.1, 0.08, 0.001), 0xffffff, KF, 0.1, x1 - 0.31, 1.11, z0 + 3.51, [0, 0, 0.5]); for (let i = 0; i < 3; i++) Pt(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 8).rotateZ(Math.PI / 2), [0x40ff60, 0xffffff, 0xffffff][i], KP, 0.5, x1 - 0.302, 1.0, z0 + 3.45 + i * 0.025); }
    // dry stores: wire racking (round posts on levelling feet, wire shelves on their trusses): tins, tubs, sacks, sauces, boxes
    { const rz0 = z0 + 4.2, rz1 = z0 + 6.4, rx0 = x1 - 0.5, rx1 = x1 - 0.02, YS = [0.25, 0.75, 1.25, 1.75];
      for (const z of [rz0 + 0.015, rz1 - 0.015]) for (const x of [rx0 + 0.015, rx1 - 0.015]) { RY(0.013, 0.03, 1.86, x, z, 0xc8ccd0, 0.8, 8); TU([[0, 0], [0.018, 0], [0.018, 0.03], [0.013, 0.035], [0, 0.035]], 8, 0x222222, KP, 0.3, x, 0, z);
        for (let y = 0.1; y < 1.85; y += 0.1) TU([[0.013, 0], [0.0145, 0.003], [0.013, 0.006]], 8, 0xc8ccd0, KM, 0.8, x, y, z); }
      for (const y of YS) { for (const z of [rz0 + 0.015, rz1 - 0.015]) RX(0.004, rx0, rx1, y, z, 0xc8ccd0, 0.8, 5);
        for (const x of [rx0 + 0.015, rx1 - 0.015]) { RZ(0.004, rz0, rz1, x, y, 0xc8ccd0, 0.8, 5); RZ(0.003, rz0, rz1, x, y - 0.03, 0xc8ccd0, 0.8, 4); }
        for (let i = 1; i < 8; i++) RZ(0.0022, rz0, rz1, rx0 + (rx1 - rx0) * i / 8, y + 0.002, 0xc8ccd0, 0.8, 4);
        for (let i = 1; i < 10; i++) RX(0.0022, rx0, rx1, y - 0.004, rz0 + (rz1 - rz0) * i / 10, 0xc8ccd0, 0.8, 4);
        k.colliders.push({ min: new THREE.Vector3(rx0, y - 0.01, rz0), max: new THREE.Vector3(rx1, y + 0.01, rz1) }); }
      blk(rx0 - 0.02, rz0, x1, rz1, 1.9);
      let i = 0; for (const y of YS) for (let z = rz0 + 0.15; z < rz1 - 0.1; z += 0.22, i++) { const t = (i * 7) % 5, yb = y + 0.006, cx = x1 - 0.26; if (y > 1.7 && z < rz0 + 0.62) continue;
        if (t === 0) { TU([[0, 0], [0.074, 0], [0.078, 0.006], [0.078, 0.154], [0.074, 0.16], [0, 0.16]], 16, 0xb8bcc2, KM, 0.75, cx, yb, z); TU([[0.079, 0.03], [0.079, 0.13]], 16, [0xc62828, 0x2e7d32, 0xf9a825][i % 3], KP, 0.4, cx, yb, z); for (const ry2 of [0.05, 0.11]) TU([[0.079, 0], [0.08, 0.003], [0.079, 0.006]], 16, 0xb8bcc2, KM, 0.75, cx, yb + ry2 - 0.003, z); }   // catering tins
        else if (t === 1) { SB(x1 - 0.42, z - 0.095, x1 - 0.08, z + 0.095, yb, yb + 0.12, 0xf0f0f0, 0.5, 0.012, KP); SB(x1 - 0.425, z - 0.1, x1 - 0.075, z + 0.1, yb + 0.12, yb + 0.138, [0x1e88e5, 0xd32f2f, 0xffd400][i % 3], 0.5, 0.008, KP); }   // tubs with lids
        else if (t === 2) Pt(cushion(0.32, 0.34, 0.19, 0.06, 0.02).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), 0xe8dcc0, KF, 0.15, x1 - 0.26, yb + 0.17, z);   // sacks of flour
        else if (t === 3) for (let b = 0; b < 3; b++) { TU([[0, 0], [0.03, 0], [0.032, 0.01], [0.032, 0.15], [0.02, 0.19], [0.012, 0.2], [0, 0.2]], 12, [0xd32f2f, 0x5d4037, 0xffd400][b], KP, 0.6, x1 - 0.35 + b * 0.09, yb, z); TU([[0, 0], [0.013, 0], [0.013, 0.02], [0.004, 0.035], [0, 0.035]], 8, 0xf2f2f2, KP, 0.5, x1 - 0.35 + b * 0.09, yb + 0.2, z); }   // ketchup, brown sauce, mustard
        else { SB(x1 - 0.42, z - 0.09, x1 - 0.12, z + 0.09, yb, yb + 0.18, 0xb8905a, 0.15, 0.004, KP); SB(x1 - 0.42, z - 0.025, x1 - 0.12, z + 0.025, yb + 0.18, yb + 0.182, 0xc8b070, 0.6, 0.001, KP); }   // boxes, taped
      } }
    // the microwave on its steel wall shelf: a door with its window and handle, the keypad, feet
    { const mz0 = z0 + 4.25, mz1 = z0 + 4.75, my = 1.756;      // (on the racking's top shelf)
      for (const z of [mz0 + 0.04, mz1 - 0.04]) for (const x of [x1 - 0.36, x1 - 0.08]) TU([[0, 0], [0.01, 0], [0.01, 0.008], [0, 0.008]], 8, 0x111111, KP, 0.3, x, my, z);
      SB(x1 - 0.4, mz0, x1 - 0.05, mz1, my + 0.008, my + 0.3, 0x37474f, 0.5, 0.012, KP);
      SB(x1 - 0.41, mz0 + 0.01, x1 - 0.4, mz0 + 0.36, my + 0.02, my + 0.29, 0x263238, 0.5, 0.006, KP); SB(x1 - 0.412, mz0 + 0.05, x1 - 0.408, mz0 + 0.3, my + 0.06, my + 0.25, 0x0a0e10, 0.95, 0.004, KG);
      Pt(bev(0.025, 0.2, 0.02, 0.008), 0x111111, KP, 0.4, x1 - 0.42, my + 0.155, mz0 + 0.33);
      SB(x1 - 0.41, mz0 + 0.37, x1 - 0.4, mz1 - 0.01, my + 0.02, my + 0.29, 0x1a1a1a, 0.4, 0.004, KP); Pt(new THREE.BoxGeometry(0.004, 0.03, 0.08), 0x40c4ff, KG, 0.9, x1 - 0.413, my + 0.25, mz0 + 0.43);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) Pt(bev(0.004, 0.018, 0.024, 0.002), 0x9aa0a8, KP, 0.4, x1 - 0.413, my + 0.19 - r * 0.03, mz0 + 0.395 + c * 0.03); }
    // the knife magnet over the range end: five knives (blades, bolsters, riveted handles)
    { SB(x0 + 0.01, z0 + 4.0, x0 + 0.04, z0 + 4.6, 1.53, 1.57, 0x222222, 0.4, 0.008, KP); for (const z of [z0 + 4.03, z0 + 4.57]) Pt(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 8).rotateZ(Math.PI / 2), SSL, KM, 0.8, x0 + 0.042, 1.55, z);
      for (let i = 0; i < 5; i++) { const z = z0 + 4.08 + i * 0.11, L = 0.16 + (i % 3) * 0.04;
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.034, 0); sh.quadraticCurveTo(0.03, -L * 0.7, 0.002, -L); sh.lineTo(0, -L * 0.9); sh.lineTo(0, 0);
        const g = new THREE.ExtrudeGeometry(sh, { depth: 0.002, bevelEnabled: false }); g.rotateY(Math.PI / 2); Pt(g, 0xdfe2e6, KM, 0.9, x0 + 0.042, 1.53, z + 0.017);
        Pt(bev(0.006, 0.012, 0.036, 0.003), 0xc8ccd0, KM, 0.85, x0 + 0.045, 1.536, z);
        Pt(bev(0.014, 0.11, 0.026, 0.006), 0x1a1a1a, KP, 0.45, x0 + 0.047, 1.6, z); for (const y of [1.57, 1.61]) Pt(new THREE.CylinderGeometry(0.0035, 0.0035, 0.016, 6).rotateZ(Math.PI / 2), SSL, KM, 0.85, x0 + 0.047, y, z); } }
    { const cx = x1 - 0.55, cy = 2.65;   // (2.31.182) the clock: a black case, its back, a chrome bezel, a boss over the hands
      Pt(lathe([[0.17, 0], [0.182, 0], [0.186, 0.012], [0.186, 0.03], [0.18, 0.036], [0.172, 0.036]], 32).rotateX(Math.PI / 2), 0x161616, KP, 0.5, cx, cy, z0);
      Pt(new THREE.CylinderGeometry(0.172, 0.172, 0.02, 32).rotateX(Math.PI / 2), 0x222222, KP, 0.3, cx, cy, z0 + 0.012);
      Pt(new THREE.TorusGeometry(0.176, 0.006, 6, 32), CHROMEC, KM, 0.9, cx, cy, z0 + 0.036);
      Pt(lathe([[0, 0], [0.008, 0], [0.006, 0.006], [0, 0.007]], 10).rotateX(Math.PI / 2), 0x111111, KM, 0.6, cx, cy, z0 + 0.026); }
    k.label('clock', 0.33, 0.33, [x1 - 0.55, 2.65, z0 + 0.025], [0, 0, 0], { tex: clockTex() });
    k.label('PIE OF THE DAY: GONE (RONNIE)', 0.85, 0.45, [x1 - 0.55, 2.05, z0 + 0.03], [0, 0, 0], { bg: '#222', fg: '#fff', border: '#ffd400', size: 50 });
    k.label('FOOD HYGIENE RATING: 5 (BEFORE RONNIE STARTED WORKING HERE)', 0.5, 0.3, [x1 - 0.025, 2.3, z0 + 5.3], [0, -Math.PI / 2, 0], { bg: '#2e7d32', fg: '#fff', border: '#fff', size: 34 });
    k.label('ALLERGENS: ASK STAFF. RONNIE IS ALLERGIC TO SALAD.', 0.5, 0.3, [x1 - 0.025, 1.9, z0 + 7.2], [0, -Math.PI / 2, 0], { bg: '#fff8e1', fg: '#c62828', border: '#c62828', size: 34 });
    // ---- the island: a steel prep table (marine edge, undershelf, six legs on bullet feet) with pans under it, colour-coded
    // boards, a knife block, burgers waiting, gastronorm trays of chips, cheese and onions, a bench tin-opener; the pan rack
    // over it on its drop rods, S-hooks and pans
    // (in the middle of the widened room: a good 1m walkway down both sides of it, from the door at the top to the door into the pub)
    const icx = (x0 + 0.72 + x1 - 0.7) / 2, ix0 = icx - 0.4, ix1 = icx + 0.4, iz0 = z0 + 1.8, iz1 = z0 + 5.2, IT = 0.94;
    { k.colliders.push({ min: new THREE.Vector3(ix0, IT - 0.04, iz0), max: new THREE.Vector3(ix1, IT, iz1) }); blk(ix0, iz0, ix1, iz1, IT);
      SB(ix0, iz0, ix1, iz1, IT - 0.035, IT, SSL, 0.75, 0.006); for (const x of [ix0 + 0.008, ix1 - 0.008]) RZ(0.009, iz0 + 0.006, iz1 - 0.006, x, IT - 0.004, SSL, 0.85, 10);
      SB(ix0 + 0.03, iz0 + 0.03, ix1 - 0.03, iz1 - 0.03, IT - 0.1, IT - 0.035, SS, 0.6, 0.004);                                    // the apron
      SB(ix0 + 0.04, iz0 + 0.04, ix1 - 0.04, iz1 - 0.04, 0.26, 0.285, SS, 0.6, 0.004); for (const x of [ix0 + 0.04, ix1 - 0.04]) RZ(0.006, iz0 + 0.05, iz1 - 0.05, x, 0.29, SSL, 0.8, 6);   // the undershelf
      for (const [x, z] of [[ix0 + 0.04, iz0 + 0.04], [ix1 - 0.04, iz0 + 0.04], [ix0 + 0.04, iz1 - 0.04], [ix1 - 0.04, iz1 - 0.04], [ix0 + 0.04, (iz0 + iz1) / 2], [ix1 - 0.04, (iz0 + iz1) / 2]]) {
        RY(0.02, 0.045, IT - 0.1, x, z, SSD, 0.7, 10); TU([[0, 0], [0.012, 0], [0.024, 0.03], [0.022, 0.045], [0, 0.045]], 10, SSL, KM, 0.75, x, 0, z); }
      for (let i = 0; i < 4; i++) { const px = ix0 + 0.2 + (i % 2) * 0.32, pz = iz0 + 0.4 + Math.floor(i / 2) * 0.8, hh = 0.11;      // pans under it
        TU([[0, 0], [0.11, 0], [0.12, 0.01], [0.12, hh - 0.004], [0.126, hh], [0.116, hh], [0.112, 0.012], [0, 0.012]], 18, 0x9aa0a8, KM, 0.7, px, 0.285, pz);
        Pt(bev(0.16, 0.016, 0.026, 0.006), 0x9aa0a8, KM, 0.7, px, 0.285 + hh - 0.02, pz + (i % 2 ? 0.2 : -0.2), [0, Math.PI / 2, 0]); }
      for (const [z, col] of [[iz0 + 0.35, 0xc89a5a], [iz0 + 0.85, 0x2e7d32], [iz0 + 1.35, 0xd32f2f]]) { Pt(bev(0.4, 0.022, 0.3, 0.008), col, col === 0xc89a5a ? KW : KP, 0.35, ix0 + 0.3, IT + 0.011, z); Pt(new THREE.CylinderGeometry(0.012, 0.012, 0.023, 10), 0x2a2a2a, KP, 0.2, ix0 + 0.14, IT + 0.012, z); }   // colour-coded boards
      { const kx = ix1 - 0.125, kz = iz0 + 0.275; Pt(bev(0.15, 0.2, 0.15, 0.012), 0x2a1a10, KW, 0.45, kx, IT + 0.118, kz, [0.35, 0, 0]);   // the knife block, its handles
        if (late()) await breath(); for (let i = 0; i < 4; i++) { Pt(bev(0.014, 0.1, 0.022, 0.006), 0x111111, KP, 0.45, kx - 0.045 + i * 0.03, IT + 0.24, kz + 0.04, [0.35, 0, 0]); Pt(new THREE.CylinderGeometry(0.003, 0.003, 0.016, 6).rotateZ(Math.PI / 2), SSL, KM, 0.8, kx - 0.045 + i * 0.03, IT + 0.25, kz + 0.044); } }
      SB(ix0 + 0.16, iz0 + 1.7, ix0 + 0.44, iz0 + 2.5, IT, IT + 0.02, SSL, 0.8, 0.004);
      for (let i = 0; i < 6; i++) TU([[0, 0], [0.048, 0], [0.052, 0.006], [0.05, 0.016], [0.044, 0.02], [0, 0.021]], 14, 0xb0303a, KF, 0.4, ix0 + 0.3, IT + 0.02, iz0 + 1.8 + i * 0.13);   // burgers ready to cook
      for (let i = 0; i < 3; i++) { const za = iz0 + 2.65 + i * 0.25; SB(ix0 + 0.1, za, ix1 - 0.1, za + 0.2, IT, IT + 0.07, 0xd8dce0, 0.8, 0.008); SB(ix0 + 0.09, za - 0.01, ix1 - 0.09, za + 0.21, IT + 0.07, IT + 0.076, 0xd8dce0, 0.8, 0.003);   // gastronorm trays
        if (i === 0) for (let c = 0; c < 22; c++) Pt(bev(0.012, 0.012, 0.075, 0.003), [0xf2c24a, 0xe8b23a, 0xf6d060][c % 3], KF, 0.3, ix0 + 0.15 + (c % 11) * 0.045, IT + 0.07, za + 0.06 + Math.floor(c / 11) * 0.08, [0, c * 0.4, 0.1]);
        else SB(ix0 + 0.12, za + 0.02, ix1 - 0.12, za + 0.18, IT + 0.05, IT + 0.066, i === 1 ? 0xf2e6b0 : 0xd8c8a0, 0.4, 0.004, KF); }
      for (const z of [iz0 + 1.8, iz0 + 3.2]) k.spawns.push(new THREE.Vector3((ix0 + ix1) / 2, 1.0, z));
      { const tx = ix1 - 0.07, tz = iz1 - 0.09; SB(tx - 0.05, tz - 0.05, tx + 0.05, tz + 0.05, IT, IT + 0.012, 0x555b62, 0.6, 0.004); RY(0.01, IT + 0.012, IT + 0.2, tx, tz, 0xb8bcc2, 0.8, 8);   // the tin-opener
        Pt(bev(0.12, 0.02, 0.02, 0.006), 0x222222, KP, 0.4, tx, IT + 0.2, tz, [0, 0.6, 0]); RY(0.006, IT + 0.21, IT + 0.25, tx + 0.04, tz - 0.027, 0x222222, 0.4, 6); }
      // the pan rack: a steel frame hung on four drop rods from ceiling plates, S-hooks along it, pans hung by their handles
      const ra = (iz0 + iz1) / 2 - 1.2, rb = (iz0 + iz1) / 2 + 1.2, RYv = H - 0.55;
      for (const x of [ix0 + 0.04, ix1 - 0.04]) RZ(0.014, ra, rb, x, RYv, 0x2a2a2a, 0.5, 8, KM);
      for (const z of [ra + 0.04, rb - 0.04]) RX(0.014, ix0 + 0.04, ix1 - 0.04, RYv, z, 0x2a2a2a, 0.5, 8, KM);
      for (const z of [ra + 0.05, rb - 0.05]) for (const x of [ix0 + 0.04, ix1 - 0.04]) { RY(0.006, RYv, H - 0.01, x, z, 0x2a2a2a, 0.5, 6); TU([[0, 0], [0.04, 0], [0.04, 0.008], [0, 0.01]], 10, 0x2a2a2a, KM, 0.5, x, H - 0.01, z); }
      for (let i = 0; i < 6; i++) { const z = (iz0 + iz1) / 2 - 1.0 + i * 0.4, x = i % 2 ? ix0 + 0.04 : ix1 - 0.04, s = i % 2 ? 1 : -1, col = [0x9aa0a8, 0x2a2a2a, 0xb87333][i % 3], hy = RYv - 0.1;
        Pt(new THREE.TorusGeometry(0.02, 0.003, 4, 10, Math.PI * 1.5), 0x888888, KM, 0.7, x, RYv - 0.032, z, [0, Math.PI / 2, 0]); RY(0.003, hy + 0.012, RYv - 0.05, x, z, 0x888888, 0.7, 4);
        Pt(new THREE.TorusGeometry(0.012, 0.003, 4, 10), 0x888888, KM, 0.7, x, hy, z, [0, Math.PI / 2, 0]);
        Pt(bev(0.026, 0.2, 0.014, 0.006), col, KM, 0.6, x + s * 0.005, hy - 0.11, z);                                         // the handle, down from the hook
        TU([[0, 0], [0.12, 0], [0.13, 0.008], [0.135, 0.05], [0.14, 0.055], [0.128, 0.055], [0.122, 0.01], [0, 0.008]], 18, col, KM, 0.65, x + s * 0.03, hy - 0.345, z, [0, 0, s * Math.PI / 2]); } }
    // bins (food waste, general, recycling: pedals, lids on hinges), the mop bucket and its wringer, a fire extinguisher
    // and a fire blanket by the door, a wet floor sign
    for (const [x, col] of [[x0 + 1.55, 0x2e7d32], [x0 + 2.0, 0x37474f], [x0 + 2.45, 0x1565c0]]) { const z = z1 - 0.25;
      TU([[0, 0], [0.17, 0], [0.18, 0.02], [0.2, 0.72], [0.205, 0.74], [0.19, 0.74]], 18, col, KP, 0.45, x, 0, z); for (const y of [0.25, 0.5]) TU([[0.19, 0], [0.196, 0.008], [0.19, 0.016]], 18, col, KP, 0.45, x, y, z);
      TU([[0.21, 0], [0.21, 0.02], [0.18, 0.04], [0.06, 0.055], [0, 0.056]], 18, col, KP, 0.5, x, 0.74, z); Pt(bev(0.08, 0.02, 0.012, 0.006), col, KP, 0.5, x, 0.8, z - 0.19);
      Pt(bev(0.1, 0.02, 0.08, 0.006), 0x222222, KP, 0.3, x, 0.03, z - 0.21); blk(x - 0.21, z - 0.25, x + 0.21, z + 0.21, 0.8); k.colliders.push({ min: new THREE.Vector3(x - 0.2, 0, z - 0.2), max: new THREE.Vector3(x + 0.2, 0.8, z + 0.2) }); }
    { const mx = x1 - 0.35, mz = doorZ1 + 0.35; TU([[0, 0], [0.13, 0], [0.16, 0.26], [0.165, 0.28], [0.155, 0.28], [0.15, 0.26], [0.12, 0.02], [0, 0.02]], 16, 0xffd400, KP, 0.5, mx, 0.04, mz);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; TU([[0, 0], [0.018, 0], [0.018, 0.04], [0, 0.04]], 8, 0x222222, KP, 0.3, mx + Math.cos(a) * 0.11, 0, mz + Math.sin(a) * 0.11); }
      SB(mx - 0.06, mz - 0.16, mx + 0.06, mz - 0.02, 0.3, 0.42, 0xe8c000, 0.5, 0.01, KP);                                     // the wringer
      Pt(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 8), 0x8a5a2a, KW, 0.4, mx + 0.05, 0.84, mz + 0.04, [0, 0, 0.15]);
      TU([[0, 0], [0.04, 0], [0.09, 0.14], [0.03, 0.18], [0, 0.18]], 10, 0xe8e2d0, KF, 0.1, mx - 0.03, 0.06, mz + 0.04); }
    { const ez = doorZ0 - 1.05, ex = x1 - 0.11;      // (along the wall from the kitchen door's leaf)
      TU([[0, 0], [0.065, 0], [0.07, 0.01], [0.07, 0.42], [0.06, 0.47], [0.03, 0.49], [0, 0.49]], 16, 0xd32f2f, KP, 0.6, ex, 0.2, ez); blk(ex - 0.08, ez - 0.08, x1, ez + 0.08, 0.69);
      SB(ex - 0.025, ez - 0.02, ex + 0.025, ez + 0.02, 0.69, 0.74, 0x2a2a2a, 0.5, 0.006); Pt(bev(0.1, 0.012, 0.025, 0.004), 0x2a2a2a, KM, 0.5, ex - 0.04, 0.76, ez, [0, 0, 0.2]);
      Pt(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.7, 0], [-0.03, 0.6, 0.06], [-0.04, 0.35, 0.08]].map(([a, b, c]) => new THREE.Vector3(a, b, c))), 8, 0.008, 5), 0x111111, KP, 0.3, ex, 0, ez);
      TU([[0.071, 0.15], [0.071, 0.3]], 16, 0xf2f2f2, KP, 0.3, ex, 0.2, ez); SB(x1 - 0.04, ez - 0.05, x1, ez + 0.05, 0.4, 0.55, 0x222222, 0.4, 0.004, KP);   // its label band, the wall bracket
      k.label('FIRE', 0.1, 0.06, [ex, 0.45, ez + 0.071], [0, 0, 0], { bg: '#d32f2f', fg: '#fff', border: null, size: 182, ppm: LABEL_PPM });
      SB(x1 - 0.06, ez - 0.45, x1, ez - 0.2, 1.35, 1.65, 0xd32f2f, 0.5, 0.01, KP); for (const z of [ez - 0.4, ez - 0.25]) SB(x1 - 0.07, z - 0.012, x1 - 0.058, z + 0.012, 1.24, 1.36, 0x111111, 0.2, 0.002, KF); }
    k.label('KITCHEN — STAFF ONLY (ESPECIALLY NOT RONNIE)', 1.1, 0.3, [X(195) + 0.1, 2.45, Z(1012)], [0, Math.PI / 2, 0], { bg: '#fff', fg: '#c0392b', border: '#c0392b', size: 40 });
    { const wx = x0 + 0.95, wz = z0 + 3.75; blk(wx - 0.2, wz - 0.2, wx + 0.2, wz + 0.2, 0.6); for (const s of [-1, 1]) Pt(bev(0.3, 0.6, 0.012, 0.01), 0xffd400, KP, 0.55, wx + s * 0.075, 0.3, wz, [s * 0.25, 0.6, 0], YA);   // the wet floor sign: an A-frame, a hinge at the top
      Pt(rodZ(0.006, 0.3, 6), 0x222222, KP, 0.4, wx, 0.59, wz, [0, 0.6, 0]); }
    // ---- more of a real kitchen: the salamander grill over the range, the combi oven on its stand, a utensil rail over the
    // sinks, a stick blender on its bracket, a fly killer
    { const sx0 = x0, sx1 = x0 + 0.46, sz0 = z0 + 0.12, sz1 = z0 + 0.88, sy = 1.56;
      if (late()) await breath(); SB(sx0 + 0.02, sz0, sx1, sz1, sy - 0.16, sy - 0.12, SS, 0.6, 0.008); SB(sx0 + 0.02, sz0, sx1, sz1, sy + 0.1, sy + 0.16, SS, 0.6, 0.012);   // the body: floor, roof
      for (const z of [sz0 + 0.01, sz1 - 0.01]) SB(sx0 + 0.02, z - 0.01, sx1, z + 0.01, sy - 0.16, sy + 0.16, SS, 0.6, 0.006); SB(sx0 + 0.02, sz0, sx0 + 0.05, sz1, sy - 0.16, sy + 0.16, SS, 0.6, 0.006);
      SB(sx0 + 0.05, sz0 + 0.02, sx1 - 0.01, sz1 - 0.02, sy + 0.09, sy + 0.1, 0x1a1a1a, 0.3, 0.002, KP);                         // the dark inside of the roof
      for (let i = 0; i < 4; i++) glow(new THREE.BoxGeometry(0.34, 0.012, 0.02), sx0 + 0.24, sy + 0.08, sz0 + 0.18 + i * 0.13, 0xff3a10);
      for (let i = 0; i < 7; i++) RZ(0.003, sz0 + 0.03, sz1 - 0.03, sx0 + 0.1 + i * 0.05, sy - 0.11, 0x9aa0a8, 0.7, 4);           // the rack, and toast with cheese melting on it
      for (let i = 0; i < 2; i++) { SB(sx0 + 0.2, sz0 + 0.2 + i * 0.26, sx0 + 0.36, sz0 + 0.38 + i * 0.26, sy - 0.108, sy - 0.088, 0xd8a24a, 0.2, 0.004, KF); SB(sx0 + 0.21, sz0 + 0.21 + i * 0.26, sx0 + 0.35, sz0 + 0.37 + i * 0.26, sy - 0.088, sy - 0.08, 0xf2b630, 0.6, 0.003, KG); }
      for (const z of [sz0 + 0.1, sz1 - 0.1]) { SB(sx0 + 0.02, z - 0.012, sx0 + 0.3, z + 0.012, sy - 0.19, sy - 0.16, SSD, 0.6, 0.004); SB(sx0 + 0.02, z - 0.012, sx0 + 0.06, z + 0.012, sy - 0.3, sy - 0.19, SSD, 0.6, 0.004); Pt(bev(0.24, 0.012, 0.024, 0.004), SSD, KM, 0.6, sx0 + 0.17, sy - 0.24, z, [0, 0, 0.427]); }   // gusset brackets
      for (let i = 0; i < 2; i++) knob(sx1, sy + 0.06, sz1 - 0.1 - i * 0.1, 1, 0.8 + i);
      k.lamp(sx1 - 0.05, 1.5, (sz0 + sz1) / 2, 0xff5020, 0.04, false); k.pool(sx0 + 0.3, 1.45, (sz0 + sz1) / 2, 0.5, 0xff6a30); }
    { const cz0 = -2.28, cz1 = -1.38, cx1 = x1, cx0 = x1 - 0.78;      // the combi oven on its stand: tray runners, the door and its deep window, the panel
      for (const z of [cz0 + 0.07, cz1 - 0.07]) for (const x of [cx0 + 0.08, cx1 - 0.06]) { SB(x - 0.018, z - 0.018, x + 0.018, z + 0.018, 0.045, 0.62, SSD, 0.6, 0.004); TU([[0, 0], [0.012, 0], [0.024, 0.03], [0.022, 0.045], [0, 0.045]], 10, SSL, KM, 0.75, x, 0, z); }
      SB(cx0 + 0.05, cz0 + 0.04, cx1, cz1 - 0.04, 0.6, 0.63, SSL, 0.7, 0.004);
      for (const z of [cz0 + 0.1, cz1 - 0.1]) for (let i = 0; i < 3; i++) SB(cx0 + 0.1, z - 0.01, cx1 - 0.02, z + 0.01, 0.14 + i * 0.16, 0.15 + i * 0.16, SSL, 0.7, 0.002);
      for (let i = 0; i < 3; i++) SB(cx0 + 0.12, cz0 + 0.1, cx1 - 0.06, cz1 - 0.1, 0.15 + i * 0.16, 0.162 + i * 0.16, 0xb8bcc2, 0.7, 0.003);   // trays stored under it
      SB(cx0, cz0, cx1, cz1, 0.64, 1.5, SS, 0.6, 0.012); solid(cx0, cz0, cx1, cz1, 0, 1.5);
      SB(cx0 - 0.03, cz0 + 0.04, cx0, cz1 - 0.24, 0.7, 1.44, 0x1a1a1a, 0.5, 0.012, KP); SB(cx0 - 0.034, cz0 + 0.1, cx0 - 0.026, cz1 - 0.3, 0.78, 1.36, 0x3a4a52, 0.95, 0.006, KG);   // the door and its dark glass
      for (let i = 0; i < 5; i++) { SB(cx0 + 0.04, cz0 + 0.12, cx0 + 0.6, cz1 - 0.32, 0.84 + i * 0.1, 0.848 + i * 0.1, 0x9aa0a8, 0.7, 0.002); SB(cx0 + 0.06, cz0 + 0.16, cx0 + 0.3, cz1 - 0.36, 0.848 + i * 0.1, 0.878 + i * 0.1, [0xc8863a, 0xd8a24a, 0x6a3a1a, 0xffcf40, 0xc8863a][i], 0.3, 0.006, KF); }
      k.lamp(cx0 - 0.03, 1.38, (cz0 + cz1 - 0.2) / 2, 0xffc070, 0.03, false);
      Pt(bev(0.035, 0.42, 0.03, 0.012), 0x222222, KP, 0.45, cx0 - 0.07, 1.07, cz1 - 0.28); for (const y of [0.9, 1.24]) Pt(rodX(0.008, 0.04, 8), SSL, KM, 0.85, cx0 - 0.045, y, cz1 - 0.28);   // the handle on its stand-offs
      SB(cx0 - 0.02, cz1 - 0.22, cx0 + 0.002, cz1 - 0.04, 0.7, 1.44, 0x263238, 0.6, 0.006, KP); k.label('180°', 0.12, 0.06, [cx0 - 0.023, 1.32, cz1 - 0.13], [0, -Math.PI / 2, 0], { bg: '#04121a', fg: '#40c4ff', border: null, size: 152 });
      for (let i = 0; i < 3; i++) knob(cx0 - 0.02, 1.18 - i * 0.12, cz1 - 0.13, -1, 0.5 + i, [0x111111, 0xd32f2f, 0x111111][i]);
      SB(cx1 - 0.2, cz0 + 0.1, cx1 - 0.08, cz0 + 0.22, 1.5, 1.62, SSD, 0.6, 0.006);                                             // the vent
      k.label('COMBI', 0.2, 0.05, [cx0 - 0.004, 1.47, (cz0 + cz1) / 2], [0, -Math.PI / 2, 0], { bg: '#c8ccd2', fg: '#263238', border: null, size: 92 }); }
    // a utensil rail over the sinks: S-hooks, ladles, a whisk, tongs, a sieve, a fish slice, each hung by the ring on its handle
    { const ry = z0 + 4.7, rz = z0 + 5.85, RY0 = 1.78;
      RZ(0.008, ry, rz, x0 + 0.06, RY0, 0xb8bcc2, 0.8, 8); for (const z of [ry + 0.04, rz - 0.04]) { Pt(rodX(0.006, 0.05, 6), SSD, KM, 0.7, x0 + 0.035, RY0, z); TU([[0, 0], [0.018, 0], [0.018, 0.006], [0, 0.006]], 10, SSD, KM, 0.7, x0 + 0.01, RY0, z, [0, 0, -Math.PI / 2]); }
      for (let i = 0; i < 7; i++) { const z = ry + 0.1 + i * 0.16, hx = x0 + 0.06, t = i % 6, hy = RY0 - 0.045;
        Pt(new THREE.TorusGeometry(0.012, 0.0025, 4, 10, Math.PI * 1.6), 0x888888, KM, 0.7, hx, RY0 - 0.015, z, [0, Math.PI / 2, 0]); RY(0.0025, hy, RY0 - 0.02, hx, z, 0x888888, 0.7, 4);
        Pt(new THREE.TorusGeometry(0.008, 0.0025, 4, 10), 0x888888, KM, 0.7, hx, hy - 0.004, z, [0, Math.PI / 2, 0]);
        const top = hy - 0.012;
        if (t === 0 || t === 3) { Pt(bev(0.012, 0.3, 0.016, 0.004), 0xd0d4d8, KM, 0.85, hx, top - 0.15, z); Pt(new THREE.SphereGeometry(0.045, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0xd0d4d8, KM, 0.85, hx + 0.03, top - 0.3, z); }   // ladle
        else if (t === 1) { Pt(bev(0.014, 0.16, 0.014, 0.006), 0x222222, KP, 0.4, hx, top - 0.08, z); for (let w = 0; w < 4; w++) Pt(new THREE.TorusGeometry(0.035, 0.0015, 3, 14).scale(1, 2.2, 1), 0xd0d4d8, KM, 0.85, hx, top - 0.24, z, [0, w * Math.PI / 4, 0]); }   // whisk
        else if (t === 2) { for (const s of [-1, 1]) Pt(bev(0.015, 0.3, 0.012, 0.004), 0xd0d4d8, KM, 0.85, hx, top - 0.15, z + s * 0.012, [s * 0.05, 0, 0]); Pt(new THREE.TorusGeometry(0.012, 0.003, 4, 8, Math.PI), 0xd0d4d8, KM, 0.85, hx, top - 0.002, z, [0, Math.PI / 2, 0]); }   // tongs
        else if (t === 4) { Pt(bev(0.012, 0.16, 0.012, 0.004), 0x222222, KP, 0.4, hx, top - 0.08, z); TU([[0, 0], [0.035, 0.005], [0.06, 0.03], [0.065, 0.05], [0.06, 0.05]], 14, 0xc0c4c8, KM, 0.7, hx + 0.05, top - 0.21, z, [0, 0, Math.PI / 2]); }   // sieve
        else { Pt(bev(0.012, 0.2, 0.012, 0.004), 0x222222, KP, 0.4, hx, top - 0.1, z); Pt(bev(0.004, 0.12, 0.09, 0.002), 0xd0d4d8, KM, 0.85, hx + 0.003, top - 0.26, z); for (let s2 = 0; s2 < 3; s2++) Pt(new THREE.BoxGeometry(0.005, 0.07, 0.008), 0x6a6e74, KM, 0.6, hx + 0.004, top - 0.27, z - 0.025 + s2 * 0.025); } } }   // fish slice
    { const bx = x0 + 0.06, bz = z0 + 3.95;      // the stick blender on its wall bracket
      SB(x0, bz - 0.05, x0 + 0.03, bz + 0.05, 1.42, 1.5, 0x2a2a2a, 0.4, 0.006, KP); Pt(new THREE.TorusGeometry(0.035, 0.006, 6, 14, Math.PI), 0x2a2a2a, KP, 0.4, bx, 1.46, bz, [-Math.PI / 2, 0, Math.PI / 2]);
      TU([[0, 0], [0.03, 0], [0.034, 0.05], [0.034, 0.24], [0.028, 0.27], [0, 0.28]], 12, 0x37474f, KP, 0.45, bx, 1.24, bz); Pt(bev(0.012, 0.05, 0.03, 0.004), 0xd32f2f, KP, 0.5, bx + 0.03, 1.44, bz);
      RY(0.012, 0.95, 1.24, bx, bz, 0xd0d4d8, 0.85, 8); TU([[0.012, 0.05], [0.035, 0.02], [0.04, 0], [0.032, -0.002], [0, 0.03]], 12, 0xd0d4d8, KM, 0.85, bx, 0.95, bz, [Math.PI, 0, 0]); }
    { const fz = z1 - 0.02;      // the fly killer: a white case with a front grille over its blue tubes, hung on chains from a wall plate
      if (late()) await breath(); SB(-11.6, fz - 0.07, -11.0, fz - 0.03, 2.26, 2.46, 0xeeeeee, 0.5, 0.008, KP); for (const x of [-11.6, -11.0]) SB(x - 0.01, fz - 0.12, x + 0.01, fz - 0.03, 2.24, 2.48, 0xeeeeee, 0.5, 0.004, KP);
      for (const y of [2.3, 2.4]) glow(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8).rotateZ(Math.PI / 2), -11.3, y, fz - 0.082, 0x5a7aff); k.lamp(-11.3, 2.35, fz - 0.12, 0x6a8aff, 0.06);
      for (let i = 0; i < 12; i++) RY(0.0015, 2.25, 2.47, -11.57 + i * 0.049, fz - 0.115, 0xcccccc, 0.6, 4); for (const y of [2.25, 2.47]) RX(0.004, -11.6, -11.0, y, fz - 0.115, 0xcccccc, 0.6, 5);
      for (const x of [-11.5, -11.1]) { RY(0.002, 2.46, 2.6, x, fz - 0.05, 0x888888, 0.6, 4); } SB(-11.55, fz - 0.065, -11.05, fz + 0.02, 2.6, 2.62, 0xeeeeee, 0.5, 0.004, KP); }
    // the hot glows: one mesh, a colour per glow (one draw)
    { const all = []; for (const [col, list] of glowM) { const c = new THREE.Color(col); for (const g of list) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); all.push(g); } }
      scene.add(new THREE.Mesh(mergeGeometries(all, false), new THREE.MeshBasicMaterial({ vertexColors: true }))); }
  }
  // the toilet and kitchen doors, standing open against their jambs (2.31.x remodel): `e` is the jamb's edge of the gap, `hd` the
  // way into the gap from it, `sd` the side of the wall the leaf swings to. Oak leaves with raised-and-fielded panels, ovolo
  // mouldings, a brass kick plate, push plate and lever handles for the toilets; the kitchen's in white with a porthole and
  // steel plates (trolleys and boots). Built with x = the leaf's thickness, z = its width (fieldDoor's frame), turned for the wall.
  const doorLeaf = (alongX, c, e, hd, sd, gw, kitchen = false) => {
    const W = gw - 0.12, HL = 2.15, TH = 0.044, w0 = 0.112, a = e + hd * 0.07, y0 = 0.005, wc = w0 + W / 2, wl = w0 + W - 0.07;
    const rot = [0, alongX ? 0 : Math.PI / 2, 0];
    const P = (g, col, kd, gl, t, y, w, grain = YA) => Pt(g, col, kd, gl, alongX ? a + t : c + sd * w, y, alongX ? c + sd * w : a + t, rot, grain);
    const BR = 0xc9a24a, STL = 0xd0d4d8, body = kitchen ? 0xf2f2ef : OAKB2;
    P(bev(TH, HL, W, 0.006), body, kitchen ? KP : KW, kitchen ? 0.5 : 0.4, 0, y0 + HL / 2, wc);                         // the leaf
    for (const f of [-1, 1]) { const t = f * TH / 2;
      if (!kitchen) for (const [pa, pb] of [[0.3, 0.95], [1.12, 2.0]]) { const ph = pb - pa, pw = W - 0.24, py = y0 + (pa + pb) / 2;
        P(fieldG(pw, ph, 0.012, 0.03), 0x5e3a1e, KW, 0.45, t + f * 0.002, py, wc);                                         // the raised fields
        for (const s of [-1, 1]) { P(rodZ(0.005, pw + 0.01, 6), OAKB, KW, 0.5, t, py + s * (ph / 2 + 0.002), wc, ZA); P(new THREE.CylinderGeometry(0.005, 0.005, ph + 0.01, 6), OAKB, KW, 0.5, t, py, wc + s * (pw / 2 + 0.002)); } }   // the ovolo round them
      P(bev(0.004, kitchen ? 0.9 : 0.22, W - 0.03, 0.002), kitchen ? STL : BR, KM, 0.7, t + f * 0.002, y0 + (kitchen ? 0.47 : 0.13), wc, ZA);   // kick / protection plates
      P(bev(0.004, 0.32, 0.09, 0.002), kitchen ? STL : BR, KM, 0.75, t + f * 0.002, 1.32, wl, YA);                       // the push plate
      P(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 14).rotateZ(Math.PI / 2), kitchen ? STL : BR, KM, 0.75, t + f * 0.005, 1.0, wl);   // the lever's rose
      P(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8).rotateZ(Math.PI / 2), kitchen ? STL : BR, KM, 0.75, t + f * 0.03, 1.0, wl);
      P(rodZ(0.009, 0.12, 8), kitchen ? STL : BR, KM, 0.75, t + f * 0.055, 1.0, wl - 0.05, ZA); }                          // the lever, back toward the hinge
    if (kitchen) { const py = 1.55;
      P(new THREE.CylinderGeometry(0.15, 0.15, TH + 0.002, 24).rotateZ(Math.PI / 2), 0xcfe6ff, KG, 0.85, 0, py, wc);       // the porthole's glass
      for (const f of [-1, 1]) P(new THREE.TorusGeometry(0.155, 0.012, 6, 28).rotateY(Math.PI / 2), STL, KM, 0.8, f * TH / 2, py, wc); }   // its steel rings
    for (const y of [0.25, 1.1, 1.95]) P(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), kitchen ? STL : BR, KM, 0.75, -hd * (TH / 2 + 0.004), y0 + y, w0 + 0.004);   // the hinges' knuckles
    const wA = c + sd * w0, wB = c + sd * (w0 + W);
    if (alongX) solid(a - TH / 2, Math.min(wA, wB), a + TH / 2, Math.max(wA, wB), 0, y0 + HL); else solid(Math.min(wA, wB), a - TH / 2, Math.max(wA, wB), a + TH / 2, 0, y0 + HL);
  };
  doorLeaf(true, Z(465), X(410), -1, 1, X(410) - X(365));          // the gents', open into the corridor
  doorLeaf(false, X(355), -12.0, 1, -1, 1.2);                     // the disabled toilet's
  doorLeaf(true, Z(605), -4.152, 1, -1, 1.008);                  // the ladies'
  doorLeaf(false, X(195), 1.44, -1, -1, 1.08, true);              // the kitchen's, from the bar
  doorLeaf(true, Z(605), -12.12, 1, 1, 1.152, true);              // the kitchen's back door, from the extension
  // the restaurant entrance: outside door, mat, a menu board
  { const x0 = X(0), x1 = X(195), z0 = Z(1060), z1 = Z(1190), zc = (z0 + z1) / 2;
    R(x0 + 0.2, zc - 0.8, x0 + 1.4, zc + 0.8, 0.01, 0.006, 0x3a3a3a);
    k.label('THE RESTAURANT — WAIT TO BE SEATED (RONNIE: WAIT TO BE STOPPED)', 1.9, 0.4, [x0 + 0.105, 2.68, zc], [0, Math.PI / 2, 0], { bg: '#1b3a2a', fg: '#d4af37', border: '#d4af37', size: 34 });
    R(x1 - 0.7, z0 + 0.2, x1 - 0.2, z0 + 0.5, 1.6, 0.8, DARKWOOD, { block: true }); k.label('TODAY\'S MENU: PIE. PIE AND CHIPS. CHIPS. (RONNIE: ALL OF IT)', 0.45, 0.6, [x1 - 0.45, 1.05, z0 + 0.51], [0, 0, 0], { bg: '#1b2a1b', fg: '#fff', border: '#8a6a3a', size: 40 });
  }
  // the entrance booking area: front doors on the corner, the booking podium, coat hooks
  { const mx = (door.x0 + door.x1) / 2 - door.uz * 0.07, mz = (door.z0 + door.z1) / 2 + door.ux * 0.07;
    // the front doors: a pair of glazed oak doors in a heavy frame, a gilt-lettered fanlight over them, brass push
    // plates and pull handles, kick plates, door closers, the opening hours, EXIT over the top
    { const dx0 = door.x0, dz0 = door.z0, ux = door.ux, uz = door.uz, nx = -uz, nz = ux, ry = door.ry, LL = door.L;
      const at = (s, d) => [dx0 + ux * s + nx * d, dz0 + uz * s + nz * d];
      const kindOf = (c) => c === 0xc9a24a || c === 0x2a2a2a ? [KM, 0.75] : c === 0x8a8a8a ? [KS, 0.2] : [KW, 0.4];
      const piece = (s0, s1, y0, y1, d0, d1, color) => { const [x, z] = at((s0 + s1) / 2, (d0 + d1) / 2), [kd, gl] = kindOf(color); Pt(bev(s1 - s0, y1 - y0, d1 - d0, Math.min(0.008, (Math.min(s1 - s0, y1 - y0, d1 - d0)) / 2 - 1e-4), 2), color, kd, gl, x, (y0 + y1) / 2, z, [0, ry, 0], y1 - y0 > s1 - s0 ? YA : XA); };
      const OAKDR = 0x5a3418, OAKDL = 0x7a4a24, BR = 0xc9a24a;
      if (late()) await breath(); const st = new THREE.Mesh(new THREE.PlaneGeometry(LL - 0.2, 2.2), new THREE.MeshBasicMaterial({ map: streetViewTex(1, true), color: 0xd8d8d8 }));
      void st;      // (no photo of a street: the real car park's out there now)
      piece(0, 0.12, 0.03, H, 0.05, 0.16, OAKDR); piece(LL - 0.12, LL, 0.03, H, 0.05, 0.16, OAKDR);                 // the frame
      piece(0.12, LL - 0.12, 2.28, 2.4, 0.05, 0.16, OAKDR); piece(0.12, LL - 0.12, H - 0.1, H, 0.05, 0.16, OAKDR);
      piece(0, LL, 0, 0.03, 0.05, 0.3, 0x8a8a8a);                                                           // the stone threshold
      { const ft = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#10180f'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(160,190,210,0.25)'; g.fillRect(0, 0, w, h);
          g.font = 'italic 700 46px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8c45a'; g.strokeStyle = '#6a4a12'; g.lineWidth = 2; g.strokeText('The Oysterfleet', w / 2, h / 2); g.fillText('The Oysterfleet', w / 2, h / 2); });
        const [x, z] = at(LL / 2, 0.165); k.label('fanlight', LL - 0.26, H - 2.5, [x, (2.4 + H - 0.1) / 2, z], [0, ry, 0], { tex: ft }); }
      // two leaves: stiles and rails, a fielded panel at the bottom, glass above with a bar, brass furniture
      const lw = (LL - 0.24) / 2; let pushSign = null;
      for (const [i, s0] of [0.12, 0.12 + lw].entries()) { if (late()) await breath(); const s1 = s0 + lw, D0 = 0.06, D1 = 0.11;
        // (wedged wide open: each leaf turned 90° on its hinges, back into the reception, so the way in and out is clear)
        const SH = i === 0 ? 0.12 : LL - 0.12, sw = (s2, d2) => i === 0 ? [SH + (d2 - 0.06), 0.05 - (s2 - SH)] : [SH - (d2 - 0.06), 0.05 - (SH - s2)];
        const piece = (a0, a1, y0, y1, b0, b1, color) => { const [cs, cd] = sw((a0 + a1) / 2, (b0 + b1) / 2), [x, z] = at(cs, cd), [kd, gl] = kindOf(color); Pt(bev(b1 - b0, y1 - y0, a1 - a0, Math.min(0.008, (Math.min(b1 - b0, y1 - y0, a1 - a0)) / 2 - 1e-4), 2), color, kd, gl, x, (y0 + y1) / 2, z, [0, ry, 0], y1 - y0 > a1 - a0 ? YA : ZA); };
        piece(s0, s0 + 0.09, 0.03, 2.27, D0, D1, OAKDL); piece(s1 - 0.09, s1, 0.03, 2.27, D0, D1, OAKDL);
        piece(s0 + 0.09, s1 - 0.09, 0.03, 0.2, D0, D1, OAKDL); piece(s0 + 0.09, s1 - 0.09, 0.8, 0.92, D0, D1, OAKDL); piece(s0 + 0.09, s1 - 0.09, 2.17, 2.27, D0, D1, OAKDL);
        piece(s0 + 0.09, s1 - 0.09, 0.2, 0.8, D0 + 0.01, D1 - 0.01, OAKDR); piece(s0 + 0.15, s1 - 0.15, 0.27, 0.73, D1 - 0.01, D1 + 0.005, OAKDL);   // fielded panel
        piece(s0 + 0.09, s1 - 0.09, 1.55, 1.58, D0 + 0.02, D1 - 0.02, OAKDL);                                     // glazing bar
        piece(s0 + 0.02, s1 - 0.02, 0.03, 0.2, D1, D1 + 0.004, BR);                                                // kick plate
        const hs = i === 0 ? s1 - 0.16 : s0 + 0.16;
        piece(hs - 0.05, hs + 0.05, 1.05, 1.45, D1, D1 + 0.004, BR);                                              // push plate
        { const [x, z] = at(...sw(hs, D1 + 0.07)); k.cyl(0.013, 0.013, 0.5, x, 1.1, z, BR, 10); } piece(hs - 0.015, hs + 0.015, 0.88, 0.9, D1, D1 + 0.07, BR); piece(hs - 0.015, hs + 0.015, 1.32, 1.34, D1, D1 + 0.07, BR);
        { const [x, z] = at(...sw(s0 + lw / 2, D1 + 0.002)); pushSign = k.label('PUSH', 0.12, pushSign ? pushSign.userData.size[1] : 0.04, [x, 1.5, z], [0, ry + (i === 0 ? Math.PI / 2 : -Math.PI / 2), 0], { bg: '#c9a24a', fg: '#2a1a0a', border: null, size: 152, tex: pushSign ? pushSign.material.map : undefined }); }      // (both doors' plates: one picture)
        const hx = i === 0 ? s0 + 0.05 : s1 - 0.05; piece(hx - 0.02, hx + 0.02, 0.4, 0.5, D1, D1 + 0.01, BR); piece(hx - 0.02, hx + 0.02, 1.8, 1.9, D1, D1 + 0.01, BR);   // hinges
        const cs = i === 0 ? s0 + 0.12 : s1 - 0.42; { const [x, z] = at(cs + 0.15, 0.02); Pt(bev(0.3, 0.06, 0.06, 0.01, 2), 0x2a2a2a, KM, 0.75, x, 2.34, z, [0, ry, 0], XA); }         // door closer
        for (let t = 0; t <= 4; t++) { const [px, pz] = at(...sw(s0 + (s1 - s0) * t / 4, (D0 + D1) / 2 + 0.02)); k.blockers.push({ x0: px - 0.04, x1: px + 0.04, z0: pz - 0.04, z1: pz + 0.04, y1: 2.27, pad: 0.15 }); }   // (the open leaf is solid: a row of posts, the wall's on the slant)
      }
      // (no meeting stile or drop bolt: the doors are open)
      // (no meeting stile or drop bolt: the doors are open)
      { const [x, z] = at(LL / 2, 0.168); k.label('EXIT', 0.3, 0.09, [x, H - 0.05, z], [0, ry, 0], { bg: '#1b8a3a', fg: '#fff', border: null, size: 90, glow: true }); }      // (on the frame's head, clear of the fanlight's gilt name)
      { const [x, z] = at(LL + 0.25, 0.12); k.box(0.08, 0.12, 0.04, x, 1.25, z, 0xe8e8e8, { rot: [0, ry, 0] }); k.box(0.03, 0.03, 0.02, x, 1.25, z + 0.02, 0xd32f2f, { rot: [0, ry, 0] }); }   // the light switch / alarm panel
    }
    // reception (copied from the real one, set where the plan shows it): an L-shaped honey-oak raised-panel desk down
    // the left side, its front to the room and the front doors; staff stand behind it, in front of the red angled wall
    // with the glazed office door under the "Reception" plaque
    const TOP = 1.06, fX = 2.86, bX = 2.42, zT = Z(385) + T2, zB = -11.3;
    const OAKF = woodTex('#9a5e28'), OAKP = woodTex('#b2763a'), OAKD = woodTex('#7e4a1e');
    const TB = (x0, z0, x1, z1, h, y, tex) => k.texBox(Math.abs(x1 - x0), h, Math.abs(z1 - z0), (x0 + x1) / 2, y, (z0 + z1) / 2, tex);
    TB(bX, zT, fX, zB, TOP, TOP / 2, OAKF);
    k.colliders.push(new THREE.Box3(new THREE.Vector3(bX, 0, zT), new THREE.Vector3(fX, TOP, zB)));
    // raised-and-fielded panels on a front: along z (facing +x) or along x (facing +z)
    const panels = (alongZ, c, a0, a1) => {
      const L = a1 - a0, np = Math.max(1, Math.round(L / 0.55)), pw = L / np;
      const BX = (p0, p1, d0, d1, y0, y1, tex, color) => { if (alongZ) { if (tex) TB(c + d0, p0, c + d1, p1, y1 - y0, (y0 + y1) / 2, tex); else R(c + d0, p0, c + d1, p1, y1 - y0, (y0 + y1) / 2, color); } else { if (tex) TB(p0, c + d0, p1, c + d1, y1 - y0, (y0 + y1) / 2, tex); else R(p0, c + d0, p1, c + d1, y1 - y0, (y0 + y1) / 2, color); } };
      BX(a0, a1, 0, 0.025, 0, 0.1, null, 0x5a3416);                                                   // kick plinth
      for (let i = 0; i <= np; i++) BX(a0 + i * pw - 0.045, a0 + i * pw + 0.045, 0, 0.03, 0.1, TOP - 0.06, OAKF);      // stiles
      BX(a0, a1, 0, 0.03, 0.1, 0.21, OAKF); BX(a0, a1, 0, 0.03, TOP - 0.15, TOP - 0.06, OAKF); BX(a0 - 0.01, a1 + 0.01, 0.02, 0.045, TOP - 0.035, TOP, null, 0x6e4018);
      for (let i = 0; i < np; i++) { const p0 = a0 + i * pw + 0.045, p1 = a0 + (i + 1) * pw - 0.045, y0 = 0.21, y1 = TOP - 0.15;
        BX(p0, p1, 0.005, 0.012, y0, y1, OAKD); BX(p0 + 0.035, p1 - 0.035, 0.012, 0.03, y0 + 0.035, y1 - 0.035, OAKP);
        BX(p0 + 0.035, p0 + 0.047, 0.03, 0.034, y0 + 0.035, y1 - 0.035, null, 0xc48a4a); BX(p1 - 0.047, p1 - 0.035, 0.03, 0.034, y0 + 0.035, y1 - 0.035, null, 0xc48a4a);
        BX(p0 + 0.035, p1 - 0.035, 0.03, 0.034, y1 - 0.047, y1 - 0.035, null, 0xc48a4a); BX(p0 + 0.035, p1 - 0.035, 0.03, 0.034, y0 + 0.035, y0 + 0.047, null, 0x6e4018); }
    };
    panels(true, fX, zT + 0.02, zB);                     // the long front, facing the room and the doors
    panels(false, zB, bX, fX);                           // the end, facing down the room
    // the cream solid-surface top, overhanging the fronts, with rounded front edges
    R(bX - 0.02, zT, fX + 0.07, zB + 0.07, 0.035, TOP + 0.0175, 0xf1e9d4, { collide: true });
    k.parts.push(part(new THREE.CylinderGeometry(0.0175, 0.0175, zB + 0.07 - zT, 10), 0xf1e9d4, [fX + 0.07, TOP + 0.0175, (zT + zB + 0.07) / 2], [Math.PI / 2, 0, 0]));
    k.parts.push(part(new THREE.CylinderGeometry(0.0175, 0.0175, fX + 0.09 - bX, 10), 0xf1e9d4, [(bX - 0.02 + fX + 0.07) / 2, TOP + 0.0175, zB + 0.07], [0, 0, Math.PI / 2]));
    R(bX - 0.02, zT, fX + 0.07, zB + 0.07, 0.006, TOP - 0.003, 0xc9bfa6);
    blk(bX - 0.02, zT, fX + 0.09, zB + 0.09, TOP + 0.05);
    // on top: tulips in a glass vase, the bell, the signing-in book and pen, the leaflet rack, a pot of yellow flowers, the card machine
    { const vx = fX - 0.2, vz = zT + 0.45; k.cyl(0.05, 0.04, 0.24, vx, TOP + 0.155, vz, 0xd8eef0, 12); k.cyl(0.046, 0.036, 0.1, vx, TOP + 0.085, vz, 0x9ac0a0, 12);
      for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.02 + (i % 3) * 0.025, hgt = 0.3 + (i % 4) * 0.05, tx = vx + Math.cos(a) * r, tz = vz + Math.sin(a) * r;
        const stm = new THREE.CylinderGeometry(0.004, 0.004, hgt, 4); stm.rotateZ(Math.cos(a) * r * 2.5); stm.rotateX(-Math.sin(a) * r * 2.5); k.parts.push(part(stm, 0x4a8a2a, [(vx + tx) / 2, TOP + 0.04 + hgt / 2, (vz + tz) / 2]));
        k.parts.push(part(new THREE.SphereGeometry(0.026, 8, 6).scale(1, 1.4, 1), i % 3 ? 0xffd21a : 0xf5c000, [tx, TOP + 0.05 + hgt, tz]));
        const lf = new THREE.SphereGeometry(0.03, 6, 4); lf.scale(0.35, 1.6, 0.12); lf.rotateY(a); k.parts.push(part(lf, 0x3a7a24, [vx + Math.cos(a) * 0.03, TOP + 0.3, vz + Math.sin(a) * 0.03])); } }
    k.cyl(0.04, 0.05, 0.035, fX - 0.1, TOP + 0.053, -12.85, 0xd4af37, 12); k.cyl(0.006, 0.006, 0.03, fX - 0.1, TOP + 0.083, -12.85, 0x333333, 6);
    R(fX - 0.32, -12.6, fX - 0.06, -12.1, 0.025, TOP + 0.048, 0x7a1f24); R(fX - 0.3, -12.58, fX - 0.08, -12.12, 0.012, TOP + 0.066, 0xfaf6ea);
    k.label('SIGN IN: "RONNIE: TABLE FOR ONE, FOOD FOR TWELVE"', 0.42, 0.2, [fX - 0.19, TOP + 0.073, -12.35], [-Math.PI / 2, 0, Math.PI / 2], { bg: '#faf6ea', fg: '#111', border: null, size: 44 });
    k.parts.push(part(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6), 0x1a1a1a, [fX - 0.12, TOP + 0.078, -12.2], [0, 1.2, Math.PI / 2]));
    { const lx = fX - 0.2, lz = -13.35; R(lx - 0.08, lz - 0.16, lx + 0.08, lz + 0.16, 0.02, TOP + 0.045, 0x3a2416);
      for (let i = 0; i < 3; i++) { const z = lz - 0.1 + i * 0.1; R(lx - 0.03, z - 0.045, lx - 0.02, z + 0.045, 0.2, TOP + 0.15, 0x2a1a10, { rot: [0, 0, 0.25] });
        k.label(['TONIGHT: QUIZ', 'SUNDAY ROAST', 'DARTS LEAGUE'][i], 0.08, 0.17, [lx - 0.01, TOP + 0.17, z], [0, Math.PI / 2, -0.25], { bg: ['#1b3a2a', '#7a1f24', '#d4af37'][i], fg: '#fff', border: null, size: 226, ppm: LABEL_PPM }); } }
    { const px = bX + 0.1, pz = zB - 0.17; k.cyl(0.065, 0.05, 0.11, px, TOP + 0.09, pz, 0xf6f2e8, 14);
      for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.02 + (i % 4) * 0.018; k.parts.push(part(new THREE.SphereGeometry(0.022, 6, 4), i % 2 ? 0xffd21a : 0xffe56a, [px + Math.cos(a) * r, TOP + 0.163 + (i % 3) * 0.004, pz + Math.sin(a) * r])); }
      for (let i = 0; i < 8; i++) { const lf = new THREE.SphereGeometry(0.03, 6, 4); lf.scale(0.4, 1.4, 0.12); lf.rotateY(i * 0.8); k.parts.push(part(lf, 0x3a7a24, [px + Math.cos(i * 0.8) * 0.03, TOP + 0.17, pz + Math.sin(i * 0.8) * 0.03])); } }
    R(fX - 0.25, -11.55, fX - 0.1, -11.4, 0.05, TOP + 0.06, 0x222222); k.box(0.1, 0.02, 0.06, fX - 0.17, TOP + 0.09, -11.47, 0x111111, { rot: [0, 0, 0.3] });   // card machine
    R(bX + 0.02, -12.02, bX + 0.3, -11.72, 0.01, TOP + 0.04, 0x1b2a1b); for (let i = 0; i < 5; i++) R(bX + 0.03, -12.01, bX + 0.29, -11.73, 0.008, TOP + 0.05 + i * 0.009, i % 2 ? 0x1b2a1b : 0x162216);   // menus
    k.spawns.push(new THREE.Vector3(fX - 0.25, TOP + 0.15, -12.9));
    // behind the desk: a lower work top on cupboards (the booking screen, the phone, the till drawer), a swivel chair
    { const zC = -13.87;      // (where its back corner clears the angled wall)
      R(bX - 0.3, zC, bX, zB, 0.03, 0.78, 0xe8dfc8); R(bX - 0.28, zC, bX, zB, 0.76, 0.38, 0xd8cdb4);
      for (let z = zC + 0.05; z < zB - 0.4; z += 0.5) { R(bX - 0.29, z, bX - 0.28, z + 0.46, 0.66, 0.4, 0xe2d8c0); k.box(0.012, 0.012, 0.1, bX - 0.3, 0.66, z + 0.23, 0xb8bcc2); }
      k.box(0.03, 0.28, 0.44, bX - 0.12, 1.0, -12.9, 0x111111, { rot: [0, 0, -0.15] }); k.box(0.005, 0.24, 0.4, bX - 0.136, 1.0, -12.9, 0x2a6ad8, { rot: [0, 0, -0.15] }); k.box(0.04, 0.16, 0.04, bX - 0.06, 0.86, -12.9, 0x222222);
      R(bX - 0.27, -13.1, bX - 0.15, -12.75, 0.02, 0.805, 0x222222); R(bX - 0.25, -12.3, bX - 0.05, -12.1, 0.05, 0.82, 0x222222); R(bX - 0.22, -11.95, bX - 0.05, -11.85, 0.06, 0.825, 0x111111);
      const sx = bX - 0.45, sz = -12.45; k.cyl(0.25, 0.25, 0.06, sx, 0.47, sz, 0x1a1a1a, 14); k.box(0.06, 0.45, 0.42, sx - 0.24, 0.75, sz, 0x1a1a1a); k.cyl(0.025, 0.025, 0.4, sx, 0.25, sz, 0x555555, 8);
      for (let i = 0; i < 5; i++) { const a = i * 1.2566; k.box(0.26, 0.025, 0.03, sx + Math.cos(a) * 0.13, 0.04, sz + Math.sin(a) * 0.13, 0x333333, { rot: [0, -a, 0] }); }
      blk(sx - 0.28, sz - 0.22, sx + 0.2, sz + 0.22, 0.9); blk(bX - 0.3, zT, bX, zB, 0.8); }
    // the angled wall behind: painted deep red with a dado, the office door with frosted glass, the "Reception" plaque,
    // a key cabinet, a round clock, a framed licence
    { const ax = X(615), az = Z(465), bxW = X(695), bzW = Z(385), LW = Math.hypot(bxW - ax, bzW - az), ux = (bxW - ax) / LW, uz = (bzW - az) / LW, nx = -uz, nz = ux, ry = Math.atan2(-uz, ux), lry = Math.atan2(nx, nz);
      const at = (s, d) => [ax + ux * s + nx * d, az + uz * s + nz * d];
      const piece = (s0, s1, y0, y1, d0, d1, color) => { const [x, z] = at((s0 + s1) / 2, (d0 + d1) / 2); k.box(s1 - s0, y1 - y0, d1 - d0, x, (y0 + y1) / 2, z, color, { rot: [0, ry, 0] }); };
      const RED = 0x9e1f26, d0 = 0.08;
      piece(0.08, LW - 0.08, 0, H, d0, d0 + 0.006, RED);                                                   // red paint
      { const [x0, z0] = at(0.08, 0), [x1, z1] = at(LW - 0.08, 0), rs = (y, pr, c, kd, gl) => runSeg(x0, z0, x1, z1, nx, nz, y, pr, c, kd, gl, d0 + 0.006);   // skirting, dado, picture rail, cornice
        rs(0, PROF.skirt, 0x3a1a10, KW, 0.45); rs(0.9, PROF.dado, 0x6a1a1a, KW, 0.5); rs(2.42, PROF.rail, 0x6a1a1a, KW, 0.5); rs(H - 0.15, PROF.cornice, 0xf4f0e6, KP, 0.25); }
      const ds = LW / 2 + 0.15;                                                                           // the office door
      const pB = (s0, s1, y0, y1, e0, e1, color, kd = KW, gl = 0.4) => { const [x, z] = at((s0 + s1) / 2, (e0 + e1) / 2); Pt(bev(s1 - s0, y1 - y0, e1 - e0, Math.min(0.008, (e1 - e0) / 2 - 1e-4), 2), color, kd, gl, x, (y0 + y1) / 2, z, [0, ry, 0], XA); };
      pB(ds - 0.55, ds + 0.55, 0, 2.22, d0, d0 + 0.06, 0x8a5a2a); pB(ds - 0.47, ds + 0.47, 0, 2.14, d0 + 0.06, d0 + 0.08, 0xa06a32);   // the architrave, the leaf
      if (late()) await breath(); pB(ds - 0.4, ds + 0.4, 0.08, 0.92, d0 + 0.08, d0 + 0.09, 0x8a5a26); pB(ds - 0.34, ds + 0.34, 0.14, 0.86, d0 + 0.09, d0 + 0.1, 0xb07a3e);
      pB(ds - 0.4, ds + 0.4, 1.06, 2.1, d0 + 0.08, d0 + 0.095, 0xe8eef0, KG, 0.6); pB(ds - 0.36, ds + 0.36, 1.1, 2.06, d0 + 0.095, d0 + 0.1, 0xd6dde0, KG, 0.6);   // frosted glass
      pB(ds - 0.01, ds + 0.01, 1.1, 2.06, d0 + 0.1, d0 + 0.106, 0x8a5a26); pB(ds - 0.36, ds + 0.36, 1.57, 1.59, d0 + 0.1, d0 + 0.106, 0x8a5a26);
      { const [x, z] = at(ds + 0.38, d0 + 0.084); Pt(bev(0.05, 0.2, 0.008, 0.003, 2), 0xd4af37, KM, 0.75, x, 1.0, z, [0, ry, 0]);          // a brass handle on its backplate, a keyhole
        const [hx, hz] = at(ds + 0.38, d0 + 0.105); Pt(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 8).rotateX(Math.PI / 2), 0xd4af37, KM, 0.75, hx, 1.04, hz, [0, ry, 0]);
        const [lx, lz] = at(ds + 0.33, d0 + 0.125); Pt(new THREE.CylinderGeometry(0.009, 0.009, 0.11, 10).rotateZ(Math.PI / 2), 0xd4af37, KM, 0.8, lx, 1.04, lz, [0, ry, 0]);
        Pt(bev(0.008, 0.02, 0.002, 0.001), 0x1a1a1a, KP, 0.3, x, 0.95, z + 0, [0, ry, 0]);
        for (const y of [0.25, 1.1, 1.95]) { const [qx, qz] = at(ds - 0.475, d0 + 0.08); Pt(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), 0xd4af37, KM, 0.75, qx, y, qz); } }
      { const [x, z] = at(ds, d0 + 0.106); k.label('PRIVATE', 0.22, 0.07, [x, 1.38, z], [0, lry, 0], { bg: '#f5f0e6', fg: '#7a1f24', border: '#7a1f24', size: 84 }); }
      piece(ds - 0.62, ds + 0.62, 2.34, 2.66, d0, d0 + 0.03, 0x5a1214); { const [x, z] = at(ds, d0 + 0.031); k.label('Reception', 1.1, 0.26, [x, 2.5, z], [0, lry, 0], { bg: '#7a1a1e', fg: '#f3e2c0', border: '#c9a24a', size: 70 }); }
      piece(0.25, 0.68, 1.3, 1.85, d0, d0 + 0.12, 0x6a3a1a); piece(0.28, 0.65, 1.33, 1.82, d0 + 0.12, d0 + 0.13, 0x7a4a26); { const [x, z] = at(0.6, d0 + 0.14); k.box(0.02, 0.06, 0.02, x, 1.58, z, 0xd4af37); }   // key cabinet
      const clk = canvasTex(128, 128, (g) => { g.fillStyle = '#f5f0e6'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#2a1a10'; g.stroke(); g.fillStyle = '#111'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(62 + Math.sin(a) * 50, 62 - Math.cos(a) * 50, 4, 4); } g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 28); g.moveTo(64, 64); g.lineTo(92, 70); g.stroke(); });
      { const [x, z] = at(0.46, d0 + 0.012); k.label('clock', 0.3, 0.3, [x, 2.15, z], [0, lry, 0], { tex: clk }); }
      { const [x, z] = at(LW - 0.35, d0 + 0.02); piece(LW - 0.55, LW - 0.15, 1.45, 1.95, d0, d0 + 0.025, 0xb8923a); k.label('PREMISES LICENCE\nTHE OYSTERFLEET, CANVEY ISLAND', 0.34, 0.38, [x + nx * 0.008, 1.7, z + nz * 0.008], [0, lry, 0], { bg: '#faf6ea', fg: '#2a1a0a', border: null, size: 54 }); }
    }
    // the red leather chesterfield tub chair in front, on the right, angled towards the desk
    { const ax = 3.47, az = -13.58, ry = Math.atan2(-0.45, -0.9), c = Math.cos(ry), s = Math.sin(ry), LEA = 0x8e1a22, LEAD = 0x6e1018;
      const rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
      const P = (geo, col, lx, y, lz, rot = [0, 0, 0]) => k.parts.push(part(geo, col, [ax + lx * c + lz * s, y, az - lx * s + lz * c], [rot[0], ry + rot[1], rot[2]]));
      P(rb(0.74, 0.3, 0.7, 0.06), LEAD, 0, 0.22, 0); P(rb(0.56, 0.12, 0.54, 0.05), LEA, 0, 0.42, -0.04);
      for (let i = 0; i < 4; i++) k.parts.push(part(new THREE.CylinderGeometry(0.025, 0.02, 0.08, 8), 0x2a1a10, [ax + (i % 2 ? 0.3 : -0.3) * c + (i < 2 ? 0.28 : -0.28) * s, 0.04, az - (i % 2 ? 0.3 : -0.3) * s + (i < 2 ? 0.28 : -0.28) * c]));
      for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 - 1.25 + i * 2.5 / 8, lx = Math.cos(a) * 0.3, lz = -Math.sin(a) * 0.3 + 0.0;   // the curved buttoned back and arms
        P(rb(0.2, 0.42, 0.12, 0.05), i % 2 ? LEA : 0x961d26, lx, 0.58, lz, [0, a + Math.PI / 2, 0]);
        P(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), LEA, lx * 1.03, 0.8, lz * 1.03, [0, a + Math.PI / 2, Math.PI / 2]);
        for (const y of [0.5, 0.64]) P(new THREE.SphereGeometry(0.012, 6, 4), 0x4a0a10, lx * 0.82, y + (i % 2) * 0.05, lz * 0.82); }
      k.blockers.push({ x0: ax - 0.42, x1: ax + 0.42, z0: az - 0.42, z1: az + 0.42, y1: 0.75 });
      k.colliders.push(new THREE.Box3(new THREE.Vector3(ax - 0.36, 0, az - 0.36), new THREE.Vector3(ax + 0.36, 0.37, az + 0.36)));      // the base, and the seat cushion on it (a square inside it: it's turned)
      { const h = 0.27 / (Math.abs(c) + Math.abs(s)), qx = ax - 0.04 * s, qz = az - 0.04 * c; k.colliders.push(new THREE.Box3(new THREE.Vector3(qx - h, 0.36, qz - h), new THREE.Vector3(qx + h, 0.48, qz + h))); } }
    // on the wall between the desk and the doors: framed awards and an "Est. 1931" brass plaque; a brass lantern overhead
    { const wz2 = Z(385) + T2;
      [[3.35, 1.75, 'CAMRA PUB OF THE YEAR 2019\nESSEX'], [3.85, 1.75, 'GOOD BEER GUIDE\nLISTED'], [3.6, 1.32, 'FOOD HYGIENE RATING 5\nVERY GOOD']].forEach(([x, y, t]) => {
        R(x - 0.2, wz2, x + 0.2, wz2 + 0.025, 0.28, y, 0xb8923a); k.label(t, 0.34, 0.21, [x, y, wz2 + 0.027], [0, 0, 0], { bg: '#faf6ea', fg: '#2a1a0a', border: '#7a1f24', size: 54 }); });      // (never taller than its frame, 0.28)
      R(3.42, wz2, 3.78, wz2 + 0.02, 0.14, 2.15, 0xc9a24a); k.label('EST. 1931', 0.32, 0.1, [3.6, 2.15, wz2 + 0.022], [0, 0, 0], { bg: '#c9a24a', fg: '#2a1a0a', border: null, size: 60 });
      const lx = 3.9, lz = -12.0; k.cyl(0.006, 0.006, 0.5, lx, H - 0.25, lz, 0x222222, 4); k.cyl(0.12, 0.14, 0.04, lx, H - 0.52, lz, 0x2a2a2a, 4);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; k.box(0.015, 0.34, 0.015, lx + Math.cos(a) * 0.12, H - 0.71, lz + Math.sin(a) * 0.12, 0xb8923a); }
      k.parts.push(part(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 4, 1, true), 0xf4ecd0, [lx, H - 0.71, lz], [0, Math.PI / 4, 0])); k.cyl(0.13, 0.1, 0.05, lx, H - 0.9, lz, 0x2a2a2a, 4); k.lamp(lx, H - 0.72, lz, 0xffd8a0, 0.06); k.pool(lx, 0, lz, 2.4, 0xffd8a0); }
    // a "please wait to be seated" stand on the way into the pub
    // (by the angled wall, out of the way in)
    // the "please wait" sign (2.31.182): a weighted cast-iron foot, a turned brass pole with collars and a cup at the
    // top, the green board in a moulded gilt frame
    const waitSign = () => { const sx = 3.45, sz = -9.6;
      Pt(lathe([[0, 0], [0.2, 0], [0.2, 0.012], [0.17, 0.02], [0.12, 0.035], [0.06, 0.05], [0.035, 0.07], [0, 0.07]], 24), 0x1e1e1e, KM, 0.5, sx, 0, sz);
      Pt(lathe([[0, 0], [0.022, 0], [0.022, 0.02], [0.014, 0.032], [0.014, 0.52], [0.019, 0.53], [0.019, 0.55], [0.014, 0.56], [0.014, 1.0], [0.022, 1.01], [0.026, 1.03], [0.026, 1.05], [0, 1.05]], 14), 0xc9a24a, KM, 0.8, sx, 0.07, sz);
      Pt(bev(0.46, 0.32, 0.02, 0.004), 0x1b3a2a, KP, 0.4, sx, 1.29, sz);
      const fr = rectPath(-0.25, -0.18, 0.25, 0.18); fr.holes.push(rectPath(-0.222, -0.152, 0.222, 0.152, THREE.Path)); slabShape(fr, 0.03, 0.006, 0xc9a24a, KM, 0.7, sx, 1.29, sz + 0.015, 0, -1);
      k.label('PLEASE WAIT TO BE SEATED', 0.44, 0.3, [sx, 1.29, sz - 0.0115], [0, Math.PI, 0], { bg: '#1b3a2a', fg: '#d4af37', border: '#d4af37', size: 44 }); blk(sx - 0.22, sz - 0.22, sx + 0.22, sz + 0.22, 1.5); };
    waitSign();
    // a big coir mat inside the front doors, in a black rubber border
    { const mx = (door.x0 + door.x1) / 2 - door.uz * 0.82, mz = (door.z0 + door.z1) / 2 + door.ux * 0.82;
      Pt(bev(door.L - 0.3, 0.012, 1.0, 0.004), 0x1e1e1e, KP, 0.2, mx, 0.006, mz, [0, door.ry, 0]);
      Pt(bev(door.L - 0.38, 0.004, 0.92, 0.0015), 0x8a6a3a, KF, 0.05, mx, 0.013, mz, [0, door.ry, 0]);
      const mt = canvasTex(256, 96, (g, w, h) => { let q = 7; const R = () => (q = q * 16807 % 2147483647) / 2147483647;      // (its flecks where they were last time, not up to chance: the sheet it's on can be kept, keptsheets.js)
        g.fillStyle = '#8a6a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '60,40,20' : '170,140,90'},0.4)`; g.fillRect(R() * w, R() * h, 2, 2); } g.fillStyle = '#3a2614'; g.font = `900 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WELCOME', w / 2, h / 2); });
      k.label('mat', door.L - 0.5, 0.75, [mx, 0.016, mz], [-Math.PI / 2, 0, door.ry], { tex: mt }); }
    // the waiting bench along the left wall (a leather booth bench, as in the bar), framed old photos over it, the welcome sign above
    { const bx = X(615) + 0.08, bz0 = Z(470), bz1 = Z(585);
      if (late()) await breath(); bench(true, bx, bz0, bz1, 1);
      const photo = (seed) => canvasTex(160, 120, (g, w, h) => { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a4a3a'; g.fillRect(12, 12, w - 24, h - 24); g.fillStyle = '#b8a888'; g.fillRect(12, 60 + seed * 5, w - 24, 48 - seed * 5); for (let i = 0; i < 4 + seed; i++) { g.fillStyle = '#2a1e14'; g.fillRect(20 + i * 25, 40 + (i % 2) * 8, 10, 30); g.beginPath(); g.arc(25 + i * 25, 36 + (i % 2) * 8, 6, 0, 7); g.fill(); } g.fillStyle = '#3a2a1a'; g.font = 'italic 10px Georgia'; g.fillText(['The Oysterfleet, 1952', 'Darts team, 1978', 'Opening night, 1931'][seed % 3], 18, h - 4); });
      if (late()) await breath(); [[bz0 + 0.5, 1.6, 0], [bz0 + 1.25, 1.72, 1], [bz0 + 2.0, 1.6, 2]].forEach(([z, y, sd]) => pictureAt(bx + 0.004, y, z, 1, 0, 0.42, 0.3, photo(sd)));
      if (late()) await breath(); k.label('WELCOME TO THE OYSTERFLEET — PLEASE KEEP RONNIE AWAY FROM THE BAR SNACKS', 2.2, 0.36, [bx + 0.004, 2.6, (bz0 + bz1) / 2], [0, Math.PI / 2, 0], { bg: '#1b3a2a', fg: '#d4af37', border: '#d4af37', size: 38 }); }
    // coat hooks with coats on the back wall, an umbrella stand by the door, two big plants
    // the coat rack (2.31.182): a moulded oak board with brass double hooks on backplates, a hat shelf on scrolled
    // brackets over it; real coats hanging off it by their loops (shoulders, sleeves, cuffs, collars or hoods, buttons,
    // pocket flaps, a hem), a striped scarf, a flat cap and a bobble hat on the shelf, a brolly hooked on the end; a
    // spun-brass umbrella stand with a drip tray
    const coatRack = () => { const hx = X(835) - 0.08, rz0 = Z(430), rz1 = Z(430) + 1.45, rzc = (rz0 + rz1) / 2, OAKR = 0x5a3418, BR2 = 0xc9a24a;
      Pt(bev(0.025, 0.16, rz1 - rz0, 0.005), OAKR, KW, 0.45, hx - 0.0125, 1.75, rzc, [0, 0, 0], ZA);                                   // the board
      for (const y of [1.665, 1.835]) Pt(rodZ(0.01, rz1 - rz0 + 0.04, 8), 0x3a2416, KW, 0.5, hx - 0.02, y, rzc, [0, 0, 0], ZA);            // beads along its edges
      for (const e of [-1, 1]) Pt(bev(0.03, 0.2, 0.02, 0.005), 0x3a2416, KW, 0.45, hx - 0.015, 1.75, rzc + e * ((rz1 - rz0) / 2 + 0.01));  // end blocks
      // the hat shelf on two scrolled brackets
      Pt(bev(0.3, 0.025, rz1 - rz0 - 0.2, 0.006), OAKR, KW, 0.5, hx - 0.15, 2.02, rzc + 0.05, [0, 0, 0], ZA); Pt(rodZ(0.0135, rz1 - rz0 - 0.2, 10), OAKR, KW, 0.55, hx - 0.3, 2.02, rzc + 0.05, [0, 0, 0], ZA);
      k.colliders.push({ min: new THREE.Vector3(hx - 0.31, 2.0, rz0 + 0.25), max: new THREE.Vector3(hx, 2.035, rz1 + 0.05) });
      for (const z of [rz0 + 0.35, rz1 - 0.1]) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 0.2); s.lineTo(0.26, 0.2); s.lineTo(0.26, 0.17); s.quadraticCurveTo(0.08, 0.15, 0.04, 0.02); s.lineTo(0.03, 0); s.lineTo(0, 0);
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 8 }); g.deleteAttribute('uv'); g.translate(0, 0, -0.0125); g.rotateY(Math.PI);
        Pt(g, OAKR, KW, 0.45, hx, 1.8075, z); }
      // the hooks: a backplate, the stem, a ball-ended top hook and the lower curl
      const hook = (z, y = 1.72) => { Pt(bev(0.006, 0.07, 0.03, 0.002), BR2, KM, 0.8, hx - 0.028, y + 0.02, z);
        Pt(rodX(0.005, 0.07, 8), BR2, KM, 0.8, hx - 0.06, y, z); Pt(new THREE.TorusGeometry(0.018, 0.004, 6, 10, Math.PI).rotateZ(Math.PI / 2), BR2, KM, 0.8, hx - 0.095, y + 0.018, z, [0, Math.PI / 2, 0]);
        Pt(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 8), BR2, KM, 0.8, hx - 0.045, y + 0.04, z, [0, 0, -0.5]); Pt(new THREE.SphereGeometry(0.008, 8, 6), BR2, KM, 0.8, hx - 0.06, y + 0.068, z); };
      for (const dz of [0.18, 0.39, 0.6, 0.81, 1.02, 1.32]) hook(rz0 + dz);
      // the coats
      const C = (geo, col, pos, rot = [0, 0, 0], scl = [1, 1, 1], kd = KF, gl = 0.15) => k.parts.push(sp(geo, col, kd, pos, rot, { gloss: gl, scl }));
      const coat = (z, col, len, opts = {}) => {
        const cx = hx - 0.13, top = 1.7, dk = new THREE.Color(col).multiplyScalar(0.7).getHex(), kd = opts.wax ? KL : KF, gl = opts.wax ? 0.45 : 0.12;
        C(new THREE.SphereGeometry(0.17, 14, 10), col, [cx, top - 0.06, z], [0, 0, 0], [0.55, 0.45, 1.25], kd, gl);                    // hunched shoulders
        C(new THREE.CylinderGeometry(0.17, 0.22, len, 16, 3), col, [cx - 0.01, top - 0.1 - len / 2, z], [0, 0, 0], [0.55, 1, 1.1], kd, gl);   // the body, flaring
        C(new THREE.TorusGeometry(0.2, 0.008, 4, 20), dk, [cx - 0.01, top - 0.1 - len + 0.01, z], [Math.PI / 2, 0, 0], [0.56, 1.12, 1], kd, gl);   // the hem
        for (const sd of [-1, 1]) { C(new THREE.CylinderGeometry(0.045, 0.055, len * 0.85, 10), dk, [cx - 0.02, top - 0.12 - len * 0.42, z + sd * 0.2], [sd * 0.06, 0, 0], [1, 1, 1], kd, gl);   // sleeves
          C(new THREE.CylinderGeometry(0.057, 0.057, 0.05, 10), dk, [cx - 0.02, top - 0.12 - len * 0.84, z + sd * 0.215], [sd * 0.06, 0, 0], [1, 1, 1], kd, gl);   // cuffs
          C(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 10), 0x1a1a1a, [cx - 0.02, top - 0.12 - len * 0.865, z + sd * 0.217], [sd * 0.06, 0, 0], [1, 1, 1], KF, 0.05); }   // the dark inside of each cuff
        C(bev(0.02, len * 0.95, 0.012, 0.004), dk, [cx - 0.105, top - 0.12 - len * 0.47, z], [0, 0, 0], [1, 1, 1], kd, gl);                // the front opening
        for (let b = 0; b < 4; b++) { C(lathe([[0, 0], [0.012, 0], [0.012, 0.004], [0.009, 0.007], [0, 0.006]], 10).rotateZ(Math.PI / 2), opts.btn ?? 0x1a1a1a, [cx - 0.108, top - 0.2 - b * len * 0.2, z + 0.03], [0, 0, 0], [1, 1, 1], KP, 0.5);   // buttons...
          C(bev(0.004, 0.014, 0.003, 0.001), dk, [cx - 0.114, top - 0.2 - b * len * 0.2, z - 0.03], [0, 0, 0], [1, 1, 1], kd, gl); }      // ...and their holes
        if (opts.hood) { C(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), col, [cx + 0.02, top - 0.02, z], [0, 0, -1.9], [0.8, 0.9, 1], kd, gl);
          C(new THREE.TorusGeometry(0.1, 0.012, 6, 16), dk, [cx - 0.08, top - 0.06, z], [0, Math.PI / 2, 0], [1, 1.2, 1], kd, gl); }     // the hood's rim
        else { C(new THREE.BoxGeometry(0.09, 0.07, 0.3), dk, [cx - 0.05, top + 0.0, z], [0, 0, 0.5], [1, 1, 1], kd, gl);                   // a turned-down collar
          for (const sd of [-1, 1]) C(new THREE.BoxGeometry(0.012, 0.16, 0.07), dk, [cx - 0.1, top - 0.14, z + sd * 0.05], [sd * 0.25, 0, 0], [1, 1, 1], kd, gl); }   // lapels
        for (const sd of [-1, 1]) C(bev(0.014, 0.05, 0.11, 0.004), dk, [cx - 0.103, top - 0.1 - len * 0.62, z + sd * 0.1], [0, 0, 0], [1, 1, 1], kd, gl);   // pocket flaps
        C(new THREE.TorusGeometry(0.018, 0.003, 4, 8), dk, [hx - 0.09, top + 0.02, z], [0, Math.PI / 2, 0], [1, 1, 1], KF, 0.1);           // its hanging loop on the hook
      };
      coat(rz0 + 0.18, 0x26344e, 0.95, { btn: 0x8a8a8a });                // a navy wool overcoat
      coat(rz0 + 0.6, 0x5a3a24, 0.75, { btn: 0xc9a24a, wax: true });     // a brown wax jacket
      coat(rz0 + 1.02, 0x2c2c2e, 0.68, { hood: true });                // a black parka with the hood up
      coat(rz0 + 1.32, 0x7a1f24, 0.6, { hood: true, btn: 0xf4f4f4, wax: true });   // a red rain mac
      // a striped scarf over the second hook, fringed at both ends
      { const z = rz0 + 0.39, x = hx - 0.08;
        for (const sd of [-1, 1]) { for (let i = 0; i < 8; i++) C(bev(0.026, 0.11, 0.12, 0.008), i % 2 ? 0xc8a24a : 0x2e5a3a, [x - 0.012, 1.66 - i * 0.105, z + sd * 0.035], [0, 0, 0.04]);
          for (let f = 0; f < 6; f++) C(new THREE.CylinderGeometry(0.003, 0.003, 0.06, 4), 0xc8a24a, [x - 0.012, 0.845, z + sd * 0.035 - 0.05 + f * 0.02]); }
        C(new THREE.TorusGeometry(0.035, 0.014, 6, 12, Math.PI), 0x2e5a3a, [x - 0.015, 1.72, z], [0, Math.PI / 2, 0]); }
      // on the shelf: a tweed flat cap, a bobble hat
      C(lathe([[0, 0.06], [0.08, 0.055], [0.11, 0.03], [0.115, 0], [0, 0]], 16), 0x6a5a4a, [hx - 0.15, 2.031, rz0 + 0.45], [0, 0, 0], [1, 1, 1.15]);
      C(new THREE.SphereGeometry(0.11, 14, 6, 0, Math.PI, 0, Math.PI / 2), 0x5a4a3a, [hx - 0.21, 2.031, rz0 + 0.45], [0, Math.PI / 2, 0], [1, 0.12, 0.7]);   // its peak
      C(new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x7a1f24, [hx - 0.15, 2.031, rz0 + 1.0]);
      C(new THREE.TorusGeometry(0.098, 0.016, 6, 18), 0x5a1418, [hx - 0.15, 2.045, rz0 + 1.0], [Math.PI / 2, 0, 0]);                        // its turned-up band
      C(new THREE.SphereGeometry(0.035, 10, 8), 0xf4f4f4, [hx - 0.15, 2.14, rz0 + 1.0]);                                                   // the bobble
      // a furled brolly hooked on the end of the board: the crook, the shaft, the furled canopy with its strap, the tip
      { const ux2 = hx - 0.08, uz2 = rz1 + 0.06;
        Pt(rodX(0.004, 0.06, 6), BR2, KM, 0.8, hx - 0.03, 1.66, rz1 + 0.035);
        C(new THREE.TorusGeometry(0.04, 0.009, 6, 12, Math.PI), 0x3a2416, [ux2, 1.66, uz2 - 0.04], [0, Math.PI / 2, 0], [1, 1, 1], KW, 0.5);
        C(new THREE.CylinderGeometry(0.007, 0.007, 0.25, 8), 0x111111, [ux2, 1.535, uz2], [0, 0, 0], [1, 1, 1], KM, 0.5);
        C(lathe([[0, 0], [0.012, 0.03], [0.05, 0.42], [0.042, 0.5], [0.012, 0.52], [0, 0.52]], 10), 0x1a2a4a, [ux2, 0.89, uz2]);
        C(new THREE.TorusGeometry(0.046, 0.006, 4, 12), 0x1a2a4a, [ux2, 1.25, uz2], [Math.PI / 2, 0, 0]);
        C(lathe([[0, 0], [0.004, 0], [0.006, 0.03], [0, 0.03]], 6), 0xc0c4c8, [ux2, 0.86, uz2], [0, 0, 0], [1, 1, 1], KM, 0.8); }
      blk(hx - 0.32, rz0, hx + 0.02, rz1 + 0.1, 1.9); };
    if (late()) await breath(); coatRack();
    // the umbrella stand: a spun-brass drum with rolled rims, a drip tray under it, three brollies in it
    const brollyStand = () => { const ux = X(835) - 0.24, uz = Z(497);
      Pt(lathe([[0, 0], [0.15, 0], [0.155, 0.008], [0.15, 0.02], [0, 0.02]], 20), 0x2a2a2a, KM, 0.5, ux, 0, uz);
      Pt(lathe([[0, 0.02], [0.12, 0.02], [0.12, 0.04], [0.125, 0.045], [0.125, 0.06], [0.12, 0.065], [0.13, 0.46], [0.137, 0.47], [0.137, 0.49], [0.13, 0.5], [0.12, 0.5], [0.12, 0.47], [0.112, 0.065], [0.112, 0.03], [0, 0.03]], 20), 0xc9a24a, KM, 0.7, ux, 0, uz);
      for (const y of [0.18, 0.34]) Pt(new THREE.TorusGeometry(0.126 + (y - 0.065) * 0.025, 0.006, 6, 20), 0xa8822e, KM, 0.75, ux, y, uz, [Math.PI / 2, 0, 0]);   // the bands
      blk(ux - 0.14, uz - 0.14, ux + 0.14, uz + 0.14, 0.5); k.colliders.push({ min: new THREE.Vector3(ux - 0.13, 0, uz - 0.13), max: new THREE.Vector3(ux + 0.13, 0.5, uz + 0.13) });
      for (let i = 0; i < 3; i++) { const x = ux - 0.04 + i * 0.04, z = uz + (i - 1) * 0.03, col = [0x1e4ea8, 0xc62828, 0x111111][i];
        Pt(lathe([[0, 0], [0.006, 0.02], [0.03, 0.3], [0.026, 0.34], [0.008, 0.36], [0, 0.36]], 10), col, KF, 0.2, x, 0.68, z);   // the furled canopy
        Pt(new THREE.CylinderGeometry(0.006, 0.006, 0.66, 6), 0x111111, KM, 0.6, x, 0.36, z);                                   // the shaft
        Pt(new THREE.TorusGeometry(0.035, 0.008, 6, 10, Math.PI), 0x3a2416, KW, 0.5, x + 0.035, 1.04, z, [0, (i - 1) * 0.6, 0]); }   // the crook handle
    };
    if (late()) await breath(); brollyStand();
    {
      if (late()) await breath(); for (const [px, pz, ps] of [[0.7, -9.08, 0.6], [4.05, -9.95, 1.15]]) { if (late()) await breath(); pottedPlant(k, px, pz, { s: ps, pot: 0x2a2420, rim: 0xc9a24a }); }
    }
    // lights: two glass globes over the counter, downlights, a wall lamp by the door
    for (const z of [-13.3, -12.0]) { const x = 2.75; k.cyl(0.004, 0.004, 0.6, x, H - 0.3, z, 0x222222, 4); k.cyl(0.03, 0.045, 0.06, x, H - 0.63, z, 0xb87333, 10); for (let i = 0; i < 6; i++) { const r = new THREE.TorusGeometry(0.11, 0.004, 4, 16); r.rotateY(i / 6 * Math.PI); k.parts.push(part(r, 0xf0e6c8, [x, H - 0.77, z])); } k.lamp(x, H - 0.77, z, 0xffe2a8, 0.1); k.pool(x, 1.15, z, 0.9, 0xffc070); }
    for (const [x, z] of [[X(660), Z(520)], [X(740), Z(560)], [X(760), Z(420)]]) { k.lamp(x, H - 0.01, z, 0xfffbe8, 0.04, true, 'down'); k.pool(x, 0, z, 1.8, 0xfff0d0); }
  }
  // the beer garden door at the end of the passage
  { const xc = (X(722) + X(788)) / 2;
    const hx = xc - (X(788) - X(722)) / 2 + 0.06;      // one door, folded back against the wall and hooked open. (There was a right-hand one: the gambling room's
    // corner kept it from folding flat, so it stood square out across the way through to site A. Gone: the owner, 2026-12-23)
    k.box(0.75, 2.15, 0.05, hx - 0.44, 1.08, GZ + 0.135, 0xf4f2ec, { block: true }); k.blockers[k.blockers.length - 1].pad = 0.15; k.box(0.6, 1.9, 0.02, hx - 0.44, 1.08, GZ + 0.165, 0xbfdce8); k.box(0.04, 0.04, 0.04, hx - 0.78, 1.0, GZ + 0.18, 0x222222);
    k.label('BEER GARDEN →', 1.2, 0.3, [xc, 2.55, Z(1645) - 0.115], [0, Math.PI, 0], { bg: '#2e7d32', fg: '#fff', border: null, size: 60 }); }

  // ================================================================ toilets
  const cubicles = (x0, n, w, zBack, zFront, flip) => {
    for (let i = 0; i <= n; i++) R(x0 + i * w - 0.02, zBack, x0 + i * w + 0.02, zFront + (i === 0 ? 0.025 : 0), 1.9, 1.1, 0xcfd8dc, { block: true });   // (solid: you go in by the door)
    for (let i = 0; i < n; i++) {
      const cx = x0 + (i + 0.5) * w;
      R(x0 + i * w + 0.02, zFront - 0.02, x0 + i * w + 0.12, zFront + 0.02, 1.9, 1.1, 0xcfd8dc, { block: true });
      R(x0 + (i + 1) * w - 0.12, zFront - 0.02, x0 + (i + 1) * w - 0.02, zFront + 0.02, 1.9, 1.1, 0xcfd8dc, { block: true });
      // the door, swung well in on its hinge at the pilaster (the left one, or the right one when flipped): room to get past it
      const dw = w - 0.24, hx = flip ? x0 + (i + 1) * w - 0.12 : x0 + i * w + 0.12, ang = flip ? -1.3 : 1.3, sd = flip ? -1 : 1;
      const dcx = hx + sd * Math.cos(ang) * dw / 2, dcz = zFront - Math.sin(Math.abs(ang)) * dw / 2;
      k.box(dw, 1.7, 0.03, dcx, 1.05, dcz, 0xb0bec5, { rot: [0, ang, 0] });
      for (let t = 0; t <= 4; t++) { const bx = hx + sd * Math.cos(ang) * dw * t / 4, bz = zFront - Math.sin(Math.abs(ang)) * dw * t / 4; k.blockers.push({ x0: bx - 0.03, x1: bx + 0.03, z0: bz - 0.03, z1: bz + 0.03, y1: 1.9, pad: 0.15 }); }   // (its footprint: a row of posts)
      { const lx = (flip ? -1 : 1) * (dw / 2 - 0.07), ca = Math.cos(ang), sa = Math.sin(ang), at = (l, d) => [dcx + l * ca + d * sa, dcz - l * sa + d * ca];
        { const [px, pz] = at(lx, 0); Pt(rodZ(0.009, 0.07, 8), CHROME, KM, 0.9, px, 1.0, pz, [0, ang, 0]); }     // the lever handle, both faces
        for (const d of [-0.033, 0.033]) { const [px, pz] = at(lx - Math.sign(lx) * 0.045, d); Pt(bev(0.1, 0.016, 0.014, 0.006), CHROME, KM, 0.9, px, 1.0, pz, [0, ang, 0]); } }
      { const px = flip ? x0 + i * w + 0.07 : x0 + (i + 1) * w - 0.07; Pt(bev(0.06, 0.03, 0.012, 0.004), CHROME, KM, 0.85, px, 1.12, zFront + 0.026); Pt(bev(0.03, 0.012, 0.004, 0.002), 0x2e9a3a, KG, 0.6, px, 1.12, zFront + 0.033); }   // VACANT
      Pt(lathe([[0.02, 0], [0.02, 0.006], [0.006, 0.01], [0.006, 0.05], [0.014, 0.06]], 10).rotateX(Math.PI / 2), CHROME, KM, 0.85, cx + 0.25, 1.6, zBack + 0.02);   // a coat hook
      { const hz = zBack + 0.45, hxp = x0 + i * w + 0.02 + 0.005; Pt(bev(0.01, 0.06, 0.06, 0.004), CHROME, KM, 0.85, hxp, 0.72, hz); Pt(rodX(0.006, 0.13, 8), CHROME, KM, 0.85, hxp + 0.065, 0.72, hz);   // the loo roll on its holder
        Pt(lathe([[0.02, -0.055], [0.055, -0.055], [0.056, 0.055], [0.02, 0.055]], 16).rotateZ(Math.PI / 2), 0xfafaf6, KF, 0.1, hxp + 0.07, 0.72, hz); }
      toilet(cx, zBack, 1);
    }
    for (let i = 0; i <= n; i++) for (const fz of [zBack + 0.3, zFront - 0.06]) Pt(lathe([[0.02, 0], [0.024, 0.01], [0.016, 0.02], [0.016, 0.15]], 10), CHROME, KM, 0.85, x0 + i * w, 0, fz);   // chrome feet under the panels
    for (let i = 0; i <= n; i++) Pt(lathe([[0.02, 0], [0.024, 0.01], [0.016, 0.02], [0.016, 0.15]], 10), CHROME, KM, 0.85, x0 + i * w + (i === n ? -0.07 : 0.07), 0, zFront);
    Pt(rodX(0.014, n * w, 10), CHROME, KM, 0.85, x0 + n * w / 2, 1.98, zFront + 0.034);                     // the headrail along the front
    R(x0, zBack, x0 + n * w, zFront, 0.05, 2.05, 0xcfd8dc);
  };
  // a close-coupled toilet: a glossy rounded cistern with its lid and a dual push button, the shaped pan on its
  // pedestal (bolt caps), the seat and the lid raised against the cistern on chrome hinges, a pipe and valve to the wall
  const toilet = (x, zWall, dir) => {
    Pt(bev(0.4, 0.4, 0.18, 0.035, 2), PORCELAIN, KG, 0.9, x, 0.71, zWall + 0.11);
    Pt(bev(0.42, 0.03, 0.2, 0.012, 2), PORCELAIN, KG, 0.9, x, 0.925, zWall + 0.11);
    Pt(new THREE.CylinderGeometry(0.032, 0.032, 0.01, 18), CHROME, KM, 0.9, x, 0.944, zWall + 0.11); Pt(bev(0.003, 0.004, 0.06, 0.001), 0x777777, KM, 0.5, x, 0.95, zWall + 0.11);
    Pt(rodZ(0.008, 0.06, 8), CHROME, KM, 0.85, x + 0.15, 0.2, zWall + 0.05); Pt(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 8), CHROME, KM, 0.85, x + 0.15, 0.36, zWall + 0.08); Pt(new THREE.SphereGeometry(0.016, 10, 8), CHROME, KM, 0.85, x + 0.15, 0.2, zWall + 0.08);
    const zb = zWall + 0.47 * dir;
    { const pan = lathe([[0.1, 0], [0.11, 0.01], [0.1, 0.03], [0.09, 0.12], [0.1, 0.2], [0.13, 0.27], [0.158, 0.33], [0.17, 0.37], [0.165, 0.38], [0.148, 0.38], [0.136, 0.35], [0.128, 0.31]], 24); pan.scale(1, 1, 1.25); Pt(pan, PORCELAIN, KG, 0.9, x, 0, zb); }
    Pt(bev(0.2, 0.2, 0.12, 0.04, 2), PORCELAIN, KG, 0.9, x, 0.3, zb - 0.2);                                   // the back of the pan up to the cistern
    for (const sx of [-1, 1]) Pt(new THREE.SphereGeometry(0.016, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), PORCELAIN, KG, 0.9, x + sx * 0.11, 0.0, zb - 0.02);
    k.blockers.push({ x0: x - 0.2, x1: x + 0.2, z0: Math.min(zWall, zb + 0.25 * dir), z1: Math.max(zWall, zb + 0.25 * dir), y1: 0.45 });
    k.parts.push(part(new THREE.CircleGeometry(0.13, 14), 0x8fd3f0, [x, 0.33, zb], [-Math.PI / 2, 0, 0], [1, 1.25, 1]));
    { const seat = new THREE.TorusGeometry(0.15, 0.022, 8, 28); seat.scale(1, 1, 0.55); seat.rotateX(Math.PI / 2); seat.scale(1, 1, 1.25); Pt(seat, 0xffffff, KG, 0.7, x, 0.393, zb); }
    Pt(bev(0.34, 0.42, 0.028, 0.06, 3), 0xf0f0f0, KG, 0.7, x, 0.62, zWall + 0.215 * dir);                   // the lid, up
    for (const sx of [-0.1, 0.1]) Pt(rodX(0.011, 0.05, 10), CHROME, KM, 0.9, x + sx, 0.39, zWall + 0.245 * dir);   // its hinges
  };
  const sinks = (xWall, z0, z1, dir) => {
    const x = xWall + dir * 0.28;
    const xa = Math.min(xWall, xWall + dir * 0.55), xb = Math.max(xWall, xWall + dir * 0.55);
    Pt(bev(0.55, 0.08, z1 - z0, 0.02, 2), 0x37474f, KS, 0.75, (xa + xb) / 2, 0.86, (z0 + z1) / 2); k.colliders.push({ min: new THREE.Vector3(xa, 0.82, z0), max: new THREE.Vector3(xb, 0.9, z1) });
    Pt(bev(0.53, 0.76, z1 - z0 - 0.02, 0.01), 0x455a64, KP, 0.45, (xa + xb) / 2 - dir * 0.01, 0.44, (z0 + z1) / 2); k.blockers.push({ x0: xa, x1: xb, z0, z1, y1: 0.82 });
    Pt(bev(0.5, 0.06, z1 - z0 - 0.02, 0.01), 0x263238, KP, 0.3, (xa + xb) / 2 - dir * 0.03, 0.03, (z0 + z1) / 2);   // the plinth
    { const nd = Math.max(1, Math.round((z1 - z0) / 0.55)), dw = (z1 - z0 - 0.04) / nd;                            // shaker doors with bar handles
      for (let i = 0; i < nd; i++) { const dz = z0 + 0.02 + (i + 0.5) * dw, fx = xWall + dir * 0.545;
        Pt(bev(0.02, 0.66, dw - 0.012, 0.004), 0x4e636e, KP, 0.5, fx, 0.43, dz); Pt(bev(0.012, 0.5, dw - 0.13, 0.003), 0x455a64, KP, 0.45, fx + dir * 0.006, 0.43, dz);
        Pt(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 8), CHROME, KM, 0.9, fx + dir * 0.017, 0.66, dz + (i % 2 ? -1 : 1) * (dw / 2 - 0.05)); } }
    for (let z = z0 + 0.35; z < z1 - 0.2; z += 0.7) {
      Pt(lathe([[0.0, 0.905], [0.1, 0.9], [0.15, 0.925], [0.185, 0.975], [0.195, 1.0], [0.19, 1.008], [0.178, 0.998], [0.14, 0.955], [0.06, 0.935], [0.0, 0.933]], 28), PORCELAIN, KG, 0.9, x, 0, z);   // a vessel basin
      Pt(new THREE.CylinderGeometry(0.018, 0.018, 0.004, 12), CHROME, KM, 0.9, x, 0.936, z);                                          // its plug
      const tx = xWall + dir * 0.08; Pt(lathe([[0.03, 0], [0.03, 0.008], [0.016, 0.014], [0.014, 0.17], [0.016, 0.18], [0.0, 0.19]], 14), CHROME, KM, 0.9, tx, 0.9, z);   // the mixer tap
      { const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(dir * 0.13, 0.02, 0), new THREE.Vector3(dir * 0.15, -0.05, 0)); Pt(new THREE.TubeGeometry(cv, 10, 0.011, 8), CHROME, KM, 0.9, tx, 1.06, z); }
      Pt(bev(0.012, 0.012, 0.09, 0.004), CHROME, KM, 0.9, tx - dir * 0.01, 1.1, z + 0.04, [0.4, 0, 0]); }
    { const mw = z1 - z0 - 0.1, fr = rectPath(-mw / 2 - 0.035, -0.485, mw / 2 + 0.035, 0.485); fr.holes.push(rectPath(-mw / 2 + 0.01, -0.44, mw / 2 - 0.01, 0.44, THREE.Path));   // (2.31.182) the mirror's frame
      slabShape(fr, 0.03, 0.006, 0xb8bcc2, KM, 0.7, xWall + dir * 0.004, 1.55, (z0 + z1) / 2, dir, 0);
      Pt(bev(0.006, 0.9, mw, 0.002), 0x3a4a50, KP, 0.3, xWall + dir * 0.025, 1.55, (z0 + z1) / 2);
      for (const ez of [-1, 1]) for (const ey of [-1, 1]) Pt(rodX(0.011, 0.008, 12), CHROME, KM, 0.9, xWall + dir * 0.037, 1.55 + ey * 0.462, (z0 + z1) / 2 + ez * (mw / 2 + 0.012)); }
    k.label('mirror', z1 - z0 - 0.12, 0.88, [xWall + dir * 0.03, 1.55, (z0 + z1) / 2], [0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0], { tex: mirrorTex(), glow: true });
  };
  // a hand dryer: a rounded white body, a dark sensor window, a chrome nozzle underneath, vents, a brand-less badge
  const dryer = (x, z, ry) => { const c0 = Math.cos(ry), s0 = Math.sin(ry), D = (g, c, kd, gl, lx, ly, lz) => Pt(g, c, kd, gl, x + lx * c0 + lz * s0, ly, z - lx * s0 + lz * c0, [0, ry, 0]);
    D(bev(0.28, 0.32, 0.18, 0.05, 3), 0xeceff1, KP, 0.65, 0, 1.25, 0); D(bev(0.27, 0.012, 0.15, 0.004), 0xd5dade, KP, 0.5, 0, 1.33, 0.012);
    D(lathe([[0.036, 0], [0.036, 0.01], [0.03, 0.04], [0.026, 0.045]], 16).rotateX(Math.PI), 0xb0b8c0, KM, 0.85, 0, 1.095, 0.02);
    D(bev(0.05, 0.02, 0.006, 0.004), 0x1a1a1a, KG, 0.9, 0, 1.15, 0.092); D(bev(0.12, 0.04, 0.006, 0.006), 0x37474f, KP, 0.5, 0, 1.3, 0.092);
    for (let i = -2; i <= 2; i++) D(bev(0.006, 0.08, 0.004, 0.002), 0x90a4ae, KP, 0.3, i * 0.02, 1.21, 0.091); };
  // a wall urinal: porcelain bowl, chrome flush pipe, a blue cake; (px, pz) on the wall face, (nx, nz) into the room
  const urinal = (px, pz, nx, nz) => {
    const ry = Math.atan2(nx, nz), at = (t, d) => [px + nz * t + nx * d, pz - nx * t + nz * d];
    const P = (geo, col, t, y, d, rot = [0, 0, 0]) => { const [x, z] = at(t, d), metal = col === 0xd0d4d8; k.parts.push(sp(geo, col, metal ? KM : col === 0x3a7bd5 ? KP : KG, [x, y, z], [rot[0], ry + rot[1], rot[2]], { gloss: metal ? 0.9 : 0.85 })); };
    P(new RoundedBoxGeometry(0.4, 0.66, 0.32, 3, 0.07), PORCELAIN, 0, 0.84, 0.16);                                   // the bowl
    P(new THREE.BoxGeometry(0.29, 0.44, 0.02), 0xe2e8ec, 0, 0.82, 0.315);                                              // the opening
    P(new THREE.BoxGeometry(0.27, 0.05, 0.12), 0xd8e2e8, 0, 0.6, 0.26);                                                // the trough
    P(new THREE.BoxGeometry(0.06, 0.03, 0.04), 0x3a7bd5, 0.05, 0.635, 0.25);                                           // urinal cake
    P(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 8), 0xd0d4d8, 0, 1.36, 0.05);                                      // flush pipe
    P(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 10), 0xd0d4d8, 0, 1.58, 0.05); P(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 6), 0xd0d4d8, 0, 1.58, 0.1, [Math.PI / 2, 0, 0]);
    P(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), 0xd0d4d8, 0, 0.47, 0.1);                                          // waste
    P(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 14), 0x8a9098, 0, 0.626, 0.24); P(lathe([[0.03, 0], [0.045, 0.02], [0.02, 0.04]], 12).rotateX(-Math.PI / 2), 0xd0d4d8, 0, 1.14, 0.03);   // a drain grate, the spreader where the pipe meets the bowl
    const [bx, bz] = at(0, 0.18); k.blockers.push({ x0: bx - 0.22, x1: bx + 0.22, z0: bz - 0.22, z1: bz + 0.22, y1: 1.1 });
  };
  const divider = (px, pz, nx, nz) => { const ry = Math.atan2(nx, nz); { const ax = px + nx * 0.02, az = pz + nz * 0.02, bx = px + nx * 0.48, bz = pz + nz * 0.48; k.blockers.push({ x0: Math.min(ax, bx) - 0.03, x1: Math.max(ax, bx) + 0.03, z0: Math.min(az, bz) - 0.03, z1: Math.max(az, bz) + 0.03, y1: 1.45 }); }   /* (solid: the walls it's on are square) */ Pt(bev(0.03, 0.8, 0.45, 0.012, 2), 0xb0bec5, KP, 0.55, px + nx * 0.25, 1.05, pz + nz * 0.25, [0, ry, 0]);   // a rounded screen on two chrome brackets
    for (const y of [0.75, 1.35]) Pt(bev(0.05, 0.03, 0.05, 0.006), CHROME, KM, 0.85, px + nx * 0.03, y, pz + nz * 0.03, [0, ry, 0]); };
  // a row of urinals along a wall, with privacy screens between them
  const urinalRow = (ax, az, bx, bz, nx, nz, gap = 0.72) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.floor(L / gap)), step = L / n, ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let i = 0; i < n; i++) urinal(ax + ux * step * (i + 0.5), az + uz * step * (i + 0.5), nx, nz);
    for (let i = 1; i < n; i++) divider(ax + ux * step * i, az + uz * step * i, nx, nz);
  };
  // Men's: urinals on three walls (no cubicles), the sinks and a hand dryer on the right-hand wall, a frosted window up high
  { const x0 = X(175), x1 = X(415), z0 = Z(305), z1 = Z(465), wi = 0.08, dz0 = Z(465) - 0.08, doorX = X(365);
    clad(x0 + wi, z0 + wi, x1 - wi, z0 + 0.1, WTILE, 2.0, 0.5); clad(x0 + wi, z0 + wi, x0 + 0.1, z1 - wi, WTILE, 2.0, 0.5);
    clad(x0 + wi, z1 - 0.1, doorX - 0.1, z1 - wi, WTILE, 2.0, 0.5); clad(x1 - 0.1, z0 + wi, x1 - wi, z1 - wi, WTILE, 2.0, 0.5);
    if (late()) await breath(); urinalRow(x0 + 0.55, z0 + 0.1, x1 - 0.5, z0 + 0.1, 0, 1);                       // the back wall
    if (late()) await breath(); urinalRow(x0 + 0.1, z0 + 0.65, x0 + 0.1, z1 - 0.5, 1, 0);                      // the left wall
    if (late()) await breath(); urinalRow(x0 + 0.65, dz0 - 0.02, doorX - 0.35, dz0 - 0.02, 0, -1);             // the wall with the door
    if (late()) await breath(); sinks(x1 - 0.1, z1 - 2.85, z1 - 1.1, -1); dryer(x1 - 0.19, z1 - 0.55, -Math.PI / 2);
    Pt(bev(0.1, 0.2, 0.11, 0.03, 2), 0xeceff1, KP, 0.65, x1 - 0.155, 1.2, z1 - 2.98); Pt(bev(0.006, 0.06, 0.05, 0.004), 0x9fd4e8, KG, 0.9, x1 - 0.211, 1.23, z1 - 2.98);   // soap dispenser with its window
    Pt(bev(0.03, 0.03, 0.06, 0.01), CHROME, KM, 0.85, x1 - 0.215, 1.12, z1 - 2.98);
    k.blockers.push({ x0: x1 - 0.45, x1: x1 - 0.11, z0: z1 - 0.67, z1: z1 - 0.33, y1: 0.55 });                   // paper towel bin: brushed steel, a rolled rim, a swing lid
    Pt(lathe([[0.0, 0], [0.14, 0], [0.145, 0.01], [0.17, 0.53], [0.175, 0.55], [0.16, 0.55]], 24), 0x9aa4ac, KM, 0.6, x1 - 0.28, 0, z1 - 0.5, [0, 0, 0], YA);
    Pt(lathe([[0.17, 0], [0.12, 0.04], [0.06, 0.06], [0, 0.065]], 24), 0x9aa4ac, KM, 0.6, x1 - 0.28, 0.55, z1 - 0.5, [0, 0, 0], YA); Pt(bev(0.12, 0.004, 0.06, 0.002), 0x222222, KP, 0.3, x1 - 0.28, 0.6, z1 - 0.5);
    { const wx = x0 + 1.6, wy = 2.45, wz = z0 + wi;                                                               // the frosted window, high on the back wall
      R(wx - 0.5, wz, wx + 0.5, wz + 0.06, 0.5, wy, 0xf4f4f2); R(wx - 0.44, wz + 0.06, wx + 0.44, wz + 0.07, 0.4, wy, 0xdfe7ea);
      const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.38), new THREE.MeshBasicMaterial({ color: 0xe9f0f2 })); fr.position.set(wx, wy, wz + 0.072); scene.add(fr);
      R(wx - 0.44, wz + 0.07, wx + 0.44, wz + 0.09, 0.03, wy + 0.02, 0xf4f4f2); R(wx - 0.5, wz, wx + 0.5, wz + 0.12, 0.03, wy - 0.215, 0xf4f4f2);
      k.box(0.1, 0.02, 0.03, wx, wy + 0.1, wz + 0.1, 0xc0c0c0); }
    k.label('MEN', 0.7, 0.25, [(X(365) + X(410)) / 2, 2.4, z1 + 0.09], [0, 0, 0], { bg: '#1f4fbf', fg: '#fff', border: null, size: 90 });
    k.label('NOW WASH YOUR HANDS (RONNIE: THAT INCLUDES THE GRAVY)', 0.6, 0.4, [x1 - 0.105, 1.6, z1 - 3.35], [0, -Math.PI / 2, 0], { bg: '#fff', fg: '#111', border: '#1f4fbf', size: 36 });
    k.lamp((x0 + x1) / 2, H - 0.01, (z0 + z1) / 2, 0xffffff, 0.12);
  }
  // ...and someone didn't flush (in the accessible toilet). Don't eat it, Ronnie.
  const poopAt = new THREE.Vector3(X(215) + 0.7, 0.4, Z(465) + 0.08 + 0.47);
  k.colliders.push({ min: new THREE.Vector3(poopAt.x - 0.12, 0, poopAt.z - 0.14), max: new THREE.Vector3(poopAt.x + 0.12, 0.31, poopAt.z + 0.14) });
  k.label("SOMEONE DIDN'T FLUSH", 0.5, 0.15, [poopAt.x, 1.4, Z(465) + 0.1], [0, 0, 0], { bg: '#fff', fg: '#5a3418', border: '#5a3418', size: 40 });
  // Disabled toilet: toilet with grab rails, a low sink, the red pull cord
  { const x0 = X(215), x1 = X(355), z0 = Z(465), z1 = Z(605);
    clad(x0 + 0.08, z0 + 0.08, x1 - 0.08, z0 + 0.1, WTILE, 2.0, 0.5);
    if (late()) await breath(); toilet(x0 + 0.7, z0 + 0.08, 1);
    for (const dx of [0.3, 1.1]) { Pt(rodZ(0.017, 0.7, 12), 0xf4f4f2, KG, 0.6, x0 + dx, 0.75, z0 + 0.6); Pt(rodZ(0.022, 0.17, 12), 0xf4f4f2, KG, 0.6, x0 + dx, 0.75, z0 + 0.185); }   // a drop-down rail
    Pt(rodZ(0.017, 0.7, 12), 0xf4f4f2, KG, 0.6, x0 + 0.17, 0.85, z0 + 0.65);                                      // the wall rail on two stand-offs, with round flanges
    for (const fz of [z0 + 0.32, z0 + 0.98]) { Pt(rodX(0.014, 0.08, 10), 0xf4f4f2, KG, 0.6, x0 + 0.125, 0.85, fz); Pt(rodX(0.035, 0.008, 16), 0xf4f4f2, KG, 0.6, x0 + 0.087, 0.85, fz); }
    sinks(x0 + 0.08, z1 - 1.3, z1 - 0.4, 1); Pt(new THREE.CylinderGeometry(0.003, 0.003, H - 0.9, 5), 0xd32f2f, KF, 0.2, x0 + 1.5, (H + 0.9) / 2, z0 + 0.12);      // the red pull cord and its two bangles
    for (const by of [0.95, 0.15 + 0.75]) Pt(new THREE.TorusGeometry(0.025, 0.006, 6, 14), 0xd32f2f, KP, 0.5, x0 + 1.5, by - 0.03, z0 + 0.12);
    k.label('ACCESSIBLE TOILET', 0.7, 0.25, [x1 + 0.1, 2.4, Z(500)], [0, Math.PI / 2, 0], { bg: '#1f4fbf', fg: '#fff', border: null, size: 60 });
    k.lamp((x0 + x1) / 2, H - 0.01, (z0 + z1) / 2, 0xffffff, 0.1);
  }
  // Women's
  { const x0 = X(415), x1 = X(615), z0 = Z(345), z1 = Z(605);
    clad(x0 + 0.08, z0 + 0.08, x1 - 0.08, z0 + 0.1, GTILE, 2.0, 0.5); clad(x1 - 0.1, z0 + 0.08, x1 - 0.08, z1 - 0.08, GTILE, 2.0, 0.5);
    if (late()) await breath(); cubicles(x0 + 0.1, 4, 1.0, z0 + 0.08, z0 + 1.6, true);
    if (late()) await breath(); sinks(x1 - 0.08, z1 - 2.4, z1 - 0.6, -1); dryer(x0 + 0.17, z1 - 1.6, Math.PI / 2);
    if (late()) await breath(); k.label('WOMEN', 0.8, 0.25, [(X(430) + X(472)) / 2, 2.4, z1 + 0.09], [0, 0, 0], { bg: '#c2185b', fg: '#fff', border: null, size: 90 });
    k.label("CHLOE'S MIRROR SELFIE SPOT", 0.9, 0.25, [x1 - 0.1, 2.15, z1 - 1.5], [0, -Math.PI / 2, 0], { bg: '#fce4ec', fg: '#c2185b', border: null, size: 40 });
    k.lamp((x0 + x1) / 2, H - 0.01, (z0 + z1) / 2, 0xffffff, 0.12);
  }
  k.label('TOILETS →', 0.7, 0.22, [X(385), 2.5, Z(605) + 0.09], [0, 0, 0], { bg: '#1b3a2a', fg: '#d4af37', border: null, size: 60 });

  // ================================================================ the conservatory: booths, tables, a glass roof
  if (late()) await breath(); bench(false, Z(1305) + 0.1, -5.75, X(700), 1);                                                     // "Tables with booth" along the partition
  if (late()) await breath(); boothTable(X(390), Z(1305) + 0.95, false, 1); boothTable(X(510), Z(1305) + 0.95, false, 1); boothTable(X(635), Z(1305) + 0.95, false, 1);
  if (late()) await breath(); bench(true, COR_X1 + 0.08, Z(1390), Z(1530), 1);                                       // "Table booth" on the corridor wall
  if (late()) await breath(); boothTable(COR_X1 + 0.95, Z(1420), true, 1); boothTable(COR_X1 + 0.95, Z(1500), true, 1);
  if (late()) await breath(); freeTable(X(655), Z(1465), true);
  if (late()) await breath(); for (const px of [325, 430, 540]) { if (late()) await breath(); freeTable(X(px), Z(1590), true); }
  { const x0 = X(195), x1 = X(715), z0 = Z(1305), z1 = Z(1645);
    const glassM = new THREE.MeshLambertMaterial({ color: 0xdfeef4, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
    for (const x of CONS_WIN) { const w = 2.2, h = WIN_Y1 - WIN_Y0, yc = (WIN_Y0 + WIN_Y1) / 2;
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassM); gl.position.set(x, yc, z1); gl.renderOrder = 4; scene.add(gl);
      k.colliders.push({ min: new THREE.Vector3(x - w / 2, WIN_Y0, z1 - 0.02), max: new THREE.Vector3(x + w / 2, WIN_Y1, z1 + 0.02) });
      // the frame, set in the opening (white uPVC, rounded): jambs, head and sill rail, two mullions, a transom, glazing
      // beads both sides, a lever handle on each side casement, trickle vents in the head; outside a drip bar
      const F = (ww, hh, dd, px, py, pz, grain = YA, c = WHITE) => Pt(bev(ww, hh, dd, 0.008, 2), c, KG, 0.55, px, py, pz, [0, 0, 0], grain);
      for (const e of [-1, 1]) F(0.07, h, 0.1, x + e * (w / 2 - 0.035), yc, z1);
      F(w - 0.14, 0.07, 0.1, x, WIN_Y1 - 0.035, z1, XA); F(w - 0.14, 0.07, 0.1, x, WIN_Y0 + 0.035, z1, XA);
      for (const t of [-1 / 3, 1 / 3]) F(0.05, h - 0.14, 0.09, x + t * w, yc, z1);
      F(w - 0.14, 0.04, 0.08, x, WIN_Y0 + h * 0.72, z1, XA);
      for (const sd of [-1, 1]) for (const [a, b] of [[-w / 2 + 0.07, -w / 6 - 0.025], [-w / 6 + 0.025, w / 6 - 0.025], [w / 6 + 0.025, w / 2 - 0.07]]) { if (late()) await breath(); const bx = x + (a + b) / 2, bw = b - a;
        for (const yy of [WIN_Y0 + 0.075, WIN_Y0 + h * 0.72 - 0.025, WIN_Y0 + h * 0.72 + 0.025, WIN_Y1 - 0.075]) { if (late()) await breath(); F(bw, 0.012, 0.014, bx, yy, z1 + sd * 0.022, XA, 0xeeeeea); } }
      for (const e of [-1, 1]) { const hx = x + e * (w / 6 + 0.045);      // a lever handle on its rose
        Pt(bev(0.035, 0.1, 0.012, 0.005, 2), 0xf4f4f0, KG, 0.6, hx, yc - 0.1, z1 - 0.051); Pt(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 8).rotateX(Math.PI / 2), 0xf4f4f0, KG, 0.6, hx, yc - 0.07, z1 - 0.066);
        Pt(bev(0.016, 0.1, 0.016, 0.006, 2), 0xf4f4f0, KG, 0.6, hx, yc - 0.12, z1 - 0.08, [0.15, 0, 0]); }
      for (const t of [-1 / 3, 0, 1 / 3]) { if (late()) await breath(); Pt(bev(w / 3 - 0.2, 0.024, 0.014, 0.006, 2), 0xeeeeea, KG, 0.5, x + t * w, WIN_Y1 - 0.035, z1 - 0.057, [0, 0, 0], XA);   // trickle vents
        for (let i = 0; i < 8; i++) Pt(bev(0.03, 0.006, 0.002, 0.001), 0x9a9a94, KP, 0.2, x + t * w - (w / 3 - 0.3) / 2 + i * (w / 3 - 0.3) / 7, WIN_Y1 - 0.035, z1 - 0.064); }
      F(w - 0.1, 0.02, 0.03, x, WIN_Y1 - 0.08, z1 + 0.065, XA);                                                                        // the drip bar outside
      const s0 = x - w / 2 - 0.15, s1 = x + w / 2 + 0.15 > X(715) - T2 - 0.1 ? X(715) - T2 - 0.004 : x + w / 2 + 0.15;
      R(s0, z1 - 0.3, s1, z1 - 0.08, 0.05, WIN_Y0 - 0.02, WHITE, { collide: true });                                                // inside sill
      Pt(new THREE.CylinderGeometry(0.025, 0.025, s1 - s0, 12).rotateZ(Math.PI / 2), WHITE, KG, 0.5, (s0 + s1) / 2, WIN_Y0 - 0.02, z1 - 0.3, [0, 0, 0], XA);   // its rounded nose
      { const U = new THREE.Shape(); U.moveTo(-w / 2 - 0.07, WIN_Y0 + 0.005); U.lineTo(-w / 2 - 0.07, WIN_Y1 + 0.07); U.lineTo(w / 2 + 0.07, WIN_Y1 + 0.07); U.lineTo(w / 2 + 0.07, WIN_Y0 + 0.005);
        U.lineTo(w / 2, WIN_Y0 + 0.005); U.lineTo(w / 2, WIN_Y1); U.lineTo(-w / 2, WIN_Y1); U.lineTo(-w / 2, WIN_Y0 + 0.005); U.lineTo(-w / 2 - 0.07, WIN_Y0 + 0.005);
        slabShape(U, 0.02, 0.007, WHITE, KP, 0.4, x, 0, z1 - T2 - 0.004, 0, -1); }                                                   // the architrave round it, inside
      R(x - w / 2 - 0.1, z1 + 0.08, x + w / 2 + 0.1, z1 + 0.22, 0.05, WIN_Y0 - 0.06, 0xd8d4cc); }                                      // outside sill
    for (const [i, z] of [z0 + 2.2, z0 + 4.6].entries()) k.window(x1 - 0.1, 1.6, z, 1.8, 1.7, -Math.PI / 2, leadedTex(), { frame: WHITE, bars: 2 });      // (onto the passage beside it: leaded glass, not a street)
    k.light((x0 + x1) / 2, 2.5, (z0 + z1) / 2, 0xfff4e0, 4, 10);
    k.pool((x0 + x1) / 2, 0, (z0 + z1) / 2, 7, 0xfff8e8);
    // SUN THROUGH THE GLASS: each back window throws its shape (panes, mullions, transom) across the floor, with a faint
    // dusty shaft from the glass down to it. Drawn, not lit: a few additive quads (weather.js fades them with the sun).
    { const D = [0.3, -0.62, -0.72], fy = 0.006, at = (x, y) => { const t = (y - fy) / -D[1]; return [x + D[0] * t, fy, z1 + D[2] * t]; };
      const pane = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.filter = 'blur(3px)'; g.fillStyle = '#fff';
        const ty = h * (1 - 0.72), m = 5;      // (the transom, 72% up the glass; canvas y runs down)
        for (let c = 0; c < 3; c++) { const a = c * w / 3 + m, b = (c + 1) * w / 3 - m; g.fillRect(a, m, b - a, ty - m * 1.5); g.fillRect(a, ty + m * 0.6, b - a, h - ty - m * 1.6); } }, { mips: true });
      const shaft = canvasTex(64, 128, (g, w, h) => { for (let x = 0; x < w; x++) { const e = Math.sin(Math.PI * x / (w - 1)); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(255,255,255,${0.9 * e})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, 0, 1, h); } });
      const patchM = new THREE.MeshBasicMaterial({ map: pane, color: 0xffd9a0, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
      const shaftM = new THREE.MeshBasicMaterial({ map: shaft, color: 0xffe2b0, transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const quads = (list) => { const P = [], U = []; for (const [a, b, c, d] of list) { P.push(...a, ...b, ...c, ...a, ...c, ...d); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; };
      const patches = [], shafts = [];
      for (const x of CONS_WIN) { const xa = x - 1.1, xb = x + 1.1;
        patches.push([at(xa, WIN_Y0), at(xb, WIN_Y0), at(xb, WIN_Y1), at(xa, WIN_Y1)]);            // (u along the glass, v up it)
        shafts.push([[xa, WIN_Y1, z1], [xb, WIN_Y1, z1], at(xb, WIN_Y1), at(xa, WIN_Y1)], [[xa, WIN_Y0, z1], [xb, WIN_Y0, z1], at(xb, WIN_Y0), at(xa, WIN_Y0)]); }
      const pm = new THREE.Mesh(quads(patches), patchM), sm = new THREE.Mesh(quads(shafts), shaftM); pm.renderOrder = 3; sm.renderOrder = 5; pm.name = 'conservatory sun'; sm.name = 'conservatory sunbeams';
      scene.add(pm, sm); (k.sunFx = k.sunFx || []).push(pm, sm);
      k.bakeLamps = (k.bakeLamps || []).concat(CONS_WIN.map(x => [x + 0.5, 0.3, z1 - 1.6, 0.9, 3.2])); }      // (and the floor and furniture there a touch warmer and brighter, baked)
    // THE GLASS ROOF: a pitched roof lantern over the middle of the conservatory (the ceiling's cut away under it), white
    // uPVC glazing bars, a ridge, glazed gable ends, and pale sky-tinted panes you see the sky through. Bars are plain boxes
    // merged with the level; the glass is one see-through mesh.
    { const [la, lb, lc, ld] = LANTERN, y0 = H + LANTERN_UP, zm = (lb + ld) / 2, half = (ld - lb) / 2, yr = y0 + LANTERN_RISE, pitch = Math.atan2(LANTERN_RISE, half), slope = Math.hypot(half, LANTERN_RISE);
      // the upstand (white kerb, inside faces) round the hole
      R(la - 0.06, lb - 0.06, lc + 0.06, lb, LANTERN_UP - 0.002, H + 0.001 + LANTERN_UP / 2, WHITE); R(la - 0.06, ld, lc + 0.06, ld + 0.06, LANTERN_UP - 0.002, H + 0.001 + LANTERN_UP / 2, WHITE);
      R(la - 0.06, lb, la, ld, LANTERN_UP - 0.002, H + 0.001 + LANTERN_UP / 2, WHITE); R(lc, lb, lc + 0.06, ld, LANTERN_UP - 0.002, H + 0.001 + LANTERN_UP / 2, WHITE);
      R(la - 0.1, lb - 0.1, lc + 0.1, lb - 0.04, 0.06, H - 0.03, WHITE); R(la - 0.1, ld + 0.04, lc + 0.1, ld + 0.1, 0.06, H - 0.03, WHITE);   // trim where the ceiling meets it
      R(la - 0.1, lb - 0.04, la - 0.04, ld + 0.04, 0.06, H - 0.03, WHITE); R(lc + 0.04, lb - 0.04, lc + 0.1, ld + 0.04, 0.06, H - 0.03, WHITE);
      // ridge and eaves
      k.box(lc - la, 0.12, 0.09, (la + lc) / 2, yr, zm, WHITE); k.box(lc - la, 0.07, 0.1, (la + lc) / 2, y0, lb + 0.02, WHITE); k.box(lc - la, 0.07, 0.1, (la + lc) / 2, y0, ld - 0.02, WHITE);
      // rafters (glazing bars) down both slopes
      const nr = Math.round((lc - la) / 0.68);
      for (let i = 0; i <= nr; i++) { const x = la + (lc - la) * i / nr, w = i === 0 || i === nr ? 0.08 : 0.045;
        k.box(w, 0.06, slope, x, (y0 + yr) / 2, lb + half / 2, WHITE, { rot: [-pitch, 0, 0] }); k.box(w, 0.06, slope, x, (y0 + yr) / 2, ld - half / 2, WHITE, { rot: [pitch, 0, 0] }); }
      // a purlin half way up each slope
      k.box(lc - la, 0.05, 0.05, (la + lc) / 2, (y0 + yr) / 2, lb + half / 2, WHITE); k.box(lc - la, 0.05, 0.05, (la + lc) / 2, (y0 + yr) / 2, ld - half / 2, WHITE);
      // gable ends: a vertical bar or two in each glazed triangle
      for (const x of [la, lc]) for (const t of [-0.5, 0, 0.5]) { const zz = zm + t * half, hh = LANTERN_RISE * (1 - Math.abs(t)); if (hh > 0.05) k.box(0.05, hh, 0.05, x, y0 + hh / 2, zz, WHITE); }
      // the glass: both slopes and both gables, one mesh
      const P = [], q = (...v) => P.push(...v.flat());
      q([la, y0, lb], [lc, y0, lb], [lc, yr, zm], [la, y0, lb], [lc, yr, zm], [la, yr, zm]);
      q([la, y0, ld], [la, yr, zm], [lc, yr, zm], [la, y0, ld], [lc, yr, zm], [lc, y0, ld]);
      for (const x of [la, lc]) q([x, y0, lb], [x, yr, zm], [x, y0, ld]);
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.computeVertexNormals();
      const gm = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ color: 0xd8eef8, emissive: 0x6a8aa0, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
      gm.renderOrder = 4; gm.name = 'conservatory roof glass'; scene.add(gm);
      k.halo((la + lc) / 2, H - 0.2, zm, 6, 0x5a6a80);      // (a soft daylight glow down from the glass)
      // hanging baskets between the windows, on chains from the ceiling
      for (const x of [-5.47, -2.72, 0.03]) { const z = z1 - 0.3;
        k.cyl(0.006, 0.006, 0.5, x, H - 0.25, z, 0x333333, 4); k.cyl(0.2, 0.13, 0.16, x, H - 0.58, z, 0x8a6a3a, 12);
        leafyBall(k, x, H - 0.5, z, 0.22, { n: 40, r: 0.07 });
        for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = 0.15 + (i % 3) * 0.02; k.box(0.05, 0.05, 0.05, x + Math.cos(a) * rr, H - 0.62 + (i % 4) * 0.08, z + Math.sin(a) * rr, [0xe0407a, 0xb050d0, 0xffffff, 0xff8a30][i % 4]); }
        for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; k.box(0.025, 0.35 + (i % 3) * 0.1, 0.025, x + Math.cos(a) * 0.2, H - 0.82 - (i % 3) * 0.05, z + Math.sin(a) * 0.2, 0x3e7030); } }
      // a wicker table and two wicker armchairs by the right-hand window
      { const wk = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#b48a52'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = ((x + y) / 8) % 2 ? '#d2aa6e' : '#9a7444'; g.fillRect(x + 1, y + 1, 6, 6); } });
        const tx = 1.2, tz = 14.55;
        k.cyl(0.36, 0.36, 0.04, tx, 0.62, tz, 0xe6dcc6, 18, { collide: true, block: true }); k.cyl(0.2, 0.28, 0.6, tx, 0.3, tz, 0xb48a52, 12);
        k.spawns.push(new THREE.Vector3(tx, 0.7, tz));
        for (const sd of [-1, 1]) { const cx = tx + sd * 0.85;
          k.texBox(0.62, 0.38, 0.62, cx, 0.19, tz, wk, { tile: 0.2, block: true });                      // the seat
          k.box(0.56, 0.08, 0.56, cx, 0.42, tz, 0x4a7a5a);                                               // a green cushion
          k.texBox(0.1, 0.55, 0.66, cx + sd * 0.31, 0.62, tz, wk, { tile: 0.2 });                        // the back
          for (const ez of [-0.31, 0.31]) k.texBox(0.6, 0.22, 0.08, cx, 0.5, tz + ez, wk, { tile: 0.2 });   // the arms
          k.seats.push({ x: cx, z: tz, yaw: sd > 0 ? -Math.PI / 2 : Math.PI / 2, h: 0.46 }); } }
    }
    k.label('THE CONSERVATORY — PLEASE DO NOT TAP ON THE GLASS (RONNIE: OR LICK IT)', 2.2, 0.4, [x0 + 0.12, 2.35, z1 - 1.8], [0, Math.PI / 2, 0], { bg: '#fff', fg: '#2e7d32', border: '#2e7d32', size: 36 });
    // plants in the corners
    if (late()) await breath(); for (const [x, z] of [[x1 - 0.55, z1 - 0.55], [COR_X1 + 0.48, z1 - 0.5]]) { if (late()) await breath(); pottedPlant(k, x, z, { s: 1.0, pot: 0xb05a32 }); }
  }

  // ================================================================ lights, beams, cladding, telly, signs
  // library wallpaper and exposed brick on the pub's walls, dark dado rail
  clad(X(195) + 0.08, Z(1035) + 0.1, X(195) + 0.1, Z(1090) - 0.1, BOOKS, H, 1.2); clad(X(195) + 0.08, Z(1145) + 0.1, X(195) + 0.1, Z(1300), BOOKS, H, 1.2);
  clad(X(195) + 0.08, Z(605) + T2 + 0.005, X(195) + 0.1, Z(960), BRICK, H - RAISE, 0.9, RAISE);
  for (const [za, zb] of [[Z(1035) + 0.065, Z(1090) - 0.065], [Z(1145) + 0.065, Z(1305) - T2]]) runSeg(X(195) + 0.1, za, X(195) + 0.1, zb, 1, 0, 0.88, PROF.dado, DARKWOOD, KW, 0.5);   // dado rail (not across the doorways)
  // ceiling spotlights everywhere (in the rooms), iron chandeliers, red wall lights
  for (let x = B.x0 + 1; x < B.x1; x += 2) for (let z = B.z0 + 1; z < GZ; z += 2) if (inside(x, z) && !inRestaurant(x, z) && z < GZ && !(x > LANTERN[0] - 0.3 && x < LANTERN[2] + 0.3 && z > LANTERN[1] - 0.3 && z < LANTERN[3] + 0.3)) downAt.push([x, z]);   // (placed at the end, clear of the walls' cornices and the bulkheads)
  // antler chandeliers (dark bronze antlers, little dark drum shades lit warm inside), as in the photo
  const shadeIn = [];      // (the lit insides of every drum shade: one mesh, drawn without lighting, so the shades glow rather than read as black blobs)
  // a plaster ceiling rose: stepped rings, a bead ring, a leaf boss in the middle
  const roses = [], rose = (x, z, r = 0.2) => { roses.push([x, z, r]); Pt(lathe([[r, 0], [r, 0.006], [r * 0.86, 0.012], [r * 0.8, 0.02], [r * 0.62, 0.024], [r * 0.5, 0.03], [r * 0.3, 0.034], [r * 0.16, 0.04], [0, 0.044]], 28).rotateX(Math.PI), 0xf4efe4, KP, 0.2, x, H, z);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; Pt(new THREE.SphereGeometry(r * 0.045, 6, 4), 0xf6f2e8, KP, 0.2, x + Math.cos(a) * r * 0.7, H - 0.02, z + Math.sin(a) * r * 0.7); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, lf = new THREE.SphereGeometry(r * 0.12, 6, 4); lf.scale(1.8, 0.35, 0.7); lf.rotateY(-a); Pt(lf, 0xf4efe4, KP, 0.2, x + Math.cos(a) * r * 0.32, H - 0.036, z + Math.sin(a) * r * 0.32); } };
  const antler = (x, z, y0 = 0) => {
    const y = H - 0.62 + y0, BLK = 0x5a4030; rose(x, z, 0.22);
    k.cyl(0.006, 0.006, H - y - 0.04, x, (H + y + 0.04) / 2, z, 0x111111, 4); k.parts.push(part(new THREE.SphereGeometry(0.07, 10, 8), BLK, [x, y, z], [0, 0, 0], [1, 0.8, 1]));   // (the rod down into the hub)
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.3, ca = Math.cos(a), sa = Math.sin(a);
      const arc = new THREE.TorusGeometry(0.2, 0.016, 5, 10, Math.PI * 0.75); arc.rotateY(-a); k.parts.push(part(arc, BLK, [x + ca * 0.02, y - 0.02, z + sa * 0.02], [0, 0, 0], [1, 0.9, 1]));
      // tines branching up off each antler
      for (const [t, l] of [[0.35, 0.12], [0.6, 0.1], [0.85, 0.08]]) { const tx = x + ca * (0.2 + Math.cos(Math.PI * 0.75 * t) * 0.2) * 0.6, tz = z + sa * (0.2 + Math.cos(Math.PI * 0.75 * t) * 0.2) * 0.6; k.parts.push(part(new THREE.ConeGeometry(0.008, l, 5), BLK, [tx, y + Math.sin(Math.PI * 0.75 * t) * 0.18 + l / 2, tz], [ca * 0.4, 0, -sa * 0.4])); }
      const ex = x + ca * 0.4, ez = z + sa * 0.4;
      { const t = Math.atan2(0.075, 0.18); k.parts.push(part(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 6), BLK, [x + ca * 0.31, y + 0.0175, z + sa * 0.31], [0, -a, t - Math.PI / 2])); }   // the arm from the antler's tip up to the candle cup
      // the arm out from the antler's root to the candle cup (a curved iron tube)
      { const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.2, -0.02, 0), new THREE.Vector3(0.36, -0.03, 0), new THREE.Vector3(0.4, 0.058, 0));
        const arm = new THREE.TubeGeometry(cv, 8, 0.011, 6); arm.rotateY(-a); Pt(arm, BLK, KM, 0.45, x, y, z); }
      Pt(lathe([[0.012, 0], [0.03, 0.006], [0.032, 0.01], [0.016, 0.014], [0.018, 0.05], [0.022, 0.056]], 12), BLK, KM, 0.45, ex, y + 0.055, ez);   // a drip pan and the candle cup
      Pt(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 6), 0xf5f0dc, KP, 0.2, ex, y + 0.13, ez);
      for (const [r, c] of [[0.075, [[0.03, 0.022, 0.018], [0.042, 0.03, 0.023], [0.042, 0.03, 0.023], [0.03, 0.022, 0.018]]], [0.073, [[0.95, 0.77, 0.56], [0.98, 0.82, 0.62], [1, 0.88, 0.7], [0.98, 0.82, 0.62]]]]) {      // a dark drum shade, as in the photo and the game before, lit cream inside (never glowing orange: the owner, 2027-01-01)
        const g = new THREE.CylinderGeometry(r - 0.02, r, 0.1, 14, 3, true), C = []; for (let q = 0; q < 4; q++) for (let w = 0; w <= 14; w++) C.push(...c[q]); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.translate(ex, y + 0.17, ez); shadeIn.push(g); }
      k.parts.push(part(new THREE.TorusGeometry(0.075, 0.005, 4, 16), 0xc9a24a, [ex, y + 0.12, ez], [Math.PI / 2, 0, 0]));          // a brass rim on its lower edge
      k.lamp(ex, y + 0.14, ez, 0xffd8a0, 0.03);
    }
    k.pool(x, 0, z, 3.0, 0xffc070);
  };
  const chandelier = (x, z) => antler(x, z);
  const flushShades = () => { if (!shadeIn.length) return; const m = new THREE.Mesh(mergeGeometries(shadeIn, false), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.name = 'chandelier shades'; scene.add(m); shadeIn.length = 0; };
  // a green enamel billiard shade: rolled rim, white enamel inside, a brass gallery and the bulb holder, a ceiling cup
  const greenPendant = (x, z) => { rose(x, z, 0.13); Pt(new THREE.CylinderGeometry(0.004, 0.004, 0.86, 6), 0x111111, KF, 0.2, x, H - 0.45, z); Pt(lathe([[0.04, 0], [0.04, 0.012], [0.02, 0.02]], 14).rotateX(Math.PI), 0xc9a24a, KM, 0.7, x, H, z);
    Pt(lathe([[0.172, 0.0], [0.165, 0.012], [0.12, 0.06], [0.06, 0.11], [0.03, 0.13]], 24), 0x1f7a3a, KG, 0.75, x, H - 1.01, z);
    Pt(lathe([[0.028, 0.126], [0.058, 0.106], [0.118, 0.058], [0.163, 0.003]], 24), 0xf4f2ea, KG, 0.6, x, H - 1.01, z);
    Pt(new THREE.TorusGeometry(0.172, 0.005, 6, 28).rotateX(Math.PI / 2), 0x1f7a3a, KG, 0.75, x, H - 1.01, z);
    Pt(lathe([[0.022, 0], [0.026, 0.01], [0.026, 0.04], [0.016, 0.05]], 12), 0xc9a24a, KM, 0.7, x, H - 0.9, z); k.lamp(x, H - 1.0, z, 0xfff0c0, 0.05); k.pool(x, 0.76, z, 1.4, 0xffe0a0); };
  for (const [x, z] of [[X(370), Z(1065) - 0.5], [X(430), Z(1065) - 0.5], [X(370), Z(1065) + 0.49]]) greenPendant(x, z);
  if (late()) await breath(); [[X(300), Z(760)], [X(400), Z(870)], [X(580), Z(1000)], [X(400), Z(1150)], [X(600), Z(1180)], [X(820), Z(780)]].forEach(([x, z], i) => i < 5 && chandelier(x, z));
  if (late()) await breath(); flushShades();
  for (const [x, z, ry] of [[X(195) + 0.1, Z(1100) + 1.45, 1], [X(195) + 0.1, Z(1250), 1], [X(195) + 0.1, Z(700), 1]]) { k.lamp(x + 0.08, 2.05, z, 0xff5040, 0.07); Pt(lathe([[0.05, 0], [0.05, 0.01], [0.035, 0.016]], 16).rotateZ(-Math.PI / 2), 0x2a1a10, KW, 0.5, x, 2.05, z);
    Pt(lathe([[0.02, 0], [0.06, 0.04], [0.068, 0.1], [0.064, 0.13], [0.04, 0.14]], 16), 0x8a1a1a, KF, 0.1, x + 0.08, 1.99, z); Pt(new THREE.TorusGeometry(0.066, 0.004, 4, 18).rotateX(Math.PI / 2), 0xc9a24a, KM, 0.7, x + 0.08, 2.12, z); }
  // warm candles and pools of light on every table
  for (const [x, z] of candles) { if (late()) await breath(); const y = pubFloorAt(x, z), cx = x + 0.03, cz = z - 0.17;      // a church candle, a melted dip and a wick, in a ribbed glass holder on a brass dish
    // (by the tent card and the sauce: it stood where the food goes, so food came down inside its glass)
    Pt(lathe([[0, 0], [0.025, 0], [0.025, 0.095], [0.02, 0.1], [0.004, 0.096], [0, 0.097]], 14), 0xf5f0dc, KP, 0.35, cx, 0.78 + y, cz); Pt(new THREE.CylinderGeometry(0.0012, 0.0012, 0.012, 4), 0x111111, KP, 0.1, cx, 0.882 + y, cz);
    Pt(lathe([[0.04, 0], [0.046, 0.004], [0.046, 0.01], [0.03, 0.012]], 16), 0xc9a24a, KM, 0.75, cx, 0.76 + y, cz);
    for (let i = 0; i < 8; i++) Pt(new THREE.CylinderGeometry(0.003, 0.003, 0.1, 4), 0xe8f2f0, KG, 0.9, cx + Math.cos(i * 0.785) * 0.034, 0.825 + y, cz + Math.sin(i * 0.785) * 0.034); k.lamp(cx, 0.9 + y, cz, 0xffb050, 0.018); k.pool(x, 0.76 + y, z, 1.3, 0xffd090); }
  // dark oak beams across the main room
  // cream tongue-and-groove bulkheads on dark beams round the room (instead of a grid of beams; the photo's ceiling is plain cream)
  for (const [x0, z0, x1, z1] of [[X(195) + T2 + 0.004, Z(1305) - 0.1, COR_X1 - T2 - 0.004, Z(1305) + 0.1], [PIL2_X + 0.42, Z(1305) - 0.1, X(452), Z(1305) + 0.1], [X(565) + 0.17, Z(1305) - 0.1, X(715) - T2 - 0.004, Z(1305) + 0.1], [X(455) - 0.1, Z(965) - 0.15, X(455) + 0.1, Z(1065) - 0.1], [X(455) - 0.1, Z(1065) + 0.1, X(455) + 0.1, Z(1165) - 0.35 - 0.28]]) bulkhead(x0, z0, x1, z1);
  // the left wall (books and brick): a cornice and the dado rail as on the papered walls, round the bulkheads and the doorways
  for (const [za, zb] of [[Z(605) + T2, Z(965) - 0.15], [Z(965) + 0.15, Z(1305) - 0.12]]) runSeg(X(195) + 0.1, za, X(195) + 0.1, zb, 1, 0, H - 0.15, PROF.cornice, 0xf2ede0, KP, 0.25);
  // big screens: the football is on
  // a big flat screen: a slim gloss-black bezel with rounded edges, a deeper back, a wall bracket on two arms, the
  // brand-less chin strip and a standby light
  const tv = (x, y, z, ry) => { const c0 = Math.cos(ry), s0 = Math.sin(ry), P = (g, c, kd, gl, lx, ly, lz) => k.parts.push(sp(g, c, kd, [x + lx * c0 + lz * s0, y + ly, z - lx * s0 + lz * c0], [0, ry, 0], { gloss: gl, grain: XA }));
    P(bev(2.0, 1.15, 0.035, 0.012, 2), 0x111111, KP, 0.6, 0, 0, 0.022); P(bev(1.7, 0.9, 0.04, 0.02, 1), 0x1a1a1a, KP, 0.3, 0, 0, -0.012);
    P(bev(0.42, 0.32, 0.006, 0.002), 0x2a2a2a, KM, 0.5, 0, 0, -0.037); for (const ax of [-0.15, 0.15]) P(bev(0.04, 0.36, 0.006, 0.003), 0x333333, KM, 0.55, ax, 0, -0.031);   // the wall plate and its arms (it's flat to the wall)
    P(bev(0.3, 0.012, 0.004, 0.002), 0x555555, KM, 0.7, 0, -0.56, 0.04); P(new THREE.SphereGeometry(0.004, 6, 4), 0xff2020, KG, 0.9, 0.85, -0.56, 0.04); regTV(k.label('tv', 1.9, 1.05, [x + Math.sin(ry) * 0.05, y, z + Math.cos(ry) * 0.05], [0, ry, 0], { tex: tvTex(), glow: true }), 1.9, 1.05); };
  if (late()) await breath(); tv(X(250), 2.25, Z(605) + 0.12, 0);
  tv(X(885), 2.2, Z(1305) + 0.12, 0);
  // street-view windows with burgundy curtains on the raised area's outside wall... (none: it's an inside wall) -> on the restaurant side
  const signs = [
    ['STAFF OF THE MONTH: RONNIE (ATE THE CERTIFICATE)', 0.9, 0.7, [X(195) + 0.12, 1.8, Z(650)], [0, Math.PI / 2, 0], {}],
    ["TODAY'S SPECIALS: WHATEVER RONNIE HASN'T EATEN", 0.8, 1.0, [X(195) + 0.12, 1.55, Z(1160)], [0, Math.PI / 2, 0], { bg: '#1b2a1b', fg: '#f5f0e6', border: '#8a6a3a', size: 56 }],
    ['QUIZ NIGHT — Q1: How many pies did Ronnie eat last night? A: Yes.', 1.0, 0.7, [X(480), 1.9, Z(1305) + 0.105], [0, 0, 0], { bg: '#1b2a1b', fg: '#fff', border: '#8a6a3a', size: 48 }],
    ['WE DO NOT SERVE SALAD ("YES YOU DO" — Chloe)', 1.0, 0.5, [X(540), 1.9, Z(1305) + 0.105], [0, 0, 0], { bg: '#fff', fg: '#c0392b' }],
    ['OYSTERFLEET PIE-EATING CHAMPION — RONNIE (UNDEFEATED, UNCHALLENGED, UNWELL)', 1.0, 0.5, [X(195) + 0.12, 2.62, Z(1252)], [0, Math.PI / 2, 0], { bg: '#d4af37', fg: '#111', border: '#7a5a10', size: 48 }],
    ['PLEASE DO NOT FEED THE BARMAN', 1.6, 0.3, [X(795) - 0.155, 2.796, (Z(985) + Z(1230)) / 2], [0, -Math.PI / 2, 0], { bg: '#fff8e7', fg: '#111' }],
    ['LAST ORDERS — Ronnie: last orders means for the CUSTOMERS', 2.4, 0.3, [bar2.at(bar2.L / 2, -0.155)[0], 2.796, bar2.at(bar2.L / 2, -0.155)[1]], [0, bar2.ry, 0], { bg: '#fff06a', fg: '#111', border: null, size: 40 }],
    ['BARRED: RONNIE (FROM THE KITCHEN) (FROM THE CELLAR) (FROM THE CRISP CLIP)', 1.3, 0.6, [X(195) + 0.12, 2.45, Z(1062)], [0, Math.PI / 2, 0], { bg: '#fff', fg: '#c62828', border: '#c62828', size: 38 }],
    ['HAPPY HOUR 5–7PM. RONNIE\'S HAPPY HOUR: 11AM–CLOSING', 1.2, 0.4, [X(810), 2.3, Z(605) + 0.1], [0, 0, 0], { bg: '#ffd400', fg: '#111', border: null, size: 40 }],
    ['CARVERY SUNDAYS\u00a0—\u00a0RONNIE SIZE PORTION: THE WHOLE CARVERY', 1.3, 0.45, [X(195) + 0.115, 2.45, Z(1178)], [0, Math.PI / 2, 0], { bg: '#5a2a14', fg: '#ffd400', border: '#ffd400', size: 40 }],
    ['IN CASE OF EMERGENCY: BREAK GLASS. IN CASE OF RONNIE: HIDE THE PIES.', 0.8, 0.4, [X(795) + 0.1, 2.3, Z(1500)], [0, Math.PI / 2, 0], { bg: '#c62828', fg: '#fff', border: '#fff', size: 34 }],
    ['CAUTION: RONNIE SWEAT', 0.42, 0.5, [X(620) + 0.55 - Math.sin(Math.PI / 4) * 0.022, 0.38, Z(1270) - 0.6 + Math.cos(Math.PI / 4) * 0.022], [0, -Math.PI / 4, 0], { bg: '#ffd400', fg: '#111', border: '#111', size: 60 }],
    ['TOILET ATTENDANT: NONE. RONNIE, PLEASE STOP OFFERING.', 0.9, 0.3, [X(415) - 0.1, 2.2, Z(560)], [0, -Math.PI / 2, 0], { bg: '#fff', fg: '#111', border: '#1f4fbf', size: 34 }],
  ];
  if (late()) await breath(); for (const [t, w, h, pos, rot, o] of signs) { if (late()) await breath(); k.label(t, w, h, pos, rot, o); }
  { const cx = X(620) + 0.55, cz = Z(1270) - 0.6; k.blockers.push({ x0: cx - 0.22, x1: cx + 0.22, z0: cz - 0.22, z1: cz + 0.22, y1: 0.7 }); { const g = new THREE.BoxGeometry(0.46, 0.7, 0.03); g.translate(0, 0.35, 0); g.rotateY(-Math.PI / 4); g.translate(cx, 0, cz); k.parts.push(part(g, 0xffd400)); for (const sx of [-1, 1]) { const f = new THREE.BoxGeometry(0.03, 0.03, 0.4); f.translate(sx * 0.2, 0.015, 0); f.rotateY(-Math.PI / 4); f.translate(cx, 0, cz); k.parts.push(part(f, 0x222222)); } } }   // its A-frame stand
  // ---- the wall between the main room and the conservatory, from the photo
  { const zc = Z(1305), PANEL = 0x4a2e1a, FRAME = 0xf4f2ec, glassM = new THREE.MeshLambertMaterial({ color: 0xdff0f4, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    const winWall = (x0, x1) => {
      const L = x1 - x0, cx = (x0 + x1) / 2, top = 2.505, sill = 0.98, F = (w, h, d, x, y, z, grain = YA) => Pt(bev(w, h, d, 0.006, 2), FRAME, KP, 0.45, x, y, z, [0, 0, 0], grain);
      R(x0, zc - 0.08, x1, zc + 0.08, sill, sill / 2, PANEL, { collide: true });                                                       // dark panelled half wall
      for (const sd of [-1, 1]) { runSeg(x0, zc, x1, zc, 0, sd, 0, PROF.skirt, 0x24140a, KW, 0.45, 0.08);                               // skirting, raised panels in moulded frames, both faces
        const np = Math.max(1, Math.round((L - 0.12) / 0.6)), pw = (L - 0.12) / np;
        for (let i = 0; i < np; i++) { const px = x0 + 0.06 + (i + 0.5) * pw;
          Pt(bev(pw - 0.12, 0.6, 0.012, 0.005, 2), 0x5a3a22, KW, 0.4, px, 0.52, zc + sd * 0.086, [0, 0, 0], YA);
          const fr = rectPath(-(pw - 0.06) / 2, -0.33, (pw - 0.06) / 2, 0.33); fr.holes.push(rectPath(-(pw - 0.12) / 2, -0.3, (pw - 0.12) / 2, 0.3, THREE.Path));
          slabShape(fr, 0.016, 0.005, 0x3a2012, KW, 0.45, px, 0.52, zc + sd * 0.08, 0, sd); } }
      runSeg(x0, zc, x1, zc, 0, 1, sill, [[-0.13, 0], [0.13, 0], [0.13, 0.03], [0.124, 0.042], [0.11, 0.05], [-0.11, 0.05], [-0.124, 0.042], [-0.13, 0.03]], FRAME, KP, 0.45);   // a bullnosed sill
      k.colliders.push({ min: new THREE.Vector3(Math.min(x0, x1), sill - 0.01, zc - 0.13), max: new THREE.Vector3(Math.max(x0, x1), sill + 0.05, zc + 0.13) });      // (food sits on the sill, not 5cm down in it)
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(L, top - sill - 0.05), glassM); gl.position.set(cx, (sill + 0.05 + top) / 2, zc); gl.renderOrder = 3; scene.add(gl);
      const n = Math.max(1, Math.round(L / 1.1)), bw = L / n;
      for (let i = 0; i <= n; i++) F(0.08, top - sill - 0.05, 0.1, x0 + 0.04 + i * (L - 0.08) / n, (top + sill + 0.05) / 2, zc);                          // mullions
      for (const y of [top - 0.02, 2.0]) F(L, 0.05, 0.1, cx, y, zc, XA);                                                              // transom and head
      for (let i = 0; i < n; i++) { const mx = x0 + (i + 0.5) * bw;
        F(0.024, 2.0 - sill - 0.05, 0.06, mx, (2.0 + sill + 0.05) / 2, zc);                                                            // a glazing bar down the middle
        for (const sd of [-1, 1]) for (const yy of [sill + 0.06, 1.975]) F(bw - 0.08, 0.012, 0.012, mx, yy, zc + sd * 0.028, XA);      // glazing beads along the panes
        for (const r of [bw * 0.42, bw * 0.3]) { const a = new THREE.TorusGeometry(r, 0.01, 4, 18, Math.PI); k.parts.push(part(a, FRAME, [mx, 2.02, zc], [0, 0, 0], [1, (top - 2.05) / r * 0.95, 1])); }   // leaded arches in the top lights
        for (const s4 of [-1, 1]) F(0.016, top - 2.05, 0.06, mx + s4 * bw * 0.21, (top + 2.05) / 2, zc); }
      blk(x0, zc - 0.1, x1, zc + 0.1, H);
    };
    if (late()) await breath(); winWall(-5.9, X(452)); winWall(X(565) + 0.17, X(715) - T2);   // (the conservatory's way in is now from the corridor end, -8.24 to -5.9)
    R(-6.0, zc - 0.1, -5.9, zc + 0.1, H - 0.5, (H - 0.5) / 2, DARKWOOD, { block: true });                                                     // a dark post at the edge of the way in
    // the cubby: brick on three sides, set back into the conservatory side
    // the brick corner (from the photo): a brick wall in line with the windows, its booth meeting the partition's
    // booth in an L, the old beer mirror under a brick arch and the telly above, lights either side, a brick pier
    const cx0 = X(452), cx1 = X(565), cz = zc;
    R(cx0, zc - 0.08, cx1, zc + 0.08, H, H / 2, PLASTER, { collide: true, block: true });
    if (late()) await breath(); clad(cx0 + 0.08, zc - 0.1, cx1, zc - 0.08, BRICK, H, 0.75); clad(cx0, zc + 0.08, cx1, zc + 0.1, BRICK, H, 0.75);
    k.texBox(0.34, H, 0.3, cx1, H / 2, zc - 0.07, BRICK, { tile: 0.75, collide: true, block: true });                         // brick pier where it meets the windows
    bench(false, cz - 0.08, cx0 + 0.635, cx1 - 0.2, -1);                                                                             // the booth along the brick
    for (const x of [X(500), X(540)]) { const tz = zc - 0.9; put(CYL(0.28, 0.28, 0.035, 20), 0x2a1810, x, tz, 0, 0, 0.74, 0); put(CYL(0.035, 0.035, 0.7, 8), 0x161616, x, tz, 0, 0, 0.37, 0); put(CYL(0.22, 0.24, 0.04, 16), 0x161616, x, tz, 0, 0, 0.02, 0);
      k.colliders.push({ min: new THREE.Vector3(x - 0.195, 0.72, tz - 0.195), max: new THREE.Vector3(x + 0.195, 0.76, tz + 0.195) }); k.blockers.push({ x0: x - 0.28, x1: x + 0.28, z0: tz - 0.28, z1: tz + 0.28, y1: 0.76 }); tentCard(x - 0.1, 0.757, tz, 0);
      k.spawns.push(new THREE.Vector3(x + 0.12, 0.84, tz)); }
    if (late()) await breath(); const mir = canvasTex(256, 160, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#9aa4a8'); gr.addColorStop(0.5, '#d8e0e2'); gr.addColorStop(1, '#8a9498'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#c9a24a'; g.font = '700 25px Georgia, serif'; g.textAlign = 'center'; g.fillText('OYSTER STOUT', w / 2, 62, w - 40); g.font = 'italic 17px Georgia, serif'; g.fillText('is good for Ronnie', w / 2, 96, w - 40); g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28); });
    const mc = (cx0 + 0.56 + cx1) / 2, fz = zc - 0.1;
    R(mc - 0.55, fz - 0.02, mc + 0.55, fz, 0.7, 1.45, 0x2a1a10); k.label('mirror', 1.0, 0.6, [mc, 1.45, fz - 0.026], [0, Math.PI, 0], { tex: mir });
    const arch = new THREE.TorusGeometry(0.6, 0.05, 6, 18, Math.PI); arch.rotateY(Math.PI); k.parts.push(part(arch, 0x7a3020, [mc, 1.8, fz - 0.02], [0, 0, 0], [1, 0.35, 1]));
    k.box(1.3, 0.76, 0.06, mc, 2.4, fz - 0.03, 0x111111); regTV(k.label('tv', 1.22, 0.69, [mc, 2.4, fz - 0.065], [0, Math.PI, 0], { tex: tvTex(), glow: true }), 1.22, 0.69); k.box(0.3, 0.1, 0.05, mc, 2.0, fz - 0.025, 0x111111);
    for (const x of [mc - 0.86, mc + 0.86]) { k.box(0.1, 0.16, 0.05, x, 2.0, fz - 0.03, 0x1a1a1a); k.lamp(x, 2.08, fz - 0.07, 0xffd8a0, 0.05); sconceGlow(k, x, 2.0, fz - 0.09, x, fz + 1); }
    k.lamp(mc, H - 0.01, zc - 0.6, 0xfffbe8, 0.04); k.light(mc, 2.2, zc - 1.0, 0xffc884, 2.5, 4);
    // a fern in a pot by the window and the pillar, like the photo
    if (late()) await breath(); pottedPlant(k, -5.55, zc - 0.42, { s: 0.95, pot: 0x5a3a22, fronds: 22 });
    // posters on the pillar and brick
    if (late()) await breath(); k.label('MATCH NIGHT — ALL GAMES SHOWN (RONNIE: ALL PIES EATEN)', 0.42, 0.6, [PIL2_X + 0.29, 1.6, zc - 0.35], [0, Math.PI / 2, 0], { bg: '#1a1a3a', fg: '#ffd400', border: '#c9a24a', size: 36 });
  }
  // ---- the corridor and its back door: a half-glazed door hooked open against the wall, the push bar, an EXIT sign,
  // a BEER GARDEN finger sign, downlights, a framed print, a fire extinguisher, a coir mat; outside a step, a lantern
  { const cx = (COR_X0 + COR_X1) / 2, gz = Z(1645), dw = BDOOR[1] - BDOOR[0], dcx = (BDOOR[0] + BDOOR[1]) / 2;
    for (const sd of [0, 1]) Pt(bev(0.1, BDOOR_H - 0.04, 0.18, 0.008, 2), DARKWOOD, KW, 0.4, BDOOR[sd] + (sd ? -0.05 : 0.05), 0.04 + (BDOOR_H - 0.04) / 2, gz); Pt(bev(dw - 0.2, 0.08, 0.18, 0.008, 2), DARKWOOD, KW, 0.4, dcx, BDOOR_H - 0.04, gz, [0, 0, 0], XA);   // the frame
    { const U = new THREE.Shape(); U.moveTo(-dw / 2 - 0.12, 0.18); U.lineTo(-dw / 2 - 0.12, BDOOR_H + 0.15); U.lineTo(dw / 2 + 0.12, BDOOR_H + 0.15); U.lineTo(dw / 2 + 0.12, 0.18); U.lineTo(dw / 2 - 0.03, 0.18); U.lineTo(dw / 2 - 0.03, BDOOR_H - 0.03); U.lineTo(-dw / 2 + 0.03, BDOOR_H - 0.03); U.lineTo(-dw / 2 + 0.03, 0.18); U.lineTo(-dw / 2 - 0.12, 0.18);
      slabShape(U, 0.022, 0.007, DARKWOOD, KW, 0.4, dcx, 0, gz - 0.09, 0, -1); for (const e of [-1, 1]) Pt(bev(0.13, 0.18, 0.03, 0.005, 2), DARKWOOD, KW, 0.35, dcx + e * (dw / 2 + 0.045), 0.09, gz - 0.105); }
    const lx = COR_X0 + T2 + 0.062, LZ0 = gz - 0.12 - dw, LZ1 = gz - 0.12, lzc = (LZ0 + LZ1) / 2; blk(lx - 0.03, LZ0, lx + 0.03, LZ1, 2.1);                                    // the door, open flat against the wall
    { const D = (g, c, kd, gl, x, y, z, grain = YA) => Pt(g, c, kd, gl, x, y, z, [0, Math.PI / 2, 0], grain);
      for (const [a, b] of [[LZ0, LZ0 + 0.11], [LZ1 - 0.11, LZ1]]) D(bev(b - a, 2.08, 0.044, 0.006, 2), 0xf2efe6, KP, 0.4, lx, 1.04, (a + b) / 2);   // stiles
      for (const [y, hh] of [[0.11, 0.22], [1.0, 0.16], [2.025, 0.11]]) D(bev(dw - 0.22, hh, 0.044, 0.006, 2), 0xf2efe6, KP, 0.4, lx, y, lzc, XA);   // rails
      D(bev(dw - 0.22, 0.66, 0.026, 0.006, 2), 0xece8dc, KP, 0.35, lx, 0.55, lzc);                                                                  // the bottom panel, raised
      for (const sd of [-1, 1]) { const fr = rectPath(-(dw - 0.22) / 2, -0.33, (dw - 0.22) / 2, 0.33); fr.holes.push(rectPath(-(dw - 0.3) / 2, -0.29, (dw - 0.3) / 2, 0.29, THREE.Path));
        slabShape(fr, 0.01, 0.003, 0xf6f3ea, KP, 0.4, lx + sd * 0.022, 0.55, lzc, sd, 0);
        for (const yy of [1.085, 1.965]) D(bev(dw - 0.22, 0.014, 0.012, 0.004), 0xf6f3ea, KP, 0.4, lx + sd * 0.025, yy, lzc, XA);                  // glazing beads
        for (const zz of [LZ0 + 0.117, LZ1 - 0.117]) D(bev(0.014, 0.88, 0.012, 0.004), 0xf6f3ea, KP, 0.4, lx + sd * 0.025, 1.525, zz); }
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(dw - 0.22, 0.86), new THREE.MeshLambertMaterial({ color: 0xbfdce8, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })); gl.position.set(lx, 1.525, lzc); gl.rotation.y = Math.PI / 2; gl.renderOrder = 3; scene.add(gl);
      D(bev(dw - 0.06, 0.18, 0.003, 0.001), 0xb8bcc2, KM, 0.7, lx + 0.0235, 0.11, lzc, XA);                                                         // kick plate
      for (const zz of [LZ0 + 0.1, LZ1 - 0.1]) { D(bev(0.03, 0.03, 0.05, 0.008, 2), 0xc8ccd0, KM, 0.8, lx + 0.045, 1.0, zz); }                         // the push bar's brackets
      Pt(new THREE.CylinderGeometry(0.016, 0.016, dw - 0.14, 12).rotateX(Math.PI / 2), 0xc8ccd0, KM, 0.85, lx + 0.065, 1.0, lzc, [0, 0, 0], ZA);   // the push bar
      for (const y of [0.25, 1.05, 1.85]) { Pt(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), 0x9aa0a6, KM, 0.7, lx + 0.022, y, LZ1 + 0.004); Pt(new THREE.SphereGeometry(0.008, 6, 4), 0x9aa0a6, KM, 0.7, lx + 0.022, y + 0.052, LZ1 + 0.004); }   // hinges
      D(bev(0.26, 0.05, 0.05, 0.008, 2), 0x2a2a2a, KM, 0.5, lx + 0.045, 2.03, LZ1 - 0.25, ZA);                                                     // the closer
      Pt(lathe([[0.02, 0], [0.02, 0.01], [0.014, 0.02], [0.012, 0.06], [0.018, 0.07], [0, 0.072]], 10).rotateZ(-Math.PI / 2), 0x9aa0a6, KM, 0.7, COR_X0 + T2 + 0.004, 0.3, LZ0 - 0.03); }   // the door stop on the wall, the open door against it
    R(BDOOR[0], gz - 0.09, BDOOR[1], gz + 0.14, 0.04, 0.02, 0x8a8a8a);                                                              // threshold
    k.label('EXIT', 0.36, 0.14, [dcx, BDOOR_H + 0.25, gz - 0.09], [0, Math.PI, 0], { bg: '#1b8a3a', fg: '#fff', border: null, size: 90, glow: true });
    k.label('BEER GARDEN →', 0.95, 0.22, [COR_X1 - 0.09, 2.45, Z(1305) + 0.9], [0, -Math.PI / 2, 0], { bg: '#2e7d32', fg: '#fff', border: null, size: 60 });
    k.label('BEER GARDEN', 0.8, 0.2, [cx, 2.62, Z(1305) - 0.09], [0, Math.PI, 0], { bg: '#2e7d32', fg: '#fff', border: null, size: 60 });
    for (let z = Z(1305) + 1.0; z < gz; z += 2.0) { k.lamp(cx, H - 0.01, z, 0xfffbe8, 0.035); k.pool(cx, 0, z, 1.4, 0xfff0d0); }
    k.light(cx, 2.5, (Z(1305) + gz) / 2, 0xffe8c8, 1.6, 6);
    k.cyl(0.07, 0.07, 0.5, COR_X1 - 0.17, 0.45, gz - 0.6, 0xd32f2f, 10); k.box(0.05, 0.08, 0.05, COR_X1 - 0.17, 0.74, gz - 0.6, 0x222222); k.box(0.07, 0.05, 0.04, COR_X1 - 0.115, 0.6, gz - 0.6, 0x222222);   // extinguisher (on its wall bracket)
    R(COR_X1 - 0.1, gz - 0.85, COR_X1 - 0.08, gz - 0.35, 0.3, 1.25, 0xd32f2f); k.label('FIRE EXIT\nKEEP CLEAR (RONNIE)', 0.42, 0.26, [COR_X1 - 0.11, 1.65, gz - 0.6], [0, -Math.PI / 2, 0], { bg: '#1b8a3a', fg: '#fff', border: null, size: 44 });
    k.box(dw + 0.1, 0.012, 0.75, dcx, 0.008, gz - 0.55, 0x8a6a3a);                                                                 // coir mat
    // outside: a stone step, a black lantern over the door, a sign
    R(BDOOR[0] - 0.15, gz + 0.14, BDOOR[1] + 0.15, gz + 0.45, 0.05, 0.025, 0x9a968e);
    k.box(0.1, 0.12, 0.2, dcx, 2.5, gz + 0.24, 0x111111); k.cyl(0.08, 0.1, 0.24, dcx, 2.38, gz + 0.32, 0x111111, 6); k.lamp(dcx, 2.36, gz + 0.32, 0xfff0d0, 0.05);
    k.label('THE OYSTERFLEET — BAR & RESTAURANT THIS WAY', 0.85, 0.22, [dcx, 2.75, gz + 0.145], [0, 0, 0], { bg: '#1b3a2a', fg: '#d4af37', border: '#d4af37', size: 34 }); }
  // the white painted dresser and the console table (menus, hand gel) by the books wall, the telly above, a red glow
  // (2.31.182, the remodel): a painted base on a plinth (three drawers with cup handles, three raised-and-fielded
  // doors with knobs, a moulded top), the rack over it (sides with shaped ends, a tongue-and-groove back, three
  // shelves with plate grooves and lips, a cornice), plates standing on the shelves and mugs on hooks under them; an
  // oak menu box with menus in it, a pump bottle of hand gel; the telly in a slim bezel on its wall plate
  const dresser = () => { const x = X(195) + 0.08, z0 = Z(1200), z1 = Z(1290), zc = (z0 + z1) / 2, D = 0.45, L = z1 - z0, CR = 0xeeece6, CR2 = 0xe4e2dc, CRD = 0xd8d4ca, BRS = 0xb8a070;
    const fx = x + D;                                                                                                         // the front of the base
    Pt(bev(D - 0.04, 0.08, L - 0.06, 0.004), 0xc8c4ba, KP, 0.3, x + (D - 0.04) / 2, 0.04, zc, [0, 0, 0], ZA);                    // plinth, set back
    Pt(bev(D, 0.77, L, 0.006), CR, KP, 0.35, x + D / 2, 0.08 + 0.385, zc, [0, 0, 0], ZA);                                       // the carcass
    Pt(bev(D + 0.04, 0.035, L + 0.04, 0.008, 2), CRD, KP, 0.4, x + (D + 0.04) / 2, 0.8675, zc, [0, 0, 0], ZA);                   // the top...
    Pt(rodZ(0.0175, L + 0.04, 12), CRD, KP, 0.4, fx + 0.04, 0.8675, zc, [0, 0, 0], ZA);                                         // ...its rounded front edge
    Pt(rodZ(0.008, L, 8), CR2, KP, 0.4, fx + 0.004, 0.84, zc, [0, 0, 0], ZA);                                                   // a bead under it
    k.colliders.push({ min: new THREE.Vector3(x, 0, z0), max: new THREE.Vector3(fx + 0.04, 0.885, z1) }); blk(x, z0, fx + 0.06, z1, 0.885);
    const n = 3, bw = (L - 0.08) / n;
    for (let i = 0; i < n; i++) { const bz = z0 + 0.04 + (i + 0.5) * bw;
      // a drawer: its front with a bevelled edge, a brass cup handle
      Pt(bev(0.022, 0.16, bw - 0.03, 0.005, 2), CR2, KP, 0.45, fx + 0.011, 0.72, bz, [0, 0, 0], ZA);
      Pt(new THREE.CylinderGeometry(0.03, 0.03, 0.015, 14, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2), BRS, KM, 0.7, fx + 0.03, 0.72, bz);
      Pt(bev(0.006, 0.022, 0.08, 0.002), BRS, KM, 0.7, fx + 0.024, 0.735, bz);
      // a raised-and-fielded door under it, its knob
      { const dw = bw - 0.03, dh = 0.5, yc = 0.36, fr = rectPath(-dw / 2, -dh / 2, dw / 2, dh / 2); fr.holes.push(rectPath(-dw / 2 + 0.05, -dh / 2 + 0.05, dw / 2 - 0.05, dh / 2 - 0.05, THREE.Path));
        slabShape(fr, 0.022, 0.005, CR2, KP, 0.45, fx, yc, bz, 1, 0);
        Pt(bev(0.012, dh - 0.09, dw - 0.09, 0.003), CR, KP, 0.4, fx + 0.006, yc, bz);
        Pt(fieldG(dw - 0.14, dh - 0.14, 0.024, 0.03).rotateY(Math.PI), CR2, KP, 0.45, fx + 0.008, yc, bz, [0, 0, 0], YA);
        Pt(KNOB().rotateY(Math.PI), BRS, KM, 0.75, fx + 0.02, yc + 0.17, bz + (i === 1 ? 1 : -1) * (dw / 2 - 0.05)); } }
    // the rack: shaped sides, a tongue-and-groove back, shelves with lips and plate grooves, a cornice
    const RD = 0.28, rx = x + RD / 2, top = 1.86;
    Pt(bev(0.012, top - 0.885, L - 0.04, 0.003), CR2, KP, 0.35, x + 0.006, (0.885 + top) / 2, zc, [0, 0, 0], YA);               // the back...
    for (let zz = z0 + 0.12; zz < z1 - 0.06; zz += 0.11) Pt(bev(0.004, top - 0.9, 0.004, 0.001), 0xc8c4ba, KP, 0.3, x + 0.013, (0.885 + top) / 2, zz);   // ...its grooves
    for (const zs of [z0 + 0.0125, z1 - 0.0125]) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.16, 0); s.quadraticCurveTo(0.17, 0.12, RD, 0.2); s.lineTo(RD, top - 0.885); s.lineTo(0, top - 0.885); s.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 8 }); g.deleteAttribute('uv'); g.translate(0, 0, -0.0125);
      Pt(g, CR, KP, 0.4, x, 0.885, zs); }                                                                                     // shaped sides
    for (const y of [1.17, 1.45, 1.73]) { Pt(bev(RD - 0.02, 0.022, L - 0.05, 0.004), CR, KP, 0.4, x + (RD - 0.02) / 2 + 0.01, y, zc, [0, 0, 0], ZA);   // shelves...
      Pt(bev(0.012, 0.03, L - 0.05, 0.003), CR2, KP, 0.4, x + RD - 0.006, y + 0.012, zc, [0, 0, 0], ZA);                       // ...their lips
      Pt(bev(0.006, 0.003, L - 0.06, 0.001), 0xc8c4ba, KP, 0.3, x + 0.06, y + 0.0115, zc, [0, 0, 0], ZA);                      // the plate groove
      for (let zz = z0 + 0.15; zz < z1 - 0.1; zz += 0.24) Pt(lathe([[0, 0], [0.05, 0], [0.055, 0.004], [0.085, 0.01], [0.092, 0.016], [0.09, 0.018], [0.05, 0.008], [0, 0.006]], 20).rotateZ(Math.PI / 2 - 0.15), [0xf8f8f8, 0x2a5aa8, 0xf0e8d0][Math.round(zz * 7) % 3], KG, 0.85, x + 0.055, y + 0.1025, zz);   // a plate on its rim
      if (y < 1.7) for (let zz = z0 + 0.27; zz < z1 - 0.1; zz += 0.24) { Pt(new THREE.TorusGeometry(0.008, 0.002, 4, 8, Math.PI), BRS, KM, 0.7, x + 0.24, y + 0.255, zz + 0.036, [0, 0, Math.PI]); Pt(new THREE.CylinderGeometry(0.002, 0.002, 0.016, 6), BRS, KM, 0.7, x + 0.248, y + 0.262, zz + 0.036);   // a cup hook screwed into the shelf over it...
        Pt(lathe([[0, 0], [0.032, 0], [0.036, 0.075], [0.033, 0.077], [0.03, 0.006], [0, 0.006]], 14), [0x2e5a3a, 0xc8102e, 0xf0e8d0][Math.round(zz * 5) % 3], KG, 0.8, x + 0.24, y + 0.182, zz);   // ...and a mug on it
        Pt(new THREE.TorusGeometry(0.02, 0.005, 6, 10), [0x2e5a3a, 0xc8102e, 0xf0e8d0][Math.round(zz * 5) % 3], KG, 0.8, x + 0.24, y + 0.221, zz + 0.036, [0, Math.PI / 2, 0]); } }
    Pt(bev(RD + 0.03, 0.04, L + 0.03, 0.006, 2), CR, KP, 0.4, x + (RD + 0.03) / 2, top + 0.02, zc, [0, 0, 0], ZA);              // the cornice
    runSeg(x + RD, z1 - 0.01, x + RD, z0 + 0.01, 1, 0, top - 0.025, [[0, 0], [0.004, 0], [0.012, 0.008], [0.024, 0.016], [0.03, 0.025], [0, 0.025]], CR, KP, 0.4);
    // on the top: the bookings card, an oak menu box with menus standing in it, a pump bottle of hand gel
    k.label('BOOKINGS: RONNIE, TABLE FOR ONE, FOOD FOR TWELVE', 0.3, 0.2, [x + 0.35, 0.887, zc - 0.3], [-Math.PI / 2, 0, Math.PI / 2], { bg: '#fffdf2', fg: '#111', border: null, size: 60 });
    { const mx = x + 0.36, mz = zc + 0.18, bh = 0.12, by = 0.885;
      Pt(bev(0.12, 0.01, 0.22, 0.002), 0x7a4a22, KW, 0.45, mx, by + 0.005, mz, [0, 0, 0], ZA);
      for (const e of [-1, 1]) { Pt(bev(0.012, bh, 0.22, 0.003), 0x8a5a2a, KW, 0.45, mx + e * 0.054, by + bh / 2, mz, [0, 0, 0], ZA); Pt(bev(0.12, bh, 0.012, 0.003), 0x8a5a2a, KW, 0.45, mx, by + bh / 2, mz + e * 0.104, [0, 0, 0], XA); }
      for (let i = 0; i < 4; i++) Pt(bev(0.004, 0.3, 0.2, 0.001), [0x1b3a2a, 0x7a1f24, 0x1b3a2a, 0xf0e8d0][i], KP, 0.2, mx - 0.03 + i * 0.02, by + 0.16, mz, [0, 0, (i - 1.5) * 0.04]); }
    { const gx = x + 0.3, gz = zc - 0.05, gy = 0.885;
      Pt(lathe([[0, 0], [0.03, 0], [0.032, 0.006], [0.032, 0.12], [0.026, 0.135], [0.012, 0.14], [0.012, 0.15], [0, 0.15]], 16), 0x8ac8f0, KG, 0.8, gx, gy, gz);   // the bottle
      Pt(lathe([[0, 0], [0.0325, 0], [0.0325, 0.07], [0, 0.07]], 16), 0xf4f4f4, KP, 0.3, gx, gy + 0.035, gz);                        // its label
      Pt(lathe([[0, 0], [0.016, 0], [0.016, 0.02], [0.008, 0.025], [0.008, 0.05], [0.014, 0.055], [0.014, 0.065], [0, 0.065]], 12), 0xf4f4f4, KP, 0.4, gx, gy + 0.15, gz);   // the pump
      Pt(rodX(0.004, 0.04, 6), 0xf4f4f4, KP, 0.4, gx + 0.02, gy + 0.205, gz); }
    k.spawns.push(new THREE.Vector3(x + 0.3, 0.95, zc - 0.25));
    // the telly on the wall over it: a slim bezel, a deeper back, the wall plate, the chin strip and a standby light
    { const tz = Z(1120), ty = 2.35;
      Pt(bev(0.035, 0.76, 1.3, 0.01, 2), 0x111111, KP, 0.6, x + 0.062, ty, tz, [0, 0, 0], ZA); Pt(bev(0.04, 0.6, 1.1, 0.016, 1), 0x1a1a1a, KP, 0.3, x + 0.026, ty, tz, [0, 0, 0], ZA);
      Pt(bev(0.006, 0.26, 0.34, 0.002), 0x2a2a2a, KM, 0.5, x + 0.003, ty, tz);
      Pt(bev(0.004, 0.01, 0.22, 0.002), 0x555555, KM, 0.7, x + 0.081, ty - 0.36, tz); Pt(new THREE.SphereGeometry(0.004, 6, 4), 0xff2020, KG, 0.9, x + 0.081, ty - 0.36, tz + 0.55);
      regTV(k.label('tv', 1.22, 0.69, [x + 0.0805, ty, tz], [0, Math.PI / 2, 0], { tex: tvTex(), glow: true }), 1.22, 0.69); }
    k.light(x + 0.6, 2.5, zc, 0xff3a3a, 2.2, 4); k.lamp(x + 0.08, 2.92, Z(1215), 0xff4040, 0.06);
  };
  if (late()) await breath(); dresser();
  // real warm lights over the bar and the middle of the room
  k.light(X(720), 2.3, Z(900), 0xffb060, 7, 9);
  if (late()) await breath(); k.light(X(420), 2.4, Z(1050), 0xffc884, 5, 10);
  k.light(X(320), 2.4, Z(780), 0xffc884, 4, 7);
  k.pool(PX, 0, PZ, 2.2, 0xffe0b0);

  // ================================================================ the beer garden (from the photos)
  // out of the back door: a dark timber deck along the back of the pub, a railing, the green stream with sleeper
  // edges and slate chippings, the little arched footbridge over it, lattice and hedges, then the block-paved
  // garden with the octagonal shingle-roofed outdoor bar in the middle, picnic benches and yellow Bulmers
  // parasols everywhere, barrels, planters, lamp posts; a raised deck with round tables along the river on the
  // right (reeds and water beyond), a smoking shelter on the left, hedges and the houses beyond.
  { const DECK = woodTex('#4a3a30'), PAVE = tileTex('#9a948c', '#8e8880', '#6e6a64', 48), SLATE = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#7a7c86'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = ['#5a5c66', '#9a9ca8', '#6e6a78', '#8a8494'][i % 4]; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 1.5 + Math.random() * 2, Math.random() * 3, 0, 7); g.fill(); } });
    const LEAFT = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#4a7a2a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = ['#3a6a22', '#6a9a3a', '#2e5a1e', '#8ab04a', '#c8d050'][i % 5]; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 3, 1.6, Math.random() * 3, 0, 7); g.fill(); } }, { repeat: [1, 14.3] });      // (laid along the 31.5m bank in squares: one picture down the length of it was stretched 14 times)
    const DKW = 0x2e2420, FENCE = 0x3a2e28, GREENW = 0x6ab84a;
    const flr = (x0, z0, x1, z1, tex, rep2, y = 0.004) => { const m = k.floor(x0, z0, x1, z1, tex, y, rep2); return m; };
    // ---- the back of the pub from outside: black weatherboard with white windows, a brick wing, a tiled roof
    const weather = canvasTex(256, 128, (g, w, h) => { for (let y = 0; y < h; y += 16) { g.fillStyle = '#1e2228'; g.fillRect(0, y, w, 16); g.fillStyle = '#2a2e36'; g.fillRect(0, y, w, 4); g.fillStyle = '#121418'; g.fillRect(0, y + 14, w, 2); } });
    if (late()) await breath(); const brickO = oldBrickTex();
    // upstairs: weatherboard right along the back of the building
    const CX0 = X(195), CX1 = X(715);
    const WX0 = CX0 - 0.1;      // the building's back-left corner: the corridor's outside wall (the restaurant is a lower building further left and forward)
    k.texBox(GX1 - CX1, 3.9, 0.2, (CX1 + GX1) / 2, H + 1.95, GZ, weather, { tile: 1.2 });
    k.texBox(CX1 - CX0, 3.9, 0.2, (CX0 + CX1) / 2, H + 1.95, GZ, weather, { tile: 1.2 });   // (the conservatory is part of the building: the upstairs runs straight over it)
    // cladding with the conservatory's window openings left clear
    const cladHoles = (x0, x1, y0, y1, d, z, tex, tile) => { let a = x0;
      for (const [c0, c1, hy0, hy1] of BACK_HOLES) { const o0 = Math.max(c0, x0), o1 = Math.min(c1, x1); if (o1 <= o0) continue;
        if (o0 > a) k.texBox(o0 - a, y1 - y0, d, (a + o0) / 2, (y0 + y1) / 2, z, tex, { tile });
        if (hy0 > y0) k.texBox(o1 - o0, hy0 - y0, d, (o0 + o1) / 2, (y0 + hy0) / 2, z, tex, { tile }); k.texBox(o1 - o0, y1 - hy1, d, (o0 + o1) / 2, (hy1 + y1) / 2, z, tex, { tile }); a = o1; }
      if (x1 > a) k.texBox(x1 - a, y1 - y0, d, (a + x1) / 2, (y0 + y1) / 2, z, tex, { tile }); };
    cladHoles(-6, 2.93, 0, H, 0.03, GZ + 0.095, weather, 1.2); k.texBox(GX1 - 4.63, H, 0.03, (GX1 + 4.63) / 2, H / 2, GZ + 0.095, weather, { tile: 1.2 }); k.blockers.push({ x0: 4.63, x1: GX1, z0: GZ + 0.07, z1: GZ + 0.11, y1: H });   // (the cladding stands proud of the wall's footprint)
    cladHoles(WX0 - 0.06, -6, 0, H, 0.06, GZ + 0.11, brickO, 0.9);   // the brick wing on the left
    k.texBox(0.06, H - 0.01, GZ + 0.14 - Z(1190), WX0 + 0.01, (H - 0.01) / 2, (GZ + 0.14 + Z(1190)) / 2, brickO, { tile: 0.9 });   // ...round its end, down the side to the restaurant
    // the upstairs' end wall and gable (weatherboard), under the end of the roof
    k.texBox(0.1, 3.9, 3.43, WX0 + 0.05, H + 1.95, GZ - 1.615, weather, { tile: 1.2 });
    { const g = new THREE.BufferGeometry(), y0 = H + 3.9, zs = [GZ + 0.13, GZ - 3.33, GZ - 3.33], ys = [y0, y0 + 2.4, y0];
      g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2].flatMap(i => [WX0 - 0.002, ys[i], zs[i]]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 2].flatMap(i => [zs[i] / 1.2, ys[i] / 1.2]), 2)); g.computeVertexNormals();
      const gm2 = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: weather, side: THREE.DoubleSide })); scene.add(gm2); }
    for (const x of [-8.5, -3.5, 0, 6, 9.2]) { const wz = 0; k.box(0.9, 1.0, 0.06, x, H + 1.7, GZ + wz + 0.13, 0xf4f4f0); k.box(0.78, 0.88, 0.02, x, H + 1.7, GZ + wz + 0.165, 0x5a6a78); k.box(0.04, 0.88, 0.03, x, H + 1.7, GZ + wz + 0.17, 0xf4f4f0); k.box(0.78, 0.04, 0.03, x, H + 1.95, GZ + wz + 0.17, 0xf4f4f0); }   // upstairs sash windows
    const goth = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3a4a56'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f0'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.lineWidth = 6; for (const x of [w / 3, 2 * w / 3]) { g.beginPath(); g.moveTo(x, h); g.lineTo(x, h * 0.42); g.stroke(); } g.beginPath(); g.moveTo(0, h * 0.42); g.lineTo(w, h * 0.42); g.stroke(); for (const cx of [w / 6, w / 2, 5 * w / 6]) { g.beginPath(); g.moveTo(cx - w / 6, h * 0.42); g.quadraticCurveTo(cx - w / 6, h * 0.1, cx, h * 0.04); g.quadraticCurveTo(cx + w / 6, h * 0.1, cx + w / 6, h * 0.42); g.stroke(); } });
    k.box(GX1 - WX0 + 0.1, 0.1, 0.24, (WX0 - 0.1 + GX1) / 2, H + 0.05, GZ + 0.23, 0xf4f4f0); k.box(0.24, 0.1, 3.6, WX0 - 0.12, H + 0.05, GZ - 1.6, 0xf4f4f0);   // white fascia between the floors (and round the end)
    { const rf = new THREE.PlaneGeometry(GX1 - B.x0 + 0.6, 4.2), tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7a3a2a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 12; x < w; x += 24) { g.fillStyle = ['#8a4a32', '#6a3222', '#9a5238'][(x + y) % 3]; g.fillRect(x + 1, y + 1, 22, 14); } }); tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(Math.round(4 * (GX1 - B.x0 + 0.6) / 4.2), 4);      // (as many across as fit at the tiles' own shape: 16 had them three times too wide)
      const m = new THREE.Mesh(rf, new THREE.MeshLambertMaterial({ map: tiles, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2 + 0.6;
      for (const [x0, x1, z] of [[WX0 - 0.3, CX0, GZ], [CX1, GX1 + 0.3, GZ], [CX0 - 0.1, CX1 + 0.1, GZ]]) { const r = m.clone(); r.geometry = new THREE.PlaneGeometry(x1 - x0, 4.2); { const u = r.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * (x1 - x0) / (GX1 - B.x0 + 0.6)); }      /* (the tiles their own size: the whole roof's 16 across squeezed into each short piece) */ r.position.set((x0 + x1) / 2, H + 3.9 + 1.2, z - 1.6); scene.add(r); } }
    if (late()) await breath(); k.box(1.9, 0.08, 0.94, (2.93 + 4.63) / 2, 2.55, GZ + 0.58, 0x1a1a1a); for (const sd of [-1, 1]) k.box(0.05, 0.05, 1.0, (2.93 + 4.63) / 2 + sd * 0.9, 2.45, GZ + 0.55, 0x1a1a1a, { rot: [0.5, 0, 0] });   // a canopy over the door
    k.lamp(2.6, 2.3, GZ + 0.2, 0xfff0d0, 0.06); k.lamp(5.0, 2.3, GZ + 0.2, 0xfff0d0, 0.06);
    await k.putAway(KIND);      // (nothing moves what's been made so far again: put away small, crate.js)
    // (everything from here on is laid out the other way round, then mirrored so the river is on the right as you walk out)
    const mark = { p: k.parts.length, c: k.colliders.length, b: k.blockers.length, s: k.spawns.length, l: (k.lights || []).length, o: scene.children.length, r: (k.boxRec || []).length,
      fo: (k.foliage || []).length, lamps: new Map([...(k.lamps || new Map())].map(([c, l]) => [c, l.length])), halos: k.halos ? k.halos.list.length : 0, pools: k.pools ? k.pools.list.length : 0, cd: leafCards(k).length, inst: new Map([...(k.inst || new Map())].map(([key, v]) => [key, v.list.length])) };
    // ---- the deck along the back of the pub, its railing, picnic benches and the colourful cube seats
    flr(GX0, GZ, GX1, 19.4 + DW, DECK, 0.6);
    // the railings (2.31.187): a handrail with a rounded top, a bottom rail, square balusters between them, posts with a
    // chamfered cap and a ball about 1.8m apart and one at each end, inset so its face is the run's end; where a run
    // starts or ends at a post another run already put there (a corner), it shares that post and its rails stop at its face
    const POSTS = [];
    const railPart = (alongX, a0, a1, c, h, y0) => { const W2 = (s) => alongX ? [s, c] : [c, s];
      const P = (g, col, gl, s, y, gr) => Pt(g, col, KW, gl, alongX ? s : c, y0 + y, alongX ? c : s, [0, alongX ? 0 : Math.PI / 2, 0], gr);
      const shared = (e, dir) => POSTS.find(([x, z]) => { const lat = alongX ? z - c : x - c, sp = (alongX ? x : z) - e; return Math.abs(lat) < 0.1 && sp * dir > -0.06 && sp * dir < 0.25; });
      let r0 = a0, r1 = a1; const posts = [];
      for (const [e, dir] of [[a0, 1], [a1, -1]]) { const n = shared(e, dir); if (n) { const sn = alongX ? n[0] : n[1]; if (dir > 0) r0 = sn + 0.05; else r1 = sn - 0.05; } else posts.push(e + dir * 0.05); }
      const inner = a1 - a0 - 0.1, nn = Math.max(1, Math.round(inner / 1.8)); for (let i = 1; i < nn; i++) posts.push(a0 + 0.05 + inner * i / nn);
      const L = r1 - r0, m = (r0 + r1) / 2;
      P(bev(L, 0.06, 0.09, 0.022, 2), FENCE, 0.4, m, h - 0.03, XA); P(bev(L, 0.05, 0.065, 0.008), FENCE, 0.35, m, 0.15, XA);   // the rails
      for (let s = r0 + 0.06; s <= r1 - 0.03; s += 0.12) if (!posts.some(p => Math.abs(p - s) < 0.075)) P(bev(0.045, h - 0.2, 0.024, 0.006), FENCE, 0.35, s, (h + 0.115) / 2, YA);   // balusters
      for (const s of posts) { POSTS.push(W2(s)); P(bev(0.1, h + 0.04 + y0, 0.1, 0.01), DKW, 0.35, s, (h + 0.04 + y0) / 2 - y0, YA);   // posts (down to the ground)...
        P(lathe([[0, 0], [0.072, 0], [0.072, 0.02], [0.03, 0.05], [0, 0.052]], 4).rotateY(Math.PI / 4), DKW, 0.4, s, h + 0.04, YA);   // ...a chamfered cap
        P(new THREE.SphereGeometry(0.035, 10, 8), DKW, 0.45, s, h + 0.115, YA); } };
    const railX = (x0, x1, z, h = 1.0) => { railPart(true, x0, x1, z, h, 0); blk(x0, z - 0.06, x1, z + 0.06, h); };
    const railZ = (x, z0, z1, h = 1.0, y0 = 0) => { railPart(false, z0, z1, x, h, y0); blk(x - 0.06, z0, x + 0.06, z1, h + y0); };
    if (late()) await breath(); railX(GX0, -6.4, 19.4); railX(-4.8, 5.4, 19.4); railX(7.0, GX1, 19.4); railZ(GX0, GZ + 0.11, 19.28);
    // picnic bench: top of five planks, two seats, A-frame legs, cross braces (local x along the table)
    // (the parasols: Thatchers Gold, as in a real pub's garden (real brands: the owner's call): gold, an apple with its leaf and stalk, the name up each panel)
    if (late()) await breath(); const UMB = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#e8b923'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 4, h);
      const ay = h * 0.34; g.fillStyle = '#9a1a22'; g.beginPath(); g.arc(w / 2 - 8, ay, 16, 0, 6.3); g.arc(w / 2 + 8, ay, 16, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(w / 2 - 12, ay - 6, 4, 7, 0.5, 0, 6.3); g.fill();
      g.strokeStyle = '#4a2a10'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, ay - 12); g.quadraticCurveTo(w / 2 + 1, ay - 20, w / 2 + 4, ay - 25); g.stroke();
      g.fillStyle = '#2e6a1a'; g.beginPath(); g.ellipse(w / 2 + 11, ay - 22, 9, 4, -0.5, 0, 6.3); g.fill();
      g.fillStyle = '#1a1208'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h * 0.73); g.rotate(-Math.PI / 2);
      for (const [t, y, f0] of [['THATCHERS', -4, 26], ['GOLD', 24, 22]]) { let f = f0; do { g.font = `900 ${f}px Georgia, serif`; f--; } while (g.measureText(t).width > h * 0.48 && f > 9); g.fillText(t, 0, y); }
      g.restore(); });
    UMB.wrapS = THREE.RepeatWrapping; const umbM = new THREE.MeshLambertMaterial({ map: UMB, side: THREE.DoubleSide });      // (two-sided: the canopy is seen from under it)
    umbM.userData.sway = 0.1;      // (weather.js: parasols flap in the wind)
    const poleM = new THREE.MeshLambertMaterial({ color: 0xd8d8d8 });
    const closedG = mergeGeometries([new THREE.LatheGeometry([[0.002, 0], [0.05, 0.05], [0.13, 0.35], [0.11, 0.9], [0.05, 1.15], [0.02, 1.25], [0, 1.25]].map(([a, b]) => new THREE.Vector2(a, b)), 10),
      new THREE.TorusGeometry(0.124, 0.009, 5, 16).rotateX(Math.PI / 2).translate(0, 0.62, 0),      // a furled one's tie strap, its finial, the rib tips at the bottom
      new THREE.LatheGeometry([[0, 0], [0.03, 0], [0.03, 0.02], [0.015, 0.04], [0.022, 0.07], [0, 0.1]].map(([a, b]) => new THREE.Vector2(a, b)), 10).translate(0, 1.24, 0),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => new THREE.CylinderGeometry(0.007, 0.005, 0.04, 5).translate(0.06, 0.06, 0).rotateY(i * Math.PI / 4))]);
    { const uv = closedG.attributes.uv, n0 = 11 * 7; for (let j = n0; j < uv.count; j++) uv.setXY(j, 0.1, 0.52); }
    // the open canopy: eight panels that sag between the ribs, a scalloped valance round the edge, a finial on top
    const openG = (() => { const c = new THREE.ConeGeometry(1.25, 0.42, 32, 4, true); c.translate(0, 0.21, 0); const P = c.attributes.position;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), th = Math.atan2(z, x), sag = Math.sin(th * 4) ** 2; P.setY(i, P.getY(i) - 0.05 * (r / 1.25) * sag); }
      c.computeVertexNormals(); { const u = c.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 8); }      // (the cloth's picture once on each of the eight panels: once round the whole canopy it was stretched eightfold)
      const v = new THREE.CylinderGeometry(1.25, 1.25, 0.12, 32, 1, true); const V = v.attributes.position;
      for (let i = 0; i < V.count; i++) { const th = Math.atan2(V.getZ(i), V.getX(i)); if (V.getY(i) < 0) V.setY(i, V.getY(i) + 0.05 * Math.abs(Math.sin(th * 16))); } v.translate(0, -0.06, 0); v.computeVertexNormals(); { const u = v.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 8, u.getY(i) * 0.06); }      // (a strip off the bottom of it, panel by panel)
      const f = new THREE.LatheGeometry([[0.0, 0], [0.04, 0.0], [0.04, 0.03], [0.02, 0.05], [0.03, 0.09], [0.0, 0.12]].map(([a, b]) => new THREE.Vector2(a, b)), 12); f.translate(0, 0.41, 0);
      const hub = new THREE.CylinderGeometry(0.06, 0.04, 0.08, 12), run = new THREE.CylinderGeometry(0.03, 0.04, 0.1, 10).translate(0, -0.2, 0);   // the top hub, the runner below it
      const ribs = [];      // the ribs under the canopy, the stretchers up to them from the runner, the tips (2.31.192)
      for (let i = 0; i < 8; i++) { const th = i * Math.PI / 4;
        ribs.push(new THREE.CylinderGeometry(0.006, 0.006, 1.25, 5).rotateZ(-1.879).translate(0.625, 0.198, 0).rotateY(-th));
        ribs.push(new THREE.CylinderGeometry(0.005, 0.005, 0.7, 5).rotateZ(-0.952).translate(0.315, 0.003, 0).rotateY(-th));
        ribs.push(new THREE.CylinderGeometry(0.009, 0.006, 0.03, 6).translate(1.235, -0.012, 0).rotateY(-th)); }
      for (const g of [f, hub, run, ...ribs]) { const uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, 0.1, 0.52); }   // (the plain colour of the cloth)
      return mergeGeometries([c, v, f, hub, run, ...ribs]); })();
    // the pole: tapered, the crank just above the table (below a furled canopy); an open one's runner and top hub are
    // part of its canopy
    const poleG = mergeGeometries([[new THREE.CylinderGeometry(0.019, 0.023, 2.36, 10), 1.18], [new THREE.CylinderGeometry(0.035, 0.035, 0.08, 10), 1.0],
      [new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6).rotateZ(Math.PI / 2).translate(0.06, 0, 0), 1.0]].map(([g, y]) => g.translate(0, y, 0)));
    const MM = new THREE.Matrix4(), QQ = new THREE.Quaternion(), V3 = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
    const parasol = (x, z, y0, open) => { MM.compose(V3.set(x, y0, z), QQ.identity(), S1); k.instance(poleG, poleM, MM.clone());
      if (open) { MM.compose(V3.set(x, y0 + 2.05, z), QQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 8), S1); k.instance(openG, umbM, MM.clone()); k.halo(x, y0 + 1.9, z, 0.01, 0xffffff); }
      else { MM.compose(V3.set(x, y0 + 1.05, z), QQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (x * 7 + z * 3) % 6), S1); k.instance(closedG, umbM, MM.clone()); } };
    const WOODP = 0x5a3e2e, WOODL = 0x6e4a34;
    // weathered, stained timber: every plank a slightly different shade, rounded edges, gaps between the boards,
    // galvanised coach bolts at the joints, a little cracking/greying at the plank ends
    const TIMBER = [0x7a5638, 0x6e4c30, 0x83603e, 0x705034, 0x664628, 0x7e5a3a, 0x5e422a];
    let tn = 0; const tcol = () => TIMBER[(tn++ * 5 + 3) % TIMBER.length];
    const plank = (len, wd, th) => new RoundedBoxGeometry(len, th, wd, 1, Math.min(0.009, th / 2 - 0.001));
    const BOLT = 0x9aa0a4;
    const WOODS = new Set([...TIMBER, 0x5a3e28, 0x4a3424, 0x4a3020, WOODP, WOODL]);
    const put = (geo, c, ...a) => { const [kd, gl] = c === BOLT ? [KM, 0.6] : WOODS.has(c) ? [KW, 0.12] : guessKind(c, KNOWN); putS(geo, c, kd, gl, ...a); };   // (shadows the plain put in here)
    const bench = (x, z, ry, y0 = 0, umb = null) => {
      // the top: five boards with gaps, two cleats underneath
      for (let i = -2; i <= 2; i++) { const L = 1.8 + ((i * 7 + 9) % 3) * 0.008, c = tcol(); put(plank(L, 0.132, 0.044), c, x, z, ry, 0, 0.748 + y0, i * 0.145);
        for (const e of [-1, 1]) put(new THREE.BoxGeometry(0.012, 0.045, 0.13), 0x4a3424, x, z, ry, e * (L / 2 - 0.004), 0.748 + y0, i * 0.145); }   // end grain
      for (const lx of [-0.62, 0.62]) put(new THREE.BoxGeometry(0.045, 0.06, 0.74), 0x5a3e28, x, z, ry, lx, 0.697 + y0, 0);
      // the seats: two boards each side, on long bearers
      for (const s2 of [-1, 1]) for (const o of [-0.072, 0.072]) { const c = tcol(); put(plank(1.8, 0.132, 0.042), c, x, z, ry, 0, 0.452 + y0, s2 * 0.6 + o);
        for (const e of [-1, 1]) put(new THREE.BoxGeometry(0.012, 0.043, 0.128), 0x4a3424, x, z, ry, e * 0.896, 0.452 + y0, s2 * 0.6 + o); }
      // the A-frames: a seat bearer right across, two splayed legs crossing it, bolted through
      for (const lx of [-0.62, 0.62]) {
        put(new THREE.BoxGeometry(0.048, 0.085, 1.5), 0x5a3e28, x, z, ry, lx, 0.39 + y0, 0);
        for (const s2 of [-1, 1]) { put(new THREE.BoxGeometry(0.05, 0.86, 0.095), tcol(), x, z, ry, lx + (lx > 0 ? 0.05 : -0.05), 0.37 + y0, s2 * 0.25, s2 * 0.47);
          for (const [yy, zz] of [[0.39, s2 * 0.25], [0.7, s2 * 0.1]]) put(CYL(0.014, 0.014, 0.012, 8), BOLT, x, z, ry, lx + (lx > 0 ? 0.081 : -0.081), yy + y0, zz, 0, Math.PI / 2); }
        put(CYL(0.014, 0.014, 0.012, 8), BOLT, x, z, ry, lx + (lx > 0 ? 0.031 : -0.031), 0.39 + y0, 0.62, 0, Math.PI / 2); put(CYL(0.014, 0.014, 0.012, 8), BOLT, x, z, ry, lx + (lx > 0 ? 0.031 : -0.031), 0.39 + y0, -0.62, 0, Math.PI / 2);
      }
      // a stretcher between the frames and two diagonal braces up to the top
      put(new THREE.BoxGeometry(1.24, 0.07, 0.05), 0x5a3e28, x, z, ry, 0, 0.313 + y0, 0);
      for (const sx of [-1, 1]) put(new THREE.BoxGeometry(0.62, 0.05, 0.045), 0x5a3e28, x, z, ry, sx * 0.3, 0.5 + y0, 0, 0, sx * 0.62);
      // what's on it: sometimes a tin ashtray, a half-drunk pint, a condiment caddy
      const r = ((x * 13 + z * 7) % 1 + 1) % 1;
      if (r < 0.35) { put(CYL(0.055, 0.045, 0.03, 12), 0x9aa0a6, x, z, ry, 0.35, 0.785 + y0, 0.1); put(CYL(0.006, 0.006, 0.05, 6), 0xf0e8d8, x, z, ry, 0.36, 0.8 + y0, 0.12, 0, 1.4); }
      if (r > 0.25 && r < 0.7) { put(CYL(0.04, 0.032, 0.15, 12), 0xd8eef2, x, z, ry, -0.3, 0.845 + y0, -0.12); put(CYL(0.037, 0.031, 0.08, 12), 0xc87a1a, x, z, ry, -0.3, 0.812 + y0, -0.12); put(CYL(0.038, 0.038, 0.02, 12), 0xf4ecd8, x, z, ry, -0.3, 0.86 + y0, -0.12); }
      if (r > 0.6) { put(new THREE.BoxGeometry(0.16, 0.07, 0.1), 0x2a2a2a, x, z, ry, 0.0, 0.805 + y0, 0.0); for (const [dx, c] of [[-0.05, 0xc8202a], [0, 0xf4c020], [0.05, 0x6a3a1a]]) put(CYL(0.018, 0.02, 0.13, 8), c, x, z, ry, dx, 0.875 + y0, 0.0); }
      const c = Math.abs(Math.cos(ry)), sx = c > 0.5 ? 0.95 : 0.8, sz = c > 0.5 ? 0.8 : 0.95;
      k.colliders.push({ min: new THREE.Vector3(x - (c > 0.5 ? 0.9 : 0.36), 0.72 + y0, z - (c > 0.5 ? 0.36 : 0.9)), max: new THREE.Vector3(x + (c > 0.5 ? 0.9 : 0.36), 0.77 + y0, z + (c > 0.5 ? 0.36 : 0.9)) });      // (its far edge had the long and short sides swapped: half the top took no food, or food sat on thin air past it)
      blk(x - sx, z - sz, x + sx, z + sz, 0.77 + y0); k.spawns.push(new THREE.Vector3(x + (c > 0.5 ? 0.3 : 0.05), 0.85 + y0, z + (c > 0.5 ? 0.05 : 0.3)), new THREE.Vector3(x - (c > 0.5 ? 0.45 : 0.0), 0.85 + y0, z - (c > 0.5 ? 0.0 : 0.45)));
      if (umb !== null) parasol(x, z, y0, umb);
    };
    // a round picnic table: a planked top cut to a circle, a ring of four curved two-board seats, a cross frame
    const arcSeat = (r0, r1, a0, a1, th) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r1, a0, a1, false); sh.absarc(0, 0, r0, a1, a0, true); const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 10 }); g.rotateX(Math.PI / 2); return g; };
    const roundT = (x, z, y0 = 0, umb = null) => {
      const RT = 0.62;
      for (let i = -4; i <= 4; i++) { const zz = i * 0.138; if (Math.abs(zz) > RT - 0.04) continue; const L = 2 * Math.sqrt(RT * RT - zz * zz); put(plank(L, 0.128, 0.042), tcol(), x, z, 0.3, 0, 0.75 + y0, zz); }
      for (const a of [0.3, 0.3 + Math.PI / 2]) put(new THREE.BoxGeometry(1.1, 0.05, 0.05), 0x5a3e28, x, z, a, 0, 0.705 + y0, 0);
      for (let i = 0; i < 4; i++) { const a0 = i * Math.PI / 2 + 0.25, a1 = a0 + Math.PI / 2 - 0.5;
        for (const [r0, r1] of [[0.86, 0.99], [1.005, 1.135]]) put(arcSeat(r0, r1, a0, a1, 0.038), tcol(), x, z, 0, 0, 0.47 + y0, 0);
        const am = (a0 + a1) / 2; put(new THREE.BoxGeometry(1.2, 0.07, 0.05), 0x5a3e28, x, z, -am, 0.55, 0.4 + y0, 0);              // the arm out to each seat
        put(new THREE.BoxGeometry(0.06, 0.42, 0.06), 0x4a3020, x, z, -am, 1.0, 0.21 + y0, 0); put(CYL(0.014, 0.014, 0.012, 8), BOLT, x, z, -am, 1.0, 0.4 + y0, 0.035, Math.PI / 2); }
      put(CYL(0.06, 0.06, 0.72, 10), 0x4a3020, x, z, 0, 0, 0.36 + y0, 0); for (const a of [0.3, 0.3 + Math.PI / 2]) put(new THREE.BoxGeometry(1.4, 0.06, 0.08), 0x4a3020, x, z, a, 0, 0.03 + y0, 0);
      for (let i = 0; i < 4; i++) put(new THREE.BoxGeometry(0.5, 0.05, 0.045), 0x5a3e28, x, z, i * Math.PI / 2 + 0.3, 0.2, 0.5 + y0, 0, 0, 0.75);
      k.colliders.push({ min: new THREE.Vector3(x - 0.42, 0.72 + y0, z - 0.42), max: new THREE.Vector3(x + 0.42, 0.77 + y0, z + 0.42) }); blk(x - 1.0, z - 1.0, x + 1.0, z + 1.0, 0.77 + y0); k.spawns.push(new THREE.Vector3(x + 0.25, 0.85 + y0, z), new THREE.Vector3(x - 0.22, 0.85 + y0, z + 0.15));      // (the landing box: a square inside the round top, so no food sits on thin air past its edge)
      if (umb !== null) parasol(x, z, y0, umb);
    };
    // a barrel table: twenty oak staves with a hair of a gap between them (each its own shade), four iron hoops riding the
    // bulge with rivets, and a thick round top with a rounded edge on it
    const BRL = [[0.26, 0], [0.31, 0.25], [0.32, 0.45], [0.31, 0.65], [0.26, 0.9]], brR = (y) => { for (let i = 1; i < BRL.length; i++) if (y <= BRL[i][1]) { const [r0, y0] = BRL[i - 1], [r1, y1] = BRL[i], t = (y - y0) / (y1 - y0); return r0 + (r1 - r0) * t; } return 0.26; };
    const barrel = (x, z) => { const prof = []; for (let i = 0; i <= 12; i++) { const y = i / 12 * 0.9; prof.push(new THREE.Vector2(brR(y), y)); }
      for (let st = 0; st < 20; st++) { const g = sealSolid(new THREE.LatheGeometry(prof, 2, st / 20 * Math.PI * 2, Math.PI * 2 / 20 - 0.012)); Pt(g, [0x6a4024, 0x60391f, 0x734628, 0x66402a][st % 4], KW, 0.2, x, 0, z, [0, 0, 0], YA); }
      Pt(new THREE.CircleGeometry(0.25, 20).rotateX(-Math.PI / 2), 0x3a2414, KW, 0.1, x, 0.02, z);
      for (const y of [0.1, 0.32, 0.58, 0.8]) { const r = brR(y) + 0.003; Pt(lathe([[r, -0.018], [r + 0.004, -0.014], [r + 0.004, 0.014], [r, 0.018]], 24), 0x2a2a2a, KM, 0.35, x, y, z);
        for (let i = 0; i < 6; i++) { const a2 = i / 6 * Math.PI * 2 + y * 3; Pt(new THREE.SphereGeometry(0.006, 6, 4), 0x3a3a3a, KM, 0.5, x + Math.cos(a2) * (r + 0.004), y, z + Math.sin(a2) * (r + 0.004)); } }
      Pt(lathe([[0, 0], [0.34, 0], [0.355, 0.006], [0.36, 0.02], [0.355, 0.034], [0.34, 0.04], [0, 0.04]], 32), 0x5a3a20, KW, 0.4, x, 0.9, z, [0, 0, 0], XA);
      k.colliders.push({ min: new THREE.Vector3(x - 0.25, 0.88, z - 0.25), max: new THREE.Vector3(x + 0.25, 0.94, z + 0.25) }); blk(x - 0.33, z - 0.33, x + 0.33, z + 0.33, 0.94); k.spawns.push(new THREE.Vector3(x, 1.0, z)); };
    if (late()) await breath(); const HEDGE = hedgeTex(), hedge = (x0, z0, x1, z1, h = 1.3) => leafyHedge(k, x0, z0, x1, z1, h, { step: 0.26, r: 0.17, core: 0x467438, clean: true, coreTex: HEDGE });   // (fewer, bigger, evener cards: a clipped hedge, not noise)
    // a low trellis under the hedges (2.31.192): posts with pyramid caps about 1.8m apart, a capping rail, a bottom rail,
    // and diamond laths both ways between them in two layers, each lath cut off square at the rails and the posts
    const lattice = (x0, x1, z) => { const yb = 0.08, yt = 0.52, nn = Math.max(1, Math.round((x1 - x0) / 1.8)), ps = [];
      for (let i = 0; i <= nn; i++) ps.push(x0 + 0.035 + (x1 - x0 - 0.07) * i / nn);
      for (const x of ps) { Pt(bev(0.07, 0.6, 0.07, 0.008), DKW, KW, 0.35, x, 0.3, z, [0, 0, 0], YA); Pt(lathe([[0, 0], [0.05, 0], [0.05, 0.012], [0, 0.045]], 4).rotateY(Math.PI / 4), DKW, KW, 0.4, x, 0.6, z, [0, 0, 0], YA); }
      for (let i = 0; i < nn; i++) { const a = ps[i] + 0.035, b = ps[i + 1] - 0.035, L = b - a, m = (a + b) / 2;
        Pt(bev(L, 0.035, 0.06, 0.01), FENCE, KW, 0.4, m, yt + 0.0175, z, [0, 0, 0], XA); Pt(bev(L, 0.04, 0.045, 0.006), FENCE, KW, 0.35, m, yb - 0.02, z, [0, 0, 0], XA);   // capping and bottom rails
        for (const sd of [1, -1]) for (let t = a - (yt - yb); t < b; t += 0.15) {      // the laths: the line x = t + (y - yb) (or t + (yt - y)), clipped to the panel
          const y0 = sd > 0 ? Math.max(yb, yb + a - t) : Math.max(yb, t + yt - b), y1 = sd > 0 ? Math.min(yt, yb + b - t) : Math.min(yt, t + yt - a); if (y1 - y0 < 0.03) continue;
          const ym = (y0 + y1) / 2, xm = sd > 0 ? t + (ym - yb) : t + (yt - ym);
          Pt(new THREE.BoxGeometry((y1 - y0) * Math.SQRT2, 0.028, 0.008), 0x4a3a30, KW, 0.3, xm, ym, z + sd * 0.006, [0, 0, sd * Math.PI / 4], XA); } } };
    // a black cast-iron lamp post: a fluted base, a tapering column with collars, a scrolled crossarm and two lanterns
    // (cap, finial, glass, a base the bulb sits in)
    const lampPost = (x, z, y0 = 0) => { const LP = (g, gl, px, py, pz, rot) => Pt(g, 0x111111, KM, gl, px, py + y0, pz, rot);
      LP(lathe([[0.13, 0], [0.13, 0.04], [0.11, 0.06], [0.1, 0.3], [0.085, 0.34], [0.07, 0.4], [0.075, 0.42], [0.06, 0.45]], 16), 0.45, x, 0, z);
      for (let i = 0; i < 8; i++) { const a2 = i / 8 * Math.PI * 2; LP(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 5), 0.45, x + Math.cos(a2) * 0.1, 0.18, z + Math.sin(a2) * 0.1); }   // flutes
      LP(lathe([[0.055, 0], [0.04, 2.1], [0.05, 2.12], [0.05, 2.15], [0.035, 2.17], [0.035, 2.5], [0.05, 2.52], [0.05, 2.56], [0.03, 2.6], [0.03, 2.66], [0.0, 2.72]], 12), 0.5, x, 0.42, z);
      LP(lathe([[0.065, 0], [0.065, 0.025], [0.045, 0.04]], 12), 0.5, x, 1.2, z);
      LP(bev(0.82, 0.03, 0.03, 0.01), 0.5, x, 2.55, z);
      for (const sd of [-1, 1]) { const cv = new THREE.CubicBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(sd * 0.12, -0.2, 0), new THREE.Vector3(sd * 0.3, -0.12, 0), new THREE.Vector3(sd * 0.28, 0, 0));
        LP(new THREE.TubeGeometry(cv, 12, 0.009, 5), 0.5, x, 2.55, z);                                    // the scroll under the arm
        const lx = x + sd * 0.38;
        LP(lathe([[0.02, 0], [0.11, 0.0], [0.112, 0.012], [0.06, 0.06], [0.02, 0.1], [0.012, 0.14], [0, 0.15]], 12), 0.5, lx, 2.4, z);   // the cap up to the arm
        Pt(lathe([[0.05, 0], [0.085, 0.05], [0.095, 0.12], [0.1, 0.14]], 12), 0xfff4d8, KG, 0.9, lx, 2.26 + y0, z);   // the glass, lit
        LP(lathe([[0.0, 0], [0.03, 0.0], [0.05, 0.02], [0.055, 0.04], [0.05, 0.05]], 12), 0.5, lx, 2.22, z);
        for (let i = 0; i < 4; i++) { const a2 = i / 4 * Math.PI * 2 + Math.PI / 4; LP(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 4), 0.5, lx + Math.cos(a2) * 0.092, 2.33, z + Math.sin(a2) * 0.092); }   // the frame
        k.lamp(lx, 2.36 + y0, z, 0xfff0d0, 0.05); }
      blk(x - 0.08, z - 0.08, x + 0.08, z + 0.08, 2.7); };
    // (these straddle the line the garden is widened at, z 19.3: they stay where they are, whole; without keepZ the
    // far end of each, its legs and end grain, was moved 1m away from the rest: tests/mapaudit)
    const keepZ = (f) => { const m0 = k.parts.length, s0 = k.spawns.length; f(); for (let i = m0; i < k.parts.length; i++) k.parts[i].userData.keepZ = true; for (let i = s0; i < k.spawns.length; i++) k.spawns[i].keepZ = true; };      // (its food spots too: one was moved off the round table into thin air by the railing)
    if (late()) await breath(); keepZ(() => { for (const x of [-8.6, -3.6, -1.6, 0.4, 2.4, 4.4]) bench(x, 18.75, Math.PI / 2, 0, x === 0.4 ? true : false); });   // (and room to get by behind them, along the rail: the stream's Imposter job is fished from there; at 18.95 the gap was too tight to stand in)   // longways, out from the building: a clear walkway in front of them (none in front of the door)
    for (const [x, c] of []) { R(x - 0.3, 19.68, x + 0.3, 20.28, 0.42, 0.21, c, { collide: true, block: true }); R(x - 0.3, 19.68, x + 0.3, 20.28, 0.05, 0.445, 0xffffff); }
    if (late()) await breath(); { const px = 8.85, pz = 19.3; keepZ(() => roundT(px, pz)); const pm = new THREE.MeshLambertMaterial({ color: 0xc8189a, side: THREE.DoubleSide }); MM.compose(V3.set(px, 2.05, pz), QQ.identity(), S1); k.instance(openG, pm, MM.clone()); MM.compose(V3.set(px, 0, pz), QQ.identity(), S1); k.instance(poleG, poleM, MM.clone()); }
    if (late()) await breath(); lampPost(7.4, 19.0);
    // ---- the stream: slate chippings, sleeper edges, bright green water, mooring posts, reeds; the bridge over it
    flr(GX0, 19.4, GX1, 20.02, SLATE, 0.6, 0.003); flr(GX0, 21.98, GX1, 22.9, SLATE, 0.6, 0.003);   // slate chippings either side of the water
    for (const z of [19.95, 22.05]) R(GX0, z - 0.06, GX1 + 7, z + 0.06, 0.25, -0.12, 0x3a3a34);   // the stream's sides
    { const wt = canvasTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5ab83a'); gr.addColorStop(1, '#3a9a2a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '200,240,140' : '30,90,20'},0.25)`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 2, 0, 0, 7); g.fill(); } }); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(10, 1);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(GX1 - GX0 + 7, 1.7), waterMaterial({ deep: 0x16300e, shallow: 0x4e8028, flow: 0.22, scale: 2.1, ripple: 2.6, sky: 1.35 })); m.rotation.x = -Math.PI / 2; m.position.set((GX0 + GX1 + 7) / 2, -0.12, 21.0); scene.add(m); }
    for (const z of [20.12, 21.88]) { R(GX0, z - 0.1, GX1 + 7, z + 0.1, 0.22, -0.02, 0x3a2a20); for (let x = GX0 + 0.5; x < GX1 + 7; x += 1.6) if (!BRIDGES.some(b => x > b - 0.1 && x < b + 1.7)) k.cyl(0.07, 0.08, 0.5, x, 0.1, z + (z < 21 ? -0.05 : 0.05), 0x1a1a1a, 8); }
    blk(GX0, 19.5, -6.4, 22.8, 1.0); blk(-4.8, 19.5, 5.4, 22.8, 1.0); blk(7.0, 19.5, GX1, 22.8, 1.0);
    for (let i = 0; i < 18; i++) { const x = GX0 + 0.6 + i * 1.15 + ((i * 7) % 3) * 0.2, z = i % 2 ? 20.25 : 21.75; if (BRIDGES.some(b => x > b - 0.4 && x < b + 2.0)) continue; for (let j = 0; j < 7; j++) k.box(0.02, 0.6 + ((i + j) % 3) * 0.2, 0.05, x + (j - 3) * 0.04, 0.3, z, 0x6a9a3a, { rot: [((j * 3) % 5 - 2) * 0.1, j, ((j * 7) % 5 - 2) * 0.12] }); }
    // the bridge: a timber deck arching over the water, railings either side, a low lattice gate post at each end
    // (2.31.192) boards across the arch on three stringers, two piles a side on a cross bearer in the water, and a railing
    // each side: posts with chamfered caps and balls, a rounded handrail, a bottom rail, square balusters between them
    for (const bx0 of BRIDGES) { if (late()) await breath(); const bx1 = bx0 + 1.6, bz0 = 19.4, bz1 = 22.9, N = 14, D = (bz1 - bz0) / N, bm = (bx0 + bx1) / 2, Y = (z) => 0.2 * Math.sin(Math.PI * (z - bz0) / (bz1 - bz0));
      const seg = (za, zb, f) => { const ya = Y(za), yb = Y(zb); f((za + zb) / 2, (ya + yb) / 2, Math.hypot(zb - za, yb - ya), Math.atan2(yb - ya, zb - za), ya, yb); };
      for (let i = 0; i < N; i++) seg(bz0 + i * D, bz0 + (i + 1) * D, (z, y, L, an) => {
        Pt(bev(bx1 - bx0, 0.045, L - 0.016, 0.008), [0x5a4636, 0x4e3e30, 0x564232][i % 3], KW, 0.3, bm, y + 0.0075, z, [-an, 0, 0], XA);   // the boards
        for (const x of [bx0 + 0.15, bm, bx1 - 0.15]) Pt(bev(0.08, 0.16, L + 0.003, 0.006), DKW, KW, 0.3, x, y - 0.095, z, [-an, 0, 0], ZA); });   // the stringers
      for (const z of [20.35, 21.65]) { const yb = Y(z) - 0.175; Pt(bev(1.5, 0.1, 0.12, 0.008), DKW, KW, 0.3, bm, yb - 0.05, z, [0, 0, 0], XA);   // the bearer, its piles
        for (const x of [bx0 + 0.2, bx1 - 0.2]) Pt(bev(0.12, yb - 0.1 + 0.5, 0.12, 0.01), 0x2a2018, KW, 0.3, x, (yb - 0.1 - 0.5) / 2, z, [0, 0, 0], YA); }
      for (const x of [bx0 + 0.05, bx1 - 0.05]) { const posts = [];
        for (let i = 0; i <= N; i += 2) posts.push(Math.min(bz1 - 0.05, Math.max(bz0 + 0.05, bz0 + i * D)));
        for (const z of posts) { if (late()) await breath(); const y = Y(z) + 0.03; Pt(bev(0.08, 1.02, 0.08, 0.008), DKW, KW, 0.35, x, y + 0.51, z, [0, 0, 0], YA);
          Pt(lathe([[0, 0], [0.06, 0], [0.06, 0.016], [0.025, 0.042], [0, 0.044]], 4).rotateY(Math.PI / 4), DKW, KW, 0.4, x, y + 1.02, z, [0, 0, 0], YA); Pt(new THREE.SphereGeometry(0.03, 10, 8), DKW, KW, 0.45, x, y + 1.09, z); }
        for (let i = 0; i < N; i++) { if (late()) await breath(); const za = bz0 + i * D, zb = za + D;      // the rails stop at the posts' faces (a post every other board)
          seg(i % 2 ? za : Math.max(za, bz0 + 0.05) + 0.04, i % 2 ? Math.min(zb, bz1 - 0.05) - 0.04 : zb, (z, y, L, an) => {
            Pt(bev(0.065, 0.05, L, 0.02, 2), FENCE, KW, 0.4, x, y + 0.03 + 0.98, z, [-an, 0, 0], ZA); Pt(bev(0.05, 0.045, L, 0.008), FENCE, KW, 0.35, x, y + 0.03 + 0.15, z, [-an, 0, 0], ZA); });   // handrail, bottom rail
          for (const f of [0.25, 0.75]) { const zz = za + f * D, yy = Y(za) + (Y(zb) - Y(za)) * f + 0.03;
            Pt(new THREE.BoxGeometry(0.03, 0.785, 0.03), FENCE, KW, 0.35, x, yy + 0.1725 + 0.3925, zz); } }
        blk(x - 0.05, bz0, x + 0.05, bz1, 1.1); }
      k.colliders.push({ min: new THREE.Vector3(bx0, -0.2, bz0), max: new THREE.Vector3(bx1, 0.2, bz1) });
    }
    // ---- the garden's near side: lattice under hedges, a gap for the bridge
    if (late()) await breath(); lattice(GX0 + 0.06, -6.5, 23.0); lattice(-4.7, 5.3, 23.0); lattice(7.0, 7.3, 23.0); hedge(GX0, 23.0, -6.5, 23.7, 1.25); hedge(-4.7, 23.0, 5.3, 23.7, 1.25); hedge(7.1, 23.0, 7.6, 23.7, 1.25);
    // ---- the patio: block paving, rows of picnic benches, the outdoor bar in the middle
    if (late()) await breath(); flr(GX0, 22.9, 7.6, GZ1, PAVE, 0.9, 0.005); flr(7.6, GZ1 - 2, GX1, GZ1, PAVE, 0.9, 0.005);      // (and on past the end of the raised deck, out to the back fence: no floor there showed the low land 33cm down)
    if (late()) await breath(); railZ(GX0, 22.9, GZ1); hedge(GX0 + 0.08, 27.0, GX0 + 0.8, GZ1 - 0.1, 1.6);
    // the smoking shelter on the left (2.31.192): a timber frame (posts, beams, sloping side rails, a purlin), shiplap boarding
    // inside it on three sides, a corrugated roof falling to the front with a fascia, a box gutter and its downpipe; three
    // stools (turned seats, splayed legs, foot rings, backs), a poseur table with an ashtray, a steel cigarette bin on the
    // wall and a bulkhead light
    { const sx0 = GX0 + 0.1, sx1 = GX0 + 2.6, sz0 = 23.9, sz1 = 26.8, SL = Math.tan(0.08), yR = (x) => 2.42 - (x - sx0) * SL;   // the roof sheet's underside
      const POST = 0x2a2420, BOARD = [0x3a2e26, 0x342a22, 0x3e3228], STEEL = 0x9aa0a6, xb = sx0 + 0.05, xf = sx1 - 0.06, zm = (sz0 + sz1) / 2;   // (the front posts 1cm back: a bench end stops at them)
      if (late()) await breath(); for (const x of [xb, xf]) { for (const z of [sz0 + 0.05, sz1 - 0.05, ...(x === xb ? [zm] : [])]) { Pt(bev(0.1, yR(x) - 0.15, 0.1, 0.008), POST, KW, 0.3, x, (yR(x) - 0.15) / 2, z, [0, 0, 0], YA);
          Pt(bev(0.13, 0.006, 0.13, 0.002), 0x222222, KM, 0.5, x, 0.003, z); }      // the posts on steel shoes
        Pt(bev(0.1, 0.15, sz1 - sz0, 0.008), POST, KW, 0.3, x, yR(x) - 0.075, zm, [0, 0, 0], ZA); }   // the beams
      for (const z of [sz0 + 0.05, sz1 - 0.05]) Pt(bev(xf - xb - 0.1, 0.12, 0.08, 0.006), POST, KW, 0.3, (xb + xf) / 2, yR((xb + xf) / 2) - 0.06, z, [0, 0, -0.08], XA);   // the side rails, on the slope
      Pt(bev(0.06, 0.1, sz1 - sz0 - 0.18, 0.006), POST, KW, 0.3, (xb + xf) / 2, yR((xb + xf) / 2) - 0.05, zm, [0, 0, -0.08], ZA);   // the purlin
      { const W = sx1 - sx0 + 0.35, Dz = sz1 - sz0 + 0.3, g = new THREE.BoxGeometry(W, 0.004, Dz, 1, 1, 120), q = g.attributes.position;   // the corrugated sheet
        for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + 0.012 * Math.sin(q.getZ(i) * Math.PI * 2 / 0.076)); g.computeVertexNormals();
        const xc = sx0 - 0.15 + W / 2; Pt(g, 0x3a4248, KM, 0.45, xc, yR(xc) + 0.014, zm, [0, 0, -0.08], XA);
        const xe = sx0 - 0.15 + W - 0.02; Pt(bev(0.025, 0.16, Dz, 0.004), POST, KW, 0.3, xe, yR(xe) - 0.08, zm, [0, 0, 0], ZA);   // the fascia under its front edge
        const gx = xe + 0.0125 + 0.05, gy = yR(xe) - 0.12; Pt(bev(0.1, 0.01, Dz, 0.003), 0x1a1a1a, KP, 0.5, gx, gy, zm); for (const d of [-1, 1]) Pt(bev(0.008, 0.08, Dz, 0.003), 0x1a1a1a, KP, 0.5, gx + d * 0.046, gy + 0.045, zm);   // the gutter
        for (const d of [-1, 1]) Pt(bev(0.1, 0.08, 0.008, 0.003), 0x1a1a1a, KP, 0.5, gx, gy + 0.045, zm + d * (Dz / 2 - 0.004));
        Pt(new THREE.CylinderGeometry(0.035, 0.035, gy - 0.005 - 0.08, 10), 0x1a1a1a, KP, 0.5, gx, (gy - 0.005 + 0.08) / 2, zm + Dz / 2 - 0.1);   // the downpipe and its shoe
        Pt(lathe([[0.035, 0], [0.05, 0], [0.05, 0.02], [0.035, 0.08]], 10), 0x1a1a1a, KP, 0.5, gx, 0, zm + Dz / 2 - 0.1); }
      for (let i = 0; i < 14; i++) { const y = 0.12 + i * 0.145, c = BOARD[i % 3];      // shiplap boards on three sides, inside the frame
        Pt(bev(0.022, 0.15, sz1 - sz0 - 0.244, 0.004), c, KW, 0.3, sx0 + 0.111, y, zm, [0, 0, 0], ZA);
        for (const z of [sz0 + 0.111, sz1 - 0.111]) Pt(bev(sx1 - sx0 - 0.142, 0.15, 0.022, 0.004), c, KW, 0.3, (sx0 + 0.122 + sx1 - 0.02) / 2, y, z, [0, 0, 0], XA); }
      solid(sx0, sz0, sx0 + 0.13, sz1, 0, 2.3); solid(sx0, sz0, sx1, sz0 + 0.13, 0, 2.3); solid(sx0, sz1 - 0.13, sx1, sz1, 0, 2.3);
      for (const z of [24.6, 25.4, 26.1]) { const x = sx0 + 0.9;      // the stools
        Pt(lathe([[0, 0], [0.19, 0], [0.2, 0.01], [0.2, 0.035], [0.185, 0.05], [0, 0.055]], 18), 0x1e1e1e, KP, 0.35, x, 0.44, z);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) Pt(new THREE.CylinderGeometry(0.012, 0.014, 0.445, 8), STEEL, KM, 0.6, x + dx * 0.14, 0.22, z + dz * 0.14, [-dz * 0.09, 0, dx * 0.09]);
        Pt(new THREE.TorusGeometry(0.2, 0.008, 6, 24).rotateX(Math.PI / 2), STEEL, KM, 0.6, x, 0.2, z);
        for (const d of [-1, 1]) Pt(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6), STEEL, KM, 0.6, x - 0.165, 0.6, z + d * 0.08);
        Pt(bev(0.03, 0.2, 0.34, 0.01), 0x1e1e1e, KP, 0.35, x - 0.165, 0.81, z); blk(sx0 + 0.65, z - 0.22, sx0 + 1.15, z + 0.22, 0.6); }
      { const x = sx0 + 1.8, z = 25.3;      // the poseur table and its ashtray
        Pt(lathe([[0, 0], [0.2, 0], [0.2, 0.012], [0.06, 0.04], [0, 0.045]], 18), STEEL, KM, 0.55, x, 0, z); Pt(new THREE.CylinderGeometry(0.02, 0.02, 0.69, 10), STEEL, KM, 0.6, x, 0.385, z);
        Pt(lathe([[0, 0], [0.17, 0], [0.18, 0.008], [0.18, 0.022], [0.17, 0.03], [0, 0.03]], 20), 0x2a2a2a, KP, 0.4, x, 0.73, z);
        Pt(lathe([[0, 0], [0.05, 0], [0.056, 0.01], [0.06, 0.03], [0.052, 0.032], [0.046, 0.01], [0, 0.01]], 14), 0xb8c0c4, KG, 0.85, x, 0.76, z); blk(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 0.8); }
      { const bx = sx0 + 0.45, bz = sz0 + 0.122 + 0.06;      // the cigarette bin on the side wall: a steel box, its snuffer top, the slot
        Pt(bev(0.24, 0.42, 0.12, 0.012), 0x5a6066, KM, 0.6, bx, 1.15, bz); Pt(bev(0.22, 0.012, 0.1, 0.004), 0x2a2e32, KM, 0.5, bx, 1.366, bz); Pt(bev(0.16, 0.004, 0.02, 0.002), 0x111111, KP, 0.3, bx, 1.374, bz);
        for (let i = 0; i < 5; i++) Pt(bev(0.012, 0.004, 0.07, 0.001), 0x9aa0a6, KM, 0.6, bx - 0.08 + i * 0.04, 1.374, bz); }
      { const ly = 2.0, lx = sx0 + 0.122;      // the bulkhead light on the back wall
        if (late()) await breath(); Pt(bev(0.06, 0.14, 0.26, 0.02, 2), 0x1a1a1a, KP, 0.4, lx + 0.03, ly, zm); Pt(bev(0.012, 0.1, 0.22, 0.012, 2), 0xfff4d8, KG, 0.9, lx + 0.064, ly, zm); k.lamp(lx + 0.08, ly, zm, 0xfff0d0, 0.05); } }
    // benches in rows like the photo (umbrellas furled, a few open), barrels for standing
    // (the patio's furniture, from here to the planters, is kept as its own piece: the Boss Fight in the beer garden stacks
    // it all away for a clear arena, and puts it back after. See patioMark / room.patio below)
    const patioMark = { cd: leafCards(k).length, p: k.parts.length, c: k.colliders.length, b: k.blockers.length, s: k.spawns.length, inst: new Map([...(k.inst || new Map())].map(([key, v]) => [key, v.list.length])) };
    if (late()) await breath(); for (const x of [-3.4, -0.6, 2.2]) { if (late()) await breath(); bench(x, 24.8, 0, 0, x === -3.4 ? true : false); }
    if (late()) await breath(); for (const x of [-6.3, -3.6]) bench(x, 27.4, 0, 0, false);      // (the first clear of the smoking shelter)
    if (late()) await breath(); for (const z of [29.6, 32.4, 35.2]) { if (late()) await breath(); bench(-7.6, z, Math.PI / 2, 0, z === 32.4 ? false : null); }
    if (late()) await breath(); for (const [x, z, u] of [[4.6, 27.0, false], [4.6, 29.8, true], [4.6, 32.6, false], [4.6, 35.4, false]]) { if (late()) await breath(); bench(x, z, 0, 0, u); }
    if (late()) await breath(); for (const x of [-6.0, -3.0, 0.0, 3.0]) { if (late()) await breath(); roundT(x, 38.6, 0, x === 0 ? true : false); }
    if (late()) await breath(); barrel(-5.4, 30.9); barrel(2.6, 26.9); barrel(2.8, 37.0); barrel(-5.6, 35.6);
    // planters, full of flowers (2.31.187): a timber planter (corner posts with ball finials, boards on every side, a
    // capping rail, the soil), leafy plants and flowers on stems (a cup of petals, a seed head)
    const planter = (x, z) => { const PW = 0x5a3a20, PD = 0x4a2e18;
      for (const ex of [-1, 1]) for (const ez of [-1, 1]) { Pt(bev(0.08, 0.5, 0.08, 0.008), PD, KW, 0.3, x + ex * 0.41, 0.25, z + ez * 0.26, [0, 0, 0], YA);
        Pt(lathe([[0, 0], [0.025, 0], [0.018, 0.012], [0.032, 0.035], [0.02, 0.06], [0, 0.062]], 10), PD, KW, 0.35, x + ex * 0.41, 0.5, z + ez * 0.26); }
      for (let r = 0; r < 4; r++) { const y = 0.065 + r * 0.115;
        for (const ez of [-1, 1]) Pt(bev(0.76, 0.11, 0.03, 0.006), r % 2 ? PW : 0x62402a, KW, 0.3, x, y, z + ez * 0.285, [0, 0, 0], XA);
        for (const ex of [-1, 1]) Pt(bev(0.03, 0.11, 0.46, 0.006), r % 2 ? PW : 0x62402a, KW, 0.3, x + ex * 0.435, y, z, [0, 0, 0], ZA); }
      for (const ez of [-1, 1]) Pt(bev(0.92, 0.035, 0.07, 0.008), PD, KW, 0.35, x, 0.5, z + ez * 0.285, [0, 0, 0], XA);       // the capping
      for (const ex of [-1, 1]) Pt(bev(0.07, 0.035, 0.6, 0.008), PD, KW, 0.35, x + ex * 0.435, 0.5, z, [0, 0, 0], ZA);
      Pt(bev(0.84, 0.02, 0.54, 0.004), 0x3a2a1a, KS, 0.05, x, 0.46, z, [0, 0, 0], XA);                                          // the soil
      k.colliders.push({ min: new THREE.Vector3(x - 0.45, 0, z - 0.3), max: new THREE.Vector3(x + 0.45, 0.5, z + 0.3) }); blk(x - 0.45, z - 0.3, x + 0.45, z + 0.3, 0.5);
      for (const dx of [-0.25, 0.0, 0.25]) leafyBall(k, x + dx, 0.68, z, 0.24, { n: 26, r: 0.07 });
      for (let i = 0; i < 14; i++) { const fx = x - 0.38 + (i % 7) * 0.12, fz = z - 0.18 + Math.floor(i / 7) * 0.3, fy = 0.82 + (i % 3) * 0.05, col = [0xc8202a, 0xffd400, 0xf4f4f4, 0xe0508a][i % 4];
        Pt(new THREE.CylinderGeometry(0.004, 0.005, fy - 0.47, 4), 0x3a6a2a, KF, 0.1, fx, (fy + 0.47) / 2, fz);                // the stem
        Pt(lathe([[0, 0], [0.012, 0.004], [0.034, 0.016], [0.04, 0.026], [0.03, 0.022], [0.01, 0.012], [0, 0.012]], 10), col, KF, 0.25, fx, fy - 0.012, fz);   // the petals
        Pt(new THREE.SphereGeometry(0.011, 8, 6), i % 4 === 1 ? 0xc87a10 : 0xffd23a, KF, 0.2, fx, fy + 0.004, fz); } };
    if (late()) await breath(); for (const [x, z] of [[1.6, 26.9], [-4.6, 37.0]]) planter(x, z);
    if (late()) await breath(); patioMark.end = { cd: leafCards(k).length, p: k.parts.length, c: k.colliders.length, b: k.blockers.length, s: k.spawns.length, inst: new Map([...(k.inst || new Map())].map(([key, v]) => [key, v.list.length])) };
    // ---- the outdoor bar (2.31.187, the remodel): an octagon on a low boarded platform with a nosed edge; chamfered
    // posts on plinth blocks with capitals and knee braces up to a moulded ring beam; a balustrade either side of the
    // open front (handrail, bottom rail, square balusters, newels with ball caps); panelled counters (stiles, rails,
    // raised panels, a thick rounded top, a drip shelf inside), roller-shutter boxes over them, beer fonts; the back
    // counter in the middle with bottles on it; a shingle roof over it all
    // (its fonts' badges, real ones like the bar inside: put up after the garden is turned round, below, so they read the right way)
    const barFonts = [], GBRANDS = [['carling', 'thatchers', 'coors'], ['strongbow', 'madri', 'stella'], ['guinness', 'peroni', 'amstel']];
    const outdoorBar = () => { const gx = -1.2, gz = 31.4, RR = 3.2, top = 2.65, ang = (i) => i / 8 * Math.PI * 2 + Math.PI / 8;
      const OK1 = 0x7e5836, OK2 = 0x9a6a40, OK3 = 0xb8844e, OKD = 0x5a3e26, OKT = 0x6a4628;
      const W = (g, c, kd, gl, x, y, z, ry = 0, grain = XA) => k.parts.push(sp(g, c, kd, [x, y, z], [0, ry, 0], { gloss: gl, grain }));
      { const plat = new THREE.CylinderGeometry(RR + 0.25, RR + 0.3, 0.15, 8); plat.rotateY(Math.PI / 8); W(plat, 0x4a3a30, KW, 0.3, gx, 0.075, gz); }   // the platform
      for (let i = 0; i < 8; i++) { const a0 = ang(i), a1 = ang(i + 1), R2 = (RR + 0.25) * Math.cos(Math.PI / 8) + 0.02, am = (a0 + a1) / 2, L = 2 * (RR + 0.27) * Math.sin(Math.PI / 8);
        W(bev(L, 0.03, 0.06, 0.012, 2), 0x5a4636, KW, 0.35, gx + Math.cos(am) * R2, 0.14, gz + Math.sin(am) * R2, -am + Math.PI / 2); }   // its nosing
      for (let i = 0; i < 8; i++) { const a = ang(i), px = gx + Math.cos(a) * RR, pz = gz + Math.sin(a) * RR, ry = -a;
        W(bev(0.24, 0.2, 0.24, 0.02, 2), OKD, KW, 0.35, px, 0.25, pz, ry, YA);                                                     // plinth block
        W(bev(0.18, top - 0.5, 0.18, 0.03, 2), OK1, KW, 0.35, px, 0.35 + (top - 0.5) / 2, pz, ry, YA);                             // the chamfered post
        W(bev(0.24, 0.12, 0.24, 0.02, 2), OKD, KW, 0.35, px, top - 0.2, pz, ry, YA);                                              // its capital, under the ring beam
        for (const s of [-1, 1]) { const b = a + s * 0.42, bx = gx + Math.cos(b) * (RR - 0.05), bz = gz + Math.sin(b) * (RR - 0.05);   // knee braces along the ring beam
          const g = new THREE.BoxGeometry(0.07, 0.55, 0.07); g.rotateZ(-0.7); W(g, OK1, KW, 0.35, (px + bx) / 2, top - 0.38, (pz + bz) / 2, Math.atan2(-(bz - pz), bx - px), YA); }
        k.blockers.push({ x0: px - 0.12, x1: px + 0.12, z0: pz - 0.12, z1: pz + 0.12, y1: top }); }
      for (let i = 0; i < 8; i++) {
        const a0 = ang(i), a1 = ang(i + 1), x0 = gx + Math.cos(a0) * RR, z0 = gz + Math.sin(a0) * RR, x1 = gx + Math.cos(a1) * RR, z1 = gz + Math.sin(a1) * RR, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0);
        const am = (a0 + a1) / 2, ox = Math.cos(am), oz = Math.sin(am), Li = L - 0.18;                                             // (out from the middle; the length between the posts)
        W(bev(L - 0.1, 0.25, 0.08, 0.01, 2), OKD, KW, 0.35, mx, top - 0.18, mz, ry);                                                // the ring beam...
        W(rodX(0.02, L - 0.1, 10), OK3, KW, 0.45, mx + ox * 0.04, top - 0.315, mz + oz * 0.04, ry);                                 // ...a bead under it
        if (i === 0) {   // the open side, facing the river: newel posts with ball caps either side of the way in
          for (const t of [0.15, 0.85]) { const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
            W(bev(0.11, 1.0, 0.11, 0.015, 2), 0x2a1e18, KW, 0.35, px, 0.65, pz, ry, YA); W(bev(0.15, 0.05, 0.15, 0.012, 2), 0x2a1e18, KW, 0.35, px, 1.17, pz, ry); blk(px - 0.08, pz - 0.08, px + 0.08, pz + 0.08, 1.3);
            W(lathe([[0, 0], [0.03, 0], [0.02, 0.02], [0.045, 0.06], [0.03, 0.1], [0, 0.105]], 12), 0x2a1e18, KW, 0.4, px, 1.195, pz, 0, YA); }
          continue; }
        if (i === 7 || i === 1) {   // balustrade sides: a handrail with a rounded top, a bottom rail, square balusters
          W(bev(Li, 0.07, 0.1, 0.025, 2), OK3, KW, 0.45, mx, 1.05, mz, ry); W(bev(Li, 0.05, 0.07, 0.01, 2), OK3, KW, 0.4, mx, 0.25, mz, ry);
          for (let t = 0.1; t < 0.95; t += 0.08) W(bev(0.04, 0.77, 0.04, 0.008, 1), OK3, KW, 0.4, x0 + (x1 - x0) * t, 0.65, z0 + (z1 - z0) * t, ry, YA);
          for (let t = 0; t <= 1; t += 0.1) { const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t; blk(px - 0.1, pz - 0.1, px + 0.1, pz + 0.1, 1.1); } continue; }
        // a counter: stiles and rails, raised panels, a thick top with a rounded edge, a drip shelf inside
        W(bev(Li, 0.95, 0.1, 0.008), OK2, KW, 0.35, mx, 0.15 + 0.475, mz, ry);                                                     // the carcass
        for (let p = 0; p < 3; p++) { const t = (p + 0.5) / 3, px = x0 + (x1 - x0) * (0.06 + t * 0.88) + ox * 0.06, pz = z0 + (z1 - z0) * (0.06 + t * 0.88) + oz * 0.06, pw = Li / 3 - 0.08;
          W(bev(pw, 0.62, 0.025, 0.006), OK3, KW, 0.4, px, 0.64, pz, ry);                                                            // raised panels...
          W(bev(pw - 0.08, 0.54, 0.02, 0.004), 0xc08e56, KW, 0.45, px + ox * 0.008, 0.64, pz + oz * 0.008, ry); }                    // ...their fields
        W(bev(Li, 0.06, 0.12, 0.006), OKD, KW, 0.35, mx + ox * 0.03, 0.18, mz + oz * 0.03, ry);                                   // the kick rail
        const ix = mx - ox * 0.25, iz = mz - oz * 0.25;
        W(bev(L, 0.06, 0.6, 0.02, 2), OKT, KW, 0.55, ix + ox * 0.05, 1.14, iz + oz * 0.05, ry);                                    // the top
        W(rodX(0.03, L, 12), OKT, KW, 0.6, mx + ox * 0.1, 1.14, mz + oz * 0.1, ry);                                                 // its rounded front edge
        W(bev(Li, 0.03, 0.25, 0.006), OKD, KW, 0.35, mx - ox * 0.2, 0.85, mz - oz * 0.2, ry);                                       // the drip shelf inside
        // the roller shutter, rolled up in its box under the beam, its guides down the posts
        W(bev(Li, 0.2, 0.16, 0.01, 2), 0x4a4e52, KM, 0.45, mx - ox * 0.04, top - 0.4, mz - oz * 0.04, ry);
        for (const t of [0.04, 0.96]) W(bev(0.04, top - 0.5 - 1.17, 0.05, 0.005), 0x4a4e52, KM, 0.45, x0 + (x1 - x0) * t - ox * 0.04, 1.17 + (top - 0.5 - 1.17) / 2, z0 + (z1 - z0) * t - oz * 0.04, ry, YA);
        { const ux = (x1 - x0) / L, uz = (z1 - z0) / L, cx = ix + ox * 0.05, cz = iz + oz * 0.05, half = Li / 2 - 0.05, sq = Math.abs(ux) < 1e-6 || Math.abs(uz) < 1e-6;      // the top, for food to land on
          if (sq) { const hx = Math.abs(ux) * half + Math.abs(ox) * 0.28, hz = Math.abs(uz) * half + Math.abs(oz) * 0.28; k.colliders.push({ min: new THREE.Vector3(cx - hx, 1.11, cz - hz), max: new THREE.Vector3(cx + hx, 1.17, cz + hz) }); }
          else { const h = 0.28 / (Math.abs(ux) + Math.abs(uz)), span = half - 0.28, n = Math.max(1, Math.ceil(2 * span / (h * 0.4)) + 1);      // (an angled side: a row of squares inside it, not one square poking out past it)
            for (let q = 0; q < n; q++) { const t = n === 1 ? 0 : -span + 2 * span * q / (n - 1); k.colliders.push({ min: new THREE.Vector3(cx + ux * t - h, 1.11, cz + uz * t - h), max: new THREE.Vector3(cx + ux * t + h, 1.17, cz + uz * t + h) }); } } }
        k.spawns.push(new THREE.Vector3(ix + (x1 - x0) * 0.125, 1.24, iz + (z1 - z0) * 0.125));      // (between two beer fonts, not in the middle one)
        for (let t = 0; t <= 1; t += 0.1) { const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t; blk(px - 0.15, pz - 0.15, px + 0.15, pz + 0.15, 1.2); }
        if (i % 2 === 0) for (let j = 0; j < 3; j++) { const tx = ix + (x1 - x0) * (j - 1) * 0.25, tz = iz + (z1 - z0) * (j - 1) * 0.25;   // a beer font: flange, column, a lit badge, the tap and handle
          W(lathe([[0, 0], [0.03, 0], [0.03, 0.008], [0.016, 0.014], [0.015, 0.3], [0.02, 0.31], [0.02, 0.33], [0, 0.34]], 12), 0xd4af37, KM, 0.8, tx, 1.17, tz, 0, YA);
          W(bev(0.07, 0.1, 0.02, 0.01), 0x1a1a1a, KG, 0.8, tx + ox * 0.022, 1.42, tz + oz * 0.022, ry); barFonts.push([tx + ox * 0.0335, tz + oz * 0.0335, ry + Math.PI, GBRANDS[i / 2 - 1][j]]);   // (its badge facing out, to the drinkers)
          W(rodX(0.008, 0.06, 8), 0xd4af37, KM, 0.8, tx + ox * 0.04, 1.36, tz + oz * 0.04, ry + Math.PI / 2);
          W(lathe([[0, 0], [0.012, 0], [0.014, 0.1], [0.01, 0.12], [0, 0.12]], 8), 0x111111, KP, 0.5, tx + ox * 0.06, 1.37, tz + oz * 0.06, 0, YA); }
      }
      // inside: the back counter (panelled, a top), bottles on it, lights under the roof
      { const cg = new THREE.CylinderGeometry(0.9, 0.9, 1.0, 8); cg.rotateY(Math.PI / 8); W(cg, 0x6a4a30, KW, 0.35, gx, 0.65, gz, 0, YA);
        const kg = new THREE.CylinderGeometry(0.86, 0.86, 0.08, 8); kg.rotateY(Math.PI / 8); W(kg, 0x3a2818, KW, 0.3, gx, 0.19, gz, 0, YA);
        const tg = new THREE.CylinderGeometry(0.95, 0.95, 0.05, 8); tg.rotateY(Math.PI / 8); W(tg, 0x4a3424, KW, 0.6, gx, 1.175, gz);
        const BT = lathe([[0, 0], [0.03, 0], [0.032, 0.006], [0.032, 0.16], [0.024, 0.19], [0.012, 0.22], [0.012, 0.26], [0.014, 0.265], [0, 0.27]], 10);
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; W(BT.clone(), [0x2e5a2a, 0x8a4a1a, 0xd4a017, 0xe8e8e8][i % 4], KG, 0.85, gx + Math.cos(a) * 0.75, 1.2, gz + Math.sin(a) * 0.75, 0, YA); }
        blk(gx - 0.95, gz - 0.95, gx + 0.95, gz + 0.95, 1.2); for (let i = 0; i < 8; i++) { const a = ang(i) + Math.PI / 8; k.lamp(gx + Math.cos(a) * (RR - 0.4), top - 0.05, gz + Math.sin(a) * (RR - 0.4), 0xffe2a8, 0.05); } }
    };
    if (late()) await breath(); outdoorBar();
    { const gx = -1.2, gz = 31.4, RR = 3.2, top = 2.65, ang = (i) => i / 8 * Math.PI * 2 + Math.PI / 8;
      // the roof: an octagonal cone of dark shingles, a ring beam, a finial
      if (late()) await breath(); const sh = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6a5446'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 14) for (let x = (y / 14 % 2) * 10; x < w; x += 20) { g.fillStyle = ['#8a6c54', '#9c7c60', '#7e624c', '#a48466'][(x * 3 + y * 7) % 4]; g.fillRect(x + 1, y + 1, 18, 12); g.fillStyle = 'rgba(255,235,200,0.18)'; g.fillRect(x + 1, y + 1, 18, 2); g.fillStyle = 'rgba(30,18,10,0.4)'; g.fillRect(x, y + 12, 20, 2); } }); sh.wrapS = sh.wrapT = THREE.RepeatWrapping; sh.repeat.set(6, 3);
      const roof = new THREE.ConeGeometry(RR + 0.75, 2.3, 8, 1, false); roof.rotateY(Math.PI / 8);
      const rm = new THREE.Mesh(roof, new THREE.MeshLambertMaterial({ map: sh, emissive: 0x3a4048, emissiveMap: sh })); rm.position.set(gx, top + 1.15, gz); scene.add(rm);      // (a sky-tinted fill: the cone's steep north side only sees the sky, never a black silhouette)
      { const oct = (r) => Array.from({ length: 8 }, (_, i) => new THREE.Vector2(r * Math.cos(ang(i)), -r * Math.sin(ang(i)))), sh2 = new THREE.Shape(oct(RR + 0.1)); sh2.holes.push(new THREE.Path(oct(RR - 0.1).reverse()));      // (the hole wound the other way round: ExtrudeGeometry only fixes that when it flips the outline, so the inside faced out)   // the ring beam: a solid octagonal frame on the capitals
        const ring = new THREE.ExtrudeGeometry(sh2, { depth: 0.18, bevelEnabled: false }); ring.deleteAttribute('uv'); ring.rotateX(-Math.PI / 2); k.parts.push(part(ring, 0xa8784a, [gx, top - 0.14, gz])); }
      { const fa = new THREE.CylinderGeometry(RR + 0.77, RR + 0.77, 0.16, 8, 1, true); fa.rotateY(Math.PI / 8); k.parts.push(part(fa, 0xc89a62, [gx, top - 0.06, gz]));
        const fi = new THREE.CylinderGeometry(RR + 0.755, RR + 0.755, 0.16, 8, 1, true); fi.rotateY(Math.PI / 8); const ix = fi.index.array, nm = fi.attributes.normal.array;      // (and its back, seen from under the eaves)
        for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } for (let i = 0; i < nm.length; i++) nm[i] = -nm[i]; k.parts.push(part(fi, 0xc89a62, [gx, top - 0.06, gz]));
        const fb = new THREE.RingGeometry(RR + 0.755, RR + 0.77, 8, 1, Math.PI / 8); fb.rotateX(Math.PI / 2); k.parts.push(part(fb, 0xc89a62, [gx, top - 0.14, gz])); }      // the eave fascia: a warm wood band round the roof's edge (its back and bottom edge too)
      // the boarded ceiling under the shingles (pale pine, facing down: lit by the bar's own lamps, never a black hole)
      { const cg = new THREE.ConeGeometry(RR + 0.7, 2.2, 8, 4, true); cg.rotateY(Math.PI / 8);
        const bt = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#e0bc86'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) { g.fillStyle = ['#d8b07a', '#e6c08a', '#dcb680'][(y / 10) % 3]; g.fillRect(0, y, w, 9); g.fillStyle = 'rgba(90,55,25,0.45)'; g.fillRect(0, y + 9, w, 1); } g.fillStyle = '#8a5a32'; g.fillRect(0, 0, 10, h); g.fillRect(w - 4, 0, 4, h); });   // pine boards, a rafter at each corner
        bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(8, 3);
        const um = new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ map: bt, side: THREE.BackSide, emissive: 0xe0b47c, emissiveMap: bt })); um.position.set(gx, top + 1.1, gz); scene.add(um);   // (lit by the bar's own lamps and festoons: never a black hole)
        k.pool(gx, 0.16, gz, 6.5, 0xffd8a0); (k.bakeLamps = k.bakeLamps || []).push([GX0 + GX1 - gx, top - 0.4, gz + DW, 1.6, 4.6]); }   // (baked after the garden is shifted and mirrored: where the bar ends up)
      k.cyl(0.05, 0.12, 0.4, gx, top + 2.45, gz, 0x5a5048, 8);
      // festoon lights: a sagging string of warm bulbs round the eaves, post to post (bulbs batched with the level's lamps)
      for (let i = 0; i < 8; i++) { const a0 = ang(i), a1 = ang(i + 1), R2 = RR + 0.16, y0 = top - 0.1, sag = 0.28;
        const P = (t) => [gx + (Math.cos(a0) * (1 - t) + Math.cos(a1) * t) * R2, y0 - sag * 4 * t * (1 - t), gz + (Math.sin(a0) * (1 - t) + Math.sin(a1) * t) * R2];
        for (let j = 0; j < 6; j++) { const p0 = P(j / 6), p1 = P((j + 1) / 6), dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], L = Math.hypot(dx, dz);
          k.box(Math.hypot(L, dy), 0.008, 0.008, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2, 0x151515, { rot: [0, Math.atan2(-dz, dx), Math.atan2(dy, L)] }); }
        for (const t of [0.17, 0.39, 0.61, 0.83]) { const [bx, by, bz] = P(t); k.box(0.012, 0.05, 0.012, bx, by - 0.02, bz, 0x151515); k.lamp(bx, by - 0.07, bz, 0xffcf7a, 0.032, true); } }
      k.light(gx, 2.3, gz, 0xffd8a0, 3.6, 7); k.halo(gx, top - 0.3, gz, 2.4, 0xffc070);
    }
    // ---- the raised deck along the river: a step up, round tables with open parasols, planters, lamps, the railing
    flr(7.6, 22.6, GX1, GZ1 - 2, DECK, 0.6, 0.304); R(7.6, 22.6, GX1, GZ1 - 2, 0.3, 0.15, 0x3a2e28, { collide: true });
    { const za = 22.6, zb = GZ1 - 2, L = zb - za, zc = (za + zb) / 2;      // the step up (2.31.192): a bearer, a riser, two tread boards; the deck's fascia and nosing
      solid(7.3, za, 7.6, zb, 0, 0.15, false); Pt(bev(0.25, 0.122, L, 0.006), 0x2a2018, KW, 0.3, 7.45, 0.061, zc, [0, 0, 0], ZA); Pt(bev(0.022, 0.125, L, 0.004), 0x4a3a30, KW, 0.3, 7.311, 0.0625, zc, [0, 0, 0], ZA);
      for (const x of [7.38, 7.53]) Pt(bev(0.14, 0.028, L, 0.006), 0x4e3e30, KW, 0.3, x, 0.136, zc, [0, 0, 0], ZA);
      Pt(bev(0.024, 0.15, L, 0.004), 0x3a2e28, KW, 0.3, 7.588, 0.225, zc, [0, 0, 0], ZA); Pt(bev(0.05, 0.03, L, 0.012, 2), 0x4e3e30, KW, 0.35, 7.575, 0.315, zc, [0, 0, 0], ZA);
      Pt(bev(GX1 - 7.6, 0.3, 0.024, 0.004), 0x3a2e28, KW, 0.3, (7.6 + GX1) / 2, 0.15, za - 0.012, [0, 0, 0], XA); }
    if (late()) await breath(); railZ(GX1 - 0.05, 19.4, GZ1 - 2, 1.0, 0.3); railX(7.6, GX1, GZ1 - 2, 1.0);
    if (late()) await breath(); for (const z of [24.4, 27.4, 30.4, 33.4, 36.4]) { if (late()) await breath(); roundT(9.2, z, 0.3, true); }
    for (const z of [25.9, 31.9]) { R(10.05, z - 0.5, 10.6, z + 0.5, 0.55, 0.575, 0x5a3a20, { block: true }); for (const dz of [-0.3, 0.05, 0.38]) leafyBall(k, 10.32, 0.98, z + dz, 0.26, { n: 28, r: 0.075 }); }
    for (const z of [23.0, 29.0, 35.0]) lampPost(10.55, z, 0.3);
    // ---- the river beyond the railing: reeds on the bank, the water, the far bank
    { const wt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5a8a8a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '220,240,240' : '30,60,60'},0.18)`; g.fillRect(Math.random() * w, Math.random() * h, 8 + Math.random() * 20, 1.5); } }); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(3, 10);
      const bank = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 31.5), new THREE.MeshLambertMaterial({ map: LEAFT })); bank.rotation.x = -Math.PI / 2; bank.position.set(GX1 + 1.1, 0.0, 32.25); scene.add(bank);
      { let sd = 7; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647;      // (the same reeds every time; each pushed a little into the bank so a lean never lifts a corner)
        for (let i = 0; i < 160; i++) { const x = GX1 + 0.2 + rr() * 1.9, z = 16.6 + rr() * 30, h = 0.8 + rr() * 0.9, rx = (rr() - 0.5) * 0.4, ry = rr() * 3, rz = (rr() - 0.5) * 0.4; if (z > 19.75 && z < 22.25) continue;   // (none in the stream)
          k.box(0.025, h, 0.06, x, h / 2 - 0.035, z, [0x6a9a3a, 0x8aa84a, 0x5a8a2a, 0xa8b860][i % 4], { rot: [rx, ry, rz] }); } }
    }
    // ---- the far end: hedges and a fence, the houses beyond, trees
    if (late()) await breath(); hedge(GX0 + 0.1, GZ1 - 0.9, 7.6, GZ1 - 0.1, 1.7); railX(GX0, GX1, GZ1 - 0.05, 1.8);
    // the houses round the garden: a terrace across the end (their back gardens run up to the pub's fence), another down the left
    if (late()) await breath(); terrace(k, scene, { ox: -18.4, oz: GZ1 + 8.5, ry: 0, n: 6, w: 4.9, D: 7.6, garden: 8.3, brick: brickO, seed: 2 });
    if (late()) await breath(); terrace(k, scene, { ox: -19.0, oz: 16.4, ry: -Math.PI / 2, n: 6, w: 4.6, D: 7.4, garden: 8.8, brick: brickO, seed: 5 });
    if (late()) await breath(); for (const [x, z, r] of [[-11.5, 30, 2.4], [-12, 40, 2.8], [6, GZ1 + 2.0, 1.8], [12, GZ1 + 4, 2.6], [-6, GZ1 + 2.5, 1.6]]) { if (late()) await breath(); Pt(lathe([[0, 0], [0.42, 0], [0.32, 0.06], [0.26, 0.25], [0.22, 1.5], [0.18, 3.4], [0, 3.42]], 10), 0x5a4030, KW, 0.15, x, 0, z, [0, 0, 0], YA);
      for (let i = 0; i < 3; i++) { if (late()) await breath(); const a = i * 2.1, g = new THREE.CylinderGeometry(0.06, 0.11, 1.35, 6); g.rotateZ(-0.6); g.rotateY(-a); Pt(g, 0x5a4030, KW, 0.15, x + Math.cos(a) * 0.36, 3.35, z + Math.sin(a) * 0.36, [0, 0, 0], YA); } leafyBall(k, x, 3.9, z, r); leafyBall(k, x + r * 0.45, 3.5, z - r * 0.3, r * 0.65); leafyBall(k, x - r * 0.4, 3.7, z + r * 0.35, r * 0.6); }
    // ---- sunshine
    k.light(-2, 9, 28, 0xfff4e0, 3.2, 26); k.light(6, 8, 21, 0xfff4e0, 2.4, 16); k.light(9, 7, 34, 0xfff4e0, 2.2, 16);
    for (const [x, z] of [[-2, 28], [6, 22], [9, 33], [-6, 36]]) k.pool(x, 0, z, 8, 0xfff8e0);
    if (late()) await breath(); shiftGarden(k, scene, mark, 19.3, DW); for (const p of POSTS) { if (late()) await breath(); if (p[1] > 19.3) p[1] += DW; } railZ(GX0, 19.28, 19.4 + DW);
    if (late()) await breath(); mirrorGarden(k, scene, mark, GX0 + GX1);
    if (late()) await breath(); for (const [x, z, a, brand] of barFonts) fontBadge(k, [GX0 + GX1 - x, 1.42, z + DW], -a, brand);      // (where the garden's turning and moving back took the bar)
    if (late()) await breath(); patio = takePatio(k, scene, patioMark);
    if (late()) await breath(); buildLake(k, scene); await k.putAway(KIND);
  }
  // ---------------- the walls: dark wood skirting, embossed burgundy anaglypta to the dado, a dark dado rail,
  // cream damask paper above, a moulded cornice, and old framed pictures here and there (never on top of a sign)
  // the ceiling's downlights, each one moved (or left out) where its trim would run into a wall's cornice, a bulkhead or a canopy
  const deepIn = (x, z, m) => [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].every(([a, b]) => inside(x + a, z + b) && !inNewArea(x + a, z + b)) && !(k.colliders || []).some(c => c.max.y > H - 0.3 && x > c.min.x - m && x < c.max.x + m && z > c.min.z - m && z < c.max.z + m);
  if (late()) await breath(); for (const [x0, z0] of downAt) { const clear = (x, z) => !(k.boxRec || []).some(r => r.max[1] > H - 0.06 && (r.min[1] < 0.05 || r.min[1] > 1.9) && x > r.min[0] - 0.19 && x < r.max[0] + 0.19 && z > r.min[2] - 0.19 && z < r.max[2] + 0.19);
    const spot = [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.3, 0.3], [-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3]].map(([dx, dz]) => [x0 + dx, z0 + dz]).find(([x, z]) => clear(x, z) && deepIn(x, z, 0.2));
    if (spot) k.lamp(spot[0], H - 0.01, spot[1], 0xfffbe8, 0.035, true, 'down'); }
  // on the ceiling, clear of the lights and anything up there: smoke alarms (a domed body, vent slots, a test button,
  // a red light), air-conditioning cassettes over the big rooms (a panel, four louvred slots, a grille), a loft hatch
  { const lampsNear = (x, z, d) => [...(k.lamps || new Map()).values()].some(L => L.some(([lx, ly, lz]) => ly > 2.2 && Math.hypot(lx - x, lz - z) < d));
    const free = (x, z, d) => deepIn(x, z, d + 0.1) && !inRestaurant(x, z) && z < GZ && !lampsNear(x, z, d + 0.25) && !roses.some(([rx, rz, rr]) => Math.hypot(rx - x, rz - z) < rr + d + 0.15) && !(k.boxRec || []).some(r => r.max[1] > H - 0.3 && x > r.min[0] - d && x < r.max[0] + d && z > r.min[2] - d && z < r.max[2] + d)
      && !(x > LANTERN[0] - 0.4 && x < LANTERN[2] + 0.4 && z > LANTERN[1] - 0.4 && z < LANTERN[3] + 0.4);
    const near = (x, z, d) => { for (const [dx, dz] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]]) if (free(x + dx, z + dz, d)) return [x + dx, z + dz]; return null; };
    for (let x = B.x0 + 2; x < B.x1; x += 4.2) for (let z = B.z0 + 2; z < GZ; z += 4.2) { const p = near(x, z, 0.12); if (!p) continue; const [sx, sz] = p;
      Pt(lathe([[0.065, 0], [0.065, 0.006], [0.058, 0.03], [0.04, 0.042], [0, 0.046]], 20).rotateX(Math.PI), 0xf6f6f2, KP, 0.35, sx, H, sz);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; Pt(bev(0.004, 0.012, 0.018, 0.001), 0xbdbdb6, KP, 0.2, sx + Math.cos(a) * 0.062, H - 0.02, sz + Math.sin(a) * 0.062, [0, -a, 0]); }
      Pt(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 12), 0xe4e4de, KP, 0.4, sx, H - 0.048, sz); Pt(new THREE.SphereGeometry(0.0035, 6, 4), 0xff2020, KG, 0.9, sx + 0.025, H - 0.044, sz); }
    for (const [x, z] of [[-6.2, -3.0], [-2.4, 3.2], [-4.2, 11.0], [1.6, 11.6], [6.3, 10.8]]) { const p = near(x, z, 0.45); if (!p) continue; const [cx, cz] = p;
      Pt(bev(0.62, 0.03, 0.62, 0.01, 2), 0xf6f6f2, KP, 0.35, cx, H - 0.015, cz); Pt(bev(0.3, 0.004, 0.3, 0.002), 0xdedcd4, KP, 0.2, cx, H - 0.031, cz);
      for (let i = -6; i <= 6; i++) { Pt(bev(0.3, 0.003, 0.006, 0.001), 0xbdbdb6, KP, 0.2, cx, H - 0.034, cz + i * 0.022); }
      for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2, ox = Math.cos(a) * 0.235, oz = Math.sin(a) * 0.235;
        Pt(bev(0.07, 0.01, 0.4, 0.003), 0x3a3a3a, KP, 0.3, cx + ox, H - 0.03, cz + oz, [0, a, 0]); Pt(bev(0.05, 0.006, 0.38, 0.002), 0xe8e8e2, KP, 0.4, cx + ox * 1.02, H - 0.037, cz + oz * 1.02, [0, a, 0.35 * (q % 2 ? 1 : -1) * 0]); } }
    { const p = near(-7.2, -10.6, 0.4); if (p) { const [hx, hz] = p; Pt(bev(0.7, 0.02, 0.7, 0.006), 0xf4f0e6, KP, 0.3, hx, H - 0.01, hz); Pt(bev(0.6, 0.012, 0.6, 0.004), 0xece6d8, KP, 0.3, hx, H - 0.024, hz);
      Pt(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 12), 0xb8bcc2, KM, 0.7, hx + 0.22, H - 0.032, hz); Pt(bev(0.004, 0.004, 0.016, 0.001), 0x333333, KP, 0.3, hx + 0.22, H - 0.037, hz); } }
  }
  { const lower = anaglyptaTex(), upper = damaskTex(), signs = scene.children.filter(o => o.isMesh && o.userData.sign).map(o => o.position.clone());
    const SKC = 0x2a1a10, DAC = 0x3a2416, CORC = 0xf2ede0;
    // the solid bands are moulded runs (surface.js moulding): a torus-topped skirting, a rounded dado rail, a picture rail,
    // a coved cornice; the papers are thin textured boxes between them
    const dressSeg = (ax, az, bx, bz, nx, nz, off, trim0 = 0, trim1 = 0) => { const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, A = (t) => [ax + ux * t, az + uz * t];
      const run = (t0, t1, y, prof, c, kd, gl) => { const [x0, z0] = A(t0), [x1, z1] = A(t1); runSeg(x0, z0, x1, z1, nx, nz, y, prof, c, kd, gl, off); };
      run(trim0, L - trim1, 0, PROF.skirt, SKC, KW, 0.45); run(trim0, L - trim1, 0.88, PROF.dado, DAC, KW, 0.5); run(trim0, L - trim1, 2.33, PROF.rail, DAC, KW, 0.5); run(0, L, H - 0.15, PROF.cornice, CORC, KP, 0.25); };
    // a brass wall lamp: a turned backplate, a scrolled arm, a candle cup, a pleated fabric shade with a brass rim
    const wallLamp = (x, y, z, nx, nz) => { const ry = Math.atan2(nx, nz);
      Pt(lathe([[0.045, 0], [0.045, 0.008], [0.032, 0.016], [0.018, 0.022]], 14).rotateX(Math.PI / 2), 0xc9a24a, KM, 0.7, x, y, z, [0, ry, 0]);
      const cv = new THREE.CubicBezierCurve3(new THREE.Vector3(0, 0, 0.02), new THREE.Vector3(0, -0.06, 0.08), new THREE.Vector3(0, 0.0, 0.14), new THREE.Vector3(0, 0.05, 0.13)); Pt(new THREE.TubeGeometry(cv, 10, 0.007, 6), 0xc9a24a, KM, 0.7, x, y, z, [0, ry, 0]);
      const ox = x + nx * 0.13, oz = z + nz * 0.13; Pt(lathe([[0.006, 0], [0.022, 0.004], [0.024, 0.012], [0.014, 0.016], [0.016, 0.03]], 10), 0xc9a24a, KM, 0.75, ox, y + 0.05, oz);
      Pt(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 8), 0xf5f0dc, KP, 0.2, ox, y + 0.105, oz);
      const sh = lathe([[0.075, 0], [0.074, 0.02], [0.062, 0.07], [0.05, 0.11], [0.048, 0.115]], 20); { const ps = sh.attributes.position; for (let i = 0; i < ps.count; i++) { const a = Math.atan2(ps.getZ(i), ps.getX(i)), f = 1 + 0.035 * Math.cos(a * 20); ps.setX(i, ps.getX(i) * f); ps.setZ(i, ps.getZ(i) * f); } sh.computeVertexNormals(); }
      Pt(sh, 0xf3e2b8, KF, 0.1, ox, y + 0.07, oz); Pt(new THREE.TorusGeometry(0.075, 0.004, 4, 20).rotateX(Math.PI / 2), 0xc9a24a, KM, 0.7, ox, y + 0.07, oz); k.lamp(ox, y + 0.12, oz, 0xffd8a0, 0.03); };
    // the angled wall between the entrance and the pub (not one of the square walls the loop below dresses): the same
    // skirting, anaglypta, dado rail, damask paper, picture rail and cornice, a framed print with a picture light, two brass wall lamps
    { const ax = X(835), az = Z(505), bx = X(755), bz = Z(605), LW = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / LW, uz = (bz - az) / LW;
      let nx = -uz, nz = ux; if (nx > 0) { nx = -nx; nz = -nz; }                                      // (the face looking into the entrance)
      const ry = Math.atan2(-uz, ux), t0 = 0.08;
      const at = (s2, d) => [ax + ux * s2 + nx * d, az + uz * s2 + nz * d];
      const tm = new Map(); const mat = (t) => { if (!tm.has(t.uuid)) { t.wrapS = t.wrapT = THREE.RepeatWrapping; tm.set(t.uuid, new THREE.MeshLambertMaterial({ map: t })); } return tm.get(t.uuid); };
      const band = (y0, h, d, tex, tile = 0.5) => { const [x, z] = at(LW / 2, t0 + d / 2), L = LW - 0.16;
        const g = new THREE.BoxGeometry(L, h, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / tile, uv.getY(i) * h / tile);
        const m = new THREE.Mesh(g, mat(tex)); m.position.set(x, y0 + h / 2, z); m.rotation.y = ry; scene.add(m); };
      band(0.15, 0.75, 0.006, lower, 0.5); band(0.95, H - 1.1, 0.005, upper, 0.6);
      { const [x0, z0] = at(0.08, 0), [x1, z1] = at(LW - 0.08, 0); dressSeg(x0, z0, x1, z1, nx, nz, t0); }
      if (late()) await breath(); { const [px, pz] = at(LW / 2, t0 + 0.006); pictureAt(px, 1.72, pz, nx, nz, 0.76, 0.5, paintingTex(3)); }
      // and the bit of the bar's back wall that shows through the way in (its face towards the entrance)
      { const x0 = X(695) - T2, x1 = X(755) + 0.02, c = Z(605) - T2, L = x1 - x0, cx = (x0 + x1) / 2;
        if (late()) await breath(); k.texBox(L, 0.75, 0.006, cx, 0.15 + 0.375, c - 0.003, lower, { tile: 0.5 }); k.texBox(L, H - 1.1, 0.005, cx, 0.95 + (H - 1.1) / 2, c - 0.0025, upper, { tile: 0.6 });
        dressSeg(x0, c, x1, c, 0, -1, 0); }
      for (const s2 of [0.45, LW - 0.45]) { const [lx, lz] = at(s2, t0 + 0.006); wallLamp(lx, 1.95, lz, nx, nz); }
    }
    if (late()) await breath(); const art = [0, 1, 2, 3, 4, 5].map(paintingTex);
    if (late()) await breath(); const faces = k.wallFaces({ colors: new Set([WALL, PLASTER]), minH: H - 0.05, inside, skip: (f) => inNewArea(f.axis === 'x' ? f.c + f.dir * 0.25 : (f.a0 + f.a1) / 2, f.axis === 'x' ? (f.a0 + f.a1) / 2 : f.c + f.dir * 0.25) || (f.c > GZ - 0.2 && f.dir > 0 && f.axis === 'z') || f.axis === 'z' && f.c < Z(470) && f.c > Z(300) && f.dir > 0 && f.a0 > X(160) && f.a1 < X(420) });
    // where a face ends at a doorway, the rails and the skirting stop at the architrave's plinth block
    const atDoor = (f, a) => lintels.some(l => (l.alongX ? f.axis === 'z' : f.axis === 'x') && Math.abs(l.c + f.dir * T2 - f.c) < 0.01 && (Math.abs(l.a0 - a) < 0.02 || Math.abs(l.a1 - a) < 0.02));
    const fseg = (f, a0, a1) => f.axis === 'z' ? [a0, f.c, a1, f.c, 0, f.dir] : [f.c, a0, f.c, a1, f.dir, 0];
    const paper = (f, a, b, y0, h, depth, tex, tile) => { a += 0.001; b -= 0.001; const cx = (a + b) / 2, L = b - a, o = f.c + f.dir * (depth / 2 + 0.0008);
      if (f.axis === 'x') k.texBox(depth, h, L, o, y0 + h / 2, cx, tex, { tile }); else k.texBox(L, h, depth, cx, y0 + h / 2, o, tex, { tile }); };
    let n = 0;
    if (late()) await breath(); for (const f of faces) { if (late()) await breath();
      const inPub = f.a1 - f.a0 > 0.6, p0 = f.axis === 'z' && Math.abs(f.a0 - (X(195) + T2)) < 0.03 ? X(195) + T2 : f.a0 + (atDoor(f, f.a0) ? 0.045 : 0), p1 = f.a1 - (atDoor(f, f.a1) ? 0.045 : 0);
      paper(f, p0, p1, 0.15, 0.75, 0.004, lower, 0.5);                                         // anaglypta
      paper(f, p0, p1, 0.95, H - 1.1, 0.003, upper, 0.6);                                      // damask paper
      dressSeg(...fseg(f, f.a0, f.a1), 0, atDoor(f, f.a0) ? 0.065 : 0, atDoor(f, f.a1) ? 0.065 : 0);
      if (!inPub) continue;
      for (let a = f.a0 + 1.1; a < f.a1 - 0.6; a += 2.4) { if (late()) await breath();
        const x = f.axis === 'x' ? f.c : a, z = f.axis === 'x' ? a : f.c;
        const w = 0.42 + (n % 3) * 0.1, h2 = 0.34 + ((n + 1) % 3) * 0.08, y = 1.7;
        const segD = ([ax, az, bx, bz]) => { const L2 = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2)); return Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z); };
        if (diag.some(d => segD(d) < w / 2 + 0.25) || signs.some(p => Math.hypot(p.x - x, p.z - z) < 0.9 && p.y > 0.8) || !k.clearInFront(f, a - w / 2 - 0.1, a + w / 2 + 0.1, 1.2, 2.3)) continue;
        const nx = f.axis === 'x' ? f.dir : 0, nz = f.axis === 'z' ? f.dir : 0, off = f.c + f.dir * 0.004;
        pictureAt(f.axis === 'x' ? off : a, y, f.axis === 'x' ? a : off, nx, nz, w, h2, art[n % art.length]);
        n++;
      }
    }
    // the wall over each doorway, where the walls either side are dressed: the paper, the picture rail and the cornice carry on across
    for (const l of lintels) for (const dir of [-1, 1]) {
      const axis = l.alongX ? 'z' : 'x', c = l.c + dir * T2;
      if (!faces.some(f => f.axis === axis && f.dir === dir && Math.abs(f.c - c) < 0.01 && (Math.abs(f.a1 - l.a0) < 0.02 || Math.abs(f.a0 - l.a1) < 0.02))) continue;
      const f = { axis, dir, c }, L = l.a1 - l.a0, m = (l.a0 + l.a1) / 2, o = c + dir * 0.0015;
      paper(f, l.a0 - 0.045, l.a1 + 0.045, 2.32, H - 0.15 - 2.32, 0.003, upper, 0.6);
      runFace(f, l.a0, l.a1, 2.33, PROF.rail, DAC, KW, 0.5); runFace(f, l.a0, l.a1, H - 0.15, PROF.cornice, CORC, KP, 0.25);
    }
    // under and over the conservatory's back windows (the wall there isn't full height, so the loop above skips it): the
    // skirting and the anaglypta under the sill, the paper and the cornice over the head
    for (const x of CONS_WIN) { const c = Z(1645) - T2, a0 = x - 1.1, a1 = x + 1.1, f = { axis: 'z', dir: -1, c };
      paper(f, a0, a1, 0.15, WIN_Y0 - 0.045 - 0.15, 0.004, lower, 0.5); runFace(f, a0, a1, 0, PROF.skirt, SKC, KW, 0.45);
      paper(f, a0, a1, WIN_Y1, H - 0.15 - WIN_Y1, 0.003, upper, 0.6); runFace(f, a0, a1, H - 0.15, PROF.cornice, CORC, KP, 0.25); }
  }
  const diningTables = []; await buildRestaurant(k, scene, { chairsAt, tables: diningTables }); await k.putAway(KIND);
  if (late()) await breath(); await buildCarPark(k, scene, { brick: oldBrickTex() }); await k.putAway(KIND);
  // the pub's outside, from the photo of the real Oysterfleet (see oysterExterior.js): soft orange-red brick on every
  // wall that faces out, up to where the black weatherboarding of the floors above starts
  const ceiled = (x, z) => CEIL.some(P => inPoly(P, x, z)) || LOW.some(n => inPoly(REST[n], x, z)) || (KITCHEN_W.length > 2 && inPoly(KITCHEN_W, x, z));      // (under the ceiling: see above)
  const { BRICK: BR } = await buildExterior(k, scene, { blk, ceiled });      // (one brick picture, and its relief, for every outside wall: the pub's, the hotel's, the restaurant's)
  { const EH = 2.95, slant = [];
    const face = (x0, z0, x1, z1, nx, nz) => { const L = Math.hypot(x1 - x0, z1 - z0), cx = (x0 + x1) / 2 + nx * 0.1, cz = (z0 + z1) / 2 + nz * 0.1;
      if (Math.abs(nx) < 0.01 || Math.abs(nz) < 0.01) { const alongX = Math.abs(z1 - z0) < 0.01; k.texBox(alongX ? L : 0.04, EH, alongX ? 0.04 : L, cx, EH / 2, cz, BR, { tile: 1.2 }); }
      else { const g = new THREE.PlaneGeometry(L, EH), uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * L / 1.2, uv.getY(q) * EH / 1.2);      // (the same picture, not a copy of it: UVs in metres)
        g.rotateY(Math.atan2(nx, nz)); g.translate(cx + nx * 0.02, EH / 2, cz + nz * 0.02); slant.push(g); } };
    if (late()) await breath(); face(-10.2, -16.08, -4.44, -16.08, 0, -1); face(-4.44, -16.08, -4.44, -15.12, 1, 0); face(-4.44, -15.12, 0.36, -15.12, 0, -1); face(0.36, -15.12, 0.36, -12.24, 1, 0);
    face(0.36, -12.24, 2.28, -14.16, -0.7, -0.7); face(2.28, -14.16, 4.2, -14.16, 0, -1); face(5.64, -13.2, 5.64, -11.28, 1, 0); face(5.64, -11.28, 3.72, -8.88, 0.78, 0.62);
    face(6.12, -8.88, 6.12, -6.84, 1, 0); face(6.12, -6.84, X(1045), -6.84, 0, -1); face(X(1045), -6.84, X(1045), 8.1, 1, 0); face(-16.7, -14.45, -10.2, -14.45, 0, -1); face(-10.2, -14.45, -10.2, -16.08, -1, 0);
    face(4.68, 15.48, 9.0, 15.48, 0, 1); face(9.0, 7.92, 9.0, 15.48, 1, 0);      // (the gambling room's outside walls)
    // (and round the gambling room's outside corners, where the rooms' wallpaper showed outside: the back room's back wall
    // beside it, and the end of the conservatory's side wall beyond its back wall)
    face(8.9, 7.92, X(1045) + 0.2, 7.92, 0, 1); face(4.68, 15.402, 4.68, GZ + 0.2, 1, 0);
    if (slant.length) scene.add(new THREE.Mesh(mergeGeometries(slant, false), new THREE.MeshLambertMaterial({ map: BR })));      // (the angled faces: one mesh)
  }
  // ---- THE PUB, LIVED IN (the AAA pass: pubDress.js), on the walls: sockets low down (by the screens, the machines and
  // along the walls), switches by the doors, column radiators, the fire kit by the ways out (a FIRE ACTION notice, an
  // extinguisher, a call point), posters for what's on, a signed shirt, the dartboard; and the floor worn where feet go
  { const WALLS = {      // each wall's face: along x (at z) or along z (at x), and the way it faces (out of the wall: sin a, cos a)
      N: ['x', Z(605) + 0.08, 0], W: ['z', X(195) + 0.08, Math.PI / 2], S: ['x', Z(1305) - 0.08, Math.PI],
      CN: ['x', Z(1305) + 0.08, 0], CE: ['z', X(715) - 0.08, -Math.PI / 2], CW: ['z', COR_X1 + 0.08, Math.PI / 2], CS: ['x', GZ - 0.08, Math.PI],
      P: ['z', X(795) - 0.08, -Math.PI / 2] };      // (P: the passage out to the garden, its side that's the gambling room's wall)
    const on = (w, t, out = 0.002) => { if (w === 'W' && t > Z(605) && t < Z(960)) out += 0.02;      // (the exposed brick down the west wall stands 2cm proud: what hangs on it hangs on the brick)
      const [ax, at, a] = WALLS[w], x = ax === 'x' ? t : at + Math.sin(a) * out, z = ax === 'x' ? at + Math.cos(a) * out : t; return [x, z, a, pubFloorAt(x + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3)]; };
    // what's on (printed posters: a heading, a line in italics under a rule, the details, the small print), and the fire
    // notice by each way out (white on blue, as they are)
    const PO = (head, sub, body, foot, o = {}) => ({ w: 0.42, h: 0.594, head, sub, body, foot, ...o });
    const QUIZ = PO('QUIZ NIGHT', 'Every Tuesday from 8pm', ['Teams of up to six', '£1 a head: the winners take the pot', 'Picture round · music round · the jackpot question'], "Ronnie's team may not pick the food round", { accent: '#1f3f8a' });
    const KARAOKE = PO('KARAOKE', 'Fridays from 9 till late', ['Two songs each, then the next singer', 'One Sweet Caroline a night. One.'], 'Ronnie: the microphone is not a sausage roll', { accent: '#b0186a', bg: '#fdf3f8' });
    const ROAST = PO('SUNDAY ROAST', 'Served 12 till 5', ['Beef · pork · chicken · nut roast', 'Yorkshires as big as your head', 'Book a table at the bar'], 'One roast each. Yes, Ronnie, each.', { accent: '#7a3a10', bg: '#fbf4e4' });
    const RAFFLE = PO('MEAT RAFFLE', 'Sundays at 4pm', ['Tickets at the bar: £1 a strip', 'First prize: the meat tray'], 'Ronnie has bought every ticket again', { accent: '#a01818' });
    const MUSIC = PO('LIVE MUSIC', 'Saturday night', ['The Oysterfleet Allstars', 'Free entry · from 8.30pm'], 'Requests at the bar (not "The Pie Song")', { accent: '#2a2a2a', bg: '#f4efe2' });
    const DARTS = PO('DARTS NIGHT', 'Thursdays: home matches', ['Board free other nights, ask at the bar', 'Toe the oche. No leaning.'], "Ronnie's best: 26 (he ate the darts)", { accent: '#127a3a' });
    const FIREN = { w: 0.3, h: 0.42, style: 'notice', accent: '#1f4fbf', bg: '#ffffff', ink: '#1f4fbf', head: 'FIRE ACTION', body: ['If you find a fire, raise the alarm at the nearest call point', 'Leave by the nearest way out', 'Call the fire brigade: dial 999', 'Meet in the car park'], foot: 'Do not stop for your pies (Ronnie)' };
    // where they go (checked on elevations of each wall: clear of doors, openings, benches, lamps and the signs already up)
    const SOCKETS = [['N', -7.0], ['S', -8.0], ['CW', 9.55]];                                  // [wall, along it, height over the floor]
    const SWITCHES = [['N', -4.35, 2], ['W', 0.2]];                                            // by the ladies' door; by the kitchen's (its latch side)
    const RADS = [['CW', 8.85, 1.0], ['CE', 8.6, 0.8]];                                        // the conservatory's two plain walls
    const FIRE = [['W', -0.05, 'CO2']];                                                        // by the kitchen door, its call point along from it
    const POSTERS = [['N', -7.0, 1.45, QUIZ], ['N', -4.35, 1.62, FIREN], ['N', -0.3, 1.6, KARAOKE], ['W', -2.3, 1.6, MUSIC],
      ['CW', 8.85, 1.5, ROAST], ['CE', 8.6, 1.5, RAFFLE], ['P', 11.3, 1.6, DARTS]];                // (darts: in the passage, just past the way into the gambling room, where the board is)
    const SHIRTS = [['W', -3.75, 1.75, {}], ['W', -5.25, 1.75, { name: 'TOMMY', num: 4, c1: '#1d3f8f', c2: '#ffffff', hoops: true }]];
    for (const [w, t, h = 0.3] of SOCKETS) { const [x, z, a, f] = on(w, t); socket(k, x, f + h, z, a); }
    for (const [w, t, n = 1] of SWITCHES) { const [x, z, a, f] = on(w, t); lightSwitch(k, x, f + 1.25, z, a, n); }
    if (late()) await breath(); for (const [w, t, len] of RADS) { if (late()) await breath(); const [x, z, a] = on(w, t, 0); radiator(k, x, z, a, len); }
    for (const [w, t, kind] of FIRE) { const [x, z, a, f] = on(w, t); extinguisher(k, x, z, a, kind); callPoint(k, x + Math.cos(a) * 0.45, f + 1.4, z - Math.sin(a) * 0.45, a); }
    if (late()) await breath(); for (const [w, t, y, spec] of POSTERS) { if (late()) await breath(); const [x, z, a, f] = on(w, t, 0.004); poster(k, { ...spec, pos: [x, f + y, z], rot: [0, a, 0] }); }
    for (const [w, t, y, spec] of SHIRTS) { const [x, z, a, f] = on(w, t); framedShirt(k, x, f + y, z, a, spec); }
    // the dartboard: in the gambling room, on its end wall by the way in, left of the racing telly (x 5.89 on; its open doors
    // reach 0.42 either side), the lane to the oche clear of the machines and stools
    if (late()) await breath(); { const [x, z, a] = on('CN', 5.3); dartboard(k, x, z, a); }
    // worn paths in the carpet (where everyone walks): in from the door and along the bar, round the corner to the far end of
    // it, up to the toilets; and on the tiles behind the bar, the staff's own. Split where the floor changes height (the raised
    // end), never laid over an edge
    const lane = (pts, wide, kind = 'carpet', y0 = null) => { for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.1)), px = -(bz - az) / L * wide / 2, pz = (bx - ax) / L * wide / 2;
      const P = (t) => [ax + (bx - ax) * t, az + (bz - az) * t], h = (t) => { const [x, z] = P(t), f = pubFloorAt(x, z); return pubFloorAt(x + px, z + pz) === f && pubFloorAt(x - px, z - pz) === f ? f : null; };
      let run = null;      // [where it starts, its floor]
      for (let j = 0; j <= n + 1; j++) { const f = j <= n ? h(j / n) : null;
        if (run && f !== run[1]) { const t1 = (j - 1) / n; if (t1 > run[0]) floorWear(k, ...P(run[0]), ...P(t1), wide, y0 ?? run[1] + 0.002, kind); run = null; }
        if (!run && f !== null && j <= n) run = [j / n, f]; } } };
    if (late()) await breath(); lane([[1.15, -8.75], [1.5, -6.0], [1.62, -2.6]], 1.0);                                        // in at the door, along the bar
    if (late()) await breath(); lane([[1.62, -2.6], [2.5, 0.3], [3.4, 1.05], [4.0, 1.6], [4.0, 5.8]], 0.9);                    // round its corner, down the far run
    lane([[-1.0, -5.5], [-3.2, -6.8], [-5.15, -8.6]], 0.8);                                       // to the toilets
    lane([[3.15, -8.1], [3.15, -2.9]], 0.7, 'tile', 0.013);                                       // behind the bar
  }
  k.splitX = -14.0;                                   // (the restaurant's furniture merges separately from the pub's, so it can be skipped)
  // WHAT CAN BE SEEN FROM WHERE (sightlines.js): inside, the outdoors (the car park, the garden, the land, the building's own
  // outside walls, the floors over the rooms and the roofs) only shows through the front doorway, the conservatory's four
  // windows, the corridor's back door, the passage's garden door and the roof lantern; outside, the rooms only through the
  // same. The parts merge in 6m patches that never mix the two (kit.js cellKey), and each draw leaves out the side that can't be seen.
  const SL = (() => { const v = (x0, z0, x1, z1, y0, y1) => [[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]];      // (an upright opening, its corners in order round it)
    return sightlines({ roomsAt: (x, z) => z < GZ - 0.02 && inside(x, z), ceilAt: (x, z) => inPoly(REST.main, x, z) ? REST_H : H,
      polys: INSIDE.filter(P => Math.min(...P.map(p => p[1])) < GZ - 0.01), holes: [LANTERN],
      portals: [v(X(775), Z(385), X(835), Z(425), 0, 2.4),                                            // the front doorway
        ...BACK_HOLES.map(([a, b, y0, y1]) => v(a, GZ, b, GZ, y0, y1)),                              // the conservatory's windows, the corridor's back door
        v(X(722), GZ, X(788), GZ, 0, 2.2),                                                           // the passage's garden door
        [[LANTERN[0], H, LANTERN[1]], [LANTERN[2], H, LANTERN[1]], [LANTERN[2], H, LANTERN[3]], [LANTERN[0], H, LANTERN[3]]]] }); })();   // the roof lantern
  k.cellKey = (bb, c, def, w) => w ? def : SL.cellKey(bb, c, def);      // (the restaurant's own patches as they were: it has its doorway wedge, below)
  if (late()) await breath(); shiftChairs();      // (before the chairs are drawn and the squad's paths are worked out)
  if (late()) await breath(); dorm.build(scene);
  if (stoolModel) { standing(scene, stoolModel, stoolModel2 ? stools.filter((s, i) => i % 2 === 0) : stools); if (stoolModel2) standing(scene, stoolModel2, stools.filter((s, i) => i % 2)); }
  if (late()) await breath(); const sky = skyDome(scene);
  if (late()) await breath(); scene.fog = new THREE.Fog(HAZE.clone(), 1e4, 2e4);                 // haze outdoors only (set as you go out: see onBeforeRender)
  // the land all round (ground.js: long gentle swells, rough grass), flat under the lake and the land behind the restaurant
  groundPatch(k, { x0: -120, z0: -90, x1: 120, z1: 150, y: -0.33, step: 3, amp: 0.16, bias: 0, wave: 7, seed: 41, edge: 0, kind: 'rough', tile: 1.6,
    flat: [{ x0: -60, z0: 14, x1: -8, z1: 64, pad: 4 }, { x0: REST_BOUNDS.x0, z0: 2.5, x1: GX0 + 0.05, z1: 34, pad: 3 }] });
  if (late()) await breath(); backLand(k, scene);
  if (late()) await breath(); await tagAll(k, KIND);      // (every part says what it's made of: surface.js; the ones built with sp() already do)
  if (late()) await breath(); const room = await k.finish({
    name: 'The Oysterfleet',
    sky: 0xffe2c0, ground: 0x5e4032, hemiI: 1.4, sun: 0xffe8c8, sunI: 0.6, sunPos: [-6, 10, 5], ambient: 0.26,
    start: { x: 4.45, z: -12.95, yaw: 2.6 },     // on the mat inside the front doors, facing into the pub          // in reception, facing the desk
    board: { x: X(195) + 0.11, y: 1.45, z: Z(1062), ry: Math.PI / 2 },
    startFood: ['can', 'burger', 'pizza', 'doughnut', 'can', 'burger', 'pizza', 'doughnut', 'burger', 'pizza', 'can', 'doughnut', 'burger', 'pizza', 'doughnut', 'can', 'burger', 'pizza'],
    spotCount: 40,
  });
  room.floorAt = pubFloorAt;
  scene.userData.signPack = 'skyline';      // (its ~200 signs and pictures packed round the gaps on their sheets: perf.js)
  room.foodKeepOut = k.keepOut || [];      // (where the fridges' cans stand: no extra food spots in among them, foods.js densify)
  room.sunWindows = CONS_WIN.map(x => ({ x, y: (WIN_Y0 + WIN_Y1) / 2, z: Z(1645), nx: 0, nz: 1, w: 2.2, h: WIN_Y1 - WIN_Y0 }));      // (sunlight.js: shafts of sun in the conservatory)
  room.sunFx = k.sunFx || [];      // (weather.js: the sun through the conservatory's glass fades with the sun)
  room.ceilAt = (x, z) => inPoly(REST.main, x, z) ? REST_H : inside(x, z) ? H : Infinity;      // (how high the ceiling is over a spot: smoke gathers under it, sndblast.js)
  room.indoors = (x, z) => z < GZ - 0.02 && inside(x, z);
  // (ambience.js: which area's recordings you hear where: the restaurant (and its entrance), the conservatory (and the
  // passage to the garden), the rest of the pub (the bar, the toilets, the gambling room, the kitchen), the beer garden,
  // and outside (the car park, the front))
  room.ambZone = (x, z) => Object.values(REST).some(P => inPoly(P, x, z)) || inPoly(INSIDE[12], x, z) ? 'restaurant' : inPoly(INSIDE[9], x, z) ? 'conservatory'
    : z < GZ && inside(x, z) ? 'pub' : x > GX0 - 0.5 && x < GX1 + 0.5 && z >= GZ - 0.02 && z < GZ1 + DW ? 'beergarden' : 'pubcarpark';      // (weather.js: indoors = under the pub's roofs; the beer garden's out in it)
  room.skyRefs = { dome: sky.mesh.material };                    // (weather.js: the sun moves round this sky)
  for (const o of scene.children.slice(sceneStart)) if (o.isMesh || o.isInstancedMesh) { o.updateMatrix(); o.updateMatrixWorld(true); o.matrixAutoUpdate = false; }   // (static: no per-frame matrix work)
  if (patio) room.patio = patioControl(room, patio);
  room.reliefMats = reliefFromMaps(scene.children.slice(sceneStart));      // (brick, tiles, carpet, boards get a relief from their own pictures: surface.js)
  chairsAt.forEach((s, i) => { s.n = i; }); room.chairsAt = chairsAt;      // (n: where each is in the list, so one that's been picked up goes back in its own place: pubChair's onBack)
  room.diningTables = diningTables; room.dormant = dorm; room.tvs = tvs; k.room = room;
  room.barSpots = barSpots.concat([-6.4, -4.6, -2.8, -1.0, 0.8].map(z => ({ x: -18.1, z, yaw: Math.PI / 2 })));   // (the pub bar, and the restaurant's)
  // From the pub you can only see the restaurant down the corridor, through its doorway in the pub's left wall:
  // anything of the restaurant's outside that line of sight is behind walls, so it isn't drawn.
  { const west = [], bx = new THREE.Box3(), DX = X(195), DZ0 = Z(1090), DZ1 = Z(1145), cam = new THREE.Vector3();
    if (late()) await breath(); const all = scene.children.slice(sceneStart);      // (asked: the boxes of a place that's saved ready made come with it, standin.js)
    west.push(...asked(() => { const L = []; all.forEach((o, i) => { if (o.isMesh && !o.isInstancedMesh && o.geometry) { o.geometry.computeBoundingBox(); bx.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (bx.max.x < -13.6) L.push([i, bx.min.x, bx.max.x, bx.min.z, bx.max.z]); } }); return L; }).map(([i, x0, x1, z0, z1]) => ({ o: all[i], x0, x1, z0, z1 })));
    // The restaurant from outside, all the way round (it's the same building as the pub): brick walls with white
    // windows, a white coping along the top, and a flat roof (it's a single-storey extension). Built once and always
    // there; every face points outwards, so from inside none of it is seen. Edges that join another room or the pub get
    // no wall (the doorways stay open), and where a taller room rises above a lower one's roof, its wall carries on up.
    { const BRK = BR; BRK.wrapS = BRK.wrapT = THREE.RepeatWrapping;
      if (late()) await breath(); const HT = { main: REST_H, side: 3.0, hall: 3.0, ladies: 3.0, gents: 3.0, kitchen: 3.0 }, names = ['main', 'side', 'hall', 'ladies', 'gents'];
      const RESTE = Object.entries(REST), whereIs = (x, z) => { for (let i = 0; i < RESTE.length; i++) if (inPoly(RESTE[i][1], x, z)) return HT[RESTE[i][0]]; return inside(x, z) || x > -10.25 ? Infinity : 0; };   // (the height of whatever's there: 0 = open air)
      const wpos = [], wuv = [], bits = [], roofs = [], WH = 0xf4f4f0, GL = 0x2a3640;
      const quad = (xa, za, xb, zb, y0, y1, nx, nz) => { const o = 0.1, A = [xa + nx * o, y0, za + nz * o], B = [xb + nx * o, y0, zb + nz * o], C = [xb + nx * o, y1, zb + nz * o], D = [xa + nx * o, y1, za + nz * o];
        const ux = xb - xa, uz = zb - za, cx = -uz, cz = ux, flip = cx * nx + cz * nz < 0, tri = flip ? [A, C, B, A, D, C] : [A, B, C, A, C, D];
        const s0 = Math.abs(xa) + Math.abs(za); for (const v of tri) { wpos.push(...v); wuv.push((s0 + Math.hypot(v[0] - A[0], v[2] - A[2])) / 1.2, v[1] / 1.2); } };
      for (const n of names) { const P = REST[n], h = HT[n];
        let area = 0; for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx2, bz2] = P[(i + 1) % P.length]; area += ax * bz2 - bx2 * az; }
        // a corner that turns in (the wall face is round the inside of it): the brick stops short; one that turns out: it carries on to meet the next
        const reflex = (i) => { const [ax, az] = P[(i - 1 + P.length) % P.length], [bx2, bz2] = P[i], [cx2, cz2] = P[(i + 1) % P.length]; return Math.sign((bx2 - ax) * (cz2 - bz2) - (bz2 - az) * (cx2 - bx2)) !== Math.sign(area); };
        for (let i = 0; i < P.length; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length], L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) continue;
          const ux = (x1 - x0) / L, uz = (z1 - z0) / L; let nx = uz, nz = -ux; if (inPoly(P, (x0 + x1) / 2 + nx * 0.2, (z0 + z1) / 2 + nz * 0.2)) { nx = -nx; nz = -nz; }
          const N = Math.max(1, Math.round(L / 0.2)), runs = []; let cur = null;
          for (let k2 = 0; k2 < N; k2++) { const t = (k2 + 0.5) / N * L, nb = whereIs(x0 + ux * t + nx * 0.35, z0 + uz * t + nz * 0.35), ok = nb < h;
            if (ok && cur && cur.nb === nb) continue; if (cur) { cur.b = k2 / N * L; runs.push(cur); cur = null; } if (ok) cur = { a: k2 / N * L, nb }; }
          if (cur) { cur.b = L; runs.push(cur); }
          const ry = Math.atan2(nx, nz);
          for (const r of runs) { const len = r.b - r.a; if (len < 0.15) continue; const xa = x0 + ux * r.a, za = z0 + uz * r.a, xb = x0 + ux * r.b, zb = z0 + uz * r.b;
            const open = (x, z) => whereIs(x, z) === 0 && !inPoly(P, x, z);      // (only carry on round a corner into open air, never into the next room)
            const ea = r.a > 0.01 ? 0 : reflex(i) ? -0.35 : open(xa - ux * 0.3 + nx * 0.05, za - uz * 0.3 + nz * 0.05) ? 0.1 : 0,
              eb = r.b < L - 0.01 ? 0 : reflex((i + 1) % P.length) ? -0.35 : open(xb + ux * 0.3 + nx * 0.05, zb + uz * 0.3 + nz * 0.05) ? 0.1 : 0;
            quad(xa - ux * ea, za - uz * ea, xb + ux * eb, zb + uz * eb, r.nb, h, nx, nz);
            const mx = (xa + xb) / 2, mz = (za + zb) / 2;
            // (the coping and the plinth stop at the face of a wall they meet: at a corner that turns in, or where the next room's wall comes out)
            const ta = r.a > 0.01 || reflex(i) ? 0.09 : 0, tb = r.b < L - 0.01 || reflex((i + 1) % P.length) ? 0.09 : 0, lt = len - ta - tb, mcx = mx + ux * (ta - tb) / 2, mcz = mz + uz * (ta - tb) / 2;
            bits.push(part(new THREE.BoxGeometry(lt + (ta ? 0 : 0.01) + (tb ? 0 : 0.01), 0.14, 0.26), 0xe8e4dc, [mcx + nx * 0.06 + ux * ((tb ? 0 : 0.005) - (ta ? 0 : 0.005)), h + 0.05, mcz + nz * 0.06 + uz * ((tb ? 0 : 0.005) - (ta ? 0 : 0.005))], [0, ry, 0]));      // the coping
            if (r.nb > 0) continue;
            bits.push(part(new THREE.BoxGeometry(lt, 0.16, 0.05), 0x3a3a3a, [mcx + nx * 0.13, 0.08, mcz + nz * 0.13], [0, ry, 0]));                // a dark plinth along the bottom
            // windows: tall dining-room ones, smaller in the hall, high frosted ones in the toilets
            const loo = n === 'ladies' || n === 'gents', ww = loo ? 0.8 : n === 'hall' ? 1.0 : 1.3, wh = loo ? 0.5 : n === 'main' ? 1.9 : 1.5, wy = loo ? 2.2 : n === 'main' ? 1.75 : 1.5, gap = loo ? 1.6 : 2.6;
            const cnt = Math.floor((len - 0.7) / gap) + (len >= ww + 0.7 ? 1 : 0); if (cnt <= 0) continue;
            for (let w = 0; w < cnt; w++) { const t = (w - (cnt - 1) / 2) * gap; if (Math.abs(t) + ww / 2 > len / 2 - 0.3) continue; const wx = mx + ux * t, wz = mz + uz * t, at = (d) => [wx + nx * d, 0, wz + nz * d];
              const F = (g, c, d, y) => { const [px, , pz] = at(d); bits.push(part(g, c, [px, y, pz], [0, ry, 0])); };
              F(new THREE.BoxGeometry(ww + 0.12, wh + 0.12, 0.06), WH, 0.13, wy);                                  // frame
              F(new THREE.BoxGeometry(ww - 0.04, wh - 0.04, 0.065), loo ? 0xc4d0d8 : GL, 0.135, wy);              // glass
              (k.wxWindows = k.wxWindows || []).push({ x: wx + nx * 0.175, z: wz + nz * 0.175, nx, nz, y: wy, w: ww - 0.04, h: wh - 0.04 });      // (weather.js: lit up at night)
              F(new THREE.BoxGeometry(0.05, wh - 0.04, 0.075), WH, 0.135, wy);                                      // mullion
              if (!loo) F(new THREE.BoxGeometry(ww - 0.04, 0.05, 0.075), WH, 0.135, wy + wh / 2 - 0.42);           // top openers
              F(new THREE.BoxGeometry(ww + 0.2, 0.05, 0.16), 0xd8d4cc, 0.16, wy - wh / 2 - 0.08);                  // sill
            } } }
        // the flat roof, with a little upstand round it
        const sh = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z))), rg = new THREE.ShapeGeometry(sh); rg.rotateX(-Math.PI / 2); rg.translate(0, h + 0.1, 0); rg.deleteAttribute('uv'); roofs.push(rg); }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(wuv, 2)); wg.computeVertexNormals();
      scene.add(new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ map: BRK })));
      scene.add(new THREE.Mesh(mergeGeometries(roofs, false), new THREE.MeshLambertMaterial({ color: 0x45484e })));
      scene.add(new THREE.Mesh(mergeGeometries(bits, false), new THREE.MeshLambertMaterial({ vertexColors: true }))); }
    // (every piece of the level, sorted by side: the restaurant's, which hide behind its own doorway below, left out; the
    // land all round cut up so each part goes with its side; the bulbs, the bottles and the other rows of one thing one by one)
    { const skip = new Set(west.map(w => w.o));
      if (late()) await breath(); await SL.sort(scene, scene.children.slice(sceneStart).filter(o => !skip.has(o) && !o.userData.sign && o.name !== 'food batch'),
        { cut: (o) => !o.isInstancedMesh && !o.userData.cell && (/^ground: /.test(o.name) || o.geometry.attributes.position.count > 3000),
          fine: (o) => o.name === 'bulbs' || !!o.userData.static }); }
    // (and both put back straight after each draw: between draws every piece of the level is showing, so a ray, a test or
    // another camera never finds the restaurant hidden because of where the last draw looked from)
    room.sightlines = SL; scene.onAfterRender = () => { SL.restore(); for (const w of west) w.o.visible = true; };
    scene.onBeforeRender = (r, sc, camera) => {
      SL.update(camera);
      cam.setFromMatrixPosition(camera.matrixWorld);
      const indoors = inside(cam.x, cam.z) || Object.values(REST).some(P => inPoly(P, cam.x, cam.z)), outFront = !indoors && (inCarPark(cam.x, cam.z) || cam.z < -15.2),      // (the restaurant's entrance hall and toilets reach out past the front: in there you're inside)
      outside = cam.z > Z(1305) || outFront; if (scene.fog && !scene.userData.fogLock) { scene.fog.near = outside ? 27 : 1e4; scene.fog.far = outside ? 39.5 : 2e4; }   // (Imposter sets its own: how far you can see)
      // (the walls themselves hide what's behind them now (walls.js), and to the pixel: this rule could leave out a wall you can see, through the
      // kitchen's door or a gap by the entrance, and show the restaurant or the sky in its place. It's only for a headset, which they don't do)
      if (room.walls && !camera.isArrayCamera) return;
      const inPub = cam.x > DX + 0.05 && cam.z < Z(1305) && !outFront;          // (only from inside the pub itself is the restaurant hidden behind walls)
      if (outFront) { for (const w of west) w.o.visible = false; return; }
      for (const w of west) {
        if (!inPub) { w.o.visible = !(cam.z > GZ && w.z1 < GZ - 0.3); continue; }      // (out in the garden the restaurant is behind the pub's solid back wall)
        if (w.x1 > -14.6) { w.o.visible = true; continue; }      // (what's on the wall it shares with the kitchen: you see that wall through the kitchen's door too, and with it gone, the restaurant's bottles and the sky behind them)
        // the wedge from the eye through the doorway, at the near and far x of this piece
        let lo = Infinity, hi = -Infinity;
        for (const x of [w.x0, w.x1]) { const t = (x - cam.x) / (DX - cam.x); for (const dz of [DZ0, DZ1]) { const z = cam.z + (dz - cam.z) * t; lo = Math.min(lo, z); hi = Math.max(hi, z); } }
        w.o.visible = hi > w.z0 - 0.5 && lo < w.z1 + 0.5;
      }
    };
  }
  room.extraItems = [{ type: 'poop', pos: poopAt }];
  room.machines = machines; room.glassWasher = k.room_glassWasher;
  const baseUpdate = room.update.bind(room);
  let outT = 0;
  room.update = (dt) => {
    baseUpdate(dt); outT += dt; sky.update(outT); updateOutdoor(outT);
    for (const m of machines) {
      if (m.cool > 0) m.cool -= dt;
      if (m.t < 0) continue;
      m.t += dt; drawMachine(m, m.t);
      if (m.t >= 2.0) { m.t = -1; m.cool = 1.5; drawMachine(m, 9, true); room.onPayout && room.onPayout(m); }
    }
  };
  return room;
}

// soft cones of light above and below a pillar wall light
const GLOW = { mat: null, geo: null }; onReseed(() => { GLOW.geo = null; });
function sconceGlow(kit, x, y, z, cx, cz) {
  GLOW.cx = cx; GLOW.cz = cz;      // (not the kit: a module-level hold on it would keep the whole last game alive)
  if (!GLOW.mat || canvasGone(GLOW.mat.map) || !GLOW.geo || GLOW.geo.__gone) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,240,210,0.9)'); gr.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(26, 0); g.lineTo(38, 0); g.lineTo(64, 128); g.lineTo(0, 128); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    GLOW.mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, side: THREE.DoubleSide });
    GLOW.geo = new THREE.PlaneGeometry(0.4, 0.55);
  }
  // a pair of soft cones (up and down) facing out from the pillar, batched by the kit
  const out = Math.atan2(x - GLOW.cx, z - GLOW.cz);
  for (const dir of [1, -1]) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + dir * 0.3, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, out, dir > 0 ? Math.PI : 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
    kit.instance(GLOW.geo, GLOW.mat, m);
  }
}

// ---- textures ----
function bottleTex() {
  return canvasTex(1024, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#5a3010'); bg.addColorStop(1, '#2a1408');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (const sy of [118, 248]) { g.fillStyle = '#c8a060'; g.fillRect(0, sy, w, 6); }
    const cols = ['#2e7d32', '#c0392b', '#d4a017', '#6d4c41', '#1565c0', '#eeeeee', '#8e24aa', '#ff8f00'];
    for (const base of [118, 248]) for (let x = 8; x < w - 20; x += 24 + (x * 7) % 9) {
      const c = cols[(x / 24 | 0) % cols.length], bh = 60 + (x * 13) % 40;
      g.fillStyle = c; g.globalAlpha = 0.85; g.fillRect(x, base - bh, 18, bh); g.fillRect(x + 6, base - bh - 18, 6, 18); g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 3, base - bh + 4, 3, bh - 8);
    }
  });
}
// a cardboard case of crisps or nuts behind the bar: brand colour, the flavour, packets pictured on the side
function crispsTex() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#3a2414'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { g.save(); g.translate(14 + i * 55, 20 + r * 120); walkersBag(g, 44, 95, (i + r) % 4); g.restore(); }      // Walkers (brands.js: real brands, the owner's call)
    g.fillStyle = '#ffd400'; g.font = `900 22px ${FONT}`; g.fillText("ONE CLIP LEFT: RONNIE'S", 120, 248);
  });
}
function tvTex() {
  return canvasTex(512, 288, (g, w, h) => {
    g.fillStyle = '#2e8b3a'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = (x / 64) % 2 ? '#2a7f35' : '#319541'; g.fillRect(x, 0, 64, h); }
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(20, 30, w - 40, h - 50); g.beginPath(); g.moveTo(w / 2, 30); g.lineTo(w / 2, h - 20); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2 + 5, 36, 0, 7); g.stroke();
    for (let i = 0; i < 10; i++) { g.fillStyle = i < 5 ? '#1f4fbf' : '#c0392b'; g.beginPath(); g.arc(60 + (i * 47) % 400, 80 + (i * 61) % 160, 7, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(300, 150, 5, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(0, 0, w, 30);
    g.fillStyle = '#fff'; g.font = 'bold 18px Arial'; g.fillText("KINGS ROAD FC 2 – 1 SELHURST EAGLES   67'", 12, 21);
    g.fillStyle = 'rgba(200,16,46,0.9)'; g.fillRect(0, h - 26, w, 26); g.fillStyle = '#fff'; g.font = 'bold 15px Arial'; g.fillText('BREAKING: LOCAL BARMAN EATS ENTIRE PUB', 10, h - 8);
  });
}
const MACHINE_SYMS = [{ s: '\uE000', food: 'burger' }, { s: '\uE033', food: 'pizza' }, { s: '\uE036', food: 'doughnut' }, { s: '\uE034', food: 'hotdog' }, { s: '\uE014', food: 'fries' }];
const ALL_SYMS = ['\uE000', '\uE033', '\uE036', '\uE034', '\uE014', '\uE03C', '\uE043'];
// redraw a machine's screen: reels scroll while spinning and stop one by one on the winning symbol
function drawMachine(m, t, won = false) {
  const g = m.cv.getContext('2d'), w = 256, h = 320;
  g.fillStyle = '#1a1a3a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 10; i++) { g.fillStyle = (Math.floor(t * 8) + i) % 2 && t > 0 ? '#ffd400' : '#ff1744'; g.beginPath(); g.arc(14 + i * 25, 8, 5, 0, 7); g.fill(); }
  g.fillStyle = '#ffd400'; g.font = `900 30px ${FONT}`; g.textAlign = 'center'; g.fillText('THE CHIP', w / 2, 44); g.fillText('MACHINE', w / 2, 76);
  for (let i = 0; i < 3; i++) {
    const x = 18 + i * 76; g.fillStyle = '#fff'; g.fillRect(x, 100, 68, 100);
    g.save(); g.beginPath(); g.rect(x, 100, 68, 100); g.clip();
    const stopAt = 0.9 + i * 0.45, spinning = t > 0 && t < stopAt;
    g.font = '46px sans-serif'; g.textBaseline = 'middle';
    if (spinning) { const off = (t * 900) % 60; for (let k = -1; k < 3; k++) g.fillText(ALL_SYMS[(Math.floor(t * 15) + k + i * 2) % ALL_SYMS.length], x + 34, 120 + k * 60 + off); }
    else g.fillText(t > 0 && m.win ? m.win.s : ['\uE014', '\uE000', '\uE033'][i], x + 34, 152);
    g.restore();
  }
  g.textBaseline = 'alphabetic';
  g.fillStyle = won ? '#00c853' : '#ff1744'; g.fillRect(30, 222, w - 60, 44);
  g.fillStyle = '#fff'; g.font = `900 22px ${FONT}`; g.fillText(won ? 'JACKPOT! FOOD!' : t > 0 ? 'SPINNING...' : 'TOUCH TO PLAY', w / 2, 252);
  g.font = `700 16px ${FONT}`; g.fillStyle = '#9aa'; g.fillText('PAYS OUT IN FOOD ONLY', w / 2, 296);
  m.tex.needsUpdate = true;
}
function pubSignTex() {
  return canvasTex(1024, 224, (g, w, h) => {
    g.fillStyle = '#1b3a2a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d4af37'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16);
    // shrink the lettering until it fits inside the gold border (it used to run off both ends)
    let size = 110; g.textAlign = 'center'; g.textBaseline = 'middle';
    do { g.font = `900 ${size}px Georgia, serif`; size -= 4; } while (g.measureText('THE OYSTERFLEET').width > w - 90 && size > 30);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillText('THE OYSTERFLEET', w / 2 + 4, h / 2 + 10);
    g.fillStyle = '#d4af37'; g.fillText('THE OYSTERFLEET', w / 2, h / 2 + 6);
  });
}
function fireTex() {
  return canvasTex(256, 128, (g, w, h) => {
    for (let i = 0; i < 30; i++) { const x = 20 + Math.random() * (w - 40), r = 10 + Math.random() * 26; const gr = g.createRadialGradient(x, h, 0, x, h - r, r * 1.6); gr.addColorStop(0, 'rgba(255,240,150,0.9)'); gr.addColorStop(0.5, 'rgba(255,120,20,0.7)'); gr.addColorStop(1, 'rgba(200,30,0,0)'); g.fillStyle = gr; g.fillRect(x - r * 2, 0, r * 4, h); }
  });
}
function dartTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#222'; g.fillRect(0, 0, w, h);
    const rings = ['#111', '#e8d8b0', '#c0392b', '#e8d8b0', '#2e7d32', '#c0392b'];
    rings.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(w / 2, h / 2 - 10, 100 - i * 17, 0, 7); g.fill(); });
    g.fillStyle = '#fff'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('RONNIE 180 (pies)', w / 2, h - 10);
  });
}

function mirrorTex() {
  return canvasTex(256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#cfe3ea'); gr.addColorStop(0.5, '#eef7fa'); gr.addColorStop(1, '#b7cfd8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 6; for (const x of [40, 70, 170]) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 50, 0); g.stroke(); }
    g.strokeStyle = '#90a4ae'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  });
}
function monstorFridgeTex() {
  return canvasTex(256, 288, (g, w, h) => {
    g.fillStyle = '#0b1a10'; g.fillRect(0, 0, w, h);
    for (const y of [70, 140, 210]) { g.fillStyle = '#9aa'; g.fillRect(0, y + 44, w, 4); for (let x = 10; x < w - 16; x += 20) { g.fillStyle = (x / 20 | 0) % 4 === 0 ? '#ff9a1f' : '#111'; g.fillRect(x, y, 14, 44); g.fillStyle = '#39ff14'; g.fillRect(x + 3, y + 6, 8, 4); } }
    g.fillStyle = '#39ff14'; g.font = '900 34px ' + FONT; g.textAlign = 'center'; g.fillText('MONSTER', w / 2, 46);
    g.fillStyle = 'rgba(57,255,20,0.15)'; g.fillRect(0, 0, w, h);
  });
}
function clockTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#111'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(96, 70); g.stroke();
    g.fillStyle = '#c62828'; g.font = 'bold 16px Arial'; g.textAlign = 'center'; g.fillText('PIE O\'CLOCK', 64, 104);
  });
}

// the pub's carpet in the photo: brown-grey with a woven cross-hatch
function weaveCarpetTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7c5450'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const v = Math.random(); g.fillStyle = v < 0.4 ? 'rgba(120,100,95,0.35)' : v < 0.7 ? 'rgba(30,22,22,0.35)' : 'rgba(150,120,110,0.25)'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 1.5); }
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) {
      g.strokeStyle = 'rgba(188,150,132,0.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 2, y + 8); g.lineTo(x + 14, y + 8); g.stroke();
      g.strokeStyle = 'rgba(48,26,26,0.42)'; g.beginPath(); g.moveTo(x + 8, y + 2); g.lineTo(x + 8, y + 14); g.stroke();
      if ((x + y) % 64 === 0) { g.strokeStyle = 'rgba(150,44,44,0.45)'; g.strokeRect(x + 1, y + 1, 14, 14); }
    }
  });
}
// weathered old red brick: reds, browns, near-black headers, chipped edges, paint marks, soft lime mortar
function oldBrickTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#cfc4b0'; g.fillRect(0, 0, w, h);
    const bh = 32, bw = 72;
    for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) {
      const x = c * bw + (r % 2) * bw / 2, y = r * bh, t = Math.random();
      const col = t < 0.3 ? [148, 58, 40] : t < 0.55 ? [166, 80, 52] : t < 0.7 ? [120, 48, 36] : t < 0.82 ? [92, 60, 54] : t < 0.92 ? [180, 110, 78] : [60, 44, 42];
      const j = () => (Math.random() * 18 - 9) | 0;
      g.fillStyle = `rgb(${col[0] + j()},${col[1] + j()},${col[2] + j()})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      const sh = g.createLinearGradient(0, y, 0, y + bh); sh.addColorStop(0, 'rgba(255,255,255,0.08)'); sh.addColorStop(1, 'rgba(0,0,0,0.18)'); g.fillStyle = sh; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,230,200'},${Math.random() * 0.15})`; g.fillRect(x + 4 + Math.random() * (bw - 10), y + 4 + Math.random() * (bh - 10), 1 + Math.random() * 4, 1 + Math.random() * 2); }
      if (Math.random() < 0.18) { g.fillStyle = 'rgba(235,225,205,0.85)'; g.beginPath(); g.ellipse(x + 6 + Math.random() * (bw - 12), y + 6 + Math.random() * (bh - 12), 3 + Math.random() * 6, 2 + Math.random() * 3, Math.random(), 0, 7); g.fill(); }   // old paint flecks
      if (Math.random() < 0.25) { g.fillStyle = '#cfc4b0'; g.fillRect(x + (Math.random() < 0.5 ? 3 : bw - 9), y + 3, 6, 5); }                                                           // a chipped corner
    }
  });
}
// leaded lights (small coloured diamonds) for the top row of the glazed screen
// a clipped hedge's leaves, packed tight (the core of the beer garden's hedges: what shows between the leaf cards)
let HEDGE_T = null;
function hedgeTex() {
  if (HEDGE_T && !canvasGone(HEDGE_T)) return HEDGE_T;
  let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  return (HEDGE_T = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#24421a'; g.fillRect(0, 0, w, h);
    const C = ['#2f5a22', '#3a6a28', '#46782e', '#527f34', '#5e8c3a', '#3e6e2a', '#6e9a44'];
    for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h, s = 3 + r() * 4, a = r() * Math.PI;
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { if (x + ox < -10 || x + ox > w + 10 || y + oy < -10 || y + oy > h + 10) continue;
        g.fillStyle = 'rgba(10,25,8,0.35)'; g.beginPath(); g.ellipse(x + ox + 1, y + oy + 1.5, s, s * 0.55, a, 0, 7); g.fill();
        g.fillStyle = C[Math.floor(Math.pow(i / 2600, 0.7) * C.length)]; g.beginPath(); g.ellipse(x + ox, y + oy, s, s * 0.55, a, 0, 7); g.fill(); } }
  }));
}
function leadedTex() {
  if (leadedTex.t && !canvasGone(leadedTex.t)) return leadedTex.t;
  return (leadedTex.t = canvasTex(128, 96, (g, w, h) => {
    g.fillStyle = 'rgba(230,240,235,1)'; g.fillRect(0, 0, w, h);
    const cols = ['#f4f0d8', '#e8dcb0', '#c8d8c0', '#d8b8a0'];
    for (let y = -12; y < h + 12; y += 16) for (let x = -12; x < w + 12; x += 16) { g.fillStyle = cols[((x + y) / 16 & 3)]; g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 16, y + 8); g.lineTo(x + 8, y + 16); g.lineTo(x, y + 8); g.closePath(); g.fill(); g.strokeStyle = '#3a3a3a'; g.lineWidth = 1.5; g.stroke(); }
    g.fillStyle = '#7a2a3a'; g.beginPath(); g.arc(w / 2, h / 2, 12, 0, 7); g.fill(); g.strokeStyle = '#3a3a3a'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = '#f4f2ec'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  }));
}

// embossed anaglypta below the dado, painted deep burgundy
// the ceiling's plaster: an artex stipple with fans of swirls combed into it (pale; the relief comes from the picture itself)
function plasterTex() {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f2ede2'; g.fillRect(0, 0, w, h);
    let sd = 11; const rr = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 3200; i++) { const v = rr(); g.fillStyle = v < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(120,105,80,0.10)'; g.fillRect(rr() * w, rr() * h, 1 + rr() * 2, 1 + rr() * 2); }
    g.lineWidth = 1.2;
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) { const ox = cx * 64 + (cy % 2) * 32, oy = cy * 64 + 60;
      for (let r = 10; r < 56; r += 5) { g.strokeStyle = r % 10 ? 'rgba(255,255,255,0.4)' : 'rgba(110,95,70,0.14)';
        for (const dx of [-w, 0, w]) { g.beginPath(); g.arc(ox + dx, oy, r, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); } } }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function anaglyptaTex() {
  return Object.assign(canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#5a1a22'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) {
      const ox = x + 16, oy = y + 16;
      g.strokeStyle = 'rgba(255,200,190,0.18)'; g.lineWidth = 3; g.beginPath(); g.arc(ox - 1, oy - 1, 10, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(ox + 1, oy + 1, 10, 0, 7); g.stroke();
      g.fillStyle = 'rgba(255,200,190,0.15)'; g.beginPath(); g.moveTo(ox, oy - 5); g.lineTo(ox + 5, oy); g.lineTo(ox, oy + 5); g.lineTo(ox - 5, oy); g.fill();
    }
  }), { name: 'wallpaper' });      // (named: ceiling.test.mjs checks no wallpaper faces outdoors)
}
// cream damask wallpaper
function damaskTex() {
  return Object.assign(canvasTex(128, 192, (g, w, h) => {
    g.fillStyle = '#efe4cc'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(150,120,80,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const motif = (cx, cy) => { g.fillStyle = 'rgba(180,150,100,0.32)'; g.beginPath(); g.ellipse(cx, cy, 14, 26, 0, 0, 7); g.fill();
      g.fillStyle = '#efe4cc'; g.beginPath(); g.ellipse(cx, cy, 7, 16, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(180,150,100,0.32)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 16, cy - 10, 6, 12, s * 0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + s * 14, cy + 16, 5, 9, -s * 0.5, 0, 7); g.fill(); }
      g.beginPath(); g.arc(cx, cy - 32, 4, 0, 7); g.fill(); g.beginPath(); g.arc(cx, cy + 32, 4, 0, 7); g.fill(); };
    motif(32, 48); motif(96, 48); motif(0, 144); motif(64, 144); motif(128, 144);
  }), { name: 'wallpaper' });      // (named: ceiling.test.mjs checks no wallpaper faces outdoors)
}
// old oil paintings for the walls, painted here (all original): each picture is laid in as flat shapes, then repainted
// in short brush strokes that follow its forms (the colour picked up from what's under them), varnished warm, cracked
// a little, and darkened at the edges, like the real thing in a pub's gilt frames
const PAINT_T = new Map();
function paintingTex(i) {
  i %= 6; if (PAINT_T.has(i) && !canvasGone(PAINT_T.get(i))) return PAINT_T.get(i);      // (canvasGone: packed onto a sign sheet in an earlier game on this page)
  let sd = 101 + i * 977; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const W = 384, Hh = 288, base = document.createElement('canvas'); base.width = W; base.height = Hh;
  const g = base.getContext('2d', { willReadFrequently: true }), flow = [];      // flow: [x0, y0, x1, y1, angle]: the brush direction over a region (else diagonal)
  const grad = (y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([t, c]) => gr.addColorStop(t, c)); return gr; };
  const blob = (x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
  const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const hills = (y, amp, c, f = 0.02, ph = 0) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, Hh); for (let x = 0; x <= W; x += 6) g.lineTo(x, y + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.7 + ph * 2) * amp * 0.4); g.lineTo(W, Hh); g.fill(); };
  const clouds = (y0, y1, c, n = 7) => { for (let j = 0; j < n; j++) { const x = r() * W, y = y0 + r() * (y1 - y0); for (let q = 0; q < 6; q++) blob(x + (r() - 0.5) * 70, y + (r() - 0.5) * 14, 18 + r() * 26, 8 + r() * 10, c); } };
  const tree = (x, y, R, trunk, leaf, light) => { g.fillStyle = trunk; g.fillRect(x - R * 0.08, y - R * 0.4, R * 0.16, R * 1.1); for (let q = 0; q < 14; q++) blob(x + (r() - 0.5) * R * 1.4, y - R * 0.7 + (r() - 0.5) * R, R * (0.3 + r() * 0.3), R * (0.25 + r() * 0.25), q > 9 ? light : leaf); };
  [
    () => {      // a ship off the cliffs at sunset
      g.fillStyle = grad(0, Hh * 0.62, [[0, '#4a5a78'], [0.5, '#c88a5a'], [1, '#f2c27a']]); g.fillRect(0, 0, W, Hh); clouds(30, 120, 'rgba(120,80,90,0.55)'); blob(250, 150, 26, 26, '#ffe2a0');
      g.fillStyle = grad(Hh * 0.6, Hh, [[0, '#6a7a7a'], [1, '#1e2e34']]); g.fillRect(0, Hh * 0.6, W, Hh); flow.push([0, Hh * 0.6, W, Hh, 0], [0, 0, W, Hh * 0.6, 0.15]);
      for (let j = 0; j < 40; j++) blob(250 + (r() - 0.5) * 60, Hh * 0.62 + r() * 60, 10 + r() * 16, 1.5, 'rgba(255,220,150,0.6)');
      poly('#3a3028', [[0, 90], [40, 100], [70, 140], [90, 175], [110, 185], [0, 200]]); poly('#5a4a36', [[0, 120], [30, 130], [60, 165], [80, 182], [0, 190]]);
      poly('#2a1e18', [[150, 196], [210, 196], [200, 210], [160, 210]]); g.fillStyle = '#2a1e18'; g.fillRect(178, 120, 3, 78); g.fillRect(162, 140, 2, 56);
      poly('#e8dcc4', [[181, 124], [210, 190], [181, 190]]); poly('#d8c8a8', [[163, 144], [164, 190], [140, 190]]); poly('#e0d0b0', [[181, 124], [181, 188], [160, 150]]); },
    () => {      // cattle under an oak, hills, a big summer sky
      g.fillStyle = grad(0, Hh * 0.6, [[0, '#6a88a8'], [1, '#d8d4c0']]); g.fillRect(0, 0, W, Hh); clouds(20, 110, 'rgba(250,246,236,0.8)', 9); flow.push([0, 0, W, Hh * 0.55, 0.1]);
      hills(160, 14, '#7a8a6a', 0.015); hills(185, 10, '#5a7a3e', 0.02, 2); g.fillStyle = grad(190, Hh, [[0, '#6a8a3a'], [1, '#3a4a22']]); g.fillRect(0, 200, W, Hh);
      tree(95, 170, 70, '#3a2a1a', '#2e4a22', '#5a7a32');
      for (const [x, y, c, s2] of [[210, 230, '#e8e0d0', 1], [270, 238, '#5a3a22', 1.1], [175, 252, '#2a2018', 1.2]]) { blob(x, y, 30 * s2, 15 * s2, c); blob(x + 30 * s2, y - 8 * s2, 10 * s2, 8 * s2, c); for (const dx of [-20, -8, 10, 20]) { g.fillStyle = c; g.fillRect(x + dx * s2, y + 8 * s2, 4 * s2, 16 * s2); } if (c === '#e8e0d0') { blob(x - 5, y - 2, 9, 6, '#5a3a22'); blob(x + 14, y + 3, 7, 5, '#5a3a22'); } }
      flow.push([0, 200, W, Hh, 0.05]); },
    () => {      // a coaching inn at dusk, its windows lit
      g.fillStyle = grad(0, Hh * 0.7, [[0, '#2a3048'], [0.6, '#7a5a6a'], [1, '#d89a6a']]); g.fillRect(0, 0, W, Hh); clouds(20, 90, 'rgba(60,50,70,0.6)', 5); flow.push([0, 0, W, Hh * 0.5, 0.05]);
      g.fillStyle = '#3a2e26'; g.fillRect(0, 205, W, Hh); tree(40, 200, 60, '#1a140e', '#1e2a1a', '#2e3a22'); tree(345, 195, 55, '#1a140e', '#1e2a1a', '#2e3a22');
      g.fillStyle = '#6a4a3a'; g.fillRect(100, 120, 190, 100); poly('#2e2420', [[90, 122], [195, 70], [300, 122]]); g.fillStyle = '#2a201c'; g.fillRect(150, 60, 14, 30); g.fillRect(240, 74, 14, 26);
      for (const [x, y] of [[118, 140], [158, 140], [218, 140], [258, 140], [118, 180], [258, 180]]) { blob(x + 10, y + 12, 22, 20, 'rgba(255,190,90,0.25)'); g.fillStyle = '#ffd890'; g.fillRect(x, y, 20, 22); g.fillStyle = '#4a3428'; g.fillRect(x + 9, y, 2, 22); g.fillRect(x, y + 10, 20, 2); }
      g.fillStyle = '#ffcf80'; g.fillRect(186, 176, 22, 44); g.fillStyle = '#c9a24a'; g.fillRect(210, 100, 30, 16); g.fillStyle = '#2a1a10'; g.fillRect(222, 116, 2, 8);
      for (let j = 0; j < 30; j++) blob(197 + (r() - 0.5) * 50, 235 + r() * 40, 14, 3, 'rgba(255,200,110,0.3)'); },
    () => {      // a portrait: a gentleman of the parish, whiskers and a red waistcoat
      const gr = g.createRadialGradient(170, 110, 10, 190, 140, 230); gr.addColorStop(0, '#6a5038'); gr.addColorStop(1, '#140e0a'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
      poly('#1a1614', [[90, Hh], [110, 210], [150, 180], [240, 180], [280, 210], [300, Hh]]); poly('#8a2a20', [[160, Hh], [170, 200], [222, 200], [232, Hh]]); poly('#e8e0d0', [[180, 200], [196, 232], [212, 200]]);
      g.fillStyle = '#d8b48a'; g.fillRect(184, 160, 24, 30); blob(196, 128, 38, 48, '#e0b890'); blob(178, 140, 14, 22, 'rgba(160,90,60,0.35)'); blob(214, 140, 14, 22, 'rgba(160,90,60,0.35)');
      blob(196, 86, 40, 18, '#5a4a40'); blob(160, 145, 10, 26, '#6a5a50'); blob(232, 145, 10, 26, '#6a5a50');
      blob(182, 122, 6, 3.5, '#f4ece0'); blob(210, 122, 6, 3.5, '#f4ece0'); blob(182, 122, 3, 3, '#2a2018'); blob(210, 122, 3, 3, '#2a2018'); g.strokeStyle = '#5a4030'; g.lineWidth = 3; g.beginPath(); g.moveTo(174, 113); g.lineTo(190, 112); g.moveTo(202, 112); g.lineTo(218, 113); g.stroke();
      g.strokeStyle = '#a86a50'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(196, 124); g.lineTo(192, 146); g.lineTo(199, 148); g.stroke(); blob(196, 160, 11, 3, '#9a4a3a'); blob(196, 175, 22, 10, 'rgba(110,90,80,0.5)');
      flow.push([150, 70, 245, 200, 1.4], [0, 0, W, Hh, 0.9]); },
    () => {      // still life: oysters, a lemon, a pint of stout, bread
      const gr = g.createLinearGradient(0, 0, W, Hh); gr.addColorStop(0, '#3a2c1e'); gr.addColorStop(1, '#0e0a08'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
      g.fillStyle = '#5a3a22'; g.fillRect(0, 200, W, Hh); g.fillStyle = '#7a5232'; g.fillRect(0, 200, W, 6); flow.push([0, 200, W, Hh, 0]);
      poly('#140a08', [[230, 70], [290, 70], [284, 196], [236, 196]]); g.fillStyle = 'rgba(140,40,20,0.5)'; g.fillRect(244, 110, 10, 80); poly('#f2e6c8', [[230, 70], [290, 70], [289, 88], [231, 88]]); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(278, 92, 4, 90);
      blob(150, 212, 92, 18, '#d8d4c8'); blob(150, 208, 80, 13, '#ece8dc');
      for (const [x, y] of [[110, 204], [150, 210], [190, 204], [130, 196], [172, 196]]) { blob(x, y, 20, 10, '#6a6a5a'); blob(x, y - 1, 15, 7, '#d8cfb8'); blob(x + 2, y - 1, 8, 4, '#b8b0a0'); }
      blob(70, 214, 26, 18, '#e8c030'); blob(64, 208, 10, 6, '#fff0a0'); blob(330, 218, 40, 22, '#b07a3a'); blob(322, 208, 26, 10, '#d8a860'); },
    () => {      // a cottage by the river, willows, evening
      g.fillStyle = grad(0, Hh * 0.55, [[0, '#7a90a8'], [1, '#f0d8a8']]); g.fillRect(0, 0, W, Hh); clouds(30, 100, 'rgba(255,236,210,0.7)', 6); flow.push([0, 0, W, Hh * 0.5, 0.08]);
      hills(150, 10, '#6a7a6a', 0.012); g.fillStyle = '#5a7a3a'; g.fillRect(0, 165, W, 40);
      g.fillStyle = grad(200, Hh, [[0, '#c8c0a0'], [1, '#3a4a4a']]); g.fillRect(0, 200, W, Hh); flow.push([0, 200, W, Hh, 0]);
      g.fillStyle = '#e8e0cc'; g.fillRect(220, 140, 70, 46); poly('#7a5a3a', [[212, 142], [255, 112], [298, 142]]); g.fillStyle = '#3a2e26'; g.fillRect(250, 162, 12, 24); g.fillStyle = '#f2d080'; g.fillRect(230, 152, 12, 10); g.fillRect(270, 152, 12, 10);
      tree(90, 180, 64, '#3a2e20', '#4a6a2a', '#7a9a42'); tree(340, 170, 44, '#3a2e20', '#3a5a26', '#6a8a3a');
      for (let j = 0; j < 30; j++) blob(255 + (r() - 0.5) * 60, 215 + r() * 40, 12, 2, 'rgba(240,230,200,0.5)'); for (let j = 0; j < 20; j++) blob(90 + (r() - 0.5) * 70, 215 + r() * 30, 10, 2, 'rgba(60,90,40,0.5)'); },
  ][i]();
  const src = g.getImageData(0, 0, W, Hh).data;
  const t = canvasTex(W, Hh, (c) => {
    c.drawImage(base, 0, 0); c.lineCap = 'round'; c.globalAlpha = 0.6;
    for (let n = 0; n < 16000; n++) {      // the brushwork
      const x = r() * W, y = r() * Hh, o = ((y | 0) * W + (x | 0)) * 4, f = flow.find(([a, b, cc, d]) => x >= a && x < cc && y >= b && y < d), an = (f ? f[4] : 0.6) + (r() - 0.5) * 0.7, L = 1.5 + r() * 4, j = (r() - 0.5) * 18;
      c.strokeStyle = `rgb(${src[o] + j},${src[o + 1] + j},${src[o + 2] + j * 0.8})`; c.lineWidth = 1 + r() * 1.8;
      c.beginPath(); c.moveTo(x - Math.cos(an) * L, y - Math.sin(an) * L); c.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L); c.stroke(); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(236,214,170)'; c.fillRect(0, 0, W, Hh);      // old varnish
    const v = c.createRadialGradient(W / 2, Hh / 2, Hh * 0.35, W / 2, Hh / 2, W * 0.62); v.addColorStop(0, 'rgb(255,255,255)'); v.addColorStop(1, 'rgb(120,100,80)'); c.fillStyle = v; c.fillRect(0, 0, W, Hh);
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(30,20,10,0.16)'; c.lineWidth = 0.7;      // craquelure
    for (let n = 0; n < 70; n++) { let x = r() * W, y = r() * Hh; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 5; q++) { x += (r() - 0.5) * 26; y += (r() - 0.5) * 26; c.lineTo(x, y); } c.stroke(); }
    { const sh = c.createLinearGradient(0, 0, 0, Hh * 0.4); sh.addColorStop(0, 'rgba(255,250,235,0.07)'); sh.addColorStop(1, 'rgba(255,250,235,0)'); c.fillStyle = sh; c.fillRect(0, 0, W, Hh * 0.4); }      // (a soft sheen on the varnish, from the picture light)
  });
  PAINT_T.set(i, t); return t;
}

// mirror everything added since `mark` across x = c2 / 2 (geometry, meshes, instances, colliders, blockers, spawns, lights)
// The lake on the right as you walk out of the garden door (beyond the raised deck): a wide sheet of moving water
// with a curving shore, a muddy beach line, reed beds, lily pads with flowers, a wooden jetty with a rowing boat
// tied up, ducks and a pair of swans, and trees and bushes round the far shore fading into the haze.
function buildLake(k, scene) {
  const cx = -34, cz = 39, pts = [];
  for (let i = 0; i < 72; i++) { const t = i / 72 * Math.PI * 2, x = cx + 23 * Math.cos(t) * (1 + 0.08 * Math.sin(3 * t + 1)), z = cz + 22 * Math.sin(t) * (1 + 0.07 * Math.cos(5 * t)); pts.push([Math.min(x, -11.35), z]); }
  const shape = (scale, y, mat) => { const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(cx + (x - cx) * scale, -(cz + (z - cz) * scale)))); const g = new THREE.ShapeGeometry(sh, 4); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat); m.position.y = y; scene.add(m); return m; };
  shape(1.035, -0.3, new THREE.MeshLambertMaterial({ color: 0x7a6a4e }));                                                   // the muddy shore
  shape(1.0, -0.25, waterMaterial({ deep: 0x14302c, shallow: 0x46706a, flow: 0.02, scale: 0.35 }));                       // the water
  let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const P = (geo, col, pos, rot = [0, 0, 0]) => k.parts.push(part(geo, col, pos, rot));
  // reed beds round the shore (not along the deck side, which has its own)
  for (let i = 0; i < pts.length; i += 2) { const [x, z] = pts[i]; if (x > -12) continue; if (r() < 0.35) continue;
    for (let j = 0; j < 14; j++) { const h = 0.7 + r() * 0.9, px = x + (r() - 0.5) * 1.6, pz = z + (r() - 0.5) * 1.6; P(new THREE.BoxGeometry(0.02, h, 0.05), [0x6a9a3a, 0x8aa84a, 0x5a8a2a, 0xa8b860][j % 4], [px, h / 2 - 0.25, pz], [(r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4]);
      if (j % 5 === 0) P(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 6), 0x5a3a20, [px, h - 0.2, pz]); } }                       // bulrush heads
  // lily pads with flowers
  for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 0.35 + r() * 0.55, x = cx + Math.cos(a) * 21 * d, z = cz + Math.sin(a) * 20 * d; if (x > -13) continue;
    for (let j = 0; j < 4; j++) { const g = new THREE.CircleGeometry(0.22 + r() * 0.15, 12, 0.4, Math.PI * 2 - 0.4); g.rotateX(-Math.PI / 2); P(g, [0x2e6a26, 0x3a7a2e, 0x4a8a34][j % 3], [x + (r() - 0.5) * 1.2, -0.24, z + (r() - 0.5) * 1.2], [0, r() * 6, 0]); }
    if (r() < 0.4) { const fx = x + 0.2, fz = z; for (let p2 = 0; p2 < 6; p2++) P(new THREE.SphereGeometry(0.05, 6, 4), p2 % 2 ? 0xf4f0f4 : 0xf2b8d0, [fx + Math.cos(p2) * 0.05, -0.2, fz + Math.sin(p2) * 0.05], [0, 0, 0]); P(new THREE.SphereGeometry(0.03, 6, 4), 0xffd400, [fx, -0.17, fz]); } }
  // the jetty out from the bottom of the raised deck, a rowing boat tied up beside it
  { const z0 = 32.0, x0 = -11.4, x1 = -17.5;
    for (let x = x0; x > x1; x -= 0.16) P(new THREE.BoxGeometry(0.14, 0.05, 1.4), x * 7 % 2 > 1 ? 0x6a5040 : 0x5e4636, [x, -0.02, z0]);
    for (let x = x0 - 0.2; x > x1; x -= 1.5) for (const dz of [-0.65, 0.65]) P(new THREE.CylinderGeometry(0.07, 0.08, 0.9, 8), 0x3a2a1e, [x, -0.4, z0 + dz]);
    for (const dz of [-0.66, 0.66]) { P(new THREE.BoxGeometry(x0 - x1, 0.06, 0.06), 0x4a3a2e, [(x0 + x1) / 2, 0.9, z0 + dz]); for (let x = x0; x > x1; x -= 1.2) P(new THREE.BoxGeometry(0.07, 0.95, 0.07), 0x3a2a1e, [x, 0.45, z0 + dz]); }
    const bx = x1 + 1.2, bz = z0 + 1.6, hull = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); hull.scale(1.5, 0.45, 0.55);   // the rowing boat
    P(hull, 0x2a5a8a, [bx, -0.05, bz], [Math.PI, 0.1, 0]); const inner = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); inner.scale(1.42, 0.38, 0.5); P(inner, 0x8a6a48, [bx, -0.0, bz], [Math.PI, 0.1, 0]);
    for (const dx of [-0.6, 0.4]) P(new THREE.BoxGeometry(0.2, 0.04, 0.95), 0x8a6a48, [bx + dx, 0.08, bz], [0, 0.1, 0]);
    for (const sd2 of [-1, 1]) P(new THREE.BoxGeometry(1.6, 0.03, 0.06), 0xb8986a, [bx + 0.1, 0.12, bz + sd2 * 0.45], [0, 0.1 + sd2 * 0.3, -0.15]);   // oars
    P(new THREE.CylinderGeometry(0.01, 0.01, 1.4, 4), 0xd8c8a0, [bx + 0.8, 0.0, bz - 0.8], [0, 0, 1.2]);
    { const m = k.label('CANVEY LAKE — NO SWIMMING (RONNIE, THAT MEANS YOU)', 0.9, 0.36, [-11.3, 1.25, z0 + 1.0], [0, -Math.PI / 2, 0], { bg: '#1b3a2a', fg: '#fff', border: '#d4af37', size: 34 }), [bw, bh] = m.userData.size;
      k.box(0.018, bh + 0.03, bw + 0.03, -11.3 + 0.011, 1.25, z0 + 1.0, 0x2a2420); k.cyl(0.035, 0.04, 1.25 + bh / 2, -11.3 + 0.055, (1.25 + bh / 2) / 2, z0 + 1.0, 0x4a3a2a, 10, { block: true }); }   // (a board on a post, not a sign hanging in the air)
    P(new THREE.BoxGeometry(0.08, 1.5, 0.08), 0x3a2a1e, [-11.25, 0.5, z0 + 1.0]); }
  // ducks and a pair of swans
  const bird = (x, z, s2, body, head, beak, ry) => { const g = new THREE.SphereGeometry(0.16 * s2, 10, 6); g.scale(1.3, 0.7, 0.8); P(g, body, [x, -0.2 + 0.06 * s2, z], [0, ry, 0]);
    const nx = x + Math.cos(-ry) * 0.18 * s2, nz = z + Math.sin(-ry) * 0.18 * s2; P(new THREE.CylinderGeometry(0.03 * s2, 0.04 * s2, (s2 > 1.5 ? 0.35 : 0.12) * s2, 6), body, [nx, -0.1 + (s2 > 1.5 ? 0.18 : 0.08) * s2, nz]);
    const hx = nx + Math.cos(-ry) * 0.04 * s2, hz = nz + Math.sin(-ry) * 0.04 * s2, hy = -0.08 + (s2 > 1.5 ? 0.38 : 0.16) * s2; P(new THREE.SphereGeometry(0.06 * s2, 8, 6), head, [hx, hy, hz]);
    P(new THREE.ConeGeometry(0.02 * s2, 0.07 * s2, 6), beak, [hx + Math.cos(-ry) * 0.07 * s2, hy - 0.01, hz + Math.sin(-ry) * 0.07 * s2], [0, 0, -Math.PI / 2 + 0], ); };
  for (const [x, z, ry] of [[-16, 26, 0.5], [-16.8, 26.6, 0.8], [-17.4, 25.8, 0.2], [-15.2, 40, 2.4], [-15.9, 40.5, 2.0]]) bird(x, z, 1, [0x6a4a2a, 0x8a6a4a, 0x5a4a3a][Math.floor(Math.abs(x)) % 3], x > -16 ? 0x1e6a3a : 0x6a4a2a, 0xe8a020, ry);
  bird(-21, 34, 2.0, 0xf8f8f6, 0xf8f8f6, 0xe86a1a, 1.2); bird(-22.2, 34.8, 2.0, 0xf8f8f6, 0xf8f8f6, 0xe86a1a, 1.0);
  // trees and bushes round the far shore
  for (let i = 0; i < pts.length; i += 3) { const [x, z] = pts[i]; if (x > -14 && z < 45) continue; const ox = x + (x - cx) * 0.12, oz = z + (z - cz) * 0.12;
    if (i % 2) leafyBall(k, ox, 0.3, oz, 1.0 + r() * 0.6); else { k.cyl(0.2, 0.3, 3.4, ox, 1.5, oz, 0x5a4030, 8); leafyBall(k, ox, 4.0, oz, 2.0 + r() * 0.8); } }
}
// THE PATIO'S FURNITURE as its own piece (the picnic benches, round tables, their parasols, the barrels and planters
// round the outdoor bar): one mesh, its own parasols, and a note of its blocks, table tops and food spots, so a mode
// can clear the patio (the Boss Fight's beer-garden arena) and put it all back afterwards
const leafCards = (k) => (k.cards && [...k.cards.values()][0]) || [];      // (outdoor.js's leaf cards, merged at the end like k.parts)
function takePatio(k, scene, m) {
  const e = m.end, parts = k.parts.splice(m.p, e.p - m.p);
  for (const g of parts) if (!g.attributes.surf) { const c = g.attributes.color; tag(g, ...[].concat(guessKind(new THREE.Color(c.getX(0), c.getY(0), c.getZ(0)).getHex(), KNOWN))); }
  const mesh = meshOf(parts); mesh.name = 'patio furniture'; scene.add(mesh);
  const inst = [];
  { const lc = leafCards(k), cards = lc.splice(m.cd, e.cd - m.cd), mat = k.cards && [...k.cards.keys()][0];      // (the planters' leaves go with them)
    if (cards.length) { const lm = new THREE.Mesh(merge(cards), mat); lm.customDepthMaterial = mat.userData.depth; lm.castShadow = lm.receiveShadow = true; lm.onBeforeRender = mat.userData.tick; lm.name = 'patio leaves'; scene.add(lm); inst.push(lm); } }
  for (const [key, v] of k.inst || []) { const a = m.inst.get(key) || 0, b = e.inst.get(key) ?? v.list.length; if (b <= a) continue;
    const list = v.list.splice(a, b - a), im = new THREE.InstancedMesh(v.geo, v.mat, list.length); list.forEach((mm, i) => im.setMatrixAt(i, mm));
    im.instanceMatrix.needsUpdate = true; im.renderOrder = 2; im.name = 'patio parasols'; scene.add(im); inst.push(im); }
  return { mesh, inst, blockers: k.blockers.slice(m.b, e.b), colliders: k.colliders.slice(m.c, e.c), spawns: k.spawns.slice(m.s, e.s) };
}
function patioControl(room, P) {
  const nav = room.nav, box = P.blockers.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1) }), { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 });
  // (the walkable grid round the patio worked out again from what's there now: only those cells, not the whole level)
  const renav = () => { if (!nav) return; const pad = 0.28, c = nav.cell, near = room.blockers.filter(b => b.x1 > box.x0 - 1 && b.x0 < box.x1 + 1 && b.z1 > box.z0 - 1 && b.z0 < box.z1 + 1);
    for (let j = Math.max(0, Math.floor((box.z0 - 1 - nav.z0) / c)); j < Math.min(nav.nz, Math.ceil((box.z1 + 1 - nav.z0) / c)); j++)
      for (let i = Math.max(0, Math.floor((box.x0 - 1 - nav.x0) / c)); i < Math.min(nav.nx, Math.ceil((box.x1 + 1 - nav.x0) / c)); i++) {
        const x = nav.x0 + (i + 0.5) * c, z = nav.z0 + (j + 0.5) * c; let ok = true;
        for (const b of near) if (x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) { ok = false; break; }
        nav.free[j * nav.nx + i] = ok ? 1 : 0; } };
  const drop = (arr, list) => { for (const o of list) { const i = arr.indexOf(o); if (i >= 0) arr.splice(i, 1); } };
  let cleared = false;
  return { box,
    get cleared() { return cleared; },
    // stack it all away (true), or put it back (false). phys: the physics world (its solid blocks go and come back too)
    clear(on, phys = null) { on = !!on; if (on === cleared) return; cleared = on;
      P.mesh.visible = !on; for (const im of P.inst) im.visible = !on;
      if (on) { drop(room.blockers, P.blockers); drop(room.colliders, P.colliders); drop(room.spawns, P.spawns);
        if (phys && phys.removeBox) for (const b of P.blockers) phys.removeBox(b.x0, b.x1, b.z0, b.z1); }
      else { room.blockers.push(...P.blockers); room.colliders.push(...P.colliders); room.spawns.push(...P.spawns);
        if (phys && phys.addBox) for (const b of P.blockers) phys.addBox(b.x0, b.x1, b.z0, b.z1, b.y1); }
      renav(); } };
}
// move everything of the garden beyond z = zc back by dz (to widen the deck without re-laying the whole garden)
function shiftGarden(k, scene, mark, zc, dz) {
  const T = new THREE.Matrix4().makeTranslation(0, 0, dz), c = new THREE.Vector3();
  for (let i = mark.p; i < k.parts.length; i++) { const g = k.parts[i]; if (g.isStandIn || g.userData.keepZ) continue; g.computeBoundingBox(); g.boundingBox.getCenter(c); if (c.z > zc) { g.applyMatrix4(T); g.computeBoundingBox(); g.computeBoundingSphere(); } }
  { const lc = leafCards(k); for (let i = mark.cd; i < lc.length; i++) { const g = lc[i]; if (g.isStandIn) continue; g.computeBoundingBox(); g.boundingBox.getCenter(c); if (c.z > zc) g.applyMatrix4(T); } }
  for (const o of scene.children.slice(mark.o)) if (o.position.z > zc) o.position.z += dz;
  for (let i = mark.c; i < k.colliders.length; i++) { const cc = k.colliders[i]; if ((cc.min.z + cc.max.z) / 2 > zc) { cc.min.z += dz; cc.max.z += dz; } }
  for (let i = mark.b; i < k.blockers.length; i++) { const b = k.blockers[i]; if ((b.z0 + b.z1) / 2 > zc) { b.z0 += dz; b.z1 += dz; } }
  for (let i = mark.r; i < (k.boxRec || []).length; i++) { const r = k.boxRec[i]; if ((r.min[2] + r.max[2]) / 2 > zc) { r.min[2] += dz; r.max[2] += dz; } }
  for (let i = mark.s; i < k.spawns.length; i++) if (k.spawns[i].z > zc && !k.spawns[i].keepZ) k.spawns[i].z += dz;
  for (const f of (k.foliage || []).slice(mark.fo)) if ((f[1] + f[3]) / 2 > zc) { f[1] += dz; f[3] += dz; }
  for (let i = mark.l; i < (k.lights || []).length; i++) { const p = k.lights[i].l.position; if (p.z > zc) p.z += dz; }
  for (const [col, l] of k.lamps || []) for (let i = mark.lamps.get(col) || 0; i < l.length; i++) if (l[i][2] > zc) l[i][2] += dz;
  if (k.halos) for (let i = mark.halos; i < k.halos.list.length; i++) if (k.halos.list[i][2] > zc) k.halos.list[i][2] += dz;
  if (k.pools) for (let i = mark.pools; i < k.pools.list.length; i++) if (k.pools.list[i][2] > zc) k.pools.list[i][2] += dz;
  for (const [key, v] of k.inst || []) for (let i = mark.inst.get(key) || 0; i < v.list.length; i++) if (v.list[i].elements[14] > zc) v.list[i] = new THREE.Matrix4().multiplyMatrices(T, v.list[i]);
}
function mirrorGarden(k, scene, mark, c2) {
  const S = new THREE.Matrix4().makeScale(-1, 1, 1), T = new THREE.Matrix4().makeTranslation(c2, 0, 0), M = new THREE.Matrix4().multiplyMatrices(T, S);
  for (let i = mark.p; i < k.parts.length; i++) { const g = k.parts[i]; if (g.isStandIn) continue; g.applyMatrix4(M);
    for (const name in g.attributes) { const a = g.attributes[name], n = a.itemSize; for (let t = 0; t + 2 < a.count; t += 3) for (let c = 0; c < n; c++) { const v1 = a.array[(t + 1) * n + c]; a.array[(t + 1) * n + c] = a.array[(t + 2) * n + c]; a.array[(t + 2) * n + c] = v1; } a.needsUpdate = true; }
    g.computeBoundingBox(); g.computeBoundingSphere(); }
  { const lc = leafCards(k); for (let i = mark.cd; i < lc.length; i++) lc[i].applyMatrix4(M); }      // (two-sided: no need to turn the triangles round)
  for (const o of scene.children.slice(mark.o)) { o.position.x = c2 - o.position.x; o.rotation.y = -o.rotation.y; o.rotation.z = -o.rotation.z; o.scale.x *= -1; }
  for (let i = mark.c; i < k.colliders.length; i++) { const c = k.colliders[i], a = c.min.x; c.min.x = c2 - c.max.x; c.max.x = c2 - a; }
  for (let i = mark.b; i < k.blockers.length; i++) { const b = k.blockers[i], a = b.x0; b.x0 = c2 - b.x1; b.x1 = c2 - a; }
  for (let i = mark.r; i < (k.boxRec || []).length; i++) { const r = k.boxRec[i], a = r.min[0]; r.min[0] = c2 - r.max[0]; r.max[0] = c2 - a; }
  for (let i = mark.s; i < k.spawns.length; i++) k.spawns[i].x = c2 - k.spawns[i].x;
  for (const f of (k.foliage || []).slice(mark.fo)) { const a = f[0]; f[0] = c2 - f[2]; f[2] = c2 - a; }
  for (let i = mark.l; i < (k.lights || []).length; i++) k.lights[i].l.position.x = c2 - k.lights[i].l.position.x;
  for (const [c, l] of k.lamps || []) for (let i = mark.lamps.get(c) || 0; i < l.length; i++) l[i][0] = c2 - l[i][0];
  if (k.halos) for (let i = mark.halos; i < k.halos.list.length; i++) k.halos.list[i][0] = c2 - k.halos.list[i][0];
  if (k.pools) for (let i = mark.pools; i < k.pools.list.length; i++) k.pools.list[i][0] = c2 - k.pools.list[i][0];
  for (const [key, v] of k.inst || []) for (let i = mark.inst.get(key) || 0; i < v.list.length; i++) v.list[i] = new THREE.Matrix4().multiplyMatrices(M, v.list[i]).multiply(S);
}

// ---------------------------------------------------------------- snacks on the back bar
// W: the wall side of the counter (it faces -x, out to W - 0.55, top at 0.88); zs: the three display boxes; zt: the
// trays; zr: the radio. Every packet is a real puffed pillow with crimped ends and a printed front, standing in an
// open cardboard box with its printed lid folded down the front.
function barSnacks(k, R, W, zs, zt, zr) {
  const TOP = 0.92, xc = W - 0.27;
  // (food doesn't turn up on top of them: the spawn points along this stretch of counter go)
  { const z0 = zs[0] - 0.25, z1 = zr + 0.2; for (let i = k.spawns.length - 1; i >= 0; i--) { const v = k.spawns[i]; if (v.x > W - 0.6 && v.x < W && v.y < 1.2 && v.z > z0 && v.z < z1) k.spawns.splice(i, 1); } }
  const FL = [['READY SALTED', '#c8102e', 'CRISPS'], ['SALT & VINEGAR', '#1e5aa8', 'CRISPS'], ['DRY ROASTED', '#d4a017', 'PEANUTS']];
  const packetGeo = (w, h, t) => {            // upright: printed front on +z, crimped top and bottom
    const g = new THREE.BoxGeometry(w, h, t, 6, 12, 2), p = g.attributes.position;
    { const n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < u.count; i++) if (Math.abs(n.getZ(i)) < 0.5) u.setXY(i, 0.03, 0.5); }      // (the edges and the crimps: the packet's own colour, not the whole print squeezed into a sliver)
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = Math.min(1, Math.abs(y) / (h / 2));
      let q = 1 - Math.pow(e, 5); q *= 1 - 0.4 * Math.pow(Math.abs(x) / (w / 2), 4);
      p.setZ(i, z * Math.max(0.08, q)); if (e > 0.88) p.setX(i, x * (1 + 0.05 * Math.sin(x * 700))); }
    g.computeVertexNormals(); return g; };
  const packTex = ([flav, col, kind]) => canvasTex(128, 192, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.25)'; for (let x = 0; x < w; x += 5) { g.fillRect(x, 0, 2, 14); g.fillRect(x, h - 14, 2, 14); }
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(w / 2, 62, 54, 30, -0.12, 0, 7); g.fill();
    g.fillStyle = col; g.font = `900 ${kind === 'PEANUTS' ? 22 : 26}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kind, w / 2, 62, 100);
    if (kind === 'PEANUTS') for (let i = 0; i < 6; i++) { g.fillStyle = '#c8894a'; g.beginPath(); g.ellipse(26 + (i % 3) * 38, 112 + Math.floor(i / 3) * 22, 13, 8, i, 0, 7); g.fill(); }
    else for (let i = 0; i < 4; i++) { g.fillStyle = '#f2cf6a'; g.beginPath(); g.ellipse(24 + i * 27, 120, 14, 10, i, 0, 7); g.fill(); g.strokeStyle = 'rgba(150,100,20,0.5)'; g.lineWidth = 2; g.stroke(); }
    g.fillStyle = '#fff'; g.font = `900 13px ${FONT}`; g.fillText(flav, w / 2, 160, 116);
    const sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.25, 'rgba(255,255,255,0.3)'); sh.addColorStop(0.4, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  });
  const lidTex = ([flav, col, kind]) => canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#c9a675'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';      // (what's in it over the flavour, each as big as fits: never squashed)
    for (const [t, y, f0] of [[kind, 23, 24], [flav, 45, 17]]) { let f = f0; do { g.font = `900 ${f}px ${FONT}`; f--; } while (g.measureText(t).width > w - 28 && f > 8); g.fillText(t, w / 2, y); }
  });
  const CARD = 0xb08a5a, CARD_IN = 0x8a6a42, CUT = 0xd2b282;
  const P = (g, c, kd, gl, x, y, z, rot = [0, 0, 0]) => k.parts.push(sp(g, c, kd, [x, y, z], rot, { gloss: gl }));
  zs.forEach((z, i) => {
    const f = FL[i], nuts = f[2] === 'PEANUTS', BD = 0.26, BW = 0.3, BH = 0.1;
    // the display box (2.31.175): a base, sides cut on a slope from the tall back to the low front (the corrugation
    // showing on the cut edges), the back with its rounded header, a front lip, and the printed lid folded down
    P(bev(BD, 0.008, BW, 0.002), CARD_IN, KP, 0.1, xc, TOP + 0.004, z);
    const side = new THREE.Shape(); side.moveTo(-BD / 2, 0); side.lineTo(BD / 2, 0); side.lineTo(BD / 2, BH + 0.06); side.lineTo(-BD / 2, BH * 0.6); side.lineTo(-BD / 2, 0);
    for (const dz of [-BW / 2 + 0.003, BW / 2 - 0.003]) { const g = new THREE.ExtrudeGeometry(side, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1 }); g.deleteAttribute('uv'); g.translate(0, 0, -0.002);
      P(g, CARD, KP, 0.1, xc, TOP + 0.008, z + dz);
      const L = Math.hypot(BD, BH * 0.4 + 0.06), a = Math.atan2(BH * 0.4 + 0.06, BD); P(bev(L, 0.003, 0.0065, 0.001), CUT, KP, 0.1, xc, TOP + 0.008 + (BH * 0.6 + BH + 0.06) / 2, z + dz, [0, 0, a]); }   // the cut edge
    P(bev(0.006, BH + 0.06, BW, 0.002), CARD, KP, 0.1, xc + BD / 2 - 0.003, TOP + 0.008 + (BH + 0.06) / 2, z);                       // the back...
    { const hd = new THREE.Shape(); hd.absellipse(0, 0, BW / 2 - 0.02, 0.05, 0, Math.PI, false); hd.lineTo(-BW / 2 + 0.02, 0);
      const g = new THREE.ExtrudeGeometry(hd, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1, curveSegments: 10 }); g.deleteAttribute('uv'); g.rotateY(Math.PI / 2); g.translate(0, 0, 0);
      P(g, f[1] === '#d4a017' ? 0xd4a017 : f[1] === '#1e5aa8' ? 0x1e5aa8 : 0xc8102e, KP, 0.15, xc + BD / 2 - 0.004, TOP + 0.008 + BH + 0.06, z); }   // ...and its printed header
    P(bev(0.006, BH * 0.6, BW, 0.002), CARD, KP, 0.1, xc - BD / 2 + 0.003, TOP + 0.008 + BH * 0.3, z);                              // the front lip
    { const lid = new THREE.Mesh(new THREE.PlaneGeometry(BW, 0.07), new THREE.MeshLambertMaterial({ map: lidTex(f) }));
      lid.position.set(xc - BD / 2 - 0.0015, TOP + 0.008 + 0.035, z); lid.rotation.y = -Math.PI / 2; lid.renderOrder = 1; k.scene.add(lid); }
    // the packets: two rows standing in it, leaning back a touch, the back row higher
    const geo = [], pw = nuts ? 0.075 : 0.09, ph = nuts ? 0.12 : 0.15;
    for (let r = 0; r < 2; r++) for (let j = 0; j < 3; j++) {
      const g = packetGeo(pw, ph, 0.035); g.rotateX(-0.22 - r * 0.05); g.rotateY(-Math.PI / 2 + (j - 1) * 0.06); g.computeBoundingBox();
      g.translate(xc - 0.06 + r * 0.1, TOP + 0.008 - g.boundingBox.min.y, z + (j - 1) * (BW - 0.03) / 3);
      geo.push(g); }
    const m = new THREE.Mesh(mergeGeometries(geo), new THREE.MeshLambertMaterial({ map: packTex(f) })); k.scene.add(m);
  });
  // a stack of round serving trays: pressed steel, a rolled rim, a raised ring, a cork mat on the top one
  for (let i = 0; i < 6; i++) P(lathe([[0, 0], [0.163, 0], [0.168, 0.006], [0.172, 0.011], [0.17, 0.013], [0.164, 0.009], [0.1, 0.004], [0.098, 0.006], [0.094, 0.004], [0, 0.003]], 28), i % 2 ? 0x2a2a2a : 0x3a3a3a, KM, 0.55, xc, TOP + i * 0.011, zt);
  P(lathe([[0, 0], [0.09, 0], [0.09, 0.003], [0, 0.003]], 24), 0x9a7a52, KP, 0.05, xc, TOP + 0.069, zt);
  // a little retro radio: a leatherette case with a chrome-ringed face, a printed speaker grille and dial, ridged knobs,
  // a strap handle on lugs, rubber feet and a telescopic aerial
  { const x = W - 0.16, rx = x - 0.061;
    for (const dz of [-0.08, 0.08]) for (const dx of [-0.04, 0.04]) P(lathe([[0, 0], [0.008, 0], [0.008, 0.004], [0, 0.004]], 8), 0x111111, KP, 0.3, x + dx, TOP, zr + dz);
    P(bev(0.12, 0.13, 0.22, 0.02, 3), 0x8a1a1a, KL, 0.4, x, TOP + 0.069, zr);
    const face = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#3a2a1a'; for (let yy = 16; yy < h - 10; yy += 10) for (let xx = 16; xx < 128; xx += 10) { g.beginPath(); g.arc(xx, yy, 3, 0, 7); g.fill(); }
      g.fillStyle = '#f6efd8'; g.fillRect(140, 18, 100, 44); g.strokeStyle = '#3a2a1a'; g.lineWidth = 2; g.strokeRect(140, 18, 100, 44);
      g.fillStyle = '#3a2a1a'; for (let t = 0; t < 10; t++) g.fillRect(146 + t * 10, 24, 1, t % 2 ? 8 : 14); g.fillStyle = '#c8102e'; g.fillRect(186, 20, 3, 40);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a2a1a'; g.font = `700 9px ${FONT}`;      // (the numbers under the dial's window, FM under them: inside the picture)
      ['88', '92', '96', '100', '104'].forEach((n, i) => g.fillText(n, 150 + i * 20, 72)); g.font = `900 10px ${FONT}`; g.fillText('FM', 190, 88); });
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.095), new THREE.MeshLambertMaterial({ map: face })); fm.position.set(rx - 0.0015, TOP + 0.069, zr); fm.rotation.y = -Math.PI / 2; k.scene.add(fm);
    { const fr = new THREE.Shape(); fr.moveTo(-0.1, -0.052); fr.lineTo(0.1, -0.052); fr.lineTo(0.1, 0.052); fr.lineTo(-0.1, 0.052); fr.lineTo(-0.1, -0.052);
      const hole = new THREE.Path(); hole.moveTo(-0.095, -0.0475); hole.lineTo(0.095, -0.0475); hole.lineTo(0.095, 0.0475); hole.lineTo(-0.095, 0.0475); hole.lineTo(-0.095, -0.0475); fr.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(fr, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1 }); g.deleteAttribute('uv'); g.rotateY(-Math.PI / 2);
      P(g, 0xd8dce0, KM, 0.85, rx + 0.001, TOP + 0.069, zr); }                                                                          // the chrome ring round the face
    for (const dz of [0.035, 0.07]) { P(lathe([[0, 0], [0.013, 0], [0.014, 0.004], [0.014, 0.012], [0.011, 0.016], [0, 0.017]], 14).rotateZ(Math.PI / 2), 0x222222, KP, 0.5, rx, TOP + 0.03, zr + dz);
      for (let r = 0; r < 10; r++) { const a = r / 10 * Math.PI * 2; P(bev(0.012, 0.002, 0.002, 0.0005), 0x333333, KP, 0.4, rx - 0.008, TOP + 0.03 + Math.sin(a) * 0.0142, zr + dz + Math.cos(a) * 0.0142); } }   // ridged knobs
    for (const dz of [-0.075, 0.075]) P(bev(0.03, 0.018, 0.016, 0.004), 0xc8ccd0, KM, 0.8, x, TOP + 0.137, zr + dz);                    // handle lugs
    P(new THREE.TorusGeometry(0.075, 0.007, 6, 18, Math.PI).rotateY(Math.PI / 2), 0x3a1010, KL, 0.35, x, TOP + 0.141, zr);              // the strap handle
    P(lathe([[0, 0], [0.006, 0], [0.006, 0.012], [0, 0.012]], 8), 0xc8ccd0, KM, 0.8, x + 0.03, TOP + 0.134, zr - 0.08);
    for (const [r0, L, o] of [[0.004, 0.12, 0], [0.003, 0.11, 0.11], [0.0022, 0.1, 0.21]]) { const g = new THREE.CylinderGeometry(r0, r0, L, 6); g.translate(0, L / 2 + o, 0); g.rotateX(-0.45); P(g, 0xc8ccd0, KM, 0.85, x + 0.03, TOP + 0.144, zr - 0.08); }
    P(new THREE.SphereGeometry(0.006, 8, 6), 0xc8ccd0, KM, 0.85, x + 0.03, TOP + 0.144 + 0.31 * Math.cos(0.45), zr - 0.08 - 0.31 * Math.sin(0.45));
  }
}

// Behind the restaurant and down the side of the pub: open land at the pub's own ground level (the "land all round" is
// lower), from the restaurant's back walls to the deck, the end of the stream and the lake, a grass bank sloping down
// under the lake's muddy shore. Shrubs along the walls, a hedge along the deck's open side, a couple of trees, long grass.
// Nobody walks here (it's outside the rooms: solid on the plan), so the hedge is the visible edge of the deck.
function backLand(k, scene) {
  const X0 = REST_BOUNDS.x0, X1 = GX0 + 0.05, Z0 = 2.5, Z1 = 34, NX = 40, NZ = 42;
  const lakeR = (x, z) => Math.hypot((x + 34) / 23, (z - 39) / 22);       // (buildLake's shore, without its wobble)
  const inStream = (x, z) => x > GX0 - 7.15 && z > 20.8 && z < 23.2;      // (the stream's channel past the deck: shifted 1m by the wider deck)
  const ht = (x, z, edge) => { if (edge) return -0.33; if (inStream(x, z)) return -0.35; if (x > -12.25 && z > 17.4) return -0.06;   // (under the reedy bank strip)
    const r = lakeR(x, z); return r < 1 ? -0.45 : r < 1.12 ? -0.45 + 0.44 * (r - 1) / 0.12 : -0.01; };
  // (ground.js: the bank's shape with gentle bumps of a few cm on top, flat at the edges, the stream, the lake's shore, the
  // reedy bank, under the restaurant and the pub)
  const flat = [{ x0: X(195) - 0.3, z0: Z0 - 1, x1: X1 + 1, z1: GZ, pad: 0.6 }, { x0: X(0) - 0.3, z0: Z(1060) - 0.3, x1: X(195), z1: Z(1190) + 0.3, pad: 0.8 },      // (and the restaurant's way in: a bump came up through its tiles) { x0: -12.25, z0: 17.4, x1: X1 + 1, z1: Z1 + 1, pad: 0.6 }, { x0: GX0 - 7.15, z0: 20.8, x1: X1 + 1, z1: 23.2, pad: 0.6 },
    ...Object.values(REST).map(P2 => ({ x0: Math.min(...P2.map(q => q[0])), z0: Math.min(...P2.map(q => q[1])), x1: Math.max(...P2.map(q => q[0])), z1: Math.max(...P2.map(q => q[1])), pad: 0.5 }))];
  const bl = groundPatch(k, { x0: X0, z0: Z0, x1: X1, z1: Z1, nx: NX, nz: NZ, y: (x, z) => ht(x, z, Math.abs(x - X0) < 1e-3 || Math.abs(z - Z1) < 1e-3), amp: 0.05, bias: 0.3, seed: 43, edge: { x0: 0.8, x1: 0.6, z1: 0.8 },
    mask: (x, z) => THREE.MathUtils.smoothstep(lakeR(x, z), 1.14, 1.3), flat, kind: 'rough', tile: 1.6 });
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const RESTP = Object.values(REST), restIn = (x, z) => { for (let i = 0; i < RESTP.length; i++) if (inPoly(RESTP[i], x, z)) return true; return false; };
  // shrubs along the restaurant's back walls and down the side of the pub, kept under the windows
  const along = (x0, z0, x1, z1, nx, nz) => { const L = Math.hypot(x1 - x0, z1 - z0); for (let t = 0.4; t < L - 0.4; t += 0.9 + r() * 1.1) { const R = 0.3 + r() * 0.25, x = x0 + (x1 - x0) * t / L + nx * (R + 0.5), z = z0 + (z1 - z0) * t / L + nz * (R + 0.5); const e = R + 0.2; if (![[-e, -e], [e, -e], [-e, e], [e, e], [0, 0]].some(([a, b]) => restIn(x + a, z + b) || (z + b < GZ && inside(x + a, z + b)))) leafyBall(k, x, R * 0.8, z, R, { n: 18, r: R * 0.4 }); } };   // (never through a wall: tests/foliagewalls)
  along(-17.6, 10.24, -27.38, 10.24, 0, 1); along(-14.4, 5.16, -17.6, 10.24, 0.85, 0.53); along(-27.38, 10.24, -29.2, 6.74, -0.89, 0.46); along(-29.2, 3.24, -39.0, 3.24, 0, 1);
  along(X(195) - 0.1, 5.4, X(195) - 0.1, GZ - 0.3, -1, 0);
  // the deck's open side: a clipped hedge (the edge you can see is the edge you can't walk past)
  leafyHedge(k, GX0 - 0.75, GZ + 0.25, GX0 - 0.05, 20.35, 1.15, { step: 0.26, r: 0.17, core: 0x467438, clean: true, coreTex: hedgeTex() });
  // the stream ends in a sleeper wall, with bushes over it
  k.box(0.14, 0.32, 2.3, GX0 - 7.1, -0.12, 22.0, 0x3a2a20); leafyBall(k, GX0 - 7.6, 0.45, 21.2, 0.55, { n: 22, r: 0.2 }); leafyBall(k, GX0 - 7.5, 0.4, 23.6, 0.5, { n: 20, r: 0.18 });
  // trees
  for (const [x, z, R] of [[-21.5, 14.5, 2.0], [-33.5, 9.0, 2.3], [-13.2, 13.2, 1.5]]) { k.cyl(0.16, 0.24, 3.0, x, 1.5, z, 0x5a4030, 8); leafyBall(k, x, 3.6, z, R); leafyBall(k, x + R * 0.4, 3.2, z - R * 0.3, R * 0.6); }
  // long grass over it (never in the water, or in any building: the restaurant, its entrance corridor, the pub; 25cm clear of their walls)
  const inBuilding = (x, z) => [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].some(([u, w]) => restIn(x + u, z + w) || inside(x + u, z + w));
  grassTufts(k, X0 + 1, Z0, X1 - 0.8, 26, 520, { y: (x, z) => -0.01 + bl.at(x, z), col: 0x6a9a3a, keep: (x, z) => !inBuilding(x, z) && !inStream(x, z) && lakeR(x, z) > 1.14 && !(x > -12.25 && z > 17.4) && !(x > X(195) - 0.3 && z < GZ) });
}
