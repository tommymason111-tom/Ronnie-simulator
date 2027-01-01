// RACE A MATE: THE TRACK (docs/modes/trolley.md). No three.js in here: the race (sim.js) runs on it in plain Node. Metres, x east, z south, y up, as the shop is once its aisles have been widened
// (js/levels/supermarket.js, lidlExterior.js). The lap, about 760 m and twice round: down the car park from the start (eight abreast), out of its bottom corner on to a lane, over the top and down
// through the wood, along the estuary (a ford, or the planks over it), round the boatyard, up past the allotments and between the garden walls, back in at the other side of the car park, through Lidl's
// front window, up and down the aisles, past the tills, and out of the doors to the line. Lidl is as it is, with a few things out of the way (CUTS: open.js) and barriers of ours in (RAILS: props.js)
const { hypot, min, max, floor, ceil, sqrt, atan2, abs } = Math;

// ---------------------------------------------------------------- what's solid: boxes [x0, z0, x1, z1], lines [xa, za, xb, zb, how thick], posts [x, z, how thick]
const BOX = [
  // the shop's own walls and what stands against them
  [-19.6, -15.5, -17.78, -6.2], [-19.6, -6.2, -18.47, -3.5], [-19.6, -3.5, -17.95, 3.5], [-19.6, 3.5, -18.47, 8.3], [-19.6, 8.3, -17.62, 13.9], [-19.6, 13.9, -18.47, 15],
  [-19.6, -15.6, 3.5, -13.92], [-19.6, 14.6, -9, 14.95], [-3.95, 14.6, 11.1, 14.95],
  // the aisles
  [-14.08, -3.83, -12.96, 3.83], [-8.96, -3.83, -7.84, 3.83], [-3.68, -3.83, -2.56, 3.83], [-8.95, -12.32, -7.85, -5.57], [-0.86, -12, 0.66, -6.18],
  [-0.48, -3.3, 0.48, -1.3], [-0.48, -0.85, 0.48, 1.15], [-0.48, 1.65, 0.48, 3.25], [2.5, -3.62, 3.6, 2.42], [2.66, -5.94, 3.6, -5.3], [2.84, -3.98, 3.6, -3.6],
  // the tills, the magazines
  [-7.26, 7.13, -6.42, 12.32], [-3.23, 7.13, -2.4, 12.32], [0.17, 7.13, 1.0, 12.32], [3.32, 8.28, 3.72, 12.5], [3.4, 11.88, 7.05, 12.52],
  // the foyer and the doors
  [10.9, 7.9, 11.1, 9.5], [10.9, 14.4, 11.1, 14.95], [10.9, 8.8, 14.75, 9.78], [14.28, 9, 14.75, 9.92], [14.28, 13.68, 14.75, 15], [11, 14.6, 14.75, 15], [11.22, 14.02, 11.98, 14.62],
  // the parked cars we go by, or between
  ...[[-17.57, 21.43], [-12.57, 21.43], [-10.07, 21.43], [-2.57, 21.43], [-15.07, 32.73], [-7.57, 32.73]].map(([x, z]) => [x - 0.95, z - 2.2, x + 0.95, z + 2.2]),
];
// (the bakery's wall of bins is at an angle)
const LINE_ = [[2.9, 2.4, 3.15, 3.5, 0.12], [3.15, 3.5, 6.08, 7.25, 0.12], [6.08, 7.25, 7.1, 7.92, 0.12], [7.1, 7.92, 10.3, 8.68, 0.12], [10.3, 8.68, 11, 8.7, 0.12]];
const POST = [[-12.82, 27.03, 0.34], [17.2, 17.38, 0.2], [17.2, 9.4, 0.2]];

