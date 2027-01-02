// LA GRANDE PORTION: the fancy restaurant for Date Night with Chloe (design doc
// F-C2). Same 24m x 18m, split into rooms and corners so it feels like a real
// restaurant rather than one big hall:
//   the foyer (marble floor, the maître d' lectern with the booking ledger, a sign
//     stand, velvet ropes, cloakroom, waiting bench)
//   the main dining room (candlelit round tables on a claret carpet, low planter
//     screens, the date table in the middle, a grand piano and a lobster tank)
//   the wine bar (the customers' counter, the staff's underbar and aisle, the back
//     bar of fridges, coffee machine, spirits and racked wine) and the lounge
//     (armchairs, the music cabinet), the waiter's station in the alcove behind
//   the private dining room behind glass (one long table: "RONNIE'S BIRTHDAY")
//   red velvet booths along the back
//   the kitchen behind the pass, laid out as one works (restfit2.js): dry store and
//     fridges, cold prep, the hot line under its canopy, the wash-up by the doors,
//     a hand-wash basin, the fire point and the fire exit
//   and the signs, each made and fixed like the real thing (restsign.js).
// The AAA pass: docs/maps/restaurant_overhaul.md.
import * as THREE from './three.js';
import { mergeGeometries } from './three.js';
import { Kit, canvasTex } from './kit.js';
import { clothTable, place, candle, roseVase, planter, dessertTrolley, grandPiano, lobsterTank, chandelier as chandelierFit, banquette, boothDivider, pass, passPlate, swingDoor, glassScreen, pendant, cake, clubChair, pedestalTable, lectern, stanchion, rope, waitingBench, cloakroom, ghost, wallDress, sconce, giltFrame, CANVAS_OUT, sashWindow, cofferPlan, cofferedCeiling, keepOut, RC } from './restfit.js';
import { parquetTex, marbleTex, quarryTex, whiteTileTex, ceilTileTex, claretTex, steelUnit, kitPot, hotLine, wireShelf, uprightFridge, washUp, handBasin, fireDoor, firePoint, wallClock, bar2, backBar, espresso, till, waiterStation, barMat, entranceDoors, looDoor, wineBottle, breadBasket, billFolder } from './restfit2.js';
import { sign as signAt, wallSign, signStand, ledger, tentCard } from './restsign.js';
import { roomLight, roomAhead } from './roomlight.js';
import { cabinet, architrave, curtain, put } from './gardenfit.js';
import { sp, bev, turned, cushion, WOOD, METAL, PAINT, GLAZE, FABRIC, STONE } from './surface.js';
import { late, breath } from '../breath.js';

