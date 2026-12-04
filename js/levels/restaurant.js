// LA GRANDE PORTION: the fancy restaurant for Date Night with Chloe (design doc
// F-C2). Same 24m x 18m, now split into rooms and corners so it feels like a
// real restaurant rather than one big hall:
//   the foyer (maître d' podium, velvet ropes, cloakroom, waiting bench)
//   the main dining room (candlelit round tables, low planter screens, the
//     date table in the middle, a grand piano and a lobster tank)
//   the wine bar and lounge (bar counter, stools, wine wall, armchairs)
//   the private dining room behind glass (one long table: "RONNIE'S BIRTHDAY")
//   red velvet booths along the back
//   the open kitchen pass (heat lamps, plates waiting to go out) and the
//     dessert trolley, which Chloe must not see you near.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, woodTex, carpetTex, canvasTex, FONT, streetViewTex } from './kit.js';
import { clothTable, place, candle, roseVase, planter, dessertTrolley, grandPiano, lobsterTank, chandelier as chandelierFit, banquette, boothDivider } from './restfit.js';

export const DATE_TABLE = { x: 0, z: 0.6 };
// the other diners' round tables; 4 chairs each at angle i/4*2PI + 0.4 (radius 0.85)
export const DINER_TABLES = [[-3.5, -4.3], [3.5, -4.3], [-8.0, 1.2], [-4.0, 1.0], [4.0, 1.0], [-8.5, 4.2], [-3.0, 4.4], [3.0, 4.4], [-1.5, -1.0]];      // Ronnie sits at z + 0.8, Chloe at z - 0.75

const H = 3.4;

