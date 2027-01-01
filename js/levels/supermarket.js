// LIDL: the discount supermarket where Oliver works. Laid out from the floor plan:
//   (x east, z south; the shop floor is x -11..11, z -14.7..14.7, entrance foyer x 11..14.4)
//   back wall: MILK fridges (left), then more fridges (yoghurts, cheese, ham)
//   top half (all LOW, you can see over it): the freezer island, two MIDDLE AISLES of wire basket
//     bins full of special buys, a double-sided meat chiller; dairy fridges and MONSTER on the right wall
//   cross aisle with stacks of cola, drinks, crisps and chocolate at every aisle end
//   bottom half: ALCOHOL, TOILETRIES, CHOCOLATE SWEETS & CRISPS, VEG crates and a fruit & veg wall
//   front: self-checkout pen behind silver rails, tills 3 2 1, magazine shelves and a glass screen
//     between the entrance and the exit lane, tall windows onto the car park all along the front
//   the BAKERY: a wall of bins along the angled wall, and behind the glass the bake-off room with
//     its ovens and racks of bread; the back stock room (STAFF ONLY) behind the right-hand wall
// Mostly white, grey and black; prices and signs in blue and yellow; Lidl bags all over (pick one up).
import * as THREE from './three.js'; import { boxOf, made } from './standin.js';
import { Stock, priceTex } from './stock.js';
import { BRAND, PLUS, BY_KEY, CATS, priceLines, money } from './packaging.js';
import { Kit, floorWear, tileTex, canvasTex, FONT, streetViewTex } from './kit.js';
import { Dormant } from './dormant.js';
import { buildLidlExterior, lidlYard } from './lidlExterior.js';
import { lidlLogo as drawLogo } from '../brands.js';
import { NEW_ON } from '../newitems.js';
import { part } from '../geo.js';
import { moulding, tagAll, guessKind, reliefFromMaps, WOOD, METAL, GLAZE, PAINT, STONE } from './surface.js';
import { frame, FACE, bev, gondola, tongs, bagRack, multideck, headerBoard, glassDoors, wireBins, cardOnStick, pallet as palletFit, crate, hangingSign, bracket, rollCage, tallBin, MD_TOP, COL, selfCheckout, queueRail, tillCounter, swivelChair, basketStack, trolley, tillPole, magRack, glassScreen, flowerStand, doorFrame, swingGate, bakeryBin, wickerBasket, bakeryGlazing, deckOven as deckOvenFit, rackOven, provingCabinet, rackTrolley, bakeBench, benchDough, flourSack, cartonTape, packLoad, palletRack, palletTruck, staffTable, mugAndWrapper, lockerBank, stripDoorKit, wallDressing, firePoint, snapFrame, cctvDome, shopWindows } from './shopfit.js';
import { late, breath } from '../breath.js';
import { roomLight, roomAhead } from './roomlight.js';

const H = 4.0;
// what the shop's own colours are made of (anything else is guessed from its colour: surface.js guessKind)
const KNOWN = new Map([[0xe2dfd8, [6, 0.15]], [0xc6c9cd, [6, 0.35]], [0xdadcdf, [6, 0.4]], [0x26282c, [6, 0.3]], [0xfafafa, [6, 0.45]], [0xd8dce0, [4, 0.8]], [0xa8aeb6, [4, 0.6]],
  [0xc8ccd2, [4, 0.65]], [0x9aa0a6, [4, 0.6]], [0x9aa0a8, [4, 0.6]], [0x888888, [4, 0.55]], [0x777777, [4, 0.5]], [0xe8dcc0, [2, 0.05]], [0xd8c8a8, [2, 0.05]], [0x1e4ea8, [6, 0.4]], [0xffd400, [6, 0.4]]]);
