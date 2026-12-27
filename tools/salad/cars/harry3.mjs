// THE SWAN: off the boating lake. It's a pedalo; he's put wheels on it for her
import { start, paint, matt, chrome, gold, dark, both, join, egg, rod, curve, box, cut, mirror, moved, heart, PART } from '../bodies.mjs';
const { sin, cos, PI, max, abs } = Math, W = paint('#ffffff', 0.72), W2 = matt('#e8eef6', 0.45), beak = paint('#ff9a1f', 0.85), blk = paint('#15161a', 0.9), seat = paint('#d8304a', 0.6), pink = paint('#ff5d8f', 0.8);
export default function () { const K = start('harry3'), { P, C } = K;
  // the boat of it: deep chest, tail turned up
  const b = join(0.10, egg(0, 0.08, 0.08, 0.385, 0.22, 0.56), egg(0, 0.10, 0.40, 0.30, 0.24, 0.26), rod([0, 0.16, -0.34], [0, 0.34, -0.55], 0.17, 0.035)); K.hull(both(0.03, b, (x, y) => -0.09 - y), W, { hole: egg(0, 0.42, -0.05, 0.27, 0.34, 0.25), inside: seat, sill: [-0.075, -0.04], tris: 2500, crease: 50 });
  // wings, feathers along the bottom of them, lifted a bit
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const t = i / 5; P.put(s * (0.35 + 0.03 * (1 - t)), 0.20 + 0.105 * (1 - t), 0.16 - t * 0.09, -0.22 - t * 0.16, s * (0.13 - t * 0.02), -s * (0.18 - 0.10 * t), 1, () => K.ball(0, 0, -0.21 + t * 0.05, 0.034, 0.066, 0.31 - t * 0.05, i % 2 ? W2 : W, { seg: 8, n: 8 })); }
  for (let i = -2; i <= 2; i++) P.put(i * 0.05, 0.29, -0.48, -0.75 - (2 - abs(i)) * 0.10, i * 0.16, 0, 1, () => K.ball(0, 0, -0.08, 0.045, 0.018, 0.13, i % 2 ? W2 : W, { seg: 8 }));
  // the neck: an S, and a face that's seen what he's like
  const N = curve([[0, 0.15, 0.50], [0, 0.30, 0.66], [0, 0.50, 0.60], [0, 0.66, 0.50], [0, 0.755, 0.53], [0, 0.765, 0.61]], 22, true); K.tube(N, (t) => 0.105 - 0.055 * Math.min(1, t * 1.5) + 0.012 * max(0, t - 0.8) * 5, W, { seg: 12 }); K.ball(0, 0.765, 0.62, 0.068, 0.066, 0.088, W, { seg: 12, n: 8 });
  P.put(0, 0.745, 0.685, 0.30, 0, 0, 1, () => { K.ball(0, 0, 0.05, 0.040, 0.024, 0.085, beak, { seg: 10 }); K.ball(0, 0.012, 0.0, 0.045, 0.034, 0.032, blk, { seg: 10 }); K.ball(0, 0.034, -0.002, 0.018, 0.018, 0.018, blk, { seg: 8 }); }); for (const s of [1, -1]) { K.ball(s * 0.055, 0.785, 0.655, 0.014, 0.017, 0.017, blk, { seg: 8 }); K.ball(s * 0.064, 0.791, 0.661, 0.005, 0.005, 0.005, { c: [1, 1, 1], gloss: 1, em: 0.7 }, { seg: 5, n: 4 }); }
  // a bow round its neck, a crown (it was his idea), its number, a paddle wheel at the back going round
  P.put(0, 0.40, 0.742, -0.12, 0, 0, 1.1, () => { for (const s of [1, -1]) { K.ball(s * 0.06, 0.012, 0, 0.055, 0.035, 0.018, pink, { seg: 8, rz: s * 0.35 }); K.ball(s * 0.035, -0.055, 0, 0.018, 0.055, 0.010, pink, { seg: 7, rz: s * 0.35 }); } K.ball(0, 0, 0.008, 0.022, 0.022, 0.02, pink, { seg: 8 }); });
  K.sides('seven', 0.372, 0.075, 0.30, 0.13, 0.13, { mat: W }); C.info.pivot = [0, 0, 0, 0];
  K.wheels({ rim: W, hub: beak }).pipes(0.13, -0.04, -0.475, 0xff80b0, 0.032).in({ id: 'harry', y: 0.12, z: -0.06 }); C.light(0.19, 0.05, 0.615, 0.042); void chrome; void gold; void dark; void box; void cut; void mirror; void moved; void heart; void PART; return C; }