export const DATE_TABLE = { x: 0, z: 0.6 };
// the other diners' round tables; 4 chairs each, chair i at angle i/4*2PI + 0.4, about 0.85 out
export const DINER_TABLES = [[-3.5, -4.3], [3.5, -4.3], [-8.0, 1.2], [-4.0, 1.0], [4.0, 1.0], [-8.5, 4.2], [-3.0, 4.4], [3.0, 4.4], [-1.5, -1.0]];
// where each of those tables is in its evening (the same order): the places laid (Date Night's diners sit at those),
// how much wine is left in each glass, and what else is on it ([what, by place, turned, out]). A table for two or three
// has the other places cleared (the bread and a bottle where they were); one that's finished has its napkins down, the
// knives and forks together and the bill in its folder
const MEALS = [
  { laid: [0, 1, 2, 3] },
  { laid: [0, 2], wine: [0.75, 0, 0.5], on: [['bottle', 1, -0.3, 0.28], ['bread', 3, 0, 0.3]] },
  { laid: [0, 1, 2, 3], wine: [0, 0.6, 0, 0.35] },
  { laid: [0, 1, 2], wine: [0.5, 0.85, 0.3], on: [['bread', 3, 0, 0.3]] },
  { laid: [0, 2], done: true, wine: [0.1, 0, 0.04], on: [['bill', 1, 0, 0.3], ['bottle', 3, 0.25, 0.27]] },
  { laid: [0, 1, 2, 3] },
  { laid: [0, 2], wine: [0.4, 0, 0.9], on: [['bottle', 1, -0.3, 0.28], ['bread', 3, 0, 0.3]] },
  { laid: [0, 1, 2, 3], wine: [0.6, 0.6, 0, 0] },
  { laid: [0, 1, 2, 3], wine: [0.5, 0, 0.7, 0] },
];
// the chairs, each a little off true (more where they've been sat in, pushed back where they've finished): the same
// every time. DINER_SEATS: the seats at the laid places, for modes.js
const blob = (r, s) => { const sh = new THREE.Shape(); for (let i = 0; i <= 18; i++) { const t = i / 18 * Math.PI * 2, q = r * (1 + 0.22 * Math.sin(t * 3 + s) + 0.12 * Math.sin(t * 5 + s * 2)); i ? sh.lineTo(Math.cos(t) * q * 1.3, Math.sin(t) * q) : sh.moveTo(Math.cos(t) * q * 1.3, Math.sin(t) * q); } return new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2); };
const jit = (t, i) => { const v = Math.sin(t * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
const DINER_CHAIRS = DINER_TABLES.map(([x, z], t) => [0, 1, 2, 3].map(i => {
  const m = MEALS[t], used = m.laid.includes(i), done = used && m.done, a = i / 4 * Math.PI * 2 + 0.4 + (jit(t, i) - 0.5) * (used ? 0.1 : 0.03), r = 0.85 + (done ? 0.1 : 0) + jit(t, i + 4) * (used ? 0.04 : 0.01);
  return { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, ry: a + (jit(t, i + 8) - 0.5) * (done ? 0.5 : used ? 0.12 : 0.03) };
}));
export const DINER_SEATS = DINER_CHAIRS.map((cs, t) => MEALS[t].laid.map(i => ({ x: cs[i].x, z: cs[i].z, yaw: cs[i].ry + Math.PI })));

const H = 3.4;
const BOOTH_X = [-10.5, -7.5, -4.5, -1.5, 1.5, 4.5];      // (the booth dividers along the back wall)

export async function buildRestaurant(scene) {
  const k = new Kit(scene, { x0: -12, x1: 12, z0: -9, z1: 9, y1: H });
  k.bakeIn = () => true; k.bakeSpec = true;      // (baked falloff from the chandeliers, sconces and candles: it's all indoors)
  if (!window.__rlPlain) roomAhead('restaurant'); k.bakeLamps = [];
  const RED = 0x8a2a30, GOLD = 0xd4af37, CLOTH = 0xf5f0e8, CHAIR = 0x5a1a1e, VELVET = 0x9a1c2c, DARK = 0x4a2412, GLASS = 0xbfe3f0;
  const R = (x0, z0, x1, z1, h, y, color, opts) => k.box(Math.abs(x1 - x0), h, Math.abs(z1 - z0), (x0 + x1) / 2, y ?? h / 2, (z0 + z1) / 2, color, opts);
  const T2 = 0.08;
  const wallX = (x, z0, z1, h = H, c = RED) => R(x - T2, z0 - T2, x + T2, z1 + T2, h, h / 2, c, { collide: true, block: true });
  const wallZ = (z, x0, x1, h = H, c = RED) => R(x0 - T2, z - T2, x1 + T2, z + T2, h, h / 2, c, { collide: true, block: true });
  const glass = [], pane = (w, h, x, y, z, ry) => glass.push(new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z));      // (every see-through pane: one sheet, one draw)
  // a sign on a wall (restsign.js: made and fixed like the real thing); marks keeps the wall lights clear of it
  const marks = [], ws = (text, axis, dir, c, a, y, o, out) => { const r = wallSign(k, text, axis, dir, c, a, y, o, out); marks.push({ x: r.face[0], y, z: r.face[2], w: r.ow + 0.1, h: r.oh + 0.1 }); return r; };
  const spawn = (x, y, z) => k.spawns.push(new THREE.Vector3(x, y, z));

  // ================================================================ shell
  // floors: oak parquet laid herringbone everywhere, the dining room's claret carpet (a brass edge), the foyer's marble,
  // the kitchen's quarry tiles
  const shine = (m, v) => { m.material.userData.rlShine = v; };      // (how polished each is: roomlight.js. Wool isn't)
  shine(k.floor(-12, -9, 12, 9, parquetTex(), 0.002, 0.792), 0.9);
  if (late()) await breath(); shine(k.floor(-6, -5.2, 6, 5.0, claretTex(), 0.003, 0.9), 0);
  shine(k.floor(6.5, 5.2, 12, 9, marbleTex(), 0.004, 0.8), 1.25);
  if (late()) await breath(); shine(k.floor(-12, -9, 6.2, -6.2, quarryTex(), 0.003, 0.6), 0.7);
  { const P = put(k, 0, 0, 0); for (const zz of [-5.2, 5.0]) P(bev(12.04, 0.01, 0.035, 0.003), RC.BRASS, METAL, 0, 0.007, zz, [0, 0, 0], { gloss: 0.8 }); for (const xx of [-6, 6]) P(bev(0.035, 0.01, 10.2, 0.003), RC.BRASS, METAL, xx, 0.007, -0.1, [0, 0, 0], { gloss: 0.8 }); }
  if (late()) await breath(); restCeiling(scene);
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
  if (late()) await breath(); painting('z', -11.92, 6.5, 1, 1.4, 1.0, paintTex(0)); painting('z', -11.92, -3.0, 1, 1.2, 0.9, paintTex(1)); painting('x', 8.92, 0, -1, 1.8, 1.1, paintTex(2), true);

  // ================================================================ the pass and the kitchen (north)
  if (late()) await breath(); wallZ(-6.2, -12, -2.0); wallZ(-6.2, 2.0, 4.3); R(4.38, -6.3, 6.12, -6.1, H - 2.2, 2.2 + (H - 2.2) / 2, RED);   // pass opening at x -2..2, kitchen door at 4.3..6.2
  if (late()) await breath(); pass(k, -1.92, 1.92, -6.4, -6.0, 1.0, [-1.4, -0.5, 0.4, 1.3]);                             // the pass counter, its gantry and heat lamps
  R(-1.92, -6.3, 1.92, -6.1, H - 2.3, 2.3 + (H - 2.3) / 2, RED);                           // bulkhead over it
  if (late()) await breath(); for (const x of [-1.4, -0.5, 0.4, 1.3]) k.lamp(x, 1.76, -6.2, 0xff6a20, 0.07);
  for (let x = -1.6; x <= 1.6; x += 0.8) { passPlate(k, x, 1.0, -6.2); spawn(x, 1.1, -6.2); }
  // the restaurant's name in gilt on the bulkhead over the pass, the SERVICE panel hung under it (lit, both from the bulkhead)
  if (late()) await breath(); ws('La Grande Portion', 'z', 1, -6.1, 0, 2.86, { style: 'fascia', w: 3.2, h: 0.5 }, 0);
  if (late()) await breath(); signAt(k, 'SERVICE! (RONNIE: THAT DOES NOT MEAN YOU)', { style: 'lit', at: [0, 2.07, -6.24], ry: 0, w: 1.6, h: 0.24, top: 2.3 });
  if (late()) await breath(); wallX(6.2, -9, -6.2);
  // swing doors into the kitchen, propped open
  swingDoor(k, 4.36, -6.3, 1.2); swingDoor(k, 6.1, -6.3, Math.PI - 1.2);
  for (const [x, z, ry] of [[4.36, -6.3, 1.2], [6.1, -6.3, Math.PI - 1.2]]) for (let i = 0; i < 4; i++) {      // (each leaf stops you: four small footprints along it)
    const t = (i + 0.5) / 4 * 0.9, cx = x + Math.cos(ry) * t, cz = z - Math.sin(ry) * t; k.blockers.push({ x0: cx - 0.07, x1: cx + 0.07, z0: cz - 0.07, z1: cz + 0.07, y1: 2.0 }); }
  ws('KITCHEN: STAFF AND SMOKE ALARMS ONLY', 'z', 1, -6.1, 5.25, 2.62, { style: 'plaque', w: 0.9, h: 0.22 }, 0);
  if (late()) await breath(); kitchen(k, spawn);

  // ================================================================ private dining room (west, behind glass)
  if (late()) await breath(); wallZ(-0.2, -12, -6.2, H, RED);                                                        // its south wall
  R(-6.2, -6.12, -6.0, -1.5, 0.9, 0.45, RED, { block: true });                              // low wall...
  k.colliders.push({ min: new THREE.Vector3(-6.24, 0, -6.12), max: new THREE.Vector3(-5.96, 0.95, -1.5) },      // (food lands on its capping, glassScreen)
    { min: new THREE.Vector3(-6.13, 0.95, -6.12), max: new THREE.Vector3(-6.07, H, -1.6) });                    // (and bounces off the glass, not through it)
  { const gh = H - 0.9; pane(4.7, gh, -6.1, 0.9 + gh / 2, -3.85, Math.PI / 2);   // ...with glass above (see-through)
    if (late()) await breath(); glassScreen(k, -6.1, -6.12, -1.6, H, -1.525, -0.28); }                                    // its panelled dado, gilt glazing bars, the pilaster door post and the doorway's trim
  k.blockers.push({ x0: -6.2, x1: -6.0, z0: -1.6, z1: -1.45, y1: H });
  R(-6.15, -1.45, -6.05, -0.2, H - 2.3, 2.3 + (H - 2.3) / 2, RED);                        // over the doorway
  if (late()) await breath(); ws('PRIVATE DINING ROOM', 'x', 1, -6.05, -0.83, 2.62, { style: 'plaque', w: 0.95, h: 0.2 }, 0);   // (a brass plate on the header over its door)
  if (late()) await breath(); clothTable(k, -9.1, -3.2, 1.0, 3.8, { cloth: CLOTH, chairs: 4, chairColor: CHAIR, seat: VELVET, spots: 3, places: true });   // (a metre clear at each end: the squad walk round it to the far side's seats)
  if (late()) await breath(); k.chair(-9.1, -5.45, Math.PI, CHAIR, VELVET); place(k, -9.1, 0.763, -4.9, Math.PI);
  { const py = pendant(k, -9.0, -3.0, H - 1.05, ceil.at(-9.0, -3.0)); k.lamp(-9.0, py, -3.0, 0xffe6a8, 0.1, false); k.halo(-9.0, py, -3.0, 1.6, 0xffe6a8); hung.push([-9.0, -3.0]); }   // (from the boss where the beams cross)
  if (late()) await breath(); cabinet(k, { x: -11.7, z: -3.2, ry: -Math.PI / 2, w: 4.8, d: 0.4, h: 0.9, col: DARK, rows: [[0.18, 4, 'drawer'], [0, 4, 'door']], knobCol: GOLD }); ghost(k, -11.9, 0, -5.6, -11.5, 0.9, -0.8);   // sideboard
  spawn(-11.7, 1.0, -4.5); spawn(-11.7, 1.0, -2.0);
  // a three-tier birthday cake on the private table
  if (late()) await breath(); for (const [x, y, z] of cake(k, -9.1, 0.763, -2.2)) k.lamp(x, y, z, 0xffb84d, 0.012);
  for (const [r, y0, y1] of [[0.19, 0.763, 0.868], [0.155, 0.868, 0.988], [0.113, 0.988, 1.108], [0.07, 1.108, 1.218]]) k.colliders.push({ min: new THREE.Vector3(-9.1 - r, y0, -2.2 - r), max: new THREE.Vector3(-9.1 + r, y1, -2.2 + r) });   // (its stand and tiers: food lands on the cake)
  for (let i = k.spawns.length - 1; i >= 0; i--) if (Math.hypot(k.spawns[i].x + 9.1, k.spawns[i].z + 2.2) < 0.4) k.spawns.splice(i, 1);      // (no food spot in the cake)
  if (late()) await breath(); ws("RONNIE'S BIRTHDAY. GUESTS: RONNIE. CAKE PORTIONS: RONNIE.", 'z', -1, -0.28, -9.0, 2.0, { style: 'gilt', title: 'PRIVATE FUNCTION', w: 2.0, h: 0.72 });
  ws('ROMANTIC CANDLELIT DINNER. RONNIE ATE ONE OF THE CANDLES. IT WAS VANILLA.', 'x', 1, -11.92, -5.0, 1.75, { style: 'card', w: 0.95, h: 0.55 });

  // ================================================================ the wine bar (east): the customers' counter and its stools, the
  // staff's aisle, the back bar; the waiter's station in the alcove behind; the lounge and the music cabinet
  const BAR_GAP = -1.65;      // (the waiters' pick-up place: no stool, the taps, a sink under them; Date Night's bar raid stands here)
  if (late()) await breath(); { const b = bar2(k, 9.7, 10.35, -5.6, 1.6, 1.1, { gap: BAR_GAP });
    for (const [x, y, z] of b.spots) spawn(x, y, z); spawn(10.02, 1.18, BAR_GAP);
    if (late()) await breath(); for (const z of [-5.1, -4.4, -3.7, -3.0, -2.3, -1.0, -0.3, 0.4, 1.1]) k.stool(9.27, z, VELVET, GOLD);
    if (late()) await breath(); for (const [i, t] of b.taps.entries()) signAt(k, ['1664', "RONNIE'S RESERVE"][i], { style: 'badge', at: [t.x, t.y, t.z], ry: -Math.PI / 2, w: 0.05, h: 0.09, bg: ['#1f3d8f', '#5a0f18'][i], fg: i ? undefined : '#ffffff' });   // (the pump clips: Kronenbourg 1664, the French lager, and the house's own)
    if (late()) await breath(); const bb = backBar(k, 11.9155, -5.7, 1.7, { open: [2] }); for (const p of bb.panes) { if (late()) await breath(); pane(...p); }
    signAt(k, 'Le Bar', { style: 'fascia', at: [bb.board[0], bb.board[1], bb.board[2]], ry: -Math.PI / 2, w: bb.board[3] - 0.06, h: bb.board[4] - 0.06 });
    for (const [x, y, z] of bb.bulbs) k.lamp(x, y, z, 0xffd9a0, 0.02, false);
    espresso(k, 11.64, 0.92, -2.0, Math.PI / 2); till(k, 11.455, 0.92, -3.48, Math.PI / 2);
    signAt(k, 'LA MARZOCCO', { style: 'badge', at: [11.39, 1.275, -2.0], ry: -Math.PI / 2, w: 0.22, h: 0.04, bg: '#ecebe8', fg: '#b3191f' });   // (the maker's name over its groups)
    spawn(11.43, 1.0, -0.5); spawn(11.43, 1.0, 0.95); spawn(11.43, 1.0, -4.6);
    if (late()) await breath(); barMat(k, 10.42, 11.24, -5.45, -2.9); barMat(k, 10.42, 11.24, -1.2, 1.45);
    if (late()) await breath(); for (let z = -5; z <= 1; z += 2) { if (late()) await breath(); const py = pendant(k, 10.02, z, H - 1.15, ceil.at(10.02, z), 0.15, 0xd89a4a); k.lamp(10.02, py, z, 0xffb050, 0.05, false); k.halo(10.02, py, z, 1.1, 0xffb050); hung.push([10.02, z]); }
    if (late()) await breath(); for (const [x, y, z] of waiterStation(k, 8.2, -8.6405, Math.PI, 2.4)) spawn(x, y, z);
  }
  if (late()) await breath(); ws("RED, WHITE, AND WHATEVER RONNIE HASN'T FINISHED", 'x', -1, 11.92, -7.55, 1.75, { style: 'slate', title: 'WINE LIST', w: 1.0, h: 0.9 });
  if (late()) await breath(); ws('TIPS: 12.5% SERVICE. RONNIE: 12.5% OF THE KITCHEN.', 'z', 1, -8.92, 8.2, 1.85, { style: 'card', w: 0.85, h: 0.45 });
  // lounge: armchairs round low tables, half-screened by a planter
  const armchair = (x, z, ry) => { clubChair(k, x, z, ry, VELVET); k.blockers.push({ x0: x - 0.39, x1: x + 0.39, z0: z - 0.39, z1: z + 0.39, y1: 0.42 }); k.seats.push({ x: x - Math.sin(ry) * 0.06, z: z - Math.cos(ry) * 0.06, yaw: ry + Math.PI, h: 0.42 }); };
  for (const [x, z] of [[7.2, 2.6], [7.2, -4.2]]) { if (late()) await breath();
    pedestalTable(k, x, z, 0.4, 0.475);
    armchair(x - 0.9, z, -Math.PI / 2); armchair(x + 0.9, z, Math.PI / 2);
    spawn(x, 0.55, z);
  }
  if (late()) await breath(); musicCabinet(k);
  if (late()) await breath(); ws('PLEASE DO NOT EAT FROM OTHER TABLES (RONNIE)', 'x', -1, 11.92, 3.62, 1.88, { style: 'card', w: 1.1, h: 0.45 });

  // ================================================================ foyer (south-east), walled off from the dining room
  wallX(6.5, 5.2, 9, H, RED); wallZ(5.2, 6.5, 8.4, H, RED); wallZ(5.2, 10.6, 12, H, RED);   // archway at x 8.4..10.6
  R(8.4, 5.12, 10.6, 5.28, H - 2.4, 2.4 + (H - 2.4) / 2, RED); architrave(k, 'x', 5.2, 8.48, 10.52, 2.4, 0.16, GOLD);
  for (const [a, b] of [[8.405, 8.48], [10.52, 10.595]]) { ghost(k, a, 0, 5.096, b, 2.47, 5.12); ghost(k, a, 0, 5.28, b, 2.47, 5.304); }   // (the wall dressing stops at the architrave)
  ws('SALLE À MANGER', 'z', 1, 5.28, 9.5, 2.82, { style: 'gilt', w: 1.5, h: 0.3 }, 0);
  // maître d' lectern with the booking ledger open on it, a brass sign stand, velvet ropes, waiting bench, coats
  if (late()) await breath(); lectern(k, 9.5, 6.65, 0.6, 0.5, 0.85);
  ledger(k, 'THE BOOK\nTABLE 1: RONNIE (x4 SEATS).\nTABLE 2: RONNIE (OVERFLOW).', 9.5, 0.972 + 0.011 * Math.cos(0.35), 6.666 + 0.011 * Math.sin(0.35), 0.35);
  if (late()) await breath(); signStand(k, 'PLEASE WAIT TO BE SEATED. RONNIE: PLEASE WAIT OUTSIDE.', 10.45, 7.6, 0);
  // (the posts and ropes stop you; the gap's off to the podium's side, so you and the squad can get round it to the door)
  if (late()) await breath(); for (const x of [7.5, 8.2, 10.2, 11.0]) { stanchion(k, x, 6.0, 0.95); k.blockers.push({ x0: x - 0.05, x1: x + 0.05, z0: 5.95, z1: 6.05, y1: 0.99 }); }
  for (const [a, b] of [[7.5, 8.2], [10.2, 11.0]]) { rope(k, [a, 6.0], [b, 6.0], 0.85); k.blockers.push({ x0: a, x1: b, z0: 5.97, z1: 6.03, y1: 0.87 }); }
  waitingBench(k, 11.3, 11.92, 6.0, 8.6);
  if (late()) await breath(); cloakroom(k, 6.6, 7.2, 7.6, 8.8, 2.0, [0x222222, 0x5a3a22, 0x1d2b5a, 0x7a1f3d]);           // the cloakroom and the coats
  ws("DRESS CODE: SMART. RONNIE'S TROUSERS: STRAINED.", 'x', -1, 11.92, 7.3, 1.85, { style: 'card', w: 0.9, h: 0.42 });
  // the way in from the street: a pair of glazed mahogany doors under a fanlight (shut: the street's a picture behind the
  // glass, at its own scale, the far pavement a little under eye height)
  if (late()) await breath(); { const d = entranceDoors(k, 9.5, 8.92, 0, { fan: 0.52 });      // (its cornice meets the wall's)
    if (late()) await breath(); for (const [w, h, gx, gy, gz, ry] of d.panes) pane(w, h, gx, gy, gz, ry);
    const [vw, vh, vx, vy, vz, vry] = d.view, g = new THREE.PlaneGeometry(vw, vh), uv = g.attributes.uv, S = 0.42;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * vw * S * 0.75, (vy + (uv.getY(i) - 0.5) * vh - 1.15) * S + 0.22);
    const view = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: streetTex(3), color: 0xdddddd })); view.position.set(vx, vy, vz); view.rotation.y = vry; scene.add(view);
    marks.push({ x: 9.5, y: 1.6, z: 8.92, w: 2.5, h: 3.2 }); }
  ws("Starter: the bread basket (all of them)\nMain: whatever Ronnie isn't having\nDessert: the trolley (if it's still here)\nCheese: ask Ronnie where it went", 'z', -1, 8.92, 11.05, 1.36, { style: 'menu', title: 'Menu', w: 0.44, h: 0.56 });
  if (late()) await breath(); ws("\"THE PORTIONS ARE ENORMOUS. THE MAN AT THE NEXT TABLE STILL ASKED FOR MINE.\" A CRITIC", 'z', -1, 8.92, 7.95, 1.4, { style: 'card', w: 0.46, h: 0.42 });
  // the door to the toilets, by the cloakroom (where Chloe goes), its sign over it and a word for Ronnie beside it
  looDoor(k, 6.58, 6.25, -Math.PI / 2);
  ws('TOILETS', 'x', 1, 6.58, 6.25, 2.36, { style: 'plaque', picto: 'loo', w: 0.5, h: 0.16 });
  ws('NO FOOD BEYOND THIS POINT. YES, RONNIE, THAT INCLUDES THE BREAD ROLLS.', 'x', 1, 6.58, 7.12, 1.5, { style: 'card', w: 0.5, h: 0.42 });

  // ================================================================ booths along the back (south)
  const BOOTHS = BOOTH_X;
  if (late()) await breath(); banquette(k, -11.9, 6.42, 7.75, 8.9, BOOTHS);                                             // (the banquette and its dividers: one fitting)
  if (late()) await breath(); for (const x of BOOTHS) { if (late()) await breath(); boothDivider(k, x, 7.2, 8.88, 1.5); }
  for (const x of BOOTHS) { if (late()) await breath();
    const cx = Math.min(x + 1.5, (x + 0.06 + 6.42) / 2);   // (the last booth stops at the foyer wall)
    if (late()) await breath(); clothTable(k, cx, 7.15, 1.4, 0.75, { cloth: CLOTH, chairs: 0, spots: 1, places: [[cx - 0.3, 6.92, Math.PI], [cx + 0.3, 6.92, Math.PI]] });
    if (late()) await breath(); k.chair(cx - 0.3, 6.42, Math.PI, CHAIR, VELVET); k.chair(cx + 0.3, 6.42, Math.PI, CHAIR, VELVET);
    k.lamp(cx, candle(k, cx, 0.763, 7.38), 7.38, 0xffb84d, 0.03);
    const rsv = { [-7.5]: 'RESERVED', [1.5]: "RESERVED: RONNIE'S SECOND DINNER" }[x];
    if (rsv) tentCard(k, rsv, cx + 0.5, 0.763, 7.3, 0, rsv.length > 10 ? { w: 0.17, h: 0.085 } : {});
  }
  if (late()) await breath(); ws('ALL YOU CAN EAT: SUSPENDED (SEE RONNIE)', 'z', -1, 8.92, -3.0, 2.15, { style: 'gilt', w: 1.5, h: 0.42 });
  if (late()) await breath(); ws("RONNIE'S TASTING MENU: 12 TASTES OF EACH COURSE.", 'z', -1, 8.92, 3.0, 2.12, { style: 'card', title: 'TASTING MENU: 12 COURSES', w: 1.3, h: 0.62 });

  // ================================================================ main dining room
  // low planter screens break the room into smaller areas (gaps to walk through)
  if (late()) await breath(); planter(k, -5.97, -1.9, -4.2, -1.5); planter(k, -2.6, -2.9, -1.2, -2.5); planter(k, 1.2, -2.9, 2.6, -2.5); planter(k, 4.2, -1.9, 6.0, -1.5);
  if (late()) await breath(); planter(k, -6.0, 3.3, -4.4, 3.7); planter(k, 4.4, 3.3, 6.0, 3.7);
  // the date table (round, for two) with a rose and two candles
  if (late()) await breath(); clothTable(k, DATE_TABLE.x, DATE_TABLE.z, 1.0, 1.0, { round: true, cloth: CLOTH, chairs: 0, spots: 1, places: [[DATE_TABLE.x, DATE_TABLE.z - 0.33, Math.PI], [DATE_TABLE.x, DATE_TABLE.z + 0.33, 0, { bare: true }]] });   // (Ronnie's napkin: gone)
  k.chair(DATE_TABLE.x, DATE_TABLE.z - 0.75, Math.PI, CHAIR, VELVET);
  if (late()) await breath(); k.chair(DATE_TABLE.x, DATE_TABLE.z + 0.78, 0, CHAIR, VELVET);
  roseVase(k, DATE_TABLE.x - 0.2, 0.763, DATE_TABLE.z);
  // the other diners' tables, in little groups between the planters, each where it is in its evening (MEALS); a candle in
  // the middle. The food comes on the plate nearest the date table (its napkin's on someone's lap)
  k.lamp(DATE_TABLE.x + 0.18, candle(k, DATE_TABLE.x + 0.18, 0.763, DATE_TABLE.z - 0.15), DATE_TABLE.z - 0.15, 0xffb84d, 0.03);
  for (const [t, [x, z]] of DINER_TABLES.entries()) { if (late()) await breath();
    const m = MEALS[t], A = [0, 1, 2, 3].map(i => i / 4 * Math.PI * 2 + 0.4), at = (a, r) => [x + Math.sin(a) * r, z + Math.cos(a) * r];
    const far = (i) => { const [px, pz] = at(A[i], 0.36); return Math.hypot(px - DATE_TABLE.x, pz - DATE_TABLE.z); }, food = m.done ? -1 : m.laid.reduce((b, i) => b < 0 || far(i) < far(b) ? i : b, -1);
    if (late()) await breath(); clothTable(k, x, z, 1.1, 1.1, { round: true, cloth: CLOTH, chairs: 0, spots: 0, places: m.laid.map(i => [...at(A[i], 0.36), A[i], { bare: i === food, wine: (m.wine || [])[i] || 0, done: !!m.done }]) });
    if (late()) await breath(); for (const c of DINER_CHAIRS[t]) { if (late()) await breath(); k.chair(c.x, c.z, c.ry, CHAIR); }
    k.lamp(x, candle(k, x, 0.763, z), z, 0xffb84d, 0.03);
    for (const [what, i, da, r] of m.on || []) { const [px, pz] = at(A[i] + da, r);
      if (what === 'bottle') wineBottle(k, px, 0.763, pz, A[i] * 3); else if (what === 'bread') breadBasket(k, px, 0.763, pz, A[i] + 0.5); else billFolder(k, px, 0.763, pz, A[i] + 0.2); }
    if (m.done) {      // (finished: a smear of the jus and a few crumbs left on each plate, a drop of red on the cloth by a glass)
      for (const i of m.laid) { const P = put(k, ...at(A[i], 0.36), A[i], 0.763 + 0.012);
        P(blob(0.025, i + 1), 0x4a1e0e, PAINT, -0.012, 0, 0.008, [0, 0.7 * i, 0], { gloss: 0.55 });
        for (let c = 0; c < 5; c++) P(new THREE.SphereGeometry(0.0035 + 0.0012 * (c % 3), 6, 3).scale(1.3, 0.55, 1), 0xc08a4a, PAINT, 0.045 * Math.cos(c * 2.3 + i), 0.001, 0.045 * Math.sin(c * 2.3 + i) - 0.01, [0, c, 0], { gloss: 0.2 }); }
      const [sx, sz] = at(A[0] + 0.85, 0.25); k.parts.push(sp(blob(0.028, 5), 0xd29aa2, FABRIC, [sx, 0.764, sz], [0, A[0], 0], { gloss: 0.1 }));
    }
    if (food >= 0) { const [px, pz] = at(A[food], 0.36); spawn(px, 0.84, pz); k.colliders.push({ min: new THREE.Vector3(px - 0.085, 0.76, pz - 0.085), max: new THREE.Vector3(px + 0.085, 0.774, pz + 0.085) }); }      // (the plate's well)
    else { const [px, pz] = at(A[3] - 0.3, 0.3); spawn(px, 0.84, pz); }      // (finished: on the cloth where a place was cleared)
  }
  // tonight's special, chalked on a slate on the kitchen wall; the chef's warning by the pass
  if (late()) await breath(); ws("EVERYTHING (RONNIE'S TABLE)", 'z', 1, -6.12, -4.0, 1.75, { style: 'slate', title: "TONIGHT'S SPECIAL", w: 1.3, h: 0.95 });
  if (late()) await breath(); ws("CHEF'S RECOMMENDATION: DON'T LET RONNIE NEAR THE PASS", 'z', 1, -6.12, 3.15, 1.72, { style: 'card', w: 0.75, h: 0.5 });
  // dessert trolley (Date Night: grab from it while Chloe isn't looking)
  if (late()) await breath(); dessertTrolley(k, 2.75, -2.15, 4.15, -1.45, 0.85);
  for (const dx of [-0.45, 0, 0.45]) spawn(3.45 + dx, 0.95, -1.8);
  if (late()) await breath(); signAt(k, 'DESSERT TROLLEY (NOT FOR RONNIE)', { style: 'gilt', at: [3.45, 0.55, -1.4525], ry: 0, w: 1.2, h: 0.27, bare: true, lz: 0.0012 });
  // grand piano in the corner (with a pianist's empty stool)
  if (late()) await breath(); grandPiano(k, -9.95, 2.05); k.stool(-9.95, 1.5, 0x111111, 0x333333, 0.5);      // (keyboard toward the room; the table by the piano a little way off)
  if (late()) await breath(); ws('THE PIANIST QUIT AFTER RONNIE REQUESTED "THE CHEESEBURGER SONG" 40 TIMES', 'x', 1, -11.92, 2.9, 1.95, { style: 'plaque', w: 0.72, h: 0.32 });
  // lobster tank (glowing)
  if (late()) await breath(); lobsterTank(k, 4.6, 5.8, 6.2, 6.15);                                                    // (cabinet, the tank on it, the hood; the lobsters printed on its back)
  if (late()) await breath(); k.label('lobsters', 1.5, 0.7, [5.4, 1.1, 6.118], [0, Math.PI, 0], { tex: tankTex(), glow: true });
  pane(1.55, 0.64, 5.4, 1.07, 5.812, 0); for (const x of [4.612, 6.188]) pane(0.3, 0.64, x, 1.07, 5.975, Math.PI / 2);
  ws('LOBSTERS: RONNIE HAS NAMED ALL OF THEM. AND EATEN TWO.', 'z', -1, 5.79, 5.4, 1.6, { style: 'plaque', w: 1.1, h: 0.2 }, 0);

  // ================================================================ wall dressing (restfit wallDress: skirting, fielded wainscot, a
  // gilt dado rail, damask paper, a picture rail, a dentilled cornice) on every wall that looks into the front of house
  // (not the kitchen's: those are tiled), and a brass sconce every few metres (its glow baked into the wall round it);
  // the back wall over the booths has its own lights, one on each divider
  { const upper = damaskTex(), inKitchen = (x, z) => z < -6.2 && x < 6.2;
    for (const [x, z] of [[-9, 8.86], [-6, 8.86]]) marks.push({ x, y: 2.0, z, w: 1.6, h: 1.4 });   // (the windows)
    marks.push({ x: 11.9, y: 2.0, z: -2.0, w: 7.6, h: 2.4 });                                    // (the back bar)
    // (only what reaches the cornice splits a wall into faces: the dressing runs on round and over everything else, a
    // door, the cloakroom, a booth divider, the back bar, and the paper and the cornice carry on above it)
    const all = k.boxRec; k.boxRec = all.filter(o => o.max[1] > H - 0.3);
    const faces = k.wallFaces({ colors: new Set([RED]), minH: H - 0.05, skip: (f) => { const m = (f.a0 + f.a1) / 2, px = f.axis === 'x' ? f.c + f.dir * 0.25 : m, pz = f.axis === 'x' ? m : f.c + f.dir * 0.25; return !(px > -12 && px < 12 && pz > -9 && pz < 9) || inKitchen(px, pz); } });
    k.boxRec = all;
    const light = (bulbs) => { for (const [sx, sy, sz] of bulbs) { k.lamp(sx, sy, sz, 0xffc880, 0.035); k.bakeLamps.push([sx, sy + 0.18, sz, 0.75, 2.4], [sx, sy - 0.62, sz, 0.35, 1.6]); k.pool(sx, 0.01, sz, 1.1, 0x6a3818); } };
    for (const f of faces) { if (late()) await breath();
      wallDress(k, f, H, upper);
      if (f.a1 - f.a0 < 1.2 || (f.axis === 'z' && f.c > 8.8 && f.a0 < 6.4)) continue;
      const n2 = Math.max(1, Math.floor((f.a1 - f.a0) / 2.8));
      for (let i = 0; i < n2; i++) { if (late()) await breath();
        const a = f.a0 + (f.a1 - f.a0) * (i + 0.5) / n2, x = f.axis === 'x' ? f.c : a, z = f.axis === 'x' ? a : f.c;
        if (marks.some(m => Math.hypot(m.x - x, m.z - z) < m.w / 2 + 0.35 && m.y + m.h / 2 > 1.7 && m.y - m.h / 2 < 2.5) || !k.clearInFront(f, a - 0.15, a + 0.15, 1.8, 2.5, 0.3)) continue;
        light(sconce(k, f.axis === 'x' ? 'z' : 'x', f.c, a, 1.95, f.dir));
      }
    }
    if (late()) await breath(); for (const x of BOOTH_X) { if (late()) await breath(); light(sconce(k, 'x', 8.92, x, 1.95, -1, { arms: 2, span: 0.2 })); }   // (over each booth divider, a light either side)
    for (const x of [7.95, 11.05]) light(sconce(k, 'x', 8.92, x, 1.95, -1));                  // (either side of the way in)
  }

  // ================================================================ lighting: chandeliers, wall sconces
  const chandelier = (x, z) => {
    const L = chandelierFit(k, x, z, H - 0.8, ceil.at(x, z)), g = L.pop();      // (from a beam's soffit where one runs over it)
    for (const [lx, ly, lz] of L) k.lamp(lx, ly, lz, 0xffe6a8, 0.035);
    k.lamp(g[0], g[1], g[2], 0xffe6a8, 0.085, false); k.halo(g[0], g[1], g[2], 1.6, 0xffe6a8);      // (the globe: the old big glow round it)
  };
  if (late()) await breath(); [[-3.5, -3.5], [3.5, -3.5], [0, 0.6], [-6.5, 2.6], [6.5, 2.6], [-3, 4.0], [3, 4.0]].forEach(([x, z]) => { chandelier(x, z); k.bakeLamps.push([x, H - 0.9, z, 1.3, 6.5]); hung.push([x, z]); });

  // ================================================================ windows, candlelight, the coffered ceiling
  // box sash windows on the street (restfit sashWindow; the street a picture behind them), velvet curtains on a pole
  for (const [i, x] of [-9, -6].entries()) { if (late()) await breath();
    const view = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), new THREE.MeshBasicMaterial({ map: streetTex(i + 6), color: 0xdddddd }));
    { const uv = view.geometry.attributes.uv; if (uv) for (let j = 0; j < uv.count; j++) uv.setXY(j, 0.5 + (uv.getX(j) - 0.5) * 0.765, 0.08 + uv.getY(j) * 0.85); }      // (a bit nearer)
    view.position.set(x, 2.05, 8.92 - 0.006); view.rotation.y = Math.PI; scene.add(view);
    for (const [w, h, gx, gy, gz, ry] of sashWindow(k, 'x', 8.92, x, 2.05, 1.2, 1.0, -1)) pane(w, h, gx, gy, gz, ry);
    if (late()) await breath(); curtain(k, 'x', 8.92, x - 0.6, x + 0.6, -1, 0x7a1020, { top: 2.74, bottom: 1.32, ty: 1.78 });
  }
  if (late()) await breath(); cofferedCeiling(k, ceil, hung);
  // candlelight: a warm pool on every table, chandelier light on the carpet, two real warm lights
  if (late()) await breath(); for (const [x, z] of [[DATE_TABLE.x, DATE_TABLE.z], ...DINER_TABLES]) k.pool(x, 0.77, z, 1.2, 0xffb060);
  for (let x = -10.5; x < 6; x += 3.0) k.pool(x + 1.5, 0.77, 7.15, 1.0, 0xffb060);
  for (const [x, z] of [[-3.5, -3.5], [3.5, -3.5], [0, 0.6], [-6.5, 2.6], [6.5, 2.6], [-3, 4.0], [3, 4.0]]) k.pool(x, 0, z, 3.4, 0xffd090);
  // pools no wider than what they lie on: a round pool wider than its table or counter hangs in the air past it and lights
  // anyone there up to its height (a seated diner's lap, the legs of anyone at the bar), so the long private table gets a
  // row of them and the bar a pool on its top under each pendant; the light past them goes on the floor
  for (let i = 0; i < 12; i++) k.pool(-9.1, 0.77, -3.2 + (i - 5.5) * 0.25, 1.0, 0x99865f);
  k.pool(-9.1, 0, -3.2, 3.4, 0x806a48);
  for (const z of [-5, -3, -1, 1]) {
    for (const [dz, c] of [[0, 0xffb050], [-0.25, 0xb27b38], [0.25, 0xb27b38]]) k.pool(9.95, 1.1, z + dz, 0.52, c);
    k.pool(10.9, 0.016, z, 1.8, 0x8a5020); k.pool(9.05, 0, z, 2.0, 0x8a5020);      // (behind it on the staff's mats; in front)
  }
  k.light(0, 2.4, 0.6, 0xffc070, 5, 8, 0.25); k.light(9.5, 2.2, -2, 0xffa050, 4, 6); k.light(-9.1, 2.2, -3.2, 0xffd090, 3, 5); k.light(-2.0, 2.8, -7.4, 0xf0f4ff, 3, 8);
  { const gm = new THREE.Mesh(mergeGeometries(glass, false), new THREE.MeshLambertMaterial({ color: GLASS, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })); gm.material.userData.rlKind = 'glass'; gm.renderOrder = 2; scene.add(gm); }
  const room = await k.finish({
    name: 'La Grande Portion',
    sky: 0xffd9b0, ground: 0x6a3a28, hemiI: 1.45, sun: 0xffc890, sunI: 0.5, sunPos: [2, 10, 4], ambient: 0.48,
    start: { x: DATE_TABLE.x, z: DATE_TABLE.z + 1.22, yaw: 0 },      // (just clear of the back of his chair)
    board: { x: -3.0, y: 1.38, z: 8.86, ry: Math.PI },
    startFood: ['burger', 'pizza', 'doughnut', 'burger', 'pizza', 'doughnut', 'burger', 'pizza', 'doughnut', 'burger', 'pizza', 'doughnut', 'doughnut', 'doughnut', 'can', 'burger'],
    spotCount: 24,
  });
  room.signBoards = k.signBoards || [];      // (tests/restsigns.test.mjs: every sign, how its words fit, where it is)
  room.foodKeepOut = k.keepOut || [];      // (the glasses, candles, bottles and cards on the tables: no extra food spots in them)
  await roomLight(scene, room, 'restaurant');      // (varnish, glass, brass and dark corners: roomlight.js)
  return room;
}

