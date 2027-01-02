// ROCKET LEAGUE's arenas, made ahead: every shape in the place and the light on it, worked out here once and written to assets/salad, so entering the mode builds
// nothing (js/levels/bowl.js puts it on the graphics chip a piece a turn). shell.bin: what you drive on, the goals and the boost, the same in all of them.
// bowl.bin (THE SALAD BOWL), oyster.bin, waterside.bin: what's round it and the sky over it. After tools/salad/atlas.py and arenas.py:
//   node tools/salad/bowl.mjs [shell salad oyster waterside]      (all of them if none's named. MESHOPT: solid.mjs)
import zlib from 'zlib'; import fs from 'fs'; import crypto from 'crypto';
import { ROOT, File, Pile, weld, clamp } from './solid.mjs';
import { shell, check } from './shell.mjs';
import { boost, BOARDS } from './dress.mjs';
import { backdrop } from '../cage/dress.mjs';
const { round, sqrt } = Math, OUT = ROOT + '/assets/salad/', q8 = (x) => 255 * sqrt(clamp(x)), asked = process.argv.slice(2), JS = ROOT + '/js/levels/bowl.js';
const P4 = (v) => [...v.p.map(x => x * 512), 0], N4 = (v) => [...v.n.map(x => x * 127), 0], RIBS = 52, S = shell({ ribs: RIBS });
const look = (n4) => ({ aN: ['i8', 4, n4], aC: ['u8', 4, v => [...v.c.map(q8), v.a * 255]], aM: ['u8', 4, v => [v.m[0] * 255, v.m[1] * 255, v.m[2] * 255, v.t < 9 ? v.t * 85 : 0]], aU: ['u16', 2, v => v.uv.map(x => clamp(x) * 65535)] });
const key = (s) => (v) => [...v.p.map(x => round(x * s)), ...v.n.map(x => round(x * 60)), ...v.c.map(x => round(x * 99)), ...v.m.map(x => round(x * 50)), v.t, ...v.uv.map(x => round(x * 4000)), round(v.a * 60), round((v.sun || 0) * 8), v.part].join();
const loose = (F, put) => (n, pile, s, n4 = N4) => { const [V, I] = weld(pile, key(s)); put(n, V, I, { position: ['i16', 4, v => [...v.p.map(x => x * s), 0], 1], ...look(n4) }, s); };
const crowd = (F, put, D) => { if (D.folk) { F.head.pots = D.pots; F.head.folk = D.folk.map(({ pile, list, lift }, i) => { const [V, I] = weld(pile, (v) => key(8192)(v) + [v.slot, round(v.arm * 50)]); put('folk' + i, V, I, { position: ['i16', 4, v => [...v.p.map(x => x * 8192), 0], 1], aN: ['i8', 4, v => [...v.n.map(x => x * 127), v.arm * 127]], aC: ['u8', 4, v => [...v.c.map(q8), v.a * 255]], aM: ['u8', 4, v => [v.m[0] * 255, v.slot * 40, v.m[2] * 255, 0]] }, 8192); return { lift, at: list.map(l => l.map((q, j) => round(q * (j < 3 ? 50 : j < 6 ? 250 : 1)))) }; }); } };
const glows = (K) => ({ position: ['i16', 4, v => [...v.p.map(x => x * K * 64), 0], 1], aC: ['u8', 4, v => [...v.c.map(q8), v.kind || 0]], aQ: ['i8', 4, v => [v.q[0] * 127, v.q[1] * 127, 0, 0]], aS: ['u16', 2, v => v.s.map(x => x * K / 128 * 65535)] });