// the angled bakery line (glass, with the bins in front of it) and the rooms
const G0 = [3.4, 2.62], G1 = [6.96, 7.1], G2 = [11.0, 8.17];
const INSIDE = [
  [[-11, -14.7], [3.4, -14.7], [3.4, 2.62], G1, G2, [11, 14.7], [-11, 14.7]],                    // shop floor
  [[3.4, -14.7], [8.5, -14.7], [8.5, -1.4], [3.4, -1.4]],                                        // stock room
  [[3.4, -1.4], [8.5, -1.4], [8.5, 4.6], [11, 4.6], [11, 8.17], G1, [3.4, 2.62]],                // bake-off room
  [[11, 9.0], [14.4, 9.0], [14.4, 14.7], [11, 14.7]],                                            // foyer
];
const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const pi = poly[i], pj = poly[j], xi = pi[0], zi = pi[1], xj = pj[0], zj = pj[1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const inside = (x, z) => { for (let i = 0; i < INSIDE.length; i++) if (inPoly(INSIDE[i], x, z)) return true; return false; };      // (no closure or array made per point: it's asked ~millions of times while the level's lit)

export async function buildSupermarket(scene) {
  const sceneStart = scene.children.length; if (!window.__rlPlain && !scene.userData.race) roomAhead('shop');
  const k = new Kit(scene, { x0: -11, x1: 14.4, z0: -14.7, z1: 14.7, y1: H });
  k.bakeIn = () => true; k.bakeSpec = true;      // (baked light from the strip lights: all of it is indoors)
  const WALL = 0xe2dfd8, BLUE = 0x1e4ea8, YEL = 0xffd400, RED = 0xe53935, SHELF = 0xc6c9cd, LEDGE = 0xdadcdf, BLACK = 0x26282c, STEEL = 0xa8aeb6, CHROME = 0xd8dce0, WHITE = 0xfafafa;
  const R = (x0, z0, x1, z1, h, y, color, opts) => k.box(Math.abs(x1 - x0), h, Math.abs(z1 - z0), (x0 + x1) / 2, y ?? h / 2, (z0 + z1) / 2, color, opts);
  const cartons = [];      // (cardboard boxes: their solid box as usual, drawn printed from the shop's atlas: see shopAtlas)
  const carton = (...a) => { R(...a); k.parts.pop(); const r = k.boxRec[k.boxRec.length - 1]; cartons.push({ r, col: a[6] }); cartonTape(k, r.min, r.max); };      // (taped up)
  const T2 = 0.08;
  const wallX = (x, z0, z1, h = H, c = WALL) => R(x - T2, z0 - T2, x + T2, z1 + T2, h, h / 2, c, { collide: true, block: true });
  const wallZ = (z, x0, x1, h = H, c = WALL) => R(x0 - T2, z - T2, x1 + T2, z + T2, h, h / 2, c, { collide: true, block: true });
  const signLog = [], sign = (t, w, h, pos, rot, o = {}) => { if (!o.tex) signLog.push({ t, w, h, size: o.size || 64, title: !!o.title }); return k.label(t, w, h, pos, rot, o); };      // (the words on each: tests/shopsigns)
  const blk = (x0, z0, x1, z1, y1 = 2) => k.blockers.push({ x0, x1, z0, z1, y1 });
  const col = (x0, y0, z0, x1, y1, z1) => k.colliders.push({ min: new THREE.Vector3(Math.min(x0, x1), y0, Math.min(z0, z1)), max: new THREE.Vector3(Math.max(x0, x1), y1, Math.max(z0, z1)) });
  // (a fixture made of detailed parts has no plain box: this records its solid core, so the walls' dressing stops at it
  // and the baked shading sees it, as it did the old box)
  const ghost = (x0, y0, z0, x1, y1, z1) => (k.boxRec = k.boxRec || []).push({ g: {}, color: -1, off: [0, 0, 0], min: [Math.min(x0, x1), y0, Math.min(z0, z1)], max: [Math.max(x0, x1), y1, Math.max(z0, z1)] });
  const BS = { bg: '#1e4ea8', fg: '#ffd400', border: '#ffd400', size: 54 };
  const hang = (t, x, z, w = 2.2, ry = 0) => {
    hangingSign(k, x, z, w, ry, H, H - 0.98);                                                                    // wires, grippers, the board in its frame
    sign(t, w, 0.45, [x + Math.sin(ry) * 0.012, H - 0.98, z + Math.cos(ry) * 0.012], [0, ry, 0], BS);
    sign(t, w, 0.45, [x - Math.sin(ry) * 0.012, H - 0.98, z - Math.cos(ry) * 0.012], [0, ry + Math.PI, 0], BS);
  };
  const glassMat = new THREE.MeshLambertMaterial({ color: 0xd8f0f8, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }); glassMat.userData.rlKind = 'glass';
  const glass = (x, y, z, w, h, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 3; scene.add(m); return m; };
  // grime (crumbs in the bakery's trays where bakes have been taken, finger marks and the odd wipe on the fridge doors):
  // quads on the surfaces, drawn together in one see-through mesh at the end (grimeMesh)
  const grime = [], gq = (o, a, b, cell) => grime.push({ o, a, b, cell });
  const stackSpots = [];      // (food spots on a stack or a bin's pile, and its stack: put on a product's top once the stock's built)
  const reachOut = [];      // (the backs of the fridges' shelves, out of reach in a headset: no extra food spots there, foods.js densify)
  let gs = 31; const rg = () => (gs = (gs * 16807) % 2147483647) / 2147483647;      // (its own dice: the rest of the shop is laid out as before)
  // finger marks on a bank's glass (its pane at x = gx facing dir along x) beside each door's handle, toward the door's
  // middle where a hand pushes, and now and then the swirl of a wipe; lx -> world z is zc - dir * lx (glassDoors' frame)
  const doorGrime = (gx, zc, dir, len, nd) => {
    const dw = len / nd;
    for (let i = 0; i < nd; i++) {
      const hinge = i % 2 ? 1 : -1, hx = -len / 2 + i * dw + dw / 2 - hinge * (dw / 2 - 0.08), w = 0.24 + rg() * 0.08, h = 0.3 + rg() * 0.12;
      const lx0 = hinge > 0 ? hx - 0.03 : hx + 0.03 - w, y0 = 0.9 + rg() * 0.1;
      gq([gx, y0, zc - dir * lx0], [0, 0, -dir * w], [0, h, 0], 1);
      if (rg() < 0.3) { const ww = 0.45 + rg() * 0.15, l0 = -len / 2 + i * dw + (dw - ww) / 2; gq([gx, 0.5 + rg() * 0.5, zc - dir * l0], [0, 0, -dir * ww], [0, ww, 0], 2); }
    }
  };
  const stock = new Stock(), PRICES = priceTex(), dorm = new Dormant();
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ================================================================ shell
  k.floor(-11, -14.7, 14.4, 14.7, tileTex('#d2d1cd', '#c9c8c4', '#a9a8a4', 64), 0.002, 1.2);      // (light grey, a shade down from white: the lights' sheen shows in it)
  k.floor(3.4, -14.7, 8.5, -1.4, tileTex('#9a9a96', '#8e8e8a', '#6e6e6a', 64), 0.003, 1.5);          // stock room concrete
  { const t = tileTex('#b84a32', '#a8442e', '#7a2e1e', 48); t.wrapS = t.wrapT = THREE.RepeatWrapping;        // bake-off room: red quarry tiles (only behind the glass)
    const g = new THREE.ShapeGeometry(new THREE.Shape(INSIDE[2].map(([x, z]) => new THREE.Vector2(x, z)))); g.rotateX(Math.PI / 2);
    const uv = g.attributes.uv, pa = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pa.getX(i) / 0.6, pa.getZ(i) / 0.6);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); m.position.y = 0.0035; scene.add(m); }
  if (late()) await breath(); k.floor(11, 9.0, 14.4, 14.7, tileTex('#7a7a78', '#707070', '#5a5a58', 64), 0.003, 1.0);           // foyer
  R(11.3, 10.0, 13.9, 13.9, 0.012, 0.007, 0x2a2a2a);
  wallZ(-14.7, -11, 8.5); wallX(-11, -14.7, 14.7); wallZ(14.7, 11, 14.4);
  // the front: wall above the windows, glass below (you can see out to the car park; still solid)
  R(-11 - T2, 14.7 - T2, 11, 14.7 + T2, H - 2.25, (H + 2.25) / 2, WALL); k.colliders.push({ min: new THREE.Vector3(-11 - T2, 0, 14.7 - T2), max: new THREE.Vector3(11, 2.25, 14.7 + T2) }); k.blockers.push({ x0: -11 - T2, x1: 11, z0: 14.7 - T2, z1: 14.7 + T2, y1: 2.25 });
  // the right-hand wall: the stock room behind it (strip-curtain door off the meat aisle), the bake-off room after it
  wallX(3.4, -14.7, -5.3); wallX(3.4, -3.9, G0[1]); R(3.32, -5.3, 3.48, -3.9, H - 2.3, 2.3 + (H - 2.3) / 2, WALL);
  // the STAFF ONLY doorway: steel frame with buffer rails, a rail of overlapping clear PVC strips (slightly swung),
  // a lit sign box over it, notices, a keypad, yellow-and-black hazard tape on the floor, a cage trolley and a bin by it
  { const sx = 3.32, za = -5.3, zb = -3.9, STL = 0xa8aeb6;
    const stripMat = new THREE.MeshLambertMaterial({ color: 0xcfe8f0, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const sg = new THREE.PlaneGeometry(0.2, 2.06);      // (a strip from each clip on the rail)
    for (let i = 0, z = -5.108; z < -4.08; z += 0.13, i++) { const m = new THREE.Mesh(sg, stripMat); m.position.set(3.4 + (i % 2 ? 0.012 : -0.012), 1.105, z); m.rotation.y = Math.PI / 2 + Math.sin(i * 1.7) * 0.18; m.rotation.z = Math.sin(i * 2.3) * 0.02; m.renderOrder = 3; scene.add(m); }
    if (late()) await breath(); stripDoorKit(frame(k, 3.4, -4.6, FACE.nx), 1.236, zb + 0.22 + 4.6, 1.35);      // jambs, buffers, head, strip rail and clips, the sign box, the keypad (the opening: the wall ends, -5.22 .. -3.98)
    // hazard tape across the floor at the threshold
    if (late()) await breath(); const tape = canvasTex(256, 32, (g, w, h) => { for (let x = -32; x < w + 32; x += 32) { g.fillStyle = '#ffd400'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x + 32, h); g.lineTo(x + 16, h); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 48, h); g.lineTo(x + 32, h); g.fill(); } });
    k.label('tape', zb - za, 0.1, [3.2, 0.006, (za + zb) / 2], [-Math.PI / 2, 0, Math.PI / 2], { tex: tape });
    // notices and a keypad beside it
    k.lamp(3.25, 1.43, zb + 0.22, 0x39ff14, 0.01, false);
    blk(3.17, za - 0.08, 3.55, -5.16, H); blk(3.17, -4.04, 3.55, zb + 0.08, H);
    // a cage trolley of stock waiting by the door, a tall bin
    const cz = za - 0.33, cp = frame(k, 2.975, cz, FACE.nx);      // (its open front to the shop)
    rollCage(cp, 0.54, 0.55, 1.45); col(2.7, 0.12, cz - 0.27, 3.25, 0.15, cz + 0.27);
    if (late()) await breath(); for (let i = 0; i < 6; i++) carton(2.73 + (i % 2) * 0.26, cz - 0.22, 2.97 + (i % 2) * 0.26, cz + 0.22, 0.3, 0.301 + Math.floor(i / 2) * 0.302, [0xc8a070, 0xd6b48a, 0xb8905a][i % 3]);
    blk(2.68, cz - 0.29, 3.27, cz + 0.29, 1.7);
    tallBin(frame(k, 3.03, zb + 0.11, FACE.nx)); blk(2.85, zb - 0.07, 3.21, zb + 0.29, 0.96); ghost(2.89, 0, zb - 0.02, 3.17, 0.8, zb + 0.24);
  }
  wallZ(-1.4, 3.4, 6.0); wallZ(-1.4, 7.0, 8.5); R(6.0, -1.48, 7.0, -1.32, H - 2.2, 2.2 + (H - 2.2) / 2, WALL);    // stock room | bake-off room (door)
  wallX(8.5, -14.7, 4.6); wallZ(4.6, 8.5, 11); wallX(11, 4.6, G2[1]);
  // everything outside the rooms is solid (merged into strips so it stays cheap)
  { const C = 0.3;
    for (let z = -14.7; z < 14.7 - 1e-6; z += C) { let s = null;
      for (let x = -11; x < 14.4 + C; x += C) { const solid = x < 14.4 && !inside(x + C / 2, z + C / 2); if (solid && s === null) s = x; if (!solid && s !== null) { blk(s, z, Math.min(x, 14.4), Math.min(z + C, 14.7), H); s = null; } } } }
  // the front wall onto the foyer: entrance (z 9.5..11.7) and exit (z 12.6..14.4) gaps
  wallX(11, G2[1], 9.5); wallX(11, 11.7, 12.6); wallX(11, 14.4, 14.54);
  for (const [z0, z1] of [[9.5, 11.7], [12.6, 14.4]]) { R(10.92, z0, 11.08, z1, H - 2.4, 2.4 + (H - 2.4) / 2, WALL); doorFrame(frame(k, 11, (z0 + z1) / 2, FACE.nx), z1 - z0, z0 < 10 ? 0.35 : 0);
    if (z0 < 10) for (const [a, b] of [[z0, z0 + 0.44], [z1 - 0.44, z1]]) { blk(10.92, a, 11.08, b, 2.4); col(10.92, 0, a, 11.08, 2.4, b); } }      // (its glass side panels: the way through is between them)
  if (late()) await breath(); sign('ENTRANCE', 1.4, 0.3, [10.88, 2.6, 10.6], [0, -Math.PI / 2, 0], BS); sign('EXIT', 1.0, 0.3, [10.88, 2.6, 13.5], [0, -Math.PI / 2, 0], { ...BS, bg: '#fff', fg: '#1e4ea8' });
  sign('NO ENTRY', 0.6, 0.25, [11.095, 2.7, 13.5], [0, Math.PI / 2, 0], { bg: '#c62828', fg: '#fff', border: null, size: 60 });
  if (late()) await breath(); queueRail(k, 10.63, 12.7, 10.63, 13.1); swingGate(frame(k, 10.63, 14.3, FACE.nz), 0.7); blk(9.9, 14.25, 10.68, 14.36, 1.05);      // the exit: a rail, a one-way gate standing open
  k.blockers.push({ x0: 10.55, x1: 10.7, z0: 12.62, z1: 13.1, y1: 1.0 });
  // the foyer: glass doors out to the car park, flowers along the wall
  // (the doors themselves are the outside's: lidlExterior.js; here the wall is open to them, lined, with a ramp up to the paving)
  wallZ(9.0, 11, 14.4); wallX(14.4, 9.0, 10.47); wallX(14.4, 13.13, 14.7); R(14.32, 10.55, 14.48, 13.05, H - 2.6, (H + 2.6) / 2, WALL);
  { const put = frame(k, 14.32, 11.8, FACE.px);      // (+z out through the opening; x along the wall, towards -z)
    for (const e of [-1, 1]) put(bev(0.02, 2.6, 0.25, 0.004), 0x3a3c40, METAL, 0.45, e * 1.24, 1.3, 0.125);
    put(bev(2.46, 0.02, 0.25, 0.004), 0x3a3c40, METAL, 0.45, 0, 2.59, 0.125);
    if (late()) await breath(); put(moulding([[0, 0], [0.28, 0], [0.28, 0.12], [0.26, 0.12]], 2.46), 0x8a8e94, METAL, 0.5, 0, 0, 0); }
  k.colliders.push({ min: new THREE.Vector3(14.32, 0, 10.55), max: new THREE.Vector3(14.6, 2.6, 13.05) }); blk(14.32, 10.55, 14.6, 13.05, 2.6);
  sign(BRAND, 2.2, 0.55, [14.305, 3.0, 11.8], [0, -Math.PI / 2, 0], { tex: logoTex(), glow: true });
  if (late()) await breath(); flowerStand(frame(k, 12.75, 9.425, 0), 3.1, 9); blk(11.2, 9.1, 14.3, 9.75, 0.3); ghost(11.2, 0, 9.1, 14.3, 0.1, 9.75);
  if (late()) await breath(); sign('FRESH FLOWERS £2.99 (RONNIE ATE THE DAFFODILS)', 2.4, 0.3, [12.8, 1.55, 9.1], [0, 0, 0], { bg: '#ffd400', fg: '#1e4ea8', border: null, size: 40 });
  // lights
  // (the lights themselves: LED panels set into the ceiling grid, built after the aisles are widened: ceilingPanels below)
  if (late()) await breath(); for (let x = -9.5; x <= 2.5; x += 3) for (let z = -12; z <= 13; z += 5) k.pool(x, 0, z, 3.2, 0xf4f8ff);
  k.bakeLamps = []; for (let x = -9.5; x <= 2.5; x += 3) for (let z = -13.5; z <= 13.5; z += 2.25) k.bakeLamps.push([widenX(x), H - 0.06, z, 0.4, 5]);   // (the strip lights, for the baked light falloff)
  for (let x = 4.5; x <= 10.5; x += 3) for (const z of [10, 12, 14]) k.bakeLamps.push([widenX(x), H - 0.06, z, 0.4, 5]);
  for (const [x, z] of [[5.5, 11], [8.5, 11.5], [12.7, 11.8]]) k.pool(x, 0, z, 3, 0xf4f8ff);
  R(-10.92, -14.6, -10.916, 14.6, 0.25, 2.9, BLUE); R(-10.92, -14.6, -10.916, 14.6, 0.08, 2.72, YEL);      // (painted on)
  R(-10.916, 14.616, 10.9, 14.62, 0.25, 3.1, BLUE); R(-10.916, 14.616, 10.9, 14.62, 0.08, 2.92, YEL);
  // tall windows all along the front: floor to head height, the car park outside
  { // (real glass: the car park outside is built in 3D, lidlExterior.js)
    for (let x = -10.6; x < 10.6; x += 2.4) {
      const w = Math.min(2.3, 10.8 - x - 0.05), cx = x + w / 2;
      glass(cx, 1.1, 14.59, w, 2.15, Math.PI); ghost(x - 0.04, 0, 14.52, x + 0.04, 2.1, 14.62);
    }
    shopWindows(frame(k, 0, 14.57, FACE.nz), 21.8, [...Array(Math.ceil(21.2 / 2.4)).keys()].map(i => -(-10.6 + i * 2.4)));      // mullions, caps, gaskets, head, sill
  }

  // ================================================================ shelving
  const LEVELS = [0.1, 0.55, 1.05, 1.5], CLEAR = [0.4, 0.45, 0.4, 0.36], SHADE = [0.84, 0.93, 0.97, 1];      // (the gap up to the next shelf; the light the shelf above leaves it)
  // a tall double-sided gondola run along z
  const spotsAlong = (a0, a1, step, off = 0) => { const a = []; for (let z = a0; z < a1; z += step) a.push(z + off); return a; };      // (where a run's food spots are: the front one's bought there, stock.js keep)
  const shelf = (x, z0, z1, left, right) => {
    const len = z1 - z0, zc = (z0 + z1) / 2;
    gondola(k, x, z0, z1, { levels: LEVELS });
    col(x - 0.25, 0, z0, x + 0.25, 1.8, z1); blk(x - 0.25, z0, x + 0.25, z1, 1.8); ghost(x - 0.22, 0, z0, x + 0.22, 1.8, z1);
    for (const [side, cats] of [[-1, left], [1, right]]) {
      LEVELS.forEach((y, li) => {
        col(x + side * 0.25, y - 0.0125, z0, x + side * 0.55, y + 0.015, z1);
        k.texBox(0.005, 0.033, len - 0.01, x + side * 0.5665, y - 0.0075, zc, PRICES, { tile: 0.5, fitV: true });      // (in the shelf's ticket channel)
        stock.addRun(cats[li], x + side * 0.455, y + 0.016, z0 + 0.05, z1 - 0.05, side, { back: x + side * 0.255, tick: [x + side * 0.569, y - 0.0075], clear: CLEAR[li], shade: SHADE[li], keep: li && cats[li] !== 'loaf' && cats[li] !== 'roll' ? spotsAlong(z0 + 0.4, z1 - 0.3, 0.55, li > 1 ? 0.2 : 0) : null });      // (faced up short of the lip, where the food goes; back to the spine)
      });
      for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.55) for (const [y, li] of [[0.62, 1], [1.12, 2], [1.57, 3]]) if (cats[li] !== 'loaf' && cats[li] !== 'roll') k.spawns.push(new THREE.Vector3(x + side * 0.505, y, z + (y > 1 ? 0.2 : 0)));      // (on the shelf's front lip, in front of the stock, not dropped into it: the bread and the loo roll fill theirs to the lip)
    }
    k.blockers.push({ x0: x - 0.56, x1: x + 0.56, z0, z1, y1: 1.8 });
  };
  const wallShelf = (x, z0, z1, dir, cats) => {
    const len = z1 - z0, zc = (z0 + z1) / 2;
    gondola(k, x, z0, z1, { sides: [dir], spine: 0.06, shelf: 0.46, base: 0.545, H: 2.0, levels: LEVELS });
    col(x - 0.06, 0, z0, x + 0.06, 2.0, z1); ghost(x - 0.06, 0, z0, x + 0.06, 2.0, z1);
    LEVELS.forEach((y, li) => { col(x + dir * 0.06, y - 0.0125, z0, x + dir * 0.46, y + 0.015, z1); k.texBox(0.005, 0.033, len - 0.01, x + dir * 0.4765, y - 0.0075, zc, PRICES, { tile: 0.5, fitV: true }); stock.addRun(cats[li], x + dir * 0.355, y + 0.016, z0 + 0.05, z1 - 0.05, dir, { back: x + dir * 0.065, tick: [x + dir * 0.479, y - 0.0075], clear: CLEAR[li], shade: SHADE[li], keep: li ? spotsAlong(z0 + 0.4, z1 - 0.3, 0.55) : null }); });
    for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.55) for (const y of [0.62, 1.12, 1.57]) k.spawns.push(new THREE.Vector3(x + dir * 0.415, y, z));      // (in front of the stock)
    k.blockers.push({ x0: Math.min(x, x + dir * 0.48), x1: Math.max(x, x + dir * 0.48), z0, z1, y1: 2 });
  };
  // an open multideck chiller along x (facing +z/-z) or along z (facing +x/-x); `tiers` 4 (tall) or 3 (low island)
  const chiller = (along, c, a0, a1, dir, cats, tag, s0 = 0.35) => {      // (s0: the first food spot along it)
    const len = a1 - a0, ac = (a0 + a1) / 2, ry = along === 'x' ? (dir > 0 ? FACE.pz : FACE.nz) : (dir > 0 ? FACE.px : FACE.nx);
    const W = (o, a) => along === 'x' ? [a, c + dir * o] : [c + dir * o, a];      // (a spot: o out from the back, a along)
    const box2 = (o0, o1, y0, y1, fn) => { const [xa, za] = W(o0, a0), [xb, zb] = W(o1, a1); fn(xa, y0, za, xb, y1, zb); };
    const TOP = MD_TOP, tiers = [0.35, 0.75, 1.15, 1.55];
    const [mx, mz] = W(0, ac); multideck(k, mx, mz, ry, len, tiers);
    box2(0, 0.06, 0, TOP - 0.1, ghost);      // (under 2.2m: not taken for a wall by the skirting) box2(0.06, 0.66, 0, 0.3, (...b) => { ghost(...b); col(...b); });
    tiers.forEach((y, li) => {
      box2(0.08, 0.58, y - 0.011, y + 0.011, col);
      const pc = c + dir * 0.5965, pz = y - 0.0105, run = 0.45, so = { back: c + dir * 0.085, tick: [c + dir * 0.599, pz], clear: li < 3 ? 0.355 : 0.4, shade: [0.86, 0.93, 0.97, 1][li], keep: spotsAlong(a0 + s0, a1 - 0.3, 0.6) };      // (faced up to 13cm short of the lip: the food's spot)
      if (along === 'x') { k.texBox(len - 0.1, 0.033, 0.005, ac, pz, pc, PRICES, { tile: 0.5, fitV: true }); stock.addRunX(cats[li], c + dir * run, y + 0.013, a0 + 0.05, a1 - 0.05, dir, so); }
      else { k.texBox(0.005, 0.033, len - 0.1, pc, pz, ac, PRICES, { tile: 0.5, fitV: true }); stock.addRun(cats[li], c + dir * run, y + 0.013, a0 + 0.05, a1 - 0.05, dir, so); }
      for (let a = a0 + s0; a < a1 - 0.3; a += 0.6) k.spawns.push(along === 'x' ? new THREE.Vector3(a, y + 0.07, c + dir * (run + 0.065)) : new THREE.Vector3(c + dir * (run + 0.065), y + 0.07, a));
    });
    for (let a = a0 + 1; a < a1; a += 2) k.lamp(along === 'x' ? a : c + dir * 0.5, 1.98, along === 'x' ? c + dir * 0.5 : a, 0xe0f4ff, 0.05, false);
    if (along === 'x') blk(a0, Math.min(c, c + dir * 0.68), a1, Math.max(c, c + dir * 0.68), TOP); else blk(Math.min(c, c + dir * 0.68), a0, Math.max(c, c + dir * 0.68), a1, TOP);
    if (tag) { const bw = Math.min(len - 0.2, 2.4); headerBoard(k, mx, mz, ry, bw, 0.36, TOP, 0.6);
      const [sx, sz] = W(0.6 + 0.0165, ac); sign(tag, bw - 0.2, 0.32, [sx, TOP + 0.28, sz], [0, ry, 0], BS); }
  };
  // a stack of one product on a half pallet at an aisle end: layers of it in their cardboard trays, the top layer
  // half sold, its price board (the product's own name and price) on a pole clipped to the pallet behind it
  const endStack = (x, z, key, dir) => {      // dir: which way it faces
    const d = BY_KEY.get(key), lh = d.dims[1] + 0.012, layers = Math.max(2, Math.min(4, Math.floor(0.62 / lh))), cz = z + dir * 0.17;
    const put = frame(k, x, cz, dir > 0 ? FACE.pz : FACE.nz);
    palletFit(put, 0, 0, 0.96, 0.32, 0, 0.08); col(x - 0.47, 0.06, cz - 0.15, x + 0.47, 0.08, cz + 0.15); ghost(x - 0.48, 0, cz - 0.16, x + 0.48, 0.08, cz + 0.16);
    stock.addStack(d.cat, x, cz, 0.88, 0.26, 0.085, layers, lh, dir, 0.1, { design: key, alongX: true, tray: { can: 1, bottle: 1, crisps: 3, choc: 1, wine: 0 }[d.cat] ?? 0, take: 0.3 });
    const top = 0.085 + layers * lh;
    // the pole up the back of the stack, clamped to the pallet's deck; the board over the stack in an aluminium frame
    const pz = -0.148, ph = top + 0.34 - 0.085;
    put(new THREE.CylinderGeometry(0.009, 0.009, ph, 8), 0x888c92, METAL, 0.6, 0, 0.085 + ph / 2, pz); put(bev(0.06, 0.03, 0.03, 0.004), 0x333333, PAINT, 0.3, 0, 0.1, pz);
    put(bev(0.52, 0.24, 0.02, 0.008), 0xffd400, PAINT, 0.35, 0, top + 0.21, pz + 0.02);
    for (const e of [-1, 1]) { put(bev(0.544, 0.012, 0.026, 0.004), 0xc8ccd0, METAL, 0.65, 0, top + 0.21 + e * 0.126, pz + 0.02); put(bev(0.012, 0.264, 0.026, 0.004), 0xc8ccd0, METAL, 0.65, e * 0.266, top + 0.21, pz + 0.02); }
    const pr = priceLines(d), txt = d.name + '  ' + (pr.kind === 'multi' ? pr.promo : pr.kind === 'plus' ? PLUS + ' ' + pr.promo : pr.main);
    sign(txt, 0.5, 0.22, [x, top + 0.21, cz + dir * (pz + 0.0315)], [0, dir > 0 ? 0 : Math.PI, 0], { bg: '#ffd400', fg: '#1e4ea8', border: null, size: 40 });
    { const v = new THREE.Vector3(x + 0.34, top + 0.1, cz - dir * 0.06); k.spawns.push(v); stackSpots.push([v, stock.stacks[stock.stacks.length - 1]]); }      // (food sits on the stack, at the back where it's still full: on a product there once it's built; its landing box is the products', stock.keepOut)
    blk(x - 0.48, cz - 0.16, x + 0.48, cz + 0.16, top);
  };

  // ---- back wall: MILK, then more fridges
  if (late()) await breath(); chiller('x', -14.62, -10.9, -6.1, 1, ['milk', 'milk', 'milk', 'yog'], 'MILK', 0.95);      // (its first metre is boxed in by the freezers' corner: no food you can't reach)
  if (late()) await breath(); chiller('x', -14.62, -6.0, 2.65, 1, ['meat', 'yog', 'yog', 'yog'], 'CHEESE, HAM & YOGHURTS');
  if (late()) await breath(); sign('MILK: 4 PINTS FOR £1.45 (RONNIE: "IS THAT ONE SERVING?")', 2.4, 0.4, [-8.5, 2.75, -14.61], [0, 0, 0], { bg: '#fff', fg: '#1e4ea8', border: '#ffd400', size: 40 });
  // ---- top half: all low, so you can see right over it
  const ZA0 = -12.3, ZA1 = -5.9, ZB0 = -3.5, ZB1 = 3.5;
  const AX = -7.7, BX = -4.5, CX = -1.3;
  // chest freezers along the left wall
  const chest = (x0, x1, z0, z1, dir) => {
    R(x0, z0, x1, z1, 0.85, 0.425, WHITE, { collide: true }); R(x0 - 0.02, z0, x1 + 0.02, z1, 0.08, 0.04, BLACK);
    R(x0 + 0.04, z0 + 0.04, x1 - 0.04, z1 - 0.04, 0.02, 0.87, 0xbfe3f5);
    const cx = (x0 + x1) / 2; stock.addStack('froze', cx, (z0 + z1) / 2, x1 - x0 - 0.2, z1 - z0 - 0.2, 0.5, 2, 0.06, dir, 0.17, { lie: true, loose: true });
    k.texBox(0.006, 0.05, z1 - z0, dir > 0 ? x1 + 0.005 : x0 - 0.005, 0.78, (z0 + z1) / 2, PRICES, { tile: 0.5, fitV: true });
    for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.6) k.spawns.push(new THREE.Vector3(cx, 0.95, z));
    blk(x0, z0, x1, z1, 0.9);
  };
  // tall upright freezers with glass doors: shelves of frozen food lit inside, a frosty glow, handles, a header strip
  const freezerBank = (x, z0, z1, dir, cats = ['froze', 'froze', 'froze', 'froze']) => {      // a bank against x (its back), doors facing dir (+1 / -1 along x)
    const D = 0.72, H2 = 2.15, len = z1 - z0, zc = (z0 + z1) / 2, fx = x + dir * D, SH = [0.35, 0.78, 1.21, 1.64], TO = D - 0.1;
    glassDoors(k, x, zc, dir > 0 ? FACE.px : FACE.nx, len, D, H2, { shelves: SH, shelfTo: TO });
    ghost(x, 0, z0, x + dir * 0.06, H2, z1); ghost(x, 0, z0, fx, 0.12, z1); ghost(x, H2, z0, fx, H2 + 0.08, z1);
    SH.forEach((y, li) => { col(x, y - 0.0125, z0 + 0.05, x + dir * (TO - 0.02), y + 0.0125, z1 - 0.05);
      stock.addRun(cats[li], x + dir * 0.49, y + 0.013, z0 + 0.08, z1 - 0.08, dir, { back: x + dir * 0.065, tick: [x + dir * (TO - 0.02 + 0.019), y - 0.0075], clear: li < 3 ? 0.38 : 0.3, shade: [0.86, 0.93, 0.97, 1][li], keep: spotsAlong(z0 + 0.4, z1 - 0.3, 0.7) });      // (from the liner to 11cm short of the lip: the food's spot)
      k.texBox(0.005, 0.033, len - 0.1, x + dir * (TO - 0.02 + 0.0165), y - 0.0075, zc, PRICES, { tile: 0.5, fitV: true });
      for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.7) k.spawns.push(new THREE.Vector3(x + dir * 0.55, y + 0.08, z));
      reachOut.push(new THREE.Box3(new THREE.Vector3(Math.min(x, x + dir * 0.4), y, z0), new THREE.Vector3(Math.max(x, x + dir * 0.4), y + 0.3, z1))); });
    // the glass in the doors (one pane for the bank: the frames hold it)
    const dh = H2 - 0.125, g = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.06, dh - 0.06), glassMat); g.position.set(fx + dir * 0.016, 0.12 + dh / 2, zc); g.rotation.y = dir * Math.PI / 2; g.renderOrder = 3; scene.add(g);
    doorGrime(fx + dir * 0.0175, zc, dir, len, Math.max(1, Math.round(len / 0.75)));
    for (let z = z0 + 0.4; z < z1; z += 0.9) k.lamp(fx - dir * 0.06, H2 - 0.12, z, 0xe0f4ff, 0.05, false);
    k.pool(fx + dir * 0.8, 0, zc, Math.min(4, len), 0xdff2ff);
    blk(Math.min(x, fx) - 0.02, z0, Math.max(x, fx) + 0.02, z1, H2 + 0.1);
  };
  if (late()) await breath(); freezerBank(-10.95, -13.6, -6.2, 1);
  // the freezer island: chest freezers back to back
  if (late()) await breath(); freezerBank(AX, ZA0, ZA1, -1); freezerBank(AX, ZA0, ZA1, 1);                          // the freezer aisle: tall, doors both sides
  // the MIDDLE AISLE: wire basket bins on a low plinth, special buys tipped in, price cards on sticks
  // (each bin's card: its own product's name and price, MIDDLE OF LIDL over it)
  const cards = new Map(), cardFor = (d) => cards.get(d.key) || cards.set(d.key, canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#ffd400'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, w, 30); g.fillStyle = '#fff'; g.font = `900 20px ${FONT}`; g.textAlign = 'center'; g.fillText('MIDDLE OF ' + BRAND, w / 2, 22, w - 12);
    g.font = `900 22px ${FONT}`; const tw = g.measureText(d.name).width, fs = tw > w - 16 ? Math.max(15, Math.floor(22 * (w - 16) / tw)) : 22;      // (a long name a size down, not squashed)
    g.fillStyle = '#1e4ea8'; g.font = `900 ${fs}px ${FONT}`; g.fillText(d.name, w / 2, 58, w - 12);
    g.fillStyle = '#e53935'; g.font = `900 40px ${FONT}`; g.fillText(money(d.price), w / 2, 106, w - 12); })).get(d.key);
  let bin = 0;
  const baskets = (x, z0, z1) => {
    const len = z1 - z0, zc = (z0 + z1) / 2, W = 1.1, FL = 0.42, TOPY = 0.92;
    const n = Math.max(2, Math.round(len / 1.25)), bl = len / n;
    wireBins(k, x, z0, z1, n, { W, FL, TOPY }); ghost(x - W / 2, 0, z0, x + W / 2, 0.12, z1);
    for (let i = 0; i < n; i++) {
      const b0 = z0 + i * bl + 0.03, b1 = b0 + bl - 0.06, bc = (b0 + b1) / 2;
      col(x - W / 2 + 0.03, FL - 0.006, b0, x + W / 2 - 0.03, FL + 0.006, b1);                                 // mesh floor
      for (const side of [-1, 1]) {
        // (one special buy a bin: its boxes tipped in any old how, the top of the pile picked over; the odd bin of loo roll)
        const d = rnd() < 0.18 ? BY_KEY.get(rnd() < 0.6 ? 'roll:loo' : 'roll:quilt') : CATS.buy[(bin++ * 7) % CATS.buy.length], h = d.dims[1];
        const L = Math.max(1, Math.min(3, Math.floor((TOPY - FL - 0.03) / (h + 0.01)))), top = FL + 0.01 + L * (h + 0.01);      // (up to just under the rim)
        stock.addStack(d.cat, x + side * 0.27, bc, 0.44, bl - 0.16, FL + 0.01, L, h + 0.01, side, 0.3, { design: d.key, loose: true, take: 0.45 });
        cardOnStick(k, x + side * (W / 2 - 0.05), TOPY, bc, side > 0 ? FACE.px : FACE.nx);
        sign('card', 0.34, 0.17, [x + side * (W / 2 - 0.05 + 0.0075), TOPY + 0.42, bc], [0, side * Math.PI / 2, 0], { tex: cardFor(d) });
        { const v = new THREE.Vector3(x + side * 0.27, top + 0.07, bc + (rnd() - 0.5) * 0.4); k.spawns.push(v); stackSpots.push([v, stock.stacks[stock.stacks.length - 1]]); }      // (food on top of the pile, as on a shelf: on a product there once it's built)
      }
    }
    blk(x - W / 2, z0, x + W / 2, z1, TOPY);
  };
  if (late()) await breath(); baskets(BX, ZA0, ZA1); baskets(CX, ZA0, ZA1);
  // the meat: a low double-sided chiller island
  if (late()) await breath(); freezerBank(0.85, ZA0 + 0.3, ZA1 - 0.3, -1, ['meat', 'meat', 'meat', 'meat']); freezerBank(0.85, ZA0 + 0.3, ZA1 - 0.3, 1, ['meat', 'yog', 'meat', 'yog']);   // tall glass-door fridges, both sides
  // the right-hand wall: dairy & salad fridges, the MONSTER fridge
  if (late()) await breath(); freezerBank(3.32, -11.9, -6.0, -1, ['yog', 'milk', 'meat', 'yog']);                   // dairy, salads & ready meals: glass-door fridges
  // the MONSTER fridge: black cabinet, lit green inside, three shelves packed with real cans behind a glass door
  { const x1 = 3.32, x0 = 2.7, z0 = -14.0, z1 = -12.3, zc = (z0 + z1) / 2, FH = 2.0;
    const SH = [0.16, 0.6, 1.04, 1.48], D = x1 - x0, dh = FH - 0.125;
    if (late()) await breath(); glassDoors(k, x1, zc, FACE.nx, z1 - z0, D, FH, { shelves: SH, shelfTo: D - 0.03, body: BLACK, liner: 0x0e2a12, header: 0x0a0a0a, doors: 2, frameCol: 0x111111, hdrH: 0.28 });
    ghost(x1 - 0.06, 0, z0, x1, FH, z1); ghost(x0, 0, z0, x1, 0.12, z1);
    SH.forEach(y => { col(x0 + 0.05, y - 0.0125, z0 + 0.06, x1 - 0.02, y + 0.0125, z1 - 0.06);
      stock.addRun('can', x0 + 0.17, y + 0.013, z0 + 0.1, z1 - 0.1, -1, { back: x1 - 0.065, tick: [x1 - 0.589, y - 0.0075], clear: 0.4, shade: 0.95, only: (d) => d.mon, keep: spotsAlong(z0 + 0.3, z1 - 0.2, 0.4) });      // (MONSTER only, rows of it back to the liner)
      k.texBox(0.005, 0.033, z1 - z0 - 0.12, x1 - 0.5865, y - 0.0075, zc, PRICES, { tile: 0.5, fitV: true });      // (in the shelf's ticket channel)
      for (let z = z0 + 0.3; z < z1 - 0.2; z += 0.4) k.spawns.push(new THREE.Vector3(x0 + 0.11, y + 0.1, z)); });
    for (const y of [0.45, 0.9, 1.35, 1.8]) k.lamp(x0 + 0.08, y, zc, 0x6aff4a, 0.05, false);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0 - 0.06, dh - 0.06), glassMat); gl.position.set(x0 - 0.016, 0.12 + dh / 2, zc); gl.rotation.y = -Math.PI / 2; gl.renderOrder = 3; scene.add(gl);
    doorGrime(x0 - 0.0175, zc, -1, z1 - z0, 2);      // (the most-opened doors in the shop)
    const hdr = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, w, h); g.fillStyle = '#39ff14'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MONSTER', w / 2, h / 2 + 2); g.strokeStyle = '#39ff14'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); });
    k.label('MONSTER', z1 - z0 - 0.1, 0.24, [x0 - 0.0315, FH + 0.2, zc], [0, -Math.PI / 2, 0], { tex: hdr, glow: true });
    blk(x0 - 0.06, z0, x1, z1, FH + 0.2);
  }
  k.pool(2.5, 0, -13.1, 2.4, 0x9fffb0);
  // ---- bottom half: alcohol, toiletries, chocolate sweets & crisps, veg
  // (bottom shelf to top; the heavy things low, the light ones up high)
  if (late()) await breath(); wallShelf(-10.86, ZB0, ZB1, 1, ['bottle', 'wine', 'wine', 'can']);
  if (late()) await breath(); shelf(AX, ZB0, ZB1, ['bottle', 'wine', 'wine', 'wine'], ['clean', 'clean', 'toil', 'toil']);
  if (late()) await breath(); shelf(BX, ZB0, ZB1, ['roll', 'toil', 'toil', 'roll'], ['biscuit', 'choc', 'sweets', 'crisps']);
  if (late()) await breath(); shelf(CX, ZB0, ZB1, ['crisps', 'choc', 'sweets', 'crisps'], ['tin', 'pasta', 'cereal', 'spread']);
  if (late()) await breath(); sign('ALCOHOL — CHALLENGE 25 (RONNIE: CHALLENGE 25 SAUSAGE ROLLS)', 2.4, 0.4, [-10.87, 2.45, 0], [0, Math.PI / 2, 0], { bg: '#fff', fg: '#1e4ea8', border: '#ffd400', size: 40 });
  // stacks at the ends of the aisles, along the cross aisle (and the front)
  if (late()) await breath(); endStack(AX, ZA1, 'can:zapp', 1); endStack(BX, ZA1, 'bottle:cola', 1); endStack(CX, ZA1, 'crisps:sharing', 1);
  if (late()) await breath(); endStack(AX, ZB0, 'choc:family', -1); endStack(BX, ZB0, 'can:cola', -1); endStack(CX, ZB0, 'wine:red', -1);
  if (late()) await breath(); endStack(AX, ZB1, 'bottle:still', 1); endStack(BX, ZB1, 'choc:milk', 1); endStack(CX, ZB1, 'crisps:tortilla', 1);
  // fruit and veg: black crates on stands, the produce itself real (pick it up... it's veg, Ronnie)
  const PRODUCE = { apple: 0.036, orange: 0.037, pear: 0.04, tomato: 0.03, pepper: 0.04, banana: 0.04, cucumber: 0.025, carrot: 0.03, broccoli: 0.05, cauliflower: 0.05, celery: 0.04, sprout: 0.02 };
  const fillCrate = (type, cx, cz, w, d, y, tilt = 0, rotY = 0) => {
    const m = { celery: 0.06, cucumber: 0.05, carrot: 0.035, banana: 0.04 }[type] || 0; w -= 2 * m; d -= 2 * m;      // (long ones turn any way: kept clear of the crate's sides)
    const r = PRODUCE[type] || 0.04, step = r * 2.05, nx = Math.max(1, Math.floor(w / step)), nz = Math.max(1, Math.floor(d / step));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const lx = -w / 2 + step * (i + 0.5), lz = -d / 2 + step * (j + 0.5), c = Math.cos(rotY), s = Math.sin(rotY);
      dorm.add(type, cx + lx * c + lz * s, y + r + lz * Math.sin(tilt) * 0, cz - lx * s + lz * c, rnd() * 6.28, 0);
    }
  };
  const crates = (x, z, w, d, types, rows) => {
    // a black steel display table: a top tray with a rolled edge, skirt panels, legs on levelling feet, a shelf below
    const put = frame(k, x, z, FACE.pz);
    put(bev(w, 0.04, d, 0.008), BLACK, PAINT, 0.35, 0, 0.64, 0);
    for (const e of [-1, 1]) { put(bev(w - 0.02, 0.5, 0.012, 0.004), 0x2e3034, PAINT, 0.35, 0, 0.37, e * (d / 2 - 0.016)); put(bev(0.012, 0.5, d - 0.04, 0.004), 0x2e3034, PAINT, 0.35, e * (w / 2 - 0.016), 0.37, 0); }
    for (const a of [-1, 1]) for (const e of [-1, 1]) { put(bev(0.04, 0.6, 0.04, 0.008), BLACK, PAINT, 0.4, a * (w / 2 - 0.02), 0.32, e * (d / 2 - 0.02)); put(new THREE.CylinderGeometry(0.022, 0.026, 0.02, 10), 0x444444, METAL, 0.5, a * (w / 2 - 0.02), 0.01, e * (d / 2 - 0.02)); }
    put(bev(w - 0.06, 0.1, 0.008, 0.003), 0x18191b, PAINT, 0.3, 0, 0.07, d / 2 - 0.03); put(bev(w - 0.06, 0.1, 0.008, 0.003), 0x18191b, PAINT, 0.3, 0, 0.07, -d / 2 + 0.03);
    col(x - w / 2, 0, z - d / 2, x + w / 2, 0.66, z + d / 2); blk(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0.66); ghost(x - w / 2 + 0.02, 0.02, z - d / 2 + 0.02, x + w / 2 - 0.02, 0.62, z + d / 2 - 0.02);
    const cw = w / 2, cd = d / rows;
    types.forEach((t, i) => { const cx = x - w / 4 + (i % 2) * cw, cz = z - d / 2 + cd / 2 + Math.floor(i / 2) * cd;
      crate(put, cx - x, cz - z, cw - 0.04, cd - 0.04, 0.66, 0.13);
      col(cx - cw / 2 + 0.03, 0.66, cz - cd / 2 + 0.03, cx + cw / 2 - 0.03, 0.68, cz + cd / 2 - 0.03);
      fillCrate(t, cx, cz, cw - 0.16, cd - 0.16, 0.68);
      const row = Math.floor(i / 2), col2 = i % 2;      // (its ticket: on the table's edge nearest it, the front, back or end)
      if (row === 0) stock.ticket('produce:' + t, cx, 0.64, z - d / 2 - 0.009, Math.PI);
      else if (row === rows - 1) stock.ticket('produce:' + t, cx, 0.64, z + d / 2 + 0.009, 0);
      else stock.ticket('produce:' + t, x + (col2 ? 1 : -1) * (w / 2 + 0.004), 0.64, cz, col2 ? Math.PI / 2 : -Math.PI / 2); });
    k.texBox(w - 0.02, 0.034, 0.005, x, 0.64, z + d / 2 + 0.0025, PRICES, { tile: 0.5, fitV: true }); k.texBox(w - 0.02, 0.034, 0.005, x, 0.64, z - d / 2 - 0.0025, PRICES, { tile: 0.5, fitV: true });
  };
  if (late()) await breath(); crates(0.95, -2.3, 0.95, 2.0, ['broccoli', 'carrot', 'cauliflower', 'pepper', 'cucumber', 'tomato'], 3);
  if (late()) await breath(); crates(0.95, 0.15, 0.95, 2.0, ['sprout', 'celery', 'pepper', 'carrot', 'broccoli', 'tomato'], 3);
  if (late()) await breath(); crates(0.95, 2.45, 0.95, 1.6, ['apple', 'orange', 'banana', 'pear'], 2);
  // the fruit & veg wall along the right-hand wall: three angled tiers of crates under a mirror
  { const x = 3.32, z0 = -3.6, z1 = 2.4, types = ['apple', 'orange', 'banana', 'pear', 'tomato', 'pepper', 'carrot', 'broccoli', 'cucumber', 'cauliflower'];
    // a black steel stand: base, uprights every bay, three shelves stepping back up the wall, crates on each
    const put = frame(k, x, (z0 + z1) / 2, FACE.nx), L = z1 - z0;      // (lz: out from the wall, -x; lx: +z)
    if (late()) await breath(); put(bev(L, 0.3, 0.75, 0.01), BLACK, PAINT, 0.35, 0, 0.15, 0.375); put(bev(L - 0.02, 0.06, 0.012, 0.004), 0x18191b, PAINT, 0.3, 0, 0.05, 0.75);
    k.blockers.push({ x0: x - 0.75, x1: x, z0, z1, y1: 0.3 }); blk(x - 0.8, z0, x, z1, 1.6); ghost(x - 0.75, 0, z0, x, 0.3, z1); ghost(x - 0.03, 0, z0, x, 1.6, z1 + 0.35);
    for (let a = -L / 2 + 0.02; a <= L / 2 - 0.02 + 1e-3; a += (L - 0.04) / 5) put(bev(0.04, 1.2, 0.04, 0.008), BLACK, PAINT, 0.4, a, 0.9, 0.02);
    if (late()) await breath(); [[0.42, 0.7], [0.82, 0.5], [1.2, 0.3]].forEach(([y, d], ti) => {
      put(bev(L, 0.04, d + 0.05, 0.008), 0x2a2c30, PAINT, 0.35, 0, y - 0.02, (d + 0.05) / 2); col(x - d - 0.05, y - 0.04, z0, x, y, z1);
      for (let a = -L / 2 + 0.3; a < L / 2; a += (L - 0.6) / 4) put(bracket(d, 0.12, 0.012), BLACK, PAINT, 0.4, a, y - 0.04, 0);
      k.texBox(0.005, 0.03, z1 - z0 - 0.02, x - d - 0.0528, y - 0.02, (z0 + z1) / 2, PRICES, { tile: 0.5, fitV: true });
      for (let z = z0, i = ti * 3; z < z1 - 0.3; z += 0.6, i++) { crate(put, z + 0.3 - (z0 + z1) / 2, d / 2 + 0.02, 0.54, d, y, 0.1); fillCrate(types[i % types.length], x - d / 2 - 0.02, z + 0.3, d - 0.14, 0.44, y + 0.02);
        stock.ticket('produce:' + types[i % types.length], x - d - 0.0593, y - 0.02, z + 0.3, -Math.PI / 2); }      // (its ticket in the tier's channel, under it)
    });
    // the mirror in a black frame over the top shelf
    if (late()) await breath(); put(bev(L, 0.68, 0.03, 0.01), BLACK, PAINT, 0.4, 0, 1.85, 0.015);
    k.label('mirror', z1 - z0 - 0.06, 0.6, [x - 0.0315, 1.85, (z0 + z1) / 2], [0, -Math.PI / 2, 0], { tex: mirrorTex(), glow: true });
    sign('FRESH FRUIT & VEG — RONNIE HAS NEVER BEEN IN THIS SECTION', 3.2, 0.35, [x - 0.03, 2.45, (z0 + z1) / 2], [0, -Math.PI / 2, 0], { bg: '#2e7d32', fg: '#fff', border: '#ffd400', size: 40 });
    k.spawns.push(new THREE.Vector3(x - 0.3, 1.45, -1.0));
  }
  sign('BANANAS: 5 FOR 50p (RONNIE: "WHAT\'S A BANANA?")', 0.9, 0.3, [0.95, 0.42, 3.256], [0, 0, 0], { bg: '#ffd400', fg: '#1e4ea8', border: null, size: 36 });
  // ---- the hanging aisle signs
  if (late()) await breath(); hang('FREEZERS', -9.0, -9.1, 1.8, 0); hang('MIDDLE AISLE', (AX + BX) / 2, -9.1, 2.0, 0); hang('MIDDLE AISLE', (BX + CX) / 2, -9.1, 2.0, 0); hang('FRESH MEAT', 2.2, -9.1, 1.6, 0);
  if (late()) await breath(); hang('ALCOHOL', -9.2, 0, 1.8, 0); hang('TOILETRIES & HOUSEHOLD', (AX + BX) / 2, 0, 2.6, 0); hang('CHOCOLATE, SWEETS & CRISPS', (BX + CX) / 2, 0, 2.6, 0); hang('FRUIT & VEG', 2.1, 0, 1.6, 0);
  if (late()) await breath(); { const t = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#ffd400'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, w, 40); g.fillRect(0, h - 40, w, 40); drawLogo(g, 118, h / 2, 150); g.fillStyle = '#1e4ea8'; g.font = `italic 900 100px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Middle of Lidl', 606, h / 2 + 4, 780); });      // (the logo, and the aisle's name as the shop writes it)
    const mx = (BX + CX) / 2, mz = -11.4; hangingSign(k, mx, mz, 3.64, 0, H, H - 0.95, 0.94);
    for (const ry of [0, Math.PI]) sign('MIDDLE OF ' + BRAND, 3.6, 0.9, [mx, H - 0.95, mz + (ry ? -0.0115 : 0.0115)], [0, ry, 0], { tex: t, glow: true }); }

  // ================================================================ the bakery: bins in front of the glass, the bake-off room behind
  const BAKE_TYPES = ['croissant', 'painchoc', 'muffin', 'swirl', 'icedbun', 'pretzel', 'doughnut', 'cookie', 'sausageroll'];
  const BAKE_SIZE = { croissant: 0.03, painchoc: 0.03, muffin: 0.038, swirl: 0.015, icedbun: 0.03, pretzel: 0.012, doughnut: 0.03, cookie: 0.01, sausageroll: 0.028, baguette: 0.025 };
  const BAKE_NAME = { croissant: 'CROISSANT 39p', painchoc: 'PAIN AU CHOC 45p', muffin: 'CHOC MUFFIN 69p', swirl: 'CINNAMON SWIRL 55p', icedbun: 'ICED BUN 49p', pretzel: 'PRETZEL 59p', doughnut: 'DOUGHNUT 35p', cookie: 'COOKIE 29p', sausageroll: 'SAUSAGE ROLL 49p', baguette: 'BAGUETTE 45p' };
  const bakeTags = {};
  // a bin's tag, the canvas the tag's own shape (0.3m by 0.075, the baguettes', or by 0.055: the words aren't stretched): the price
  // in a blue box, the name beside it as big as fits (smaller letters, never squashed: tests/signfit)
  const bakeTag = (t) => bakeTags[t] || (bakeTags[t] = canvasTex(t === 'baguette' ? 256 : 352, 64, (g, w, h) => {
    const [name, price] = BAKE_NAME[t].split(/ (?=\d+p$)/);
    g.fillStyle = '#ffd400'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle';
    g.font = `900 34px ${FONT}`; const pw = Math.ceil(g.measureText(price).width) + 18;
    g.fillStyle = '#1e4ea8'; g.fillRect(w - pw - 5, 5, pw, h - 10); g.fillStyle = '#ffd400'; g.textAlign = 'center'; g.fillText(price, w - 5 - pw / 2, h / 2 + 2);
    const room = w - pw - 22; let px = 32; g.font = `900 ${px}px ${FONT}`; while (px > 12 && g.measureText(name).width > room) g.font = `900 ${--px}px ${FONT}`;
    g.fillStyle = '#1e4ea8'; g.textAlign = 'left'; g.fillText(name, 9, h / 2 + 2);
  }));
  let bi = 0;
  // what's left in each tray of six by the afternoon (a few sold out), tongs and bags: see the bins
  const BAKE_LEFT = [6, 4, 2, 5, 3, 6, 1, 4, 5, 0, 3, 6, 2, 5];
  const bagTex = canvasTex(256, 224, (g, w, h) => {      // the front bag's print: Lidl's logo, FRESH BAKERY, baked in store
    g.fillStyle = '#c8a372'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,60,20,0.08)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
    drawLogo(g, w / 2, 66, 96);
    g.fillStyle = '#1e4ea8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 900 30px ${FONT}`; g.fillText('FRESH BAKERY', w / 2, 150, w - 24);
    g.font = `800 20px ${FONT}`; g.fillText('BAKED IN STORE', w / 2, 186, w - 24);
  });
  // how far the corner pillars (diamonds, 0.34 square turned 45 degrees) reach along a line going (ux, uz), and a margin
  const rP = (ux, uz) => { const t = Math.atan2(uz, ux) - Math.PI / 4; return 0.17 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))) + 0.05; };
  for (const [[ax, az], [bx, bz]] of [[G0, G1], [G1, G2]]) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux, ry = Math.atan2(-dz, dx);
    // the glass screen (with a header above it), a blue BAKERY band, bins along the front
    glass((ax + bx) / 2, 1.4, (az + bz) / 2, L, 2.8, ry);
    k.box(L + 0.1, H - 2.8, 0.16, (ax + bx) / 2, 2.8 + (H - 2.8) / 2, (az + bz) / 2, WALL, { rot: [0, ry, 0] }); (k.ceilCuts ||= []).push([ax, az, bx, bz, 0.08]);      // (the ceiling grid stops at it)
    if (late()) await breath(); bakeryGlazing(frame(k, (ax + bx) / 2, (az + bz) / 2, ry), L, Math.min(1.2, L), rP(ux, uz));      // shoe, head, posts with beads, the fascia
    for (const [px, pz] of ax === G0[0] ? [[ax, az], [bx, bz]] : [[bx, bz]]) { k.box(0.34, H, 0.34, px, H / 2, pz, WALL, { rot: [0, Math.PI / 4, 0] }); k.box(0.36, 0.3, 0.36, px, 3.0, pz, BLUE, { rot: [0, Math.PI / 4, 0] }); blk(px - 0.2, pz - 0.2, px + 0.2, pz + 0.2, H); }   // the corners
    for (let s = 0; s <= L; s += 0.18) { const x = ax + ux * s, z = az + uz * s; blk(x - 0.1, z - 0.1, x + 0.1, z + 0.1, H); }
    sign('BAKERY', 1.6, 0.4, [(ax + bx) / 2 + nx * 0.11, 3.0, (az + bz) / 2 + nz * 0.11], [0, ry, 0], BS);
    { const S = L - 2 * rP(ux, uz), np = Math.max(1, Math.round(S / Math.min(1.2, L))), am = -S / 2 + S * (Math.floor(np / 2) + 0.5) / np;      // (between two of bakeryGlazing's posts)
      sign('PLEASE USE THE TONGS AND A BAG — RONNIE, HANDS ARE NOT TONGS', 0.62, 0.3, [(ax + bx) / 2 + ux * am + nx * 0.004, 1.95, (az + bz) / 2 + uz * am + nz * 0.004], [0, ry, 0], { bg: '#fff3e0', fg: '#8a4a10', border: '#1e4ea8', size: 40 })
        .material.side = THREE.DoubleSide; }      // (a sticker on the glass: seen through it from behind as well)
    for (let t = 0.55; t < L - 0.45; t += 0.66) {      // (clear of the corner pillars)
      const x = ax + ux * t + nx * 0.3, z = az + uz * t + nz * 0.3, at = (lx, lz) => [x + ux * lx + nx * lz, z + uz * lx + nz * lz];
      const put = frame(k, x, z, ry);
      blk(x - 0.32, z - 0.32, x + 0.32, z + 0.32, 1.42);
      if (bi % 5 === 4) {           // a tall basket of baguettes standing up
        bakeryBin(put, []); wickerBasket(put, 0.54, 0.46, 0.42, 0.3);
        for (let i = 0; i < 6; i++) { const [px, pz] = at(-0.2 + (i % 3) * 0.2, -0.08 + Math.floor(i / 3) * 0.16); dorm.add('baguette', px, 0.85 + (i % 2) * 0.05, pz, ry, 0, 0, Math.PI / 2 - 0.15 + (i % 3) * 0.1); }
        sign('tag', 0.3, 0.075, [at(0, 0.2195)[0], 0.62, at(0, 0.2195)[1]], [0, ry, 0], { tex: bakeTag('baguette') });
      } else {
        bakeryBin(put, [0.35, 0.78, 1.2]);
        [0.35, 0.78, 1.2].forEach((y, ti) => {
          const type = BAKE_TYPES[(bi * 3 + ti) % BAKE_TYPES.length], h = BAKE_SIZE[type] || 0.03;
          k.colliders.push({ min: new THREE.Vector3(x - 0.2, y - 0.02, z - 0.2), max: new THREE.Vector3(x + 0.2, y + 0.012, z + 0.2) });
          // (taken from the front first: the back row's what's left; the dice are thrown for all six as before)
          const left = BAKE_LEFT[(bi * 3 + ti) % BAKE_LEFT.length], keep = new Set([0, 1, 2, 3, 4, 5].map(i => [i, Math.floor(i / 3) + rg() * 0.8]).sort((p, q) => p[1] - q[1]).slice(0, left).map(p => p[0]));
          for (let i = 0; i < 6; i++) { const [px, pz] = at(-0.18 + (i % 3) * 0.18, -0.1 + Math.floor(i / 3) * 0.2), turn = (rnd() - 0.5) * 0.6; if (keep.has(i)) dorm.add(type, px, y + 0.012 + h + (i % 2) * 0.004, pz, ry + turn, 0); }
          if (left < 6) {      // crumbs where they've been taken from (a quad on the tray, facing up)
            const cw = 0.46, cd = 0.34, [ox, oz] = at(-cw / 2 + (rg() - 0.5) * 0.04, cd / 2 + 0.01);
            gq([ox, y + 0.0108, oz], [ux * cw, 0, uz * cw], [-nx * cd, 0, -nz * cd], 0);
          }
          if (left <= 3 && bi % 4 === 1 && ti === 1) tongs(put, 0.02, y + 0.01, 0.13, Math.PI + 0.12, 0.07);      // (left in the tray by the last customer)
          sign('tag', 0.3, 0.055, [at(0, 0.2335)[0], y + 0.04, at(0, 0.2335)[1]], [0, ry, 0], { tex: bakeTag(type) });
        });
        // the tongs on the top, and paper bags on every third bin (the front one printed)
        if (bi % 4 !== 1) tongs(put, 0.1 + rg() * 0.06, 1.455, 0.06 + rg() * 0.08, (rg() - 0.5) * 0.5 + (rg() < 0.5 ? Math.PI : 0), 0.06 + rg() * 0.04);
        if (bi % 3 === 1) { bagRack(put, -0.15, 1.455, -0.11); const [px, pz] = at(-0.15, -0.1081); sign('bag', 0.14, 0.122, [px, 1.455 + 0.135, pz], [0, ry, 0], { tex: bagTex }); }
      }
      bi++;
    }
    k.lamp((ax + bx) / 2 + nx * 0.6, 2.4, (az + bz) / 2 + nz * 0.6, 0xffd8a0, 0.08);
  }
  sign('IN-STORE BAKERY — FRESH EVERY 2 HOURS (RONNIE: EVERY 2 MINUTES)', 3.4, 0.36, [8.9, 3.45, 7.74], [0, Math.atan2(-(G2[1] - G1[1]), G2[0] - G1[0]), 0], { bg: '#fff3e0', fg: '#8a4a10', border: '#ffd400', size: 40, glow: true });
  for (const [x, z] of [[4.4, 5.6], [8.5, 9.1]]) k.pool(x, 0, z, 2.4, 0xffd8a0);
  // the bake-off room: deck ovens glowing, rack trolleys of trays, a proving cabinet, the bench, flour
  { const STEEL2 = 0xc8ccd2, oven = ovenTex(), ovenTall = rackOvenTex();
    const deckOven = (x, z, ry) => {
      const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
      deckOvenFit(frame(k, x, z, ry)); { const p0 = at(-0.65, -0.41), p1 = at(0.65, 0.45); ghost(Math.min(p0[0], p1[0]), 0.28, Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), 1.9, Math.max(p0[1], p1[1])); }
      for (const y of [0.5, 1.0, 1.5]) { const [px, pz] = at(0, 0.455); k.label('oven', 1.1, 0.36, [px, y, pz], [0, ry, 0], { tex: oven, glow: true }); k.halo(px + s * 0.1, y, pz + c * 0.1, 0.9, 0xff9a40); }
      blk(x - 0.65, z - 0.65, x + 0.65, z + 0.65, 1.9);
    };
    if (late()) await breath(); deckOven(8.0, 0.0, -Math.PI / 2); deckOven(8.0, 1.5, -Math.PI / 2); deckOven(8.0, 3.0, -Math.PI / 2);
    if (late()) await breath(); deckOven(9.75, 5.12, 0);
    // a rack oven (tall, the door open a crack) and a proving cabinet against the stock-room wall
    rackOven(frame(k, 4.25, -0.76, 0)); blk(3.6, -1.32, 4.9, -0.2, 2.62); ghost(3.6, 0.1, -1.32, 4.9, 2.4, -0.2);
    k.label('oven', 0.7, 1.6, [4.1, 1.1, -0.1685], [0, 0, 0], { tex: ovenTall, glow: true }); k.halo(4.1, 1.1, 0.0, 1.4, 0xff9a40);      // (the window in its door)
    provingCabinet(frame(k, 5.5, -0.96, 0)); blk(5.1, -1.32, 5.9, -0.6, 2.0); ghost(5.1, 0.1, -1.32, 5.9, 2.0, -0.6);
    sign('PROVING', 0.4, 0.1, [5.44, 1.925, -0.5865], [0, 0, 0], { bg: '#fff', fg: '#111', border: null, size: 50 });
    // rack trolleys of trays (the bread on them is real too)
    const rack = (x, z, types) => {
      rackTrolley(frame(k, x, z, 0), [...Array(9).keys()].map(i => 0.2 + i * 0.17));
      for (let i = 0; i < 9; i++) { const y = 0.2 + i * 0.17; col(x - 0.3, y - 0.006, z - 0.35, x + 0.3, y + 0.006, z + 0.35);
        if (i % 2 === 0) { const type = types[(i / 2) % types.length]; for (let j = 0; j < 6; j++) dorm.add(type, x - 0.18 + (j % 3) * 0.18, y + 0.006 + (BAKE_SIZE[type] || 0.03), z - 0.2 + Math.floor(j / 3) * 0.3, rnd() * 6.28, 0); } }
      blk(x - 0.36, z - 0.41, x + 0.36, z + 0.41, 1.8);
    };
    if (late()) await breath(); rack(5.0, 1.5, ['croissant', 'painchoc', 'muffin']); rack(6.6, 3.4, ['swirl', 'icedbun', 'pretzel']); rack(9.3, 6.6, ['doughnut', 'croissant', 'cookie']);
    // the stainless bench with dough, a rolling pin, flour, baguettes cooling
    if (late()) await breath(); { const bp = frame(k, 6.4, 0.25, 0); bakeBench(bp, 1.6, 0.7); benchDough(bp, [[-0.5, -0.15], [-0.25, -0.15], [0, -0.15]], [0.35, -0.22], [-0.65, 0.15]); }
    col(5.6, 0.88, -0.1, 7.2, 0.92, 0.6); blk(5.6, -0.1, 7.2, 0.6, 0.92); ghost(5.6, 0.88, -0.1, 7.2, 0.92, 0.6);
    for (let i = 0; i < 4; i++) dorm.add('baguette', 6.2 + i * 0.05, 0.945, 0.45 - i * 0.06, 0.2, 0);
    for (const [x, z] of [[3.7, 1.6], [3.7, 2.1], [4.15, 1.75]]) flourSack(frame(k, x, z, 0.3));
    blk(3.5, 1.4, 4.4, 2.3, 0.7);
    if (late()) await breath(); sign('BAKE-OFF — RONNIE IS NOT ALLOWED BEHIND THE GLASS', 2.0, 0.3, [5.8, 2.6, -1.3], [0, 0, 0], { bg: '#fff3e0', fg: '#8a4a10', border: '#ffd400', size: 38 });
    if (late()) await breath(); for (const [x, z] of [[5.5, 1.0], [8.2, 1.5], [9.8, 6.2]]) { k.lamp(x, H - 0.05, z, 0xfff1d8, 0.1, true, 'down'); k.pool(x, 0, z, 2.6, 0xffd8a0); }
    k.light(6.2, 2.6, 2.0, 0xffb060, 3.5, 7);
    for (const z of [0.0, 1.5, 3.0]) k.spawns.push(new THREE.Vector3(6.4, 0.95, 0.2));
  }

  // ================================================================ front: self checkouts (silver rails), tills, magazines
  const RAIL = (x0, z0, x1, z1, panel) => { queueRail(k, x0, z0, x1, z1, panel); blk(Math.min(x0, x1) - 0.05, Math.min(z0, z1) - 0.05, Math.max(x0, x1) + 0.05, Math.max(z0, z1) + 0.05, 1.0); };
  RAIL(-10.86, 5.27, -7.67, 5.27);
  hangingSign(k, -9.3, 5.3, 2.6, 0, H, 2.4, 0.42, 0xffffff);      // (hung on wires like the aisle signs)
  sign('CUSTOMER SERVICE (RONNIE: PLEASE STOP ASKING FOR THE MANAGER\'S LUNCH)', 2.6, 0.35, [-9.3, 2.4, 5.312], [0, 0, 0], { bg: '#fff', fg: '#1e4ea8', border: '#ffd400', size: 36 });
  if (late()) await breath(); RAIL(-9.93, 6.6, -7.13, 6.6); RAIL(-7.13, 6.6, -7.13, 7.8); RAIL(-7.13, 7.8, -4.93, 7.8); RAIL(-4.93, 7.8, -4.93, 12.33, { a: 10.0 - 10.065, w: 1.9, h: 0.36, y: 0.73, side: -1, col: 0x111133 }); RAIL(-10.86, 7.8, -8.33, 7.8);
  if (late()) await breath(); const kiosk = (x, z, dir) => {      // dir: which way the customer stands (+x or -x of it)
    const yaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2, T = 0.32, put = frame(k, x, z, yaw), at = put.at;
    selfCheckout(put, T); col(x - 0.3, 0, z - 0.2, x + 0.3, 0.88, z + 0.2); ghost(x - 0.3, 0, z - 0.2, x + 0.3, 0.88, z + 0.2);
    { const m = k.label('scan', 0.42, 0.3, [0, 0, 0], [0, 0, 0], { tex: kioskTex(), glow: true }); const [px, pz] = at(0, -0.17 + 0.022 * Math.cos(T)); m.position.set(px, 1.42 + 0.022 * Math.sin(T), pz); m.rotation.order = 'YXZ'; m.rotation.set(-T, yaw, 0); }
    k.colliders.push({ min: new THREE.Vector3(Math.min(...[at(-0.66, -0.18)[0], at(-0.24, 0.22)[0]]), 0.6, Math.min(at(-0.66, -0.18)[1], at(-0.24, 0.22)[1])), max: new THREE.Vector3(Math.max(at(-0.66, -0.18)[0], at(-0.24, 0.22)[0]), 0.64, Math.max(at(-0.66, -0.18)[1], at(-0.24, 0.22)[1])) });
    blk(Math.min(at(-0.68, -0.33)[0], at(0.68, 0.33)[0]), Math.min(at(-0.68, -0.33)[1], at(0.68, 0.33)[1]), Math.max(at(-0.68, -0.33)[0], at(0.68, 0.33)[0]), Math.max(at(-0.68, -0.33)[1], at(0.68, 0.33)[1]), 0.9);      // (the body is 60cm deep, its service door on the front: all of it)
    k.spawns.push(new THREE.Vector3(at(-0.45, 0.02)[0], 0.7, at(-0.45, 0.02)[1]));
    { const [px, pz] = at(0.45, 0.02); dorm.add('lidlbag', px, 0.821 + 0.16, pz, yaw); }
  };
  if (late()) await breath(); for (const z of [9.0, 10.4, 11.8, 13.2]) { if (late()) await breath(); kiosk(-10.4, z, 1); }
  if (late()) await breath(); for (const z of [9.0, 10.4, 11.8]) kiosk(-5.65, z, -1);
  if (late()) await breath(); hang('SELF CHECKOUTS', -8.0, 10.6, 2.4, 0);
  sign('UNEXPECTED ITEM IN BAGGING AREA: RONNIE', 1.8, 0.3, [-4.8735, 0.73, 10.0], [0, Math.PI / 2, 0], { bg: '#003', fg: '#ff5252', border: null, size: 34, glow: true });
  if (late()) await breath(); [[-3.45, '3'], [-0.99, '2'], [1.53, '1']].forEach(([x, n]) => {
    tillCounter(k, x, 7.15, 12.3, 10.6); col(x - 0.4, 0, 7.15, x + 0.4, 0.85, 12.3); blk(x - 0.4, 7.15, x + 0.4, 12.3, 0.85); ghost(x - 0.4, 0, 7.15, x + 0.4, 0.85, 12.3);
    swivelChair(frame(k, x - 0.725, 11.05, FACE.px)); blk(x - 1.0, 10.7, x - 0.45, 11.4, 1.0);       // the cashier's seat
    tillPole(k, x + 0.345, 7.2, 0.862, 2.85, n === '3' ? { w: 0.9, h: 0.3, y: 2.35 } : null);      // (till 3 has Oliver's board on it too)
    sign(n, 0.42, 0.42, [x + 0.345, 2.85, 7.2115], [0, 0, 0], { bg: '#1e4ea8', fg: '#ffd400', border: '#ffd400', size: 200 });
    sign(n, 0.42, 0.42, [x + 0.345, 2.85, 7.1885], [0, Math.PI, 0], { bg: '#1e4ea8', fg: '#ffd400', border: '#ffd400', size: 200 });
    k.spawns.push(new THREE.Vector3(x, 0.95, 8.0), new THREE.Vector3(x, 0.95, 9.2));
    // sweets by the queue: a little one-sided gondola, four shelves on brackets, prices in their channels
    gondola(k, x + 0.675, 7.15, 8.2, { sides: [1], spine: 0.175, shelf: 0.375, base: 0.375, H: 1.2, levels: [0.1, 0.35, 0.7, 1.05], back: true });
    col(x + 0.5, 0, 7.15, x + 0.85, 1.43, 8.2); ghost(x + 0.52, 0, 7.15, x + 0.83, 1.2, 8.2);
    [0.1, 0.35, 0.7, 1.05].forEach((y, i) => { col(x + 0.85, y - 0.0125, 7.15, x + 1.05, y + 0.015, 8.2);
      k.texBox(0.005, 0.033, 0.95, x + 1.0665, y - 0.0075, 7.675, PRICES, { tile: 0.5, fitV: true });
      stock.addRun(['sweets', 'choc', 'sweets', 'choc'][i], x + 1.03, y + 0.016, 7.22, 8.13, 1, { back: x + 0.855, tick: [x + 1.069, y - 0.0075], clear: [0.21, 0.31, 0.31, 0.3][i], shade: [0.85, 0.93, 0.97, 1][i] }); });
    blk(x + 0.5, 7.15, x + 1.06, 8.2, 1.37);
    dorm.add('lidlbag', x - 0.19, 0.89 + 0.16, 11.9, 0.2); dorm.add('lidlbag', x + 0.19, 0.89 + 0.16, 11.45, -0.3);
  });
  if (late()) await breath(); sign('TILL 3: OLIVER (FILMING YOU)', 0.9, 0.3, [-3.105, 2.35, 7.2435], [0, 0, 0], { bg: '#fff', fg: '#1e4ea8', border: '#ffd400', size: 40 });
  // magazines: proper shelving (four sloping shelves, a magazine every 20cm, all of them throwable)
  const MAGS = NEW_ON ? 9 : 8;      // (the owner's own magazine too, when the new models are on: newitems.js)
  const magShelf = (x0, x1, z, sides) => {      // along x at z, faces -z and/or +z
    const len = x1 - x0, xc = (x0 + x1) / 2;
    magRack(frame(k, xc, z, 0), len, sides); col(x0, 0, z - 0.06, x1, 1.55, z + 0.06); ghost(x0, 0, z - 0.06, x1, 1.55, z + 0.06);
    for (const side of sides) [0.35, 0.7, 1.05, 1.4].forEach((y) => {
      col(x0, y - 0.01, z + side * 0.06, x1, y + 0.01, z + side * 0.28);
      k.texBox(len - 0.08, 0.033, 0.005, xc, y - 0.0125, z + side * 0.2915, PRICES, { tile: 0.5, fitV: true });      // (in the shelf's ticket channel)
      for (let x = x0 + 0.12; x < x1 - 0.08; x += 0.2) dorm.add('magazine', x, y + 0.02, z + side * 0.17, 0, Math.floor(rnd() * MAGS), side * 0.35, 0);
    });
    blk(x0, z - 0.3, x1, z + 0.3, 1.55);
  };
  magShelf(3.45, 7.0, 12.2, [1]);                 // magazines on the exit-lane side only
  { const x = 3.4, z0 = 8.3, z1 = 12.1, zc = (z0 + z1) / 2, len = z1 - z0;      // along the end of the tills, facing into the entrance and exit side
    if (late()) await breath(); magRack(frame(k, x, zc, FACE.px), len, [1]); col(x - 0.06, 0, z0, x + 0.06, 1.55, z1); ghost(x - 0.06, 0, z0, x + 0.06, 1.55, z1);
    if (late()) await breath(); [0.35, 0.7, 1.05, 1.4].forEach(y => { col(x + 0.06, y - 0.01, z0, x + 0.28, y + 0.01, z1);
      k.texBox(0.005, 0.033, len - 0.08, x + 0.2915, y - 0.0125, zc, PRICES, { tile: 0.5, fitV: true });
      for (let z = z0 + 0.12; z < z1 - 0.08; z += 0.2) dorm.add('magazine', x + 0.17, y + 0.02, z, 0, Math.floor(rnd() * MAGS), 0, -0.35); });
    blk(x - 0.06, z0, x + 0.3, z1, 1.55);
  }
  hang('MAGAZINES', 5.2, 12.2, 1.8, 0);
  // a clear glass screen (head height) between the entrance and the exit lane, up to the magazines
  { const x0 = 7.05, x1 = 10.85, z = 12.2;
    glass((x0 + x1) / 2, 0.95, z, x1 - x0, 1.8, 0);
    glassScreen(frame(k, (x0 + x1) / 2, z, 0), x1 - x0, 1.85);
    blk(x0, z - 0.06, x1, z + 0.06, 1.9);
  }
  sign('EXIT — RECEIPTS ARE CHECKED. RONNIE\'S RECEIPT IS 4 METRES LONG.', 2.6, 0.35, [8.0, 2.65, 14.61], [0, Math.PI, 0], { bg: '#fff', fg: '#111', border: '#1e4ea8', size: 36 });

  // ================================================================ Lidl bags lying about (pick one up: what's inside?)
  for (const [x, z, ry] of [[-6.1, -8.0, 0.4], [-2.9, 1.5, 2.0], [-9.0, -1.2, 1.0], [2.2, -9.5, 3.0], [-6.0, 4.6, 0.8], [5.0, 10.6, 2.4], [-9.3, -4.6, 1.6], [-2.9, -8.6, 2.2], [7.5, 9.8, 0.6]]) dorm.add('lidlbag', x, 0.16, z, ry);

  // ================================================================ the back stock room (STAFF ONLY)
  if (late()) await breath(); sign('STAFF ONLY (YES, RONNIE, THAT MEANS YOU)', 1.3, 0.32, [3.175, 2.62, -4.6], [0, -Math.PI / 2, 0], { bg: '#c62828', fg: '#fff', border: null, size: 44, glow: true });
  k.box(0.02, 0.4, 0.3, 3.31, 1.5, -3.9 + 0.62, 0xffffff); sign('AUTHORISED PERSONNEL ONLY · HI-VIS BEYOND THIS POINT', 0.28, 0.38, [3.297, 1.5, -3.9 + 0.62], [0, -Math.PI / 2, 0], { bg: '#fff', fg: '#c62828', border: '#c62828', size: 40 });
  k.box(0.02, 0.32, 0.3, 3.31, 1.5, -5.3 - 0.35, 0x1e4ea8); sign('CAUTION: FORKLIFTS & RONNIES', 0.28, 0.3, [3.297, 1.5, -5.3 - 0.35], [0, -Math.PI / 2, 0], { bg: '#ffd400', fg: '#111', border: '#111', size: 40 });
  const pallet = (x, z, c, h) => {      // a pallet, and on it a load of boxes (2 x 2 a layer, taped) or of shrink-wrapped packs
    const pp = frame(k, x, z, 0); palletFit(pp, 0, 0, 1.2, 1.0, 0, 0.144); col(x - 0.6, 0, z - 0.5, x + 0.6, 0.144, z + 0.5);
    if (c === 0xc8a070) { const n = Math.max(1, Math.round(h / 0.32)), lh = h / n;
      for (let i = 0; i < n; i++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) carton(x - 0.547 + a * 0.55, z - 0.447 + b * 0.45, x - 0.003 + a * 0.55, z - 0.003 + b * 0.45, lh - 0.003, 0.144 + i * lh + (lh - 0.003) / 2, [0xc8a070, 0xd6b48a, 0xb8905a][(i + a + b) % 3]);
    } else packLoad(pp, 1.1, 0.9, h, 0.144, c);
    col(x - 0.55, 0.144, z - 0.45, x + 0.55, 0.144 + h, z + 0.45); blk(x - 0.6, z - 0.5, x + 0.6, z + 0.5, 0.144 + h); k.spawns.push(new THREE.Vector3(x, 0.144 + h + 0.08, z)); };
  if (late()) await breath(); pallet(5.0, -13.6, 0xc8a070, 1.1); pallet(6.6, -13.6, 0x39a845, 0.9); pallet(7.4, -11.0, 0xc8a070, 1.4); pallet(5.0, -11.0, 0xe8e8e8, 0.8);
  if (late()) await breath(); sign('MONSTER: 4,000 CANS. ORDERED BY: ???. DRUNK BY: ONE MAN.', 1.0, 0.4, [6.6, 0.6, -13.147], [0, 0, 0], { bg: '#111', fg: '#39ff14', border: '#39ff14', size: 36, glow: true });
  for (const z of [-8.4, -7.2]) { if (late()) await breath(); rollCage(frame(k, 5.8, z, FACE.nx), 0.7, 0.8, 1.5); col(5.4, 0.12, z - 0.35, 6.2, 0.15, z + 0.35); carton(5.43, z - 0.3, 6.17, z + 0.3, 0.9, 0.601, 0xd6b48a); blk(5.38, z - 0.37, 6.22, z + 0.37, 1.7); }      // roll cages of stock
  palletTruck(frame(k, 6.92, -6.35, 0)); blk(6.85, -6.62, 7.98, -6.08, 0.2); blk(6.46, -6.46, 6.96, -6.24, 1.55);      // (the forks you can step over; the pump and the tiller up to its handle you can't)
  if (late()) await breath(); palletRack(frame(k, 8.21, -8.6, FACE.nx), 7.6, 0.42, [0.1, 1.0, 1.9, 2.8], 2); for (const y of [0.1, 1.0, 1.9, 2.8]) for (const [z0, z1] of [[-12.36, -8.64], [-8.56, -4.84]]) col(8.0, y - 0.025, z0, 8.42, y + 0.028, z1);      // (each bay's wire deck: none over the upright between them)
  if (late()) await breath(); for (let z = -12.2; z < -5.0; z += 0.55) for (const y of [0.13, 1.03, 1.93]) if (![-12.36, -8.6, -4.84].some(u => z < u + 0.07 && z + 0.45 > u - 0.07)) { const h = 0.4 + ((z * 7 + y) % 0.3);
    carton(8.03, z, 8.4, z + 0.45, h, y + h / 2, [0xc8a070, 0xd6b48a, 0xb8905a][Math.abs(Math.round(z * 3 + y)) % 3]); col(8.03, y, z, 8.4, y + h, z + 0.45); }      // (food thrown up there lands on the boxes, not in them)
  blk(7.95, -12.4, 8.5, -4.8, 3);
  { const tp = frame(k, 4.7, -2.9, 0); staffTable(tp, 1.4, 1.0); mugAndWrapper(tp, [0.5, 0.3], [-0.55, 0.3], 0.76); } col(4.0, 0.72, -3.4, 5.4, 0.76, -2.4); blk(4.0, -3.4, 5.4, -2.4, 0.76);
  k.chair(4.3, -3.8, 0, 0x1e4ea8); k.chair(5.1, -3.8, 0, 0x1e4ea8);
  k.spawns.push(new THREE.Vector3(4.4, 0.84, -2.9), new THREE.Vector3(5.1, 0.84, -2.9));
  lockerBank(frame(k, 7.79, -1.775, FACE.nz), 3, 0.4, 0.45, 1.9); blk(7.19, -2.02, 8.39, -1.55, 2.02); ghost(7.19, 0, -2.0, 8.39, 1.9, -1.55);
  sign("OLIVER'S LOCKER: CONTAINS ONE (1) EMERGENCY SANDWICH. IT'S GONE. RONNIE.", 0.36, 0.5, [7.4, 1.4, -2.0175], [0, Math.PI, 0], { bg: '#fff', fg: '#111', border: null, size: 30 });
  sign('STAFF ROTA — Oliver: tills · Oliver: filming customers · Aidan W: sitting down (knee) · Ronnie: BANNED', 1.3, 0.7, [3.5, 1.6, -2.6], [0, Math.PI / 2, 0], { bg: '#fffde7', fg: '#111', border: '#1e4ea8', size: 34 });
  sign('BAKE-OFF →', 0.8, 0.25, [6.5, 2.4, -1.5], [0, Math.PI, 0], { bg: '#fff3e0', fg: '#8a4a10', border: null, size: 50 });
  if (late()) await breath(); for (let z = -13; z < -2; z += 4) k.lamp(6.0, H - 0.1, z, 0xffffff, 0.08, true, 'down');

  // ================================================================ branding + jokes
  sign(BRAND, 4, 0.95, [-10.88, 3.35, -4.7], [0, Math.PI / 2, 0], { tex: logoTex(), glow: true });
  sign(BRAND, 4, 0.95, [-4.0, 3.45, 14.595], [0, Math.PI, 0], { tex: logoTex(), glow: true });
  const jokes = [
    ['PRICE: PRICELESS (PLEASE LEAVE)', 1.6, 0.45, [-10.88, 2.0, 9.5], [0, Math.PI / 2, 0], { bg: '#000', fg: '#ffd400', border: null, size: 50, glow: true }],
    ['CUSTOMER OF THE MONTH: RONNIE (12 MONTHS RUNNING) (NOT RUNNING. WALKING SLOWLY. TO THE BAKERY.)', 1.4, 0.9, [-10.88, 1.9, -8.0], [0, Math.PI / 2, 0], { bg: '#fffde7', fg: '#111', border: '#1e4ea8', size: 36 }],
    ['LOST CHILD? PLEASE WAIT BY THE TILLS. LOST RONNIE? CHECK THE BAKERY.', 0.8, 0.5, [10.915, 2.0, 12.15], [0, -Math.PI / 2, 0], { bg: '#e3f2fd', fg: '#0d47a1', border: '#0d47a1', size: 36 }],
    ['TROLLEY £1 COIN. RONNIE\'S TROLLEY NEEDS A MORTGAGE.', 1.4, 0.35, [12.7, 2.3, 14.58], [0, Math.PI, 0], { bg: '#fff', fg: '#1e4ea8', border: '#ffd400', size: 36 }],
  ];
  if (late()) await breath(); for (const [t, w, h, pos, rot, o] of jokes) sign(t, w, h, pos, rot, o);
  if (late()) await breath(); for (const x of [13.33, 13.88]) { if (late()) await breath(); const put = frame(k, x, 13.78, FACE.nz); for (const lz of [-0.31, 0, 0.31]) trolley(put, lz); }      // two rows of three, nested (31cm apart, so the wires of one don't lie exactly on the next one's)
  blk(13.05, 12.8, 14.2, 14.6, 1.1);
  if (late()) await breath(); basketStack(frame(k, 11.6, 14.3, 0), 12, [BLUE, YEL]);
  blk(11.25, 14.05, 11.95, 14.55, 1);

  // ---------------- the walls: a grey kick strip, a blue-and-grey bumper rail at trolley height, steel corner guards
  // at the ends, Lidl posters in frames, and the safety kit (fire extinguishers on stands, fire point signs, CCTV)
  if (late()) await breath(); { const signs = scene.children.filter(o => o.isMesh && o.userData.sign).map(o => o.position.clone());
    const posters = [0, 1, 2, 3, 4].map(lidlPosterTex);
    const faces = k.wallFaces({ colors: new Set([WALL]), minH: H - 0.05, inside: (x, z) => inside(x, z) && !(x > 11 && z > 9), skip: (f) => f.axis === 'z' && f.c > 14.4 });
    let n = 0; const later = [];      // (the dressing's ghosts go in after every face is dressed: clearInFront must see the bare walls)
    for (const f of faces) {
      const at = (a, d) => f.axis === 'x' ? [f.c + f.dir * d, a] : [a, f.c + f.dir * d];
      // (a frame on the face: +z out of the wall; la(a) is where a point along the wall lies in it)
      const mid = (f.a0 + f.a1) / 2, sg = f.axis === 'x' ? (f.dir > 0 ? -1 : 1) : (f.dir > 0 ? 1 : -1), la = (a) => sg * (a - mid);
      const put = f.axis === 'x' ? frame(k, f.c, mid, f.dir > 0 ? FACE.px : FACE.nx) : frame(k, mid, f.c, f.dir > 0 ? FACE.pz : FACE.nz);
      const gh = (a, b, y0, h, depth) => { const o0 = f.c, o1 = f.c + f.dir * depth; later.push(() => { if (f.axis === 'x') ghost(Math.min(o0, o1), y0, a, Math.max(o0, o1), y0 + h, b); else ghost(a, y0, Math.min(o0, o1), b, y0 + h, Math.max(o0, o1)); }); };
      wallDressing(put, f.a1 - f.a0, f.a1 - f.a0 > 1.2);      // kick strip, the bumper rail with its blue insert, steel corner guards
      put(bev(f.a1 - f.a0, 0.013, 0.024, 0.002), 0xe8eaec, PAINT, 0.4, 0, H - 0.0175, 0.012);      // the ceiling's wall angle (the grid's tees rest on it)
      gh(f.a0, f.a1, 0, 0.12, 0.02); gh(f.a0, f.a1, 0.82, 0.1, 0.045); gh(f.a0, f.a1, 0.85, 0.035, 0.05);
      if (f.a1 - f.a0 > 1.2) for (const a of [f.a0 + 0.03, f.a1 - 0.03]) gh(a - 0.03, a + 0.03, 0, 1.4, 0.03);
      if (f.a1 - f.a0 < 2.5) continue;
      for (let a = f.a0 + 1.4; a < f.a1 - 1.0; a += 4.2) {
        const [x, z] = at(a, 0); if (signs.some(p => Math.hypot(p.x - x, p.z - z) < 1.1 && p.y > 1.0) || !k.clearInFront(f, a - 0.6, a + 0.6, 0.1, 2.6)) continue;
        const ry = f.axis === 'x' ? (f.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (f.dir > 0 ? 0 : Math.PI);
        if (n % 3 === 1) {                       // the fire point: an extinguisher on a stand, its sign above
          firePoint(put, la(a)); const [sx, sz] = at(a, 0.0125); k.label('FIRE POINT', 0.28, 0.28, [sx, 1.3, sz], [0, ry, 0], { bg: '#c62828', fg: '#fff', border: null, size: 60 });
        } else {                                  // a poster in a silver snap frame
          snapFrame(put, la(a), 1.88, 0.88, 1.2); const [sx, sz] = at(a, 0.0205); k.label('poster', 0.88, 1.2, [sx, 1.88, sz], [0, ry, 0], { tex: posters[n % posters.length] });
        }
        if (n % 4 === 1) cctvDome(put, la(a + 1.6), 0.12, H);      // a CCTV dome
        n++;
      }
    }
    for (const g of later) g();
  }
  if (late()) await breath(); widenAisles(k, scene, sceneStart, stock, dorm);
  // ================================================================ the afternoon's mess (a tidy shop, a busy day): a basket left on
  // the floor in the sweets aisle with somebody's shopping still in it, a trolley parked by the wine, a crisp packet
  // dropped further up, receipts by the tills and the self-checkouts. (Laid out once the aisles are widened, each where
  // its middle goes (widenAt): out in a walkway, widening would pull its parts apart.)
  { const W = widenAt;
    if (late()) await breath(); { const bp = frame(k, W(-2.62, 1.3), 1.3, 0.35); basketStack(bp, 1, [BLUE]);
      for (const [key, lx, lz, turn] of [['crisps:cheese', -0.05, 0.04, Math.PI / 2], ['can:monster', 0.14, -0.03, 0]]) { const [px, pz] = bp.at(lx, lz); stock.item(key, px, 0.0135, pz, 0.35 + turn, { lie: true }); }
      const [cx, cz] = bp.at(0, 0); col(cx - 0.25, 0.002, cz - 0.25, cx + 0.25, 0.014, cz + 0.25); blk(cx - 0.27, cz - 0.27, cx + 0.27, cz + 0.27, 0.24);
      stock.item('crisps:salted', W(-2.2, -0.4), 0.0025, -0.4, 0.8, { lie: true }); }
    { const tp = frame(k, W(-9.95, -1.6), -1.6, 0.06); trolley(tp, 0);      // (its handle to +z: left while they look at the wine)
      for (const [key, lx, lz, lie] of [['roll:loo', 0, 0.2, false], ['wine:red', -0.12, -0.15, true], ['crisps:sharing', 0.08, -0.14, true]]) { const [px, pz] = tp.at(lx, lz); stock.item(key, px, 0.4245, pz, 0.06, { lie }); }
      const [cx, cz] = tp.at(0, 0); col(cx - 0.2, 0.416, cz - 0.47, cx + 0.2, 0.424, cz + 0.42); blk(cx - 0.29, cz - 0.5, cx + 0.29, cz + 0.68, 1.05); }
    for (const [x, z, ry, l] of [[-2.85, 9.4, 0.4, 0.21], [-0.45, 9.9, -0.9, 0.16], [2.1, 9.2, 1.2, 0.27], [-9.6, 12.2, 0.3, 0.19], [-6.2, 10.8, 2.1, 0.14]]) {
      // (till receipts, dropped: the paper and its print (its lines, its total, its barcode) one decal, on the plan as grime
      // is; a sheet of paper as a part lay under the floor's pull-forward and was drawn over from half a metre away)
      const c = Math.cos(ry), sn = Math.sin(ry), L = [sn * l, 0, c * l], Wd = [c * 0.06, 0, -sn * 0.06];
      gq([x - (L[0] + Wd[0]) / 2, 0.0032, z - (L[2] + Wd[2]) / 2], L, Wd, 3); }
  }
  if (late()) await breath(); const panels = ceilingPanels(k, scene);
  if (late()) await breath(); const logoSq = logoSqTex(), sky = await buildLidlExterior(k, scene, { x0: widenX(-11), logo: logoTex, logoSq: () => logoSq });      // (one picture for the pylons' four faces: they pack as one)
  if (late()) await breath(); shopAtlas(k, scene, cartons, WALL);
  if (late()) await breath(); grimeMesh(scene, grime);
  if (late()) await breath(); stock.build(scene);
  if (late()) await breath(); for (const [v, st] of stackSpots) stock.stockSpot(v, st);
  for (const b of stock.keepOut) if (!b.isEmpty()) k.colliders.push({ min: b.min.clone(), max: b.max.clone(), products: true });      // (food thrown onto a shelf comes to rest on the products, not sunk in among them)
  if (late()) await breath(); dorm.build(scene);
  if (late()) await breath(); await tagAll(k, (hex) => guessKind(hex, KNOWN));      // (every part says what it's made of: surface.js; the ones built with sp() already do)
  const room = await k.finish({
    name: 'Lidl',
    sky: 0xf4f8ff, ground: 0x8a8884, hemiI: 1.85, sun: 0xfff4e4, sunI: 1.2, sunPos: [5, 10, 3], ambient: 0.4,      // (less flat fill, more of a warm key from one side: the shelves get a lit side and a shadow side)
    start: { x: 12.9, z: 10.25, yaw: Math.PI / 2 },       // in the foyer by the flowers, facing the way in
    board: { x: widenX(-10.89), y: 1.6, z: -4.6, ry: Math.PI / 2 },
    startFood: ['can', 'burger', 'pizza', 'doughnut', 'doughnut', 'doughnut', 'burger', 'pizza', 'can', 'doughnut', 'burger', 'pizza', 'doughnut', 'can', 'burger', 'pizza', 'doughnut', 'can'],
    spotCount: 36, skirt: { color: 0x7c7f82 },
  });
  room.dormant = dorm; room.foodKeepOut = stock.keepOut.concat(reachOut.map(b => { b.min.x = widenX(b.min.x); b.max.x = widenX(b.max.x); return b; })); room.signLog = signLog; room.stock = { count: stock.count, cells: stock.cells, meshes: stock.meshes };      // (where the shelves' products stand: no extra food spots in them, foods.js densify)
  room.reliefMats = reliefFromMaps(scene.children.slice(sceneStart));      // (tiles, concrete, the ceiling get a relief from their own pictures: surface.js)
  room.skyRefs = { dome: sky.mesh.material };                    // (weather.js: the sun moves round the sky out of the windows)
  { const XL = widenX(-11) - 0.25; room.indoors = (x, z) => x > XL && x < 14.6 && z > -14.95 && z < 14.78; room.ceilAt = (x, z) => room.indoors(x, z) ? H : Infinity; room.ambZone = (x, z) => room.indoors(x, z) ? 'lidl' : 'lidlcarpark'; }      // (weather.js: indoors = inside the shop's box; the car park and the front are out in it)
  for (const o of scene.children.slice(sceneStart)) if (o.isMesh || o.isInstancedMesh) { o.updateMatrix(); o.updateMatrixWorld(true); o.matrixAutoUpdate = false; }   // (static: no per-frame matrix work)
  room.tills = [-3.45, -0.99, 1.53].map(x => widenAt(x, 9));
  room.panels = panels; room.yard = lidlYard(widenX(-11)); room.mullions = Array.from({ length: 9 }, (_, i) => widenX(-10.6 + i * 2.4)); await roomLight(scene, room, 'shop');      // (the shop's own light: roomlight.js)
  return room;
}

