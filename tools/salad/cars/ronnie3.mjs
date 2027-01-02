// THE BED: unmade. There's a crater where he goes, and a can of MONSTER on the headboard (his own mix)
import { start, pic, paint, matt, chrome, gold, steel, box, cut, join, egg, smooth } from '../bodies.mjs';
const { sin, cos, PI, max, hypot } = Math, wd = matt('#6a3d20', 0.6), sheet = matt('#f2ead8', 0.2), duvet = matt('#3c4f9e', 0.25), pil = matt('#fffdf4', 0.2);
export default function () { const K = start('ronnie3'), { P, C } = K;
  K.hull(box(0, -0.02, 0.12, 0.84, 0.13, 1.22, 0.03), wd, { hole: null, sill: [-0.075, -0.035], tris: 900 });
  // the mattress, sagging where he lies in it
  const sag = (x, z) => 0.10 * Math.exp(-(x * x / 0.05 + (z + 0.06) ** 2 / 0.06)); K.sum((x, y, z) => box(0, 0.12, 0.10, 0.82, 0.18, 1.14, 0.06)(x, y + sag(x, z), z), [0, 0.12, 0.1], [0.45, 0.17, 0.62], sheet, 700, { cell: 0.018 });
  // the duvet: thrown back, in lumps, over both sides
  const wav = (x, z) => 0.018 * sin(x * 13 + z * 9) + 0.014 * sin(z * 21 - x * 7); P.sheet((u, v) => { const s = u * 2 - 1, z = 0.13 + v * 0.60, e = max(0, Math.abs(s) - 0.78) / 0.22, x = Math.sign(s) * (Math.min(Math.abs(s), 0.78) / 0.78 * 0.41 + e * 0.045), f = max(0, v - 0.9) / 0.1; return [x, 0.255 + 0.05 * sin(PI * Math.min(1, v * 1.6)) + wav(x, z) - max(e * (0.17 + 0.03 * sin(z * 17)), f * 0.15), z + f * 0.02 - 0.0]; }, 26, 18, { mat: duvet, t: 1, uv: pic('duvet', 2), flip: true });
  P.sheet((u, v) => { const a = v * 2 * PI, s = u * 2 - 1, r = 0.052 + 0.012 * sin(u * 19); return [s * 0.43, 0.262 + sin(a) * r + 0.01 * sin(u * 11), 0.15 + cos(a) * r - 0.03 * (1 - s * s)]; }, 20, 8, { mat: sheet });
  // headboard, footboard, bars and knobs
  for (const [z, h] of [[-0.50, 0.46], [0.735, 0.27]]) { for (const s of [1, -1]) { K.tube([[s * 0.41, -0.08, z], [s * 0.41, h, z]], 0.026, gold, { seg: 8 }); K.ball(s * 0.41, h + 0.03, z, 0.042, 0.042, 0.042, gold); } const L = []; for (let i = 0; i <= 10; i++) { const s = i / 5 - 1; L.push([s * 0.41, h - 0.02 + 0.09 * cos(s * PI / 2), z]); } K.tube(L, 0.02, gold, { seg: 7 }); K.tube([[-0.41, 0.06, z], [0.41, 0.06, z]], 0.016, gold, { seg: 6 }); for (let i = -3; i <= 3; i++) K.tube([[i * 0.105, 0.06, z], [i * 0.105, h - 0.02 + 0.09 * cos(i * 0.105 / 0.41 * PI / 2), z]], 0.010, gold, { seg: 5 }); }
  for (const s of [1, -1]) P.put(s * 0.20, 0.27, -0.38, -0.45, s * 0.1, s * 0.05, 1, () => K.sum((x, y, z) => { const q = 1 - 0.35 * max(0, (Math.abs(x) / 0.18) ** 2 * (Math.abs(z) / 0.12) ** 2); return egg(0, 0, 0, 0.21 * q, 0.075, 0.145 * q)(x, y, z); }, [0, 0, 0], [0.24, 0.1, 0.18], pil, 220));
  // the can, on its own shelf; half a kebab for later
  K.brick(0.24, 0.475, -0.53, 0.26, 0.018, 0.12, wd); const c = [[0, 0], [0.034, 0], [0.040, 0.008], [0.040, 0.105], [0.032, 0.118], [0, 0.118]]; P.turned(c, 0.30, 0.485, -0.53, 1, 12, { mats: [steel, steel, paint('#12141a', 0.85), steel, steel] }); K.cyl(0.30, 0.54, -0.53, 1, 0.0408, 0.028, paint('#7cff3a', 0.6), { open: 1, seg: 12 }); 
  K.wheels({ rim: gold, hub: gold }).pipes(0.18, -0.02, -0.52, 0x9aff50, 0.034).in({ id: 'ronnie', y: 0.12, z: -0.10, wheel: false }); C.light(0.27, 0.02, 0.745, 0.042); void chrome; void join; void cut; void smooth; return C; }