// ---------------------------------------------------------------------------------------------------- the kitchen
// x -12..6.2, z -9..-6.2, laid out as a kitchen works (restfit2.js): along the back wall the dry store, the fridges,
// cold prep, the hot line under its canopy and the wash-up by the doors; along the front wall the pastry bench, the
// prep bench, the hand-wash basin, the chef's bench behind the pass, the fire point by the doors; the fire exit at the
// west end. White tiles to door height, white paint over them, a tiled ceiling, LED panels
function kitchen(k, spawn) {
  const TILE = whiteTileTex(), N = -8.92, S = -6.28, Wx = -11.92, Ex = 6.12, t = 0.008, TOP = 2.05;
  const clad = (axis, c, dir, a0, a1, y0 = 0, y1 = TOP) => {      // (axis: the face's normal; tiles to y1, paint above, a quarry-tile skirting)
    const L = a1 - a0, m = (a0 + a1) / 2, cc = c + dir * t / 2;
    if (y1 > y0) { if (axis === 'x') k.texBox(t, y1 - y0, L, cc, (y0 + y1) / 2, m, TILE, { tile: 0.6 }); else k.texBox(L, y1 - y0, t, m, (y0 + y1) / 2, cc, TILE, { tile: 0.6 }); }
    const ph = H - Math.max(y1, y0), py = Math.max(y1, y0) + ph / 2, pc = c + dir * 0.003;
    if (axis === 'x') k.box(0.006, ph, L, pc, py, m, 0xeeece6); else k.box(L, ph, 0.006, m, py, pc, 0xeeece6);
    const P = put(k, 0, 0, 0);
    if (y1 > y0) { if (axis === 'x') { P(bev(0.012, 0.016, L, 0.004), 0xc8ccd2, METAL, c + dir * 0.012, y1, m, [0, 0, 0], { gloss: 0.8 }); if (y0 < 0.01) P(bev(0.014, 0.1, L, 0.004), 0x8a3a22, GLAZE, c + dir * 0.013, 0.05, m, [0, 0, 0], { gloss: 0.5 }); }
      else { P(bev(L, 0.016, 0.012, 0.004), 0xc8ccd2, METAL, m, y1, c + dir * 0.012, [0, 0, 0], { gloss: 0.8 }); if (y0 < 0.01) P(bev(L, 0.1, 0.014, 0.004), 0x8a3a22, GLAZE, m, 0.05, c + dir * 0.013, [0, 0, 0], { gloss: 0.5 }); } }
  };
  clad('z', N, 1, Wx, Ex); clad('x', Wx, 1, N, S); clad('x', Ex, -1, N, S);
  clad('z', S, -1, Wx, -1.92); clad('z', S, -1, 1.92, 4.38);
  clad('z', -6.3, -1, -1.92, 1.92, 2.3, 2.3); clad('z', -6.3, -1, 4.38, 6.12, 2.2, 2.2);      // (the pass's bulkhead and the door's header: paint)
  const zN = N + t, zS = S - t;
  // the back wall: dry store, the fridges, cold prep, the hot line, the wash-up
  wireShelf(k, -11.25, zN + 0.225, Math.PI, 1.2, 0.45, 1.85, 5, 1); wireShelf(k, -10.0, zN + 0.225, Math.PI, 1.2, 0.45, 1.85, 5, 2);
  uprightFridge(k, -8.6, zN + 0.4, Math.PI, 1.3, 0.8, 2.0, 2);
  steelUnit(k, { x: -6.6, z: zN + 0.35, ry: Math.PI, w: 2.4, d: 0.7, h: 0.9, fronts: [[0.8, 'fridge'], [0.8, 'fridge'], [0.8, 'drawers']] });
  for (let i = 0; i < 6; i++) kitPot(k, 'gn', -7.55 + i * 0.19, 0.9, zN + 0.14);      // (the salad well: lidded pans let into its top)
  kitPot(k, 'bowl', -5.9, 0.9, zN + 0.42); { const P = put(k, -6.9, zN + 0.45, 0.1, 0.9); P(bev(0.45, 0.02, 0.3, 0.006), 0x2e7d32, PAINT, 0, 0.01, 0, [0, 0, 0], { gloss: 0.3 }); }
  spawn(-7.3, 0.98, zN + 0.45); spawn(-6.3, 0.98, zN + 0.48);
  const hl = hotLine(k, -5.2, 1.6, zN, 0.8, 0.92);
  for (const [x, y, z] of hl.spots) spawn(x, y, z);
  for (const [x, y, z] of hl.lights) { k.lamp(x, y, z, 0xffffff, 0.045, false); k.bakeLamps.push([x, y - 0.3, z + 0.3, 0.9, 3.0]); }
  washUp(k, 2.2, 6.0, zN);
  // the front wall (the kitchen's side of the pass wall): pastry, prep, the basin, the chef's bench, the fire point
  steelUnit(k, { x: -10.81, z: zS - 0.325, ry: 0, w: 2.2, d: 0.65, h: 0.9, fronts: [[0.7, 'drawers'], [0.8, 'open'], [0.7, 'door']], top: 'marble', upstand: false });
  { const P = put(k, -11.45, zS - 0.33, 0, 0.9);      // a stand mixer, a flour tub, a rolling pin
    P(bev(0.2, 0.06, 0.3, 0.02), 0xe8e4dc, PAINT, 0, 0.03, 0, [0, 0, 0], { gloss: 0.6 }); P(bev(0.08, 0.3, 0.1, 0.03), 0xe8e4dc, PAINT, 0, 0.2, 0.1, [0, 0, 0], { gloss: 0.6 });
    P(bev(0.12, 0.12, 0.34, 0.05), 0xe8e4dc, PAINT, 0, 0.36, -0.02, [0, 0, 0], { gloss: 0.6 }); P(turned([[0, 0], [0.05, 0], [0.1, 0.05], [0.11, 0.14], [0, 0.14]], 18), 0xc8ccd2, METAL, 0, 0.06, -0.08, [0, 0, 0], { gloss: 0.85 });
    P(turned([[0, 0], [0.12, 0], [0.12, 0.26], [0.125, 0.27], [0, 0.27]], 18), 0xf2f2ee, PAINT, 0.42, 0, 0, [0, 0, 0], { gloss: 0.5 });
    P(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 12).rotateZ(Math.PI / 2), 0xd8b080, WOOD, 1.55, 0.03, 0.05, [0, 1.2, 0], { gloss: 0.4 }); }
  kitPot(k, 'tray', -10.35, 0.9, zS - 0.36); spawn(-10.5, 0.98, zS - 0.36); spawn(-10.15, 0.98, zS - 0.36);
  steelUnit(k, { x: -8.45, z: zS - 0.325, ry: 0, w: 2.1, d: 0.65, h: 0.9, fronts: [[2.1, 'open']] });
  { const P = put(k, -8.45, zS - 0.35, 0, 0.9);      // colour-coded boards, a knife block, a bowl
    for (const [lx, c] of [[-0.6, 0xc62828], [-0.15, 0x2e7d32], [0.3, 0x1565c0]]) P(bev(0.42, 0.018, 0.3, 0.006), c, PAINT, lx, 0.009, 0, [0, 0.06 * lx, 0], { gloss: 0.3 });
    P(bev(0.12, 0.2, 0.1, 0.01), RC.OAK, WOOD, 0.85, 0.1, 0.12, [-0.3, 0, 0], { gloss: 0.4 }); for (let i = 0; i < 4; i++) P(bev(0.016, 0.1, 0.022, 0.004), 0x1a1a1a, PAINT, 0.81 + i * 0.027, 0.22, 0.15, [-0.3, 0, 0], { gloss: 0.5 }); }
  spawn(-8.9, 0.98, zS - 0.33); spawn(-7.95, 0.98, zS - 0.33);
  handBasin(k, -6.85, zS, 0);
  steelUnit(k, { x: -4.3, z: zS - 0.3, ry: 0, w: 4.2, d: 0.6, h: 0.9, fronts: [[1.4, 'door'], [1.4, 'open'], [1.4, 'door']] });
  { const P = put(k, -4.3, zS - 0.3, 0, 0.9);      // plates stacked to go, squeeze bottles in a tray, the ticket printer
    for (const sx of [-1.85, -1.55]) for (let i = 0; i < 10; i++) P(turned([[0, 0], [0.06, 0], [0.07, 0.003], [0.13, 0.012], [0.13, 0.016], [0.06, 0.012], [0, 0.012]], 18), RC.CHINA, GLAZE, sx, i * 0.016, 0.05, [0, 0, 0], { gloss: 0.85 });
    P(bev(0.32, 0.05, 0.18, 0.004), 0xc8ccd2, METAL, -0.3, 0.025, 0.1, [0, 0, 0], { gloss: 0.7 });
    for (let i = 0; i < 6; i++) P(turned([[0, 0], [0.025, 0], [0.026, 0.16], [0.012, 0.19], [0.004, 0.22], [0, 0.22]], 10), [0xc62828, 0xf9a825, 0xf4f4f0, 0x5a3a1a, 0x2e7d32, 0xc62828][i], PAINT, -0.43 + (i % 3) * 0.13, 0.04, 0.05 + Math.floor(i / 3) * 0.09, [0, 0, 0], { gloss: 0.5 });
    P(bev(0.18, 0.12, 0.2, 0.02), 0x2a2a2c, PAINT, 1.75, 0.06, 0.1, [0, 0, 0], { gloss: 0.5 }); P(bev(0.07, 0.003, 0.14, 0.001), 0xfaf8f0, PAINT, 1.75, 0.1225, -0.04, [-0.4, 0, 0], { gloss: 0.1 }); }
  spawn(-5.25, 0.98, zS - 0.3); spawn(-3.9, 0.98, zS - 0.3); spawn(-3.2, 0.98, zS - 0.3);
  // (the extra food places foods.js adds round those keep off the mixer, the flour, the knife block, the plates, the bottles, the printer, the bowl)
  for (const [x, z, r, y1] of [[-11.45, zS - 0.35, 0.2, 1.4], [-11.03, zS - 0.33, 0.14, 1.2], [-7.6, zS - 0.23, 0.1, 1.2], [-6.15, zS - 0.25, 0.14, 1.1], [-5.85, zS - 0.25, 0.14, 1.1], [-4.6, zS - 0.2, 0.17, 1.17], [-2.55, zS - 0.2, 0.12, 1.06], [-5.9, zN + 0.42, 0.18, 1.02]]) keepOut(k, x, z, r, 0.9, y1);
  firePoint(k, 3.25, zS, 0);
  wallClock(k, 0, 2.75, -6.306, 0);
  fireDoor(k, Wx + t, -7.65, -Math.PI / 2);
  // the kitchen's signs: the fire exit over its door and on it, hand washing, hot surfaces, the fire point, the prep list
  wallSign(k, 'FIRE EXIT', 'x', 1, Wx + 0.006, -7.65, 2.32, { style: 'safety', safety: 'exit', w: 0.4, h: 0.2 }, 0);      // (on the paint over the tiles)
  wallSign(k, 'FIRE EXIT KEEP CLEAR', 'x', 1, Wx + t + 0.0525, -7.65, 1.55, { style: 'safety', safety: 'exit', w: 0.42, h: 0.16 }, 0);
  wallSign(k, 'HAND WASH ONLY', 'z', -1, zS, -6.85, 1.8, { style: 'safety', safety: 'wash', w: 0.42, h: 0.18 }, 0);
  wallSign(k, 'CAUTION HOT SURFACES', 'z', 1, zN + 1.1, -3.0, 2.42, { style: 'safety', safety: 'hot', w: 0.45, h: 0.18 }, 0);
  wallSign(k, 'CAUTION HOT SURFACES', 'z', 1, zN + 1.1, 0.4, 2.42, { style: 'safety', safety: 'hot', w: 0.45, h: 0.18 }, 0);
  wallSign(k, 'FIRE EXTINGUISHER', 'z', -1, zS, 3.25, 1.6, { style: 'safety', safety: 'ext', w: 0.34, h: 0.16 }, 0);
  wallSign(k, 'FIRE BLANKET', 'z', -1, zS, 3.8, 1.82, { style: 'safety', safety: 'blanket', w: 0.3, h: 0.15 }, 0);
  wallSign(k, '400 CHIPS. 60 BURGERS. 1 SALAD (CHLOE). THE REST: RONNIE.', 'x', -1, Ex - t, -7.95, 1.6, { style: 'card', title: 'PREP LIST', w: 0.9, h: 0.75, bg: '#fbfbf7', fg: '#1a3a8a', mount: 'screws' }, 0);
  // the tiled ceiling's LED panels
  { const P = put(k, 0, 0, 0);
    for (const x of [-10.4, -7.4, -4.4, -1.4, 1.6, 4.6]) { P(bev(1.2, 0.02, 0.3, 0.004), 0xf2f2ee, PAINT, x, H - 0.01, -7.1, [0, 0, 0], { gloss: 0.4 }); P(bev(1.16, 0.004, 0.26, 0.001), 0xffffff, PAINT, x, H - 0.022, -7.1, [0, 0, 0], { gloss: 0.1 });
      k.lamp(x, H - 0.03, -7.1, 0xf4f8ff, 0.05, false); k.bakeLamps.push([x, H - 0.4, -7.1, 1.0, 4.5]); } }
}