export function buildRestaurant(scene) {
  const k = new Kit(scene, { x0: -12, x1: 12, z0: -9, z1: 9, y1: H });
  k.bakeIn = () => true;      // (baked falloff from the chandeliers, sconces and candles: it's all indoors)
  k.bakeLamps = [];
  const RED = 0x8a2a30, GOLD = 0xd4af37, CLOTH = 0xf5f0e8, CHAIR = 0x5a1a1e, VELVET = 0x9a1c2c, DARK = 0x4a2412, GLASS = 0xbfe3f0, CREAM = 0xf3ead6;
  const R = (x0, z0, x1, z1, h, y, color, opts) => k.box(Math.abs(x1 - x0), h, Math.abs(z1 - z0), (x0 + x1) / 2, y ?? h / 2, (z0 + z1) / 2, color, opts);
  const T2 = 0.08;
  const wallX = (x, z0, z1, h = H, c = RED) => R(x - T2, z0 - T2, x + T2, z1 + T2, h, h / 2, c, { collide: true, block: true });
  const wallZ = (z, x0, x1, h = H, c = RED) => R(x0 - T2, z - T2, x1 + T2, z + T2, h, h / 2, c, { collide: true, block: true });
  const glass = [], pane = (w, h, x, y, z, ry) => glass.push(new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z));      // (every see-through pane: one sheet, one draw)
  const marks = [], sign = (t, w, h, pos, rot, o = {}) => { marks.push({ x: pos[0], y: pos[1], z: pos[2], w, h }); return k.label(t, w, h, pos, rot, o); };

  // ================================================================ shell
  k.floor(-12, -9, 12, 9, woodTex('#6e4426'), 0.002, 1.5);
  k.floor(-6, -5.2, 6, 5.0, carpetTex('#7a1a26', '#5e121c', '#c89a3e'), 0.003, 1.4);        // dining room carpet
  k.floor(6.5, 5.2, 12, 9, carpetTex('#2e2622', '#40342c', '#d4af37'), 0.004, 1.0);          // foyer
  restCeiling(scene);
  wallZ(-9, -12, 12); wallZ(9, -12, 12); wallX(-12, -9, 9); wallX(12, -9, 9);
  // gold-framed paintings round the walls (the big one is of food)
  const painting = (x, z, ry, w, h, tex) => { marks.push({ x, y: 1.9, z, w: w + 0.3, h }); k.box(w + 0.12, h + 0.12, 0.04, x, 1.9, z, GOLD, { rot: [0, ry, 0] }); k.label('art', w, h, [x + Math.sin(ry) * 0.025, 1.9, z + Math.cos(ry) * 0.025], [0, ry, 0], { tex }); };
  painting(-11.92 + 0.02, 6.5, Math.PI / 2, 1.4, 1.0, paintTex(0)); painting(-11.92 + 0.02, -3.0, Math.PI / 2, 1.2, 0.9, paintTex(1)); painting(0, 8.92 - 0.02, Math.PI, 1.8, 1.1, paintTex(2));

  // ================================================================ kitchen + the pass (north)
  wallZ(-6.2, -12, -2.0); wallZ(-6.2, 2.0, 4.3); R(4.3, -6.3, 6.2, -6.1, H - 2.2, 2.2 + (H - 2.2) / 2, RED);   // pass opening at x -2..2, kitchen door at 4.3..6.2
  R(-2.0, -6.4, 2.0, -6.0, 1.0, 0.5, 0xc0c4ca, { collide: true, block: true });          // the pass counter
  R(-2.0, -6.42, 2.0, -5.98, 0.03, 1.01, 0xe0e4ea);
  R(-2.0, -6.3, 2.0, -6.1, H - 2.3, 2.3 + (H - 2.3) / 2, RED);                           // bulkhead over it
  for (const x of [-1.4, -0.5, 0.4, 1.3]) { k.cyl(0.006, 0.006, 0.5, x, 2.05, -6.2, 0x222222, 4); R(x - 0.18, -6.35, x + 0.18, -6.05, 0.06, 1.78, 0x333333); k.lamp(x, 1.72, -6.2, 0xff6a20, 0.07); }
  for (let x = -1.6; x <= 1.6; x += 0.8) { k.cyl(0.13, 0.12, 0.02, x, 1.02, -6.2, 0xffffff, 16); k.spawns.push(new THREE.Vector3(x, 1.1, -6.2)); }
  sign('SERVICE! (RONNIE: THAT DOES NOT MEAN YOU)', 1.8, 0.3, [0, 2.1, -6.08], [0, 0, 0], { bg: '#111', fg: '#ffd400', border: null, size: 44, glow: true });
  // the kitchen behind: ranges, steel counters, a chef's hat on a hook, steam glow
  R(-11.9, -8.9, 6.1, -8.2, 0.92, 0.46, 0xb8bcc2, { collide: true, block: true });
  for (let x = -10.5; x < 5; x += 2.2) { k.cyl(0.13, 0.13, 0.02, x, 0.93, -8.55, 0x222222, 12); k.cyl(0.13, 0.13, 0.02, x + 0.5, 0.93, -8.55, 0x222222, 12); k.cyl(0.12, 0.12, 0.18, x, 1.03, -8.55, 0x9aa0a8, 12); k.lamp(x + 0.25, 1.2, -8.5, 0xffffff, 0.12); }
  R(-11.9, -8.92, 6.1, -8.72, 0.4, 2.4, 0x8a9098);
  R(-4.0, -7.6, 0.0, -6.9, 0.92, 0.46, 0xb8bcc2, { collide: true, block: true });
  for (let x = -3.6; x < 0; x += 0.8) k.spawns.push(new THREE.Vector3(x, 1.0, -7.25));
  for (let x = -10.5; x < 5; x += 3) k.spawns.push(new THREE.Vector3(x + 1.1, 1.0, -8.5));
  sign('KITCHEN: STAFF AND SMOKE ALARMS ONLY', 1.6, 0.3, [-6.0, 2.3, -6.11], [0, 0, 0], { bg: '#fff', fg: '#5a0f18', border: GOLD_HEX, size: 40 });
  // swing doors into the kitchen
  wallX(6.2, -9, -6.2);
  // swing doors, propped open
  k.box(0.9, 2.0, 0.05, 4.55, 1.0, -6.6, 0x8a6a4a, { rot: [0, 1.2, 0] }); k.box(0.9, 2.0, 0.05, 5.95, 1.0, -6.6, 0x8a6a4a, { rot: [0, -1.2, 0] });
  sign('KITCHEN', 0.8, 0.2, [5.25, 2.35, -6.08], [0, 0, 0], { bg: '#1a0508', fg: '#d4af37', border: null, size: 60 });

  // ================================================================ private dining room (west, behind glass)
  wallZ(-0.2, -12, -6.2, H, RED);                                                        // its south wall
  R(-6.2, -6.2, -6.0, -1.5, 0.9, 0.45, RED, { collide: true, block: true });               // low wall...
  { const gh = H - 0.9; pane(4.7, gh, -6.1, 0.9 + gh / 2, -3.85, Math.PI / 2);   // ...with glass above (see-through)
    for (let z = -6.2; z <= -1.5; z += 4.7 / 4) R(-6.13, z - 0.03, -6.07, z + 0.03, gh, 0.9 + gh / 2, GOLD);       // gilt mullions
    R(-6.14, -6.2, -6.06, -1.5, 0.05, 2.3, GOLD); }
  R(-6.2, -1.6, -6.0, -1.45, H, H / 2, GOLD, { block: true });                             // gold door post
  R(-6.15, -1.45, -6.05, -0.2, H - 2.3, 2.3 + (H - 2.3) / 2, RED);                        // over the doorway
  clothTable(k, -9.1, -3.2, 1.0, 4.4, { cloth: CLOTH, chairs: 4, chairColor: CHAIR, seat: VELVET, spots: 3, places: true });
  k.chair(-9.1, -5.75, Math.PI, CHAIR, VELVET); place(k, -9.1, 0.763, -5.2, Math.PI);
  k.cyl(0.01, 0.01, 0.8, -9.1, H - 0.4, -3.2, GOLD, 6); k.lamp(-9.1, H - 0.95, -3.2, 0xffe6a8, 0.32);
  R(-11.9, -5.6, -11.5, -0.8, 0.9, 0.45, DARK, { collide: true, block: true });           // sideboard
  k.spawns.push(new THREE.Vector3(-11.7, 1.0, -4.5), new THREE.Vector3(-11.7, 1.0, -2.0));
  // a three-tier birthday cake on the private table
  for (const [r, y] of [[0.22, 0.82], [0.16, 0.94], [0.1, 1.05]]) k.cyl(r, r, 0.12, -9.1, y, -1.7, 0xfff0f5, 18);
  sign("PRIVATE FUNCTION: RONNIE'S BIRTHDAY. GUESTS: RONNIE. CAKE PORTIONS: RONNIE.", 2.4, 0.5, [-9.0, 2.4, -0.3], [0, Math.PI, 0], { bg: '#1a0508', fg: '#d4af37', border: GOLD_HEX, size: 40 });
  sign("PRIVATE DINING ROOM", 1.6, 0.3, [-6.135, 2.7, -3.2], [0, -Math.PI / 2, 0], { bg: '#1a0508', fg: '#d4af37', border: null, size: 50 });

  // ================================================================ wine bar + lounge (east)
  R(10.8, -5.6, 11.6, 1.6, 1.08, 0.54, DARK, { collide: true, block: true });            // bar counter
  R(10.7, -5.7, 11.7, 1.7, 0.05, 1.1, 0x1a0a04, { collide: true });
  R(10.68, -5.6, 10.72, 1.6, 0.04, 1.145, GOLD);
  for (let z = -5.0; z <= 1.2; z += 1.0) k.stool(10.2, z, VELVET, GOLD);
  for (let z = -5.2; z <= 1.2; z += 1.6) k.spawns.push(new THREE.Vector3(11.1, 1.2, z));
  k.label('wine', 7.0, 2.0, [11.9 - 0.02, 1.9, -2.0], [0, -Math.PI / 2, 0], { tex: wineTex(), glow: true });
  for (let z = -5; z <= 1; z += 2) { k.cyl(0.006, 0.006, 0.9, 10.6, H - 0.45, z, 0x222222, 4); k.lamp(10.6, H - 1.0, z, 0xffb050, 0.14); }
  sign("WINE LIST: RED, WHITE, AND WHATEVER RONNIE HASN'T FINISHED", 2.4, 0.4, [11.87, 3.05, -2.0], [0, -Math.PI / 2, 0], { bg: '#1a0508', fg: '#d4af37', border: GOLD_HEX, size: 40 });
  // lounge: armchairs round low tables, half-screened by a planter
  const armchair = (x, z, ry) => { k.box(0.75, 0.42, 0.75, x, 0.21, z, VELVET, { rot: [0, ry, 0], block: true }); k.seats.push({ x: x - Math.sin(ry) * 0.06, z: z - Math.cos(ry) * 0.06, yaw: ry + Math.PI, h: 0.42 }); k.box(0.75, 0.55, 0.16, x + Math.sin(ry) * 0.3, 0.6, z + Math.cos(ry) * 0.3, VELVET, { rot: [0, ry, 0] }); };
  for (const [x, z] of [[8.0, 2.6], [8.0, -4.2]]) {
    k.cyl(0.4, 0.4, 0.05, x, 0.45, z, DARK, 16, { collide: true, block: true }); k.cyl(0.06, 0.1, 0.42, x, 0.21, z, DARK, 8);
    armchair(x - 0.9, z, -Math.PI / 2); armchair(x + 0.9, z, Math.PI / 2);
    k.spawns.push(new THREE.Vector3(x, 0.55, z));
  }

  // ================================================================ foyer (south-east), walled off from the dining room
  wallX(6.5, 5.2, 9, H, RED); wallZ(5.2, 6.5, 8.4, H, RED); wallZ(5.2, 10.6, 12, H, RED);   // archway at x 8.4..10.6
  R(8.4, 5.1, 10.6, 5.3, H - 2.4, 2.4 + (H - 2.4) / 2, RED); R(8.4, 5.08, 10.6, 5.32, 0.08, 2.42, GOLD);
  // maître d' podium with the booking book, velvet ropes, waiting bench, coats
  R(9.2, 6.4, 9.8, 6.9, 1.1, 0.55, DARK, { block: true }); R(9.25, 6.45, 9.75, 6.85, 0.02, 1.12, 0xf5f0e6);
  sign('THE BOOK: TABLE 1: RONNIE (x4 SEATS). TABLE 2: RONNIE (OVERFLOW).', 0.6, 0.4, [9.5, 1.15, 6.92], [-0.6, 0, 0], { bg: '#f5f0e6', fg: '#111', border: null, size: 30 });
  for (const x of [8.0, 8.8, 10.2, 11.0]) { k.cyl(0.03, 0.06, 0.95, x, 0.48, 6.0, GOLD, 8); k.cyl(0.05, 0.05, 0.05, x, 0.97, 6.0, GOLD, 8); }
  R(8.0, 5.97, 8.8, 6.03, 0.05, 0.85, VELVET); R(10.2, 5.97, 11.0, 6.03, 0.05, 0.85, VELVET);
  R(11.3, 6.0, 11.9, 8.6, 0.45, 0.225, VELVET, { block: true }); R(11.75, 6.0, 11.92, 8.6, 0.6, 0.75, VELVET);
  R(6.6, 7.6, 7.2, 8.8, 2.0, 1.0, 0x3a2416, { block: true });                              // cloakroom cupboard
  for (let z = 7.7; z < 8.7; z += 0.25) R(7.2, z, 7.4, z + 0.18, 0.7, 1.4, [0x222222, 0x5a3a22, 0x1d2b5a, 0x7a1f3d][Math.round(z * 4) % 4]);
  sign('PLEASE WAIT TO BE SEATED. RONNIE: PLEASE WAIT OUTSIDE.', 1.8, 0.4, [9.5, 2.3, 5.35], [0, 0, 0], { bg: '#1a0508', fg: '#d4af37', border: GOLD_HEX, size: 40 });
  sign('DRESS CODE: SMART. RONNIE\'S TROUSERS: STRAINED.', 1.4, 0.35, [11.88, 1.9, 7.2], [0, -Math.PI / 2, 0], { bg: '#f5f0e6', fg: '#5a0f18', border: GOLD_HEX, size: 36 });

  // ================================================================ booths along the back (south)
  const BOOTHS = []; for (let x = -10.5; x < 6; x += 3.0) BOOTHS.push(x);
  banquette(k, -11.9, 6.42, 7.75, 8.9, BOOTHS);                                             // (the banquette and its dividers: one fitting)
  for (const x of BOOTHS) boothDivider(k, x, 7.2, 8.88, 1.5);
  for (const x of BOOTHS) {
    const cx = Math.min(x + 1.5, (x + 0.06 + 6.42) / 2);   // (the last booth stops at the foyer wall)
    clothTable(k, cx, 7.15, 1.4, 0.75, { cloth: CLOTH, chairs: 0, spots: 1, places: [[cx - 0.3, 6.92, Math.PI], [cx + 0.3, 6.92, Math.PI]] });
    k.chair(cx - 0.3, 6.42, Math.PI, CHAIR, VELVET); k.chair(cx + 0.3, 6.42, Math.PI, CHAIR, VELVET);
    k.lamp(cx, candle(k, cx, 0.763, 7.38), 7.38, 0xffb84d, 0.03);
  }

  // ================================================================ main dining room
  // low planter screens break the room into smaller areas (gaps to walk through)
  planter(k, -6.0, -1.9, -4.2, -1.5); planter(k, -2.6, -2.9, -1.2, -2.5); planter(k, 1.2, -2.9, 2.6, -2.5); planter(k, 4.2, -1.9, 6.0, -1.5);
  planter(k, -6.0, 3.3, -4.4, 3.7); planter(k, 4.4, 3.3, 6.0, 3.7);
  // the date table (round, for two) with a rose and two candles
  clothTable(k, DATE_TABLE.x, DATE_TABLE.z, 1.0, 1.0, { round: true, cloth: CLOTH, chairs: 0, spots: 1, places: [[DATE_TABLE.x, DATE_TABLE.z - 0.33, Math.PI], [DATE_TABLE.x, DATE_TABLE.z + 0.33, 0, { bare: true }]] });   // (Ronnie's napkin: gone)
  k.chair(DATE_TABLE.x, DATE_TABLE.z - 0.75, Math.PI, CHAIR, VELVET);
  k.chair(DATE_TABLE.x, DATE_TABLE.z + 0.78, 0, CHAIR, VELVET);
  roseVase(k, DATE_TABLE.x - 0.2, 0.763, DATE_TABLE.z);
  // the other diners' tables, in little groups between the planters
  const tables = DINER_TABLES;
  for (const [x, z] of tables) {
    const A = [0, 1, 2, 3].map(i => i / 4 * Math.PI * 2 + 0.4);
    clothTable(k, x, z, 1.1, 1.1, { round: true, cloth: CLOTH, chairs: 0, spots: 1, places: A.map(a => [x + Math.sin(a) * 0.36, z + Math.cos(a) * 0.36, a]) });
    for (const a of A) k.chair(x + Math.sin(a) * 0.85, z + Math.cos(a) * 0.85, a, CHAIR);
  }
  for (const [x, z, dx, dz] of [[DATE_TABLE.x, DATE_TABLE.z, 0.18, -0.15], ...tables.map(([x, z]) => [x, z, 0.185, 0.075])]) k.lamp(x + dx, candle(k, x + dx, 0.763, z + dz), z + dz, 0xffb84d, 0.03);   // (a candle between the places)
  // dessert trolley (Date Night: grab from it while Chloe isn't looking)
  dessertTrolley(k, 2.75, -2.15, 4.15, -1.45, 0.85);
  for (const dx of [-0.45, 0, 0.45]) k.spawns.push(new THREE.Vector3(3.45 + dx, 0.95, -1.8));
  sign('DESSERT TROLLEY (NOT FOR RONNIE)', 1.2, 0.25, [3.45, 0.55, -1.4425], [0, 0, 0], { bg: '#3a0a10', fg: '#d4af37', border: null, size: 40 });
  // grand piano in the corner (with a pianist's empty stool)
  grandPiano(k, -9.95, 2.05); k.stool(-9.95, 1.5, 0x111111, 0x333333, 0.5);      // (keyboard toward the room; the table by the piano a little way off)
  sign('THE PIANIST QUIT AFTER RONNIE REQUESTED "THE CHEESEBURGER SONG" 40 TIMES', 1.6, 0.4, [-11.88, 2.3, 2.9], [0, Math.PI / 2, 0], { bg: '#1a0508', fg: '#d4af37', border: GOLD_HEX, size: 36 });
  // lobster tank (glowing)
  lobsterTank(k, 4.6, 5.8, 6.2, 6.15);                                                    // (cabinet, the tank on it, the hood; the lobsters printed on its back)
  k.label('lobsters', 1.5, 0.7, [5.4, 1.1, 6.118], [0, Math.PI, 0], { tex: tankTex(), glow: true });
  pane(1.55, 0.64, 5.4, 1.07, 5.812, 0); for (const x of [4.612, 6.188]) pane(0.3, 0.64, x, 1.07, 5.975, Math.PI / 2);
  sign('LOBSTERS: RONNIE HAS NAMED ALL OF THEM. AND EATEN TWO.', 1.5, 0.28, [5.4, 1.6, 5.786], [0, Math.PI, 0], { bg: '#0d47a1', fg: '#fff', border: null, size: 36 });

  // ================================================================ wall dressing: cream panelled wainscot, gold dado rail,
  // oxblood damask above, a cream cornice, and a brass sconce every few metres (its glow baked into the wall round it)
  { const lower = panelTex(), upper = damaskTex();
    for (const [x, z] of [[-9, 8.86], [-6, 8.86], [11.9, -2.0]]) marks.push({ x, y: 2.0, z, w: x > 11 ? 7.2 : 1.6, h: 1.4 });   // (the windows and the wine wall)
    const faces = k.wallFaces({ colors: new Set([RED]), minH: H - 0.05, inside: (x, z) => x > -12 && x < 12 && z > -6.2 && z < 9 });
    for (const f of faces) {
      const box = (a, b, y0, h, depth, color, tex, tile) => { const cx = (a + b) / 2, L = b - a, o = f.c + f.dir * depth / 2;
        if (tex) { if (f.axis === 'x') k.texBox(depth, h, L, o, y0 + h / 2, cx, tex, { tile }); else k.texBox(L, h, depth, cx, y0 + h / 2, o, tex, { tile }); }
        else if (f.axis === 'x') k.box(depth, h, L, o, y0 + h / 2, cx, color); else k.box(L, h, depth, cx, y0 + h / 2, o, color); };
      box(f.a0, f.a1, 0, 0.14, 0.035, 0x3a1c10);                                                   // skirting
      box(f.a0, f.a1, 0.14, 0.82, 0.012, 0, lower, 0.6);                                           // cream panelling
      box(f.a0, f.a1, 0.94, 0.05, 0.04, GOLD); box(f.a0, f.a1, 0.99, 0.02, 0.025, 0xf0e2c0);      // gold dado rail
      box(f.a0, f.a1, 1.01, H - 1.2, 0.004, 0, upper, 0.7);                                        // damask paper
      box(f.a0, f.a1, H - 0.19, 0.06, 0.04, GOLD); box(f.a0, f.a1, H - 0.13, 0.13, 0.08, 0xf2e6c8);   // cornice
      if (f.a1 - f.a0 < 1.2) continue;
      const n2 = Math.max(1, Math.floor((f.a1 - f.a0) / 2.8));
      for (let i = 0; i < n2; i++) {
        const a = f.a0 + (f.a1 - f.a0) * (i + 0.5) / n2, x = f.axis === 'x' ? f.c : a, z = f.axis === 'x' ? a : f.c;
        if (marks.some(m => Math.hypot(m.x - x, m.z - z) < m.w / 2 + 0.35 && m.y + m.h / 2 > 1.7 && m.y - m.h / 2 < 2.5) || !k.clearInFront(f, a - 0.15, a + 0.15, 1.8, 2.5, 0.3)) continue;
        const at = (d) => f.axis === 'x' ? [f.c + f.dir * d, a] : [a, f.c + f.dir * d];
        const [bx, bz] = at(0.019); k.box(f.axis === 'x' ? 0.03 : 0.12, 0.22, f.axis === 'x' ? 0.12 : 0.03, bx, 2.05, bz, GOLD);       // brass back plate
        const [ax, az] = at(0.09); k.box(f.axis === 'x' ? 0.12 : 0.025, 0.025, f.axis === 'x' ? 0.025 : 0.12, ax, 2.02, az, GOLD);   // arm
        const [sx, sz] = at(0.15); k.cyl(0.055, 0.085, 0.13, sx, 2.14, sz, 0xf6dcb0, 12); k.cyl(0.014, 0.014, 0.08, sx, 2.06, sz, GOLD, 8);   // silk shade on its socket
        k.lamp(sx, 2.12, sz, 0xffc880, 0.035);
        k.bakeLamps.push([sx, 2.3, sz, 0.75, 2.4], [sx, 1.5, sz, 0.35, 1.6]);
        k.pool(sx, 0.01, sz, 1.1, 0x6a3818);                                                                                       // a faint warm spill on the floor under it
      }
    }
  }

  // ================================================================ lighting: chandeliers, wall sconces
  const chandelier = (x, z) => {
    const L = chandelierFit(k, x, z, H - 0.8, H), g = L.pop();
    for (const [lx, ly, lz] of L) k.lamp(lx, ly, lz, 0xffe6a8, 0.035);
    k.lamp(g[0], g[1], g[2], 0xffe6a8, 0.085, false); k.halo(g[0], g[1], g[2], 1.6, 0xffe6a8);      // (the globe: the old big glow round it)
  };
  [[-3.5, -3.5], [3.5, -3.5], [0, 0.6], [-6.5, 2.6], [6.5, 2.6], [-3, 4.0], [3, 4.0]].forEach(([x, z]) => { chandelier(x, z); k.bakeLamps.push([x, H - 0.9, z, 1.3, 6.5]); });
  for (let x = -10; x < 6; x += 3) k.lamp(x, 2.2, 8.85, 0xffc070, 0.08);

  // ================================================================ more jokes
  const jokes = [
    ['LA GRANDE PORTION', 6, 1.0, [0, 2.75, -6.33], [0, 0, 0], { tex: nameTex(), glow: true }],
    ["TONIGHT'S SPECIAL: EVERYTHING (RONNIE'S TABLE)", 2.4, 0.9, [-11.88, 1.8, 0.0], [0, Math.PI / 2, 0], { bg: '#1b1b1b', fg: '#f5f0e6', border: GOLD_HEX, size: 54 }],
    ['PLEASE DO NOT EAT FROM OTHER TABLES (RONNIE)', 2.4, 0.6, [11.88, 1.8, 4.0], [0, -Math.PI / 2, 0], { bg: '#f5f0e6', fg: '#5a0f18', border: GOLD_HEX, size: 50 }],
    ['ALL YOU CAN EAT: SUSPENDED (SEE RONNIE)', 1.8, 0.4, [-3.0, 2.1, 8.88], [0, Math.PI, 0], { bg: '#5a0f18', fg: '#fff', border: GOLD_HEX, size: 44 }],
    ['TASTING MENU: 12 COURSES. RONNIE\'S TASTING MENU: 12 TASTES OF EACH COURSE.', 2.2, 0.5, [3.0, 2.1, 8.88], [0, Math.PI, 0], { bg: '#f5f0e6', fg: '#111', border: GOLD_HEX, size: 36 }],
    ['TIPS: 12.5% SERVICE. RONNIE: 12.5% OF THE KITCHEN.', 1.6, 0.4, [11.88, 2.3, -6.5], [0, -Math.PI / 2, 0], { bg: '#f5f0e6', fg: '#5a0f18', border: GOLD_HEX, size: 36 }],
    ['CHEF\'S RECOMMENDATION: DON\'T LET RONNIE NEAR THE PASS', 1.4, 0.4, [2.4, 1.6, -6.11], [0, 0, 0], { bg: '#fff', fg: '#c0392b', border: '#c0392b', size: 36 }],
    ['ROMANTIC CANDLELIT DINNER. RONNIE ATE ONE OF THE CANDLES. IT WAS VANILLA.', 1.4, 0.5, [-11.88, 1.8, -6.0 + 0.5], [0, Math.PI / 2, 0], { bg: '#f5f0e6', fg: '#5a0f18', border: GOLD_HEX, size: 34 }],
  ];
  for (const [t, w, h, pos, rot, o] of jokes) sign(t, w, h, pos, rot, o);

  // ================================================================ windows, panelling, candlelight
  for (const [i, x] of [-9, -6].entries()) k.window(x, 2.05, 8.9, 1.2, 1.0, Math.PI, streetViewTex(i + 6), { frame: 0xd4af37, bars: 1, curtains: 0x7a1020 });
  // coffered ceiling: gold-edged beams
  for (let x = -6; x <= 6; x += 3) k.box(0.14, 0.14, 11, x, H - 0.07, -0.2, 0xb08a4a);
  for (let z = -5; z <= 5; z += 2.5) k.box(12, 0.14, 0.14, 0, H - 0.07, z, 0xb08a4a);
  // candlelight: a warm pool on every table, chandelier light on the carpet, two real warm lights
  for (const [x, z] of [[DATE_TABLE.x, DATE_TABLE.z], ...DINER_TABLES]) k.pool(x, 0.77, z, 1.2, 0xffb060);
  for (let x = -10.5; x < 6; x += 3.0) k.pool(x + 1.5, 0.77, 7.15, 1.0, 0xffb060);
  for (const [x, z] of [[-3.5, -3.5], [3.5, -3.5], [0, 0.6], [-6.5, 2.6], [6.5, 2.6], [-3, 4.0], [3, 4.0]]) k.pool(x, 0, z, 3.4, 0xffd090);
  k.pool(-9.1, 0.77, -3.2, 3.0, 0xffe0a0); k.pool(11.1, 1.11, -2, 4, 0xffb050);
  k.light(0, 2.4, 0.6, 0xffc070, 5, 8, 0.25); k.light(9.5, 2.2, -2, 0xffa050, 4, 6); k.light(-9.1, 2.2, -3.2, 0xffd090, 3, 5);
  { const gm = new THREE.Mesh(mergeGeometries(glass, false), new THREE.MeshLambertMaterial({ color: GLASS, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })); gm.renderOrder = 2; scene.add(gm); }
  return k.finish({
    name: 'La Grande Portion',
    sky: 0xffd9b0, ground: 0x6a3a28, hemiI: 1.45, sun: 0xffc890, sunI: 0.5, sunPos: [2, 10, 4], ambient: 0.48,
    start: { x: DATE_TABLE.x, z: DATE_TABLE.z + 1.05, yaw: 0 },
    board: { x: -3.0, y: 1.38, z: 8.86, ry: Math.PI },
    startFood: ['burger', 'pizza', 'doughnut', 'burger', 'pizza', 'doughnut', 'burger', 'pizza', 'doughnut', 'burger', 'pizza', 'doughnut', 'doughnut', 'doughnut', 'can', 'burger'],
    spotCount: 24,
  });
}

