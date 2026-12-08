// THE S&D ITEMS, made the same way as the guns (js/weapons/kit.js and the weapon material, js/weapons/mat.js: real
// size, metres, each surface its own material): THE VINDALOO (the bomb) and the defuser's laptop. Each comes with
// named nodes in its own space, like the guns' (grip_R / grip_L for the hands: the weapons' NODES notes), and the
// game's own spots on it (the bomb's timer face, its two lights, the fuse's end, the keypad; the laptop's screen and
// keys). sndkit.js bombGeo / bombLightGeo / laptopGeo hand them out; tools/weapons/sheet.mjs draws their sheets.
import * as THREE from 'three';
import { Kit, rrect } from './kit.js';
import { wpnMaterial } from './mat.js';

const PI = Math.PI, UP = [-PI / 2, 0, 0];      // (a lathe turns round z: this stands it up, round y)

// ---- THE VINDALOO: a proper cartoon bomb, made for real. A cast-iron ball painted black (its casting seam round it),
// a steel neck bolted on top with a braided fuse curling out of it (its end burnt black; the spark is the game's own
// bright bit), a webbing strap round its middle with a buckle, holding the timer on its front: a plastic box with its
// screen (the seconds: the game's own picture, BOMB_FACE), a keypad, two lights, a VINDALOO chilli label, and the red,
// blue and yellow wires from the box into the neck. Its space: the floor under the ball at the origin, +y up, +z its
// front (the timer), +x its right.
const BR = 0.11, BY = 0.11, FZ = 0.131;      // the ball's radius and its middle's height; the timer box's front
export const BOMB_PTS = {
  face: [0, 0.1265, FZ - 0.0002],      // the screen's middle (the game's picture of the seconds goes 2 mm in front of it, inside the bezel)
  leds: [[-0.054, 0.1562, 0.121], [0.054, 0.1562, 0.121]],      // the two lights, on top of the box
  spark: [0.047, 0.309, 0.004],      // the fuse's burning end
  key: [0.033, 0.084, FZ + 0.003],      // the keypad's middle
};
const fusePath = [[0, 0.253, 0], [0.001, 0.266, 0.002], [0.007, 0.279, 0.004], [0.019, 0.287, 0.004], [0.032, 0.288, 0.001], [0.041, 0.293, -0.002], [0.045, 0.302, 0.001], [0.046, 0.306, 0.003]];

