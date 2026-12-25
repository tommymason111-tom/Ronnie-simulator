// EVERYBODY'S OWN CAR, made ahead: node tools/salad/cars.mjs [ids]   (MESHOPT: solid.mjs; after decals.py). Writes assets/salad/<id>.car, and their marks into
// js/salad/cars.js, so a changed one's fetched again. The shapes are in the files under tools/salad/cars/, one a person; their drivers were sat down by drivers.mjs
import fs from 'fs'; import crypto from 'crypto'; import { ROOT } from './solid.mjs';
import { Car, write, Pile, paint, chrome, matt, side, tint, dark, black, white, red, FLOOR, GROUND, col, pic } from './garage.mjs';
import { box, cut, join, drawn, egg, rod, mirror } from './solid.mjs';
import { CARS } from '../../js/salad/data.js';
const OUT = ROOT + '/assets/salad/', ALL = [...Object.keys(CARS), 'spare'], ask = process.argv.slice(2), ids = ask.length ? ask : ALL, { sin, cos, PI, hypot, atan2, abs, max } = Math;

// a plain little open car: anybody's till their own's made, and the hire car
export function plain(id, c = ['#9aa3ad', '#40464d']) {
  const C = new Car(id), hull = drawn([[-0.5, 0.04], [-0.5, 0.3], [-0.42, 0.4], [-0.1, 0.4], [0.3, 0.38], [0.66, 0.3], [0.74, 0.2], [0.74, 0.03], [0.6, -0.02], [-0.4, -0.02]], [[-0.5, 0.36], [-0.4, 0.42], [0, 0.43], [0.5, 0.42], [0.7, 0.34], [0.74, 0.28]], null, 0.09), hole = box(0, 0.36, 0.0, 0.62, 0.4, 0.62, 0.1), arch = mirror(join(0, rod([0.3, -0.02, 0.48], [0.6, -0.02, 0.48], 0.2), rod([0.3, 0.0, -0.27], [0.6, 0.0, -0.27], 0.215)));
  C.f = cut(0.03, hull, hole, arch); C.main = PA[0]; C.solid(C.f, (p) => (p[1] < 0.045 ? side : hypot(p[0], p[2] - 0) && abs(p[0]) < 0.1 && (p[2] > 0.3 || p[2] < -0.3) ? PA[1] : PA[0]), { tris: 2400, cuts: [(x, y) => y - 0.045, (x) => abs(x) - 0.1] }); C.wheels({ x: 0.365, z: 0.48, r: 0.17, w: 0.15 }, { x: 0.365, z: -0.27, r: 0.19, w: 0.16 }); C.light(0.24, 0.2, 0.715, 0.055); C.light(0.27, 0.22, -0.49, 0.045, -1, red); C.screen({}); C.dummy(0, 0.03, -0.08); C.sticker(C.f, 'hire', [0, 0.2, -0.7], [-0.4, 0, 0], [0, 0.0625, 0], [0, 0, 1], 4, 2); C.flame(0.14, 0.1, -0.5, 0.05, 0xffb040); C.flame(-0.14, 0.1, -0.5, 0.05, 0xffb040); return C;
  function PA_() {} void PA_; }
let PA = [];

async function one(id) { const C = await drawn1(id); return C.fit ? C.fit() : C; }
async function drawn1(id) { const f = ROOT + '/tools/salad/cars/' + id + '.mjs'; if (fs.existsSync(f)) return (await import(f)).default(); PA = (CARS[id] || { c: ['#9aa3ad', '#40464d'] }).c.map(c => paint(c)); return plain(id); }
// PEEK=<picture>: only a look at them, with no browser (peek.mjs); nothing's written
if (process.env.PEEK) { const { sheet, png, picture } = await import('./peek.mjs'), L = []; for (const id of ids) { const t0 = Date.now(), C = await one(id), gone = C.trim ? C.trim(48) : 0; C.P.shade({ floor: GROUND, n: 24, far: 0.55 }); L.push({ car: C, who: C.who ? picture('', C.who) : null, team: 0 }); const by = {}; for (let i = 0; i < C.P.i.length; i += 3) { const v = C.P.v[C.P.i[i]], k = v.t === 2 ? 'driver' : v.part > 0 && v.part < 7 ? 'wheels' : v.part ? 'moving' : 'body'; by[k] = (by[k] || 0) + 1; } console.log(id.padEnd(8), C.P.i.length / 3, JSON.stringify(by), 'hidden', gone, C.X ? C.X.i.length / 3 : '', 'triangles', ((Date.now() - t0) / 1000).toFixed(1) + 's'); } const V = (process.env.VIEWS || 'front,back').split(','); png(sheet(L, { views: V, size: +process.env.SIZE || 420, cols: +process.env.COLS || V.length * (L.length > 2 ? 2 : 1) }), process.env.PEEK); process.exit(0); }
const marks = {}, js = ROOT + '/js/salad/cars.js', src = fs.readFileSync(js, 'utf8'), old = JSON.parse((/const MADE = (\{[^}]*\})/.exec(src) || [])[1].replace(/(\w+):/g, '"$1":').replace(/'/g, '"') || '{}'); Object.assign(marks, old); const mark = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 8);
const { sheet, png, picture } = await import('./peek.mjs'); let sum = 0; for (const id of ids) {
  const t0 = Date.now(), C = await one(id);
  if (C.trim) C.trim(); if (C.X) C.P.shade({ floor: GROUND, n: 48, far: 0.55 }); const r = write(C); fs.writeFileSync(OUT + id + '.car', r.out); marks[id] = mark(r.out); sum += r.out.length; { const f = OUT + id + '.webp'; png(sheet([{ car: C, who: C.who ? picture('', C.who) : null, trim: [1, 0.86, 0.5] }], { views: ['menu'], size: 384, cols: 1, clear: true }), f, ['-gravity', 'center', '-crop', '384x320+0+8', '+repage', '-quality', '82']); marks['p_' + id] = mark(fs.readFileSync(f)); sum += fs.statSync(f).size; }
  console.log(id.padEnd(8), String(r.tris).padStart(6), 'triangles', String(r.corners).padStart(6), 'corners', Math.round(r.out.length / 1024) + ' KB', ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
marks.decals = mark(fs.readFileSync(OUT + 'decals.webp')); const now = fs.readFileSync(js, 'utf8'); fs.writeFileSync(js, now.replace(/const MADE = \{[^}]*\}/, `const MADE = { ${Object.entries(marks).sort().map(([k, v]) => k + ": '" + v + "'").join(', ')} }`)); console.log(Math.round(sum / 1024) + ' KB'); void chrome; void matt; void tint; void dark; void black; void white; void egg; void col; void max;