const GOLD_HEX = '#d4af37';

// the ceiling: pale gold coffers (one plane, one texture), lit from within a touch so it reads warm, not black
function restCeiling(scene) {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#cfb47a'; g.fillRect(0, 0, w, h);                                   // the beams between coffers
    g.fillStyle = '#e6d3a2'; g.fillRect(18, 18, w - 36, h - 36);                       // the coffer's sloped sides
    g.fillStyle = '#b8955a'; g.beginPath(); g.moveTo(18, h - 18); g.lineTo(w - 18, h - 18); g.lineTo(w - 46, h - 46); g.lineTo(46, h - 46); g.fill();
    g.beginPath(); g.moveTo(w - 18, 18); g.lineTo(w - 18, h - 18); g.lineTo(w - 46, h - 46); g.lineTo(w - 46, 46); g.fill();
    g.fillStyle = '#efe0b8'; g.fillRect(46, 46, w - 92, h - 92);                       // the flat back
    g.strokeStyle = '#c9a24a'; g.lineWidth = 4; g.strokeRect(58, 58, w - 116, h - 116);  // gilt bead
    g.fillStyle = '#d4af37'; g.beginPath(); g.arc(w / 2, h / 2, 16, 0, 7); g.fill();   // rosette
    g.fillStyle = '#f3e4b0'; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 22, h / 2 + Math.sin(a) * 22, 6, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(90,60,20,0.5)'; g.lineWidth = 2; g.strokeRect(17, 17, w - 34, h - 34);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24 / 1.5, 18 / 1.5);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), new THREE.MeshLambertMaterial({ map: t, emissive: 0x6a5030, emissiveMap: t }));
  m.rotation.x = Math.PI / 2; m.position.set(0, H, 0); scene.add(m);
}
// cream raised-panel wainscot (0.6m a panel)
function panelTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#eadcbc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f8eed6'; g.fillRect(14, 14, w - 28, 4); g.fillRect(14, 14, 4, h - 28);          // lit top/left bevel
    g.fillStyle = '#b8a47e'; g.fillRect(14, h - 18, w - 28, 4); g.fillRect(w - 18, 14, 4, h - 28);  // shaded bottom/right bevel
    g.fillStyle = '#e2d2ae'; g.fillRect(18, 18, w - 36, h - 36);
    g.fillStyle = 'rgba(120,90,50,0.35)'; g.fillRect(0, 0, 2, h);
  });
}
// oxblood damask wallpaper
function damaskTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#8a2a30'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(210,140,110,0.22)';
    for (const [cx, cy] of [[w / 2, h / 2], [0, 0], [w, 0], [0, h], [w, h]]) {
      g.beginPath(); g.ellipse(cx, cy, 14, 26, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(cx - 16, cy + 6, 6, 12, 0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + 16, cy + 6, 6, 12, -0.6, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(60,10,14,0.25)'; g.fillRect(0, 0, w, 1);
  });
}