// the music cabinet in the lounge (on the east wall, the bar's end): a walnut sideboard, a record player on it between
// the speakers (music.js puts those on it), a few records leaning beside
function musicCabinet(k) {
  cabinet(k, { x: 11.6405, z: 3.5, ry: Math.PI / 2, w: 2.6, d: 0.55, h: 0.85, col: 0x3a1c10, rows: [[0.16, 3, 'drawer'], [0, 3, 'door']], knobCol: 0xc9a24a });
  ghost(k, 11.3655, 0, 2.2, 11.9155, 0.85, 4.8);
  const P = put(k, 11.62, 3.5, Math.PI / 2, 0.85);
  P(bev(0.46, 0.09, 0.36, 0.012), 0x4a2812, WOOD, 0, 0.045, 0, [0, 0, 0], { gloss: 0.6 });
  P(turned([[0, 0], [0.15, 0], [0.15, 0.02], [0, 0.02]], 32), 0x9aa0a8, METAL, -0.04, 0.09, 0.0, [0, 0, 0], { gloss: 0.8 });
  P(turned([[0, 0], [0.148, 0], [0.148, 0.003], [0, 0.003]], 32), 0x111111, PAINT, -0.04, 0.11, 0.0, [0, 0, 0], { gloss: 0.7 });
  P(new THREE.CylinderGeometry(0.045, 0.045, 0.0035, 20), 0xc62828, PAINT, -0.04, 0.112, 0.0, [0, 0, 0], { gloss: 0.4 });
  P(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 6).rotateZ(Math.PI / 2), 0xc8ccd2, METAL, 0.1, 0.135, -0.11, [0, 0.5, 0], { gloss: 0.9 });
  P(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 12), 0xc8ccd2, METAL, 0.18, 0.11, -0.13, [0, 0, 0], { gloss: 0.9 });
  for (let i = 0; i < 4; i++) P(bev(0.31, 0.31, 0.006, 0.002), [0x1d2b5a, 0xc0a040, 0x7a1f3d, 0x2e6a2a][i], PAINT, 0.42 + i * 0.012, 0.16, 0.02, [-0.12 - i * 0.03, Math.PI / 2, 0], { gloss: 0.3 });
}

