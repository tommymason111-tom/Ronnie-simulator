// THE CAGE, made ahead: every shape in the place, and the light on it, worked out here once and written to assets/cage/cage.bin, so entering the
// mode builds nothing (js/levels/cage.js reads it straight onto the graphics chip). Run after tools/cage/atlas.py:  node tools/cage/build.mjs
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
import { Pile, Rays, hemi, frame, sub, add, dot, norm, len, rnd, hex } from './shapes.mjs';
import { backdrop } from './dress.mjs'; import { around, TOWERS } from './ground.mjs';
import { PITCH } from '../../js/fives/sim.js';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), A = JSON.parse(fs.readFileSync(HERE + '/atlas.json', 'utf8')), { PI, sin, cos, abs, min, max, hypot, round, sqrt, pow, exp, floor } = Math, t0 = Date.now();
const { W, L, GW, GH, BOARD: B } = PITCH, AH = 1536;      // (AH: how tall the atlas is. A new size of pitch: change PITCH, run this, look at it all the way round)
export const TOW = TOWERS(W, L);
const GREEN = 0x1f4a36, STEEL = 0xe9edf0, SIDE = { px: 1, nx: 2, pz: 3, nz: 4 };

// ---------------------------------------------------------------- round the pitch: the boards (the ball comes back off them), the gates, the goals
const world = new Pile(A);
function board(name, ax, z0, z1, side, y1 = B) {      // along one side: `ax` is a function from (how far along, height, how far out) to a place
  const o = { side, gl: 0.5 }, q = (n, a, b, y0, y1, out, back, extra) => { const P = (u, y) => ax(u, y, out); if (back) world.quad(P(b, y0), P(a, y0), P(a, y1), P(b, y1), { ...o, ...extra, uv: n }); else world.quad(P(a, y0), P(b, y0), P(b, y1), P(a, y1), { ...o, ...extra, uv: n }); };
  q(name, z0, z1, 0.0, y1 - 0.04, 0, false, name[0] === 'b' ? { cell: 1.2 } : { m: 1.6 }); q('planks', z0, z1, 0, y1 - 0.04, 0.05, true, { m: 1.2, cell: 2.4, c: 0xb8b0a0 });
  world.quad(ax(z0, y1, -0.012), ax(z1, y1, -0.012), ax(z1, y1, 0.062), ax(z0, y1, 0.062), { ...o, uv: 'paint', c: 0xdfe4e6, m: 1.2, cell: 2.4 }); world.quad(ax(z0, y1 - 0.045, -0.012), ax(z1, y1 - 0.045, -0.012), ax(z1, y1, -0.012), ax(z0, y1, -0.012), { ...o, uv: 'paint', c: 0xeef2f4, m: 1.2, cell: 2.4 });      // (the capping)
}
// each side: along it from the left as you look at it from the pitch
const along = { nz: (u, y, o) => [u, y, -L - o], pz: (u, y, o) => [-u, y, L + o], px: (u, y, o) => [W + o, y, u], nx: (u, y, o) => [-W - o, y, -u] }, GD = 1.75;      // (GD: how far back the boards go behind a goal)
{ const NX = ['b10', 'b0', 'b3', 'b13', 'b8', 'b4', 'b12', 'b9', 'b1', 'b14'], PX = ['b2', 'b15', 'b5', 'b11', 'b0', 'b7', 'b6', 'b3', 'b13', 'b8'], EN = [['b12', 'b1', 'b4', 'b10'], ['b15', 'b9', 'b14', 'b2']];
  for (const [set, k] of [[PX, 'px'], [NX, 'nx']]) { const ax = along[k], s = SIDE[k], N = max(1, round((L - 0.62) / 4.6)), LEN = (L - 0.62) / N; for (let j = 0; j < N * 2; j++) { const a = j < N ? -L + j * LEN : 0.62 + (j - N) * LEN; board(set[j % set.length], ax, a, a + LEN, s); }
    // the gate: a door in the boards, shut
    world.quad(ax(-0.55, 0.04, 0), ax(0.55, 0.04, 0), ax(0.55, B - 0.05, 0), ax(-0.55, B - 0.05, 0), { uv: 'planks', m: 1.2, side: s, c: 0xd8d4c4 }); world.quad(ax(0.55, 0.04, 0.05), ax(-0.55, 0.04, 0.05), ax(-0.55, B, 0.05), ax(0.55, B, 0.05), { uv: 'planks', m: 1.2, side: s });
    world.quad(ax(-0.3, 0.5, -0.012), ax(0.3, 0.5, -0.012), ax(0.3, 0.95, -0.012), ax(-0.3, 0.95, -0.012), { uv: 'gate', side: s, one: 1 });
    for (const u of [-0.6, 0.6]) { const [x, , z] = ax(u, 0, 0.03); world.box(0.09, B + 0.14, 0.09, x, (B + 0.14) / 2, z, { side: s, uv: 'paint', c: GREEN, cell: 0.8 }, { ny: false }); } }
  for (const [i, k] of [[0, 'nz'], [1, 'pz']]) { const ax = along[k], s = SIDE[k], G = GW + 0.35, w = (W - G) / 2;
    for (let j = 0; j < 4; j++) { const a = j < 2 ? -W + j * w : G + (j - 2) * w; board(EN[i][j], ax, a, a + w, s); }
    // round the back of the goal: the boards go out behind it and across, one of ours on them
    for (const m of [-1, 1]) { const P = (d, y, o) => ax(m * (G + o), y, d), q = (o, uv, back, c) => { const a = P(0, 0, o), b = P(GD, 0, o), e = P(GD, B, o), f = P(0, B, o); (m > 0) === !!back ? world.quad(a, b, e, f, { uv, m: 1.2, side: s, c }) : world.quad(b, a, f, e, { uv, m: 1.2, side: s, c }); }; q(0, 'paint', false, 0x1c3a74); q(0.05, 'planks', true, 0xb8b0a0); }
    { const a2 = (u, y, o) => ax(u, y, GD + o); board(i ? 'b0' : 'b8', a2, -G, G, s); }
    // THE GOAL: a real one (the posts just outside what the match calls the goal). Its net's js/levels/net.js's
    const z = (d) => ax(0, 0, d)[2], r = 0.05, X = GW + r, Y = GH + r, po = { uv: 'plain', c: STEEL, gl: 0.8, cell: 0.6 }, th = { ...po, c: 0xb9c0c4 }, D0 = 0.85, D1 = 1.45, YB = Y - 0.12; for (const m of [-1, 1]) { world.pole([m * X, 0, z(0)], [m * X, Y + r * 0.6, z(0)], r, r, 12, po); world.pole([m * X, Y - 0.02, z(0.03)], [m * X, YB, z(D0)], 0.022, 0.022, 6, th); world.pole([m * X, YB, z(D0)], [m * X, 0.02, z(D1)], 0.022, 0.022, 6, th); world.pole([m * X, 0.03, z(0.02)], [m * X, 0.03, z(D1)], 0.022, 0.022, 6, th); }
    world.pole([-X, Y, z(0)], [X, Y, z(0)], r, r, 12, po); world.pole([-X, 0.03, z(D1)], [X, 0.03, z(D1)], 0.022, 0.022, 6, th);
  } }

