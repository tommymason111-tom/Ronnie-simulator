// DYLAN'S DINGERS, where the camera goes (js/garage3d.js view, corner): every part of a car somebody might be picking, for all 64 of them, and each of the menu's tabs' own corner of the workshop. No three.js.
//   goal(view, tab, car)     { az, dist, yaw, pit, at: [x, y, z] }: az: how far round the room the camera's walked (the car's walked round with it: what's behind it changes); yaw: how much further the car's
//                            turned than it is at home; pit: how much higher up it's looked at from; dist: how far off, 1 as at home; at: what's in the middle, from the car's own box, its wheels and its
//                            driver. null: the home one
//   car: { lo, hi: its box, metres, its own nought on the floor between its axles; wheels: [[x, y, z, r]...]; mid: how far its middle's in front of that }
//   spotOf(tab)              where that corner is: [x, y, z]
const { sin, cos, PI, max, min, abs } = Math;
export const TAB = { builds: 'builds', build: 'builds', dylans: 'builds', cosmetics: 'spray', spray: 'spray', bodywork: 'body', body: 'body', performance: 'engine', engine: 'engine', wheels: 'wheel', wheel: 'wheel', interior: 'inside', inside: 'inside' };
// (each corner: how far round it's seen from, with Dylan still in the picture on an upright phone; and where its light falls)
const CORNER = { builds: [-1.56, [2.25, 0.62, 1.60]], spray: [0.10, [-1.62, 0.72, -1.55]], body: [-1.06, [2.62, 0.72, -0.36]], engine: [-0.50, [2.22, 0.42, -1.30]], wheel: [-1.36, [2.55, 0.60, 0.80]], inside: [0, [-0.08, 0.68, -1.62]] };
export const spotOf = (tab) => (CORNER[TAB[tab]] || [0, null])[1];
export const VIEWS = ['whole', 'front', 'back', 'side', 'wheels', 'bonnet', 'roof', 'inside', 'under', 'boost'];
// (how it's turned: 0 its nose at you, PI its back; how high up; how far off; how far round when no tab says; and what's in the middle)
const LOOK = {
  front: [0.42, 0.17, 0.74, -0.30, (c) => [0, c.hi[1] * 0.42, c.hi[2] * 0.62]], back: [PI - 0.42, 0.20, 0.76, -0.42, (c) => [0, c.hi[1] * 0.45, c.lo[2] * 0.62]], side: [PI / 2, 0.13, 0.94, -0.45, (c) => [0, c.hi[1] * 0.42, c.mid]],
  wheels: [1.02, 0.10, 0.50, -1.25, (c) => { const w = c.wheels.filter(q => q[0] < 0.05).sort((a, b) => b[2] - a[2])[0] || c.wheels[0]; return w ? [w[0], w[1] * 1.1, w[2]] : [c.lo[0] * 0.8, 0.13, c.hi[2] * 0.5]; }], bonnet: [0.50, 0.58, 0.74, -0.20, (c) => [0, c.hi[1] * 0.55, c.hi[2] * 0.55]], roof: [0.80, 0.86, 0.86, 0, (c) => [0, c.hi[1] * 0.8, c.mid]],
  inside: [0.98, 0.60, 0.66, 0, (c) => [0, c.hi[1] * 0.68, c.mid * 0.5]], under: [1.05, 0.045, 0.74, -0.40, (c) => [0, 0.115, c.mid]], boost: [PI - 0.66, 0.24, 0.84, -0.50, (c) => [0, c.hi[1] * 0.42, c.lo[2] * 0.85]] };
export function goal(view, tab, c, home) {
  const L = LOOK[view], K = CORNER[TAB[tab]]; if (!L && !K) return null; const az = K ? K[0] : L ? L[3] : 0; if (!L || !c) return { az, dist: 1, yaw: 0, pit: 0, at: null };
  const [a, p, d, , f] = L, [x, y, z] = f(c), Z = z - c.mid, s = sin(a), k = cos(a); return { az, dist: d, yaw: a - home.yaw, pit: p - home.pitch, at: [k * x + s * Z, y, k * Z - s * x] };      // (from the turntable's middle, which is the car's, as it's stood for this)
}