function bomb(k) {
  // the ball: cast iron painted gloss black, its casting seam round it (over the top, under the neck)
  k.sphere(BR, { n: 32, s: 'paintBlk', r: 0.28, at: [0, BY, 0] });
  k.fine(k => k.torus(BR + 0.0003, 0.0013, { n: 44, rs: 4, s: 'paintBlk', r: 0.34, at: [0, BY, 0] }), 1);
  // the neck: a steel collar bolted onto the top, its lip, the fuse's hole
  k.lathe([[0, 0.204], [0.046, 0.204], [0.046, 0.2152, 0.0012], [0.035, 0.2186, 0.002], [0.0305, 0.222, 0.001], [0.0305, 0.2385], [0.0348, 0.2398, 0.0008], [0.0348, 0.2492, 0.0012], [0.0105, 0.2492, 0.0008], [0.008, 0.2455], [0, 0.2455]], { n: 28, s: 'bare', c: 0x6f747a, r: 0.36, rot: UP });
  k.fine(k => { for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * PI * 2; k.cyl(0.0036, 0.004, { n: 6, s: 'stainless', r: 0.35, rot: UP, at: [0.0405 * Math.cos(a), 0.2168, 0.0405 * Math.sin(a)] }); } });
  // the fuse: a brass ferrule, then the braided cord curling up and over, its end burnt
  k.cyl(0.0068, 0.009, { s: 'brass', r: 0.38, rot: UP, at: [0, 0.2525, 0] });
  k.tube(fusePath, 0.0044, { s: 'fabric', c: 0xc39a5c, n: 24, rs: 8 });
  k.sphere(0.0046, { n: 10, s: 'rubber', c: 0x241d18, at: fusePath[fusePath.length - 1] });
  // the strap: webbing round its middle (hugging the ball), the buckle on its left
  k.lathe([[0.1094, 0.0985], [0.1099, 0.104], [0.1101, 0.11], [0.1099, 0.116], [0.1094, 0.1215], [0.1124, 0.1217], [0.1131, 0.116], [0.1133, 0.11], [0.1131, 0.104], [0.1124, 0.0983]], { n: 40, closed: true, s: 'fabricBk', c: 0x2a2c30, rot: UP });
  k.ext([[-0.013, 0.095, 0.002], [0.013, 0.095, 0.002], [0.013, 0.125, 0.002], [-0.013, 0.125, 0.002]], 0.0026, { s: 'stainless', r: 0.32, holes: [rrect(-0.0085, 0.0995, 0.0085, 0.1205, 0.0012)], at: [-0.1148, 0, 0], b: 0.0007 });
  k.blk(0.0022, 0.022, 0.0024, { s: 'stainless', r: 0.32, at: [-0.1158, 0.11, 0.0035] });      // (its bar)
  // the timer box, strapped to the front: a black plastic case, a keeper each side where the strap goes in
  k.box(0.15, 0.09, 0.036, { s: 'polymer', c: 0x232427, r0: 0.006, b: 0.003, at: [0, BY, FZ - 0.018] });
  k.box(0.006, 0.028, 0.024, { s: 'polymer', c: 0x232427, r0: 0.002, mir: true, at: [0.0765, BY, 0.096] });
  k.fine(k => { for (const [x, y] of [[-0.069, 0.071], [0.069, 0.071], [-0.069, 0.149], [0.069, 0.149]]) k.cyl(0.0027, 0.0014, { s: 'stainless', r: 0.3, n: 10, at: [x, y, FZ + 0.0004] }); });      // (its screws)
  // the screen: a raised bezel round dark glass (the seconds are the game's own picture on it)
  k.ext(rrect(-0.066, 0.0995, 0.066, 0.1535, 0.004), 0.003, { s: 'polyGrey', c: 0x34363b, holes: [rrect(-0.0605, 0.1035, 0.0605, 0.1495, 0.0015)], rot: [0, PI / 2, 0], at: [0, 0, FZ + 0.0013], b: 0.0007 });
  k.blk(0.122, 0.047, 0.0012, { s: 'glass', at: [0, 0.1265, FZ - 0.0004] });
  // the keypad (right, under the screen: where your finger goes planting it), two rows of four keys on a recessed pad
  k.box(0.0035, 0.026, 0.066, { s: 'rubberSm', c: 0x16171a, r0: 0.002, rot: [0, PI / 2, 0], at: [0.033, 0.084, FZ] });
  k.fine(k => { for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) k.box(0.0034, 0.008, 0.0125, { s: 'rubberSm', c: r === 1 && c === 3 ? 0x9b2b22 : 0x4a4d53, r0: 0.0016, rot: [0, PI / 2, 0], at: [0.0105 + c * 0.015, 0.0899 - r * 0.0118, FZ + 0.0021] }); }, 1);
  // the label (left, under the screen): an orange plate with THE VINDALOO's chilli on it
  k.box(0.0012, 0.026, 0.06, { s: 'yellow', c: 0xe8920f, r: 0.5, r0: 0.003, rot: [0, PI / 2, 0], at: [-0.035, 0.084, FZ + 0.0004] });
  const ch = []; for (let i = 0; i <= 12; i++) { const t = i / 12, u = -0.021 + 0.042 * t, c = 0.0045 - 0.011 * t * t, h = 0.0058 * Math.pow(1 - t, 0.75) * (0.62 + 0.38 * Math.sin(Math.min(1, t * 3 + 0.3) * PI / 2)) + 0.0004; ch.push([u, c + h], [u, c - h]); }
  const out = ch.filter((_, i) => i % 2 === 0), back = ch.filter((_, i) => i % 2 === 1).reverse();
  k.ext([...out, ...back].map(([u, v]) => [u - 0.035 + 0.003, v + 0.083]), 0.0016, { s: 'paintRed', c: 0xc81e12, r: 0.32, rr: 0.0006, b: 0.0005, rot: [0, PI / 2, 0], at: [0, 0, FZ + 0.0016] });
  k.tube([[-0.0525, 0.0871, FZ + 0.0016], [-0.0565, 0.0905, FZ + 0.0018], [-0.0585, 0.0952, FZ + 0.0018]], 0.0013, { s: 'paintGrn', c: 0x3f7a2a, rs: 6 });      // (its stalk)
  // the lights: red domes in chrome rings on top of the box (lit: the game's own bright bits on them)
  for (const p of BOMB_PTS.leds) { k.torus(0.0058, 0.0012, { s: 'nickel', n: 16, rs: 5, rot: [PI / 2, 0, 0], at: [p[0], 0.1552, p[2]] }); k.sphere(0.0046, { n: 12, s: 'lens', c: 0x5a0d0a, r: 0.12, at: [p[0], 0.1552, p[2]] }); }
  // the wires: red, blue and yellow, out of the top of the box, over the ball, into the neck
  [[-0.013, 'red', 0xb3201a], [0, 'plastic', 0x1f4c9e], [0.013, 'yellow', 0xd6b01c]].forEach(([x, s, c], i) => k.tube([[x, 0.1525, 0.118], [x * 1.05, 0.168, 0.1175], [x * 0.95, 0.1905, 0.0985], [x * 0.8, 0.2075, 0.0745], [x * 0.62, 0.2195, 0.0505], [x * 0.55, 0.2235, 0.0365]], 0.0021, { s, c, r: 0.35, n: 18, rs: 6 }));
}

