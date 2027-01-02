// THE DEFUSER'S LAPTOP (js/weapons/items.js ITEM.laptop; the owner, 2027-01-01: as good as the new guns): a made-up knocked-about work one,
// lying on the floor at the bomb with the defuser typing on it. A dark shell with rubber corners and a carrying handle, tapered keys in
// real rows with their letters on, a trackpad and its two buttons, sockets down one side and a grille down the other, two hinges, a ribbed
// lid open past upright (LAPTOP_LID) with stickers on its back. The screen itself is the game's own picture (snd.js laptop()).
// Its space: metres, the middle of its underside at the origin, +y up, the user at +z.
import * as THREE from 'three';
import { rrect } from './kit.js';
const PI = Math.PI;
export const LAPTOP_LID = 0.3, LW = 0.34, LD = 0.24, LH = 0.018;
export const LAPTOP_PTS = {
  // the screen's middle and its turn (the game's picture goes 7 mm out from the lid, laptop() in snd.js)
  screen: [0, LH + 0.11 * Math.cos(LAPTOP_LID) + 0.007 * Math.sin(LAPTOP_LID), -LD / 2 - 0.11 * Math.sin(LAPTOP_LID) + 0.007 * Math.cos(LAPTOP_LID)],
};
// letters as strokes, on a grid 2 wide and 4 high: lines split by spaces, each point x then y
const F = { A: '0003142320 0222', B: '000414231202 12211000', C: '24040020', D: '00041423211000', E: '24040020 0212', F: '240400 0212', G: '2404002022 2212', H: '0004 2024 0222', I: '1014', J: '2421100001', K: '0004 240220', L: '040020', M: '0004122420', N: '00042024', O: '0004242000', P: '0004242202', Q: '0004242000 1120', R: '0004242202 1220', S: '240402222000', T: '0424 1410', U: '04002024', V: '041024', W: '0400122024', X: '0420 2400', Y: '041224 1210', Z: '04240020', 1: '0314101014', 2: '042422020020', 3: '04242000 0222', 4: '040222 2420', 5: '240402222000', 6: '240400202202', 7: '042410', 8: '00042420000 0222', 9: '220204242000', 0: '0004242000', '-': '0222', '.': '1011', '>': '042200', '/': '0024' };
// writing: text(k, [[string, x, y, height]...], the corner it starts from, its right, its up, how thick), all one piece, a hair off what it's on
function write(k, L, o, R, U, w, s) {
  const P = [], I = [], N = [R[1] * U[2] - R[2] * U[1], R[2] * U[0] - R[0] * U[2], R[0] * U[1] - R[1] * U[0]], put = (x, y) => { P.push(...[0, 1, 2].map(i => o[i] + R[i] * x + U[i] * y)); };
  for (const [t, x0, y0, h] of L) [...t].forEach((c, j) => { const e = h / 4; for (const run of (F[c] || '').split(' ')) for (let i = 0; i + 3 < run.length; i += 2) {
    let ax = run[i] * e, ay = run[i + 1] * e, bx = run[i + 2] * e, by = run[i + 3] * e; const l = Math.hypot(bx - ax, by - ay); if (!l) continue; const dx = (bx - ax) / l * w / 2, dy = (by - ay) / l * w / 2, X = x0 + j * h * 0.74, n = P.length / 3;
    ax += X - dx; bx += X + dx; ay += y0 - dy; by += y0 + dy; put(ax + dy, ay - dx); put(bx + dy, by - dx); put(bx - dy, by + dx); put(ax - dy, ay + dx); I.push(n, n + 1, n + 2, n, n + 2, n + 3); } });
  const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => N[i % 3]), 3));
  g.setAttribute('wuv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('edge', new THREE.Float32BufferAttribute(new Float32Array(n), 1)); g.setIndex(I); k.put(g, s);
}
// the keys' rows: how wide each is (1 = a letter's), what's on it
const ROWS = [
  [['', 0.9], ...'1234567890'.split('').map(c => [c, 1]), ['-', 1], ['', 1.6]],
  [['', 1.5], ...'QWERTYUIOP'.split('').map(c => [c, 1]), ['', 1], ['', 1]],
  [['', 1.75], ...'ASDFGHJKL'.split('').map(c => [c, 1]), ['', 1], ['', 1.75, 1]],
  [['', 2.25], ...'ZXCVBNM'.split('').map(c => [c, 1]), ['.', 1], ['/', 1], ['', 2.25]],
  [['', 1.25], ['', 1], ['', 1.25], ['', 5.5], ['', 1.25], ['', 1], ['', 1], ['', 1.25]],
];
export function laptop(k) {
  const a = LAPTOP_LID, hz = -LD / 2, ca = Math.cos(a), sa = Math.sin(a), lid = (y, z, x = 0) => [x, LH + y * ca + z * sa, hz - y * sa + z * ca], LR = [-a, 0, 0];      // (a point on the lid: up it from the hinge, out of its face)
  const shell = 0x34373b, dark = 0x17191c, key = 0x24272b, rub = 0x141517, white = 0xc9cdd0;
  // the base: its shell, rubber corners, the well the keys sit in with a lip round it, the trackpad and its buttons
  k.box(LW, LH, LD, { s: 'polymer', c: shell, r0: 0.007, b: 0.004, at: [0, LH / 2, 0] });
  const easy = (f) => { const q = k.q; k.q = 1; f(); k.q = q; };      // (fewer corners to a curve where nobody can tell)
  k.fine(k => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) easy(() => k.box(0.032, LH + 0.0036, 0.034, { s: 'rubber', c: rub, r0: 0.007, b: 0.003, at: [sx * (LW / 2 - 0.0138), LH / 2, sz * (LD / 2 - 0.0148)] })); });
  k.box(0.302, 0.002, 0.108, { s: 'polymer', c: dark, r0: 0.003, at: [0, LH + 0.0002, -0.039] });
  const P = 0.0205, K0 = -0.1455, KW = 0.291, KZ = -0.0824; if (k.q > 0) k.box(0.29, 0.0025, 0.1, { s: 'plastic', c: key, r0: 0.002, at: [0, LH + 0.0012, -0.039] });
  k.fine(k => { const L = [];
    ROWS.forEach((row, r) => { const tot = row.reduce((n, q) => n + q[1], 0), u = KW / tot; let x = K0; for (const [c, w, red] of row) { const W = w * u - 0.0024, z = KZ + r * P + (r ? 0.0022 : 0), D = r ? 0.0178 : 0.0146, g = new THREE.BoxGeometry(W, 0.0036, D), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) - Math.sign(p.getX(i)) * 0.0013); p.setZ(i, p.getZ(i) - Math.sign(p.getZ(i)) * 0.0013 - 0.0004); } g.computeVertexNormals(); g.setIndex([...g.index.array].filter((_, i) => i < 18 || i >= 24));      // (narrower on top than at the bottom, which nobody sees)
      const uv = g.attributes.uv; g.deleteAttribute('uv'); g.setAttribute('wuv', new THREE.BufferAttribute(new Float32Array(uv.count * 2).map((_, i) => uv.array[i] * W), 2)); g.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(p.count), 1));
      k.put(g, { s: 'plastic', c: red ? 0xa8402c : key, r: 0.46, at: [x + w * u / 2, LH + 0.0028, z] }); if (c) L.push([c, x + 0.0052, -z - 0.0018, 0.0058]); x += w * u; } });
    write(k, L, [0, LH + 0.0047, 0], [1, 0, 0], [0, 0, -1], 0.0008, { s: 'plastic', c: white, r: 0.6 });
    // (the lip, the trackpad's surround and two buttons, the lights by the hinge, the power button)
    k.ext(rrect(-0.0965, -0.155, 0.0185, 0.155, 0.005), 0.0016, { s: 'polymer', c: shell, holes: [rrect(-0.0935, -0.1515, 0.0155, 0.1515, 0.003)], rot: [0, 0, PI / 2], b: 0.0005, at: [0, LH + 0.0004, 0] });
    k.blk(0.108, 0.0014, 0.078, { s: 'polymer', c: dark, at: [0, LH + 0.0001, 0.0675] });
    for (const sx of [-1, 1]) k.blk(0.0475, 0.0022, 0.0125, { s: 'rubber', c: 0x262a2f, at: [sx * 0.0245, LH + 0.0006, 0.0965] });
    [['glowGrn'], ['glowAmb'], ['plastic', 0x3a3f44]].forEach(([s, c], i) => k.blk(0.0045, 0.0012, 0.0016, { s, c, at: [0.118 + i * 0.0085, LH + 0.0003, -0.1015] }));
    k.cyl(0.0042, 0.0022, { s: 'alu', c: 0x777c80, rot: [PI / 2, 0, 0], n: 12, at: [-0.135, LH + 0.0006, -0.1015] }); });
  k.blk(0.095, 0.0016, 0.054, { s: 'plastic', c: 0x2b2e33, r: 0.62, at: [0, LH + 0.0004, 0.0575] });
  k.fine(k => {
    // the left: a grille; the right: its sockets, each a dark hole with a metal lip; the front: the carrying handle on two lugs
    for (let i = 0; i < 9; i++) k.blk(0.0012, 0.0085, 0.0028, { s: 'rubber', c: 0x08090a, at: [-LW / 2 + 0.0003, LH / 2, -0.07 + i * 0.0062] });
    for (const [z, w, h, c] of [[-0.062, 0.0145, 0.0068, 0x1f4c9e], [-0.04, 0.0145, 0.0068, 0x1f4c9e], [-0.0135, 0.0165, 0.0112, 0x101214], [0.016, 0.009, 0.0038, 0x101214]]) { k.blk(0.0012, h, w, { s: 'alu', c: 0x8d9296, at: [LW / 2 - 0.0001, LH / 2, z] }); k.blk(0.0012, h - 0.002, w - 0.002, { s: 'rubber', c: 0x08090a, at: [LW / 2 + 0.0003, LH / 2, z] }); if (h > 0.005 && h < 0.01) k.blk(0.0014, 0.0016, w - 0.004, { s: 'plastic', c, at: [LW / 2 + 0.0004, LH / 2 + 0.0008, z] }); }
    for (const sx of [-1, 1]) k.blk(0.014, 0.0115, 0.016, { s: 'polymer', c: shell, at: [sx * 0.062, LH / 2, LD / 2 + 0.004] });
    k.tube([[-0.062, LH / 2, LD / 2 + 0.006], [-0.061, LH / 2, LD / 2 + 0.019], [-0.05, LH / 2, LD / 2 + 0.0245], [0.05, LH / 2, LD / 2 + 0.0245], [0.061, LH / 2, LD / 2 + 0.019], [0.062, LH / 2, LD / 2 + 0.006]], 0.0048, { s: 'rubber', c: 0x1b1d20, n: 14, rs: 6 });
  });
  // two hinges, and the lid open past upright with the screen's bezel
  for (const sx of [-1, 1]) k.cyl(0.0072, 0.062, { s: 'alu', c: 0x4a4e53, n: 14, rot: [0, PI / 2, 0], at: [sx * 0.098, LH - 0.0005, hz + 0.0036] });
  k.box(LW, 0.224, 0.012, { s: 'polymer', c: shell, r0: 0.006, b: 0.003, rot: LR, at: lid(0.112, 0) });
  k.ext(rrect(-0.158, -0.099, 0.158, 0.099, 0.004), 0.0015, { s: 'polymer', c: 0x121316, holes: [rrect(-0.1555, -0.0955, 0.1555, 0.0955, 0.002)], rot: [-a, PI / 2, 0], at: lid(0.11, 0.00675), b: 0.0005 });
  k.fine(k => {
    k.cyl(0.0022, 0.0015, { s: 'glass', at: lid(0.2165, 0.0063), rot: LR }); k.blk(0.0022, 0.0015, 0.001, { s: 'glowGrn', at: lid(0.2165, 0.0063, 0.008), rot: LR });
    for (const sx of [-1, 1]) { k.box(0.032, 0.032, 0.0156, { s: 'rubber', c: rub, r0: 0.007, b: 0.003, rot: LR, at: lid(0.2092, 0, sx * (LW / 2 - 0.0138)) }); k.blk(0.0055, 0.0115, 0.004, { s: 'rubber', c: 0x2a2d31, rot: LR, at: lid(0.2155, 0.0065, sx * 0.09) }); }
    // the lid's back: a raised panel with ribs in it, a maker's plate, and what's been stuck on it
    easy(() => k.box(0.262, 0.15, 0.0026, { s: 'polymer', c: 0x3a3d41, r0: 0.01, b: 0.001, rot: LR, at: lid(0.112, -0.0068) }));
    for (const y of [0.052, 0.061, 0.163, 0.172]) k.blk(0.236, 0.0038, 0.0026, { s: 'polymer', c: 0x2c2f33, rot: LR, at: lid(y, -0.0084) });
    const st = (x, y, w, h, c, L, cc, t, tw) => { k.blk(w, h, 0.0006, { s: 'plastic', c, r: 0.5, rot: LR, at: lid(y, -0.0083, x) }); write(k, L, lid(y, -0.00875, x), [-1, 0, 0], [0, ca, -sa], t, { s: 'plastic', c: cc, r: 0.5 }); };
    st(0.056, 0.128, 0.086, 0.034, 0xd9dcda, [['CANVEY I.T.', -0.0385, 0.0025, 0.0094], ['DO NOT TOUCH', -0.0385, -0.0115, 0.0086]], 0x22252a, 0.0013);
    st(-0.062, 0.095, 0.074, 0.03, 0xd6b01c, [['IF LOST', -0.0325, 0.0016, 0.008], ['CALL RONNIE', -0.0325, -0.0105, 0.008]], 0x1a1a1a, 0.0012);
    st(-0.082, 0.14, 0.036, 0.02, 0xb3201a, [['FRAGILE', -0.0155, -0.0026, 0.0058]], 0xf0ece0, 0.001);
  });
}