// ---------------------------------------------------------------- our own barriers. k: what they are: 'crate' (blue bread crates, three up), 'board' (the red and white
// boards round the car park), 'tape' (queue barriers, inside). pts: from one end to the other
export const RAILS = [
  // inside: what would be a short cut from one aisle to another, shut
  { k: 'crate', pts: [[-13.45, 4.05], [-13.05, 7.7]] }, { k: 'tape', pts: [[-12.9, 7.8], [-8.75, 7.8]], own: 1 }, { k: 'crate', pts: [[-8.7, 7.75], [-7.3, 7.4]] },
  { k: 'crate', pts: [[-6.35, 7.35], [-3.3, 7.35]] }, { k: 'crate', pts: [[-6.35, 12.2], [-3.3, 12.2]] }, { k: 'crate', pts: [[-3.05, 12.55], [-3.45, 14.45]] },
  { k: 'crate', pts: [[-3.12, 4.0], [-2.85, 6.95]] }, { k: 'crate', pts: [[-8.4, -13.8], [-8.4, -12.5]] }, { k: 'crate', pts: [[-8.4, -5.4], [-8.4, -4.0]] },
  { k: 'crate', pts: [[-0.1, -13.8], [-0.1, -12.15]] }, { k: 'crate', pts: [[0.75, -6.05], [2.55, -5.6]] }, { k: 'crate', pts: [[3.12, -5.2], [3.12, -4.05]] },
  // out of the doors, right, and down the wide bit to the way out: the outside of it, and the inside
  { k: 'board', pts: [[14.85, 9.4], [17.95, 9.4], [22, 8.5], [27.5, 8.4], [32.6, 9.6], [36, 12.4], [37.7, 16.4], [37.9, 21], [37.9, 40], [37.4, 45], [36.4, 48.6], [37.3, 51.2]] },
  { k: 'board', pts: [[14.85, 14.25], [17.95, 14.1], [21, 14.5], [23.8, 16.2], [25.3, 19], [25.6, 22], [25.6, 40], [26.1, 45], [27.2, 48.6], [27.1, 52.9]] },
  // back in at the bottom left, and over to the window
  { k: 'board', pts: [[-42.3, 51.8], [-41.4, 46.1], [-36, 41.4], [-31.6, 36.2], [-29.2, 30.4], [-27, 26], [-23.6, 23.4], [-20.6, 23.4], [-18.9, 23.85]] },
  { k: 'board', pts: [[-37.5, 53.5], [-36.4, 51.4], [-30.4, 46.2], [-25.4, 40.6], [-22.2, 35.4], [-20.8, 32], [-18.9, 30.3], [-16.2, 30.2]] },
  { k: 'board', pts: [[-16.5, 23.5], [-13.6, 23.5]] }, { k: 'board', pts: [[-9.25, 19.1], [-9.05, 15.1]] },
  { k: 'board', pts: [[-16.2, 30.2], [-9.6, 30.2], [-5.6, 29.2], [-3, 26.8], [-2.6, 23.7]] }, { k: 'board', pts: [[-3.6, 19.1], [-3.8, 15.1]] },
  // THE BAKERY: straight on at the bottom of the veg, over a floor that's just been mopped, through what's left between the bread and the magazines
  { k: 'crate', pts: [[3.55, 7.6], [4.15, 7.6]] }, { k: 'crate', pts: [[3.55, 8.15], [4.15, 8.15]] },
];
const THICK = { crate: 0.27, board: 0.14, tape: 0.08 };
const RAIL_ = RAILS.flatMap(r => r.pts.slice(1).map((p, i) => [...r.pts[i], ...p, THICK[r.k]]));

// ---------------------------------------------------------------- what of the shop's is out of the way while there's a race on: boxes [x0, y0, z0, x1, y1, z1] (js/trolley/open.js)
export const CUTS = [
  [-14.5, 0.018, -12.6, -12.5, 2.62, -5.48],        // the freezer island, and the stack at its end
  [-3.95, 0.018, -12.6, -2.3, 2.2, -5.48],          // the second row of the middle aisle's bins, and its stack
  [-10.8, 0.018, 7.95, -8.62, 2.6, 12.75],          // the self-checkouts by the till, and their rail
  [-18.46, 0.018, 5.05, -12.86, 1.3, 7.96],         // the queue's rails
  [-8.0, 0.018, 10.45, -7.27, 1.6, 11.65], [-0.6, 0.018, 10.45, 0.165, 1.6, 11.65],      // two till chairs
  [-2.395, 0.018, 7.0, -1.6, 1.6, 8.4], [1.005, 0.018, 7.0, 1.8, 1.6, 8.4],              // the sweets by the tills
  [7.06, 0.018, 12.05, 10.88, 2.1, 12.36], [9.8, 0.018, 12.4, 10.82, 1.4, 14.55],        // the rails at the way out
  [10.78, -0.01, 9.5, 11.22, 2.4, 14.42], [12.6, 0.018, 12.3, 14.27, 1.7, 14.58],        // the wall onto the foyer, the baskets in it
  [14.2, 0.125, 9.92, 14.98, 2.6, 13.68], [17.2, 0.125, 9.75, 17.96, 1.3, 14.4],         // the doors, and the bollards outside them
  [-9, 0.125, 14.3, -3.95, 2.16, 15.02], [-9.15, 0.125, 15.1, -3.85, 3.612, 18.02],      // the front window, and the bollards and the post outside it
  [-17.75, 0.018, -2.4, -16.85, 1.3, -0.6], [-5.7, 0.018, 0.8, -4.7, 0.6, 1.8],          // somebody's trolley, somebody's basket
  [34.6, -0.009, 23.8, 36.7, 2.7, 25.9], [33.4, 2.4, 22.6, 37.9, 6.8, 27],                 // the trees down the side of the start...
  [25.6, -0.009, 44.3, 27.7, 2.7, 46.35], [24.4, 2.4, 43, 28.9, 6.8, 47.6], [34.6, -0.009, 44.3, 36.7, 2.7, 46.35], [33.4, 2.4, 43, 37.9, 6.8, 47.6],
  [25.4, -0.009, 45.6, 37.9, 2.6, 49.2],                                                    // ...and the hedge and the fence across the way out
];