// ---------------------------------------------------------------- the pitch: one flat piece (and what's behind each goal); the light on it's a picture of its own, below
const pitch = new Pile(A); { const G = GW + 0.35, q = (x0, z0, x1, z1) => { const k = pitch.v.length; for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]) pitch.v.push({ p: [x, 0, z], n: [0, 1, 0], uv: [0, 0], c: [1, 1, 1] }); pitch.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }; q(-W, -L, W, L); q(-G, L, G, L + GD); q(-G, -L - GD, G, -L); }
// how worn it is there: the goalmouths, the spots, the middle, along the boards where everybody turns
const SPOT = PITCH.PEN, wear = (x, z) => { const az = abs(z), g = exp(-((x / (GW * 0.95)) ** 2) - (((L - 0.5 - az) / 1.5) ** 2)), far = 0.34 * exp(-((x / (GW * 1.7)) ** 2) - (((L - 2.2 - az) / 2.6) ** 2)), sp = exp(-(x * x + (az - L + SPOT) ** 2) / 0.35), c = exp(-(x * x + z * z) / 1.2), mid = 0.1 * exp(-((x / 4.4) ** 2)), wi = 0.2 * exp(-(((W - 1.0 - abs(x)) / 0.7) ** 2)); return min(1, g * 0.95 + far + sp * 0.5 + c * 0.42 + mid + wi + (az > L ? 0.6 : 0)); };