// ---- the defuser's laptop (lying on the floor at the bomb, the defuser typing on it): a dark grey rugged laptop, the
// base with its keys and trackpad, the hinge, the lid open past upright (LAPTOP_LID) with the screen's bezel (the
// screen is the game's own picture). Its space: the middle of its underside at the origin, +y up, the user at +z.
export const LAPTOP_LID = 0.3;
const LW = 0.34, LD = 0.24, LH = 0.018;
export const LAPTOP_PTS = {
  // the screen's middle and its turn (the game's picture goes 7 mm out from the lid, laptop() in snd.js)
  screen: [0, LH + 0.11 * Math.cos(LAPTOP_LID) + 0.007 * Math.sin(LAPTOP_LID), -LD / 2 - 0.11 * Math.sin(LAPTOP_LID) + 0.007 * Math.cos(LAPTOP_LID)],
};
function laptop(k) {
  const a = LAPTOP_LID, hz = -LD / 2, lid = (y, z) => [0, LH + y * Math.cos(a) + z * Math.sin(a), hz - y * Math.sin(a) + z * Math.cos(a)];      // (a point on the lid: up it from the hinge, out of its face)
  // the base: a dark rugged shell, rubber corners, the keyboard well and the trackpad
  k.box(LW, LH, LD, { s: 'polymer', c: 0x2c2f35, r0: 0.007, b: 0.004, at: [0, LH / 2, 0] });
  k.fine(k => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.03, LH + 0.003, 0.03, { s: 'rubber', c: 0x1a1b1e, r0: 0.006, b: 0.003, at: [sx * (LW / 2 - 0.013), LH / 2, sz * (LD / 2 - 0.013)] }); });
  k.box(0.302, 0.002, 0.118, { s: 'polymer', c: 0x15171a, r0: 0.003, at: [0, LH + 0.0002, -0.034] });
  k.fine(k => { for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) { if (r === 4 && c > 3 && c < 9) continue; k.blk(0.0172, 0.003, 0.0172, { s: 'plastic', c: 0x3b3f47, r: 0.5, at: [-0.1416 + c * 0.0236, LH + 0.0016, -0.084 + r * 0.0225] }); }
    k.blk(0.112, 0.003, 0.0172, { s: 'plastic', c: 0x3b3f47, r: 0.5, at: [0, LH + 0.0016, 0.006] }); });      // (the space bar)
  if (k.q > 0) k.box(0.29, 0.0025, 0.105, { s: 'plastic', c: 0x30333a, r0: 0.002, at: [0, LH + 0.0012, -0.039] });
  k.box(0.095, 0.0012, 0.058, { s: 'plastic', c: 0x24272d, r: 0.55, r0: 0.004, at: [0, LH + 0.0002, 0.075] });
  // the hinge, and the lid open past upright with the screen's bezel
  k.cyl(0.007, 0.25, { s: 'alu', c: 0x3a3d44, rot: [0, PI / 2, 0], at: [0, LH - 0.001, hz + 0.004] });
  k.box(LW, 0.228, 0.012, { s: 'polymer', c: 0x2c2f35, r0: 0.006, b: 0.003, rot: [-a, 0, 0], at: lid(0.11, 0) });
  k.ext(rrect(-0.158, -0.099, 0.158, 0.099, 0.004), 0.0015, { s: 'polymer', c: 0x121316, holes: [rrect(-0.1555, -0.0955, 0.1555, 0.0955, 0.002)], rot: [-a, PI / 2, 0], at: lid(0.11, 0.00675), b: 0.0005 });
  k.fine(k => { k.cyl(0.0022, 0.0015, { s: 'glass', at: lid(0.2165, 0.0063), rot: [-a, 0, 0] }); for (const sx of [-1, 1]) k.box(0.03, 0.03, 0.0135, { s: 'rubber', c: 0x1a1b1e, r0: 0.006, b: 0.003, rot: [-a, 0, 0], at: lid(0.211, 0).map((v, i) => i === 0 ? sx * (LW / 2 - 0.013) : v) }); });
}