// ---------------------------------------------------------------- the way round: a smooth line through these [x, z, how high], sampled every half metre
const ROUND = [[31.7, 22.5, 0], [31.7, 32, 0], [31.7, 42, 0], [32.2, 52, 0], [35, 61, 0.3], [42, 67.4, 0.9], [51.5, 69.5, 1.5], [60.5, 73, 2], [66, 80.5, 2.2], [67.4, 90, 2.1], [71, 100, 1.6], [77.4, 107.5, 0.8], [81, 117, -0.6], [77.5, 126.5, -2.1], [68.5, 132, -3.6], [63, 140, -5], [65.6, 149.4, -6.1], [74.5, 154.5, -6.9], [84, 158, -7.5], [91.5, 165, -8], [96.6, 174, -8.3], [95, 184, -8.4], [86.6, 190, -8.4],
  [76, 189.5, -8.4], [62, 186, -8.3], [46, 187, -8.2], [30, 192, -8.2], [14, 194, -8.2], [-2, 191, -8.2], [-18, 189.4, -8.2], [-34, 193, -8.2], [-50, 197.6, -8.2], [-64, 197, -8.1], [-75, 191, -7.8], [-79.6, 181, -7.4], [-75, 171.4, -6.9], [-65.6, 166.4, -6.4], [-60.6, 158.6, -5.9], [-64.6, 150, -5.3], [-74, 145, -4.7], [-82.4, 137.6, -4], [-85, 127, -3.3], [-80.4, 117, -2.6], [-71, 110.6, -2], [-63.4, 103.4, -1.5], [-60.6, 93.6, -1], [-58.6, 84, -0.6], [-53, 76, -0.3], [-44.4, 72, -0.1], [-39.8, 65, 0], [-40.6, 56, 0], [-37.6, 47.8, 0], [-30.4, 40.6, 0], [-26.6, 33.4, 0], [-24, 28.8, 0],
  [-20.6, 26.6, 0], [-17, 25.7, 0], [-12.4, 25.3, 0], [-8.8, 23.9, 0], [-6.9, 21, 0], [-6.5, 17.4, 0], [-7.2, 14.1, 0], [-10.2, 11.3, 0], [-13.8, 9, 0], [-15.8, 6, 0], [-16.05, 2, 0], [-16.05, -3, 0],
  [-15.9, -6.4, 0], [-14.9, -8.8, 0], [-13.3, -9.6, 0], [-11.8, -8.6, 0], [-11, -6.2, 0], [-10.95, -3, 0], [-10.95, 1, 0], [-10.8, 3.6, 0], [-9.9, 5.3, 0], [-8.4, 5.75, 0], [-6.8, 5.2, 0], [-5.9, 3.6, 0], [-5.75, 1, 0], [-5.75, -3, 0], [-5.6, -6.4, 0], [-4.8, -8.8, 0], [-3.35, -9.6, 0], [-2.05, -8.7, 0], [-1.6, -6.4, 0], [-1.52, -3, 0], [-1.52, 2, 0],
  [-1.4, 5.4, 0], [-1.12, 8.2, 0], [-1.05, 11.2, 0], [-0.1, 13.1, 0], [2.4, 13.6, 0], [6.4, 13.5, 0], [10, 12.5, 0], [12.8, 11.9, 0], [16, 11.8, 0], [20.5, 11.7, 0], [25.4, 11.9, 0], [29.2, 13.6, 0], [31.3, 17, 0]];