// the ceilings: warm plaster over the front of house and the bar's alcove (a faint trowelled texture, lit from within a
// touch so it reads warm, not black; the coffers, beams and rosettes are modelled: restfit cofferedCeiling) and the
// kitchen's white 600mm panels. Laid in world units, so the pieces meet without a seam
function restCeiling(scene) {
  const t = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#efe0b8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const x = (i * 53) % w, y = (i * 37 + (i % 7) * 11) % h; g.fillStyle = i % 2 ? 'rgba(255,250,230,0.10)' : 'rgba(150,120,70,0.06)'; g.beginPath(); g.ellipse(x, y, 10 + (i % 5) * 3, 5 + (i % 3) * 2, i, 0, 7); g.fill(); }
  });
  const plane = (x0, z0, x1, z1, u) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(Math.PI / 2).translate((x0 + x1) / 2, H, (z0 + z1) / 2), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / u, -p.getZ(i) / u); return g; };
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  scene.add(new THREE.Mesh(mergeGeometries([plane(-12, -6.2, 12, 9, 1.5), plane(6.2, -9, 12, -6.2, 1.5)]), new THREE.MeshLambertMaterial({ map: t, emissive: 0x6a5030, emissiveMap: t })));
  const kt = ceilTileTex().clone(); kt.wrapS = kt.wrapT = THREE.RepeatWrapping; kt.needsUpdate = true;
  scene.add(new THREE.Mesh(plane(-12, -9, 6.2, -6.2, 1.2), new THREE.MeshLambertMaterial({ map: kt, emissive: 0x3a3a38, emissiveMap: kt })));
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

