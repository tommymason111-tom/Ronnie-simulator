// THE RUGBY BALL: it's got posts on the back, so he's always between them
import { start, paint, matt, chrome, both, cut, egg, box } from '../bodies.mjs';
const { sin, cos, PI, abs, max, min, hypot, atan2 } = Math, L1 = matt('#a5522a', 0.6), L2 = matt('#7d3a1c', 0.5), W = matt('#fff4e0', 0.5), post = paint('#ffffff', 0.8), pad = matt('#1d4fa8', 0.4), lace = matt('#fffbf0', 0.4);
export default function () { const K = start('noah2'), { P, C } = K, zc = 0.12, H = 0.655, RR = 0.375, cy = 0.145, r = (z) => RR * Math.pow(max(0, 1 - ((z - zc) / H) ** 2), 0.60);
  const f = (x, y, z) => { const q = max(zc - H + 0.004, min(zc + H - 0.004, z)); return max((hypot(x / 1.12, y - cy) - r(q)) * 0.72, abs(z - zc) - H); }, ends = (z) => abs(abs(z - zc) - 0.445) , seam = (x, y, z) => { const a = atan2(y - cy, x), d = abs(((a + PI / 4) / (PI / 2) % 1 + 1) % 1 - 0.0); return min(d, 1 - d) * PI / 2 * r(z); };
  K.hull(both(0.03, (x, y, z) => f(x, y, z) + 0.007 * max(0, 1 - seam(x, y, z) / 0.018), (x, y) => -0.10 - y), L1, { hole: egg(0, 0.47, -0.05, 0.26, 0.34, 0.24), inside: L2, paint: (p) => (abs(p[2] - zc) > 0.455 ? W : ends(p[2]) < 0.012 ? L2 : seam(...p) < 0.009 ? L2 : null), cuts: [(x, y, z) => abs(z - zc) - 0.455, (x, y, z) => abs(z - zc) - 0.434], sill: [-0.08, -0.045], tris: 3200, crease: 45 });
  // laces, a valve, his number
  const top = (z, up = 0) => cy + r(z) + up; K.tube([0.24, 0.31, 0.38, 0.45].map(z => [0, top(z, 0.004), z]), 0.007, lace, { seg: 5 }); for (let i = 0; i < 6; i++) { const z = 0.25 + i * 0.038; K.tube([[-0.052, top(z, -0.006), z], [0, top(z, 0.013), z], [0.052, top(z, -0.006), z]], 0.0085, lace, { seg: 5 }); }
  C.main = L1; for (const s of [1, -1]) C.sticker(f, 'scrum', [s * 0.7, 0.215, 0.30], [0, 0, -s * 0.44], [0, 0.121, 0], [-s, 0, 0], 12, 4);
  // the posts, their pads, a flag each side of a try
  for (const s of [1, -1]) { K.tube([[s * 0.25, 0.10, -0.40], [s * 0.25, 0.30, -0.42], [s * 0.25, 0.77, -0.42]], 0.016, post, { seg: 8 }); K.cyl(s * 0.25, 0.36, -0.42, 1, 0.036, 0.085, pad, { seg: 10 }); } K.tube([[-0.25, 0.55, -0.42], [0.25, 0.55, -0.42]], 0.014, post, { seg: 8 });
  for (const s of [1, -1]) { K.tube([[s * 0.17, 0.24, 0.60], [s * 0.20, 0.45, 0.61]], 0.005, post, { seg: 4 }); C.cloth((u, v) => [s * 0.20 + 0.006 * sin(u * 6), 0.445 - v * 0.06, 0.60 - u * 0.09], 4, 1, pad); }
  K.wheels({ rim: W, hub: L1 }).pipes(0.12, -0.04, -0.455, 0xffa040, 0.034).in({ id: 'noah', y: 0.155, z: -0.055 }); C.light(0.20, 0.10, 0.60, 0.044, 1, undefined, { ry: 0.35 }); void chrome; void cut; void box; void cos; return C; }