// what it's like from each place on (the first one's the top of the lane): road: how wide the good bit is either side of the line, wall: how far off what's solid is; k: what you're on; L, R: what's down each side
// (look.js draws them): hedge, bank (a grassy one with roots in it), rail (posts and a rail), stones (the sea wall), boats, plot (allotment fencing), brick (garden walls)
export const PARTS = [
  { at: [32.2, 52], id: 'lane', road: 3, wall: 4.7, k: 1, L: 'hedge', R: 'hedge' }, { at: [67.4, 90], id: 'wood', road: 2.7, wall: 4.4, k: 2, L: 'bank', R: 'bank' }, { at: [95, 184], id: 'shore', road: 2.9, wall: 4.4, k: 1, L: 'stones', R: 'bank' },
  { at: [-64, 197], id: 'yard', road: 2.8, wall: 3.9, k: 2, L: 'boats', R: 'boats' }, { at: [-64.6, 150], id: 'plots', road: 2.5, wall: 3.9, k: 2, L: 'plot', R: 'plot' }, { at: [-58.6, 84], id: 'walls', road: 2.3, wall: 2.55, k: 1, L: 'brick', R: 'brick' }, { at: [-39.6, 52], id: 'park', road: 9, wall: 9, k: 0 },
];
// ways of your own, from one place on it to another: [name, how it's marked, points]. gamble: narrow or slippery, and quicker if you get it right. k: what's under you; wall: how far off its sides are
const WAYS = [
  { id: 'mud', gamble: 1, k: 4, wall: 1.3, L: 'bank', R: 'bank', pts: [[80.8, 118.6], [80.4, 127], [78.6, 136], [77.2, 145], [79.4, 156.4]] },
  { id: 'shingle', gamble: 1, k: 5, wall: 1.35, L: 'boats', R: 'boats', pts: [[-55.6, 198], [-61.4, 192], [-64.4, 184], [-64.6, 175], [-61.6, 163]] },
  { id: 'beans', gamble: 1, k: 6, wall: 1.25, L: 'plot', R: 'plot', pts: [[-71.6, 146.6], [-74.4, 139], [-74.4, 130], [-71.6, 121], [-65.6, 105.6]] },
  { id: 'bread', gamble: 1, pts: [[-1.52, 3], [-0.4, 4.9], [2, 5.7], [4.35, 6.75], [5.7, 8.35], [8.2, 10.1], [11, 11.3], [13.6, 11.8]] },
  { id: 'till', gamble: 0, pts: [[-1.52, 3.4], [-0.7, 5.6], [1.5, 7], [2.15, 9], [2.2, 11.4], [3.6, 13.3], [6.4, 13.5], [8.6, 13.1]] },
  { id: 'veg', gamble: 0, pts: [[-1.7, -6.8], [-1.1, -4.9], [0.6, -4.1], [1.45, -2.4], [1.5, 0.6], [1.35, 3], [1.4, 5], [1.7, 7], [2.15, 9], [2.2, 11.4], [3.6, 13.3], [6.4, 13.5], [8.6, 13.1]] },
  { id: 'vegbread', gamble: 1, pts: [[-1.7, -6.8], [-1.1, -4.9], [0.6, -4.1], [1.45, -2.4], [1.5, 0.6], [1.7, 3.4], [2.8, 5.2], [4.35, 6.75], [5.7, 8.35], [8.2, 10.1], [11, 11.3], [13.6, 11.8]] },
];
const STEP = 0.5;
// (a Catmull-Rom line through points, evenly stepped)
function smooth(P, loop) {
  const n = P.length, at = (i) => (loop ? P[(i + n) % n] : P[max(0, min(n - 1, i))]), fine = [];
  for (let i = 0; i < (loop ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < 24; k++) { const t = k / 24, q = (j) => (a[j] === undefined ? 0 : 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)); fine.push([q(0), q(1), q(2)]); } }
  fine.push(loop ? fine[0].slice() : P[n - 1].slice());
  let len = 0; const S = [0]; for (let i = 1; i < fine.length; i++) S.push(len += hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const m = Math.round(len / STEP), out = []; let j = 0; for (let i = 0; i < (loop ? m : m + 1); i++) { const s = i * len / m; while (j < S.length - 2 && S[j + 1] < s) j++; const u = (s - S[j]) / (S[j + 1] - S[j] || 1); out.push({ x: fine[j][0] + (fine[j + 1][0] - fine[j][0]) * u, z: fine[j][1] + (fine[j + 1][1] - fine[j][1]) * u, y: fine[j][2] + (fine[j + 1][2] - fine[j][2]) * u }); }
  return { pts: out, len };
}
// which way it goes at each step, how sharply it bends, and how far to what's solid on either side
function measure(L, loop) {
  const P = L.pts, n = P.length, at = (i) => P[loop ? (i + n) % n : max(0, min(n - 1, i))];
  for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i + 1), d = hypot(b.x - a.x, b.z - a.z) || 1; P[i].tx = (b.x - a.x) / d; P[i].tz = (b.z - a.z) / d; }
  for (let i = 0; i < n; i++) { const a = at(i - 3), b = at(i + 3); P[i].bend = (a.tx * b.tz - a.tz * b.tx) / (6 * L.len / (loop ? n : n - 1)); }      // (over 0: to the right)
  for (const p of P) { p.r = side(p, 1); p.l = side(p, -1); }
}
// (right is (-tz, tx): x east and z south, seen from above with north up)
function side(p, s) { for (let d = 0.2; d < 6; d += 0.1) if (touches(p.x - p.tz * s * d, p.z + p.tx * s * d, 0.05)) return d; return 6; }