export const ITEM = {
  bomb: { name: 'THE VINDALOO', build: bomb, wear: 0.5,
    close: [['key', [0.3, 0.35, 1], 0.045], ['spark', [0.6, 0.4, 1], 0.05]], shots: [['fp', 'PLANTING IT (FIRST PERSON, PHONE)'], ['planted', 'PLANTED (IN THE PUB)'], ['carried', 'CARRIED BY ANOTHER PLAYER'], ['defuse', 'BEING DEFUSED']],
    // the hands (other players' and your own: anatomy.js / fparms.js): both sides of the ball on the strap, palms in;
    // a finger on the keypad planting it
    nodes: { grip_R: { p: [0.115, BY, 0.01], palm: [-1, 0, 0], kind: 'ball', r: BR }, grip_L: { p: [-0.117, BY, 0.01], palm: [1, 0, 0], kind: 'ball', r: BR },
      key: { p: BOMB_PTS.key, palm: [0, 0, -1], kind: 'press' }, face: { p: BOMB_PTS.face }, spark: { p: BOMB_PTS.spark }, led_L: { p: BOMB_PTS.leds[0] }, led_R: { p: BOMB_PTS.leds[1] } } },
  laptop: { name: 'LAPTOP', build: laptop, wear: 0.4,
    close: [['grip_R', [0.4, 0.8, 1], 0.06], ['screen', [0.3, 0.3, 1], 0.09]], shots: [['defuse', 'A DEFUSER AT IT'], ['near', 'UP CLOSE (IN THE PUB)']],
    // typing: each hand over its half of the keyboard, palms down (lying on the floor at it)
    nodes: { grip_R: { p: [0.07, LH + 0.012, -0.05], palm: [0, -1, 0], kind: 'type' }, grip_L: { p: [-0.07, LH + 0.012, -0.05], palm: [0, -1, 0], kind: 'type' }, screen: { p: LAPTOP_PTS.screen, rx: -LAPTOP_LID } } },
};

// an item's geometry at a level of detail (0 close, 1, 2 far): one merged mesh in the weapon material (made once)
const cache = new Map();
export function itemGeo(id, q = 0) {
  const key = id + ':' + q; if (cache.has(key)) return cache.get(key);
  const I = ITEM[id]; let g = null;
  if (I) { const k = new Kit(q, I.wear ?? 0.5); I.build(k); g = k.done().body; if (g) { g.userData.tris = Math.round(k.tris); g.userData.mats = [...k.used]; g.name = 'item ' + id; } }
  cache.set(key, g); return g;
}
// a mesh of it for the game: the weapon material, its nodes on it, its level of detail chosen as it's drawn (how far,
// for how wide the camera sees: the guns' distances, js/weapons/asset.js); lock: always that level (your own hands)
const LOD_D = [2.6, 9.5], _wp = new THREE.Vector3(), _cp = new THREE.Vector3();
export function itemMesh(id, lock = null) {
  const m = new THREE.Mesh(itemGeo(id, lock ?? 0), wpnMaterial()); m.name = 'item ' + id; addItemNodes(m, id); m.userData.lod = lock ?? 0;
  if (lock == null) m.onBeforeRender = (r, sc, cam) => { _wp.setFromMatrixPosition(m.matrixWorld); _cp.setFromMatrixPosition(cam.matrixWorld); let d = _wp.distanceTo(_cp);
    if (cam.isPerspectiveCamera) d *= Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) / 0.62 / (cam.zoom || 1);
    const cur = m.userData.lod, h = 1.12, want = d < LOD_D[0] * (cur > 0 ? 1 / h : h) ? 0 : d < LOD_D[1] * (cur > 1 ? 1 / h : h) ? 1 : 2;
    if (want !== cur) { const g = itemGeo(id, want); if (g) { m.geometry = g; m.userData.lod = want; } } };
  return m;
}
// its nodes as plain Object3Ds on a Group (by name, and on userData.nodes): position, and the rest in userData
export function addItemNodes(group, id) {
  const I = ITEM[id], nodes = {}; if (!I) return nodes;
  for (const [name, d] of Object.entries(I.nodes)) { const o = new THREE.Object3D(); o.name = name; o.position.set(...d.p); if (d.rx) o.rotation.x = d.rx; const { p, ...extra } = d; o.userData = extra; group.add(o); nodes[name] = o; }
  group.userData.nodes = nodes; return nodes;
}
