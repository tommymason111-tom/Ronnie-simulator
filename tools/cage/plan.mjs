// WATERSIDE FARM, measured (docs/kickabout/astro.md): docs/kickabout/astro-plan.json in true metres, and the smaller things traced off the same straight-down
// picture since (every parked car, the spare goals, the trees), in its pixels (1290 x 2796; 50 m = 237.5 of them), turned into metres by the sum tools/fives/astroplan.py has
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), D = JSON.parse(fs.readFileSync(ROOT + '/docs/kickabout/astro-plan.json', 'utf8'));
const { hypot, atan2, PI } = Math, PX = 237.5 / 50, UX = 302.5 / hypot(302.5, 364.5), UY = -364.5 / hypot(302.5, 364.5);
export const P = D.metres, RAMPS = D.ramps;
export const px = (x, y) => { const a = x - 525, b = y - 938; return [(-UY * a + UX * b) / PX, -(UX * a + UY * b) / PX]; };
// which way the car park's rows and the buildings run: [u: to the right in that picture, v: down it], as directions on the ground
const un = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
export const U = un(px(0, 0), px(100, 0)), V = un(px(0, 0), px(0, 100)), TURN = atan2(V[0], V[1]), at = (u, v) => [u * U[0] + v * V[0], u * U[1] + v * V[1]], uv = (x, z) => [x * U[0] + z * U[1], x * V[0] + z * V[1]];      // (TURN: a thing facing +z turned by this faces down that picture, to the road)
// ---- every car that was parked that day, a row at a time: [how far down, which way (v nose to the road, h across), how far along each]. crop: (80, 1340) into the picture
const ROWS = [
  [136, 'v', 283, 298, 310, 344, -367, 400, 422, 433, 459, 472, 486, -500, 512, 527, 540, 567], [160, 'h', 521, 561], [126, 'h', 567], [111, 'h', -567],
  [197, 'v', 281, 355, 402, 446, 491, 513, 527, 540, 552], [219, 'v', 297, 353, 422, 456, 468, 491, 514, 526, 537, 550], [203, 'v', 567, 581],
  [252, 'v', 290, 304, 331, 356, 370, 395, 409, 448, 462, 489, 503, 530], [277, 'v', 318, 345, 383, 421, 436, 475, 516, 544],
  [313, 'v', 130, 261, 276, 288, 302, 314, 326, -343, 388, 400, 418, 430, 443, 455, 467, 480, 493, 505, 529], [327, 'v', -31, 67, 98],
  [343, 'h', 199, 230, 256, 330, 365, 392, 420, 443, 468, 489], [350, 'd', 515],
  [376, 'v', 117, 129, 141, 170, 183, 209, 221, 234, 273, 300, 330, 343, 372, 385, 417, 429, 441, 452, 465, 477, -508], [397, 'v', 418, 430, 442, 454, 466, 478, 497, 510], [403, 'v', 30, 43, 62, 74, 87, 148, 171, 184, 263, 291, 303, 318, 330, 345, 360], [418, 'd', 223, -411],
  [455, 'v', 39, 53, 66, 82, 112, 130, 154, 168, 182, 208, 221, 237, 252, 285, 312, -346, 359, 373, 386, 413, 428, 455, 470, 482, 493, 505, 518, 531],
  [155, 'h', 622], [175, 'h', 622], [193, 'h', 622], [213, 'h', 622], [233, 'h', 622], [252, 'h', 622], [275, 'h', 622], [293, 'h', 622], [325, 'h', 622], [122, 'd', 608], [163, 'v', 603], [195, 'v', 600], [222, 'v', 601], [300, 'v', 603], [330, 'v', 603], [358, 'v', 603], [392, 'v', 603], [420, 'v', 603], [455, 'v', 603],
  [298, 'h', 561], [312, 'h', 566], [326, 'h', 566, 587], [342, 'h', 566], [370, 'h', 560], [445, 'v', 585],
  [88, 'v', -713, 725, 755, 768, 791, 828, 874], [41, 'v', 715, 729, 755, 768, 813], [41, 'h', 845, -938], [33, 'h', 979], [84, 'd', 1037],
  [418, 'v', 686, 707, -732, 768, 780, 792, 810], [369, 'h', 872], [105, 'v', 1112, 1125, 1158, 1170], [440, 'v', 957], [466, 'v', 957], [446, 'v', 978]];