// ---------------------------------------------------------------- what's near a spot: everything solid in squares of a metre and a half
const CELL = 1.5, X0 = -112, Z0 = -17, NX = ceil((114 - X0) / CELL), NZ = ceil((216 - Z0) / CELL), REACH = 0.75, NONE = [], CELLS = new Array(NX * NZ).fill(NONE);
export const SOLID = [];
function solid(s) { SOLID.push(s); const b = s.b, r = REACH + (s.t === 1 ? b[4] : s.t === 2 ? b[2] : 0), x0 = s.t === 2 ? b[0] : min(b[0], b[2]), x1 = s.t === 2 ? b[0] : max(b[0], b[2]), z0 = s.t === 2 ? b[1] : min(b[1], b[3]), z1 = s.t === 2 ? b[1] : max(b[1], b[3]);
  for (let i = max(0, floor((x0 - r - X0) / CELL)); i <= min(NX - 1, floor((x1 + r - X0) / CELL)); i++) for (let j = max(0, floor((z0 - r - Z0) / CELL)); j <= min(NZ - 1, floor((z1 + r - Z0) / CELL)); j++) { const q = j * NX + i; if (CELLS[q] === NONE) CELLS[q] = [s]; else CELLS[q].push(s); } }
for (const b of BOX) solid({ t: 0, b }); for (const b of [...LINE_, ...RAIL_]) solid({ t: 1, b }); for (const b of POST) solid({ t: 2, b });
// (what's taller than the camera goes: the shop's own walls and what's stood against them. The tills, the barriers and the cars it looks over)
export const TALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 13, 23, 24, 25, 26, 27, 28, 29, 30].map(i => BOX[i]);
// (and what the camera keeps out of besides: the long shelves, two metres high, the crisps by the bakery, and the tall one of the parked cars. Apart from TALL because what's seen from where was worked out with that: thin.js)
export const HIGH = [...TALL, BOX[9], BOX[10], BOX[11], [3.05, -3.62, 3.6, 2.42], BOX[34]];
export const near = (x, z) => { const i = floor((x - X0) / CELL), j = floor((z - Z0) / CELL); return i < 0 || j < 0 || i >= NX || j >= NZ ? NONE : CELLS[j * NX + i]; };
// how deep a round thing of this size is into a solid one, and which way is out: into HIT. false: it isn't touching
export const HIT = { d: 0, x: 0, z: 0 };
export function into(s, x, z, r) {
  const b = s.b; let px, pz, rr = r;
  if (s.t === 0) { if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) { const L = x - b[0], R = b[2] - x, U = z - b[1], D = b[3] - z, m = min(L, R, U, D); HIT.d = m + r; HIT.x = m === L ? -1 : m === R ? 1 : 0; HIT.z = m === L || m === R ? 0 : m === U ? -1 : 1; return true; } px = max(b[0], min(b[2], x)); pz = max(b[1], min(b[3], z)); }
  else if (s.t === 1) { const dx = b[2] - b[0], dz = b[3] - b[1], t = max(0, min(1, ((x - b[0]) * dx + (z - b[1]) * dz) / (dx * dx + dz * dz || 1))); px = b[0] + dx * t; pz = b[1] + dz * t; rr += b[4]; } else { px = b[0]; pz = b[1]; rr += b[2]; }
  const dx = x - px, dz = z - pz, q = dx * dx + dz * dz; if (q >= rr * rr) return false; const d = sqrt(q) || 1e-6; HIT.d = rr - d; HIT.x = dx / d; HIT.z = dz / d; return true;
}
export function touches(x, z, r) { for (const s of near(x, z)) if (into(s, x, z, r)) return true; return false; }

export const MAIN = smooth(ROUND, true), LAP = MAIN.len, N = MAIN.pts.length;
// how far round the lap the nearest bit of it is to a spot
const nearest = (x, z) => { let b = 0, d = 1e9; MAIN.pts.forEach((q, i) => { const e = (q.x - x) * (q.x - x) + (q.z - z) * (q.z - z); if (e < d) { d = e; b = i; } }); return b; };
const FROM = PARTS.map(p => nearest(...p.at)); for (let i = 0; i < N; i++) { let k = -1; for (let j = 0; j < FROM.length; j++) if (i >= FROM[j]) k = j; const a = PARTS[k], p = MAIN.pts[i]; p.part = k; if (!a) { p.road = p.wall = 9; p.k = 0; continue; } const b = PARTS[k - 1] || { road: 5, wall: 5.2 }, u = min(1, (i - FROM[k]) * STEP / 8); p.road = b.road > 8 ? a.road : b.road + (a.road - b.road) * u; p.wall = a.wall > 8 ? 9 : b.wall + (a.wall - b.wall) * u; p.k = a.k; }
const OUT0 = FROM[0], OUT1 = FROM[FROM.length - 1], ways = WAYS.map(w => { const L = smooth(w.pts, false), a = nearest(...w.pts[0]), b = nearest(...w.pts[w.pts.length - 1]), n = L.pts.length - 1; L.pts.forEach((p, i) => { p.y = MAIN.pts[a].y + (MAIN.pts[b].y - MAIN.pts[a].y) * i / n; p.road = p.wall = w.wall || 9; p.k = w.k || 0; p.part = -1; }); return { ...w, ...L, i0: a, i1: b }; });

