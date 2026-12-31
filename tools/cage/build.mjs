// THE CAGE, made ahead: every shape in the place, and the light on it, worked out here once and written to assets/cage/cage.bin, so entering the
// mode builds nothing (js/levels/cage.js reads it straight onto the graphics chip). Run after tools/cage/atlas.py:  node tools/cage/build.mjs
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
import { Pile, Rays, hemi, frame, sub, add, dot, norm, len, rnd, hex } from './shapes.mjs';
import { dress, backdrop, outward } from './dress.mjs';
import { PITCH } from '../../js/fives/sim.js';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), A = JSON.parse(fs.readFileSync(HERE + '/atlas.json', 'utf8')), { PI, sin, cos, abs, min, max, hypot, round, sqrt, pow } = Math, t0 = Date.now();
const { W, L, GW, GH, PEN, BOARD: B, FENCE: H } = PITCH, ox = outward(9, W), oz = outward(14, L);      // (ox, oz: dress.mjs. A new size of pitch: change PITCH, run this, look at it all the way round)
export const TOW = [[-10.9, 9.6, -9.4], [10.9, 9.6, -9.4], [-10.9, 9.6, 9.4], [10.9, 9.6, 9.4]].map(([x, y, z]) => [+ox(x).toFixed(3), y, +oz(z).toFixed(3)]);
const GREEN = 0x1f4a36, STEEL = 0xe9edf0;
const SIDE = { px: 1, nx: 2, pz: 3, nz: 4 };

