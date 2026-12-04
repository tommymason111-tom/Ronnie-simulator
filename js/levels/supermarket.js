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
import * as THREE from 'three';
import { Stock, priceTex } from './stock.js';
import { Kit, tileTex, canvasTex, FONT, streetViewTex } from './kit.js';
import { Dormant } from './dormant.js';
import { buildLidlExterior } from './lidlExterior.js';
import { part } from '../geo.js';
import { bev, tagRange, guessKind, reliefFromMaps, WOOD, METAL, GLAZE, PAINT, STONE } from './surface.js';
import { frame, FACE, gondola, multideck, headerBoard, glassDoors, wireBins, cardOnStick, pallet as palletFit, crate, hangingSign, bracket, rollCage, tallBin, MD_TOP } from './shopfit.js';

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
const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const inside = (x, z) => INSIDE.some(p => inPoly(p, x, z));

export function buildSupermarket(scene) {
  const sceneStart = scene.children.length;
  const k = new Kit(scene, { x0: -11, x1: 14.4, z0: -14.7, z1: 14.7, y1: H });
  k.bakeIn = () => true;      // (baked light from the strip lights: all of it is indoors)
  const WALL = 0xe2dfd8, BLUE = 0x1e4ea8, YEL = 0xffd400, RED = 0xe53935, SHELF = 0xc6c9cd, LEDGE = 0xdadcdf, BLACK = 0x26282c, STEEL = 0xa8aeb6, CHROME = 0xd8dce0, WHITE = 0xfafafa;
  const R = (x0, z0, x1, z1, h, y, color, opts) => k.box(Math.abs(x1 - x0), h, Math.abs(z1 - z0), (x0 + x1) / 2, y ?? h / 2, (z0 + z1) / 2, color, opts);
  const cartons = [];      // (cardboard boxes: their solid box as usual, drawn printed from the shop's atlas: see shopAtlas)
  const carton = (...a) => { R(...a); k.parts.pop(); cartons.push({ r: k.boxRec[k.boxRec.length - 1], col: a[6] }); };
  const T2 = 0.08;
  const wallX = (x, z0, z1, h = H, c = WALL) => R(x - T2, z0 - T2, x + T2, z1 + T2, h, h / 2, c, { collide: true, block: true });
  const wallZ = (z, x0, x1, h = H, c = WALL) => R(x0 - T2, z - T2, x1 + T2, z + T2, h, h / 2, c, { collide: true, block: true });
  const sign = (t, w, h, pos, rot, o = {}) => k.label(t, w, h, pos, rot, o);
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
  const glassMat = new THREE.MeshLambertMaterial({ color: 0xd8f0f8, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const glass = (x, y, z, w, h, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 3; scene.add(m); return m; };
  const stock = new Stock(), PRICES = priceTex(), dorm = new Dormant();
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ================================================================ shell
  k.floor(-11, -14.7, 14.4, 14.7, tileTex('#d2d1cd', '#c9c8c4', '#a9a8a4', 64), 0.002, 1.2);      // (light grey, a shade down from white: the lights' sheen shows in it)
  k.floor(3.4, -14.7, 8.5, -1.4, tileTex('#9a9a96', '#8e8e8a', '#6e6e6a', 64), 0.003, 1.5);          // stock room concrete
  { const t = tileTex('#b84a32', '#a8442e', '#7a2e1e', 48); t.wrapS = t.wrapT = THREE.RepeatWrapping;        // bake-off room: red quarry tiles (only behind the glass)
    const g = new THREE.ShapeGeometry(new THREE.Shape(INSIDE[2].map(([x, z]) => new THREE.Vector2(x, z)))); g.rotateX(Math.PI / 2);
    const uv = g.attributes.uv, pa = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pa.getX(i) / 0.6, pa.getZ(i) / 0.6);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); m.position.y = 0.0035; scene.add(m); }
  k.floor(11, 9.0, 14.4, 14.7, tileTex('#7a7a78', '#707070', '#5a5a58', 64), 0.003, 1.0);           // foyer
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
    const sg = new THREE.PlaneGeometry(0.2, 2.18);
    for (let i = 0, z = za + 0.08; z < zb - 0.08; z += 0.13, i++) { const m = new THREE.Mesh(sg, stripMat); m.position.set(3.4 + (i % 2 ? 0.012 : -0.012), 1.17, z + 0.06); m.rotation.y = Math.PI / 2 + Math.sin(i * 1.7) * 0.18; m.rotation.z = Math.sin(i * 2.3) * 0.02; m.renderOrder = 3; scene.add(m); }
    R(3.3, za, 3.5, zb, 0.06, 2.28, 0x777c84);                                                                  // the strip rail
    for (const z of [za, zb]) { R(3.28, z - 0.06, 3.52, z + 0.06, 2.3, 1.15, STL); R(3.22, z - 0.05, 3.28, z + 0.05, 0.8, 0.5, 0xffd400); }   // steel jambs, yellow buffers
    R(3.27, za - 0.06, 3.53, zb + 0.06, 0.08, 2.34, STL);
    for (const z of [za + 0.03, zb - 0.03]) for (const y of [0.3, 0.8]) R(3.2, z - 0.025, 3.28, z + 0.025, 0.05, y, 0x3a3c40);   // corner guards
    // hazard tape across the floor at the threshold
    const tape = canvasTex(256, 32, (g, w, h) => { for (let x = -32; x < w + 32; x += 32) { g.fillStyle = '#ffd400'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x + 32, h); g.lineTo(x + 16, h); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 48, h); g.lineTo(x + 32, h); g.fill(); } });
    k.label('tape', zb - za, 0.1, [3.2, 0.006, (za + zb) / 2], [-Math.PI / 2, 0, Math.PI / 2], { tex: tape });
    // the lit sign box over the door
    R(3.18, za + 0.05, 3.3, zb - 0.05, 0.36, 2.62, 0xc62828);
    // notices and a keypad beside it
    k.box(0.06, 0.16, 0.1, 3.29, 1.35, zb + 0.22, 0x2a2a2a); k.box(0.01, 0.1, 0.07, 3.255, 1.36, zb + 0.22, 0x445566); k.lamp(3.25, 1.43, zb + 0.22, 0x39ff14, 0.01, false);
    blk(3.2, za - 0.08, 3.55, za + 0.06, H); blk(3.2, zb - 0.06, 3.55, zb + 0.08, H);
    // a cage trolley of stock waiting by the door, a tall bin
    const cz = za - 0.33, cp = frame(k, 2.975, cz, FACE.nx);      // (its open front to the shop)
    rollCage(cp, 0.54, 0.55, 1.45); col(2.7, 0.12, cz - 0.27, 3.25, 0.15, cz + 0.27);
    for (let i = 0; i < 6; i++) carton(2.73 + (i % 2) * 0.26, cz - 0.22, 2.97 + (i % 2) * 0.26, cz + 0.22, 0.3, 0.301 + Math.floor(i / 2) * 0.302, [0xc8a070, 0xd6b48a, 0xb8905a][i % 3]);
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
  wallX(11, G2[1], 9.5); wallX(11, 11.7, 12.6); wallX(11, 14.4, 14.7);
  for (const [z0, z1] of [[9.5, 11.7], [12.6, 14.4]]) { R(10.92, z0, 11.08, z1, H - 2.4, 2.4 + (H - 2.4) / 2, WALL); R(10.9, z0, 11.1, z1, 0.06, 2.37, BLACK); for (const z of [z0 + 0.04, z1 - 0.04]) R(10.92, z - 0.04, 11.08, z + 0.04, 2.4, 1.2, BLACK); }
  for (const [z0, z1] of [[9.5, 9.85], [11.35, 11.7]]) R(10.97, z0, 11.03, z1, 2.3, 1.15, 0xbfe0ee);
  sign('ENTRANCE', 1.4, 0.3, [10.88, 2.6, 10.6], [0, -Math.PI / 2, 0], BS); sign('EXIT', 1.0, 0.3, [10.88, 2.6, 13.5], [0, -Math.PI / 2, 0], { ...BS, bg: '#fff', fg: '#1e4ea8' });
  sign('NO ENTRY', 0.6, 0.25, [11.095, 2.7, 13.5], [0, Math.PI / 2, 0], { bg: '#c62828', fg: '#fff', border: null, size: 60 });
  R(10.6, 12.62, 10.66, 14.38, 0.06, 1.0, STEEL); for (const z of [12.65, 13.5, 14.35]) R(10.6, z - 0.03, 10.66, z + 0.03, 1.0, 0.5, STEEL);
  k.blockers.push({ x0: 10.55, x1: 10.7, z0: 12.62, z1: 13.1, y1: 1.0 });
  // the foyer: glass doors out to the car park, flowers along the wall
  wallZ(9.0, 11, 14.4); wallX(14.4, 9.0, 14.7);
  k.window(14.36, 1.3, 11.8, 2.6, 2.4, -Math.PI / 2, carParkTex(2), { frame: BLACK, bars: 1 });
  sign('LIDL', 2.2, 0.55, [14.305, 3.0, 11.8], [0, -Math.PI / 2, 0], { tex: logoTex(), glow: true });
  for (let i = 0; i < 9; i++) {
    const x = 11.4 + i * 0.33, z = 9.35 + (i % 2) * 0.28, y = (i % 2) * 0.25;
    k.cyl(0.13, 0.11, 0.28, x, y + 0.14, z, 0x2a2c30, 10);
    for (let j = 0; j < 7; j++) { const a = j * 0.9 + i, r = 0.06 + (j % 3) * 0.03; k.box(0.008, 0.45, 0.008, x + Math.cos(a) * r * 0.5, y + 0.45, z + Math.sin(a) * r * 0.5, 0x3a7a2a); k.parts.push(...[]); k.cyl(0.04, 0.03, 0.05, x + Math.cos(a) * r, y + 0.68 + (j % 2) * 0.05, z + Math.sin(a) * r, [0xe91e63, 0xffeb3b, 0xffffff, 0xff7043, 0xab47bc][(i + j) % 5], 7); }
  }
  R(11.2, 9.1, 14.3, 9.75, 0.25, 0.125, BLACK, { block: true });
  sign('FRESH FLOWERS £2.99 (RONNIE ATE THE DAFFODILS)', 2.4, 0.3, [12.8, 1.55, 9.1], [0, 0, 0], { bg: '#ffd400', fg: '#1e4ea8', border: null, size: 40 });
  // lights
  // (the lights themselves: LED panels set into the ceiling grid, built after the aisles are widened: ceilingPanels below)
  for (let x = -9.5; x <= 2.5; x += 3) for (let z = -12; z <= 13; z += 5) k.pool(x, 0, z, 3.2, 0xf4f8ff);
  k.bakeLamps = []; for (let x = -9.5; x <= 2.5; x += 3) for (let z = -13.5; z <= 13.5; z += 2.25) k.bakeLamps.push([widenX(x), H - 0.06, z, 0.4, 5]);   // (the strip lights, for the baked light falloff)
  for (let x = 4.5; x <= 10.5; x += 3) for (const z of [10, 12, 14]) k.bakeLamps.push([widenX(x), H - 0.06, z, 0.4, 5]);
  for (const [x, z] of [[5.5, 11], [8.5, 11.5], [12.7, 11.8]]) k.pool(x, 0, z, 3, 0xf4f8ff);
  R(-10.92, -14.6, -10.9, 14.6, 0.25, 2.9, BLUE); R(-10.92, -14.6, -10.9, 14.6, 0.08, 2.72, YEL);
  R(-10.9, 14.6, 10.9, 14.62, 0.25, 3.1, BLUE); R(-10.9, 14.6, 10.9, 14.62, 0.08, 2.92, YEL);
  // tall windows all along the front: floor to head height, the car park outside
  { // (real glass: the car park outside is built in 3D, lidlExterior.js)
    for (let x = -10.6; x < 10.6; x += 2.4) {
      const w = Math.min(2.3, 10.8 - x - 0.05), cx = x + w / 2;
      glass(cx, 1.1, 14.59, w, 2.15, Math.PI);
      R(x - 0.04, 14.52, x + 0.04, 14.62, 2.25, 1.12, BLACK);
    }
    R(-10.9, 14.5, 10.9, 14.62, 0.08, 2.22, BLACK); R(-10.9, 14.5, 10.9, 14.62, 0.06, 0.03, BLACK);
  }

  // ================================================================ shelving
  const LEVELS = [0.1, 0.55, 1.05, 1.5];
  // a tall double-sided gondola run along z
  const shelf = (x, z0, z1, left, right) => {
    const len = z1 - z0, zc = (z0 + z1) / 2;
    gondola(k, x, z0, z1, { levels: LEVELS });
    col(x - 0.25, 0, z0, x + 0.25, 1.8, z1); blk(x - 0.25, z0, x + 0.25, z1, 1.8); ghost(x - 0.22, 0, z0, x + 0.22, 1.8, z1);
    for (const [side, cats] of [[-1, left], [1, right]]) {
      LEVELS.forEach((y, li) => {
        col(x + side * 0.25, y - 0.0125, z0, x + side * 0.55, y + 0.015, z1);
        k.texBox(0.005, 0.033, len - 0.01, x + side * 0.5665, y - 0.0075, zc, PRICES, { tile: 0.5 });      // (in the shelf's ticket channel)
        stock.addRun(cats[li], x + side * 0.41, y + 0.016, z0 + 0.05, z1 - 0.05, side);      // (two rows deep, clear of the spine)
      });
      for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.55) for (const y of [0.62, 1.12, 1.57]) k.spawns.push(new THREE.Vector3(x + side * 0.45, y, z + (y > 1 ? 0.2 : 0)));
    }
    k.blockers.push({ x0: x - 0.56, x1: x + 0.56, z0, z1, y1: 1.8 });
  };
  const wallShelf = (x, z0, z1, dir, cats) => {
    const len = z1 - z0, zc = (z0 + z1) / 2;
    gondola(k, x, z0, z1, { sides: [dir], spine: 0.06, shelf: 0.46, base: 0.545, H: 2.0, levels: LEVELS });
    col(x - 0.06, 0, z0, x + 0.06, 2.0, z1); ghost(x - 0.06, 0, z0, x + 0.06, 2.0, z1);
    LEVELS.forEach((y, li) => { col(x + dir * 0.06, y - 0.0125, z0, x + dir * 0.46, y + 0.015, z1); k.texBox(0.005, 0.033, len - 0.01, x + dir * 0.4765, y - 0.0075, zc, PRICES, { tile: 0.5 }); stock.addRun(cats[li], x + dir * 0.3, y + 0.016, z0 + 0.05, z1 - 0.05, dir); });
    for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.55) for (const y of [0.62, 1.12, 1.57]) k.spawns.push(new THREE.Vector3(x + dir * 0.36, y, z));
    k.blockers.push({ x0: Math.min(x, x + dir * 0.48), x1: Math.max(x, x + dir * 0.48), z0, z1, y1: 2 });
  };
  // an open multideck chiller along x (facing +z/-z) or along z (facing +x/-x); `tiers` 4 (tall) or 3 (low island)
  const chiller = (along, c, a0, a1, dir, cats, tag) => {
    const len = a1 - a0, ac = (a0 + a1) / 2, ry = along === 'x' ? (dir > 0 ? FACE.pz : FACE.nz) : (dir > 0 ? FACE.px : FACE.nx);
    const W = (o, a) => along === 'x' ? [a, c + dir * o] : [c + dir * o, a];      // (a spot: o out from the back, a along)
    const box2 = (o0, o1, y0, y1, fn) => { const [xa, za] = W(o0, a0), [xb, zb] = W(o1, a1); fn(xa, y0, za, xb, y1, zb); };
    const TOP = MD_TOP, tiers = [0.35, 0.75, 1.15, 1.55];
    const [mx, mz] = W(0, ac); multideck(k, mx, mz, ry, len, tiers);
    box2(0, 0.06, 0, TOP - 0.1, ghost);      // (under 2.2m: not taken for a wall by the skirting) box2(0.06, 0.66, 0, 0.3, (...b) => { ghost(...b); col(...b); });
    tiers.forEach((y, li) => {
      box2(0.08, 0.58, y - 0.011, y + 0.011, col);
      const pc = c + dir * 0.5965, pz = y - 0.0105, run = 0.3;
      if (along === 'x') { k.texBox(len - 0.1, 0.033, 0.005, ac, pz, pc, PRICES, { tile: 0.5 }); stock.addRunX(cats[li], c + dir * run, y + 0.013, a0 + 0.05, a1 - 0.05, dir); }
      else { k.texBox(0.005, 0.033, len - 0.1, pc, pz, ac, PRICES, { tile: 0.5 }); stock.addRun(cats[li], c + dir * run, y + 0.013, a0 + 0.05, a1 - 0.05, dir); }
      for (let a = a0 + 0.35; a < a1 - 0.3; a += 0.6) k.spawns.push(along === 'x' ? new THREE.Vector3(a, y + 0.07, c + dir * (run + 0.12)) : new THREE.Vector3(c + dir * (run + 0.12), y + 0.07, a));
    });
    for (let a = a0 + 1; a < a1; a += 2) k.lamp(along === 'x' ? a : c + dir * 0.5, 1.98, along === 'x' ? c + dir * 0.5 : a, 0xe0f4ff, 0.05, false);
    if (along === 'x') blk(a0, Math.min(c, c + dir * 0.68), a1, Math.max(c, c + dir * 0.68), TOP); else blk(Math.min(c, c + dir * 0.68), a0, Math.max(c, c + dir * 0.68), a1, TOP);
    if (tag) { const bw = Math.min(len - 0.2, 2.4); headerBoard(k, mx, mz, ry, bw, 0.36, TOP, 0.6);
      const [sx, sz] = W(0.6 + 0.0165, ac); sign(tag, bw - 0.2, 0.32, [sx, TOP + 0.28, sz], [0, ry, 0], BS); }
  };
  // a stack of drinks / crisps / chocolate on a pallet at an aisle end, with a price board on a pole
  const STACKS = { can: ['KOLA 24 CANS £6.99', 0.125, 6], bottle: ['KOLA 2L 2 FOR £3', 0.32, 3], crisps: ['CRISPS MULTIPACK £1.49', 0.27, 3], choc: ['CHOCOLATE 3 FOR £2', 0.17, 4], wine: ['WINE £4.99', 0.345, 2] };
  const endStack = (x, z, cat, dir) => {      // a slim stack of boxes/packs against the end of an aisle (dir: which way it faces)
    const [txt, lh] = STACKS[cat], layers = Math.max(2, Math.min(4, Math.floor(0.62 / (lh + 0.008)))), cz = z + dir * 0.17;
    const put = frame(k, x, cz, dir > 0 ? FACE.pz : FACE.nz);
    palletFit(put, 0, 0, 0.96, 0.32, 0, 0.08); col(x - 0.47, 0.06, cz - 0.15, x + 0.47, 0.08, cz + 0.15); ghost(x - 0.48, 0, cz - 0.16, x + 0.48, 0.08, cz + 0.16);
    stock.addStack(cat, x, cz, 0.88, 0.26, 0.08, layers, lh + 0.008, dir, cat === 'bottle' ? 0.1 : cat === 'can' ? 0.072 : cat === 'crisps' ? 0.11 : 0.1);
    const top = 0.09 + layers * (lh + 0.008);
    // a cardboard layer pad on top, the price board on a pole clamped to it in an aluminium frame
    put(bev(0.94, 0.008, 0.3, 0.003), 0xd2b080, PAINT, 0.1, 0, top + 0.004, 0);
    put(new THREE.CylinderGeometry(0.009, 0.009, 0.3, 8), 0x888c92, METAL, 0.6, 0, top + 0.15, -0.012); put(bev(0.06, 0.012, 0.05, 0.004), 0x333333, PAINT, 0.3, 0, top + 0.014, -0.012);
    put(bev(0.52, 0.24, 0.02, 0.008), 0xffd400, PAINT, 0.35, 0, top + 0.2, 0);
    for (const e of [-1, 1]) { put(bev(0.544, 0.012, 0.026, 0.004), 0xc8ccd0, METAL, 0.65, 0, top + 0.2 + e * 0.126, 0); put(bev(0.012, 0.264, 0.026, 0.004), 0xc8ccd0, METAL, 0.65, e * 0.266, top + 0.2, 0); }
    sign(txt, 0.5, 0.22, [x, top + 0.2, cz + dir * 0.0115], [0, dir > 0 ? 0 : Math.PI, 0], { bg: '#ffd400', fg: '#1e4ea8', border: null, size: 40 });
    k.spawns.push(new THREE.Vector3(x, top + 0.1, cz));
    blk(x - 0.48, cz - 0.16, x + 0.48, cz + 0.16, top);
  };

  // ---- back wall: MILK, then more fridges
  chiller('x', -14.62, -10.9, -6.1, 1, ['milk', 'milk', 'milk', 'yog'], 'MILK');
  chiller('x', -14.62, -6.0, 2.65, 1, ['meat', 'yog', 'jar', 'yog'], 'CHEESE, HAM & YOGHURTS');
  sign('MILK: 4 PINTS FOR £1.45 (RONNIE: "IS THAT ONE SERVING?")', 2.4, 0.4, [-8.5, 2.75, -14.61], [0, 0, 0], { bg: '#fff', fg: '#1e4ea8', border: '#ffd400', size: 40 });
  // ---- top half: all low, so you can see right over it
  const ZA0 = -12.3, ZA1 = -5.9, ZB0 = -3.5, ZB1 = 3.5;
  const AX = -7.7, BX = -4.5, CX = -1.3;
  // chest freezers along the left wall
  const chest = (x0, x1, z0, z1, dir) => {
    R(x0, z0, x1, z1, 0.85, 0.425, WHITE, { collide: true }); R(x0 - 0.02, z0, x1 + 0.02, z1, 0.08, 0.04, BLACK);
    R(x0 + 0.04, z0 + 0.04, x1 - 0.04, z1 - 0.04, 0.02, 0.87, 0xbfe3f5);
    const cx = (x0 + x1) / 2; stock.addStack('froze', cx, (z0 + z1) / 2, x1 - x0 - 0.2, z1 - z0 - 0.2, 0.5, 2, 0.06, dir, 0.17);
    k.texBox(0.006, 0.05, z1 - z0, dir > 0 ? x1 + 0.005 : x0 - 0.005, 0.78, (z0 + z1) / 2, PRICES, { tile: 0.5 });
    for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.6) k.spawns.push(new THREE.Vector3(cx, 0.95, z));
    blk(x0, z0, x1, z1, 0.9);
  };
  // tall upright freezers with glass doors: shelves of frozen food lit inside, a frosty glow, handles, a header strip
  const freezerBank = (x, z0, z1, dir, cats = ['froze', 'froze', 'froze', 'froze']) => {      // a bank against x (its back), doors facing dir (+1 / -1 along x)
    const D = 0.72, H2 = 2.15, len = z1 - z0, zc = (z0 + z1) / 2, fx = x + dir * D, SH = [0.35, 0.78, 1.21, 1.64], TO = D - 0.1;
    glassDoors(k, x, zc, dir > 0 ? FACE.px : FACE.nx, len, D, H2, { shelves: SH, shelfTo: TO });
    ghost(x, 0, z0, x + dir * 0.06, H2, z1); ghost(x, 0, z0, fx, 0.12, z1); ghost(x, H2, z0, fx, H2 + 0.08, z1);
    SH.forEach((y, li) => { col(x, y - 0.0125, z0 + 0.05, x + dir * (TO - 0.02), y + 0.0125, z1 - 0.05);
      stock.addRun(cats[li], x + dir * 0.35, y + 0.013, z0 + 0.08, z1 - 0.08, dir); if (cats[li] !== 'milk') stock.addRun(cats[li], x + dir * 0.18, y + 0.013, z0 + 0.08, z1 - 0.08, dir);
      k.texBox(0.005, 0.033, len - 0.1, x + dir * (TO - 0.02 + 0.0165), y - 0.0075, zc, PRICES, { tile: 0.5 });
      for (let z = z0 + 0.4; z < z1 - 0.3; z += 0.7) k.spawns.push(new THREE.Vector3(x + dir * 0.45, y + 0.08, z)); });
    // the glass in the doors (one pane for the bank: the frames hold it)
    const dh = H2 - 0.125, g = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.06, dh - 0.06), glassMat); g.position.set(fx + dir * 0.016, 0.12 + dh / 2, zc); g.rotation.y = dir * Math.PI / 2; g.renderOrder = 3; scene.add(g);
    for (let z = z0 + 0.4; z < z1; z += 0.9) k.lamp(fx - dir * 0.06, H2 - 0.12, z, 0xe0f4ff, 0.05, false);
    k.pool(fx + dir * 0.8, 0, zc, Math.min(4, len), 0xdff2ff);
    blk(Math.min(x, fx) - 0.02, z0, Math.max(x, fx) + 0.02, z1, H2 + 0.1);
  };
  freezerBank(-10.95, -13.6, -6.2, 1);
  // the freezer island: chest freezers back to back
  freezerBank(AX, ZA0, ZA1, -1); freezerBank(AX, ZA0, ZA1, 1);                          // the freezer aisle: tall, doors both sides
  // the MIDDLE AISLE: wire basket bins on a low plinth, special buys tipped in, price cards on sticks
  const CARDS = ['AIR FRYER £39.99', 'DRILL SET £24.99', 'SNORKEL SET £9.99', 'HEATED BLANKET £29.99', 'SLOW COOKER £19.99', 'SKI GOGGLES £12.99', 'WELDING MASK £14.99', 'PRESSURE WASHER £59.99', 'KITCHEN ROLL 4 £1.99', 'PADDLING POOL £7.99'];
  const cardTex = CARDS.map(t => canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#ffd400'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, w, 30); g.fillStyle = '#fff'; g.font = `900 20px ${FONT}`; g.textAlign = 'center'; g.fillText('MIDDLE OF LIDL', w / 2, 22); const [name, price] = [t.slice(0, t.lastIndexOf(' ')), t.slice(t.lastIndexOf(' ') + 1)]; g.fillStyle = '#1e4ea8'; g.font = `900 22px ${FONT}`; g.fillText(name, w / 2, 58, w - 12); g.fillStyle = '#e53935'; g.font = `900 40px ${FONT}`; g.fillText(price, w / 2, 106); }));
  const baskets = (x, z0, z1) => {
    const len = z1 - z0, zc = (z0 + z1) / 2, W = 1.1, FL = 0.42, TOPY = 0.92;
    const n = Math.max(2, Math.round(len / 1.25)), bl = len / n;
    wireBins(k, x, z0, z1, n, { W, FL, TOPY }); ghost(x - W / 2, 0, z0, x + W / 2, 0.12, z1);
    for (let i = 0; i < n; i++) {
      const b0 = z0 + i * bl + 0.03, b1 = b0 + bl - 0.06, bc = (b0 + b1) / 2;
      col(x - W / 2 + 0.03, FL - 0.006, b0, x + W / 2 - 0.03, FL + 0.006, b1);                                 // mesh floor
      for (const side of [-1, 1]) {
        const cat = ['buy', 'buy', 'roll', 'buy', 'buy'][Math.floor(rnd() * 5)];
        stock.addStack(cat, x + side * 0.27, bc, 0.44, bl - 0.16, FL + 0.01, cat === 'roll' ? 2 : 2, cat === 'roll' ? 0.25 : 0.33, side, cat === 'roll' ? 0.2 : 0.3);
        const tex = cardTex[Math.floor(rnd() * cardTex.length)];
        cardOnStick(k, x + side * (W / 2 - 0.05), TOPY, bc, side > 0 ? FACE.px : FACE.nx);
        sign('card', 0.34, 0.17, [x + side * (W / 2 - 0.05 + 0.0075), TOPY + 0.42, bc], [0, side * Math.PI / 2, 0], { tex });
        k.spawns.push(new THREE.Vector3(x + side * 0.27, TOPY + 0.15, bc + (rnd() - 0.5) * 0.4));
      }
    }
    blk(x - W / 2, z0, x + W / 2, z1, TOPY);
  };
  baskets(BX, ZA0, ZA1); baskets(CX, ZA0, ZA1);
  // the meat: a low double-sided chiller island
  freezerBank(0.85, ZA0 + 0.3, ZA1 - 0.3, -1, ['meat', 'meat', 'meat', 'meat']); freezerBank(0.85, ZA0 + 0.3, ZA1 - 0.3, 1, ['meat', 'yog', 'meat', 'jar']);   // tall glass-door fridges, both sides
  // the right-hand wall: dairy & salad fridges, the MONSTER fridge
  freezerBank(3.32, -11.9, -6.0, -1, ['yog', 'milk', 'meat', 'jar']);                   // dairy, salads & ready meals: glass-door fridges
  // the MONSTER fridge: black cabinet, lit green inside, three shelves packed with real cans behind a glass door
  { const x1 = 3.32, x0 = 2.7, z0 = -14.0, z1 = -12.3, zc = (z0 + z1) / 2, FH = 2.0;
    const SH = [0.16, 0.6, 1.04, 1.48], D = x1 - x0, dh = FH - 0.125;
    glassDoors(k, x1, zc, FACE.nx, z1 - z0, D, FH, { shelves: SH, shelfTo: D - 0.03, body: BLACK, liner: 0x0e2a12, header: 0x0a0a0a, doors: 2, frameCol: 0x111111, hdrH: 0.28 });
    ghost(x1 - 0.06, 0, z0, x1, FH, z1); ghost(x0, 0, z0, x1, 0.12, z1);
    SH.forEach(y => { col(x0 + 0.05, y - 0.0125, z0 + 0.06, x1 - 0.02, y + 0.0125, z1 - 0.06);
      stock.addRun('can', x0 + 0.3, y + 0.012, z0 + 0.1, z1 - 0.1, -1);
      for (let z = z0 + 0.3; z < z1 - 0.2; z += 0.4) k.spawns.push(new THREE.Vector3(x0 + 0.2, y + 0.1, z)); });
    for (const y of [0.45, 0.9, 1.35, 1.8]) k.lamp(x0 + 0.08, y, zc, 0x6aff4a, 0.05, false);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0 - 0.06, dh - 0.06), glassMat); gl.position.set(x0 - 0.016, 0.12 + dh / 2, zc); gl.rotation.y = -Math.PI / 2; gl.renderOrder = 3; scene.add(gl);
    const hdr = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, w, h); g.fillStyle = '#39ff14'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MONSTER', w / 2, h / 2 + 2); g.strokeStyle = '#39ff14'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); });
    k.label('MONSTER', z1 - z0 - 0.1, 0.24, [x0 - 0.0315, FH + 0.2, zc], [0, -Math.PI / 2, 0], { tex: hdr, glow: true });
    blk(x0 - 0.06, z0, x1, z1, FH + 0.2);
  }
  k.pool(2.5, 0, -13.1, 2.4, 0x9fffb0);
  // ---- bottom half: alcohol, toiletries, chocolate sweets & crisps, veg
  wallShelf(-10.86, ZB0, ZB1, 1, ['can', 'wine', 'wine', 'bottle']);
  shelf(AX, ZB0, ZB1, ['wine', 'bottle', 'wine', 'wine'], ['toil', 'toil', 'roll', 'toil']);
  shelf(BX, ZB0, ZB1, ['toil', 'roll', 'toil', 'toil'], ['choc', 'sweets', 'crisps', 'choc']);
  shelf(CX, ZB0, ZB1, ['crisps', 'choc', 'sweets', 'crisps'], ['cereal', 'loaf', 'tube', 'cereal']);
  sign('ALCOHOL — CHALLENGE 25 (RONNIE: CHALLENGE 25 SAUSAGE ROLLS)', 2.4, 0.4, [-10.87, 2.45, 0], [0, Math.PI / 2, 0], { bg: '#fff', fg: '#1e4ea8', border: '#ffd400', size: 40 });
  // stacks at the ends of the aisles, along the cross aisle (and the front)
  endStack(AX, ZA1, 'can', 1); endStack(BX, ZA1, 'bottle', 1); endStack(CX, ZA1, 'crisps', 1);
  endStack(AX, ZB0, 'choc', -1); endStack(BX, ZB0, 'can', -1); endStack(CX, ZB0, 'wine', -1);
  endStack(AX, ZB1, 'bottle', 1); endStack(BX, ZB1, 'choc', 1); endStack(CX, ZB1, 'crisps', 1);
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
      fillCrate(t, cx, cz, cw - 0.16, cd - 0.16, 0.68); });
    k.texBox(w - 0.02, 0.034, 0.005, x, 0.64, z + d / 2 + 0.0025, PRICES, { tile: 0.5 }); k.texBox(w - 0.02, 0.034, 0.005, x, 0.64, z - d / 2 - 0.0025, PRICES, { tile: 0.5 });
  };
  crates(0.95, -2.3, 0.95, 2.0, ['broccoli', 'carrot', 'cauliflower', 'pepper', 'cucumber', 'tomato'], 3);
  crates(0.95, 0.15, 0.95, 2.0, ['sprout', 'celery', 'pepper', 'carrot', 'broccoli', 'tomato'], 3);
  crates(0.95, 2.45, 0.95, 1.6, ['apple', 'orange', 'banana', 'pear'], 2);
  // the fruit & veg wall along the right-hand wall: three angled tiers of crates under a mirror
  { const x = 3.32, z0 = -3.6, z1 = 2.4, types = ['apple', 'orange', 'banana', 'pear', 'tomato', 'pepper', 'carrot', 'broccoli', 'cucumber', 'cauliflower'];
    // a black steel stand: base, uprights every bay, three shelves stepping back up the wall, crates on each
    const put = frame(k, x, (z0 + z1) / 2, FACE.nx), L = z1 - z0;      // (lz: out from the wall, -x; lx: +z)
    put(bev(L, 0.3, 0.75, 0.01), BLACK, PAINT, 0.35, 0, 0.15, 0.375); put(bev(L - 0.02, 0.06, 0.012, 0.004), 0x18191b, PAINT, 0.3, 0, 0.05, 0.75);
    k.blockers.push({ x0: x - 0.75, x1: x, z0, z1, y1: 0.3 }); blk(x - 0.8, z0, x, z1, 1.6); ghost(x - 0.75, 0, z0, x, 0.3, z1); ghost(x - 0.03, 0, z0, x, 1.6, z1 + 0.35);
    for (let a = -L / 2 + 0.02; a <= L / 2 - 0.02 + 1e-3; a += (L - 0.04) / 5) put(bev(0.04, 1.2, 0.04, 0.008), BLACK, PAINT, 0.4, a, 0.9, 0.02);
    [[0.42, 0.7], [0.82, 0.5], [1.2, 0.3]].forEach(([y, d], ti) => {
      put(bev(L, 0.04, d + 0.05, 0.008), 0x2a2c30, PAINT, 0.35, 0, y - 0.02, (d + 0.05) / 2); col(x - d - 0.05, y - 0.04, z0, x, y, z1);
      for (let a = -L / 2 + 0.3; a < L / 2; a += (L - 0.6) / 4) put(bracket(d, 0.12, 0.012), BLACK, PAINT, 0.4, a, y - 0.04, 0);
      k.texBox(0.005, 0.03, z1 - z0 - 0.02, x - d - 0.0528, y - 0.02, (z0 + z1) / 2, PRICES, { tile: 0.5 });
      for (let z = z0, i = ti * 3; z < z1 - 0.3; z += 0.6, i++) { crate(put, z + 0.3 - (z0 + z1) / 2, d / 2 + 0.02, 0.54, d, y, 0.1); fillCrate(types[i % types.length], x - d / 2 - 0.02, z + 0.3, d - 0.14, 0.44, y + 0.02); }
    });
    // the mirror in a black frame over the top shelf
    put(bev(L, 0.68, 0.03, 0.01), BLACK, PAINT, 0.4, 0, 1.85, 0.015);
    k.label('mirror', z1 - z0 - 0.06, 0.6, [x - 0.0315, 1.85, (z0 + z1) / 2], [0, -Math.PI / 2, 0], { tex: mirrorTex(), glow: true });
    sign('FRESH FRUIT & VEG — RONNIE HAS NEVER BEEN IN THIS SECTION', 3.2, 0.35, [x - 0.03, 2.45, (z0 + z1) / 2], [0, -Math.PI / 2, 0], { bg: '#2e7d32', fg: '#fff', border: '#ffd400', size: 40 });
    k.spawns.push(new THREE.Vector3(x - 0.3, 1.45, -1.0));
  }
  sign('BANANAS: 5 FOR 50p (RONNIE: "WHAT\'S A BANANA?")', 0.9, 0.3, [0.95, 0.42, 3.256], [0, 0, 0], { bg: '#ffd400', fg: '#1e4ea8', border: null, size: 36 });
  // ---- the hanging aisle signs
  hang('FREEZERS', -9.0, -9.1, 1.8, 0); hang('MIDDLE AISLE', (AX + BX) / 2, -9.1, 2.0, 0); hang('MIDDLE AISLE', (BX + CX) / 2, -9.1, 2.0, 0); hang('FRESH MEAT', 2.2, -9.1, 1.6, 0);
  hang('ALCOHOL', -9.2, 0, 1.8, 0); hang('TOILETRIES', (AX + BX) / 2, 0, 1.8, 0); hang('CHOCOLATE, SWEETS & CRISPS', (BX + CX) / 2, 0, 2.6, 0); hang('FRUIT & VEG', 2.1, 0, 1.6, 0);
  { const t = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#ffd400'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, w, 40); g.fillRect(0, h - 40, w, 40); g.fillStyle = '#1e4ea8'; g.font = `900 110px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MIDDLE OF LIDL', w / 2, h / 2 + 4); });
    const mx = (BX + CX) / 2, mz = -11.4; hangingSign(k, mx, mz, 3.64, 0, H, H - 0.95, 0.94);
    for (const ry of [0, Math.PI]) sign('MIDDLE OF LIDL', 3.6, 0.9, [mx, H - 0.95, mz + (ry ? -0.0115 : 0.0115)], [0, ry, 0], { tex: t, glow: true }); }

  // ================================================================ the bakery: bins in front of the glass, the bake-off room behind
  const BAKE_TYPES = ['croissant', 'painchoc', 'muffin', 'swirl', 'icedbun', 'pretzel', 'doughnut', 'cookie', 'sausageroll'];
  const BAKE_SIZE = { croissant: 0.03, painchoc: 0.03, muffin: 0.038, swirl: 0.015, icedbun: 0.03, pretzel: 0.012, doughnut: 0.03, cookie: 0.01, sausageroll: 0.028, baguette: 0.025 };
  const BAKE_NAME = { croissant: 'CROISSANT 39p', painchoc: 'PAIN AU CHOC 45p', muffin: 'CHOC MUFFIN 69p', swirl: 'CINNAMON SWIRL 55p', icedbun: 'ICED BUN 49p', pretzel: 'PRETZEL 59p', doughnut: 'DOUGHNUT 35p', cookie: 'COOKIE 29p', sausageroll: 'SAUSAGE ROLL 49p', baguette: 'BAGUETTE 45p' };
  const bakeTags = {};
  const bakeTag = (t) => bakeTags[t] || (bakeTags[t] = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#ffd400'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e4ea8'; g.font = `900 30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(BAKE_NAME[t], w / 2, h / 2 + 2, w - 10); }));
  const WOODB = 0xc49a62, WOODD = 0x8a5a2a;
  let bi = 0;
  for (const [[ax, az], [bx, bz]] of [[G0, G1], [G1, G2]]) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux, ry = Math.atan2(-dz, dx);
    // the glass screen (with a header above it), a blue BAKERY band, bins along the front
    glass((ax + bx) / 2, 1.4, (az + bz) / 2, L, 2.8, ry);
    k.box(L + 0.1, H - 2.8, 0.16, (ax + bx) / 2, 2.8 + (H - 2.8) / 2, (az + bz) / 2, WALL, { rot: [0, ry, 0] });
    k.box(L, 0.3, 0.02, (ax + bx) / 2 + nx * 0.09, 3.0, (az + bz) / 2 + nz * 0.09, BLUE, { rot: [0, ry, 0] });
    for (let t = 0; t <= L; t += Math.min(1.2, L)) k.box(0.06, 2.8, 0.06, ax + ux * t, 1.4, az + uz * t, CHROME);
    for (let s = 0; s <= L; s += 0.18) { const x = ax + ux * s, z = az + uz * s; blk(x - 0.1, z - 0.1, x + 0.1, z + 0.1, H); }
    sign('BAKERY', 1.6, 0.4, [(ax + bx) / 2 + nx * 0.11, 3.0, (az + bz) / 2 + nz * 0.11], [0, ry, 0], BS);
    for (let t = 0.5; t < L - 0.45; t += 0.66) {
      const x = ax + ux * t + nx * 0.3, z = az + uz * t + nz * 0.3, at = (lx, lz) => [x + ux * lx + nx * lz, z + uz * lx + nz * lz];
      const box = (w, h, d, lx, y, lz, col, opts) => { const [px, pz] = at(lx, lz); k.box(w, h, d, px, y, pz, col, { rot: [0, ry, 0], ...opts }); };
      box(0.62, 1.42, 0.06, 0, 0.71, -0.22, WOODD);                                                                  // back board
      for (const s of [-1, 1]) box(0.03, 1.42, 0.5, s * 0.3, 0.71, 0, WOODB);                                       // sides
      box(0.62, 0.3, 0.5, 0, 0.15, 0, WOODD);                                                                       // base
      blk(x - 0.32, z - 0.32, x + 0.32, z + 0.32, 1.42);
      if (bi % 5 === 4) {           // a tall basket of baguettes standing up
        box(0.56, 0.5, 0.44, 0, 0.55, 0, 0xb08050);
        for (let i = 0; i < 6; i++) { const [px, pz] = at(-0.2 + (i % 3) * 0.2, -0.08 + Math.floor(i / 3) * 0.16); dorm.add('baguette', px, 0.85 + (i % 2) * 0.05, pz, ry, 0, 0, Math.PI / 2 - 0.15 + (i % 3) * 0.1); }
        sign('tag', 0.3, 0.075, [at(0, 0.226)[0], 0.62, at(0, 0.226)[1]], [0, ry, 0], { tex: bakeTag('baguette') });
      } else {
        [0.35, 0.78, 1.2].forEach((y, ti) => {
          const type = BAKE_TYPES[(bi * 3 + ti) % BAKE_TYPES.length], h = BAKE_SIZE[type] || 0.03;
          box(0.56, 0.02, 0.44, 0, y, 0, 0xf2e6d0);                                                                  // tray
          box(0.56, 0.06, 0.012, 0, y + 0.04, 0.225, 0xcfe8f2);                                                       // a low perspex lip
          k.colliders.push({ min: new THREE.Vector3(x - 0.2, y - 0.02, z - 0.2), max: new THREE.Vector3(x + 0.2, y + 0.012, z + 0.2) });
          for (let i = 0; i < 6; i++) { const [px, pz] = at(-0.18 + (i % 3) * 0.18, -0.1 + Math.floor(i / 3) * 0.2); dorm.add(type, px, y + 0.012 + h + (i % 2) * 0.004, pz, ry + (rnd() - 0.5) * 0.6, 0); }
          sign('tag', 0.3, 0.055, [at(0, 0.2335)[0], y + 0.04, at(0, 0.2335)[1]], [0, ry, 0], { tex: bakeTag(type) });
        });
      }
      bi++;
    }
    k.lamp((ax + bx) / 2 + nx * 0.6, 2.4, (az + bz) / 2 + nz * 0.6, 0xffd8a0, 0.08);
  }
  for (const [px, pz] of [G0, G1, G2]) { k.box(0.34, H, 0.34, px, H / 2, pz, WALL, { rot: [0, Math.PI / 4, 0] }); k.box(0.36, 0.3, 0.36, px, 3.0, pz, BLUE, { rot: [0, Math.PI / 4, 0] }); blk(px - 0.2, pz - 0.2, px + 0.2, pz + 0.2, H); }   // corners joined up
  sign('IN-STORE BAKERY — FRESH EVERY 2 HOURS (RONNIE: EVERY 2 MINUTES)', 3.4, 0.36, [8.9, 3.45, 7.74], [0, Math.atan2(-(G2[1] - G1[1]), G2[0] - G1[0]), 0], { bg: '#fff3e0', fg: '#8a4a10', border: '#ffd400', size: 40, glow: true });
  for (const [x, z] of [[4.4, 5.6], [8.5, 9.1]]) k.pool(x, 0, z, 2.4, 0xffd8a0);
  // the bake-off room: deck ovens glowing, rack trolleys of trays, a proving cabinet, the bench, flour
  { const STEEL2 = 0xc8ccd2, oven = ovenTex();
    const deckOven = (x, z, ry) => {
      const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
      k.box(1.3, 1.9, 0.9, x, 0.95, z, STEEL2, { rot: [0, ry, 0] });
      for (const y of [0.5, 1.0, 1.5]) { const [px, pz] = at(0, 0.455); k.label('oven', 1.1, 0.36, [px, y, pz], [0, ry, 0], { tex: oven, glow: true }); const [hx, hz] = at(0, 0.48); k.box(0.9, 0.025, 0.03, hx, y + 0.22, hz, 0x333333, { rot: [0, ry, 0] }); k.halo(px + s * 0.1, y, pz + c * 0.1, 0.9, 0xff9a40); }
      const [px, pz] = at(0.5, 0.46); k.box(0.12, 0.2, 0.02, px, 1.8, pz, 0x111111, { rot: [0, ry, 0] });
      blk(x - 0.65, z - 0.65, x + 0.65, z + 0.65, 1.9);
    };
    deckOven(8.0, 0.0, -Math.PI / 2); deckOven(8.0, 1.5, -Math.PI / 2); deckOven(8.0, 3.0, -Math.PI / 2);
    deckOven(9.75, 5.12, 0);
    // a rack oven (tall, the door open a crack) and a proving cabinet against the stock-room wall
    R(3.6, -1.32, 4.9, -0.2, 2.4, 1.2, STEEL2, { block: true }); k.label('oven', 0.7, 1.6, [4.25, 1.1, -0.19], [0, 0, 0], { tex: oven, glow: true }); k.halo(4.25, 1.1, 0.0, 1.4, 0xff9a40);
    R(5.1, -1.32, 5.9, -0.6, 2.0, 1.0, STEEL2, { block: true }); R(5.15, -0.6, 5.85, -0.58, 1.7, 1.0, 0xcfe8f2);
    sign('PROVING', 0.5, 0.1, [5.5, 1.925, -0.595], [0, 0, 0], { bg: '#fff', fg: '#111', border: null, size: 50 });
    // rack trolleys of trays (the bread on them is real too)
    const rack = (x, z, types) => {
      for (const dx of [-0.3, 0.3]) for (const dz of [-0.35, 0.35]) k.box(0.025, 1.75, 0.025, x + dx, 0.9, z + dz, STEEL2);
      for (let i = 0; i < 9; i++) { const y = 0.2 + i * 0.17; R(x - 0.3, z - 0.35, x + 0.3, z + 0.35, 0.012, y, 0x6a6e74, { collide: true });
        if (i % 2 === 0) { const type = types[(i / 2) % types.length]; for (let j = 0; j < 6; j++) dorm.add(type, x - 0.18 + (j % 3) * 0.18, y + 0.006 + (BAKE_SIZE[type] || 0.03), z - 0.2 + Math.floor(j / 3) * 0.3, rnd() * 6.28, 0); } }
      for (const dx of [-0.25, 0.25]) for (const dz of [-0.3, 0.3]) k.cyl(0.03, 0.03, 0.04, x + dx, 0.03, z + dz, 0x222222, 8);
      blk(x - 0.33, z - 0.38, x + 0.33, z + 0.38, 1.8);
    };
    rack(5.0, 1.5, ['croissant', 'painchoc', 'muffin']); rack(6.6, 3.4, ['swirl', 'icedbun', 'pretzel']); rack(9.3, 6.6, ['doughnut', 'croissant', 'cookie']);
    // the stainless bench with dough, a rolling pin, flour, baguettes cooling
    R(5.6, -0.1, 7.2, 0.6, 0.04, 0.9, STEEL2, { collide: true }); for (const [x, z] of [[5.65, -0.05], [7.15, -0.05], [5.65, 0.55], [7.15, 0.55]]) k.box(0.04, 0.88, 0.04, x, 0.44, z, STEEL2);
    R(5.7, 0.0, 7.1, 0.5, 0.02, 0.4, STEEL2); blk(5.6, -0.1, 7.2, 0.6, 0.92);
    k.parts.push(...[]);
    for (let i = 0; i < 3; i++) k.cyl(0.08, 0.09, 0.05, 5.9 + i * 0.25, 0.945, 0.2, 0xf4e6c8, 14);          // dough balls
    k.cyl(0.025, 0.025, 0.42, 6.7, 0.945, 0.3, 0xc8a070, 10); for (let i = 0; i < 4; i++) dorm.add('baguette', 6.2 + i * 0.05, 0.945, 0.45 - i * 0.06, 0.2, 0);
    for (const [x, z] of [[3.7, 1.6], [3.7, 2.1], [4.15, 1.75]]) { k.box(0.4, 0.55, 0.3, x, 0.28, z, 0xe8dcc0, { rot: [0, 0.3, 0] }); k.box(0.36, 0.08, 0.26, x, 0.6, z, 0xd8c8a8, { rot: [0, 0.3, 0] }); }
    blk(3.5, 1.4, 4.4, 2.3, 0.7);
    sign('BAKE-OFF — RONNIE IS NOT ALLOWED BEHIND THE GLASS', 2.0, 0.3, [5.8, 2.6, -1.3], [0, 0, 0], { bg: '#fff3e0', fg: '#8a4a10', border: '#ffd400', size: 38 });
    for (const [x, z] of [[5.5, 1.0], [8.2, 1.5], [9.8, 6.2]]) { k.lamp(x, H - 0.05, z, 0xfff1d8, 0.1, true, 'down'); k.pool(x, 0, z, 2.6, 0xffd8a0); }
    k.light(6.2, 2.6, 2.0, 0xffb060, 3.5, 7);
    for (const z of [0.0, 1.5, 3.0]) k.spawns.push(new THREE.Vector3(6.4, 0.95, 0.2));
  }

  // ================================================================ front: self checkouts (silver rails), tills, magazines
  const RAIL = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > Math.abs(z1 - z0), n = Math.max(1, Math.round(L / 1.2));
    for (let i = 0; i <= n; i++) { const t = i / n; k.cyl(0.025, 0.025, 1.0, x0 + (x1 - x0) * t, 0.5, z0 + (z1 - z0) * t, CHROME, 10); k.cyl(0.05, 0.05, 0.02, x0 + (x1 - x0) * t, 0.01, z0 + (z1 - z0) * t, CHROME, 10); }
    for (const y of [0.45, 1.0]) k.box(along ? L : 0.04, 0.04, along ? 0.04 : L, (x0 + x1) / 2, y, (z0 + z1) / 2, CHROME);
    blk(Math.min(x0, x1) - 0.05, Math.min(z0, z1) - 0.05, Math.max(x0, x1) + 0.05, Math.max(z0, z1) + 0.05, 1.0);
  };
  RAIL(-11, 5.27, -7.67, 5.27);
  k.box(2.7, 0.45, 0.02, -9.3, 2.4, 5.29, 0xffffff);
  sign('CUSTOMER SERVICE (RONNIE: PLEASE STOP ASKING FOR THE MANAGER\'S LUNCH)', 2.6, 0.35, [-9.3, 2.4, 5.3015], [0, 0, 0], { bg: '#fff', fg: '#1e4ea8', border: '#ffd400', size: 36 });
  k.box(0.02, 1.0, 0.02, -10.2, H - 0.5, 5.3, 0x333333); k.box(0.02, 1.0, 0.02, -8.4, H - 0.5, 5.3, 0x333333);
  RAIL(-9.93, 6.6, -7.13, 6.6); RAIL(-7.13, 6.6, -7.13, 7.8); RAIL(-7.13, 7.8, -4.93, 7.8); RAIL(-4.93, 7.8, -4.93, 12.33); RAIL(-11, 7.8, -8.33, 7.8);
  const kiosk = (x, z, dir) => {      // dir: which way the customer stands (+x or -x of it)
    const yaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2, T = 0.32, at = (lx, lz) => [x + dir * lz, z - dir * lx];
    const P = (geo, col, lx, y, lz, tilt = 0) => { geo.rotateX(-tilt); geo.rotateY(yaw); const [px, pz] = at(lx, lz); geo.translate(px, y, pz); k.parts.push(part(geo, col)); };
    R(x - 0.3, z - 0.2, x + 0.3, z + 0.2, 0.88, 0.44, 0xe6e6e4, { block: true, collide: true });                                   // the scanner unit
    P(new THREE.BoxGeometry(0.34, 0.02, 0.28), 0x111111, 0, 0.895, 0.02); P(new THREE.BoxGeometry(0.3, 0.012, 0.24), 0x3a6a8a, 0, 0.902, 0.02);   // scanner glass
    P(new THREE.BoxGeometry(0.05, 0.42, 0.05), 0x666a70, 0, 1.1, -0.18);                                                           // the screen's stand
    P(new THREE.BoxGeometry(0.46, 0.34, 0.04), BLACK, 0, 1.42, -0.17, T);                                                          // the screen, facing you, leaning back a little
    { const m = k.label('scan', 0.42, 0.3, [0, 0, 0], [0, 0, 0], { tex: kioskTex(), glow: true }); const [px, pz] = at(0, -0.17 + 0.022 * Math.cos(T)); m.position.set(px, 1.42 + 0.022 * Math.sin(T), pz); m.rotation.order = 'YXZ'; m.rotation.set(-T, yaw, 0); }
    P(new THREE.BoxGeometry(0.1, 0.06, 0.02), 0x222222, 0.14, 1.05, 0.2); P(new THREE.BoxGeometry(0.08, 0.004, 0.06), 0x2a2a2a, 0.15, 0.885, 0.14);   // card reader, receipt slot
    // a shelf to put your basket/shopping down on one side, the bagging area with a bag on the other
    P(new THREE.BoxGeometry(0.42, 0.04, 0.4), 0xb8bcc2, -0.45, 0.62, 0.02); P(new THREE.BoxGeometry(0.04, 0.6, 0.36), 0x9aa0a6, -0.65, 0.3, 0.02);
    k.colliders.push({ min: new THREE.Vector3(Math.min(...[at(-0.66, -0.18)[0], at(-0.24, 0.22)[0]]), 0.6, Math.min(at(-0.66, -0.18)[1], at(-0.24, 0.22)[1])), max: new THREE.Vector3(Math.max(at(-0.66, -0.18)[0], at(-0.24, 0.22)[0]), 0.64, Math.max(at(-0.66, -0.18)[1], at(-0.24, 0.22)[1])) });
    P(new THREE.BoxGeometry(0.42, 0.03, 0.4), 0xd0d2d4, 0.45, 0.8, 0.02); P(new THREE.BoxGeometry(0.42, 0.8, 0.04), 0xc8cacc, 0.45, 0.4, -0.18);
    for (const lx of [0.27, 0.63]) P(new THREE.BoxGeometry(0.02, 0.4, 0.02), 0x9aa0a6, lx, 1.0, -0.15); P(new THREE.BoxGeometry(0.38, 0.02, 0.02), 0x9aa0a6, 0.45, 1.2, -0.15);   // bag hooks
    blk(Math.min(at(-0.68, -0.22)[0], at(0.68, 0.22)[0]), Math.min(at(-0.68, -0.22)[1], at(0.68, 0.22)[1]), Math.max(at(-0.68, -0.22)[0], at(0.68, 0.22)[0]), Math.max(at(-0.68, -0.22)[1], at(0.68, 0.22)[1]), 0.9);
    k.spawns.push(new THREE.Vector3(at(-0.45, 0.02)[0], 0.7, at(-0.45, 0.02)[1]));
    { const [px, pz] = at(0.45, 0.02); dorm.add('lidlbag', px, 0.815 + 0.16, pz, yaw); }
  };
  for (const z of [9.0, 10.4, 11.8, 13.2]) kiosk(-10.4, z, 1);
  for (const z of [9.0, 10.4, 11.8]) kiosk(-5.65, z, -1);
  hang('SELF CHECKOUTS', -8.0, 10.6, 2.4, 0);
  k.box(0.02, 0.36, 1.9, -4.93, 0.73, 10.0, 0x111133);
  sign('UNEXPECTED ITEM IN BAGGING AREA: RONNIE', 1.8, 0.3, [-4.9185, 0.73, 10.0], [0, Math.PI / 2, 0], { bg: '#003', fg: '#ff5252', border: null, size: 34, glow: true });
  [[-3.45, '3'], [-0.99, '2'], [1.53, '1']].forEach(([x, n]) => {
    R(x - 0.4, 7.15, x + 0.4, 12.3, 0.85, 0.425, BLACK, { collide: true, block: true });
    R(x - 0.3, 7.25, x + 0.3, 10.6, 0.02, 0.86, 0x111111); R(x - 0.32, 10.6, x + 0.32, 10.62, 0.06, 0.88, 0x555555);
    R(x - 0.38, 10.7, x + 0.38, 12.25, 0.03, 0.865, 0x8a8e94);
    R(x - 1.0, 10.7, x - 0.45, 11.4, 0.85, 0.425, 0x3a3c40, { block: true }); R(x - 0.95, 10.8, x - 0.5, 11.3, 0.3, 1.0, BLACK);       // the cashier's seat
    k.box(0.32, 0.22, 0.05, x - 0.25, 1.15, 10.55, BLACK); k.box(0.28, 0.18, 0.01, x - 0.25, 1.15, 10.52, 0x2a6ad8);
    k.cyl(0.025, 0.025, 1.9, x + 0.3, 1.8, 7.2, 0x888888, 6);
    k.box(0.46, 0.46, 0.02, x + 0.3, 2.85, 7.195, 0x1e4ea8);
    sign(n, 0.42, 0.42, [x + 0.3, 2.85, 7.2065], [0, 0, 0], { bg: '#1e4ea8', fg: '#ffd400', border: '#ffd400', size: 200 });
    sign(n, 0.42, 0.42, [x + 0.3, 2.85, 7.1835], [0, Math.PI, 0], { bg: '#1e4ea8', fg: '#ffd400', border: '#ffd400', size: 200 });
    k.spawns.push(new THREE.Vector3(x, 0.95, 8.0), new THREE.Vector3(x, 0.95, 9.2));
    R(x + 0.5, 7.15, x + 0.85, 8.2, 1.3, 0.65, WHITE, { collide: true, block: true });                                                // sweets by the queue
    // three real shelves on the queue side (the packs used to stand in mid-air in front of it, over a thin coloured strip):
    // a ledge out from the unit, brackets under it, the coloured price rail along its front edge, the packs sat on top
    for (const [i, y] of [0.45, 0.8, 1.15].entries()) { const top = y - 0.05;
      R(x + 0.85, 7.2, x + 1.05, 8.15, 0.02, top - 0.01, LEDGE, { collide: true });
      for (const bz of [7.24, 8.11]) R(x + 0.85, bz - 0.01, x + 1.0, bz + 0.01, 0.05, top - 0.045, SHELF);
      R(x + 1.04, 7.2, x + 1.06, 8.15, 0.06, top + 0.005, [RED, YEL, 0x8e24aa][i]);
      stock.addRun(['choc', 'sweets', 'choc'][i], x + 0.95, top, 7.22, 8.13, 1); }
    blk(x + 0.85, 7.2, x + 1.06, 8.15, 1.2);
    dorm.add('lidlbag', x - 0.1, 0.88 + 0.16, 11.9, 0.2); dorm.add('lidlbag', x + 0.15, 0.88 + 0.16, 11.45, -0.3);
  });
  k.box(0.94, 0.34, 0.02, -3.15, 2.35, 7.215, 0xffffff);
  sign('TILL 3: OLIVER (FILMING YOU)', 0.9, 0.3, [-3.15, 2.35, 7.2265], [0, 0, 0], { bg: '#fff', fg: '#1e4ea8', border: '#ffd400', size: 40 });
  // magazines: proper shelving (four sloping shelves, a magazine every 20cm, all of them throwable)
  const magShelf = (x0, x1, z, sides) => {      // along x at z, faces -z and/or +z
    const len = x1 - x0, xc = (x0 + x1) / 2;
    R(x0, z - 0.06, x1, z + 0.06, 1.55, 0.775, SHELF, { collide: true }); R(x0, z - 0.3, x1, z + 0.3, 0.1, 0.05, BLACK);
    for (const side of sides) [0.35, 0.7, 1.05, 1.4].forEach((y, i) => {
      R(x0, z + side * 0.06, x1, z + side * 0.28, 0.02, y, LEDGE, { collide: true }); R(x0, z + side * 0.27, x1, z + side * 0.29, 0.05, y + 0.03, CHROME);
      for (let x = x0 + 0.12; x < x1 - 0.08; x += 0.2) dorm.add('magazine', x, y + 0.02, z + side * 0.17, 0, Math.floor(rnd() * 8), side * 0.35, 0);
    });
    blk(x0, z - 0.3, x1, z + 0.3, 1.55);
  };
  magShelf(3.45, 7.0, 12.2, [1]);                 // magazines on the exit-lane side only
  { const x = 3.4, z0 = 8.3, z1 = 12.1;      // along the end of the tills, facing into the entrance and exit side
    R(x - 0.06, z0, x + 0.06, z1, 1.55, 0.775, SHELF, { collide: true }); R(x - 0.06, z0, x + 0.3, z1, 0.1, 0.05, BLACK);
    [0.35, 0.7, 1.05, 1.4].forEach(y => { R(x + 0.06, z0, x + 0.28, z1, 0.02, y, LEDGE, { collide: true }); R(x + 0.27, z0, x + 0.29, z1, 0.05, y + 0.03, CHROME);
      for (let z = z0 + 0.12; z < z1 - 0.08; z += 0.2) dorm.add('magazine', x + 0.17, y + 0.02, z, 0, Math.floor(rnd() * 8), 0, -0.35); });
    blk(x - 0.06, z0, x + 0.3, z1, 1.55);
  }
  hang('MAGAZINES', 5.2, 12.2, 1.8, 0);
  // a clear glass screen (head height) between the entrance and the exit lane, up to the magazines
  { const x0 = 7.05, x1 = 10.85, z = 12.2;
    glass((x0 + x1) / 2, 0.95, z, x1 - x0, 1.8, 0);
    R(x0, z - 0.03, x1, z + 0.03, 0.05, 1.85, CHROME); R(x0, z - 0.03, x1, z + 0.03, 0.05, 0.03, CHROME);
    for (let x = x0; x <= x1 + 1e-3; x += (x1 - x0) / 3) R(x - 0.025, z - 0.025, x + 0.025, z + 0.025, 1.88, 0.94, CHROME);
    blk(x0, z - 0.06, x1, z + 0.06, 1.9);
  }
  sign('EXIT — RECEIPTS ARE CHECKED. RONNIE\'S RECEIPT IS 4 METRES LONG.', 2.6, 0.35, [8.0, 2.65, 14.61], [0, Math.PI, 0], { bg: '#fff', fg: '#111', border: '#1e4ea8', size: 36 });

  // ================================================================ Lidl bags lying about (pick one up: what's inside?)
  for (const [x, z, ry] of [[-6.1, -8.0, 0.4], [-2.9, 1.5, 2.0], [-9.0, -1.2, 1.0], [2.2, -9.5, 3.0], [-6.0, 4.6, 0.8], [5.0, 10.6, 2.4], [-9.3, -4.6, 1.6], [-2.9, -8.6, 2.2], [7.5, 9.8, 0.6]]) dorm.add('lidlbag', x, 0.16, z, ry);

  // ================================================================ the back stock room (STAFF ONLY)
  sign('STAFF ONLY (YES, RONNIE, THAT MEANS YOU)', 1.3, 0.32, [3.175, 2.62, -4.6], [0, -Math.PI / 2, 0], { bg: '#c62828', fg: '#fff', border: null, size: 44, glow: true });
  k.box(0.02, 0.4, 0.3, 3.31, 1.5, -3.9 + 0.62, 0xffffff); sign('AUTHORISED PERSONNEL ONLY · HI-VIS BEYOND THIS POINT', 0.28, 0.38, [3.297, 1.5, -3.9 + 0.62], [0, -Math.PI / 2, 0], { bg: '#fff', fg: '#c62828', border: '#c62828', size: 40 });
  k.box(0.02, 0.32, 0.3, 3.31, 1.5, -5.3 - 0.35, 0x1e4ea8); sign('CAUTION: FORKLIFTS & RONNIES', 0.28, 0.3, [3.297, 1.5, -5.3 - 0.35], [0, -Math.PI / 2, 0], { bg: '#ffd400', fg: '#111', border: '#111', size: 40 });
  const pallet = (x, z, c, h) => { R(x - 0.6, z - 0.5, x + 0.6, z + 0.5, 0.14, 0.07, 0xc8a070, { collide: true }); (c === 0xc8a070 ? carton : R)(x - 0.55, z - 0.45, x + 0.55, z + 0.45, h, 0.14 + h / 2, c, { collide: true, block: true }); k.spawns.push(new THREE.Vector3(x, 0.14 + h + 0.08, z)); };
  pallet(5.0, -13.6, 0xc8a070, 1.1); pallet(6.6, -13.6, 0x39a845, 0.9); pallet(7.4, -11.0, 0xc8a070, 1.4); pallet(5.0, -11.0, 0xe8e8e8, 0.8);
  sign('MONSTER: 4,000 CANS. ORDERED BY: ???. DRUNK BY: ONE MAN.', 1.0, 0.4, [6.6, 0.6, -13.145], [0, 0, 0], { bg: '#111', fg: '#39ff14', border: '#39ff14', size: 36, glow: true });
  for (const z of [-8.4, -7.2]) { R(5.4, z - 0.35, 6.2, z + 0.35, 0.04, 0.2, 0x777777); for (const dx of [-0.38, 0.38]) R(5.8 + dx - 0.02, z - 0.35, 5.8 + dx + 0.02, z + 0.35, 1.6, 0.9, 0x777777); carton(5.4, z - 0.3, 6.2, z + 0.3, 0.9, 0.67, 0xd6b48a, { block: true }); }
  R(7.4, -6.6, 8.3, -6.1, 0.12, 0.12, RED); R(7.4, -6.6, 7.5, -6.1, 1.1, 0.6, RED);
  for (const y of [0.1, 1.0, 1.9, 2.8]) R(8.0, -12.4, 8.42, -4.8, 0.05, y, 0xff8a1f, { collide: true });
  for (const z of [-12.4, -8.6, -4.8]) R(7.98, z - 0.04, 8.44, z + 0.04, 3.0, 1.5, 0x1e4ea8);
  for (let z = -12.2; z < -5.0; z += 0.55) for (const y of [0.13, 1.03, 1.93]) carton(8.03, z, 8.4, z + 0.45, 0.4 + ((z * 7 + y) % 0.3), y + 0.22, [0xc8a070, 0xd6b48a, 0xb8905a][Math.abs(Math.round(z * 3 + y)) % 3]);
  blk(7.95, -12.4, 8.5, -4.8, 3);
  R(4.0, -3.4, 5.4, -2.4, 0.04, 0.74, 0xe0e0e0, { collide: true }); R(4.65, -2.95, 4.75, -2.85, 0.72, 0.36, 0x333333); blk(4.0, -3.4, 5.4, -2.4, 0.76);
  k.chair(4.3, -3.8, 0, 0x1e4ea8); k.chair(5.1, -3.8, 0, 0x1e4ea8);
  k.spawns.push(new THREE.Vector3(4.4, 0.84, -2.9), new THREE.Vector3(5.1, 0.84, -2.9));
  k.cyl(0.07, 0.08, 0.22, 5.2, 0.87, -2.6, 0xeeeeee, 10);
  for (let x = 7.2; x < 8.4; x += 0.4) R(x, -2.0, x + 0.38, -1.55, 1.9, 0.95, 0x607d8b, { block: true });
  sign("OLIVER'S LOCKER: CONTAINS ONE (1) EMERGENCY SANDWICH. IT'S GONE. RONNIE.", 0.36, 0.5, [7.4, 1.4, -2.01], [0, Math.PI, 0], { bg: '#fff', fg: '#111', border: null, size: 30 });
  sign('STAFF ROTA — Oliver: tills · Oliver: filming customers · Aidan W: sitting down (knee) · Ronnie: BANNED', 1.3, 0.7, [3.5, 1.6, -2.6], [0, Math.PI / 2, 0], { bg: '#fffde7', fg: '#111', border: '#1e4ea8', size: 34 });
  sign('BAKE-OFF →', 0.8, 0.25, [6.5, 2.4, -1.5], [0, Math.PI, 0], { bg: '#fff3e0', fg: '#8a4a10', border: null, size: 50 });
  for (let z = -13; z < -2; z += 4) k.lamp(6.0, H - 0.1, z, 0xffffff, 0.08, true, 'down');

  // ================================================================ branding + jokes
  sign('LIDL', 4, 0.95, [-10.88, 3.35, -4.7], [0, Math.PI / 2, 0], { tex: logoTex(), glow: true });
  sign('LIDL', 4, 0.95, [-4.0, 3.45, 14.595], [0, Math.PI, 0], { tex: logoTex(), glow: true });
  const jokes = [
    ['PRICE: PRICELESS (PLEASE LEAVE)', 1.6, 0.45, [-10.88, 2.0, 9.5], [0, Math.PI / 2, 0], { bg: '#000', fg: '#ffd400', border: null, size: 50, glow: true }],
    ['CUSTOMER OF THE MONTH: RONNIE (12 MONTHS RUNNING) (NOT RUNNING. WALKING SLOWLY. TO THE BAKERY.)', 1.4, 0.9, [-10.88, 1.9, -8.0], [0, Math.PI / 2, 0], { bg: '#fffde7', fg: '#111', border: '#1e4ea8', size: 36 }],
    ['LOST CHILD? PLEASE WAIT BY THE TILLS. LOST RONNIE? CHECK THE BAKERY.', 0.8, 0.5, [10.915, 2.0, 12.15], [0, -Math.PI / 2, 0], { bg: '#e3f2fd', fg: '#0d47a1', border: '#0d47a1', size: 36 }],
    ['TROLLEY £1 COIN. RONNIE\'S TROLLEY NEEDS A MORTGAGE.', 1.4, 0.35, [12.7, 2.3, 14.58], [0, Math.PI, 0], { bg: '#fff', fg: '#1e4ea8', border: '#ffd400', size: 36 }],
  ];
  for (const [t, w, h, pos, rot, o] of jokes) sign(t, w, h, pos, rot, o);
  for (let i = 0; i < 5; i++) { const z = 13.0 + i * 0.3; R(13.2, z - 0.13, 14.2, z + 0.13, 0.04, 0.95, 0x9aa0a8); R(13.2, z - 0.13, 13.25, z + 0.13, 0.9, 0.5, 0x9aa0a8); R(14.12, z - 0.14, 14.22, z + 0.14, 0.05, 1.0, BLUE); }
  blk(13.1, 12.8, 14.35, 14.6, 1.1);
  for (let i = 0; i < 4; i++) R(11.3, 14.1, 11.9, 14.5, 0.22, 0.12 + i * 0.22, i % 2 ? YEL : BLUE);
  blk(11.25, 14.05, 11.95, 14.55, 1);

  // ---------------- the walls: a grey kick strip, a blue-and-grey bumper rail at trolley height, steel corner guards
  // at the ends, Lidl posters in frames, and the safety kit (fire extinguishers on stands, fire point signs, CCTV)
  { const signs = scene.children.filter(o => o.isMesh && o.userData.sign).map(o => o.position.clone());
    const posters = [0, 1, 2, 3, 4].map(lidlPosterTex);
    const faces = k.wallFaces({ colors: new Set([WALL]), minH: H - 0.05, inside: (x, z) => inside(x, z) && !(x > 11 && z > 9), skip: (f) => f.axis === 'z' && f.c > 14.4 });
    let n = 0;
    for (const f of faces) {
      const box = (a, b, y0, h, depth, color) => { const cx = (a + b) / 2, L = b - a, o = f.c + f.dir * depth / 2; if (f.axis === 'x') k.box(depth, h, L, o, y0 + h / 2, cx, color); else k.box(L, h, depth, cx, y0 + h / 2, o, color); };
      const at = (a, d) => f.axis === 'x' ? [f.c + f.dir * d, a] : [a, f.c + f.dir * d];
      box(f.a0, f.a1, 0, 0.12, 0.02, 0x6a6e74);                                                       // kick strip
      box(f.a0, f.a1, 0.82, 0.1, 0.045, 0xb8bcc2); box(f.a0, f.a1, 0.85, 0.035, 0.05, BLUE);           // bumper rail with a blue line
      if (f.a1 - f.a0 > 1.2) for (const a of [f.a0 + 0.03, f.a1 - 0.03]) box(a - 0.03, a + 0.03, 0, 1.4, 0.03, 0xc8ccd0);   // steel corner guards
      if (f.a1 - f.a0 < 2.5) continue;
      for (let a = f.a0 + 1.4; a < f.a1 - 1.0; a += 4.2) {
        const [x, z] = at(a, 0); if (signs.some(p => Math.hypot(p.x - x, p.z - z) < 1.1 && p.y > 1.0) || !k.clearInFront(f, a - 0.6, a + 0.6, 0.1, 2.6)) continue;
        const ry = f.axis === 'x' ? (f.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (f.dir > 0 ? 0 : Math.PI);
        if (n % 3 === 2) {                       // the fire point: an extinguisher on a stand, its sign above
          const [px, pz] = at(a, 0.18); k.box(0.3, 0.04, 0.3, px, 0.02, pz, 0x222222); k.cyl(0.065, 0.065, 0.5, px, 0.3, pz, 0xd32f2f, 12); k.cyl(0.03, 0.03, 0.06, px, 0.58, pz, 0x222222, 8);
          box(a - 0.15, a + 0.15, 1.15, 0.3, 0.012, 0xffffff); const [sx, sz] = at(a, 0.0125); k.label('FIRE POINT', 0.28, 0.28, [sx, 1.3, sz], [0, ry, 0], { bg: '#c62828', fg: '#fff', border: null, size: 60 });
        } else {                                  // a poster in a silver snap frame
          box(a - 0.47, a + 0.47, 1.25, 1.26, 0.02, 0xc8ccd0); const [sx, sz] = at(a, 0.0205); k.label('poster', 0.88, 1.2, [sx, 1.88, sz], [0, ry, 0], { tex: posters[n % posters.length] });
        }
        if (n % 4 === 1) { const [cx, cz] = at(a + 1.6, 0.12); k.parts.push(part(new THREE.SphereGeometry(0.08, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x222222, [cx, H - 0.02, cz], [Math.PI, 0, 0])); k.box(0.2, 0.02, 0.2, cx, H - 0.01, cz, 0xeeeeee); }   // CCTV dome
        n++;
      }
    }
  }
  widenAisles(k, scene, sceneStart, stock, dorm);
  ceilingPanels(k, scene);
  const sky = buildLidlExterior(k, scene, { x0: widenX(-11), logo: logoTex });
  shopAtlas(k, scene, cartons, WALL);
  stock.build(scene);
  dorm.build(scene);
  tagRange(k, 0, (hex) => guessKind(hex, KNOWN));      // (every part says what it's made of: surface.js; the ones built with sp() already do)
  const room = k.finish({
    name: 'Lidl',
    sky: 0xf4f8ff, ground: 0x8a8884, hemiI: 1.85, sun: 0xfff4e4, sunI: 1.2, sunPos: [5, 10, 3], ambient: 0.4,      // (less flat fill, more of a warm key from one side: the shelves get a lit side and a shadow side)
    start: { x: 12.9, z: 10.25, yaw: Math.PI / 2 },       // in the foyer by the flowers, facing the way in
    board: { x: widenX(-10.89), y: 1.6, z: -4.6, ry: Math.PI / 2 },
    startFood: ['can', 'burger', 'pizza', 'doughnut', 'doughnut', 'doughnut', 'burger', 'pizza', 'can', 'doughnut', 'burger', 'pizza', 'doughnut', 'can', 'burger', 'pizza', 'doughnut', 'can'],
    spotCount: 36, skirt: { color: 0x7c7f82 },
  });
  room.dormant = dorm;
  room.reliefMats = reliefFromMaps(scene.children.slice(sceneStart));      // (tiles, concrete, the ceiling get a relief from their own pictures: surface.js)
  room.skyRefs = { dome: sky.mesh.material };                    // (weather.js: the sun moves round the sky out of the windows)
  { const XL = widenX(-11) - 0.25; room.indoors = (x, z) => x > XL && x < 14.6 && z > -14.95 && z < 14.78; room.ambZone = (x, z) => room.indoors(x, z) ? 'lidl' : 'lidlcarpark'; }      // (weather.js: indoors = inside the shop's box; the car park and the front are out in it)
  for (const o of scene.children.slice(sceneStart)) if (o.isMesh || o.isInstancedMesh) { o.updateMatrix(); o.updateMatrixWorld(true); o.matrixAutoUpdate = false; }   // (static: no per-frame matrix work)
  room.tills = [-3.45, -0.99, 1.53].map(widenX);
  return room;
}

function carParkTex(seed) {
  const t = canvasTex(512, 384, (g, w, h) => {
    let s = seed * 97 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const sky = g.createLinearGradient(0, 0, 0, h * 0.45); sky.addColorStop(0, '#8fc4ec'); sky.addColorStop(1, '#dceefa'); g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.45);
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(r() * w, 30 + r() * 60, 50 + r() * 40, 12, 0, 0, 7); g.fill(); }
    for (let x = 0; x < w; x += 18) { g.fillStyle = ['#3e6b34', '#4f7f3c', '#355c2c'][(x / 18 | 0) % 3]; g.beginPath(); g.arc(x, h * 0.42, 22 + r() * 14, Math.PI, 0); g.fill(); }        // trees beyond
    g.fillStyle = '#8a8a86'; g.fillRect(0, h * 0.42, w, 10);                                                                                                // the kerb
    g.fillStyle = '#4a4c50'; g.fillRect(0, h * 0.44, w, h * 0.56);                                                                                        // tarmac
    g.strokeStyle = '#f2f2f0'; g.lineWidth = 3; for (let x = -40; x < w + 40; x += 70) { g.beginPath(); g.moveTo(x, h * 0.5); g.lineTo(x - 30, h * 0.72); g.stroke(); g.beginPath(); g.moveTo(x + 20, h * 0.78); g.lineTo(x - 20, h); g.stroke(); }
    const car = (x, y, sc, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x - 34 * sc, y - 14 * sc, 68 * sc, 18 * sc, 6 * sc); g.fill(); g.beginPath(); g.roundRect(x - 20 * sc, y - 26 * sc, 40 * sc, 14 * sc, 6 * sc); g.fill();
      g.fillStyle = '#a8c8e0'; g.fillRect(x - 16 * sc, y - 23 * sc, 14 * sc, 9 * sc); g.fillRect(x + 2 * sc, y - 23 * sc, 14 * sc, 9 * sc); g.fillStyle = '#111'; for (const dx of [-20, 20]) { g.beginPath(); g.arc(x + dx * sc, y + 4 * sc, 7 * sc, 0, 7); g.fill(); } };
    const cols = ['#c62828', '#1565c0', '#eeeeee', '#212121', '#9e9e9e', '#2e7d32', '#f9a825', '#6d4c41'];
    for (let i = 0; i < 6; i++) car(30 + i * 85 + r() * 20, h * 0.62, 0.8, cols[Math.floor(r() * cols.length)]);
    for (let i = 0; i < 4; i++) car(60 + i * 120 + r() * 30, h * 0.92, 1.3, cols[Math.floor(r() * cols.length)]);
    g.fillStyle = '#555'; for (const x of [140, 400]) { g.fillRect(x, h * 0.2, 4, h * 0.3); g.fillRect(x - 14, h * 0.2, 30, 5); }                        // lamp posts
    g.fillStyle = '#1e4ea8'; g.fillRect(w * 0.7, h * 0.47, 60, 30); g.fillStyle = '#ffd400'; g.fillRect(w * 0.7 + 4, h * 0.47 + 4, 52, 8);            // trolley shelter
  });
  t.userData.view = { lamps: [[140 / 512, 0.2], [400 / 512, 0.2]] }; return t;      // (weather.js: the weather and the time of day out of the window; its lamps light up at night)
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
    for (let x = 256; x < w; x += 512) g.fillText('MONSTER — UNLEASH THE MONSTER', x, 60);
  });
}
function logoTex() {
  return canvasTex(1024, 240, (g, w, h) => {
    g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd400'; g.beginPath(); g.arc(120, h / 2, 90, 0, 7); g.fill();
    g.fillStyle = '#e53935'; g.beginPath(); g.arc(120, h / 2, 60, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = `900 170px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('LIDL', (240 + w) / 2, h / 2 + 8);
  });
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
function widenAisles(k, scene, sceneStart, stock, dorm) {
  const M = widenX, RIGID = 1.0, box = new THREE.Box3();
  const mapRange = (a, b) => (b - a < RIGID) ? [a + M((a + b) / 2) - (a + b) / 2, b + M((a + b) / 2) - (a + b) / 2] : [M(a), M(b)];
  // the merged geometry
  for (const g of k.parts) {
    g.computeBoundingBox(); const bb = g.boundingBox, pa = g.attributes.position;
    const xl = bb.max.x - bb.min.x, signBoard = xl < 4 && bb.max.z - bb.min.z < 0.06 && bb.max.y - bb.min.y > 0.2;    // (sign boards move, they don't stretch)
    if (xl < RIGID || signBoard) { const d = M((bb.min.x + bb.max.x) / 2) - (bb.min.x + bb.max.x) / 2; if (d) g.translate(d, 0, 0); }
    else { for (let i = 0; i < pa.count; i++) pa.setX(i, M(pa.getX(i))); pa.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere(); }
  }
  // meshes already in the scene: signs move, long panels (floors, windows, textured walls, the ceiling) stretch
  for (const o of scene.children.slice(sceneStart)) {
    if (!o.isMesh) continue;
    o.updateMatrixWorld(true); box.setFromObject(o);
    const a = box.min.x, b = box.max.x, cx = (a + b) / 2;
    if (o.userData.sign || b - a < RIGID) { o.position.x += M(cx) - cx; continue; }
    const r = (M(b) - M(a)) / (b - a); if (Math.abs(r - 1) < 1e-4) { o.position.x += M(cx) - cx; continue; }
    const lx = new THREE.Vector3(1, 0, 0).applyQuaternion(o.quaternion);
    if (Math.abs(lx.x) > 0.9) o.scale.x *= r; else o.scale.z *= r;                       // (the local axis that lies along world x)
    o.position.x = (M(a) + M(b)) / 2 + (o.position.x - cx) * r;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    o.material = mats.map(m => { if (!m.map) return m; const c = m.clone(); c.map = m.map.clone(); c.map.needsUpdate = true; c.map.wrapS = THREE.RepeatWrapping; c.map.repeat.x *= r; return c; });
    if (!Array.isArray(o.userData.mats) && o.material.length === 1) o.material = o.material[0];
  }
  for (const c of k.colliders) [c.min.x, c.max.x] = mapRange(c.min.x, c.max.x);
  for (const b of k.blockers) [b.x0, b.x1] = mapRange(b.x0, b.x1);
  for (const r of k.boxRec || []) [r.min[0], r.max[0]] = mapRange(r.min[0], r.max[0]);
  for (const p of k.spawns) p.x = M(p.x);
  for (const L of k.lights || []) L.l.position.x = M(L.l.position.x);
  for (const [, list] of k.lamps || []) for (const l of list) l[0] = M(l[0]);
  for (const gb of [k.halos, k.pools]) if (gb) for (const l of gb.list) l[0] = M(l[0]);
  for (const v of (k.inst || new Map()).values()) for (const m of v.list) m.elements[12] = M(m.elements[12]);
  for (const r of stock.runs) { if (r.alongX) { r.z0 = M(r.z0); r.z1 = M(r.z1); } else r.x = M(r.x); }
  for (const e of dorm.entries) e.pos.x = M(e.pos.x);
  k.bounds.x0 = M(k.bounds.x0);
}

// posters for the shop walls (Lidl-ish, all our own jokes)
function lidlPosterTex(i) {
  const P = [['LIDL PLUS', 'Scan the app. Save money. Ronnie: save nothing, eat everything.', '#1e4ea8', '#ffd400'],
    ['FRESH EVERY DAY', 'Our fruit & veg: picked this morning. Ronnie: avoided this morning.', '#2e7d32', '#ffffff'],
    ['MIDDLE OF LIDL', 'This week: air fryers, ski jackets and a canoe. Nobody knows why.', '#ffd400', '#1e4ea8'],
    ['WE\'RE HIRING!', 'Join Oliver and Aidan W. Knees not required. Filming optional.', '#c62828', '#ffffff'],
    ['BAKERY', 'Baked in store all day. Hands off the croissants, Ronnie.', '#8a4a10', '#fff3e0']][i % 5];
  return canvasTex(352, 480, (g, w, h) => {
    g.fillStyle = P[2]; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(w * 0.8, h * 0.25, 120, 0, 7); g.fill();
    g.fillStyle = '#ffd400'; g.beginPath(); g.arc(w / 2, 120, 70, 0, 7); g.fill(); g.strokeStyle = '#e53935'; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, 120, 62, 0, 7); g.stroke();
    g.fillStyle = '#1e4ea8'; g.font = `900 46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Lidl', w / 2, 124);
    g.fillStyle = P[3]; g.font = `900 40px ${FONT}`; g.fillText(P[0], w / 2, 250, w - 30);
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
    g.strokeStyle = 'rgba(40,30,20,0.5)'; g.lineWidth = 2; g.strokeRect(300, 30, 168, 60); g.font = `700 16px ${FONT}`; g.fillText('PRODUCT OF LIDL · 12 x', 384, 66);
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
  // cardboard boxes: five printed sides each (never the bottom)
  for (const { r, col } of cartons) {
    const [x0, y0, z0] = r.min, [x1, y1, z1] = r.max, t = new THREE.Color(col).multiplyScalar(1 / 0.79), U = [0, 0, 1, 1], hh = [0, y1 - y0, 0];
    quad(sets[0], [x0, y0, z1], [x1 - x0, 0, 0], hh, 1, U, t); quad(sets[0], [x1, y0, z0], [x0 - x1, 0, 0], hh, 1, U, t);
    quad(sets[0], [x1, y0, z1], [0, 0, z0 - z1], hh, 1, U, t); quad(sets[0], [x0, y0, z0], [0, 0, z1 - z0], hh, 1, U, t);
    quad(sets[0], [x0, y1, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], 1, [0, 0.35, 1, 0.65], t);
  }
  // scuffs on the floor
  let sd = 9; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 30; i++) { const x = B.x0 + 1 + rr() * (B.x1 - B.x0 - 2), z = B.z0 + 1 + rr() * (B.z1 - B.z0 - 2), s2 = 0.7 + rr() * 0.9, an = rr() * 6.28, c = Math.cos(an) * s2, sn = Math.sin(an) * s2;
    quad(sets[1], [x - (c - sn) / 2, 0.0045, z - (sn + c) / 2], [-sn, 0, c], [c, 0, sn], 3, [0.02, 0.02, 0.48, 0.98], 0xffffff); }
  const mats = [new THREE.MeshLambertMaterial({ map: tex, vertexColors: true }),
    new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })];
  sets.forEach((st, i) => { if (!st.p.length) return; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(st.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(st.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(st.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(st.c, 3));
    const m = new THREE.Mesh(g, mats[i]); m.name = i ? 'shop decals' : 'shop atlas'; m.receiveShadow = !i; m.renderOrder = i ? 2 : 0; scene.add(m); (k.bakeMeshes = k.bakeMeshes || []).push(m); });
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
  const P = [], UV = [];
  for (const [x, z] of at) { const a = 0.27, b = 0.57;      // (wound to face down)
    P.push(x - a, Y, z - b, x + a, Y, z - b, x + a, Y, z + b, x - a, Y, z - b, x + a, Y, z + b, x - a, Y, z + b); UV.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    k.box(0.6, 0.008, 1.2, x, B.y1 - 0.002, z, 0xd4d8dc); k.halo(x, Y - 0.05, z, 0.75, 0xeef4ff); }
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
}