// ---------------------------------------------------------------- the ground. By the shop: the tarmac (0), the paving (0.12 up) with a ramp each way at the window and at the doors. Out of the car park it's worked out once,
// every half metre: as high as the track is near it, and what you're on (KIND); land.js has how the fields and the shore round it go
export const KIND = [{ n: 'floor', top: 1 }, { n: 'road', top: 1.95 }, { n: 'track', top: 1.78 }, { n: 'grass', top: 1.05, grip: 7 }, { n: 'mud', top: 1.12, grip: 5, slow: 1 }, { n: 'shingle', top: 1.06, grip: 6, slow: 1 }, { n: 'soil', top: 1.12, grip: 6.5, slow: 1 }, { n: 'water', top: 0.86, grip: 7 }];
const ramp = (v, a, b) => max(0, min(1, (v - a) / (b - a))), G = 0.5; export const LAND = { x0: -112, z0: 40, nx: 452, nz: 352, step: G, h: null, k: null, d: null };
// planks up and off the end of: [x, z, which way (as three.js turns it), how long, how wide, how high]; water across the way: [x, z, how far along it, half]
const jumpAt = (s, o, len, w, h, back = 0) => { const p = MAIN.pts[(s + N) % N], n = hypot(p.tx, p.tz) || 1; return { x: p.x - p.tz / n * o - p.tx * back, z: p.z + p.tx / n * o - p.tz * back, a: atan2(p.tx, p.tz), sx: p.tx / n, sz: p.tz / n, len, w, h, i: s, o }; };
export const JUMPS = [], FORD = { i: 0, half: 2.6, x: 0, z: 0 };
{ const P = MAIN.pts, n = N; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], d = hypot(b.x - a.x, b.z - a.z) || 1; P[i].tx = (b.x - a.x) / d; P[i].tz = (b.z - a.z) / d; }
  const f = FORD.i = nearest(10, 194); FORD.x = P[f].x; FORD.z = P[f].z; FORD.tx = P[f].tx; FORD.tz = P[f].tz; JUMPS.push(jumpAt(f - 11, 1.25, 3, 2.3, 0.62), jumpAt(nearest(73, 103), 0, 2.2, 5.6, 0.34)); }
function lay() {
  const { x0, z0, nx, nz } = LAND, n = nx * nz, h = LAND.h = new Float32Array(n), K = LAND.k = new Uint8Array(n), D = LAND.d = new Float32Array(n).fill(99), hs = new Float32Array(n), ds = new Float32Array(n).fill(99), ks = new Uint8Array(n), R = 10;
  const put = (P, i0, i1, d_, h_, k_, side) => { for (let i = i0; i <= i1; i++) { const p = P[i], a = max(0, ceil((p.x - R - x0) / G)), b = min(nx - 1, floor((p.x + R - x0) / G)), c = max(0, ceil((p.z - R - z0) / G)), e = min(nz - 1, floor((p.z + R - z0) / G)); for (let j = c; j <= e; j++) for (let q = a; q <= b; q++) { const X = x0 + q * G - p.x, Z = z0 + j * G - p.z, d = X * X + Z * Z, o = j * nx + q; if (d < d_[o]) { d_[o] = d; h_[o] = p.y; k_[o] = side ? p.k : sqrt(d) < p.road ? p.k : 3; } } } };
  D.fill(1e4); ds.fill(1e4); put(MAIN.pts, max(0, OUT0 - 44), min(N - 1, OUT1 + 30), D, h, K, false); for (const w of ways) if (w.k) put(w.pts, 0, w.pts.length - 1, ds, hs, ks, true);
  for (let o = 0; o < n; o++) { const dm = D[o] = sqrt(D[o]), d2 = sqrt(ds[o]); if (d2 < 99) { const a = 1 / (0.15 + max(0, dm - 2.4)) ** 2, b = 1 / (0.15 + max(0, d2 - 1)) ** 2; h[o] = dm > 98 ? hs[o] : (h[o] * a + hs[o] * b) / (a + b); if (d2 < 1.15 && (K[o] === 3 || dm > 90)) K[o] = ks[o]; else if (dm > 90) K[o] = 3; D[o] = min(dm, d2 + 1.6); } }
}
lay();
const inFord = (x, z) => { const u = (x - FORD.x) * FORD.tx + (z - FORD.z) * FORD.tz, v = (z - FORD.z) * FORD.tx - (x - FORD.x) * FORD.tz; return abs(v) < 7 && abs(u) < FORD.half + 0.9 ? FORD.half + 0.9 - abs(u) : 0; };
// (how high a plank is, over a spot: it goes up along it and stops dead at the end)
const plank = (x, z) => { let y = 0; for (const j of JUMPS) { const X = x - j.x, Z = z - j.z, u = X * j.sx + Z * j.sz; if (u < 0 || u > j.len || abs(Z * j.sx - X * j.sz) > j.w / 2) continue; const t = u / j.len; y = max(y, j.h * t * (0.6 + 0.4 * t)); } return y; };
export const out = (x, z) => z > 46 || x < -33.5;
export function groundY(x, z, bare = false) {      // (bare: without the planks)
  if (out(x, z)) { const L = LAND, u = (x - L.x0) / G, v = (z - L.z0) / G; if (u < 0 || v < 0 || u >= L.nx - 1 || v >= L.nz - 1) return 0; const i = floor(u), j = floor(v), a = u - i, b = v - j, o = j * L.nx + i, h = L.h; let y = (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + L.nx] * (1 - a) + h[o + L.nx + 1] * a) * b; const f = inFord(x, z); if (f) y -= 0.30 * min(1, f / 1.1); return bare ? y : y + plank(x, z); }
  if (z > 14 && x < 10) return 0.125 * ramp(z, 14.05, 14.75) * (1 - ramp(z, 17.95, 19.05));
  if (x > 13 && z < 18) return 0.125 * ramp(x, 13.95, 14.65) * (1 - ramp(x, 17.85, 18.95));
  return 0;
}
// what's under you: a number in KIND
export function under(x, z) { if (!out(x, z)) return 0; if (plank(x, z)) return 2; if (inFord(x, z) > 0.7) return 7; const L = LAND, i = Math.round((x - L.x0) / G), j = Math.round((z - L.z0) / G); return i < 0 || j < 0 || i >= L.nx || j >= L.nz ? 3 : L.k[j * L.nx + i]; }