// ---------------------------------------------------------------- the cage itself: boards, posts, rails, gates, goals
const world = new Pile(A), fence = [], nets = [];
function board(name, ax, z0, z1, side) {      // along one side: `ax` is a function from (how far along, height, how far out) to a place
  const o = { side, gl: 0.5 }, q = (n, a, b, y0, y1, out, back, extra) => { const P = (u, y) => ax(u, y, out); if (back) world.quad(P(b, y0), P(a, y0), P(a, y1), P(b, y1), { ...o, ...extra, uv: n }); else world.quad(P(a, y0), P(b, y0), P(b, y1), P(a, y1), { ...o, ...extra, uv: n }); };
  q(name, z0, z1, 0.0, B - 0.04, 0, false, name[0] === 'b' ? { cell: 0.6 } : { m: 1.6 }); q('planks', z0, z1, 0, B - 0.04, 0.05, true, { m: 1.2, c: 0xb8b0a0 });
  world.quad(ax(z0, B, -0.012), ax(z1, B, -0.012), ax(z1, B, 0.062), ax(z0, B, 0.062), { ...o, uv: 'paint', c: GREEN, m: 1.2 }); world.quad(ax(z0, B - 0.045, -0.012), ax(z1, B - 0.045, -0.012), ax(z1, B, -0.012), ax(z0, B, -0.012), { ...o, uv: 'paint', c: 0x2b6147, m: 1.2 });      // (the capping)
}
// each side: along it from the left as you look at it from the pitch
const along = { nz: (u, y, o) => [u, y, -L - o], pz: (u, y, o) => [-u, y, L + o], px: (u, y, o) => [W + o, y, u], nx: (u, y, o) => [-W - o, y, -u] };
const post = (ax, u, h, side, r = 0.032) => { const [x, , z] = ax(u, 0, 0.09); world.box(r * 2, h, r * 2, x, h / 2, z, { side, uv: 'paint', c: GREEN, cell: 0.8, gl: 0.4 }, { ny: false }); };
const mesh = (ax, u0, u1, y0, y1, side) => { const nu = max(1, round((u1 - u0) / 1.0)), nv = max(1, round((y1 - y0) / 0.95)); fence.push({ side, nu, nv, at: (s, t) => ax(u0 + (u1 - u0) * s, y0 + (y1 - y0) * t, 0.05), u: [u0, u1], y: [y0, y1], n: sub(ax(0, 0, 0), ax(0, 0, 1)) }); };
const rail = (ax, u0, u1, y, side, r = 0.022) => world.pole(ax(u0, y, 0.09), ax(u1, y, 0.09), r, r, 5, { side, uv: 'paint', c: GREEN, cell: 2 });
{ let n = 0; const set = [['b0', 'b3', 'b2', 'b7', 'b1', 'b5'], ['b8', 'b4', 'b9', 'b6', 'b0', 'b2']];
  for (const [i, k] of [[0, 'px'], [1, 'nx']]) { const ax = along[k], s = SIDE[k], LEN = (L - 0.62) / 3; for (let j = 0; j < 6; j++) { const a = j < 3 ? -L + j * LEN : 0.62 + (j - 3) * LEN; board(set[i][j], ax, a, a + LEN, s); }
    // the gate: a door in the fence, shut
    world.quad(ax(-0.55, 0.04, 0), ax(0.55, 0.04, 0), ax(0.55, B - 0.05, 0), ax(-0.55, B - 0.05, 0), { uv: 'planks', m: 1.2, side: s, c: 0xd8d4c4 }); world.quad(ax(0.55, 0.04, 0.05), ax(-0.55, 0.04, 0.05), ax(-0.55, B, 0.05), ax(0.55, B, 0.05), { uv: 'planks', m: 1.2, side: s });
    world.quad(ax(-0.3, 0.5, -0.012), ax(0.3, 0.5, -0.012), ax(0.3, 0.95, -0.012), ax(-0.3, 0.95, -0.012), { uv: 'gate', side: s, one: 1 });
    for (const u of [-0.62, 0.62]) post(ax, u, H, s, 0.045); for (const y of [B, 2.15]) rail(ax, -0.62, 0.62, y, s, 0.026); world.box(0.09, 0.05, 0.12, ...(() => { const [x, , z] = ax(0.46, 0, -0.03); return [x, 1.12, z]; })(), { side: s, uv: 'paint', c: 0xc8ccd0 });
    for (let u = -L; u <= L + 0.01; u += (L - 0.62) / 6) if (abs(u) > 0.7 && u < 0) { post(ax, u, H, s); post(ax, -u, H, s); }
    mesh(ax, -L, -0.62, B, H, s); mesh(ax, 0.62, L, B, H, s); mesh(ax, -0.62, 0.62, B, H, s); rail(ax, -L, L, H - 0.02, s); rail(ax, -L, L, 2.6, s, 0.016); void n; }
  for (const [i, k] of [[0, 'nz'], [1, 'pz']]) { const ax = along[k], s = SIDE[k], G = +(GW + 0.27).toFixed(2), TOP = GH + 0.17, w = (W - G) / 2, nm = [['b8', 'b1', 'b4', 'b3'], ['b5', 'b9', 'b7', 'b6']][i];
    for (let j = 0; j < 4; j++) { const a = j < 2 ? -W + j * w : G + (j - 2) * w; board(nm[j], ax, a, a + w, s); }
    // the goal's own corner of the cage, set back
    const D = 1.16; for (const m of [-1, 1]) { const P = (d, y, o) => ax(m * (G + o), y, d); const q = (o, y0, y1, uv, back, c) => { const a = P(0, y0, o), b = P(D, y0, o), e = P(D, y1, o), f = P(0, y1, o); (m > 0) === !!back ? world.quad(a, b, e, f, { uv, m: 1.2, side: s, c }) : world.quad(b, a, f, e, { uv, m: 1.2, side: s, c }); };
      q(0, 0, B, 'planks', false, 0x8aa090); q(0.05, 0, B, 'planks', true, 0xb8b0a0); post(ax, m * G, H, s, 0.04); { const [x, , z] = ax(m * (G + 0.03), 0, D + 0.03); world.box(0.07, TOP + 0.03, 0.07, x, TOP / 2 + 0.015, z, { side: s, uv: 'paint', c: GREEN }); }
      fence.push({ side: s, nu: 1, nv: 1, at: (u, v) => ax(m * (G + 0.03), B + (TOP - B) * v, D * u), u: [0, D], y: [B, TOP], n: [m, 0, 0] }); }
    world.quad(ax(-G, 0, D), ax(G, 0, D), ax(G, B, D), ax(-G, B, D), { uv: 'planks', m: 1.2, side: s, c: 0x8aa090 }); world.quad(ax(G, 0, D + 0.05), ax(-G, 0, D + 0.05), ax(-G, B, D + 0.05), ax(G, B, D + 0.05), { uv: 'planks', m: 1.2, side: s, c: 0xb8b0a0 });
    fence.push({ side: s, nu: 4, nv: 1, at: (u, v) => ax(-G + 2 * G * u, B + (TOP - B) * v, D + 0.03), u: [-G, G], y: [B, TOP], n: sub(ax(0, 0, 0), ax(0, 0, 1)) }); fence.push({ side: s, nu: 4, nv: 1, at: (u, v) => ax(-G + 2 * G * u, TOP, D * v), u: [-G, G], y: [0, D], n: [0, -1, 0] });
    rail(ax, -W, W, H - 0.02, s); rail(ax, -G, G, TOP + 0.02, s, 0.03); for (const u of [-W, -G - w, G + w, W]) post(ax, u, H, s); mesh(ax, -W, -G, B, H, s); mesh(ax, G, W, B, H, s); mesh(ax, -G, G, TOP + 0.02, H, s);
    // THE GOAL: a real one (the posts just outside what the match calls the goal), and its net
    const z = (d) => ax(0, 0, d)[2], r = 0.05, X = GW + r, Y = GH + r, po = { uv: 'plain', c: STEEL, gl: 0.8, cell: 0.6 }; for (const m of [-1, 1]) { world.pole([m * X, 0, z(0)], [m * X, Y + r * 0.6, z(0)], r, r, 10, po); world.pole([m * X, Y - 0.03, z(0.05)], [m * X, 1.62, z(0.62)], 0.022, 0.022, 6, po); world.pole([m * X, 1.62, z(0.62)], [m * X, 0.02, z(1.02)], 0.022, 0.022, 6, po); world.pole([m * X, 0.03, z(0.02)], [m * X, 0.03, z(1.02)], 0.022, 0.022, 6, po); }
    world.pole([-X, Y, z(0)], [X, Y, z(0)], r, r, 10, po); world.pole([-X, 0.03, z(1.02)], [X, 0.03, z(1.02)], 0.022, 0.022, 6, po); world.pole([-X, 1.62, z(0.62)], [X, 1.62, z(0.62)], 0.018, 0.018, 6, po);
    const zs = k === 'nz' ? -1 : 1, N = (f, nu, nv, out, su, sv) => nets.push({ e: i, f, nu, nv, out, su, sv });
    N((u, v) => [-X + 2 * X * u, 1.62 - 1.6 * v, z(0.6 + 0.4 * v)], 18, 9, [0, 0.1, zs], 2 * X, 1.65); N((u, v) => [-X + 2 * X * u, Y - (Y - 1.62) * v, z(0.04 + 0.56 * v)], 18, 4, [0, 1, 0.2 * zs], 2 * X, 0.6);
    for (const m of [-1, 1]) N((u, v) => { const y = Y * (1 - v), d = y > 1.62 ? 0.04 + 0.56 * (Y - y) / (Y - 1.62) : 0.6 + 0.4 * (1.62 - y) / 1.62; return [m * X, y, z(0.02 + (d - 0.02) * u)]; }, 5, 9, [m, 0, 0], 0.95, Y);
  } }