function rackOvenTex() {      // (the rack oven's tall window: the rack's trays of rolls one above another, not the deck ovens' one row stretched up)
  return canvasTex(160, 366, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a1a0a'); gr.addColorStop(1, '#ff8a2a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) { const y = 44 + r * 56;
      g.fillStyle = 'rgba(30,14,6,0.55)'; g.fillRect(10, y + 11, w - 20, 4);
      for (let i = 0; i < 4; i++) { const x = 26 + i * 36; g.fillStyle = '#c98a3c'; g.beginPath(); g.ellipse(x, y + 2, 14, 9, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,200,0.5)'; g.fillRect(x - 6, y - 4, 8, 2); } }
    g.strokeStyle = '#888'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  });
}
function ovenTex() {
  return canvasTex(256, 96, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a1a0a'); gr.addColorStop(1, '#ff8a2a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) { g.fillStyle = '#c98a3c'; g.beginPath(); g.ellipse(20 + i * 36, h * 0.66, 14, 9, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,200,0.5)'; g.fillRect(14 + i * 36, h * 0.6, 8, 2); }
    g.strokeStyle = '#888'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  });
}
function mirrorTex() {
  return canvasTex(256, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#dfe8ee'); gr.addColorStop(0.5, '#f8fbfd'); gr.addColorStop(1, '#cdd8e0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}
function kioskTex() {
  return canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd400'; g.fillRect(0, 0, w, 36);
    g.fillStyle = '#1e4ea8'; g.font = `900 22px ${FONT}`; g.textAlign = 'center'; g.fillText('SCAN YOUR ITEMS', w / 2, 26);
    g.fillStyle = '#fff'; g.font = `900 18px ${FONT}`; g.fillText('Unexpected item', w / 2, 90); g.fillText('in bagging area', w / 2, 116);
    g.fillStyle = '#ffd400'; g.fillRect(w / 2 - 60, 140, 120, 34); g.fillStyle = '#1e4ea8'; g.fillText('PAY £0.00', w / 2, 164);
  });
}
function fridgeTex() {
  return canvasTex(2048, 160, (g, w, h) => {
    g.fillStyle = '#0b1a10'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 128) { g.strokeStyle = '#9aa'; g.lineWidth = 4; g.strokeRect(x + 2, 2, 124, h - 4); }
    for (let x = 8; x < w; x += 14) for (const y of [22, 72, 122]) { g.fillStyle = (x / 14 | 0) % 7 === 0 ? '#ff9a1f' : '#111'; g.fillRect(x, y, 10, 28); g.fillStyle = '#39ff14'; g.fillRect(x + 2, y + 4, 6, 3); }
    g.fillStyle = 'rgba(57,255,20,0.18)'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#39ff14'; g.font = `900 38px ${FONT}`; g.textAlign = 'center';
    for (let x = 256; x < w; x += 512) g.fillText('MONSTER — RONNIE\'S FIVE A DAY', x, 60);
  });
}
// Lidl's logo (brands.js lidlLogo) in the middle of a light box's blue band: the signs inside, the panel by the door
function logoTex() {
  return canvasTex(1024, 240, (g, w, h) => { g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, w, h); drawLogo(g, w / 2, h / 2, 212); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, 0, w, h * 0.45); });      // (the light box's sheen over it all)
}
// ...and the whole face of a logo pylon on the roof (the square logo filling it, as on a real one)
function logoSqTex() {
  return canvasTex(512, 552, (g, w, h) => { g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, w, h); drawLogo(g, w / 2, h / 2, 496); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, 0, w, h * 0.45); });
}

