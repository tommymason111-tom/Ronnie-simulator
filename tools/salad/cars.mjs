// EVERYBODY'S OWN CAR, made ahead: node tools/salad/cars.mjs [ids]   (MESHOPT: solid.mjs; after decals.py). Writes assets/salad/<id>.car, and their marks into
// js/salad/cars.js, so a changed one's fetched again. The shapes are in the files under tools/salad/cars/, one a person; their drivers were sat down by drivers.mjs
import fs from 'fs'; import crypto from 'crypto'; import { ROOT } from './solid.mjs';
import { Car, write, Pile, paint, chrome, matt, side, tint, dark, black, white, red, FLOOR, col, pic } from './garage.mjs';
import { box, cut, join, drawn, egg, rod, mirror } from './solid.mjs';
import { CARS } from '../../js/salad/data.js';
const OUT = ROOT + '/assets/salad/', ALL = [...Object.keys(CARS), 'spare', 'tomato'], ask = process.argv.slice(2), ids = ask.length ? ask : ALL, { sin, cos, PI, hypot, atan2, abs, max } = Math;

// a plain little open car: anybody's till their own's made, and the hire car
export function plain(id, c = ['#9aa3ad', '#40464d']) {
  const C = new Car(id), hull = drawn([[-0.5, 0.04], [-0.5, 0.3], [-0.42, 0.4], [-0.1, 0.4], [0.3, 0.38], [0.66, 0.3], [0.74, 0.2], [0.74, 0.03], [0.6, -0.02], [-0.4, -0.02]], [[-0.5, 0.36], [-0.4, 0.42], [0, 0.43], [0.5, 0.42], [0.7, 0.34], [0.74, 0.28]], null, 0.09), hole = box(0, 0.36, 0.0, 0.62, 0.4, 0.62, 0.1), arch = mirror(join(0, rod([0.3, -0.02, 0.48], [0.6, -0.02, 0.48], 0.2), rod([0.3, 0.0, -0.27], [0.6, 0.0, -0.27], 0.215)));
  C.solid(cut(0.03, hull, hole, arch), (p) => (p[1] < 0.045 ? side : hypot(p[0], p[2] - 0) && abs(p[0]) < 0.1 && (p[2] > 0.3 || p[2] < -0.3) ? PA[1] : PA[0]), { tris: 2400, cuts: [(x, y) => y - 0.045, (x) => abs(x) - 0.1] }); C.wheels({ x: 0.365, z: 0.48, r: 0.17, w: 0.15 }, { x: 0.365, z: -0.27, r: 0.19, w: 0.16 }); C.light(0.24, 0.2, 0.715, 0.055); C.light(0.27, 0.22, -0.49, 0.045, -1, red); C.screen({}); C.steering({}); C.flame(0.14, 0.1, -0.5, 0.05, 0xffb040); C.flame(-0.14, 0.1, -0.5, 0.05, 0xffb040); return C;
  function PA_() {} void PA_; }
let PA = [];
function tomato() { const C = { P: new Pile(), X: null, W: [], info: {} }, P = C.P, R = 1.05, red2 = { c: [0.78, 0.028, 0.012], gloss: 0.94 }, pale = { c: [0.86, 0.10, 0.02], gloss: 0.94 }, green = { c: [0.10, 0.30, 0.035], gloss: 0.45 }, stem = { c: [0.16, 0.36, 0.05], gloss: 0.4 };
  const f = (x, y, z) => { const r = hypot(x, y, z), a = atan2(z, x), h = hypot(x, z) / (r || 1), l = 1 - 0.028 * (0.5 - 0.5 * cos(a * 5)) * h * h - (y > 0 ? 0.13 : 0.05) * Math.exp(-((h / 0.3) ** 2)); return (r - R * l) * 0.9; };
  P.solid(f, [-1.2, -1.2, -1.2], [1.2, 1.2, 1.2], { cell: 0.075, tris: 1500, err: 0.012, mat: (p) => (Math.sin(atan2(p[2], p[0]) * 5) > 0.72 && p[1] > -0.2 ? pale : red2) });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + 0.2, w = 0.11; P.sheet((u, v) => { const s = (u * 2 - 1) * w * sin(PI * (0.12 + 0.88 * v)) * 1.25, l = 0.03 + 0.62 * v, x = cos(a) * l - sin(a) * s, z = sin(a) * l + cos(a) * s; let y = 1.1; for (let k = 0; k < 30; k++) y -= f(x, y, z) * 0.9; return [x, y + 0.02 + 0.12 * v * v * v, z]; }, 2, 6, { mat: green, flip: true }); P.sheet((u, v) => { const s = (u * 2 - 1) * w * sin(PI * (0.12 + 0.88 * v)) * 1.25, l = 0.03 + 0.62 * v, x = cos(a) * l - sin(a) * s, z = sin(a) * l + cos(a) * s; let y = 1.1; for (let k = 0; k < 30; k++) y -= f(x, y, z) * 0.9; return [x, y + 0.012 + 0.12 * v * v * v, z]; }, 2, 6, { mat: green }); }
  P.tube([[0, 0.86, 0], [0.01, 1.0, 0], [0.04, 1.1, 0.02], [0.1, 1.19, 0.03]], (t) => 0.06 - 0.018 * t, 8, { mat: stem }); for (const [x, z, y] of [[1, 0.2, 0.05], [-0.8, -0.7, -0.25]]) { const d = [-x, -y, -z], l = hypot(...d), n = d.map(v => v / l), du = [-n[2], 0, n[0]].map(v => v * 0.62 / hypot(n[0], n[2])), dv = [0, 0.62, 0]; P.decal(f, [x * 1.3, y * 1.3 + 0.0, z * 1.3], du.map(v => -v), dv, n, 6, 6, pic('ripe'), { mat: { ...red2, gloss: 0.6 }, lift: 0.006 }); }
  P.shade({ n: 40, far: 0.7 }); return C; }

const marks = {}, js = ROOT + '/js/salad/cars.js', src = fs.readFileSync(js, 'utf8'), old = JSON.parse((/const MADE = (\{[^}]*\})/.exec(src) || [])[1].replace(/(\w+):/g, '"$1":').replace(/'/g, '"') || '{}'); Object.assign(marks, old); const mark = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 8);
let sum = 0; for (const id of ids) {
  const t0 = Date.now(), f = ROOT + '/tools/salad/cars/' + id + '.mjs'; let C; if (id === 'tomato') C = tomato(); else if (fs.existsSync(f)) C = await (await import(f)).default(); else { PA = (CARS[id] || { c: ['#9aa3ad', '#40464d'] }).c.map(c => paint(c)); C = plain(id); }
  if (C.X) C.P.shade({ floor: FLOOR, n: 48, far: 0.55 }); const r = write(C); fs.writeFileSync(OUT + id + '.car', r.out); marks[id] = mark(r.out); sum += r.out.length; console.log(id.padEnd(8), String(r.tris).padStart(6), 'triangles', String(r.corners).padStart(6), 'corners', Math.round(r.out.length / 1024) + ' KB', ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
marks.decals = mark(fs.readFileSync(OUT + 'decals.webp')); const now = fs.readFileSync(js, 'utf8'); fs.writeFileSync(js, now.replace(/const MADE = \{[^}]*\}/, `const MADE = { ${Object.entries(marks).sort().map(([k, v]) => k + ": '" + v + "'").join(', ')} }`)); console.log(Math.round(sum / 1024) + ' KB'); void chrome; void matt; void tint; void dark; void black; void white; void egg; void col; void max;
