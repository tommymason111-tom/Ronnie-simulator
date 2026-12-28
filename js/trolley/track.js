// TROLLEY RACING: THE TRACK (docs/modes/trolley.md). Lidl as it is, with a few things out of the way (CUTS: js/trolley/open.js) and barriers of ours in
// (RAILS: view.js draws them). No three.js in here: the race (sim.js) runs on it in plain Node. Metres, x east, z south, as the shop is once its aisles
// have been widened (js/levels/supermarket.js, lidlExterior.js).
// The lap: the start's on the tarmac at the bottom of the car park, going west; up its left side, in between the parked cars, through the front window,
// up the wine aisle, round where the freezers were, down, up, round and down the other aisles, past the tills, out of the doors, and round the car park.
const { hypot, min, max, floor, ceil, sqrt, atan2 } = Math;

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
  ...[[-17.57, 21.43], [-12.57, 21.43], [-10.07, 21.43], [-2.57, 21.43], [-15.07, 32.73], [-7.57, 32.73], [-12.57, 37.53]].map(([x, z]) => [x - 0.95, z - 2.2, x + 0.95, z + 2.2]),
];
// (the bakery's wall of bins is at an angle)
const LINE_ = [[2.9, 2.4, 3.15, 3.5, 0.12], [3.15, 3.5, 6.08, 7.25, 0.12], [6.08, 7.25, 7.1, 7.92, 0.12], [7.1, 7.92, 10.3, 8.68, 0.12], [10.3, 8.68, 11, 8.7, 0.12]];
const POST = [[-12.82, 27.03, 0.34], [2.18, 42.43, 0.34], [-12.82, 42.43, 0.34], [17.6, 42.43, 0.34], [17.2, 17.38, 0.2], [17.2, 9.4, 0.2]];

// ---------------------------------------------------------------- our own barriers. k: what they are: 'crate' (blue bread crates, three up), 'board' (the red and white
// boards round the car park), 'tape' (queue barriers, inside). pts: from one end to the other
export const RAILS = [
  // inside: what would be a short cut from one aisle to another, shut
  { k: 'crate', pts: [[-13.45, 4.05], [-13.05, 7.7]] }, { k: 'tape', pts: [[-12.9, 7.8], [-8.75, 7.8]], own: 1 }, { k: 'crate', pts: [[-8.7, 7.75], [-7.3, 7.4]] },
  { k: 'crate', pts: [[-6.35, 7.35], [-3.3, 7.35]] }, { k: 'crate', pts: [[-6.35, 12.2], [-3.3, 12.2]] }, { k: 'crate', pts: [[-3.05, 12.55], [-3.45, 14.45]] },
  { k: 'crate', pts: [[-3.12, 4.0], [-2.85, 6.95]] }, { k: 'crate', pts: [[-8.4, -13.8], [-8.4, -12.5]] }, { k: 'crate', pts: [[-8.4, -5.4], [-8.4, -4.0]] },
  { k: 'crate', pts: [[-0.1, -13.8], [-0.1, -12.15]] }, { k: 'crate', pts: [[0.75, -6.05], [2.55, -5.6]] }, { k: 'crate', pts: [[3.12, -5.2], [3.12, -4.05]] },
  // out of the doors and round: the outside of it...
  { k: 'board', pts: [[17.95, 9.55], [22, 8.6], [26.5, 9.4], [30.4, 12.4], [32.6, 17], [33.4, 23], [33.4, 35], [32.4, 40], [29.6, 43.3], [26.6, 44.75], [24.2, 45.9], [20, 46.25], [-18.4, 46.25], [-23.4, 45.2], [-26.6, 42.2], [-27.9, 37.5], [-27.9, 30], [-26.6, 25.8], [-23.6, 23.4], [-20.6, 23.4], [-18.9, 23.85]] },
  { k: 'board', pts: [[-16.5, 23.5], [-13.6, 23.5]] }, { k: 'board', pts: [[-9.25, 19.1], [-9.05, 15.1]] },
  // ...and the inside
  { k: 'board', pts: [[17.95, 13.95], [20.6, 15], [23.4, 17.8], [25, 22], [25.4, 28], [25.4, 34], [24.4, 38], [22, 40.2], [18.6, 40.6], [-16.2, 40.6]] },
  { k: 'board', pts: [[-18.9, 40.5], [-20, 39.5], [-20.5, 37.6], [-20.5, 32.6], [-20, 31], [-18.9, 30.3]] },
  { k: 'board', pts: [[-16.2, 30.2], [-9.6, 30.2], [-5.6, 29.2], [-3, 26.8], [-2.6, 23.7]] }, { k: 'board', pts: [[-3.6, 19.1], [-3.8, 15.1]] },
  // THE GAP: between the parked cars instead of all the way round the end of them. One trolley wide
  { k: 'board', pts: [[-18.9, 40.5], [-18.3, 38.6], [-18.05, 32], [-18.9, 30.3]] }, { k: 'board', pts: [[-16.2, 40.6], [-16.55, 38.8], [-16.55, 35.2]] }, { k: 'board', pts: [[-16.5, 30.6], [-16.2, 30.2]] },
  // THE BAKERY: straight on at the bottom of the veg, over a floor that's just been mopped, through what's left between the bread and the magazines
  { k: 'crate', pts: [[3.55, 7.25], [4.15, 7.25]] }, { k: 'crate', pts: [[3.55, 7.85], [4.15, 7.85]] },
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
  [-17.6, 0.018, 44.8, -16, 2.7, 45.75], [-18.9, 2.6, 43.2, -14.7, 6.8, 47.4],           // a tree that'd be stood on our side of the boards
];