const MAKE = {
  shell: { file: 'shell.bin', with: [], make(F, put) {
    for (const n of ['wall', 'floor', 'roof', 'goals']) console.log(n.padEnd(8), 'from what\'s hit, m:', JSON.stringify(check(S[n])));
    F.head.len = +S.LEN.toFixed(3); F.head.ribs = RIBS; for (const k of ['YB', 'HB', 'deep']) F.head[k] = +S[k].toFixed(3); F.head.board = BOARDS;
    put('pitch', S.floor.v, S.floor.i, { position: ['i16', 4, P4, 1], aE: ['u8', 4, v => [v.e * 255, 0, 0, 0]] }, 512);
    // the bottom curve (printed, solid) and the glass over it
    const low = [], high = []; for (let i = 0; i < S.wall.i.length; i += 3) { const t = [0, 1, 2].map(k => S.wall.i[i + k]); (t.every(k => S.wall.v[k].k === 0) ? low : high).push(...t); }
    const side = { position: ['i16', 4, P4, 1], aN: ['i8', 4, N4], aW: ['u16', 2, v => [v.s / S.LEN * 65535, v.h / 32 * 65535]] };
    put('base', S.wall.v, low, side, 512); { const k = S.wall.v.length, V = [...S.wall.v, ...S.roof.v.map(v => ({ ...v, s: 0, h: 31 }))]; put('glass', V, [...high, ...S.roof.i.map(i => i + k)], side, 512); }
    put('goals', S.goals.v, S.goals.i, { position: ['i16', 4, P4, 1], aN: ['i8', 4, v => [...v.n.map(x => x * 127), v.e * 127]], aW: ['u16', 2, v => [v.u[0] / 24 * 65535, v.u[1] / 24 * 65535]], aK: ['u8', 4, v => [v.f, 0, 0, 0], 1] }, 512);
    const D = boost(), l = loose(F, put); for (const n of ['orb', 'dot']) l(n, D[n], 8192);
  } },
  salad: { file: 'bowl.bin', with: ['bowl.webp', 'grass.webp'], async make(F, put) {
    const D = (await import('./dress.mjs')).dress({ S }); loose(F, put)('world', D.world, 256); crowd(F, put, D);
    // the sky, the estuary, the town: THE CAGE's own, three times as far off and three times as big
    const { sky, glow } = backdrop({ TOW: [], extra: { bulbs: [], warm: [] } }), K = 3; put('sky', sky.v, sky.i, { position: ['i16', 4, v => [...v.p.map(x => x * K * 64), 0], 1], aC: ['u8', 4, v => [...v.c.map(q8), (v.water || 0) * 255]], aD: ['u8', 4, v => [...v.d.map(q8), (v.em || 0) * 255]] }, 64);
    put('glow', [...glow.v, ...D.glow.map(v => ({ ...v, p: v.p.map(x => x / K), s: v.s.map(x => x / K) }))], [...glow.i, ...D.glow.flatMap((v, i) => i % 4 ? [] : [0, 1, 2, 0, 2, 3].map(q => glow.v.length + i + q))], glows(K), 64);
  } },
  oyster: { file: 'oyster.bin', with: ['oyster.webp', 'tarmac.webp'], make: arena('./oyster.mjs') },
  waterside: { file: 'waterside.bin', with: ['waterside.webp', 'turf.webp'], make: arena('./waterside.mjs') },
};
// the other two (tools/salad/place.mjs): each corner knows what it's made of (t: 10 and up, what js/levels/arenas.js draws on it) and how much sun gets to it, both in aN's fourth
function arena(from) { return async (F, put) => { const D = (await import(from)).dress({ S }), n4 = (v) => [...v.n.map(x => x * 127), (v.t > 9 ? v.t - 10 : 0) * 10 + round(clamp(v.sun ?? 1) * 8)], l = loose(F, put);
  l('world', D.world, D.steps || 160, n4); put('sky', D.sky.v, D.sky.i, { position: ['i16', 4, v => [...v.p.map(x => x * 64), 0], 1], aC: ['u8', 4, v => [...v.c.map(q8), (v.k || 0) * 255]] }, 64);
  // (who's watching: folk.mjs. x, y, z, turn, size, beat, then which skin, hair, legs, top, side)
  crowd(F, put, D);
  if (D.glow && D.glow.length) put('glow', D.glow, D.glow.flatMap((v, i) => i % 4 ? [] : [0, 1, 2, 0, 2, 3].map(q => i + q)), glows(1), 64); }; }

for (const id of asked.length ? asked : Object.keys(MAKE)) {
  const t0 = Date.now(), A = MAKE[id], F = new File(); if (!A) throw new Error('no such arena: ' + id); let total = 0; console.log(`---- ${id}`);
  await A.make(F, (n, V, I, a, s) => { const r = F.mesh(n, V, I, a, s); total += r.tris; console.log(n.padEnd(8), String(r.tris).padStart(6), 'triangles', String(r.n).padStart(6), 'corners'); });
  const out = zlib.gzipSync(F.done(0x4c574f42), { level: 9 }), h = crypto.createHash('sha1'); fs.writeFileSync(OUT + A.file, out); let kb = out.length; h.update(out); for (const f of A.with) { const b = fs.readFileSync(OUT + f); kb += b.length; h.update(b); } const pic = `${OUT}pic_${id}.webp`; if (fs.existsSync(pic)) h.update(fs.readFileSync(pic)); const V = h.digest('hex').slice(0, 10);
  fs.writeFileSync(JS, fs.readFileSync(JS, 'utf8').replace(new RegExp(`(const MADE = \\{[^}]*\\b${id}: )'[^']*'`), `$1'${V}'`));      // (what the game asks for by name: a file's never an old one)
  console.log(`${total} triangles, ${(out.length / 1024).toFixed(0)} KB (${(kb / 1024).toFixed(0)} with its pictures), ${V}, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
void Pile;
