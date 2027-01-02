// DYLAN'S DINGERS, where the camera goes (js/garage3d.js view, corner): every part of a car somebody might be picking, for all 64 of them, and each of the menu's tabs' own corner of the workshop. No three.js.
// HE'S ALWAYS IN SIGHT (the owner: "standing at the back behind the car on the right"): in every one of them his head and shoulders are clear of the car, whoever's driving it and the edges, with room over his head
// for what he's saying, and what's being picked is in plain view. The car's turned and the camera's walked round for it; he stays where he stands. Each place was looked for by sums, with every car's real
// shape and every size of window (POSE: tests/garage3d.test.mjs PART=views checks them all again), and then the picture's made as big as it goes with all of that in it (place), whatever the window's shape.
//   goal(view, tab, car, home, W, H)   { az, yaw, pit, dist, look: [x, y, z], f, sx, sy }: az: how far round the room the camera's walked (the car's walked round with it: what's behind it changes); yaw, pit: how much
//                            further the car's turned, and how much higher up it's seen from, than at home; dist: how far off, metres, from ORB; look: what it's pointed at; f: what a metre a metre off is in dots;
//                            sx, sy: the picture moved across and down, dots
//   car: { lo, hi: its box, metres, its own nought on the floor between its axles; wheels: [[x, y, z, r]...]; mid: how far its middle's in front of that }
//   spotOf(tab)              where that corner is: [x, y, z]
//   eyeAt(eye, look), eyeOf(az, pit, dist), onPlate(car, turned)   the sums, for the tests too
const { sin, cos, PI, max, min, abs, hypot } = Math;
export const TAB = { builds: 'builds', build: 'builds', dylans: 'builds', cosmetics: 'spray', spray: 'spray', bodywork: 'body', body: 'body', performance: 'engine', engine: 'engine', wheels: 'wheel', wheel: 'wheel', interior: 'inside', inside: 'inside' };
const CORNER = { builds: [2.25, 0.62, 1.60], spray: [-1.62, 0.72, -1.55], body: [2.62, 0.72, -0.36], engine: [2.22, 0.42, -1.30], wheel: [2.55, 0.60, 0.80], inside: [-0.08, 0.68, -1.62] };
export const spotOf = (tab) => CORNER[TAB[tab]] || null;
export const VIEWS = ['whole', 'front', 'back', 'side', 'wheels', 'bonnet', 'roof', 'inside', 'under', 'aerial', 'boost', 'smoke'];
// how far round the room; how the car's turned to you (0 its nose at you, PI its back, over 0 its left side: its nose to your right); how high up; how far off
export const POSE = {
  whole: [0.25, 0.669, 0.31, 3.1], 'whole/builds': [-1.70, 0.47, 0.18, 2.0], 'whole/spray': [0.20, 0.80, 0.18, 2.7],
  front: [0.20, -0.28, 0.18, 2.0], 'front/body': [-1.65, 0.25, 0.20, 2.0], 'front/inside': [0.60, -0.28, 0.28, 2.0],
  back: [0.20, 2.86, 0.18, 2.0], 'back/spray': [0.10, 2.86, 0.15, 2.0], 'back/body': [-1.68, -2.92, 0.22, 2.0], 'back/wheel': [-1.64, -2.95, 0.20, 2.0],
  side: [0.34, 1.69, 0.15, 2.0], 'side/body': [-2.00, -1.60, 0.20, 2.0],
  wheels: [0.34, 1.30, 0.11, 2.0], 'wheels/wheel': [-1.75, -1.20, 0.34, 2.3], 'wheels/engine': [-1.92, -1.33, 0.30, 2.0],
  bonnet: [0.10, -0.33, 0.35, 2.0], 'bonnet/body': [-1.55, 0.25, 0.35, 2.0], 'bonnet/engine': [-1.60, 0.33, 0.32, 2.0],
  aerial: [0.12, 2.35, 0.20, 2.3], 'aerial/body': [-1.68, -2.45, 0.24, 2.3],
  roof: [-0.30, 0.57, 0.60, 2.0], 'roof/body': [-1.13, -0.70, 0.58, 2.7],
  inside: [0.30, 0.90, 0.40, 1.9], 'inside/inside': [0.30, 1.05, 0.44, 1.8],
  under: [0.10, 0.83, 0.08, 3.1], 'under/spray': [0.20, 0.80, 0.08, 2.3], 'under/engine': [-1.82, -0.78, 0.07, 2.0],
  smoke: [0.34, 1.95, 0.15, 2.4], boost: [0.10, 2.60, 0.14, 2.0], 'boost/engine': [-1.50, -2.88, 0.13, 2.3] };