// ---------------------------------------------------------------- the ground: the tarmac (0), the paving (0.12 up) with a ramp each way at the window and at the doors
const ramp = (v, a, b) => max(0, min(1, (v - a) / (b - a)));
export function groundY(x, z) {
  if (z > 14 && x < 10) return 0.125 * ramp(z, 14.05, 14.75) * (1 - ramp(z, 17.95, 19.05));
  if (x > 13 && z < 18) return 0.125 * ramp(x, 13.95, 14.65) * (1 - ramp(x, 17.85, 18.95));
  return 0;
}

// ---------------------------------------------------------------- the way round: a smooth line through these, sampled every half metre
const ROUND = [[-2, 43.4], [-9, 43.6], [-15, 43.6], [-19.6, 42.7], [-23, 39.8], [-24.4, 35], [-24, 30.4], [-21.4, 27.1], [-17, 25.7], [-12.4, 25.3], [-8.8, 23.9], [-6.9, 21], [-6.5, 17.4], [-7.2, 14.1], [-10.2, 11.3], [-13.8, 9], [-15.8, 6], [-16.05, 2], [-16.05, -3],
  [-15.9, -6.4], [-14.9, -8.8], [-13.3, -9.6], [-11.8, -8.6], [-11, -6.2], [-10.95, -3], [-10.95, 1], [-10.8, 3.6], [-9.9, 5.3], [-8.4, 5.75], [-6.8, 5.2], [-5.9, 3.6], [-5.75, 1], [-5.75, -3], [-5.6, -6.4], [-4.8, -8.8], [-3.35, -9.6], [-2.05, -8.7], [-1.6, -6.4], [-1.52, -3], [-1.52, 2],
  [-1.4, 5.4], [-1.12, 8.2], [-1.05, 11.2], [-0.1, 13.1], [2.4, 13.6], [6.4, 13.5], [10, 12.5], [12.8, 11.9], [16, 11.8], [20, 11.9], [24.2, 13.4], [27.4, 17], [29.2, 22], [29.6, 28], [29.4, 34], [27.8, 39.4], [24, 42.8], [18, 43.6], [10, 43.4]];
// ways of your own, from one place on it to another: [name, how it's marked, points]. gamble: narrow or slippery, and quicker if you get it right
const WAYS = [
  { id: 'gap', gamble: 1, pts: [[-11.5, 43.3], [-15.6, 42.7], [-17.2, 40.6], [-17.35, 37.5], [-17.3, 33], [-17.45, 30.2], [-16.2, 27.9], [-13.4, 26.3], [-11, 25.5]] },
  { id: 'bread', gamble: 1, pts: [[-1.52, 3], [-0.4, 4.9], [2, 5.7], [4.35, 6.75], [5.7, 8.35], [8.2, 10.1], [11, 11.3], [13.6, 11.8]] },
  { id: 'till', gamble: 0, pts: [[-1.52, 3.4], [-0.7, 5.6], [1.5, 7], [2.15, 9], [2.2, 11.4], [3.6, 13.3], [6.4, 13.5], [8.6, 13.1]] },
  { id: 'veg', gamble: 0, pts: [[-1.7, -6.8], [-1.1, -4.9], [0.6, -4.1], [1.45, -2.4], [1.5, 0.6], [1.35, 3], [1.4, 5], [1.7, 7], [2.15, 9], [2.2, 11.4], [3.6, 13.3], [6.4, 13.5], [8.6, 13.1]] },
  { id: 'vegbread', gamble: 1, pts: [[-1.7, -6.8], [-1.1, -4.9], [0.6, -4.1], [1.45, -2.4], [1.5, 0.6], [1.7, 3.4], [2.8, 5.2], [4.35, 6.75], [5.7, 8.35], [8.2, 10.1], [11, 11.3], [13.6, 11.8]] },
];
const STEP = 0.5;
// (a Catmull-Rom line through points, evenly stepped)
function smooth(P, loop) {
  const n = P.length, at = (i) => (loop ? P[(i + n) % n] : P[max(0, min(n - 1, i))]), fine = [];
  for (let i = 0; i < (loop ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < 24; k++) { const t = k / 24, q = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); fine.push([q(0), q(1)]); } }
  fine.push(loop ? fine[0].slice() : P[n - 1].slice());
  let len = 0; const S = [0]; for (let i = 1; i < fine.length; i++) S.push(len += hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const m = Math.round(len / STEP), out = []; let j = 0; for (let i = 0; i < (loop ? m : m + 1); i++) { const s = i * len / m; while (j < S.length - 2 && S[j + 1] < s) j++; const u = (s - S[j]) / (S[j + 1] - S[j] || 1); out.push({ x: fine[j][0] + (fine[j + 1][0] - fine[j][0]) * u, z: fine[j][1] + (fine[j + 1][1] - fine[j][1]) * u }); }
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
const CELL = 1.5, X0 = -34, Z0 = -17, NX = ceil((37 - X0) / CELL), NZ = ceil((50 - Z0) / CELL), REACH = 0.75;
export const SOLID = [...BOX.map(b => ({ t: 0, b })), ...[...LINE_, ...RAIL_].map(b => ({ t: 1, b })), ...POST.map(b => ({ t: 2, b }))];
const CELLS = Array.from({ length: NX * NZ }, () => []), NONE = [];
for (const s of SOLID) { const b = s.b, r = REACH + (s.t === 1 ? b[4] : s.t === 2 ? b[2] : 0), x0 = s.t === 2 ? b[0] : min(b[0], b[2]), x1 = s.t === 2 ? b[0] : max(b[0], b[2]), z0 = s.t === 2 ? b[1] : min(b[1], b[3]), z1 = s.t === 2 ? b[1] : max(b[1], b[3]);
  for (let i = max(0, floor((x0 - r - X0) / CELL)); i <= min(NX - 1, floor((x1 + r - X0) / CELL)); i++) for (let j = max(0, floor((z0 - r - Z0) / CELL)); j <= min(NZ - 1, floor((z1 + r - Z0) / CELL)); j++) CELLS[j * NX + i].push(s); }
// (what's taller than the camera goes: the shop's own walls and what's stood against them. The shelves, the tills, the barriers and the cars it looks over)
export const TALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 13, 25, 26, 27, 28, 29, 30].map(i => BOX[i]);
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