// ---------------------------------------------------------------- double-width aisles
// The shop is laid out on the plan's grid, then every walkway between the shelf runs is doubled in width:
// the shelf units keep their size and slide apart, the left wall goes back, and anything long (walls, floors,
// the back fridges, rails, windows) stretches to suit. widenX maps an old x to its new place.
const AISLES = [[-10.2, -8.45], [-6.98, -5.06], [-3.94, -1.86], [-0.74, 0.13], [1.57, 2.52]];   // the walkways (free in both halves)
export function widenX(x) {
  let sh = 0;
  for (let i = AISLES.length - 1; i >= 0; i--) {
    const [a, b] = AISLES[i], e = b - a;
    if (x >= b) continue;
    if (x <= a) { sh -= e; continue; }
    sh -= e * (b - x) / (b - a);
  }
  return x + sh;
}
// ...but the checkouts at the front stand across those walkways' lines: each self-checkout and each till lane (its
// counter, chair, pole and sign, the sweets by the queue) moves as one piece, or its parts would be pulled apart
// (the till's pole out in the lane, a checkout's door, card reader and light standing off its body). x0, x1, z0, z1.
const LANES = [[-10.75, -10.05, 8.25, 13.95], [-6.0, -5.3, 8.25, 12.55], ...[-3.45, -0.99, 1.53].map(x => [x - 1.05, x + 1.1, 7.0, 12.45])];
export function widenAt(x, z) {      // (where a thing at x, z goes: a lane's things all move with its middle)
  for (const [a, b, z0, z1] of LANES) if (x >= a && x <= b && z >= z0 && z <= z1) { const c = (a + b) / 2; return x + widenX(c) - c; }
  return widenX(x);
}
function widenAisles(k, scene, sceneStart, stock, dorm) {
  const M = widenX, Mz = widenAt, RIGID = 1.0, box = new THREE.Box3();
  const mapRange = (a, b, z) => { if (b - a < RIGID) { const c = (a + b) / 2, d = Mz(c, z) - c; return [a + d, b + d]; } return [M(a), M(b)]; };
  // the merged geometry
  for (const g of k.parts) { if (g.isStandIn) continue;      // (standin.js)
    g.computeBoundingBox(); const bb = g.boundingBox, pa = g.attributes.position;
    const xl = bb.max.x - bb.min.x, signBoard = xl < 4 && bb.max.z - bb.min.z < 0.06 && bb.max.y - bb.min.y > 0.2;    // (sign boards move, they don't stretch)
    if (xl < RIGID || signBoard) { const cx = (bb.min.x + bb.max.x) / 2, d = Mz(cx, (bb.min.z + bb.max.z) / 2) - cx; if (d) g.translate(d, 0, 0); }
    else { for (let i = 0; i < pa.count; i++) pa.setX(i, M(pa.getX(i))); pa.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere(); }
  }
  // meshes already in the scene: signs move, long panels (floors, windows, textured walls, the ceiling) stretch
  for (const o of scene.children.slice(sceneStart)) {
    if (!o.isMesh) continue;
    o.updateMatrixWorld(true); boxOf(o, box);
    const a = box.min.x, b = box.max.x, cx = (a + b) / 2;
    if (o.userData.sign || b - a < RIGID) { o.position.x += Mz(cx, (box.min.z + box.max.z) / 2) - cx; continue; }
    const r = (M(b) - M(a)) / (b - a); if (Math.abs(r - 1) < 1e-4) { o.position.x += M(cx) - cx; continue; }
    const lx = new THREE.Vector3(1, 0, 0).applyQuaternion(o.quaternion);
    if (Math.abs(lx.x) > 0.9) o.scale.x *= r; else o.scale.z *= r;                       // (the local axis that lies along world x)
    o.position.x = (M(a) + M(b)) / 2 + (o.position.x - cx) * r;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    o.material = mats.map(m => { if (!m.map) return m; const c = m.clone(); c.map = m.map.clone(); c.map.needsUpdate = true; c.map.wrapS = THREE.RepeatWrapping; c.map.repeat.x *= r; if (m.customProgramCacheKey && m.customProgramCacheKey() === 'kitfloor') floorWear(c, M(a), box.min.z, M(b), box.max.z); return c; });      // (a copy forgets its floor's wear: told again, where it is now)
    if (!Array.isArray(o.userData.mats) && o.material.length === 1) o.material = o.material[0];
  }
  for (const c of k.colliders) [c.min.x, c.max.x] = mapRange(c.min.x, c.max.x, (c.min.z + c.max.z) / 2);
  for (const b of k.blockers) [b.x0, b.x1] = mapRange(b.x0, b.x1, (b.z0 + b.z1) / 2);
  for (const r of k.boxRec || []) [r.min[0], r.max[0]] = mapRange(r.min[0], r.max[0], (r.min[2] + r.max[2]) / 2);
  for (const p of k.spawns) p.x = Mz(p.x, p.z);
  for (const L of k.lights || []) L.l.position.x = Mz(L.l.position.x, L.l.position.z);
  for (const [, list] of k.lamps || []) for (const l of list) l[0] = Mz(l[0], l[2]);
  for (const gb of [k.halos, k.pools]) if (gb) for (const l of gb.list) l[0] = Mz(l[0], l[2]);
  for (const v of (k.inst || new Map()).values()) for (const m of v.list) m.elements[12] = Mz(m.elements[12], m.elements[14]);
  for (const r of stock.runs) { if (r.alongX) { [r.z0, r.z1] = mapRange(r.z0, r.z1, r.x); if (r.keep) r.keep = r.keep.map(a => Mz(a, r.x)); } else { const d = Mz(r.x, (r.z0 + r.z1) / 2) - r.x; r.x += d; if (r.back !== undefined) r.back += d; if (r.tick) r.tick = [r.tick[0] + d, r.tick[1]]; } }
  for (const s of stock.stacks) { const d = Mz(s.cx, s.cz) - s.cx; s.cx += d; if (s.tick && !s.alongX) s.tick = [s.tick[0] + d, s.tick[1]]; }      // (a stack moves as one, with its pallet or bin)
  for (const t of stock.tickets) t.x = Mz(t.x, t.z);
  for (const t of stock.loose) t.x = Mz(t.x, t.z);
  for (const e of dorm.entries) e.pos.x = Mz(e.pos.x, e.pos.z);
  k.bounds.x0 = M(k.bounds.x0);
}

