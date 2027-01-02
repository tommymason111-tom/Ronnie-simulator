// THE BIRTHDAY CAKE: three tiers, all lit. He's a whole day older
import { start, paint, matt, gold, slab, tub, oval, pit, cut } from '../bodies.mjs';
const { sin, cos, PI, max } = Math, pink = matt('#f7b7cf', 0.6), cream = matt('#fff6e4', 0.45), icing = matt('#fffdf8', 0.6), red = paint('#d81f3c', 0.9), board = { c: [0.75, 0.62, 0.32], gloss: 0.8, metal: 0.6 }, spr = ['#ff5a8a', '#58c4f0', '#ffd23c', '#7ed957', '#b388ff'].map(c => paint(c, 0.6));
export default function () { const K = start('tommy3'), { P, C } = K, hole = pit(-0.07, 0.48, 0.40, 0.6, 0.86, 0.12);
  K.hull(slab(oval(0.455, 0.665), -0.075, -0.03, 0.012), board, { hole: null, sill: null, tris: 380 });
  K.sum(cut(0.02, tub(0.425, 0.62, -0.03, 0.17, () => 1, 0.03), hole, (x, y, z) => max(Math.hypot(y + 0.02, z - 0.45) - 0.175, 0.27 - Math.abs(x)), (x, y, z) => max(Math.hypot(y - 0.0, z + 0.27) - 0.19, 0.27 - Math.abs(x))), [0, 0.07, 0.12], [0.5, 0.13, 0.7], pink, 1100);
  K.sum(cut(0.02, tub(0.335, 0.49, 0.16, 0.35, () => 1, 0.03), hole), [0, 0.25, 0.12], [0.4, 0.13, 0.55], cream, 900);
  // icing run over the edge of both, blobs piped round
  for (const [rx, rz, y, n, m, d] of [[0.43, 0.625, 0.178, 15, icing, 0.085], [0.34, 0.495, 0.358, 12, pink, 0.08]]) { P.sheet((u, v) => { const a = u * 2 * PI, l = 0.022 + d * max(0, sin(a * n / 2)) ** 2 * (0.6 + 0.4 * sin(a * 3 + 1)), q = 1 + 0.018 * sin(v * PI * 0.8) + (v < 0.15 ? -0.02 : 0); return [cos(a) * rx * q, y - v * l, 0.12 + sin(a) * rz * q]; }, 60, 3, { mat: m }); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; K.ball(cos(a) * 0.43, -0.015, 0.12 + sin(a) * 0.625, 0.033, 0.028, 0.033, icing, { seg: 7, n: 5 }); }
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 2 * PI, x = cos(a) * 0.385, z = 0.12 + sin(a) * 0.56; K.ball(x, 0.195, z, 0.032, 0.026, 0.032, icing, { seg: 7, n: 5 }); if (i % 2) K.ball(x, 0.228, z, 0.022, 0.022, 0.022, red, { seg: 7, n: 5 }); }
  for (let i = 0; i < 26; i++) { const a = i * 2.39996, z = 0.12 + sin(a) * 0.488, x = cos(a) * 0.334; K.brick(x * 1.01, 0.20 + (i * 7 % 10) * 0.007, z, 0.007, 0.026, 0.007, spr[i % 5], { rz: i, ry: a, ghost: 1 }); }
  // candles, a rosette behind him, what it says
  for (const [x, z] of [[0.20, 0.36], [-0.20, 0.36], [0.10, 0.50], [-0.10, 0.50], [0.0, 0.30], [0.25, -0.18], [-0.25, -0.18], [0.12, -0.31], [-0.12, -0.31]]) K.candle(x, 0.345, z, 0.115, spr[Math.round(Math.abs(x * 31 + z * 17)) % 5], 0.013);
  K.sign('older', 0, 0.065, -0.507, 0.44, 0.085, { ry: PI, mat: pink, nu: 6, bend: 0.045 }); K.wheels({ rim: gold, hub: red }).pipes(0.12, -0.05, -0.50, 0xff9ac8, 0.034).in({ id: 'tommy', y: 0.20, z: -0.075 }); C.light(0.17, 0.05, 0.71, 0.042); return C; }