// ---------------------------------------------------------------- the pitch: squares, small along the boards (no corner of one under a goalpost, GW to GW + 0.1 across: its shadow would be a yard wide)
const pitch = new Pile(A); { const cut = (E, step) => { const l = [], F = E - 1.2, K = round(F / step); for (let k = 0; k < K; k++) l.push(F * k / K); l.push(E - 1.2, E - 0.75, E - 0.42, E - 0.2, E - 0.08, E); return [...l.slice(1).map(v => -v).reverse(), 0, ...l.slice(1)]; }, xs = cut(W, 0.6), zs = cut(L, 0.65), idx = xs.map(() => []);
  xs.forEach((x, i) => zs.forEach((z, j) => { idx[i][j] = pitch.v.length; pitch.v.push({ p: [x, 0, z], n: [0, 1, 0], uv: [0, 0], c: [1, 1, 1] }); })); for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) { const a = idx[i][j], b = idx[i][j + 1], c = idx[i + 1][j + 1], d = idx[i + 1][j]; pitch.i.push(a, b, c, a, c, d); }
  for (const s of [-1, 1]) { const k = pitch.v.length, X = GW + 0.27; for (const [x, z] of [[-X, L], [-X, L + 1.16], [0, L], [0, L + 1.16], [X, L], [X, L + 1.16]]) pitch.v.push({ p: [x, 0, s * z], n: [0, 1, 0], uv: [0, 0], c: [1, 1, 1] }); const q = (a, b, c, d) => s > 0 ? pitch.i.push(a, b, c, a, c, d) : pitch.i.push(a, c, b, a, d, c); q(k, k + 1, k + 3, k + 2); q(k + 2, k + 3, k + 5, k + 4); }
  // how worn it is: the goalmouths, the spot, down the middle, along the boards where everybody turns
  for (const v of pitch.v) { const [x, , z] = v.p, az = abs(z), g = Math.exp(-((x / 2.0) ** 2) - (((L - 0.2 - az) / 1.7) ** 2)), sp = Math.exp(-(x * x + (az - L + PEN) ** 2) / 0.8), c = Math.exp(-(x * x + z * z) / 3.2), mid = 0.22 * Math.exp(-((x / 3.4) ** 2)), wi = 0.28 * Math.exp(-(((W - 0.9 - abs(x)) / 0.7) ** 2)); v.wear = min(1, g * 1.05 + sp * 0.5 + c * 0.55 + mid + wi); } }