export const CARS = ROWS.flatMap(([y, way, ...xs]) => xs.map(x => { const [X, Z] = px(Math.abs(x) + 80, y + 1340); return { x: X, z: Z, ry: TURN + (way === 'h' ? PI / 2 : way === 'd' ? 0.6 : 0), red: x < 0 }; })).filter(c => Math.hypot(c.x - 136.6, c.z - 118.4) > 1);      // (the one just turning in is left out: that's the lane the opening comes in by)
// ---- and how it was from close to, where the opening comes through: the rows by the hut and the centre weren't full. [u, v, which way (0: nose to the road), its paint, its shape]: these stand where they stood, whatever the picture from above had there
const STOOD = [[36.4, 151.0, PI / 2, 0x121316, 'rough'], [14.2, 113.5, 0, 0xadb4ba, 'hatch'], [21.0, 113.25, PI, 0x9aa9b6, 'small'], [8.0, 114.3, 0, 0x121316, 'pickup'], [24.55, 125.5, PI / 2, 0xe6e9ea, 'hatch']];
{ const gone = CARS.map(c => uv(c.x, c.z)).map(([u, v]) => (u > 21.9 && u < 39 && v > 105 && v < 182) || [...STOOD, [16, 118.3], [11.6, 113.3], [17.3, 113.3], [5.7, 113.3]].some(p => hypot(p[0] - u, p[1] - v) < 2.3)); for (let i = CARS.length - 1; i >= 0; i--) if (gone[i]) CARS.splice(i, 1); for (const [u, v, t, c, k] of STOOD) { const [x, z] = at(u, v); CARS.push({ x, z, ry: TURN + t, c, k }); } }
// the spare white goals stood about on it, as they were; the ones that were on our pitch put behind its ends: [x, z, which way they face]
export const GOALS = [[-15.1, 41.8, 0.1], [15.2, 41.9, PI + 0.1], [-5.2, -46.9, PI], [-26.4, -46.2, PI / 2 + 0.2], [-25.6, 44.6, 2.2]];
// the line of bushes and trees on the left, [x, z] to [x, z]; the hedges and woods further off, the same: with how tall and how deep
export const TREES = [[px(232, 960), px(330, 870)], [px(330, 870), px(478, 695)], [px(0, 1060), px(150, 1010)], [px(150, 1010), px(232, 960)]];
// ---- what a flat quarter is asked: where s (0..1 along its first edge) and t (0..1 along its second) is
export const on = (q, s, t) => [0, 1].map(k => (q[0][k] * (1 - s) + q[1][k] * s) * (1 - t) + (q[3][k] * (1 - s) + q[2][k] * s) * t);
export const mid = (q) => [0, 1].map(k => q.reduce((a, p) => a + p[k], 0) / q.length), far = (a, b) => hypot(b[0] - a[0], b[1] - a[1]), lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// a shape pushed out (or in, less than 0) all round by d
export const swell = (q, d) => { const n = q.length; let A = 0; for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } const s = A > 0 ? 1 : -1;
  return q.map((p, i) => { const a = un(q[(i + n - 1) % n], p), b = un(p, q[(i + 1) % n]), N = [a[1] + b[1], -a[0] - b[0]], k = 1 + a[0] * b[0] + a[1] * b[1]; return [p[0] + s * d * N[0] / Math.max(0.35, k), p[1] + s * d * N[1] / Math.max(0.35, k)]; }); };