// (somebody with no car round them, on foot or on a bike: there's no bonnet or wheel to go and look at, so it's always all of them)
export const viewFor = (view, car) => (car && !car.wheels.length ? 'whole' : view);
export const poseOf = (view, tab) => POSE[view + '/' + TAB[tab]] || POSE[view] || POSE.whole;
// him, stood there: [how far to the side of his middle, how high], his head and then his shoulders
export const HIM = [[0, 1.02], [-0.09, 0.92], [0.09, 0.92], [-0.17, 0.80], [0.17, 0.80], [-0.17, 0.72], [0.17, 0.72]];
// what each view's of: the points of the car that have to be in the picture
const box = (c) => [c.lo[0], c.hi[0]].flatMap(x => [0.05, c.hi[1]].flatMap(y => [c.lo[2], c.hi[2]].map(z => [x, y, z]))), end = (c, z) => [c.lo[0], c.hi[0]].flatMap(x => [0.06, c.hi[1] * 0.62].map(y => [x, y, z * 0.98])), flat = (c, y, a, b) => [c.lo[0], c.hi[0]].flatMap(x => [[x, y, a], [x, y, b]]);
export const PART = {
  whole: box, side: box, front: (c) => end(c, c.hi[2]), back: (c) => end(c, c.lo[2]), smoke: (c) => [...box(c), [0, 0.2, c.lo[2] - 0.55]], boost: (c) => [...end(c, c.lo[2]), [0, 0.15, c.lo[2] - 0.45]],
  wheels: (c, s) => c.wheels.filter(w => w[0] * s <= 0.01).flatMap(w => [[w[0], 0, w[2] - w[3]], [w[0], 0, w[2] + w[3]], [w[0], w[1] + w[3] * 1.15, w[2]]]), bonnet: (c) => [...flat(c, 0.3, c.hi[2], c.hi[2]), ...flat(c, c.hi[1] * 0.6, c.mid + 0.1, c.mid + 0.1)],
  aerial: (c) => [...box(c), [c.hi[0] * 0.66, 1.02, -0.20]],
  roof: (c) => flat(c, c.hi[1], c.lo[2] * 0.6, c.hi[2] * 0.5), inside: (c) => [[-0.3, c.hi[1] * 0.55, -0.35], [0.3, c.hi[1] * 0.55, -0.35], [-0.3, c.hi[1] * 0.5, 0.35], [0.3, c.hi[1] * 0.5, 0.35], [0, c.hi[1], 0]], under: (c) => [...flat(c, 0, c.lo[2], c.hi[2]), [0, 0.35, 0]] };