// posters for the shop walls (Lidl-ish, all our own jokes)
function lidlPosterTex(i) {
  const P = [['Lidl Plus', 'Scan the app. Save money. Ronnie: save nothing, eat everything.', '#1e4ea8', '#ffd400', 1],
    ['FRESH EVERY DAY', 'Our fruit & veg: picked this morning. Ronnie: avoided this morning.', '#2e7d32', '#ffffff'],
    ['Middle of Lidl', 'This week: air fryers, ski jackets and a canoe. Nobody knows why.', '#ffd400', '#1e4ea8', 1],
    ['WE\'RE HIRING!', 'Join Oliver and Aidan W. Knees not required. Filming optional.', '#c62828', '#ffffff'],
    ['BAKERY', 'Baked in store all day. Hands off the croissants, Ronnie.', '#8a4a10', '#fff3e0']][i % 5];
  return canvasTex(352, 480, (g, w, h) => {
    g.fillStyle = P[2]; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(w * 0.8, h * 0.25, 120, 0, 7); g.fill();
    g.fillStyle = '#1e4ea8'; g.beginPath(); g.roundRect ? g.roundRect(30, 66, w - 60, 108, 18) : g.rect(30, 66, w - 60, 108); g.fill(); drawLogo(g, w / 2, 120, 100);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = P[3]; g.font = `${P[4] ? 'italic ' : ''}900 ${P[4] ? 44 : 40}px ${FONT}`; g.fillText(P[0], w / 2, 250, w - 30);
    g.font = `700 22px ${FONT}`; const words = P[1].split(' '); let line = '', y = 310; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w - 50) { g.fillText(line, w / 2, y); y += 30; line = wd; } else line = t; } g.fillText(line, w / 2, y);
  });
}

