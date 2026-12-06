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
import { clothTable, place, candle, roseVase, planter, dessertTrolley, grandPiano, lobsterTank, chandelier as chandelierFit, banquette, boothDivider, pass, passPlate, kitchenRange, prepTable, swingDoor, glassScreen, pendant, cake, barCounter, wineWall, clubChair, pedestalTable, lectern, stanchion, rope, waitingBench, cloakroom, ghost, wallDress, sconce, giltFrame, CANVAS_OUT, sashWindow, cofferPlan, cofferedCeiling } from './restfit.js';
import { cabinet, architrave, curtain } from './gardenfit.js';

export const DATE_TABLE = { x: 0, z: 0.6 };
// the other diners' round tables; 4 chairs each at angle i/4*2PI + 0.4 (radius 0.85)
export const DINER_TABLES = [[-3.5, -4.3], [3.5, -4.3], [-8.0, 1.2], [-4.0, 1.0], [4.0, 1.0], [-8.5, 4.2], [-3.0, 4.4], [3.0, 4.4], [-1.5, -1.0]];      // Ronnie sits at z + 0.8, Chloe at z - 0.75

const H = 3.4;
const BOOTH_X = [-10.5, -7.5, -4.5, -1.5, 1.5, 4.5];      // (the booth dividers along the back wall)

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
  // the coffered ceiling's grid (1.5m coffers wherever they keep clear of the walls); the chandeliers and pendants hang
  // from it (under a beam or a boss: from its soffit). Built at the end, round them
  const ceil = cofferPlan(H, { x0: -12, z0: -9, nx: 16, nz: 12, cell: 1.5, walls: [[-12.08, -9.08, 12.08, -8.92], [-12.08, 8.92, 12.08, 9.08], [-12.08, -9.08, -11.92, 9.08], [11.92, -9.08, 12.08, 9.08],
    [-12.08, -6.3, 6.28, -6.1], [6.12, -9.08, 6.28, -6.12], [-12.08, -0.28, -6.0, -0.12], [-6.2, -6.2, -6.0, -0.12], [6.42, 5.12, 6.58, 9.08], [6.42, 5.12, 12.08, 5.3]] });
  const hung = [];      // (where the chandeliers and pendants hang: no coffer rosettes there)
  wallZ(-9, -12, 12); wallZ(9, -12, 12); wallX(-12, -9, 9); wallX(12, -9, 9);
  // gilt-framed paintings round the walls (the big one is of food, under a picture light), hung from the picture rail
  const painting = (axis, c, a, d, w, h, tex, light = false) => {
    const ry = axis === 'x' ? (d > 0 ? 0 : Math.PI) : (d > 0 ? Math.PI / 2 : -Math.PI / 2), o = 0.0045 + CANVAS_OUT, x = axis === 'x' ? a : c + d * o, z = axis === 'x' ? c + d * o : a;
    marks.push({ x: axis === 'x' ? a : c, y: 1.9 + 0.12, z: axis === 'x' ? c : a, w: w + 0.45, h: h + 0.6 });
    for (const [bx, by, bz] of giltFrame(k, axis, c, a, 1.9, w, h, d, { light })) k.lamp(bx, by, bz, 0xffe0a0, 0.012, false);
    k.label('art', w, h, [x, 1.9, z], [0, ry, 0], { tex }); };
  painting('z', -11.92, 6.5, 1, 1.4, 1.0, paintTex(0)); painting('z', -11.92, -3.0, 1, 1.2, 0.9, paintTex(1)); painting('x', 8.92, 0, -1, 1.8, 1.1, paintTex(2), true);

  // ================================================================ kitchen + the pass (north)
  wallZ(-6.2, -12, -2.0); wallZ(-6.2, 2.0, 4.3); R(4.3, -6.3, 6.2, -6.1, H - 2.2, 2.2 + (H - 2.2) / 2, RED);   // pass opening at x -2..2, kitchen door at 4.3..6.2
  pass(k, -2.0, 2.0, -6.4, -6.0, 1.0, [-1.4, -0.5, 0.4, 1.3]);                             // the pass counter, its gantry and heat lamps
  R(-2.0, -6.3, 2.0, -6.1, H - 2.3, 2.3 + (H - 2.3) / 2, RED);                           // bulkhead over it
  for (const x of [-1.4, -0.5, 0.4, 1.3]) k.lamp(x, 1.76, -6.2, 0xff6a20, 0.07);
  for (let x = -1.6; x <= 1.6; x += 0.8) { passPlate(k, x, 1.0, -6.2); k.spawns.push(new THREE.Vector3(x, 1.1, -6.2)); }
  sign('SERVICE! (RONNIE: THAT DOES NOT MEAN YOU)', 1.8, 0.3, [0, 2.1, -6.08], [0, 0, 0], { bg: '#111', fg: '#ffd400', border: null, size: 44, glow: true });
  // the kitchen behind: ranges, steel counters, a chef's hat on a hook, steam glow
  { const B = []; for (let x = -10.5; x < 5; x += 2.2) B.push(x);
    kitchenRange(k, -11.9, 6.1, -8.9, 0.7, 0.92, B);                                         // ranges, ovens, pots and the canopy
    for (const x of B) k.lamp(x + 0.25, 2.17, -8.45, 0xffffff, 0.06); }                       // (the canopy's lights)
  prepTable(k, -4.0, -7.6, 0.0, -6.9, 0.92);
  for (let x = -3.6; x < 0; x += 0.8) k.spawns.push(new THREE.Vector3(x, 1.0, -7.25));
  for (let x = -10.5; x < 5; x += 2.2) k.spawns.push(new THREE.Vector3(x + 0.5, 1.0, -8.55));      // (on the burners with no pot on them)
  sign('KITCHEN: STAFF AND SMOKE ALARMS ONLY', 1.6, 0.3, [-6.0, 2.3, -6.11], [0, 0, 0], { bg: '#fff', fg: '#5a0f18', border: GOLD_HEX, size: 40 });
  // swing doors into the kitchen
  wallX(6.2, -9, -6.2);
  // swing doors, propped open
  swingDoor(k, 4.36, -6.3, 1.2); swingDoor(k, 6.1, -6.3, Math.PI - 1.2);
  for (const [x, z, ry] of [[4.36, -6.3, 1.2], [6.1, -6.3, Math.PI - 1.2]]) for (let i = 0; i < 4; i++) {      // (each leaf stops you: four small footprints along it)
    const t = (i + 0.5) / 4 * 0.9, cx = x + Math.cos(ry) * t, cz = z - Math.sin(ry) * t; k.blockers.push({ x0: cx - 0.07, x1: cx + 0.07, z0: cz - 0.07, z1: cz + 0.07, y1: 2.0 }); }
  sign('KITCHEN', 0.8, 0.2, [5.25, 2.35, -6.08], [0, 0, 0], { bg: '#1a0508', fg: '#d4af37', border: null, size: 60 });

  // ================================================================ private dining room (west, behind glass)
  wallZ(-0.2, -12, -6.2, H, RED);                                                        // its south wall
  R(-6.2, -6.12, -6.0, -1.5, 0.9, 0.45, RED, { block: true });                              // low wall...
  k.colliders.push({ min: new THREE.Vector3(-6.24, 0, -6.12), max: new THREE.Vector3(-5.96, 0.95, -1.5) },      // (food lands on its capping, glassScreen)
    { min: new THREE.Vector3(-6.13, 0.95, -6.12), max: new THREE.Vector3(-6.07, H, -1.6) });                    // (and bounces off the glass, not through it)
  { const gh = H - 0.9; pane(4.7, gh, -6.1, 0.9 + gh / 2, -3.85, Math.PI / 2);   // ...with glass above (see-through)
    glassScreen(k, -6.1, -6.12, -1.6, H, -1.525, -0.28); }                                    // its panelled dado, gilt glazing bars, the pilaster door post and the doorway's trim
  k.blockers.push({ x0: -6.2, x1: -6.0, z0: -1.6, z1: -1.45, y1: H });
  R(-6.15, -1.45, -6.05, -0.2, H - 2.3, 2.3 + (H - 2.3) / 2, RED);                        // over the doorway
  clothTable(k, -9.1, -3.2, 1.0, 3.8, { cloth: CLOTH, chairs: 4, chairColor: CHAIR, seat: VELVET, spots: 3, places: true });   // (a metre clear at each end: the squad walk round it to the far side's seats)
  k.chair(-9.1, -5.45, Math.PI, CHAIR, VELVET); place(k, -9.1, 0.763, -4.9, Math.PI);
  { const py = pendant(k, -9.0, -3.0, H - 1.05, ceil.at(-9.0, -3.0)); k.lamp(-9.0, py, -3.0, 0xffe6a8, 0.1, false); k.halo(-9.0, py, -3.0, 1.6, 0xffe6a8); hung.push([-9.0, -3.0]); }   // (from the boss where the beams cross)
  cabinet(k, { x: -11.7, z: -3.2, ry: -Math.PI / 2, w: 4.8, d: 0.4, h: 0.9, col: DARK, rows: [[0.18, 4, 'drawer'], [0, 4, 'door']], knobCol: GOLD }); ghost(k, -11.9, 0, -5.6, -11.5, 0.9, -0.8);   // sideboard
  k.spawns.push(new THREE.Vector3(-11.7, 1.0, -4.5), new THREE.Vector3(-11.7, 1.0, -2.0));
  // a three-tier birthday cake on the private table
  for (const [x, y, z] of cake(k, -9.1, 0.763, -2.2)) k.lamp(x, y, z, 0xffb84d, 0.012);
  for (const [r, y0, y1] of [[0.19, 0.763, 0.868], [0.155, 0.868, 0.988], [0.113, 0.988, 1.108], [0.07, 1.108, 1.218]]) k.colliders.push({ min: new THREE.Vector3(-9.1 - r, y0, -2.2 - r), max: new THREE.Vector3(-9.1 + r, y1, -2.2 + r) });   // (its stand and tiers: food lands on the cake)
  for (let i = k.spawns.length - 1; i >= 0; i--) if (Math.hypot(k.spawns[i].x + 9.1, k.spawns[i].z + 2.2) < 0.4) k.spawns.splice(i, 1);      // (no food spot in the cake)
  sign("PRIVATE FUNCTION: RONNIE'S BIRTHDAY. GUESTS: RONNIE. CAKE PORTIONS: RONNIE.", 2.4, 0.5, [-9.0, 2.4, -0.3], [0, Math.PI, 0], { bg: '#1a0508', fg: '#d4af37', border: GOLD_HEX, size: 40 });
  k.box(0.074, 0.3, 1.6, -6.1, 2.7, -3.2, 0x1a0508);      // (a board through the glass, lettered both sides: one-sided, it vanished from behind)
  for (const s of [-1, 1]) sign("PRIVATE DINING ROOM", 1.6, 0.3, [-6.1 + s * 0.038, 2.7, -3.2], [0, s * Math.PI / 2, 0], { bg: '#1a0508', fg: '#d4af37', border: null, size: 50 });

  // ================================================================ wine bar + lounge (east)
  barCounter(k, 10.8, 11.6, -5.6, 1.6, 1.1);                                                  // bar counter
  for (let z = -5.0; z <= 1.2; z += 1.0) k.stool(10.2, z, VELVET, GOLD);
  for (let z = -5.2; z <= 1.2; z += 1.6) k.spawns.push(new THREE.Vector3(11.1, 1.2, z));
  wineWall(k, 11.92, -5.5, 1.5, 1.2, 2.9);                                                    // the wine wall: a rack of bottles
  for (let z = -5.0; z <= 1.0; z += 1.0) { k.lamp(11.72, 2.89, z, 0xffb050, 0.02); k.pool(11.82, 2.0, z, 1.4, 0x6a3a14); }      // (little lights under its cornice)
  for (let z = -5; z <= 1; z += 2) { const py = pendant(k, 10.5, z, H - 1.15, ceil.at(10.5, z), 0.15, 0xd89a4a); k.lamp(10.5, py, z, 0xffb050, 0.05, false); k.halo(10.5, py, z, 1.1, 0xffb050); hung.push([10.5, z]); }   // (from the ceiling's border beam)
  sign("WINE LIST: RED, WHITE, AND WHATEVER RONNIE HASN'T FINISHED", 2.4, 0.4, [11.87, 3.05, -2.0], [0, -Math.PI / 2, 0], { bg: '#1a0508', fg: '#d4af37', border: GOLD_HEX, size: 40 });
  // lounge: armchairs round low tables, half-screened by a planter
  const armchair = (x, z, ry) => { clubChair(k, x, z, ry, VELVET); k.blockers.push({ x0: x - 0.39, x1: x + 0.39, z0: z - 0.39, z1: z + 0.39, y1: 0.42 }); k.seats.push({ x: x - Math.sin(ry) * 0.06, z: z - Math.cos(ry) * 0.06, yaw: ry + Math.PI, h: 0.42 }); };
  for (const [x, z] of [[8.0, 2.6], [8.0, -4.2]]) {
    pedestalTable(k, x, z, 0.4, 0.475);
    armchair(x - 0.9, z, -Math.PI / 2); armchair(x + 0.9, z, Math.PI / 2);
    k.spawns.push(new THREE.Vector3(x, 0.55, z));
  }

  // ================================================================ foyer (south-east), walled off from the dining room
  wallX(6.5, 5.2, 9, H, RED); wallZ(5.2, 6.5, 8.4, H, RED); wallZ(5.2, 10.6, 12, H, RED);   // archway at x 8.4..10.6
  R(8.4, 5.12, 10.6, 5.28, H - 2.4, 2.4 + (H - 2.4) / 2, RED); architrave(k, 'x', 5.2, 8.48, 10.52, 2.4, 0.16, GOLD);
  for (const [a, b] of [[8.405, 8.48], [10.52, 10.595]]) { ghost(k, a, 0, 5.096, b, 2.47, 5.12); ghost(k, a, 0, 5.28, b, 2.47, 5.304); }   // (the wall dressing stops at the architrave)
  // maître d' podium with the booking book, velvet ropes, waiting bench, coats
  lectern(k, 9.5, 6.65, 0.6, 0.5, 0.85);
  sign('THE BOOK: TABLE 1: RONNIE (x4 SEATS). TABLE 2: RONNIE (OVERFLOW).', 0.6, 0.4, [9.5, 0.972, 6.666], [-1.2208, 0, 0], { bg: '#f5f0e6', fg: '#111', border: null, size: 30 });   // (open on the lectern's slope)
  // (the posts and ropes stop you; the gap's off to the podium's side, so you and the squad can get round it to the door)
  for (const x of [7.5, 8.2, 10.2, 11.0]) { stanchion(k, x, 6.0, 0.95); k.blockers.push({ x0: x - 0.05, x1: x + 0.05, z0: 5.95, z1: 6.05, y1: 0.99 }); }
  for (const [a, b] of [[7.5, 8.2], [10.2, 11.0]]) { rope(k, [a, 6.0], [b, 6.0], 0.85); k.blockers.push({ x0: a, x1: b, z0: 5.97, z1: 6.03, y1: 0.87 }); }
  waitingBench(k, 11.3, 11.92, 6.0, 8.6);
  cloakroom(k, 6.6, 7.2, 7.6, 8.8, 2.0, [0x222222, 0x5a3a22, 0x1d2b5a, 0x7a1f3d]);           // the cloakroom and the coats
  sign('PLEASE WAIT TO BE SEATED. RONNIE: PLEASE WAIT OUTSIDE.', 1.8, 0.4, [9.5, 2.8, 5.288], [0, 0, 0], { bg: '#1a0508', fg: '#d4af37', border: GOLD_HEX, size: 40 });
  sign('DRESS CODE: SMART. RONNIE\'S TROUSERS: STRAINED.', 1.4, 0.35, [11.88, 1.9, 7.2], [0, -Math.PI / 2, 0], { bg: '#f5f0e6', fg: '#5a0f18', border: GOLD_HEX, size: 36 });

  // ================================================================ booths along the back (south)
  const BOOTHS = BOOTH_X;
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
  planter(k, -5.97, -1.9, -4.2, -1.5); planter(k, -2.6, -2.9, -1.2, -2.5); planter(k, 1.2, -2.9, 2.6, -2.5); planter(k, 4.2, -1.9, 6.0, -1.5);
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

  // ================================================================ wall dressing (restfit wallDress: skirting, fielded wainscot, a
  // gilt dado rail, damask paper, a picture rail, a dentilled cornice) and a brass sconce every few metres (its glow baked
  // into the wall round it); the back wall over the booths has its own lights, one on each divider
  { const upper = damaskTex();
    for (const [x, z] of [[-9, 8.86], [-6, 8.86], [11.9, -2.0]]) marks.push({ x, y: 2.0, z, w: x > 11 ? 7.2 : 1.6, h: 1.4 });   // (the windows and the wine wall)
    const faces = k.wallFaces({ colors: new Set([RED]), minH: H - 0.05, inside: (x, z) => x > -12 && x < 12 && z > -6.2 && z < 9 });
    const light = (bulbs) => { for (const [sx, sy, sz] of bulbs) { k.lamp(sx, sy, sz, 0xffc880, 0.035); k.bakeLamps.push([sx, sy + 0.18, sz, 0.75, 2.4], [sx, sy - 0.62, sz, 0.35, 1.6]); k.pool(sx, 0.01, sz, 1.1, 0x6a3818); } };
    for (const f of faces) {
      wallDress(k, f, H, upper);
      if (f.a1 - f.a0 < 1.2 || (f.axis === 'z' && f.c > 8.8 && f.a0 < 6.4)) continue;
      const n2 = Math.max(1, Math.floor((f.a1 - f.a0) / 2.8));
      for (let i = 0; i < n2; i++) {
        const a = f.a0 + (f.a1 - f.a0) * (i + 0.5) / n2, x = f.axis === 'x' ? f.c : a, z = f.axis === 'x' ? a : f.c;
        if (marks.some(m => Math.hypot(m.x - x, m.z - z) < m.w / 2 + 0.35 && m.y + m.h / 2 > 1.7 && m.y - m.h / 2 < 2.5) || !k.clearInFront(f, a - 0.15, a + 0.15, 1.8, 2.5, 0.3)) continue;
        light(sconce(k, f.axis === 'x' ? 'z' : 'x', f.c, a, 1.95, f.dir));
      }
    }
    for (const x of BOOTH_X) light(sconce(k, 'x', 8.92, x, 1.95, -1, { arms: 2, span: 0.2 }));   // (over each booth divider, a light either side)
  }

  // ================================================================ lighting: chandeliers, wall sconces
  const chandelier = (x, z) => {
    const L = chandelierFit(k, x, z, H - 0.8, ceil.at(x, z)), g = L.pop();      // (from a beam's soffit where one runs over it)
    for (const [lx, ly, lz] of L) k.lamp(lx, ly, lz, 0xffe6a8, 0.035);
    k.lamp(g[0], g[1], g[2], 0xffe6a8, 0.085, false); k.halo(g[0], g[1], g[2], 1.6, 0xffe6a8);      // (the globe: the old big glow round it)
  };
  [[-3.5, -3.5], [3.5, -3.5], [0, 0.6], [-6.5, 2.6], [6.5, 2.6], [-3, 4.0], [3, 4.0]].forEach(([x, z]) => { chandelier(x, z); k.bakeLamps.push([x, H - 0.9, z, 1.3, 6.5]); hung.push([x, z]); });

  // ================================================================ windows, candlelight, the coffered ceiling
  // box sash windows on the street (restfit sashWindow; the street a picture behind them), velvet curtains on a pole
  for (const [i, x] of [-9, -6].entries()) {
    const view = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), new THREE.MeshBasicMaterial({ map: streetViewTex(i + 6), color: 0xdddddd }));
    view.position.set(x, 2.05, 8.92 - 0.006); view.rotation.y = Math.PI; scene.add(view);
    for (const [w, h, gx, gy, gz, ry] of sashWindow(k, 'x', 8.92, x, 2.05, 1.2, 1.0, -1)) pane(w, h, gx, gy, gz, ry);
    curtain(k, 'x', 8.92, x - 0.6, x + 0.6, -1, 0x7a1020, { top: 2.74, bottom: 1.32, ty: 1.78 });
    k.halo(x, 2.05, 8.92 - 0.2, 1.32, 0x9ab8ff);
  }
  cofferedCeiling(k, ceil, hung);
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
    start: { x: DATE_TABLE.x, z: DATE_TABLE.z + 1.22, yaw: 0 },      // (just clear of the back of his chair)
    board: { x: -3.0, y: 1.38, z: 8.86, ry: Math.PI },
    startFood: ['burger', 'pizza', 'doughnut', 'burger', 'pizza', 'doughnut', 'burger', 'pizza', 'doughnut', 'burger', 'pizza', 'doughnut', 'doughnut', 'doughnut', 'can', 'burger'],
    spotCount: 24,
  });
}

const GOLD_HEX = '#d4af37';

// the ceiling: warm plaster (one plane, a faint trowelled texture), lit from within a touch so it reads warm, not black;
// the coffers, beams and rosettes are modelled (restfit cofferedCeiling)
function restCeiling(scene) {
  const t = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#efe0b8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const x = (i * 53) % w, y = (i * 37 + (i % 7) * 11) % h; g.fillStyle = i % 2 ? 'rgba(255,250,230,0.10)' : 'rgba(150,120,70,0.06)'; g.beginPath(); g.ellipse(x, y, 10 + (i % 5) * 3, 5 + (i % 3) * 2, i, 0, 7); g.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(24 / 1.5, 18 / 1.5);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), new THREE.MeshLambertMaterial({ map: t, emissive: 0x6a5030, emissiveMap: t }));
  m.rotation.x = Math.PI / 2; m.position.set(0, H, 0); scene.add(m);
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
