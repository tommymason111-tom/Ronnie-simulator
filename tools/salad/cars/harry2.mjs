// THE WHITE VAN: it's flowers. It says it's flowers
import { start, paint, matt, chrome, steel, dark, red, amber, vanBody, box, heart, bouquet } from '../bodies.mjs';
const { sin, cos, PI } = Math, W = paint('#eceff1', 0.6), dirt = matt('#b9ad98', 0.2), card = matt('#c39a63', 0.2), pink = paint('#d81b60', 0.6), str = matt('#efe6cc', 0.2), alu = { ...paint('#c4c9cf', 0.7), metal: 0.5 };
export default function () { const K = start('harry2'), { P, C } = K;
  vanBody(K, W, { top: 0.475, back: -0.505, nose: 0.71, w: 0.425, low: (p) => (p[1] < -0.015 + 0.03 * sin(p[2] * 11) * sin(p[2] * 5) ? dirt : null), cuts: [(x, y, z) => y + 0.015 - 0.03 * sin(z * 11) * sin(z * 5)] }); K.in({ id: 'harry', y: 0.12, z: 0.155 });
  // a cardboard heart on string down each side, his name
  K.sides('flowers', 0.4285, 0.165, -0.27, 0.40, 0.123, { mat: W });
  for (const s of [1, -1]) { K.brick(s * 0.432, 0.075, -0.05, 0.008, 0.012, 0.90, pink, { ghost: 1 }); K.brick(s * 0.425, 0.235, 0.0, 0.01, 0.34, 0.008, matt('#b4b9be', 0.3), { ghost: 1 }); K.brick(s * 0.436, 0.20, 0.03, 0.012, 0.016, 0.05, dark); K.sum(box(s * 0.47, 0.27, 0.43, 0.07, 0.10, 0.035, 0.012), [s * 0.47, 0.27, 0.43], [0.05, 0.07, 0.03], dark, 50); }
  // the back doors: windows, hinges, what somebody's wrote in the dirt
  for (const s of [1, -1]) { K.brick(s * 0.19, 0.35, -0.513, 0.29, 0.13, 0.01, { c: [0.03, 0.036, 0.05], gloss: 0.95, metal: 0.3 }); for (const y of [0.39, 0.05]) K.brick(s * 0.40, y, -0.512, 0.05, 0.022, 0.016, alu); } K.brick(0, 0.20, -0.512, 0.008, 0.50, 0.008, dark, { ghost: 1 }); K.brick(0.045, 0.20, -0.518, 0.014, 0.10, 0.018, dark); K.sign('call', -0.02, 0.155, -0.5205, 0.52, 0.14, { ry: PI, mat: W });
  // the roof: a rack, a ladder, and what's for her
  for (const z of [-0.40, -0.06]) { K.tube([[-0.36, 0.47, z], [-0.36, 0.53, z], [0.36, 0.53, z], [0.36, 0.47, z]], 0.011, alu, { seg: 5 }); } for (const x of [0.17, 0.33]) K.tube([[x, 0.553, -0.52], [x, 0.553, -0.2], [x, 0.553, 0.14]], 0.012, alu, { seg: 5 }); for (let i = 0; i < 7; i++) K.tube([[0.17, 0.553, -0.47 + i * 0.095], [0.33, 0.553, -0.47 + i * 0.095]], 0.009, alu, { seg: 5 });
  P.put(-0.12, 0.585, -0.42, 1.32, 0, 0.16, 1, () => bouquet(K, 0, 0, 0, 0.42, card, ['#d81b60', '#ff6f91', '#c2182b', '#fff3f6']));
  K.wheels({ rim: { ...paint('#8f959c', 0.6), metal: 0.4 }, hub: dark }).pipes(0.24, -0.075, -0.50, 0xb0b8c0, 0.028); C.light(0.28, 0.085, 0.705, 0.052, 1, undefined, { rx: -0.2 }); C.light(0.375, 0.04, -0.505, 0.026, -1, red); C.light(0.375, 0.10, -0.505, 0.022, -1, amber, { glow: 0 }); void cos; void str; void steel; void chrome; return C; }
