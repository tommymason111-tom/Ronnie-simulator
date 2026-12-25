// THE SALAD BOWL's outside and its boost (tools/salad/bowl.mjs): what's round the glass, and what stands on the pads
import { Pile } from './solid.mjs';
export function dress() {
  const can = new Pile(), chips = new Pile(), black = { c: [0.01, 0.011, 0.012], gloss: 0.8, metal: 0.3 }, steel = { c: [0.6, 0.62, 0.65], gloss: 0.9, metal: 1 }, green = { c: [0.25, 1, 0.05], gloss: 0.5, em: 0.8 }, card = { c: [0.75, 0.08, 0.05], gloss: 0.3 }, chip = { c: [0.9, 0.55, 0.12], gloss: 0.3 };
  can.turned([[0, 0], [0.27, 0], [0.36, 0.08], [0.36, 0.6], [0.36, 0.8], [0.36, 1.18], [0.29, 1.32], [0.27, 1.34], [0.25, 1.28], [0, 1.28]], 0, 0, 0, 1, 20, { mats: [steel, steel, black, green, black, steel, steel, steel, steel] });
  chips.solid((x, y, z) => Math.max(Math.abs(x) - 0.42, Math.abs(z) - 0.28, Math.abs(y - 0.1) - 0.1), [-0.5, -0.05, -0.4], [0.5, 0.3, 0.4], { cell: 0.05, tris: 60, mat: card }); chips.solid((x, y, z) => Math.hypot(x / 0.4, (y - 0.2) / 0.14, z / 0.26) - 1, [-0.5, 0.05, -0.4], [0.5, 0.5, 0.4], { cell: 0.05, tris: 120, mat: chip });
  for (const p of [can, chips]) p.shade({ floor: 0, far: 0.5 }); return { can, chips };
}