function nameTex() {
  return canvasTex(1024, 170, (g, w, h) => {
    g.fillStyle = '#1a0508'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d4af37'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#d4af37'; g.font = 'italic 96px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('La Grande Portion', w / 2, h / 2 + 4);
  });
}
function wineTex() {
  return canvasTex(1024, 300, (g, w, h) => {
    g.fillStyle = '#2a1208'; g.fillRect(0, 0, w, h);
    for (let y = 10; y < h; y += 48) for (let x = 8; x < w; x += 30) {
      g.fillStyle = '#4a2a16'; g.fillRect(x - 2, y - 2, 28, 44);
      g.fillStyle = ['#5a0f18', '#2e4a1a', '#7a1f2a', '#d8c070'][(x * 7 + y) % 4]; g.beginPath(); g.arc(x + 12, y + 20, 11, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(x + 9, y + 16, 3, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(255,190,90,0.12)'; g.fillRect(0, 0, w, h);
  });
}
function tankTex() {
  return canvasTex(512, 240, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4fc3f7'); gr.addColorStop(1, '#01579b'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c2b280'; g.fillRect(0, h - 30, w, 30);
    const names = ['GARY', 'SHELLDON', 'PINCHY', 'BRIAN'];
    for (let i = 0; i < 4; i++) { const x = 60 + i * 120, y = h - 50; g.fillStyle = '#d84315'; g.beginPath(); g.ellipse(x, y, 30, 12, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - 34, y - 10, 12, 7, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 34, y - 10, 12, 7, 0.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 16px Arial'; g.textAlign = 'center'; g.fillText(names[i], x, y - 26); }
    for (let i = 0; i < 25; i++) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc((i * 97) % w, (i * 53) % (h - 60), 3 + (i % 3), 0, 7); g.stroke(); }
  });
}
function paintTex(i) {
  return canvasTex(256, 192, (g, w, h) => {
    const bgs = [['#3a5a2a', '#c9a24a'], ['#1a2a4a', '#d8c070'], ['#5a2a1a', '#e0b060']][i];
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, bgs[0]); gr.addColorStop(1, bgs[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (i === 0) { g.fillStyle = '#d9933f'; g.beginPath(); g.ellipse(w / 2, h / 2, 70, 40, 0, Math.PI, 0); g.fill(); g.fillStyle = '#5a2e14'; g.fillRect(w / 2 - 72, h / 2, 144, 18); g.fillStyle = '#d9933f'; g.fillRect(w / 2 - 66, h / 2 + 18, 132, 18); g.fillStyle = '#fff'; g.font = 'italic 16px Georgia'; g.textAlign = 'center'; g.fillText('"Still Life With Burger" (Ronnie, 2024)', w / 2, h - 12); }
    else if (i === 1) { g.fillStyle = '#ff6fae'; g.beginPath(); g.arc(w / 2, h / 2, 50, 0, 7); g.fill(); g.fillStyle = bgs[0]; g.beginPath(); g.arc(w / 2, h / 2, 18, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'italic 15px Georgia'; g.textAlign = 'center'; g.fillText('"The Doughnut Hole Of Despair"', w / 2, h - 12); }
    else { g.fillStyle = '#f0d9b5'; g.beginPath(); g.arc(w / 2, h / 2 - 5, 45, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(w / 2 - 15, h / 2 - 15, 5, 0, 7); g.arc(w / 2 + 15, h / 2 - 15, 5, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h / 2, 22, 0.2, Math.PI - 0.2); g.stroke(); g.fillStyle = '#fff'; g.font = 'italic 15px Georgia'; g.textAlign = 'center'; g.fillText('"The Mona Ronnie" (smiling: food nearby)', w / 2, h - 12); }
  });
}
