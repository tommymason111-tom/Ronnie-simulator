// THE GREENGROCER: a barrow of a pickup, and the back of it's broccoli
import { start, paint, matt, chrome, red, box, both, join, drawn, wood } from '../bodies.mjs'; import { crate, floret } from '../bodies.mjs';
const { sin, cos, PI } = Math, G = paint('#2f7d3a', 0.88), Y = paint('#f2c230', 0.85), W = wood('#c8975a'), carrot = matt('#f47a16', 0.6), leaf = matt('#3f9a2f', 0.5), tom = paint('#d2281e', 0.8), corn = matt('#ffd23c', 0.6);
export default function () { const K = start('tommy2'), { P, C } = K;
  // an old round-nosed pickup
  const side = [[-0.50, 0.03], [-0.50, 0.12], [-0.12, 0.12], [-0.10, 0.26], [0.17, 0.26], [0.24, 0.235], [0.52, 0.215], [0.66, 0.14], [0.70, 0.04], [0.68, -0.09], [-0.48, -0.09]], f = join(0.05, drawn(side, [[-0.51, 0.36], [-0.1, 0.37], [0.2, 0.33], [0.5, 0.25], [0.66, 0.20], [0.72, 0.14]], null, 0.05), both(0.03, box(0, 0.05, 0.45, 0.80, 0.24, 0.44, 0.11), (x, y) => -0.09 - y), box(0, 0.03, -0.27, 0.80, 0.20, 0.44, 0.09));
  K.hull(f, G, { hole: box(0, 0.42, 0.03, 0.52, 0.62, 0.32, 0.08), paint: (p) => (p[1] > 0.10 && p[1] < 0.125 && p[2] < 0.6 ? Y : null), cuts: [(x, y) => Math.abs(y - 0.1125) - 0.0125], tris: 2200 }); K.in({ id: 'tommy', y: 0.09, z: 0.0 });
  // slatted sides, and his name on them
  for (const s of [1, -1]) { for (const y of [0.17, 0.225]) K.brick(s * 0.375, y, -0.31, 0.02, 0.042, 0.38, W); for (const z of [-0.48, -0.31, -0.14]) K.brick(s * 0.392, 0.19, z, 0.016, 0.15, 0.03, W); K.sign('greens', s * 0.403, 0.035, 0.06, 0.32, 0.07, { ry: s * PI / 2, mat: G }); K.sign('five', s * 0.404, 0.205, -0.31, 0.15, 0.052, { ry: s * PI / 2 }); }
  for (const y of [0.17, 0.225]) K.brick(0, y, -0.49, 0.75, 0.042, 0.02, W);
  // the load: broccoli, the one thing Ronnie won't, and what it's sat on
  for (const [x, y, z, r, a] of [[0.0, 0.30, -0.30, 0.20, 0], [0.24, 0.24, -0.41, 0.13, 1], [-0.25, 0.25, -0.38, 0.145, 2], [-0.24, 0.24, -0.20, 0.10, 3], [0.25, 0.245, -0.19, 0.12, 4]]) floret(K, x, y, z, r, a);
  for (let i = 0; i < 5; i++) P.put(-0.14 + i * 0.07, 0.245, -0.475, -0.5 - (i % 2) * 0.2, 0, (i - 2) * 0.12, 1, () => { K.cyl(0, 0.0, 0, 1, 0.012, 0.075, carrot, { r1: 0.03, seg: 8 }); for (const q of [-1, 0, 1]) K.tube([[0, 0.07, 0], [q * 0.02, 0.13, 0.01 * q]], 0.006, leaf, { seg: 4 }); });
  crate(K, 0, 0.275, 0.40, 0.30, 0.055, 0.17, W); for (let i = 0; i < 10; i++) K.ball((i % 5 - 2) * 0.056, 0.32 + (i % 2) * 0.012, 0.36 + Math.floor(i / 5) * 0.075, 0.031, 0.028, 0.031, i % 4 === 1 ? corn : tom, { seg: 8, n: 5 });
  // the scales off the stall, swinging off the roof bar
  for (const s of [1, -1]) K.tube([[s * 0.33, 0.12, -0.115], [s * 0.33, 0.62, -0.115], [s * 0.28, 0.66, -0.115], [0, 0.66, -0.115]], 0.014, chrome); K.C.light(0.29, 0.09, 0.665, 0.052, 1, undefined, { rx: -0.15 }); K.C.light(0.33, 0.06, -0.50, 0.03, -1, red); C.bar(-0.03, 0.72, 0.34, 0.09, 0.022, chrome);
  K.wheels({ rim: Y, hub: chrome }).pipes(0.18, -0.06, -0.50, 0x7aff50, 0.032); void sin; void cos; return C; }
