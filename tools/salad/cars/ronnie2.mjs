// THE BURGER: double, cheese, everything on it, and he's in the middle
import { start, paint, matt, gold, slab, tub, oval, frilly, pit, cut, moved, egg, both, join } from '../bodies.mjs';
const { sin, cos, PI, sqrt } = Math, bun = matt('#d98a2b', 0.62), crumb = matt('#f6d79a', 0.3), meat = matt('#6b2f14', 0.5), cheese = matt('#ffb818', 0.7), leaf = matt('#58a82c', 0.55), tom = paint('#d2281e', 0.75), seed = matt('#fff0c4', 0.5);
export default function () { const K = start('ronnie2'), { P } = K, hole = pit(-0.07, 0.50, 0.42, 0.5, 0.8, 0.12);
  K.hull(tub(0.43, 0.63, -0.10, 0.12, (y) => 0.93 + 0.07 * sin((y + 0.10) / 0.22 * PI * 0.7), 0.05), bun, { hole, sill: [-0.075, -0.035], paint: (p, n) => (p[1] > 0.10 && n[1] > 0.5 ? crumb : null), cuts: [(x, y) => y - 0.10], tris: 1500 });
  K.sum(cut(0.02, slab(frilly(0.445, 0.645, 17, 0.045), 0.125, 0.165, 0.016), hole), [0, 0.145, 0.12], [0.52, 0.06, 0.72], leaf, 1000, { cell: 0.013 });
  K.sum(cut(0.02, slab(oval(0.43, 0.63), 0.16, 0.255, 0.04), hole), [0, 0.21, 0.12], [0.5, 0.09, 0.7], meat, 620);
  // the cheese hangs over in points
  P.sheet((u, v) => { const a = u * 2 * PI, q = 1 + 0.02 * v, d = Math.max(0, cos(a * 5)) ** 2 * 0.10 + 0.012; return [cos(a) * 0.44 * q, 0.275 - v * d, 0.12 + sin(a) * 0.642 * q]; }, 40, 1, { mat: cheese }); K.sum(cut(0.02, slab(oval(0.435, 0.635), 0.255, 0.28, 0.01), hole), [0, 0.267, 0.12], [0.5, 0.03, 0.7], cheese, 260);
  for (const [z, x] of [[0.50, 0.17], [0.50, -0.17], [-0.28, 0.2], [-0.28, -0.2]]) K.cyl(x, 0.295, z, 1, 0.19, 0.016, tom, { seg: 18 });
  const top = cut(0.03, both(0.03, egg(0, 0.30, 0.12, 0.44, 0.215, 0.645), (x, y) => 0.305 - y), hole); K.sum(top, [0, 0.4, 0.12], [0.5, 0.15, 0.72], (p, n) => (n[1] < -0.6 || (hole(...p) < 0.01) ? crumb : bun), 1300);
  for (let i = 0; i < 40; i++) { const a = i * 2.39996, r = 0.30 + 0.62 * sqrt((i + 0.5) / 40), x = cos(a) * 0.42 * r, z = 0.12 + sin(a) * 0.62 * r; if (r > 0.95 || hole(x, 0.5, z) < 0.03) continue; const y = 0.30 + 0.215 * sqrt(Math.max(0, 1 - (x / 0.44) ** 2 - ((z - 0.12) / 0.645) ** 2)); K.ball(x, y, z, 0.011, 0.008, 0.019, seed, { seg: 6, n: 4, ry: a * 3, rx: (z - 0.12) * 0.9, rz: -x * 1.4, ghost: 1 }); }
  // a flag on a stick, and a gherkin that's got out
  K.tube([[0, 0.44, 0.44], [0, 0.66, 0.44]], 0.006, matt('#e8c890', 0.4), { seg: 5 }); K.C.cloth((u, v) => [0.0 + 0.012 * sin(u * 6), 0.655 - v * 0.085, 0.435 - u * 0.15], 5, 1, (p, n, u, v) => (v < 0.5 ? paint('#c62828', 0.4) : paint('#ffd23c', 0.4))); K.ball(0, 0.665, 0.44, 0.014, 0.014, 0.014, gold);
  K.wheels({ rim: matt('#ffb818', 0.7), hub: tom }).pipes(0.13, 0.0, -0.47, 0xff7a20, 0.04).in({ id: 'ronnie', y: 0.13, z: -0.075 }); K.C.light(0.20, 0.03, 0.665, 0.05); void moved; void join; return K.C; }