// ---------------------------------------------------------------- the shop's own atlas: ONE 512 picture, drawn once
// Four 256 squares: the ceiling's mineral-fibre tiles in their grid, printed cardboard, the bottom of a shop wall (a
// grey kick strip, trolley scuffs, grime along the floor) and, see-through, decals (scuffs on the floor, promo cards).
// Every surface that uses it is quads cut to fit its square, so nothing needs repeating: two draws for all of it.
function shopAtlasTex() {
  return canvasTex(512, 512, (g) => {
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // 0 (top left): four ceiling tiles, fissured, in a grey T-bar grid
    g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '120,118,110' : '255,255,255'},${0.08 + r() * 0.18})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 1.5); }
    g.fillStyle = '#c9cbcd'; for (const v of [0, 127, 250]) { g.fillRect(v, 0, 6, 256); g.fillRect(0, v, 256, 6); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (const v of [6, 133]) { g.fillRect(v, 0, 2, 256); g.fillRect(0, v, 256, 2); }
    // 1 (top right): cardboard: corrugated brown, the flaps' seam, parcel tape, THIS WAY UP and a print block
    g.fillStyle = '#c9a26e'; g.fillRect(256, 0, 256, 256);
    for (let x = 256; x < 512; x += 3) { g.fillStyle = `rgba(90,60,20,${0.04 + (x % 6 ? 0 : 0.05)})`; g.fillRect(x, 0, 1, 256); }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(80,50,20,${r() * 0.12})`; g.fillRect(256 + r() * 256, r() * 256, 2 + r() * 6, 1); }
    g.fillStyle = 'rgba(70,40,10,0.45)'; g.fillRect(256, 126, 256, 3);
    g.fillStyle = 'rgba(214,190,140,0.85)'; g.fillRect(256, 112, 256, 30); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(256, 114, 256, 6);
    g.fillStyle = 'rgba(40,30,20,0.75)'; g.font = `900 22px ${FONT}`; g.textAlign = 'center'; g.fillText('THIS WAY UP', 384, 200);
    g.beginPath(); for (const ax of [312, 456]) { g.moveTo(ax, 186); g.lineTo(ax - 10, 200); g.lineTo(ax + 10, 200); } g.fill(); g.fillRect(308, 200, 8, 18); g.fillRect(452, 200, 8, 18);
    g.strokeStyle = 'rgba(40,30,20,0.5)'; g.lineWidth = 2; g.strokeRect(300, 30, 168, 60); g.font = `700 16px ${FONT}`; g.fillText('PRODUCT OF ' + BRAND + ' · 12 x', 384, 66, 160);
    // 2 (bottom left): the bottom 1.2m of a painted shop wall: a grey kick strip, black trolley scuffs, grime at the floor
    g.fillStyle = '#ffffff'; g.fillRect(0, 256, 256, 256);
    for (let x = 0; x < 256; x += 2) { g.fillStyle = `rgba(0,0,0,${r() * 0.025})`; g.fillRect(x, 256, 2, 256); }
    const gr = g.createLinearGradient(0, 470, 0, 512); gr.addColorStop(0, 'rgba(60,55,45,0)'); gr.addColorStop(1, 'rgba(60,55,45,0.35)'); g.fillStyle = gr; g.fillRect(0, 470, 256, 42);
    g.fillStyle = '#9a9c9e'; g.fillRect(0, 418, 256, 26); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 418, 256, 3); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 441, 256, 3);
    for (let i = 0; i < 22; i++) { const x = r() * 256, y = 380 + r() * 90; g.strokeStyle = `rgba(20,20,20,${0.15 + r() * 0.3})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 30, y + (r() - 0.5) * 4); g.stroke(); }
    // 3 (bottom right): decals on a clear background: left, a floor scuff; right, two promo price cards
    g.clearRect(256, 256, 256, 256);
    for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = r() * 50; g.fillStyle = `rgba(40,38,34,${0.02 + r() * 0.04})`; g.beginPath(); g.ellipse(320 + Math.cos(a) * d * 0.5, 384 + Math.sin(a) * d * 1.6, 6 + r() * 14, 3 + r() * 6, a, 0, 7); g.fill(); }
    for (const [y, t, p] of [[262, 'SUPER DEAL', '£1.49'], [386, 'ONLY', '99p']]) {
      g.fillStyle = '#ffd400'; g.fillRect(392, y, 116, 116); g.strokeStyle = '#e53935'; g.lineWidth = 6; g.strokeRect(395, y + 3, 110, 110);
      g.fillStyle = '#1e4ea8'; g.font = `900 18px ${FONT}`; g.textAlign = 'center'; g.fillText(t, 450, y + 30); g.fillStyle = '#e53935'; g.font = `900 40px ${FONT}`; g.fillText(p, 450, y + 82);
    }
  });
}
function shopAtlas(k, scene, cartons, WALL) {
  const tex = shopAtlasTex();
  const mk = () => ({ p: [], n: [], uv: [], c: [] }), sets = [mk(), mk()];      // [opaque, decals]
  // a quad: corner o, edges a (u) and b (v), atlas square cell, the part of it used [u0,v0,u1,v1] (0..1 in the square), tint
  const quad = (set, o, a, b, cell, [u0, v0, u1, v1], col) => {
    const n = new THREE.Vector3(...a).cross(new THREE.Vector3(...b)).normalize(), cc = new THREE.Color(col);
    const cu = (cell % 2) * 0.5, cv = cell < 2 ? 0.5 : 0, U = (u) => cu + u * 0.5, V = (v) => cv + v * 0.5;
    const P = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => [o[0] + a[0] * i + b[0] * j, o[1] + a[1] * i + b[1] * j, o[2] + a[2] * i + b[2] * j]);
    const T = [[U(u0), V(v0)], [U(u1), V(v0)], [U(u1), V(v1)], [U(u0), V(v1)]];
    for (const i of [0, 1, 2, 0, 2, 3]) { set.p.push(...P[i]); set.n.push(n.x, n.y, n.z); set.uv.push(...T[i]); set.c.push(cc.r, cc.g, cc.b); }
  };
  const B = k.bounds;
  // the ceiling: 1.2m squares of four tiles each (no glow of its own now, so a touch brighter to suit)
  for (let x = B.x0; x < B.x1 - 1e-3; x += 1.2) for (let z = B.z0; z < B.z1 - 1e-3; z += 1.2) {
    const w = Math.min(1.2, B.x1 - x), d = Math.min(1.2, B.z1 - z);
    quad(sets[0], [x, B.y1, z], [w, 0, 0], [0, 0, d], 0, [0, 0, w / 1.2, d / 1.2], new THREE.Color(1.5, 1.5, 1.5));      // (wound to face down)
  }
  // the bottom of every bare wall: kick strip, scuffs, grime
  for (const f of k.wallFaces({ colors: new Set([WALL]), minH: 2.5, inside })) for (let a = f.a0; a < f.a1 - 0.05; a += 1.6) {
    const L = Math.min(1.6, f.a1 - a), off = f.c + f.dir * 0.004, h = 1.2;
    if (!k.clearInFront(f, a, a + L, 0.05, h, 0.03)) continue;
    // (corner o and the edge along the wall, wound so the quad faces out of the wall)
    const o = f.axis === 'x' ? [off, 0, f.dir > 0 ? a + L : a] : [f.dir > 0 ? a : a + L, 0, off], e = f.axis === 'x' ? [0, 0, f.dir > 0 ? -L : L] : [f.dir > 0 ? L : -L, 0, 0];
    quad(sets[0], o, e, [0, h, 0], 2, [0, 0, L / 1.6, 1], WALL);
    if ((Math.round(a * 7 + f.c * 3) & 7) === 3) {      // now and then a promo card stuck up on the wall
      const pc = Math.round(a * 3) & 1, s0 = a + L / 2 - 0.15, y0 = 1.45, D = off + f.dir * 0.002;
      const o2 = f.axis === 'x' ? [D, y0, f.dir > 0 ? s0 + 0.3 : s0] : [f.dir > 0 ? s0 : s0 + 0.3, y0, D], e2 = f.axis === 'x' ? [0, 0, f.dir > 0 ? -0.3 : 0.3] : [f.dir > 0 ? 0.3 : -0.3, 0, 0];
      quad(sets[1], o2, e2, [0, 0.3, 0], 3, [0.54, pc ? 0.02 : 0.51, 0.99, pc ? 0.47 : 0.97], 0xffffff);
    }
  }
  // cardboard boxes: five printed sides each (the bottom too, up on the racking)
  for (const { r, col } of cartons) {
    const [x0, y0, z0] = r.min, [x1, y1, z1] = r.max, t = new THREE.Color(col).multiplyScalar(1 / 0.79), U = [0, 0, 1, 1], hh = [0, y1 - y0, 0];
    quad(sets[0], [x0, y0, z1], [x1 - x0, 0, 0], hh, 1, U, t); quad(sets[0], [x1, y0, z0], [x0 - x1, 0, 0], hh, 1, U, t);
    quad(sets[0], [x1, y0, z1], [0, 0, z0 - z1], hh, 1, U, t); quad(sets[0], [x0, y0, z0], [0, 0, z1 - z0], hh, 1, U, t);
    quad(sets[0], [x0, y1, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], 1, [0, 0.35, 1, 0.65], t);
    if (y0 > 0.3) quad(sets[0], [x0, y0, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], 1, [0, 0.35, 1, 0.65], t);      // (up on the racking: seen from below, through its wire deck)
  }
  // scuffs on the floor
  let sd = 9; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 30; i++) { const x = B.x0 + 1 + rr() * (B.x1 - B.x0 - 2), z = B.z0 + 1 + rr() * (B.z1 - B.z0 - 2), s2 = 0.7 + rr() * 0.9, an = rr() * 6.28, c = Math.cos(an) * s2, sn = Math.sin(an) * s2;
    quad(sets[1], [x - (c - sn) / 2, 0.0045, z - (sn + c) / 2], [-sn, 0, c], [c, 0, sn], 3, [0.02, 0.02, 0.48, 0.98], 0xffffff); }
  const mats = [new THREE.MeshLambertMaterial({ map: tex, vertexColors: true }),
    new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })];
  sets.forEach((st, i) => { if (!st.p.length) return; const g = made(['position', 'normal', 'uv', 'color'], false, () => { const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(st.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(st.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(st.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(st.c, 3)); return g; });      // (saved with its lighting: standin.js)
    const m = new THREE.Mesh(g, mats[i]); m.name = i ? 'shop decals' : 'shop atlas'; m.receiveShadow = !i; m.renderOrder = i ? 2 : 0; scene.add(m); (k.bakeMeshes = k.bakeMeshes || []).push(m); });
}

// ---------------------------------------------------------------- grime: crumbs, finger marks, wipes (ONE draw)
// 256 squares on a clear background, each kept 12px clear of its edges (so mipmaps don't bleed): 0 crumbs in a bakery
// tray (flakes of pastry, sugar, a few dark bits), 1 finger marks (greasy prints, a thumb, a palm's smear), 2 a wipe's
// swirl, 3 spare. Quads from the shop (supermarket.js gq), one see-through mesh. (Crumbs only where bakes have sat:
// the floors stay clean, as eating leaves nothing about since 2.31.231.)
function grimeTex() {
  const t = canvasTex(512, 512, (g) => {
    let s = 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.clearRect(0, 0, 512, 512);
    // 0: a tray's crumbs: little drifts where the bakes sat (six spots in two rows, as in a bin's tray) and a few
    // strays between, flakes of pastry and crust in browns, the odd fleck of sugar
    const crumb = (x, y, big) => { if (x < 12 || x > 244 || y < 12 || y > 244) return;
      const t = r(), sz = 1 + r() * r() * big; g.fillStyle = t < 0.45 ? `rgb(${180 + r() * 30},${118 + r() * 30},${52 + r() * 20})` : t < 0.8 ? `rgb(${135 + r() * 25},${80 + r() * 20},${32 + r() * 14})` : t < 0.93 ? `rgb(${226 + r() * 20},${200 + r() * 20},${150 + r() * 25})` : 'rgb(84,48,22)';
      g.beginPath(); g.ellipse(x, y, sz, sz * (0.45 + r() * 0.5), r() * 3, 0, 7); g.fill(); };
    for (let i = 0; i < 6; i++) { if (r() < 0.25) continue; const cx = 50 + (i % 3) * 78 + (r() - 0.5) * 14, cy = 80 + Math.floor(i / 3) * 96 + (r() - 0.5) * 14, n = 14 + r() * 26;
      for (let j = 0; j < n; j++) { const a = r() * 6.28, d = Math.pow(r(), 1.6) * 30; crumb(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 3.4); } }
    for (let j = 0; j < 45; j++) crumb(14 + r() * 228, 14 + r() * 228, 2.2);
    // 1: finger marks: four prints and a thumb, a palm's smear below
    g.save(); g.translate(256, 0);
    for (const [x, y, a] of [[70, 70, -0.3], [105, 58, -0.12], [140, 60, 0.05], [172, 74, 0.25], [64, 150, -0.9], [150, 140, 0.4], [190, 120, 0.1]]) {
      const rx = 13 + r() * 4, ry = 18 + r() * 5;
      const gr = g.createRadialGradient(x, y, 1, x, y, ry); gr.addColorStop(0, 'rgba(196,202,208,0.5)'); gr.addColorStop(0.7, 'rgba(196,202,208,0.28)'); gr.addColorStop(1, 'rgba(196,202,208,0)'); g.fillStyle = gr;
      g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill();
      g.strokeStyle = 'rgba(214,218,222,0.3)'; g.lineWidth = 1.2; for (let k = 3; k < ry; k += 3) { g.beginPath(); g.ellipse(x, y, Math.min(rx, k * rx / ry), k, a, 0.2, 2.9); g.stroke(); }
    }
    { const gr = g.createLinearGradient(60, 190, 200, 230); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(196,202,208,0.26)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(130, 212, 70, 22, -0.1, 0, 7); g.fill(); }
    g.restore();
    // 3: a till receipt (its length across the square): the shop's name, the lines bought, the total, the barcode
    g.save(); g.translate(256, 256); g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(40,40,46,0.85)'; g.fillRect(16, 70, 12, 116);      // (the name, bold)
    for (let x = 40; x < 208; x += 7) { if (r() < 0.12) continue; g.fillStyle = `rgba(60,60,66,${0.55 + r() * 0.3})`;
      let y = 26; const end = x > 186 ? 160 : 230; while (y < end - 20) { const w = 12 + r() * 46; g.fillRect(x, y, 2.6, Math.min(w, end - y)); y += w + 8 + r() * 6; if (r() < 0.25) break; }
      g.fillRect(x, 196 + r() * 8, 2.6, 26 + r() * 6); }      // (each line's price, right-aligned)
    g.fillStyle = 'rgba(30,30,36,0.9)'; g.fillRect(212, 26, 5, 70); g.fillRect(212, 180, 5, 50);      // (TOTAL and its sum)
    for (let y = 60; y < 196; y += 3 + (r() * 3 | 0)) { g.fillStyle = 'rgba(25,25,30,0.9)'; g.fillRect(226, y, 18, 1 + (r() * 2 | 0)); }      // (the barcode)
    g.restore();
    // 2: a wipe's swirl: faint arcs, a streaky edge where the cloth stopped
    g.save(); g.translate(0, 256);
    for (let i = 0; i < 26; i++) { const rad = 40 + i * 3.2 + r() * 3; g.strokeStyle = `rgba(200,206,212,${0.06 + r() * 0.08})`; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.arc(128 + (r() - 0.5) * 10, 128 + (r() - 0.5) * 10, rad, r() * 2, 3 + r() * 3); g.stroke(); }
    g.restore();
  }, { read: true });
  // (a canvas keeps no colour where it's clear, so the smaller mipmaps would mix the crumbs and marks with black and grey
  // them: the clear parts get each square's own colour here, in a picture of its own, the right way up)
  const d = t.image.getContext('2d').getImageData(0, 0, 512, 512).data, out = new Uint8Array(512 * 512 * 4), BG = [[168, 108, 48], [198, 204, 210], [198, 204, 210], [198, 204, 210]];
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const i = (y * 512 + x) * 4, o = ((511 - y) * 512 + x) * 4, a = d[i + 3];
    if (a) { out[o] = d[i]; out[o + 1] = d[i + 1]; out[o + 2] = d[i + 2]; } else { const c = BG[(x < 256 ? 0 : 1) + (y < 256 ? 0 : 2)]; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; }
    out[o + 3] = a;
  }
  t.dispose();
  const dt = new THREE.DataTexture(out, 512, 512); dt.colorSpace = THREE.SRGBColorSpace; dt.generateMipmaps = true; dt.minFilter = THREE.LinearMipmapLinearFilter; dt.magFilter = THREE.LinearFilter; dt.anisotropy = 4; dt.needsUpdate = true;
  return dt;
}
function grimeMesh(scene, quads) {
  if (!quads.length) return;
  const p = [], n = [], uv = [], N = new THREE.Vector3(), B = new THREE.Vector3(), E = 12 / 512;
  for (const q of quads) {
    const { a, b, cell } = q, cx = q.o[0] + (a[0] + b[0]) / 2, cz = q.o[2] + (a[2] + b[2]) / 2, o = [q.o[0] + widenAt(cx, cz) - cx, q.o[1], q.o[2]];      // (laid out on the plan like the rest: moved with the widened aisles)
    N.set(...a).cross(B.set(...b)).normalize();
    const cu = (cell % 2) * 0.5, cv = cell < 2 ? 0.5 : 0;
    const P = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => [o[0] + a[0] * i + b[0] * j, o[1] + a[1] * i + b[1] * j, o[2] + a[2] * i + b[2] * j]);
    const T = [[cu + E, cv + E], [cu + 0.5 - E, cv + E], [cu + 0.5 - E, cv + 0.5 - E], [cu + E, cv + 0.5 - E]];
    for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...P[i]); n.push(N.x, N.y, N.z); uv.push(...T[i]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: grimeTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  m.name = 'shop grime'; m.renderOrder = 4; scene.add(m);
}