const ground = new Pile(A); const extra = dress({ world, ground, TOW, H, L, W, ox, oz });      // (everything outside: dress.mjs)
const { sky, glow, warm } = backdrop({ TOW, extra });

// ---------------------------------------------------------------- the light, worked out by rays: each tower's on its own (so one can go off), the sky's, the bulbs'
const solid = new Rays([world, pitch, ground]); const LAMPS = TOW.map(([x, y, z]) => { const s = Math.sign(x), e = Math.sign(z); return [[-0.5, 5.98, -0.9], [0.5, 4.5, 11.75], [0, 1.4, 4.23]].map(([o, ax, az]) => ({ p: [x, y, z + o], a: norm(sub([s * ox(ax), 0, e * oz(az)], [x, y, z])) })); });      // (three lamps: what each is pointed at)
const THROW = 12;      // (how far the lamps carry, m: 9.5 round the first, smaller pitch. Set so the middle, the goalmouths, the corners and the edges are each as bright as they were)
const DIRS = hemi(56), flood = (p, n) => LAMPS.map(T => { let e = 0; for (const { p: q, a } of T) { const d = sub(q, p), l = len(d), D = [d[0] / l, d[1] / l, d[2] / l], c = dot(n, D); if (c <= 0) continue; const out = max(0, -dot(D, a)); const E = c * (0.16 + 0.84 * pow(out, 2.2)) / (1 + (l / THROW) ** 2); if (E < 0.002 || solid.hit(add(p, n, 0.012), D, l)) continue; e += E; } return e / 3; });
const skylight = (p, n) => { const [x, y] = frame(n), o = add(p, n, 0.015); let s = 0, g = 0; for (const h of DIRS) { const d = [0, 1, 2].map(k => x[k] * h[0] + y[k] * h[1] + n[k] * h[2]); const t = solid.hit(o, d, 3.2); if (!t) { if (d[1] > 0) s += 0.55 + 0.45 * d[1]; else g += 0.3; } else s += 0.42 * min(1, t / 3.2); } return min(1, (s + g) / DIRS.length * 1.15); };
const bulbs = (p, n) => { let e = 0; for (const [x, y, z, k, far] of warm) { const d = sub([x, y, z], p), l = len(d); if (l > far) continue; const D = [d[0] / l, d[1] / l, d[2] / l], c = 0.15 + 0.85 * dot(n, D); if (c <= 0.02) continue; if (solid.hit(add(p, n, 0.012), D, l - 0.12)) continue; e += k * c / (0.35 + l * l) * (1 - l / far) ** 0.5; } return e; };
let peak = 0; for (const P of [world, pitch, ground]) for (const v of P.v) { v.L = v.em > 0.95 ? [0, 0, 0, 0] : flood(v.p, v.n); v.A = v.em > 0.95 ? 1 : skylight(v.p, v.n); v.w = v.em > 0.95 ? 0 : min(1, bulbs(v.p, v.n)); if (P === pitch) peak = max(peak, ...v.L); }
for (const v of world.v) if (v.tw !== undefined) { v.L = [0, 0, 0, 0]; v.L[v.tw] = peak; v.w = 0; }      // (a floodlight's own face goes out with it)
const E = (e) => round(255 * sqrt(min(1, e / peak)));      // (sent as its square root: the dim end keeps its steps)
{ let lo = 9, hi = 0, s = 0; for (const v of pitch.v) { const t = v.L.reduce((a, b) => a + b, 0) / peak; lo = min(lo, t); hi = max(hi, t); s += t; } console.log(`light on the pitch: one tower's most ${peak.toFixed(3)}; all four ${lo.toFixed(2)} to ${hi.toFixed(2)}, mean ${(s / pitch.v.length).toFixed(2)} (${((Date.now() - t0) / 1000).toFixed(1)}s)`); }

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
{ const [V, I] = share(world, kw); write('world', V, I, { aU: ['u16', 2, v => v.uv.map(x => round(x / 1024 * 65535))], aC: ['u8', 4, v => [...v.c.map(x => u8(srgb(x))), u8(v.A * 255)]], aL: ['u8', 4, LT], aX: ['u8', 4, v => [u8(srgb(v.w)), u8(v.em * 255), u8(v.gl * 255), v.side * 50]] }); }
write('pitch', pitch.v, pitch.i, { aL: ['u8', 4, LT], aX: ['u8', 4, v => [u8(v.A * 255), u8(v.wear * 255), u8(srgb(v.w)), 0]] });
{ const [V, I] = share(ground, v => kw(v) + v.mt); write('ground', V, I, { aC: ['u8', 4, v => [...v.c.map(x => u8(srgb(x))), u8(v.A * 255)]], aL: ['u8', 4, LT], aX: ['u8', 4, v => [u8(srgb(v.w)), u8((v.mt || 0) * 255), 0, 0]] }); }
{ const V = [], I = []; for (const f of fence) { const k = V.length; for (let j = 0; j <= f.nv; j++) for (let i = 0; i <= f.nu; i++) { const p = f.at(i / f.nu, j / f.nv); V.push({ p, f, u: f.u[0] + (f.u[1] - f.u[0]) * i / f.nu, y: f.y[0] + (f.y[1] - f.y[0]) * j / f.nv }); } for (let j = 0; j < f.nv; j++) for (let i = 0; i < f.nu; i++) { const a = k + j * (f.nu + 1) + i; I.push(a, a + 1, a + f.nu + 2, a, a + f.nu + 2, a + f.nu + 1); } }
  // (a wire catches a light from any side)
  for (const v of V) { v.L = LAMPS.map(T => { let e = 0; for (const { p: q, a } of T) { const d = sub(q, v.p), l = len(d), D = norm(d); e += (0.2 + 0.8 * pow(max(0, -dot(D, a)), 2)) / (1 + (l / THROW) ** 2) * (0.35 + 0.65 * abs(dot(D, norm(v.f.n)))); } return e / 3; }); }
  write('fence', V, I, { aL: ['u8', 4, LT], aU: ['u16', 2, v => [round((v.u + 16) / 32 * 65535), round(v.y / 32 * 65535)]], aX: ['u8', 4, v => [v.f.side * 50, 0, 0, 0]] }); }
{ const V = [], I = []; for (const f of nets) { const k = V.length; for (let j = 0; j <= f.nv; j++) for (let i = 0; i <= f.nu; i++) { const u = i / f.nu, v = j / f.nv, sag = sin(u * PI) * sin(min(1, v * 1.1) * PI) * 0.05, p = add(f.f(u, v), norm(f.out), sag); V.push({ p, o: norm(f.out), pin: min(1, 3.2 * min(u, 1 - u, max(0.0, v), 1 - v + 0.12)), e: f.e, su: u * f.su, sv: v * f.sv }); } for (let j = 0; j < f.nv; j++) for (let i = 0; i < f.nu; i++) { const a = k + j * (f.nu + 1) + i; I.push(a, a + 1, a + f.nu + 2, a, a + f.nu + 2, a + f.nu + 1); } }
  for (const v of V) v.L = LAMPS.map(T => T.reduce((s, { p: q, a }) => { const d = sub(q, v.p), l = len(d), D = norm(d); return s + (0.2 + 0.8 * pow(max(0, -dot(D, a)), 2)) / (1 + (l / THROW) ** 2) * 0.8 / 3; }, 0));
  write('nets', V, I, { aL: ['u8', 4, LT], aU: ['u16', 2, v => [round(v.su / 8 * 65535), round(v.sv / 8 * 65535)]], aN: ['i8', 4, v => [...v.o.map(x => round(x * 127)), v.e ? 127 : -127]], aX: ['u8', 4, v => [u8(v.pin * 255), 0, 0, 0]] }); }