export const ORB = [0, 0.32, 0], eyeOf = (az, p, d) => [ORB[0] + sin(az) * d * cos(p), ORB[1] + d * sin(p), ORB[2] + cos(az) * d * cos(p)];
// a point in the room, in that camera's picture: [across, up], for a metre a metre off, and how far off
export function eyeAt(C, L) { const n = (a) => { const l = hypot(...a); return a.map(v => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], z = n([C[0] - L[0], C[1] - L[1], C[2] - L[2]]), x = n([z[2], 0, -z[0]]), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; return (p) => { const q = [p[0] - C[0], p[1] - C[1], p[2] - C[2]], d = -dot(q, z); return [dot(q, x) / d, dot(q, y) / d, d]; }; }
// a point of the car, in the room, with the plate turned this far
export const onPlate = (c, a) => { const s = sin(a), k = cos(a); return ([x, y, z]) => [k * x + s * (z - c.mid), y, k * (z - c.mid) - s * x]; };
// (the room over his head for two lines of what he says, dots; what's left at the sides and under the car. At home his whole sign's in it too, and the car's everybody's: the picture's the same size for all of them)
export const OVER = 100, SIDE = 12, FOOT = 10; const SIGN = [[-0.96, 1.56], [-0.96, 2.09], [0.56, 1.56], [0.56, 2.09]].map(([x, y]) => [x, y, -1.88]), ANY = { lo: [-0.45, 0, -0.56], hi: [0.47, 0.90, 0.82], wheels: [] };
// (but for one with wings: room's made for most of them)
const wide = (c) => (c.hi[0] > 0.6 ? { lo: [c.lo[0] * 0.9, 0, -0.56], hi: [c.hi[0] * 0.9, 0.90, 0.82] } : c.lo[2] < -1 ? c.hi[2] > 1.1 ? { lo: [c.lo[0], 0, c.lo[2]], hi: [c.hi[0], 0.90, c.hi[2]] } : { lo: [-0.45, 0, c.lo[2] * 0.72] } : null);
// (and the big ones, a kebab van, a boat with its rod up: the camera goes round that bit more, so he's not stood behind it. tests/garage3d.test.mjs PART=views says when one's needed. How far round, how the car's turned, up, off)
const TALL = { alfie: { whole: [0.2] }, aidan5: { 'roof/body': [0, 0, 0.06], 'boost/engine': [0, 0, 0, -0.3] }, oliver4: { roof: [0.1, 0, 0.06, 0.15], 'roof/body': [-0.15, 0, 0.06] }, connor: { whole: [0.3, 0, 0.06] }, joe3: { whole: [0.3, 0, 0.06] }, aidanw2: { whole: [0.2] }, ian: { whole: [0.3], 'back/wheel': [-0.15], 'boost/engine': [-0.15] }, oliver8: { roof: [0.1, 0, 0.12, 0.3], 'roof/body': [-0.15, 0, 0.12], under: [0.1] }, chloe4: { 'boost/engine': [-0.12], 'bonnet/body': [-0.1] }, harry: { 'boost/engine': [0, 0.3] }, ethan2: { 'roof/body': [-0.15, 0, 0.12] }, tommy8: { boost: [0, 0, 0, 0.9], 'front/inside': [0, 0.6, 0, 0.3], 'under/spray': [0.2], 'under/engine': [-0.3] },
  connor2: { whole: [0.4, -0.15], 'whole/builds': [-0.1], 'back/body': [-0.1], 'back/wheel': [0, 0.15], 'bonnet/body': [-0.1], 'bonnet/engine': [-0.1], 'under/engine': [0, 0, 0.06], 'boost/engine': [-0.1] },
  ethan3: { 'wheels/wheel': [0, 0, -0.2, -0.5], 'wheels/engine': [0, 0, -0.1, -0.5] } };      // (ethan3: its wheels are close together, so nearer)
const posed = (view, tab, car) => { const P = poseOf(view, tab), t = TAB[tab], m = car && TALL[car.id], k = POSE[view + '/' + t] ? view + '/' + t : view, a = m && m[k]; return a ? P.map((v, i) => v + (a[i] || 0)) : P; };
export function goal(view, tab, car, home, W, H, him) {
  view = viewFor(view, car);
  const [az, phi, p, d] = posed(view, tab, car), whole = !PART[view] || view === 'whole', all = whole && !TAB[tab], c = !car ? { ...ANY, mid: 0.139 } : all ? { ...ANY, ...wide(car), mid: car.mid } : car, eye = eyeOf(az, p, d), on = onPlate(c, phi + az), S = PART[whole ? 'whole' : view](c, phi > 0 ? 1 : -1).map(on), n = S.length, M = S.reduce((m, q) => [m[0] + q[0] / n, m[1] + q[1] / n, m[2] + q[2] / n], [0, 0, 0]);
  const look = [(M[0] + him[0]) / 2, (M[1] + 0.8) / 2, (M[2] + him[1]) / 2], E = eyeAt(eye, look), P = himAt(eye, him).map(E), K = S.map(E), X = [...P, ...K].map(q => q[0]), Y = [...P, ...K].map(q => q[1]), x0 = min(...X), x1 = max(...X), y0 = min(...Y), y1 = max(...Y), top = P[0][1]; let f = min((W - SIDE * 2) / (x1 - x0), (H - OVER - FOOT) / (top - y0), (H - 14 - FOOT) / (y1 - y0)), sx, sy;
  // (his head no higher than that; what's left over is shared, a bit more of it under than over)
  const G = all ? SIGN.map(E) : null; if (G) { const g1 = max(...G.map(q => q[1])), gx = [x0, x1, ...G.map(q => q[0])]; f = min(f, (H - 10 - FOOT) / (g1 - y0), (W - 16) / (max(...gx) - min(...gx))); sx = -(max(...gx) + min(...gx)) / 2 * f; const lo = H - FOOT + y0 * f, hi = max(OVER + top * f, 10 + g1 * f, 14 + y1 * f); sy = hi + (lo - hi) * 0.42 - H / 2; }
  else { sx = -(x0 + x1) / 2 * f; const lo = H - FOOT + y0 * f, hi = max(OVER + top * f, 14 + y1 * f); sy = hi + (lo - hi) * 0.42 - H / 2; }
  return { az, yaw: phi - home.yaw, pit: p - home.pitch, dist: d, look, f, sx, sy };
}
// him, seen from there: his points, across the way you're looking
export function himAt(eye, him) { const x = eye[2] - him[1], z = him[0] - eye[0], l = hypot(x, z); return HIM.map(([a, y]) => [him[0] + x / l * a, y, him[1] + z / l * a]); }