// ---------------------------------------------------------------- LED ceiling panels + the floor's sheen
// Rows of 600x1200 LED panels set into the ceiling's tile grid (one glowing mesh and one frame batch for the lot),
// and their reflections in the polished floor: one quad per panel, placed in the vertex shader where a mirror in the
// floor would show that panel from wherever the eye is (so it slides about as you walk, as a shiny floor does), soft
// and smeared towards you. One draw for the whole shop, no real lights, no render-to-texture.
function ceilingPanels(k, scene) {
  const B = k.bounds, Y = B.y1 - 0.01, at = [];
  const sx = (x) => B.x0 + 0.3 + 0.6 * Math.round((x - B.x0 - 0.3) / 0.6), sz = (z) => B.z0 + 0.6 + 1.2 * Math.round((z - B.z0 - 0.6) / 1.2);
  for (let x = -9.5; x <= 2.5; x += 3) for (let z = -13.0; z <= 13.2; z += 2.4) at.push([sx(widenX(x)), sz(z)]);
  for (let x = 4.5; x <= 10.5; x += 3) for (const z of [10.1, 12.5]) at.push([sx(widenX(x)), sz(z)]);
  const lens = canvasTex(64, 128, (g, w, h) => {      // a diffuser: bright and even, a soft fall-off round its edge
    g.fillStyle = '#dfe6ee'; g.fillRect(0, 0, w, h); const e = 7;
    for (let i = 0; i < e; i++) { const t = i / e; g.fillStyle = `rgba(255,255,255,${0.25 + t * 0.75})`; g.fillRect(i + 2, i + 2, w - 2 * i - 4, h - 2 * i - 4); }
    g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect(e + 2, e + 2, w - 2 * e - 4, h - 2 * e - 4); }, { mips: false });
  // the suspended ceiling's grid on the tile lines (main runners along z, cross tees along x), stopping at the walls and
  // anything else that meets the ceiling
  const fp = frame(k, 0, 0, 0), top = B.y1, solid = (k.boxRec || []).filter(r => r.max[1] >= top - 0.02 && r.min[1] < top - 0.05);
  const runs = (c, a0, a1, alongZ) => { let cut = [[a0, a1]];
    for (const r of solid) { const [f0, f1, b0, b1] = alongZ ? [r.min[0], r.max[0], r.min[2], r.max[2]] : [r.min[2], r.max[2], r.min[0], r.max[0]];
      if (c <= f0 - 0.012 || c >= f1 + 0.012) continue;
      cut = cut.flatMap(([u, v]) => (b1 <= u || b0 >= v) ? [[u, v]] : [[u, b0], [b1, v]].filter(([p, q]) => q - p > 0.05)); }
    for (const [ax, az, bx, bz, h] of k.ceilCuts || []) {      // (slanted headers: where the line crosses one)
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, [p0, p1, q0, dp, dq] = alongZ ? [ax, bx, az, dx, dz] : [az, bz, ax, dz, dx];
      if (Math.abs(dp) < 0.05 || c < Math.min(p0, p1) - 0.1 || c > Math.max(p0, p1) + 0.1) continue;
      const m = q0 + (c - p0) / dp * dq, w = (h + 0.012 * Math.abs(dq)) / Math.abs(dp) + 0.002;
      cut = cut.flatMap(([u, v]) => (m + w <= u || m - w >= v) ? [[u, v]] : [[u, m - w], [m + w, v]].filter(([p, q]) => q - p > 0.05)); }
    return cut; };
  for (let x = B.x0 + 0.6; x < B.x1 - 0.05; x += 0.6) for (const [u, v] of runs(x, B.z0, B.z1, true)) fp(bev(0.024, 0.01, v - u, 0.002), 0xe8eaec, PAINT, 0.4, x, top - 0.006, (u + v) / 2);
  for (let z = B.z0 + 0.6; z < B.z1 - 0.05; z += 0.6) for (const [u, v] of runs(z, B.x0, B.x1, false)) fp(bev(v - u, 0.008, 0.024, 0.002), 0xe8eaec, PAINT, 0.4, (u + v) / 2, top - 0.005, z);
  const P = [], UV = [];
  for (const [x, z] of at) { const a = 0.27, b = 0.57;      // (wound to face down)
    P.push(x - a, Y, z - b, x + a, Y, z - b, x + a, Y, z + b, x - a, Y, z - b, x + a, Y, z + b, x - a, Y, z + b); UV.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    for (const e of [-1, 1]) { fp(bev(0.018, 0.012, 1.176, 0.003), 0xd4d8dc, METAL, 0.55, x + e * 0.279, B.y1 - 0.007, z); fp(bev(0.54, 0.012, 0.018, 0.003), 0xd4d8dc, METAL, 0.55, x, B.y1 - 0.007, z + e * 0.579); }      // (its aluminium frame, the diffuser set in it)
    k.halo(x, Y - 0.05, z, 0.75, 0xeef4ff); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: lens, color: 0xf6f9ff, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  m.name = 'led panels'; scene.add(m);
  // the floor's sheen: each panel mirrored in the floor
  const SP = [], SC = [], SL = [];
  for (const [x, z] of at) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { SP.push(x, Y, z); SC.push(u, v); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); sg.setAttribute('corner', new THREE.Float32BufferAttribute(SC, 2));
  sg.boundingSphere = new THREE.Sphere(new THREE.Vector3((B.x0 + B.x1) / 2, 0, (B.z0 + B.z1) / 2), Math.hypot(B.x1 - B.x0, B.z1 - B.z0));
  const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { k: { value: 0.34 } },
    vertexShader: `attribute vec2 corner; varying vec2 vC; varying float vF;
      void main() {
        vec3 lamp = (modelMatrix * vec4(position, 1.0)).xyz, eye = cameraPosition, img = vec3(lamp.x, -lamp.y, lamp.z);
        float t = eye.y / max(eye.y - img.y, 0.01);
        vec3 c = eye + (img - eye) * t; c.y = 0.007;
        vec2 dir = c.xz - eye.xz; float d = length(dir); dir = d > 0.01 ? dir / d : vec2(0.0, 1.0);
        vec2 side = vec2(-dir.y, dir.x);
        // the panel's own size seen in the mirror, smeared along the view (a polished, not glassy, floor)
        float sx = 0.32 * t + 0.10, sl = (0.6 * t + 0.25) * (1.0 + d * 0.25);
        vec2 p = c.xz + side * corner.x * sx + dir * corner.y * sl;
        vC = corner; vF = clamp(d / (d + eye.y * 1.2), 0.25, 1.0);      // (stronger looking across the floor than straight down)
        gl_Position = projectionMatrix * viewMatrix * vec4(p.x, 0.007, p.y, 1.0);
      }`,
    fragmentShader: `uniform float k; varying vec2 vC; varying float vF;
      void main() { vec2 q = abs(vC); float a = (1.0 - smoothstep(0.35, 1.0, q.x)) * (1.0 - smoothstep(0.25, 1.0, q.y)); gl_FragColor = vec4(vec3(0.93, 0.96, 1.0) * a * k * vF, 1.0); }` });
  const sheen = new THREE.Mesh(sg, sm); sheen.name = 'floor sheen'; sheen.frustumCulled = false; sheen.renderOrder = 1; scene.add(sheen);
  const cols = new Map(); for (const [x, z] of at) { const c = cols.get(x) || cols.set(x, [x, z, z]).get(x); c[1] = Math.min(c[1], z); c[2] = Math.max(c[2], z); } return [...cols.values()];      // (each row of them: x, the first's z, the last's)
}