export const MAIN = smooth(ROUND, true), LAP = MAIN.len, N = MAIN.pts.length; measure(MAIN, true);
// the other ways: where each leaves the lap and comes back to it, and how far round the lap you are along it
export const SIDE = WAYS.map(w => { const L = smooth(w.pts, false); measure(L, false); const on = (p) => { let b = 0, d = 1e9; MAIN.pts.forEach((q, i) => { const e = hypot(q.x - p.x, q.z - p.z); if (e < d) { d = e; b = i; } }); return b * LAP / N; }; const a = on(L.pts[0]), b = on(L.pts[L.pts.length - 1]); return { id: w.id, gamble: w.gamble, ...L, from: a, to: b, saves: b - a - L.len }; });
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

// the grid: twos, behind the line, everybody facing west (a: which way, as three.js turns it: 0 is south, and this is a quarter turn to the west)
export const START = { x: -2, a: atan2(-1, 0) };
export const grid = (i) => ({ x: START.x + 1.5 + floor(i / 2) * 1.65 + (i % 2) * 0.8, z: i % 2 ? 44.95 : 43.35, a: START.a });

// ---------------------------------------------------------------- food: rows across the track, as [how far round is worked out from where they are] places
export const PADS = [[-18.6, 44.6], [-19, 43.1], [-19.4, 41.7], [-16.9, 1.2], [-16.05, 1.2], [-15.2, 1.2], [-11.8, -1.4], [-10.95, -1.4], [-10.1, -1.4], [-6.6, 0.6], [-5.75, 0.6], [-4.9, 0.6], [1.5, -0.2], [-1.52, 0.2], [8.8, 12.4], [8.8, 13.4], [27.6, 21.6], [29, 22.2], [30.4, 22.8], [31.8, 23.4], [12, 42.2], [12, 43.5], [12, 44.8]];
// things you can go straight through (it slows you a bit): [what, x, z]. They're back on their feet a while after
export const SOFT = [['roll', -17.35, 34.6], ['roll', -9.9, 12.9], ['roll', -9.2, 13.3], ['cereal', -14.6, 5.2], ['cereal', -14.2, 5.9], ['crisps', -12.3, -11.9], ['crisps', -11.5, -12.2], ['crisps', -13.1, -12.2], ['roll', -9.9, 4.5], ['cereal', -7.3, 6.5], ['cereal', -8.1, 6.6], ['crisps', -4.3, -11.8], ['crisps', -3.4, -12.1], ['roll', -5.1, -11.6],
  ['sign', 2.3, 5.1], ['sign', 6.6, 8.75], ['roll', 6.2, 13], ['roll', 9.4, 13.9], ['cone', 20.4, 13.2], ['cone', 22.4, 14.6], ['cone', 24.3, 17], ['cone', 25.7, 20], ['cone', 26.1, 23.4], ['cone', -20.8, 40.6], ['cone', -21.3, 38], ['cone', -21.3, 32.6], ['cone', -20.8, 30.2], ['cereal', 12.2, 13.2], ['roll', -15.4, 28.6], ['cone', -8.7, 27.6], ['cone', -6.6, 26.6], ['cone', -5.2, 25]];
// the floor that's just been mopped
export const WET = [[3.6, 6.1, 1.5], [5.2, 7.7, 1.15]];