const ground = new Pile(A); const extra = around({ world, ground, TOW, W, L });      // (everything outside: ground.mjs)
const { sky, glow, warm } = backdrop({ TOW: [], extra });
{ const hexl = (c) => hex(c), bulb = (p, s, c, kind) => { const k = glow.v.length; for (const q of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) glow.v.push({ p, q, s: [s, s], c: hexl(c), kind }); glow.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  TOW.forEach(([x, y, z], i) => { const t = Math.atan2(-x, -z * 0.6); for (const v of [0.12, 0.84]) for (const u of [-1.2, -0.4, 0.4, 1.2]) bulb([x + cos(t) * u + sin(t) * 0.3, y + v, z - sin(t) * u + cos(t) * 0.3], 1.25, 0xe6efff, 1 + i); bulb([x, y + 0.4, z], 7.5, 0x303a4c, 1 + i); }); }

// ---------------------------------------------------------------- the light, worked out by rays: each tower's on its own (so one can go off), the sky's, the bulbs'
const solid = new Rays([world, pitch, ground]); const LAMPS = TOW.map(([x, y, z]) => { const s = Math.sign(x), e = Math.sign(z); return [[-0.9, 0.62, 0.05], [0.9, 0.42, 0.9], [0, 0.1, 0.42], [0.3, -0.45, 0.5]].map(([o, ax, az]) => ({ p: [x, y, z + o], a: norm(sub([s * W * ax, 0, e * L * az], [x, y, z])) })); });      // (four lots of lamps: what each is pointed at)
const THROW = 17;      // (how far the lamps carry, m: 9.5 round the first, smaller pitch. Set so the middle, the goalmouths, the corners and the edges are each as bright as they were)
const DIRS = hemi(48), flood = (p, n) => LAMPS.map(T => { let e = 0; for (const { p: q, a } of T) { const d = sub(q, p), l = len(d), D = [d[0] / l, d[1] / l, d[2] / l], c = dot(n, D); if (c <= 0) continue; const out = max(0, -dot(D, a)); const E = c * (0.16 + 0.84 * pow(out, 2.2)) / (1 + (l / THROW) ** 2); if (E < 0.002 || solid.hit(add(p, n, 0.012), D, l - 2.4)) continue; e += E; } return e / 4; });
const skylight = (p, n) => { const [x, y] = frame(n), o = add(p, n, 0.015); let s = 0, g = 0; for (const h of DIRS) { const d = [0, 1, 2].map(k => x[k] * h[0] + y[k] * h[1] + n[k] * h[2]); const t = solid.hit(o, d, 3.2); if (!t) { if (d[1] > 0) s += 0.55 + 0.45 * d[1]; else g += 0.3; } else s += 0.42 * min(1, t / 3.2); } return min(1, (s + g) / DIRS.length * 1.15); };
const bulbs = (p, n) => { let e = 0; for (const [x, y, z, k, far] of warm) { const d = sub([x, y, z], p), l = len(d); if (l > far) continue; const D = [d[0] / l, d[1] / l, d[2] / l], c = 0.15 + 0.85 * dot(n, D); if (c <= 0.02) continue; if (solid.hit(add(p, n, 0.012), D, l - 0.12)) continue; e += k * c / (0.35 + l * l) * (1 - l / far) ** 0.5; } return e; };
// the pitch's own light: two small pictures of it (how much of each tower's light gets there; the sky's, how worn it is, the bulbs'), and for everybody watching
const LX = 112, LZ = 176, LM = [], EDGE = W, EDZ = L + GD; for (let j = 0; j < LZ; j++) for (let i = 0; i < LX; i++) { const x = ((i + 0.5) / LX * 2 - 1) * EDGE, z = ((j + 0.5) / LZ * 2 - 1) * EDZ, p = [x, 0, z], n = [0, 1, 0]; LM.push({ L: flood(p, n), A: skylight(p, n), w: min(1, bulbs(p, n)), wear: wear(x, z) }); }
const FANS = extra.fans.map(([x, y, z, ry, sit, st, s, r]) => { const q = [x, y + (sit ? 0.75 : 1.5) * s, z], n = [sin(ry) * 0.75, 0.66, cos(ry) * 0.75]; return { x, y, z, ry, sit, st, s, r, L: flood(q, n), w: min(1, bulbs(q, n)), A: skylight(q, n) }; });
let peak = 0; for (const v of LM) peak = max(peak, ...v.L); for (const P of [world, ground]) for (const v of P.v) { v.L = v.em > 0.95 ? [0, 0, 0, 0] : flood(v.p, v.n); v.A = v.em > 0.95 ? 1 : skylight(v.p, v.n); v.w = v.em > 0.95 ? 0 : min(1, bulbs(v.p, v.n)); }
for (const v of world.v) if (v.tw !== undefined) { v.L = [0, 0, 0, 0]; v.L[v.tw] = peak; v.w = 0; }      // (a floodlight's own face goes out with it)
const E = (e) => round(255 * sqrt(min(1, e / peak)));      // (sent as its square root: the dim end keeps its steps)
{ let lo = 9, hi = 0, s = 0; for (const v of LM) { const t = v.L.reduce((a, b) => a + b, 0) / peak; lo = min(lo, t); hi = max(hi, t); s += t; } console.log(`light on the pitch: one tower's most ${peak.toFixed(3)}; all four ${lo.toFixed(2)} to ${hi.toFixed(2)}, mean ${(s / LM.length).toFixed(2)} (${((Date.now() - t0) / 1000).toFixed(1)}s)`); }

// ---------------------------------------------------------------- written out
const chunks = []; let off = 0; const meshes = {}; const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = off; chunks.push(b); off += b.length; const pad = (4 - off % 4) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } return o; };
const u8 = (x) => max(0, min(255, round(x)));
function write(name, V, I, attrs, S = 512) {
  const n = V.length; if (n > 65535) throw new Error(name + ': too many corners'); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], P = new Int16Array(n * 4); V.forEach((v, i) => { for (let k = 0; k < 3; k++) { P[i * 4 + k] = round(v.p[k] * S); lo[k] = min(lo[k], v.p[k]); hi[k] = max(hi[k], v.p[k]); if (abs(v.p[k] * S) > 32767) throw new Error(name + ': too far out ' + v.p); } });
  const m = meshes[name] = { n, s: S, lo, hi, a: { position: [put(P), 'i16', 4, 0] }, i: [0, I.length] }; m.i[0] = put(Uint16Array.from(I)); for (const [k, [t, s, f]] of Object.entries(attrs)) { const T = { u8: Uint8Array, i8: Int8Array, u16: Uint16Array }[t], a = new T(n * s); V.forEach((v, i) => a.set(f(v), i * s)); m.a[k] = [put(a), t, s, 1]; }
  console.log(name.padEnd(8), String(I.length / 3).padStart(6), 'triangles', String(n).padStart(6), 'corners');
}
// (corners that are exactly the same, once)
const share = (P, key) => { const M = new Map(), V = [], R = P.v.map(v => { const k = key(v); let i = M.get(k); if (i === undefined) { M.set(k, i = V.length); V.push(v); } return i; }); return [V, P.i.map(i => R[i])]; };
const LT = (v) => v.L.map(E), kw = (v) => v.p.map(x => round(x * 512)).join() + '|' + v.uv.map(x => round(x * 16)).join() + '|' + v.c.map(x => round(x * 255)).join() + '|' + LT(v).join() + '|' + [v.A, v.w, v.em, v.gl].map(x => round(x * 40)).join() + v.side;
const srgb = (x) => 255 * sqrt(min(1, x));      // (colours the same way: squared again on the chip)
{ const [V, I] = share(world, kw); write('world', V, I, { aU: ['u16', 2, v => [round(v.uv[0] / 1024 * 65535), round(v.uv[1] / AH * 65535)]], aC: ['u8', 4, v => [...v.c.map(x => u8(srgb(x))), u8(v.A * 255)]], aL: ['u8', 4, LT], aX: ['u8', 4, v => [u8(srgb(v.w)), u8(v.em * 255), u8(v.gl * 255), v.side * 50]] }); }
write('pitch', pitch.v, pitch.i, {});
{ const [V, I] = share(ground, v => kw(v) + v.mt); write('ground', V, I, { aC: ['u8', 4, v => [...v.c.map(x => u8(srgb(x))), u8(v.A * 255)]], aL: ['u8', 4, LT], aX: ['u8', 4, v => [u8(srgb(v.w)), u8((v.mt || 0) * 255), 0, 0]] }); }
const more = {}; { const a = new Uint8Array(LX * LZ * 4), b = new Uint8Array(LX * LZ * 4); LM.forEach((v, i) => { a.set(v.L.map(E), i * 4); b.set([u8(v.A * 255), u8(v.wear * 255), u8(srgb(v.w)), 255], i * 4); }); more.light = { w: LX, h: LZ, x: EDGE, z: EDZ, a: put(a), b: put(b) }; }
// everybody watching, a stand at a time: [x, y, z] in 1/512 m and which way they face; the light on them; who they are (a number the chip dresses them by), how big, sat down
{ const N = FANS.length, F = FANS.sort((p, q) => p.st - q.st), P = new Int16Array(N * 4), l = new Uint8Array(N * 4), k = new Uint8Array(N * 4); F.forEach((f, i) => { P.set([round(f.x * 512), round(f.y * 512), round(f.z * 512), round(f.ry / PI * 32767)], i * 4); l.set(f.L.map(E), i * 4); k.set([floor(f.r * 255), u8((f.s - 0.85) / 0.35 * 255), f.sit ? 255 : 0, u8(255 * min(1, f.w * 0.6 + f.A * 0.25))], i * 4); }); more.fans = { n: N, st: [0, 1, 2, 3, 4].map(s => [F.findIndex(f => f.st === s), F.filter(f => f.st === s).length]), p: put(P), l: put(l), k: put(k) }; console.log(N + ' watching: ' + more.fans.st.map(s => s[1])); }
write('sky', sky.v, sky.i, { aC: ['u8', 4, v => [...v.c.map(x => u8(srgb(x))), u8((v.water || 0) * 255)]], aD: ['u8', 4, v => [...v.d.map(x => u8(srgb(x))), u8((v.em || 0) * 255)]] }, 256);
write('glow', glow.v, glow.i, { aC: ['u8', 4, v => [...v.c.map(x => u8(srgb(x))), u8(v.kind || 0)]], aQ: ['i8', 4, v => [v.q[0] * 127, v.q[1] * 127, 0, 0]], aS: ['u16', 2, v => [round(v.s[0] / 32 * 65535), round(v.s[1] / 32 * 65535)]] }, 256);
const head = Buffer.from(JSON.stringify({ meshes, tow: TOW, ...more, ...extra.out })), hp = (4 - head.length % 4) % 4, body = Buffer.concat(chunks), out = Buffer.concat([Buffer.from(Uint32Array.of(0x45474143, head.length + hp).buffer), head, Buffer.alloc(hp, 32), body]);
fs.writeFileSync(ROOT + '/assets/cage/cage.bin', out); const tris = Object.values(meshes).reduce((a, m) => a + m.i[1] / 3, 0);
// (what the game asks for by name: changes when any of them does, so nobody has an old one with a new one)
const v = crypto.createHash('sha1'); for (const f of ['cage.bin', 'atlas.webp', 'turf.webp']) v.update(fs.readFileSync(ROOT + '/assets/cage/' + f)); const js = ROOT + '/js/levels/cage.js', V = v.digest('hex').slice(0, 10); if (fs.existsSync(js)) fs.writeFileSync(js, fs.readFileSync(js, 'utf8').replace(/const MADE = '[^']*'/, `const MADE = '${V}'`));
console.log(`${tris} triangles, ${(out.length / 1024).toFixed(0)} KB, ${V}, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
