// THE SALAD BOWL, made ahead: every shape in the place and the light on it, worked out here once and written to assets/salad/bowl.bin, so entering the mode
// builds nothing (js/levels/bowl.js puts it on the graphics chip a piece a turn). After tools/salad/atlas.py:   node tools/salad/bowl.mjs    (MESHOPT: solid.mjs)
import fs from 'fs'; import crypto from 'crypto';
import { ROOT, File, Pile, weld, clamp } from './solid.mjs';
import { shell, check } from './shell.mjs';
import { dress } from './dress.mjs';
import { backdrop } from '../cage/dress.mjs';
import { PADS } from '../../js/salad/data.js';
const { round, sqrt, min, max } = Math, t0 = Date.now(), OUT = ROOT + '/assets/salad/', F = new File(), q8 = (x) => 255 * sqrt(clamp(x)), say = (n, r) => console.log(n.padEnd(8), String(r.tris).padStart(6), 'triangles', String(r.n).padStart(6), 'corners');
let total = 0; const put = (n, V, I, A, S) => { const r = F.mesh(n, V, I, A, S); total += r.tris; say(n, r); };

const RIBS = 52, S = shell({ ribs: RIBS }); for (const n of ['wall', 'floor', 'roof', 'goals']) console.log(n.padEnd(8), 'from what\'s hit, m:', JSON.stringify(check(S[n])));
F.head.len = +S.LEN.toFixed(3); F.head.ribs = RIBS; for (const k of ['YB', 'HB', 'deep']) F.head[k] = +S[k].toFixed(3);
const P4 = (v) => [...v.p.map(x => x * 512), 0], N4 = (v) => [...v.n.map(x => x * 127), 0];
put('pitch', S.floor.v, S.floor.i, { position: ['i16', 4, P4, 1], aE: ['u8', 4, v => [v.e * 255, 0, 0, 0]] }, 512);
// the bottom curve (printed, solid) and the glass over it
const low = [], high = []; for (let i = 0; i < S.wall.i.length; i += 3) { const t = [0, 1, 2].map(k => S.wall.i[i + k]); (t.every(k => S.wall.v[k].k === 0) ? low : high).push(...t); }
const side = { position: ['i16', 4, P4, 1], aN: ['i8', 4, N4], aW: ['u16', 2, v => [v.s / S.LEN * 65535, v.h / 32 * 65535]] };
put('base', S.wall.v, low, side, 512); { const k = S.wall.v.length, V = [...S.wall.v, ...S.roof.v.map(v => ({ ...v, s: 0, h: 31 }))]; put('glass', V, [...high, ...S.roof.i.map(i => i + k)], side, 512); }
put('goals', S.goals.v, S.goals.i, { position: ['i16', 4, P4, 1], aN: ['i8', 4, v => [...v.n.map(x => x * 127), v.e * 127]], aW: ['u16', 2, v => [v.u[0] / 24 * 65535, v.u[1] / 24 * 65535]], aK: ['u8', 4, v => [v.f, 0, 0, 0], 1] }, 512);

// everything outside it, and what's on the floor (dress.mjs)
const D = dress({ S, PADS }), look = (v) => ({ aN: ['i8', 4, N4], aC: ['u8', 4, v => [...v.c.map(q8), v.a * 255]], aM: ['u8', 4, v => [v.m[0] * 255, v.m[1] * 255, v.m[2] * 255, v.t * 85]], aU: ['u16', 2, v => v.uv.map(x => clamp(x) * 65535)] });
const key = (s) => (v) => [...v.p.map(x => round(x * s)), ...v.n.map(x => round(x * 60)), ...v.c.map(x => round(x * 99)), ...v.m.map(x => round(x * 50)), v.t, ...v.uv.map(x => round(x * 4000)), round(v.a * 60), v.part].join();
for (const [n, s] of [['world', 256], ['can', 8192], ['chips', 8192]]) if (D[n]) { const [V, I] = weld(D[n], key(s)); put(n, V, I, { position: ['i16', 4, v => [...v.p.map(x => x * s), 0], 1], ...look() }, s); }
Object.assign(F.head, D.out || {});
// the sky, the estuary, the town: THE CAGE's own, three times as far off and three times as big
{ const { sky, glow } = backdrop({ TOW: [], extra: { bulbs: [], warm: [] } }), K = 3, p = (v) => [...v.p.map(x => x * K * 64), 0]; put('sky', sky.v, sky.i, { position: ['i16', 4, p, 1], aC: ['u8', 4, v => [...v.c.map(q8), (v.water || 0) * 255]], aD: ['u8', 4, v => [...v.d.map(q8), (v.em || 0) * 255]] }, 64);
  put('glow', [...glow.v, ...(D.glow || []).map(v => ({ ...v, p: v.p.map(x => x / K), s: v.s.map(x => x / K) }))], [...glow.i, ...(D.glow || []).flatMap((v, i) => i % 4 ? [] : [0, 1, 2, 0, 2, 3].map(q => glow.v.length + i + q))], { position: ['i16', 4, p, 1], aC: ['u8', 4, v => [...v.c.map(q8), v.kind || 0]], aQ: ['i8', 4, v => [v.q[0] * 127, v.q[1] * 127, 0, 0]], aS: ['u16', 2, v => v.s.map(x => x * K / 128 * 65535)] }, 64); }

const out = F.done(0x4c574f42); fs.writeFileSync(OUT + 'bowl.bin', out);
const h = crypto.createHash('sha1'); for (const f of ['bowl.bin', 'bowl.webp', 'grass.webp']) if (fs.existsSync(OUT + f)) h.update(fs.readFileSync(OUT + f)); const V = h.digest('hex').slice(0, 10), js = ROOT + '/js/levels/bowl.js';      // (what the game asks for by name)
if (fs.existsSync(js)) fs.writeFileSync(js, fs.readFileSync(js, 'utf8').replace(/const MADE = '[^']*'/, `const MADE = '${V}'`));
console.log(`${total} triangles, ${(out.length / 1024).toFixed(0)} KB, ${V}, ${((Date.now() - t0) / 1000).toFixed(1)}s`); void Pile; void min; void max;
