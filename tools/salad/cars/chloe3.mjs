// THE GOOD BOY: Chester. He's driving. (Curls: a lump for every one of them)
import { start, paint, matt, chrome, gold, PART, egg, join, cut, both, rod, box, sphere, mirror } from '../bodies.mjs';
const { sin, cos, PI, max } = Math, fur = matt('#c98a4b', 0.12), pale = matt('#f6dcb8', 0.12), dk = matt('#a86a32', 0.12), nose = paint('#17120f', 0.95), red = paint('#d8242e', 0.8), tongue = paint('#f0708a', 0.8), eye = paint('#1c0f08', 1), shine = { c: [1, 1, 1], gloss: 1, em: 0.6 };
const curl = (f, a = 0.012, k = 38) => (x, y, z) => f(x, y, z) - a * (sin(x * k + sin(z * k * 0.7)) * sin(y * k + 1.3) * sin(z * k + 2) + 0.35 * sin(x * k * 1.7 + y * 20) * sin(z * k * 1.6));
export default function () { const K = start('chloe3'), { P, C } = K;
  const body = curl(join(0.09, egg(0, 0.10, -0.20, 0.375, 0.225, 0.31), egg(0, 0.11, 0.16, 0.36, 0.215, 0.33), egg(0, 0.17, 0.36, 0.27, 0.22, 0.20)));
  K.hull(both(0.03, body, (x, y) => -0.085 - y), fur, { hole: egg(0, 0.40, -0.07, 0.25, 0.22, 0.22), inside: dk, paint: (p) => (p[1] < 0.0 ? pale : null), sill: [-0.075, -0.045], tris: 3300, crease: 75 });
  // his head: a woolly top, a pale muzzle
  const hd = curl(join(0.06, egg(0, 0.415, 0.50, 0.185, 0.165, 0.165), egg(0, 0.53, 0.475, 0.13, 0.085, 0.115), rod([0, 0.18, 0.36], [0, 0.36, 0.46], 0.17, 0.14)), 0.011, 44); K.sum(hd, [0, 0.38, 0.45], [0.26, 0.28, 0.28], (p) => (p[1] > 0.50 ? pale : fur), 1000, { crease: 75 });
  K.sum(curl(join(0.03, egg(0, 0.365, 0.655, 0.10, 0.078, 0.105), mirror(egg(0.052, 0.348, 0.70, 0.058, 0.055, 0.06))), 0.006, 50), [0, 0.36, 0.67], [0.15, 0.12, 0.15], pale, 380, { crease: 75 }); K.ball(0, 0.415, 0.755, 0.042, 0.032, 0.03, nose, { seg: 10 });
  K.sum(join(0.01, box(0, 0.275, 0.735, 0.062, 0.03, 0.10, 0.014), egg(0, 0.245, 0.785, 0.035, 0.05, 0.02)), [0, 0.265, 0.74], [0.05, 0.08, 0.08], tongue, 90);
  for (const s of [1, -1]) { K.ball(s * 0.082, 0.455, 0.645, 0.030, 0.034, 0.022, eye, { seg: 10 }); K.ball(s * 0.074, 0.468, 0.663, 0.009, 0.009, 0.006, shine, { seg: 6 }); K.ball(s * 0.09, 0.505, 0.625, 0.045, 0.018, 0.03, pale, { seg: 7, rz: -s * 0.3 }); }
  // ears: they flap
  C.info.pivot = [0, 0.50, 0.47, 0.55]; for (const s of [1, -1]) K.sum(curl(join(0.03, egg(s * 0.20, 0.40, 0.44, 0.045, 0.13, 0.085), egg(s * 0.215, 0.31, 0.43, 0.05, 0.075, 0.085)), 0.008, 48), [s * 0.205, 0.37, 0.43], [0.085, 0.19, 0.13], dk, 300, { part: PART.flap, w: 1, crease: 75 });
  // collar, his name, a tail going
  K.tube(Array.from({ length: 21 }, (_, i) => { const a = i / 20 * 2 * PI; return [cos(a) * 0.183, 0.285 + sin(a) * 0.10, 0.44 - sin(a) * 0.14]; }), 0.022, red, { seg: 6, caps: false }); K.sign('chester', 0, 0.15, 0.605, 0.11, 0.11, { rx: -0.15, mat: gold }); K.cyl(0, 0.15, 0.59, 2, 0.055, 0.008, gold, { rx: -0.15, seg: 14 });
  K.sum(curl(join(0.05, rod([0, 0.20, -0.44], [0.02, 0.40, -0.52], 0.06, 0.055), egg(0.03, 0.46, -0.50, 0.085, 0.10, 0.085)), 0.009, 46), [0.02, 0.36, -0.49], [0.13, 0.25, 0.14], (p) => (p[1] > 0.42 ? pale : fur), 420, { crease: 75 });
  // a lead for her to hold on to
  for (const s of [1, -1]) K.tube([[s * 0.17, 0.30, 0.33], [s * 0.13, 0.36, 0.24], [s * 0.10, 0.37, 0.18]], 0.008, red, { seg: 5 });
  K.wheels({ rim: pale, hub: red }).pipes(0.13, 0.0, -0.49, 0xffd080, 0.03).in({ id: 'chloe', y: 0.20, z: -0.09, wheel: false }); C.light(0.20, 0.02, 0.60, 0.04); void max; void cut; void sphere; void chrome; return C; }
