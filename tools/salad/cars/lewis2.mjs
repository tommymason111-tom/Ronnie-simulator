// THE PROTEIN TUB: WHEY TOO MUCH. A scoop the size of him on the front
import { start, pic, paint, matt, chrome, steel, dark, slab, tub, oval, pit, box, cut, join, egg } from '../bodies.mjs';
const { sin, cos, PI, max } = Math, blk = paint('#1b1c22', 0.75), red = paint('#e53935', 0.8), pow = matt('#efdcb8', 0.05), pow2 = matt('#d9bd8c', 0.05), grey = matt('#3a3d46', 0.5);
export default function () { const K = start('lewis2'), { P, C } = K, z0 = -0.03;
  K.frame(grey, { z0: -0.47, z1: 0.70, w: 0.80, y: -0.045 });
  // the tub: ribbed, its label all the way round, the lid's thread
  K.sum(cut(0.01, tub(0.415, 0.42, -0.02, 0.43, (y) => 1 - 0.03 * max(0, sin((y + 0.02) * 6.9)), 0.03, z0), tub(0.33, 0.335, 0.02, 0.9, () => 1, 0.03, z0 - 0.02), (x, y, z) => max(Math.hypot(y - 0.0, z + 0.27) - 0.185, 0.27 - Math.abs(x))), [0, 0.2, z0], [0.46, 0.25, 0.46], (p) => (Math.hypot(p[0] / 0.335, (p[2] - z0 + 0.02) / 0.34) < 1.0 && p[1] > 0.02 ? grey : blk), 900);
  for (let q = 0; q < 4; q++) P.sheet((u, v) => { const a = -(u + q - 0.5) / 4 * 2 * PI, y = 0.075 + v * 0.285, k = 1 - 0.03 * max(0, sin((y + 0.02) * 6.9)) + 0.012; return [cos(a) * 0.415 * k, y, z0 + sin(a) * 0.42 * k]; }, 9, 3, { mat: blk, t: 1, uv: pic('whey', 2) });
  for (const y of [0.385, 0.415]) K.tube(Array.from({ length: 33 }, (_, i) => { const a = i / 32 * 2 * PI; return [cos(a) * 0.41, y, z0 + sin(a) * 0.415]; }), 0.012, red, { seg: 6, caps: false });
  // powder to the top of it, heaped, and spilt
  K.sum(cut(0.03, join(0.05, slab(oval(0.35, 0.355, z0), 0.30, 0.40, 0.02), egg(0.12, 0.40, 0.19, 0.17, 0.05, 0.09)), pit(-0.07, 0.46, 0.38, 0.6, 0.86, 0.14)), [0, 0.38, z0], [0.38, 0.09, 0.4], pow, 420);
  // the lid: on the back, like a spare wheel
  K.cyl(0, 0.20, -0.478, 2, 0.265, 0.026, red, { seg: 26 }); for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; K.brick(cos(a) * 0.267, 0.20 + sin(a) * 0.267, -0.478, 0.016, 0.014, 0.044, red, { rz: a }); } K.cyl(0, 0.20, -0.505, 2, 0.20, 0.008, blk, { seg: 22 }); K.tube([[0.225, 0.20, -0.507], [0.19, 0.20, -0.514]], 0.018, steel);
  // the scoop on the bonnet, full; a shaker; a bar with plates for a bumper
  K.sum(cut(0.01, join(0.012, tub(0.125, 0.125, 0.02, 0.17, (y) => 0.8 + 0.2 * (y - 0.02) / 0.15, 0.02, 0.555), box(-0.24, 0.155, 0.555, 0.26, 0.022, 0.045, 0.01)), tub(0.105, 0.105, 0.05, 0.4, () => 1, 0.01, 0.555)), [-0.12, 0.1, 0.555], [0.27, 0.1, 0.15], red, 380); K.ball(0, 0.15, 0.555, 0.108, 0.075, 0.108, pow, { seg: 12 }); K.ball(0.02, 0.2, 0.55, 0.05, 0.04, 0.05, pow2, { seg: 9 });
  K.cyl(0.27, 0.10, 0.53, 1, 0.052, 0.10, { ...paint('#d8dce4', 0.9) }, { r1: 0.062 }); K.cyl(0.27, 0.215, 0.53, 1, 0.066, 0.022, red); K.cyl(0.29, 0.25, 0.53, 1, 0.02, 0.02, blk);
  K.cyl(0, -0.005, 0.745, 0, 0.013, 0.42, chrome, { seg: 8 }); for (const s of [1, -1]) { K.cyl(s * 0.33, -0.005, 0.745, 0, 0.095, 0.017, dark, { seg: 18 }); K.cyl(s * 0.285, -0.005, 0.745, 0, 0.07, 0.014, red, { seg: 16 }); }
  K.wheels({ rim: red, hub: steel }).pipes(0.2, -0.05, -0.49, 0xffc060, 0.034).in({ id: 'lewis', y: 0.13, z: -0.08 }); C.light(0.15, 0.03, 0.715, 0.04); return C; }