write('sky', sky.v, sky.i, { aC: ['u8', 4, v => [...v.c.map(x => u8(srgb(x))), u8((v.water || 0) * 255)]], aD: ['u8', 4, v => [...v.d.map(x => u8(srgb(x))), u8((v.em || 0) * 255)]] }, 256);
write('glow', glow.v, glow.i, { aC: ['u8', 4, v => [...v.c.map(x => u8(srgb(x))), u8(v.kind || 0)]], aQ: ['i8', 4, v => [v.q[0] * 127, v.q[1] * 127, 0, 0]], aS: ['u16', 2, v => [round(v.s[0] / 32 * 65535), round(v.s[1] / 32 * 65535)]] }, 256);
const head = Buffer.from(JSON.stringify({ meshes, tow: TOW, ...extra.out })), hp = (4 - head.length % 4) % 4, body = Buffer.concat(chunks), out = Buffer.concat([Buffer.from(Uint32Array.of(0x45474143, head.length + hp).buffer), head, Buffer.alloc(hp, 32), body]);
fs.writeFileSync(ROOT + '/assets/cage/cage.bin', out); const tris = Object.values(meshes).reduce((a, m) => a + m.i[1] / 3, 0);
// (what the game asks for by name: changes when any of them does, so nobody has an old one with a new one)
const v = crypto.createHash('sha1'); for (const f of ['cage.bin', 'atlas.webp', 'turf.webp']) v.update(fs.readFileSync(ROOT + '/assets/cage/' + f)); const js = ROOT + '/js/levels/cage.js', V = v.digest('hex').slice(0, 10); if (fs.existsSync(js)) fs.writeFileSync(js, fs.readFileSync(js, 'utf8').replace(/const MADE = '[^']*'/, `const MADE = '${V}'`));
console.log(`${tris} triangles, ${(out.length / 1024).toFixed(0)} KB, ${V}, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