// ---------------------------------------------------------------- what's down each side out there: a line this far from the middle, all the way along, with a way through wherever another way goes. SIDES: [{ k, pts: [[x, y, z], ...], s: which side }]
export const SIDES = [];
{ const lines = [{ P: MAIN.pts, a: OUT0, b: OUT1, w: null }, ...ways.filter(w => w.k).map(w => ({ P: w.pts, a: 0, b: w.pts.length - 1, w }))];
  const clear = (x, z, me) => lines.every(L => { if (L === me) return true; for (let i = max(0, L.a - 24); i <= min(L.P.length - 1, L.b + 24); i++) { const p = L.P[i]; if ((p.x - x) ** 2 + (p.z - z) ** 2 < (min(p.wall, 5.2) - 0.05) ** 2) return false; } return true; });
  for (const L of lines) for (const s of [-1, 1]) { let run = null, kind = ''; const shut = () => { if (run && run.length > 1) SIDES.push({ k: kind, pts: run, s, way: L.w ? L.w.id : '' }); run = null; };
    for (let i = L.a; i <= L.b; i++) { const p = L.P[i], q = L.P[max(0, i - 1)], n = L.P[min(L.P.length - 1, i + 1)], d = hypot(n.x - q.x, n.z - q.z) || 1, tx = (n.x - q.x) / d, tz = (n.z - q.z) / d, k = L.w ? L.w[s < 0 ? 'L' : 'R'] : (PARTS[p.part] || {})[s < 0 ? 'L' : 'R'], x = p.x - tz * s * p.wall, z = p.z + tx * s * p.wall; if (!k || !clear(x, z, L)) { shut(); continue; } if (k !== kind) { const e = run && run[run.length - 1]; shut(); run = e ? [e] : []; kind = k; } (run = run || []).push([x, groundY(x, z), z, i]); }
    shut(); }
  for (const w of SIDES) for (let i = 0; i < w.pts.length - 1; i += 2) { const a = w.pts[i], b = w.pts[min(w.pts.length - 1, i + 2)]; solid({ t: 1, b: [a[0], a[2], b[0], b[2], 0.16], y: 1 }); } }
measure(MAIN, true);
// the other ways: where each leaves the lap and comes back to it, and how far round the lap you are along it
export const SIDE = ways.map(w => { measure(w, false); const a = w.i0 * LAP / N, b = w.i1 * LAP / N; return { ...w, from: a, to: b, saves: b - a - w.len }; });
const WINDOW = 5;
// how far round the lap a spot is, given about how far round it was (from): only what's within a few metres of that along the track, so nobody's ever put on
// the next aisle's bit of it. off: how far from the line, which: 0 the lap itself, or 1 on for one of the other ways
export const AT = { s: 0, off: 0, which: 0, i: 0 };
export function along(x, z, from) {
  let best = 1e9; const k = LAP / N, c = Math.round(from / k), w = ceil(WINDOW / k); AT.s = from;
  for (let j = -w; j <= w; j++) { const i = ((c + j) % N + N) % N, p = MAIN.pts[i], e = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z); if (e < best) { best = e; const u = (x - p.x) * p.tx + (z - p.z) * p.tz; AT.s = i * k + u; AT.which = 0; AT.i = i; } }
  SIDE.forEach((L, n) => { if (from < L.from - 2 || from > L.to + 2) return; const m = L.pts.length - 1, q = (L.to - L.from) / m, lo = max(0, floor((from - WINDOW - L.from) / q)), hi = min(m, ceil((from + WINDOW - L.from) / q)); for (let i = lo; i <= hi; i++) { const p = L.pts[i], e = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z); if (e < best - 0.04) { best = e; const u = max(-0.3, min(0.3, (x - p.x) * p.tx + (z - p.z) * p.tz)); AT.s = L.from + i * q + u * q / (L.len / m); AT.which = n + 1; AT.i = i; } } });
  AT.off = sqrt(best); AT.s = ((AT.s % LAP) + LAP) % LAP; return AT;
}
export const pointAt = (s, L = MAIN) => { const n = L.pts.length, i = L === MAIN ? ((Math.round(s / LAP * n) % n) + n) % n : max(0, min(n - 1, Math.round(s / L.len * (n - 1)))); return L.pts[i]; };