// the street out of the windows, painted: a terrace of tall town houses, a bistro and a bookshop at their feet, a parked car, a lamp and its light on the road. By day and after dark (weather.js puts the
// sky's own colour, rain and fog on it: its sky has to be plain blue or white from the top of each column down)
function streetTex(seed) { const t = street(seed, false); t.userData.view = { make: (d) => street(seed, d), day: false }; return t; }
function street(seed, day) {
  return canvasTex(640, 480, (g, w, h) => {
    let q = seed * 7919 + 17; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, G = h * 0.80, lin = (x0, y0, x1, y1, ...c) => { const l = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l; }, box = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
    const glow = (x, y, R, c, k) => { const l = g.createRadialGradient(x, y, 1, x, y, R); l.addColorStop(0, `rgba(${c},${k})`); l.addColorStop(0.3, `rgba(${c},${k * 0.35})`); l.addColorStop(1, `rgba(${c},0)`); g.fillStyle = l; g.fillRect(x - R, y - R, R * 2, R * 2); };
    box(0, 0, w, h, day ? lin(0, 0, 0, h * 0.7, '#6db4f2', '#cfe6fb') : lin(0, 0, 0, h * 0.7, '#0a1230', '#25305e', '#4a4468'));
    if (!day) for (let i = 0; i < 60; i++) box(r() * w, r() * h * 0.4, 1.4, 1.4, `rgba(255,255,255,${0.25 + r() * 0.5})`);
    const WALL = day ? [[150, 84, 62], [196, 178, 148], [126, 70, 58], [170, 150, 128], [140, 92, 72]] : [[62, 36, 38], [84, 76, 78], [52, 32, 38], [74, 66, 70], [58, 40, 44]], rgb = (c, k = 1) => `rgb(${c.map(v => Math.min(255, v * k) | 0)})`, TRIM = day ? '#e6dfd0' : '#8a8490';
    for (let x = -30 - (seed * 41) % 70, i = seed; x < w; i++) { const ww = 118 + (i * 37) % 30, hh = 268 + (i * 53) % 62, y = G - hh, c = WALL[i % 5], n = 3, sw = 21, sg = (ww - n * sw) / (n + 1);
      // roof, chimneys, wall with its brick courses, quoins down the sides, a cornice
      box(x + 12, y - 42, 15, 34, rgb(c, 0.75)); box(x + 10, y - 45, 19, 5, TRIM); for (const o of [0, 8]) box(x + 13 + o, y - 53, 5, 9, rgb([150, 80, 50], day ? 1 : 0.4));
      g.fillStyle = day ? '#4c5058' : '#1c2030'; g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x + 9, y - 27); g.lineTo(x + ww - 9, y - 27); g.lineTo(x + ww + 2, y); g.fill();
      box(x, y, ww, hh, lin(x, 0, x + ww, 0, rgb(c, 1.12), rgb(c), rgb(c, 0.82))); g.fillStyle = 'rgba(0,0,0,0.10)'; for (let b = y + 4; b < G; b += 5) g.fillRect(x, b, ww, 1); for (let b = 0; b < 150; b++) box(x + r() * ww, y + Math.floor(r() * hh / 5) * 5, 7, 4, `rgba(${r() < 0.5 ? '0,0,0' : '255,230,200'},0.07)`);
      for (let b = y + 8; b < G - 76; b += 15) { box(x, b, (b / 15 | 0) % 2 ? 9 : 6, 9, TRIM); box(x + ww - ((b / 15 | 0) % 2 ? 9 : 6), b, 9, 9, rgb(c, 0.7)); }
      box(x - 3, y - 4, ww + 6, 8, TRIM); box(x - 1, y + 4, ww + 2, 3, 'rgba(0,0,0,0.3)'); box(x, G - 82, ww, 5, TRIM);
      // sash windows, three floors, smaller the higher; most of them lit after dark, somebody's curtains in them
      for (let f = 0; f < 3; f++) { const wh = [30, 40, 46][f], wy = y + [18, 66, 124][f]; if (wy + wh > G - 88) continue; for (let a = 0; a < n; a++) { const wx = x + sg + a * (sw + sg), lit = r() < 0.58; box(wx - 3, wy - 6, sw + 6, wh + 10, TRIM); box(wx - 5, wy + wh + 3, sw + 10, 4, TRIM); box(wx - 5, wy + wh + 7, sw + 10, 2, 'rgba(0,0,0,0.35)');
        if (day) { box(wx, wy, sw, wh, lin(wx, wy, wx + sw, wy + wh, '#54687a', '#8ea6b6', '#3c4c5a')); } else if (lit) { box(wx, wy, sw, wh, lin(0, wy, 0, wy + wh, ...[['#ffe2a0', '#f0a04a'], ['#ffd488', '#d8823c'], ['#fff0cc', '#e8b468']][r() * 3 | 0])); } else box(wx, wy, sw, wh, lin(wx, wy, wx + sw, wy + wh, '#1a2238', '#2c3858', '#121828'));
        g.fillStyle = day ? 'rgba(236,230,214,0.5)' : lit ? 'rgba(140,50,30,0.55)' : 'rgba(0,0,0,0.3)'; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + 8, wy); g.quadraticCurveTo(wx + 6, wy + wh * 0.6, wx + 2, wy + wh); g.lineTo(wx, wy + wh); g.moveTo(wx + sw, wy); g.lineTo(wx + sw - 8, wy); g.quadraticCurveTo(wx + sw - 6, wy + wh * 0.6, wx + sw - 2, wy + wh); g.lineTo(wx + sw, wy + wh); g.fill();
        box(wx + sw / 2 - 0.75, wy, 1.5, wh, TRIM); box(wx, wy + wh / 2 - 1, sw, 2, TRIM); } }
      // at street level: a shop, its board and awning, or a front door up two steps with railings
      if (i % 2) { const sc = [['#1f4a3a', '#123026'], ['#5a1c28', '#34101a'], ['#1c2c50', '#101a32']][i % 3], sy = G - 76; box(x + 3, sy, ww - 6, 76, sc[0]); box(x + 3, sy, ww - 6, 14, sc[1]); g.fillStyle = '#d8b25a'; g.font = '600 11px Georgia'; g.textAlign = 'center'; if (x + ww / 2 > 34 && x + ww / 2 < w - 34) g.fillText(['BISTRO', 'BOOKS', 'FROMAGES'][i % 3], x + ww / 2, sy + 11);
        box(x + 11, sy + 22, ww - 50, 42, day ? lin(x, sy, x + ww, sy + 60, '#5a6a72', '#96a8ae', '#46545c') : lin(0, sy + 20, 0, sy + 64, '#ffe9b8', '#f2a850')); for (let b = 0; b < 7; b++) box(x + 15 + b * (ww - 58) / 7, sy + 50 - r() * 12, 6, 14, `rgba(${day ? '30,30,36' : '90,40,20'},0.55)`); box(x + 11 + (ww - 50) / 2, sy + 22, 2, 42, sc[1]); box(x + ww - 33, sy + 20, 22, 56, sc[1]); box(x + ww - 30, sy + 24, 16, 30, day ? '#7c8e96' : '#ffcf80');
        for (let b = 0, m = Math.ceil((ww - 44) / 9); b < m; b++) { g.fillStyle = b % 2 ? (day ? '#efe8da' : '#9a8c88') : sc[0]; g.beginPath(); g.moveTo(x + 9 + b * 9, sy + 14); g.lineTo(x + 18 + b * 9, sy + 14); g.lineTo(x + 17 + b * 9.3, sy + 27); g.arc(x + 12.5 + b * 9.3, sy + 27, 4.6, 0, Math.PI); g.fill(); }
        if (!day) glow(x + ww / 2 - 10, G - 20, 84, '255,186,100', 0.34); }
      else { const dx = x + ww / 2 - 14; box(dx - 7, G - 74, 42, 74, TRIM); box(dx, G - 54, 28, 48, ['#1c3a5a', '#6a1620', '#14402c'][(i / 2 | 0) % 3]); box(dx, G - 66, 28, 9, day ? '#8ea6b6' : '#ffcf80'); for (const a of [3, 16]) for (const b of [0, 22]) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.strokeRect(dx + a, G - 50 + b, 9, 17); } box(dx + 23, G - 30, 2.5, 2.5, '#e0c060'); box(dx - 9, G - 6, 46, 3, TRIM); box(dx - 12, G - 3, 52, 3, '#77737a');
        for (const [a, b] of [[x + 5, dx - 12], [dx + 41, x + ww - 4]]) { for (let u = a; u < b; u += 5) box(u, G - 26, 1.5, 26, '#101218'); box(a, G - 25, b - a, 2, '#101218'); } for (const a of [x + 12, x + ww - 32]) { box(a - 2, G - 66, 23, 34, TRIM); box(a, G - 64, 19, 30, day ? '#6a7e8c' : r() < 0.6 ? '#f4b862' : '#1a2238'); box(a + 9, G - 64, 1.5, 30, TRIM); } }
      x += ww; }
    // the pavement, kerb and road; after dark what's lit above is drawn out down the wet of it
    box(0, G, w, 15, day ? lin(0, G, 0, G + 15, '#8e8a86', '#a8a49e') : lin(0, G, 0, G + 15, '#3c3a48', '#4c4858')); for (let x = 0; x < w; x += 22) box(x, G, 1, 13, 'rgba(0,0,0,0.25)'); box(0, G + 13, w, 4, day ? '#c8c4bc' : '#6a6674'); box(0, G + 17, w, h - G, day ? lin(0, G, 0, h, '#4a4b50', '#5c5d62') : lin(0, G, 0, h, '#1a1b28', '#262838'));
    for (let i = 0; i < 500; i++) box(r() * w, G + 18 + r() * (h - G), 2, 1, `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.07)`);
    const LX = 96 + (seed * 53) % 70, LY = h * 0.40; if (!day) for (let i = 0; i < 26; i++) { const x = i < 6 ? LX - 7 + r() * 14 : r() * w, a = 5 + r() * 14; g.fillStyle = lin(0, G + 17, 0, h, `rgba(255,190,105,${i < 6 ? 0.5 : 0.22})`, 'rgba(255,190,105,0)'); g.fillRect(x, G + 17, a, h - G); }
    // a small car at the kerb
    { const cx = 330 + (seed * 67) % 150, cy = G + 6, c = [[150, 30, 34], [40, 78, 128], [44, 92, 70]][seed % 3], k = day ? 1 : 0.5; g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.ellipse(cx + 74, cy + 32, 84, 7, 0, 0, 7); g.fill();
      g.fillStyle = lin(0, cy - 32, 0, cy + 26, rgb(c, 1.5 * k), rgb(c, k), rgb(c, 0.5 * k)); g.beginPath(); g.moveTo(cx, cy + 22); g.quadraticCurveTo(cx - 3, cy - 2, cx + 14, cy - 4); g.lineTo(cx + 34, cy - 6); g.quadraticCurveTo(cx + 50, cy - 32, cx + 70, cy - 33); g.lineTo(cx + 98, cy - 33); g.quadraticCurveTo(cx + 120, cy - 30, cx + 132, cy - 5); g.quadraticCurveTo(cx + 150, cy - 2, cx + 149, cy + 22); g.closePath(); g.fill();
      g.fillStyle = day ? lin(0, cy - 30, 0, cy - 5, '#b4cad6', '#4e606c') : lin(0, cy - 30, 0, cy - 5, '#5a6484', '#1a2030'); g.beginPath(); g.moveTo(cx + 42, cy - 6); g.quadraticCurveTo(cx + 55, cy - 27, cx + 70, cy - 28); g.lineTo(cx + 80, cy - 28); g.lineTo(cx + 80, cy - 6); g.closePath(); g.moveTo(cx + 85, cy - 28); g.lineTo(cx + 98, cy - 28); g.quadraticCurveTo(cx + 114, cy - 24, cx + 123, cy - 6); g.lineTo(cx + 85, cy - 6); g.closePath(); g.fill();
      box(cx + 2, cy + 1, 7, 6, day ? '#f4f0dc' : '#8c8878'); box(cx + 142, cy + 1, 6, 7, '#a81c1c'); box(cx + 4, cy - 3, 140, 1.5, 'rgba(255,255,255,0.35)'); box(cx + 88, cy + 2, 8, 2, 'rgba(255,255,255,0.5)');
      for (const a of [30, 118]) { g.fillStyle = '#0c0d10'; g.beginPath(); g.arc(cx + a, cy + 21, 13, 0, 7); g.fill(); g.fillStyle = day ? '#b8bcc2' : '#5c606c'; g.beginPath(); g.arc(cx + a, cy + 21, 7.5, 0, 7); g.fill(); g.fillStyle = '#24262c'; g.beginPath(); g.arc(cx + a, cy + 21, 2.4, 0, 7); g.fill(); } }
    // the lamp post: cast iron, four panes of light
    { const c = '#12141a'; box(LX - 2.5, LY + 20, 5, G - LY - 8, c); box(LX - 6, G - 22, 12, 32, c); box(LX - 4, LY + 52, 8, 4, c); box(LX - 14, LY + 30, 28, 2.5, c); if (!day) { glow(LX, LY, 130, '255,200,120', 0.85); glow(LX, G + 6, 110, '255,186,100', 0.45); }
      g.fillStyle = day ? '#d8dcd8' : '#fff2cc'; g.beginPath(); g.moveTo(LX - 10, LY - 10); g.lineTo(LX + 10, LY - 10); g.lineTo(LX + 6, LY + 18); g.lineTo(LX - 6, LY + 18); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(LX - 12, LY - 10); g.lineTo(LX, LY - 21); g.lineTo(LX + 12, LY - 10); g.fill(); box(LX - 1, LY - 10, 2, 28, c); box(LX - 1.5, LY - 27, 3, 7, c); box(LX - 7, LY + 17, 14, 4, c); }
  }, { read: true });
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