// the grid: eights, each a bit behind the one beside it, everybody facing south, down the car park (a: which way, as three.js turns it: 0 is south)
export const START = { x: 31.7, z: 22.5, w: 12.2, a: 0 };
export const grid = (i) => ({ x: START.x + ((i % 8) - 3.5) * 1.3 * (i & 8 ? -1 : 1), z: START.z - 1.1 - (i % 8) * 0.26 - floor(i / 8) * 2, a: START.a });

// ---------------------------------------------------------------- food: rows across the track, [x, z]: by hand in the shop, and out there so far round (m) and this far to the right of the middle
const row = (x, z, L) => { const p = MAIN.pts[nearest(x, z)]; return L.map(o => [+(p.x - p.tz * o).toFixed(2), +(p.z + p.tx * o).toFixed(2)]); }, way = (id, u) => { const L = SIDE.find(w => w.id === id).pts, p = L[Math.round((L.length - 1) * u)]; return [+p.x.toFixed(2), +p.z.toFixed(2)]; };
export const PADS = [...row(45, 68.4, [-2.1, -0.7, 0.7, 2.1]), ...row(68, 93, [-1.7, 0, 1.7]), way('mud', 0.45), ...row(82, 157.4, [-1.5, 0, 1.5]), ...row(60, 186, [-1.6, 0, 1.6]), ...row(-6, 190, [-1.6, 0, 1.6]), ...row(-78, 185, [-1.5, 0, 1.5]), way('shingle', 0.5), ...row(-84.6, 130, [-1.4, 0, 1.4]), way('beans', 0.5), ...row(-60.4, 91, [-1.2, 0, 1.2]), ...row(-25, 30.6, [-1.6, 0, 1.6]),
  [-16.9, 1.2], [-16.05, 1.2], [-15.2, 1.2], [-6.6, 0.6], [-5.75, 0.6], [-4.9, 0.6], [1.5, -0.2], [-1.52, 0.2], [8.8, 12.4], [8.8, 13.4]];
// things you can go straight through (it slows you a bit): [what, x, z]. They're back on their feet a while after
const by = (k, x, z, L) => row(x, z, L).map(q => [k, ...q]);
export const SOFT = [['roll', -9.9, 12.9], ['roll', -9.2, 13.3], ['cereal', -14.6, 5.2], ['cereal', -14.2, 5.9], ['crisps', -12.3, -11.9], ['crisps', -11.5, -12.2], ['crisps', -13.1, -12.2], ['roll', -9.9, 4.5], ['cereal', -7.3, 6.5], ['cereal', -8.1, 6.6], ['crisps', -4.3, -11.8], ['crisps', -3.4, -12.1], ['roll', -5.1, -11.6],
  ['sign', 2.3, 5.1], ['sign', 6.6, 8.75], ['roll', 6.2, 13], ['roll', 9.4, 13.9], ['cereal', 12.2, 13.2], ['cone', 22.6, 14.7], ['cone', 24.8, 16.4], ['cone', 26.2, 19], ['cone', -8.7, 27.6], ['cone', -6.6, 26.6], ['cone', -5.2, 25],
  ...by('cone', 32.4, 53.5, [-3.6, 3.6]), ...by('cone', 62, 74.4, [2.9]), ...by('cone', 80.6, 119.6, [2.6]), ...by('cone', 95.6, 172, [-2.8]), ...by('cone', 96.8, 178, [-2.9]), ...by('cone', -78.6, 185.6, [-2.9]), ...by('cone', -79.4, 178, [-2.7]), ...by('crisps', -60.8, 157, [1.9]), ...by('cereal', -78, 142, [1.9]), ...by('roll', -47, 73, [1.3]), ...by('roll', -34, 44, [-2.4]), ...by('cone', -28.6, 37, [2.6])];
// the floor that's just been mopped
export const WET = [[3.6, 6.1, 1.5], [5.2, 7.7, 1.15]];
